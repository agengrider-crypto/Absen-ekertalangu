"""Uji E2E login lewat browser (Playwright).

Alur yang diuji untuk tiap ukuran layar (Desktop 1280x800 & Mobile 390x844):
  1. Halaman /login tampil, isi identifier + kata sandi, tekan Masuk.
  2. Diarahkan ke /roles (Pilih Peran) dan kartu Administrator tersedia.
  3. Masuk area Administrator -> /area/admin, GET /api/admin/dashboard 200.
  4. Reload halaman -> sesi tetap aktif (GET /api/auth/me 200).
  5. Keluar lewat menu akun -> kembali ke /login, cookie sesi terhapus.
  6. Buka /area/admin tanpa sesi -> diarahkan ke /login?next=... (guard).
  7. Tidak ada error JavaScript tak terduga & tidak ada scroll menyamping.

Prasyarat (server lokal menyala di background):
    backend : http://127.0.0.1:8000   (uvicorn server:app --port 8000)
    frontend: http://localhost:3000   (yarn start)

Pasang dependensi uji (sekali saja, di Python yang dipakai menjalankan skrip):
    pip install playwright
    playwright install chromium

Jalankan dari root repo:
    python tests/e2e_login_check.py
    python tests/e2e_login_check.py --viewport desktop
    python tests/e2e_login_check.py --out test_reports/e2e-login

Kredensial dibaca dari environment E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD, atau
ADMIN_EMAIL / ADMIN_PASSWORD di backend/.env. Tidak ada kredensial di file ini.

Catatan: 401 pada /api/auth/me dan /api/auth/refresh saat belum login (atau
setelah keluar) adalah perilaku NORMAL pemeriksaan sesi anonim, bukan bug.
"""
import argparse
import os
import re
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

try:
    from playwright.sync_api import sync_playwright  # noqa: E402
except ImportError:
    print("Paket uji belum terpasang (playwright). Jalankan:\n"
          "    pip install playwright\n"
          "    playwright install chromium")
    raise SystemExit(2)

VIEWPORTS = {
    "desktop": (1280, 800),
    "mobile": (390, 844),
}
# 401 karena pemeriksaan sesi anonim (lihat docs/TESTING.md bagian 6).
ERROR_NORMAL = ("/api/auth/me", "/api/auth/refresh")

GAGAL = []


def cek(nama, kondisi, info=""):
    """Catat satu pemeriksaan; kembalikan True/False."""
    if kondisi:
        print(f"  OK    {nama}")
    else:
        print(f"  GAGAL {nama} {info}")
        GAGAL.append(nama)
    return bool(kondisi)


def baca_env(path: Path) -> dict:
    """Parser .env sederhana (KEY=VALUE) tanpa dependensi tambahan."""
    data = {}
    if not path.exists():
        return data
    for raw in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        data[key.strip()] = value
    return data


def wait_url_contains(page, part: str, timeout_ms: int = 15000) -> bool:
    """Tunggu navigasi SPA (pushState) sampai URL memuat `part`."""
    deadline = time.time() + timeout_ms / 1000
    while time.time() < deadline:
        if part in page.url:
            return True
        page.wait_for_timeout(150)
    return False


def metrik(page) -> dict:
    return page.evaluate(
        """() => ({
            url: location.href,
            innerW: window.innerWidth,
            innerH: window.innerHeight,
            scrollW: document.documentElement.scrollWidth,
            clientW: document.documentElement.clientWidth,
            overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        })"""
    )


def safe_click(page, locator, timeout: int = 2000) -> bool:
    try:
        if locator.count() and locator.first.is_visible(timeout=300):
            locator.first.click(timeout=timeout)
            return True
    except Exception:
        return False
    return False


def dismiss_overlays(page) -> list:
    """Tutup panduan/tour, modal Pembaruan terbaru, prompt install, dan tips."""
    closed = []
    for _ in range(6):
        did = False
        try:
            dlg = page.get_by_role("dialog").filter(has_text="Pembaruan terbaru")
            if dlg.count() and dlg.first.is_visible(timeout=300):
                if safe_click(page, dlg.get_by_role("button", name="Tutup", exact=True)):
                    closed.append("update:Tutup")
                    page.wait_for_timeout(300)
                    did = True
        except Exception:
            pass
        try:
            dlg = page.get_by_role("dialog", name="Panduan aplikasi")
            if dlg.count() and dlg.first.is_visible(timeout=300):
                if safe_click(page, dlg.get_by_role("button", name="Lewati")):
                    closed.append("tour:Lewati")
                    page.wait_for_timeout(300)
                    did = True
        except Exception:
            pass
        if safe_click(page, page.get_by_role("button", name="Tutup tips")):
            closed.append("tips:Tutup")
            page.wait_for_timeout(200)
            did = True
        try:
            teks = page.locator("text=Pasang aplikasi ini di HP Anda").first
            if teks.count() and teks.is_visible(timeout=300):
                tombol = page.get_by_role("button", name="Tutup", exact=True)
                for i in range(tombol.count()):
                    if tombol.nth(i).is_visible():
                        tombol.nth(i).click(timeout=1500)
                        closed.append("install:Tutup")
                        page.wait_for_timeout(200)
                        did = True
                        break
        except Exception:
            pass
        if not did:
            break
    return closed


def error_console_normal(entri: dict) -> bool:
    """True bila error console adalah 401 sesi anonim yang memang wajar."""
    url = entri.get("url") or ""
    return (
        "Failed to load resource" in entri.get("text", "")
        and "401" in entri.get("text", "")
        and any(path in url for path in ERROR_NORMAL)
    )


def uji_viewport(p, nama: str, ukuran: tuple, base_url: str, ident: str, password: str, out_dir: Path):
    lebar, tinggi = ukuran
    print(f"\n[{nama}] {lebar}x{tinggi}")
    hasil = {"console": [], "pageerrors": [], "api": []}
    fase = {"v": "awal"}

    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={"width": lebar, "height": tinggi}, locale="id-ID")
    page = ctx.new_page()
    page.set_default_timeout(20000)

    page.on(
        "console",
        lambda m: hasil["console"].append(
            {"fase": fase["v"], "text": m.text, "url": (m.location or {}).get("url")}
        )
        if m.type == "error"
        else None,
    )
    page.on("pageerror", lambda e: hasil["pageerrors"].append({"fase": fase["v"], "error": str(e)}))

    def on_response(r):
        if "/api/" in r.url:
            hasil["api"].append(
                {"fase": fase["v"], "method": r.request.method, "url": r.url, "status": r.status}
            )

    page.on("response", on_response)

    def api_ada(method: str, akhiran: str, status: int, sejak: int = 0) -> bool:
        return any(
            a["method"] == method and a["url"].endswith(akhiran) and a["status"] == status
            for a in hasil["api"][sejak:]
        )

    def cek_overflow(langkah: str):
        m = metrik(page)
        cek(
            f"tidak ada scroll menyamping ({langkah})",
            not m["overflowX"],
            f"scrollW={m['scrollW']} clientW={m['clientW']}",
        )

    try:
        # 1. Halaman login -------------------------------------------------
        page.goto(f"{base_url}/login", wait_until="domcontentloaded", timeout=60000)
        page.get_by_role("button", name="Masuk", exact=True).wait_for(timeout=45000)
        page.wait_for_timeout(500)
        cek("halaman /login terbuka", "/login" in page.url, page.url)
        cek("form login punya 2 kolom", page.locator("form input").count() >= 2)
        cek_overflow("login")
        page.screenshot(path=str(out_dir / f"01-login-{nama}.png"))

        # 2. Isi & submit login --------------------------------------------
        page.locator("form input").nth(0).fill(ident)
        page.locator("form input").nth(1).fill(password)
        fase["v"] = "login"
        page.get_by_role("button", name="Masuk", exact=True).click()
        cek("login diarahkan ke /roles", wait_url_contains(page, "/roles", 20000), page.url)
        page.get_by_role("heading", name=re.compile("Pilih Peran")).wait_for(timeout=15000)
        page.wait_for_timeout(500)
        cek("POST /api/auth/login 200", api_ada("POST", "/api/auth/login", 200))
        cek(
            "kartu peran Administrator tersedia",
            page.get_by_role("button", name=re.compile(r"^Administrator\b")).count() > 0,
        )
        cek_overflow("pilih peran")
        page.screenshot(path=str(out_dir / f"02-roles-{nama}.png"))

        # 3. Masuk area Administrator --------------------------------------
        fase["v"] = "dashboard"
        page.get_by_role("button", name=re.compile(r"^Administrator\b")).first.click()
        cek("masuk ke /area/admin", wait_url_contains(page, "/area/admin", 20000), page.url)
        page.get_by_role("heading", name=re.compile("Selamat datang")).wait_for(timeout=20000)
        page.wait_for_timeout(700)
        dismiss_overlays(page)
        page.wait_for_timeout(700)
        cek("GET /api/admin/dashboard 200", api_ada("GET", "/api/admin/dashboard", 200))
        isi = re.sub(r"\s+", " ", page.locator("body").inner_text())
        cek("dashboard menampilkan sapaan", "Selamat datang" in isi)
        cek_overflow("dashboard")
        page.screenshot(path=str(out_dir / f"03-dashboard-{nama}.png"))

        # 4. Reload: sesi tetap aktif --------------------------------------
        fase["v"] = "reload"
        sejak = len(hasil["api"])
        page.reload(wait_until="domcontentloaded")
        page.get_by_role("heading", name=re.compile("Selamat datang")).wait_for(timeout=20000)
        page.wait_for_timeout(600)
        cek("setelah reload tetap di /area/admin", "/area/admin" in page.url, page.url)
        cek("GET /api/auth/me 200 setelah reload", api_ada("GET", "/api/auth/me", 200, sejak))

        # 5. Keluar lewat menu akun ----------------------------------------
        fase["v"] = "logout"
        page.get_by_role("button", name="Buka menu akun").click(timeout=5000)
        page.locator('[data-testid="menu-logout"]:visible').first.click(timeout=5000)
        cek("keluar diarahkan ke /login", wait_url_contains(page, "/login", 15000), page.url)
        page.wait_for_timeout(600)
        cek("cookie sesi terhapus setelah keluar", len(ctx.cookies()) == 0,
            str([c["name"] for c in ctx.cookies()]))

        # 6. Guard: /area/admin tanpa sesi ---------------------------------
        fase["v"] = "guard"
        sejak = len(hasil["api"])
        page.goto(f"{base_url}/area/admin", wait_until="domcontentloaded")
        cek("guard: /area/admin diarahkan ke /login", wait_url_contains(page, "/login", 10000), page.url)
        cek("guard membawa next=/area/admin", "next=%2Farea%2Fadmin" in page.url, page.url)
        cek("tanpa sesi: GET /api/auth/me 401", api_ada("GET", "/api/auth/me", 401, sejak))
        page.wait_for_timeout(400)
        cek_overflow("setelah keluar")

        # 7. Error console & JavaScript ------------------------------------
        tak_terduga = [c for c in hasil["console"] if not error_console_normal(c)]
        cek("tidak ada error console tak terduga", len(tak_terduga) == 0, str(tak_terduga[:3]))
        cek("tidak ada error JavaScript (pageerror)", len(hasil["pageerrors"]) == 0,
            str(hasil["pageerrors"][:3]))
    except Exception as exc:
        cek(f"[{nama}] alur selesai tanpa exception", False, f"{type(exc).__name__}: {exc}")
    finally:
        ctx.close()
        browser.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Uji E2E login E-Kertalangu (Playwright).")
    parser.add_argument(
        "--base-url",
        default=os.environ.get("E2E_BASE_URL", "http://localhost:3000"),
        help="URL frontend (default: http://localhost:3000)",
    )
    parser.add_argument(
        "--viewport",
        choices=["both", "desktop", "mobile"],
        default="both",
        help="Ukuran layar yang diuji (default: both)",
    )
    parser.add_argument(
        "--out",
        default=None,
        help="Folder screenshot (default: folder sementara sistem)",
    )
    args = parser.parse_args()
    base_url = args.base_url.rstrip("/")

    env = baca_env(ROOT / "backend" / ".env")
    ident = os.environ.get("E2E_ADMIN_EMAIL") or env.get("ADMIN_EMAIL") or "admin@example.com"
    password = os.environ.get("E2E_ADMIN_PASSWORD") or env.get("ADMIN_PASSWORD") or ""
    if not password:
        print("Kredensial admin tidak ditemukan. Set E2E_ADMIN_PASSWORD atau isi "
              "ADMIN_EMAIL/ADMIN_PASSWORD di backend/.env.")
        return 2

    out_dir = Path(args.out) if args.out else Path(tempfile.mkdtemp(prefix="ekertalangu-e2e-login-"))
    out_dir.mkdir(parents=True, exist_ok=True)
    dipilih = ["desktop", "mobile"] if args.viewport == "both" else [args.viewport]

    print(f"Base URL: {base_url}")
    try:
        with sync_playwright() as p:
            for nama in dipilih:
                uji_viewport(p, nama, VIEWPORTS[nama], base_url, ident, password, out_dir)
    except Exception as exc:
        print(f"GAGAL menjalankan browser: {exc}\n"
              "Pastikan frontend (http://localhost:3000) dan backend (http://127.0.0.1:8000) "
              "sudah menyala, lalu jalankan ulang.")
        return 1

    print(f"\nScreenshot: {out_dir}")
    if GAGAL:
        print(f"GAGAL: {len(GAGAL)} pemeriksaan tidak lolos")
        return 1
    print("SEMUA LULUS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
