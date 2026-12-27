"""Uji E2E login lewat browser (Playwright) — alur utama, login negatif, dan peran lain.

Dijalankan untuk tiap ukuran layar (Desktop 1280x800 & Mobile 390x844):

A. LOGIN NEGATIF (identifier acak, tidak menyentuh akun asli)
   - Kata sandi salah -> POST /api/auth/login 401, pesan error tampil, tetap di /login,
     tidak ada cookie sesi. Setelah 3x gagal, tautan "Hubungi admin" muncul.
   - Batas percobaan (khusus Desktop): 10x gagal -> percobaan ke-11 dijawab 429 dan
     pesan "Terlalu banyak percobaan" tampil.
   - Lupa kata sandi: identifier kosong -> pesan inline; dialog Batal tidak memanggil API;
     "Ya, reset" memanggil POST /api/auth/reset-dob dan menampilkan pesan hasil
     (200 = pesan generik; 429 = pesan batas laju, keduanya sah).

B. ALUR UTAMA ADMIN
   - /login -> isi form -> /roles (Pilih Peran) -> area Administrator -> dashboard
     (GET /api/admin/dashboard 200) -> reload (sesi tetap aktif) -> keluar (cookie
     terhapus) -> guard /area/admin diarahkan ke /login?next=...

C. PERAN LAIN (memakai database DEMO yang terpisah dari data real)
   - Peserta (demopeserta): login -> langsung /area/peserta, sapaan & banner MODE DEMO,
     GET /api/me/dashboard 200, keluar.
   - Akun nonaktif sementara (dibuat & dihapus di DB demo): login -> 403 "Akun belum aktif".
   - Akun pending (dibuat & dihapus di DB demo): login pakai sandi tanggal lahir ->
     diarahkan ke /lengkapi-akun, lalu keluar.
   - Guru (peran guru ditambahkan sementara ke demopeserta lewat akun demo, lalu
     dikembalikan): /roles menampilkan Guru/Pengajar + Peserta -> /area/guru.

Prasyarat (server lokal menyala di background):
    backend : http://127.0.0.1:8000   (uvicorn server:app --port 8000)
    frontend: http://localhost:3000   (yarn start)

Pasang dependensi uji (sekali saja, di Python yang dipakai menjalankan skrip):
    pip install playwright
    playwright install chromium

Jalankan dari root repo:
    python tests/e2e_login_check.py
    python tests/e2e_login_check.py --viewport desktop
    python tests/e2e_login_check.py --skip-demo
    python tests/e2e_login_check.py --out test_reports/e2e-login

Kredensial admin dibaca dari environment E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD, atau
ADMIN_EMAIL / ADMIN_PASSWORD di backend/.env. Akun demo memakai bawaan server
(demo / demopeserta / demo1234) dan bisa diganti lewat E2E_DEMO_ADMIN,
E2E_DEMO_PESERTA, E2E_DEMO_PASSWORD. Tidak ada kredensial asli di file ini.

Catatan: 401 pada /api/auth/me dan /api/auth/refresh saat belum login (atau
setelah keluar) adalah perilaku NORMAL pemeriksaan sesi anonim, bukan bug.
"""
import argparse
import os
import re
import sys
import tempfile
import time
import uuid
from datetime import date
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
GAGAL_PESAN_SALAH = "Kata sandi atau akun tidak cocok"
GAGAL_PESAN_KUNCI = "Terlalu banyak percobaan"
GAGAL_PESAN_NONAKTIF = "Akun belum aktif"
SANDI_SALAH_UJI = "sandi-salah-e2e"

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


def tunggu_toast_hilang(page, timeout_ms: int = 9000) -> bool:
    """Tunggu notifikasi toast (sonner) hilang agar tidak menutupi tombol."""
    deadline = time.time() + timeout_ms / 1000
    while time.time() < deadline:
        try:
            if page.locator("[data-sonner-toast]").count() == 0:
                return True
        except Exception:
            return True
        page.wait_for_timeout(200)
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


def tumpang_tindih(a, b) -> bool:
    """True bila dua kotak (bounding box) saling menutupi."""
    if not a or not b:
        return False
    return not (
        a["x"] + a["width"] <= b["x"]
        or b["x"] + b["width"] <= a["x"]
        or a["y"] + a["height"] <= b["y"]
        or b["y"] + b["height"] <= a["y"]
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
    """True bila error console memang diharapkan (sesi anonim / login negatif yang diuji)."""
    url = entri.get("url") or ""
    teks = entri.get("text", "")
    if "Failed to load resource" not in teks:
        return False
    if "401" in teks and any(path in url for path in ERROR_NORMAL):
        return True
    # Login negatif yang sengaja diuji: sandi salah (401), nonaktif (403), terkunci (429).
    if url.split("?")[0].endswith("/api/auth/login") and any(kode in teks for kode in ("401", "403", "429")):
        return True
    # Batas laju reset kata sandi (5x / 15 menit per IP) juga sah bila uji dijalankan berdekatan.
    if url.split("?")[0].endswith("/api/auth/reset-dob") and "429" in teks:
        return True
    return False


def isi_dan_klik_masuk(page, ident: str, password: str):
    """Isi form login lalu tekan tombol Masuk."""
    page.get_by_test_id("input-login-identifier").fill(ident)
    page.get_by_test_id("input-login-password").fill(password)
    page.get_by_test_id("button-login-submit").click()


def tunggu_api(page, daftar: list, method: str, akhiran: str, sejak: int = 0, timeout_ms: int = 15000):
    """Tunggu respons API (method + akhiran path) tercatat; kembalikan entri atau None."""
    deadline = time.time() + timeout_ms / 1000
    while time.time() < deadline:
        for a in daftar[sejak:]:
            if a["method"] == method and a["url"].split("?")[0].endswith(akhiran):
                return a
        page.wait_for_timeout(120)
    return None


def keluar_ui(page, context) -> bool:
    """Keluar lewat menu akun (ProfileMenu) atau bottom-nav peserta di HP."""
    try:
        tunggu_toast_hilang(page)  # toast bisa menutupi tombol di header
        tombol_menu = page.get_by_role("button", name="Buka menu akun")
        if tombol_menu.count() and tombol_menu.first.is_visible():
            tombol_menu.first.click(timeout=8000)
            page.locator('[data-testid="menu-logout"]:visible').first.click(timeout=8000)
        else:
            # Area peserta di HP: bottom-nav "Menu" -> sheet -> "Keluar".
            page.get_by_test_id("bottomnav-menu").click(timeout=8000)
            tombol = page.locator('[data-testid="peserta-menu-logout"]:visible')
            tombol.first.wait_for(timeout=8000)
            tombol.first.click(timeout=8000)
        if not wait_url_contains(page, "/login", 15000):
            return False
        page.wait_for_timeout(500)
        return len(context.cookies()) == 0
    except Exception:
        return False


class DemoAdmin:
    """Akses API ke database DEMO lewat akun admin demo (cookie terpisah dari browser)."""

    def __init__(self, p, api_url: str, username: str, password: str):
        self.ctx = p.request.new_context(base_url=api_url)
        self.username = username
        self.password = password
        self.masuk = False

    def login(self):
        r = self.ctx.post("/api/auth/login", data={"identifier": self.username, "password": self.password})
        self.masuk = r.ok
        return r

    def tutup(self):
        try:
            self.ctx.post("/api/auth/logout")
        except Exception:
            pass
        try:
            self.ctx.dispose()
        except Exception:
            pass

    def users(self) -> list:
        r = self.ctx.get("/api/admin/users?include_system=true")
        return r.json() if r.ok else []

    def cari_username(self, username: str):
        return next((u for u in self.users() if u.get("username") == username), None)

    def atur_peran(self, user_id: str, roles: list):
        return self.ctx.patch(f"/api/admin/users/{user_id}/roles", data={"roles": roles})

    def buat_user(self, payload: dict):
        return self.ctx.post("/api/admin/users", data=payload)

    def nonaktifkan(self, user_id: str):
        return self.ctx.post(
            f"/api/admin/users/{user_id}/nonaktif",
            data={"mulai": date.today().isoformat(), "alasan": "Lainnya"},
        )

    def hapus_user(self, user_id: str):
        return self.ctx.delete(f"/api/admin/users/{user_id}")

    def buat_pending(self, nama: str, dob: str):
        return self.ctx.post("/api/admin/users/pending", data={"entries": [{"name": nama, "dob": dob}]})


def uji_negatif(page, hasil, out_dir, nama, uji_lockout):
    """A. Login negatif: kata sandi salah, batas percobaan, dan dialog lupa kata sandi."""
    print("  -- login negatif & lupa kata sandi --")
    fase = {"v": "negatif"}
    api = hasil["api"]

    page.goto(f"{hasil['base_url']}/login", wait_until="domcontentloaded", timeout=60000)
    page.get_by_role("button", name="Masuk", exact=True).wait_for(timeout=45000)
    page.wait_for_timeout(400)

    fake = f"e2e-{uuid.uuid4().hex[:10]}@contoh.invalid"
    salah_401 = True
    for i in range(1, 4):
        sejak = len(api)
        isi_dan_klik_masuk(page, fake, SANDI_SALAH_UJI)
        resp = tunggu_api(page, api, "POST", "/api/auth/login", sejak=sejak)
        if not resp or resp["status"] != 401:
            salah_401 = False
        try:
            page.get_by_test_id("login-error").wait_for(timeout=8000)
            page.wait_for_timeout(120)
        except Exception:
            pass
    cek("kata sandi salah: 3x POST /api/auth/login 401", salah_401)
    teks_error = page.get_by_test_id("login-error").inner_text() if page.get_by_test_id("login-error").count() else ""
    cek("pesan 'Kata sandi atau akun tidak cocok' tampil", GAGAL_PESAN_SALAH in teks_error, teks_error[:120])
    cek("tetap di /login setelah gagal", "/login" in page.url, page.url)
    cek("tidak ada cookie sesi setelah gagal", len(page.context.cookies()) == 0)
    cek("tautan 'Hubungi admin' muncul setelah 3x gagal",
        page.get_by_test_id("login-wa-admin").count() > 0 and page.get_by_test_id("login-wa-admin").is_visible())

    if uji_lockout:
        for _ in range(4, 11):  # percobaan ke-4 s.d. ke-10 (total 10x gagal)
            sejak = len(api)
            isi_dan_klik_masuk(page, fake, SANDI_SALAH_UJI)
            tunggu_api(page, api, "POST", "/api/auth/login", sejak=sejak)
            page.wait_for_timeout(120)
        sejak = len(api)
        isi_dan_klik_masuk(page, fake, SANDI_SALAH_UJI)
        resp = tunggu_api(page, api, "POST", "/api/auth/login", sejak=sejak)
        cek("percobaan ke-11 dijawab 429 (terkunci sementara)", bool(resp) and resp["status"] == 429,
            str(resp["status"]) if resp else "tidak ada respons")
        try:
            page.get_by_test_id("login-error").wait_for(timeout=8000)
            page.wait_for_timeout(150)
        except Exception:
            pass
        teks_kunci = page.get_by_test_id("login-error").inner_text() if page.get_by_test_id("login-error").count() else ""
        cek("pesan 'Terlalu banyak percobaan' tampil", GAGAL_PESAN_KUNCI in teks_kunci, teks_kunci[:120])

    # Lupa kata sandi — identifier kosong
    page.get_by_test_id("input-login-identifier").fill("")
    page.get_by_test_id("button-forgot-password").click()
    page.wait_for_timeout(200)
    teks_kosong = page.get_by_test_id("login-error").inner_text() if page.get_by_test_id("login-error").count() else ""
    cek("lupa sandi tanpa identifier: pesan inline tampil", "Isi nama di kolom atas dulu" in teks_kosong, teks_kosong[:120])
    cek("dialog reset tidak terbuka saat identifier kosong",
        page.get_by_test_id("reset-dob-dialog").count() == 0 or not page.get_by_test_id("reset-dob-dialog").is_visible())

    # Lupa kata sandi — dialog Batal
    page.get_by_test_id("input-login-identifier").fill(fake)
    page.get_by_test_id("button-forgot-password").click()
    page.get_by_test_id("reset-dob-dialog").wait_for(timeout=5000)
    cek("dialog 'Reset kata sandi?' terbuka", page.get_by_test_id("reset-dob-dialog").is_visible())
    page.get_by_test_id("reset-dob-cancel").click()
    page.wait_for_timeout(400)
    cek("tombol Batal menutup dialog", not page.get_by_test_id("reset-dob-dialog").is_visible())
    cek("Batal tidak menampilkan hasil reset", page.get_by_test_id("reset-result").count() == 0)

    # Lupa kata sandi — konfirmasi (identifier acak → pesan generik / batas laju)
    page.get_by_test_id("button-forgot-password").click()
    page.get_by_test_id("reset-dob-dialog").wait_for(timeout=5000)
    sejak = len(api)
    page.get_by_test_id("reset-dob-confirm").click()
    resp = tunggu_api(page, api, "POST", "/api/auth/reset-dob", sejak=sejak)
    cek("POST /api/auth/reset-dob dijawab (200 atau 429)", bool(resp) and resp["status"] in (200, 429),
        str(resp["status"]) if resp else "tidak ada respons")
    try:
        page.get_by_test_id("reset-result").wait_for(timeout=8000)
        page.wait_for_timeout(150)
    except Exception:
        pass
    teks_reset = page.get_by_test_id("reset-result").inner_text() if page.get_by_test_id("reset-result").count() else ""
    if resp and resp["status"] == 200:
        cek("pesan reset generik tampil (tidak membocorkan akun)", "tanggal lahir" in teks_reset.lower(), teks_reset[:120])
    else:
        cek("pesan batas laju reset tampil", GAGAL_PESAN_KUNCI in teks_reset, teks_reset[:120])
    cek("dialog reset tertutup setelah konfirmasi",
        page.get_by_test_id("reset-dob-dialog").count() == 0 or not page.get_by_test_id("reset-dob-dialog").is_visible())
    page.screenshot(path=str(out_dir / f"00-login-negatif-{nama}.png"))
    fase["v"] = "awal"
    return fake


def uji_peran_demo(p, page, context, hasil, cfg, out_dir, nama):
    """C. Peran lain memakai database DEMO (peserta, nonaktif, pending, guru)."""
    print("  -- peran lain (database demo) --")
    api = hasil["api"]
    base_url = hasil["base_url"]
    demo = DemoAdmin(p, hasil["api_url"], cfg["demo_admin"], cfg["demo_password"])
    temp_ids = []
    peran_diubah = None  # (user_id, roles_awal)

    try:
        r = demo.login()
        if not cek("login admin demo (API) 200", r.ok, f"status {r.status}"):
            return
        peserta = demo.cari_username(cfg["demo_peserta"])
        if not cek("akun demo peserta ditemukan", peserta is not None):
            return

        # --- Peserta demo (peran tunggal → langsung /area/peserta) ---------
        page.goto(f"{base_url}/login", wait_until="domcontentloaded")
        page.get_by_role("button", name="Masuk", exact=True).wait_for(timeout=20000)
        sejak = len(api)
        isi_dan_klik_masuk(page, cfg["demo_peserta"], cfg["demo_password"])
        cek("peserta demo diarahkan langsung ke /area/peserta",
            wait_url_contains(page, "/area/peserta", 20000), page.url)
        try:
            page.get_by_test_id("peserta-greeting").wait_for(timeout=15000)
            page.wait_for_timeout(600)
        except Exception:
            pass
        sapaan = page.get_by_test_id("peserta-greeting").inner_text() if page.get_by_test_id("peserta-greeting").count() else ""
        cek("beranda peserta menampilkan sapaan nama", "Peserta Demo" in sapaan, sapaan[:100])
        cek("GET /api/me/dashboard 200", bool(tunggu_api(page, api, "GET", "/api/me/dashboard", sejak=sejak, timeout_ms=12000)))
        cek("banner MODE DEMO tampil", page.get_by_test_id("demo-banner").count() > 0)
        m = metrik(page)
        cek("tidak ada scroll menyamping (beranda peserta)", not m["overflowX"], f"scrollW={m['scrollW']} clientW={m['clientW']}")
        tunggu_toast_hilang(page)
        page.screenshot(path=str(out_dir / f"04-peserta-{nama}.png"))
        cek("peserta demo bisa keluar", keluar_ui(page, context))

        # --- Akun nonaktif sementara (dibuat & dihapus di DB demo) ---------
        hexid = uuid.uuid4().hex[:8]
        uname = f"e2e_nonaktif_{hexid}"
        sandi_uji = "SandiUji123"
        r = demo.buat_user({
            "name": f"E2E Nonaktif {hexid}", "username": uname,
            "email": f"{uname}@contoh.invalid", "phone": f"0899{uuid.uuid4().int % 100000000:08d}",
            "dob": "1990-01-01", "gender": "L", "address": "Alamat uji",
            "roles": ["peserta"], "password": sandi_uji, "activate_now": True,
        })
        dibuat = r.json() if r.ok else {}
        if cek("buat peserta demo sementara (untuk uji nonaktif)", r.ok and bool(dibuat.get("id")), f"status {r.status}"):
            temp_ids.append(dibuat["id"])
            r2 = demo.nonaktifkan(dibuat["id"])
            cek("nonaktifkan peserta demo sementara", r2.ok, f"status {r2.status}")
            page.goto(f"{base_url}/login", wait_until="domcontentloaded")
            page.get_by_role("button", name="Masuk", exact=True).wait_for(timeout=20000)
            sejak = len(api)
            isi_dan_klik_masuk(page, uname, sandi_uji)
            resp = tunggu_api(page, api, "POST", "/api/auth/login", sejak=sejak)
            cek("akun nonaktif: POST /api/auth/login 403", bool(resp) and resp["status"] == 403,
                str(resp["status"]) if resp else "tidak ada respons")
            try:
                page.get_by_test_id("login-error").wait_for(timeout=8000)
                page.wait_for_timeout(150)
            except Exception:
                pass
            teks = page.get_by_test_id("login-error").inner_text() if page.get_by_test_id("login-error").count() else ""
            cek("pesan 'Akun belum aktif' tampil", GAGAL_PESAN_NONAKTIF in teks, teks[:120])
            cek("akun nonaktif tidak mendapat cookie sesi", len(context.cookies()) == 0)

        # --- Akun pending (login dengan sandi tanggal lahir → /lengkapi-akun) ---
        hexid2 = uuid.uuid4().hex[:8]
        nama_pending = f"E2E Pending {hexid2}"
        dob_pending = "1995-05-05"
        r = demo.buat_pending(nama_pending, dob_pending)
        isi = r.json() if r.ok else {}
        pending_id = (isi.get("created") or [{}])[0].get("id") if r.ok else None
        if cek("buat akun pending demo sementara", r.ok and bool(pending_id), f"status {r.status}"):
            temp_ids.append(pending_id)
            page.goto(f"{base_url}/login", wait_until="domcontentloaded")
            page.get_by_role("button", name="Masuk", exact=True).wait_for(timeout=20000)
            sejak = len(api)
            isi_dan_klik_masuk(page, nama_pending, "05051995")  # DDMMYYYY
            resp = tunggu_api(page, api, "POST", "/api/auth/login", sejak=sejak)
            cek("akun pending: login dengan sandi tanggal lahir 200", bool(resp) and resp["status"] == 200,
                str(resp["status"]) if resp else "tidak ada respons")
            cek("akun pending diarahkan ke /lengkapi-akun", wait_url_contains(page, "/lengkapi-akun", 15000), page.url)
            try:
                page.get_by_test_id("page-complete-profile").wait_for(timeout=15000)
                page.wait_for_timeout(400)
            except Exception:
                pass
            teks_profil = page.locator("body").inner_text()
            cek("halaman lengkapi profil tampil", "Assalamualaikum" in teks_profil)
            # Toast login di halaman ini juga di bawah: tidak menutupi tombol Keluar.
            toast_p = page.locator("[data-sonner-toast]").first
            if toast_p.count() > 0 and toast_p.is_visible():
                kbox_p = page.get_by_test_id("complete-logout").first.bounding_box()
                cek("toast tidak menutupi tombol Keluar di /lengkapi-akun",
                    not tumpang_tindih(toast_p.bounding_box(), kbox_p),
                    f"toast={toast_p.bounding_box()} keluar={kbox_p}")
            tunggu_toast_hilang(page)
            page.screenshot(path=str(out_dir / f"05-pending-{nama}.png"))
            # Keluar dari halaman lengkapi profil
            try:
                page.get_by_test_id("complete-logout").click(timeout=10000)
                cek("keluar dari halaman lengkapi profil", wait_url_contains(page, "/login", 15000), page.url)
            except Exception as exc:
                cek("keluar dari halaman lengkapi profil", False, str(exc)[:300])
                context.clear_cookies()  # jaring pengaman agar langkah berikutnya tidak terkunci

        # --- Guru: tambah peran guru sementara ke demopeserta --------------
        r = demo.atur_peran(peserta["id"], ["peserta", "guru"])
        if cek("tambah peran guru sementara ke peserta demo", r.ok, f"status {r.status}"):
            peran_diubah = (peserta["id"], ["peserta"])
            page.goto(f"{base_url}/login", wait_until="domcontentloaded")
            page.get_by_role("button", name="Masuk", exact=True).wait_for(timeout=20000)
            isi_dan_klik_masuk(page, cfg["demo_peserta"], cfg["demo_password"])
            cek("akun 2 peran diarahkan ke /roles", wait_url_contains(page, "/roles", 20000), page.url)
            page.get_by_role("heading", name=re.compile("Pilih Peran")).wait_for(timeout=15000)
            page.wait_for_timeout(500)
            kartu_guru = page.get_by_role("button", name=re.compile(r"^Guru\b"))
            kartu_peserta = page.get_by_role("button", name=re.compile(r"^Peserta\b"))
            cek("kartu Guru / Pengajar & Peserta tampil", kartu_guru.count() > 0 and kartu_peserta.count() > 0)
            cek("kartu Administrator tidak tampil untuk akun guru/peserta",
                page.get_by_role("button", name=re.compile(r"^Administrator\b")).count() == 0)
            sejak = len(api)
            kartu_guru.first.click()
            cek("masuk ke /area/guru", wait_url_contains(page, "/area/guru", 20000), page.url)
            try:
                page.get_by_test_id("guru-beranda").wait_for(timeout=20000)
                page.wait_for_timeout(700)
            except Exception:
                pass
            teks_guru = page.locator("body").inner_text()
            cek("beranda guru menampilkan sapaan nama", "Halo, Peserta Demo" in teks_guru)
            cek("GET /api/guru/ringkasan 200", bool(tunggu_api(page, api, "GET", "/api/guru/ringkasan", sejak=sejak, timeout_ms=12000)))
            m = metrik(page)
            cek("tidak ada scroll menyamping (area guru)", not m["overflowX"], f"scrollW={m['scrollW']} clientW={m['clientW']}")
            tunggu_toast_hilang(page)
            page.screenshot(path=str(out_dir / f"06-guru-{nama}.png"))
            cek("guru demo bisa keluar", keluar_ui(page, context))
    except Exception as exc:
        cek(f"[{nama}] alur peran demo selesai tanpa exception", False, f"{type(exc).__name__}: {exc}")
    finally:
        # Bersihkan data & peran demo (selalu, walau ada langkah yang gagal).
        try:
            if peran_diubah:
                rr = demo.atur_peran(peran_diubah[0], peran_diubah[1])
                cek("peran guru demo dikembalikan ke peserta", rr.ok, f"status {rr.status}")
            for tid in temp_ids:
                rd = demo.hapus_user(tid)
                cek("hapus akun demo sementara", rd.ok or rd.status == 404, f"status {rd.status}")
        finally:
            demo.tutup()


def uji_viewport(p, nama: str, ukuran: tuple, cfg: dict, out_dir: Path):
    lebar, tinggi = ukuran
    print(f"\n[{nama}] {lebar}x{tinggi}")
    hasil = {"console": [], "pageerrors": [], "api": [], "base_url": cfg["base_url"], "api_url": cfg["api_url"]}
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
            a["method"] == method and a["url"].split("?")[0].endswith(akhiran) and a["status"] == status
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
        # A. Login negatif & lupa kata sandi (identifier acak) ---------------
        uji_negatif(page, hasil, out_dir, nama, uji_lockout=(nama == "desktop"))
        fase["v"] = "login"

        # B1. Halaman login & isi form --------------------------------------
        page.goto(f"{cfg['base_url']}/login", wait_until="domcontentloaded", timeout=60000)
        page.get_by_role("button", name="Masuk", exact=True).wait_for(timeout=45000)
        page.wait_for_timeout(400)
        cek("halaman /login terbuka", "/login" in page.url, page.url)
        cek("form login punya 2 kolom", page.locator("form input").count() >= 2)
        cek_overflow("login")
        page.screenshot(path=str(out_dir / f"01-login-{nama}.png"))

        page.get_by_test_id("input-login-identifier").fill(cfg["admin_ident"])
        page.get_by_test_id("input-login-password").fill(cfg["admin_password"])
        page.get_by_test_id("button-login-submit").click()

        # B2. Pilih peran ----------------------------------------------------
        cek("login diarahkan ke /roles", wait_url_contains(page, "/roles", 20000), page.url)
        page.get_by_role("heading", name=re.compile("Pilih Peran")).wait_for(timeout=15000)
        page.wait_for_timeout(500)
        cek("POST /api/auth/login 200", api_ada("POST", "/api/auth/login", 200))
        cek(
            "kartu peran Administrator tersedia",
            page.get_by_role("button", name=re.compile(r"^Administrator\b")).count() > 0,
        )
        # Pemberitahuan login di /roles berupa kartu di dalam halaman (bukan toast
        # melayang) sehingga tidak menutupi logo, daftar peran, atau tombol Keluar.
        notice = page.get_by_test_id("login-notice").first
        notice_ada = notice.count() > 0 and notice.is_visible()
        cek("pemberitahuan login tampil di /roles", notice_ada)
        if notice_ada:
            teks_notice = notice.inner_text()
            cek("pemberitahuan login memuat nama akun", "Selamat datang, Administrator" in teks_notice)
            cek("pemberitahuan login memuat info login", "Login" in teks_notice and "WITA" in teks_notice)
            nbox = notice.bounding_box()
            lbox = page.get_by_test_id("app-logo").first.bounding_box()
            kbox = page.get_by_test_id("button-logout").first.bounding_box()
            cek("pemberitahuan login tidak menutupi logo di /roles", not tumpang_tindih(nbox, lbox),
                f"notice={nbox} logo={lbox}")
            cek("pemberitahuan login tidak menutupi tombol Keluar di /roles", not tumpang_tindih(nbox, kbox),
                f"notice={nbox} keluar={kbox}")
        cek("tidak ada toast melayang di /roles", page.locator("[data-sonner-toast]").count() == 0)
        cek_overflow("pilih peran")
        page.screenshot(path=str(out_dir / f"02-roles-{nama}.png"))
        if notice_ada:
            page.get_by_role("button", name="Tutup pemberitahuan login").click(timeout=5000)
            page.wait_for_timeout(300)
            cek("pemberitahuan login bisa ditutup", page.get_by_test_id("login-notice").count() == 0)
        # Panduan aplikasi (tour) bisa muncul sesaat setelah login untuk admin/pengurus.
        page.wait_for_timeout(900)
        dismiss_overlays(page)
        page.wait_for_timeout(250)

        # B3. Masuk area Administrator --------------------------------------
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

        # B4. Reload: sesi tetap aktif --------------------------------------
        fase["v"] = "reload"
        sejak = len(hasil["api"])
        page.reload(wait_until="domcontentloaded")
        page.get_by_role("heading", name=re.compile("Selamat datang")).wait_for(timeout=20000)
        page.wait_for_timeout(600)
        cek("setelah reload tetap di /area/admin", "/area/admin" in page.url, page.url)
        cek("GET /api/auth/me 200 setelah reload", api_ada("GET", "/api/auth/me", 200, sejak))

        # B5. Keluar lewat menu akun ----------------------------------------
        fase["v"] = "logout"
        page.get_by_role("button", name="Buka menu akun").click(timeout=5000)
        page.locator('[data-testid="menu-logout"]:visible').first.click(timeout=5000)
        cek("keluar diarahkan ke /login", wait_url_contains(page, "/login", 15000), page.url)
        page.wait_for_timeout(600)
        cek("cookie sesi terhapus setelah keluar", len(ctx.cookies()) == 0,
            str([c["name"] for c in ctx.cookies()]))

        # B6. Guard: /area/admin tanpa sesi ---------------------------------
        fase["v"] = "guard"
        sejak = len(hasil["api"])
        page.goto(f"{cfg['base_url']}/area/admin", wait_until="domcontentloaded")
        cek("guard: /area/admin diarahkan ke /login", wait_url_contains(page, "/login", 10000), page.url)
        cek("guard membawa next=/area/admin", "next=%2Farea%2Fadmin" in page.url, page.url)
        cek("tanpa sesi: GET /api/auth/me 401", api_ada("GET", "/api/auth/me", 401, sejak))
        page.wait_for_timeout(400)
        cek_overflow("setelah keluar")
        fase["v"] = "awal"

        # C. Peran lain (database demo) --------------------------------------
        if cfg["uji_demo"]:
            uji_peran_demo(p, page, ctx, hasil, cfg, out_dir, nama)
        else:
            print("  (uji peran demo dilewati: --skip-demo)")

        # D. Error console & JavaScript --------------------------------------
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
        "--api-url",
        default=None,
        help="URL backend (default: REACT_APP_BACKEND_URL di frontend/.env, lalu http://localhost:8000)",
    )
    parser.add_argument(
        "--viewport",
        choices=["both", "desktop", "mobile"],
        default="both",
        help="Ukuran layar yang diuji (default: both)",
    )
    parser.add_argument(
        "--skip-demo",
        action="store_true",
        help="Lewati uji peran lain (peserta/nonaktif/pending/guru) yang memakai database demo",
    )
    parser.add_argument(
        "--out",
        default=None,
        help="Folder screenshot (default: folder sementara sistem)",
    )
    args = parser.parse_args()
    base_url = args.base_url.rstrip("/")

    env_backend = baca_env(ROOT / "backend" / ".env")
    env_frontend = baca_env(ROOT / "frontend" / ".env")
    api_url = (
        args.api_url
        or os.environ.get("E2E_API_URL")
        or env_frontend.get("REACT_APP_BACKEND_URL")
        or "http://localhost:8000"
    ).rstrip("/")

    admin_ident = os.environ.get("E2E_ADMIN_EMAIL") or env_backend.get("ADMIN_EMAIL") or "admin@example.com"
    admin_password = os.environ.get("E2E_ADMIN_PASSWORD") or env_backend.get("ADMIN_PASSWORD") or ""
    if not admin_password:
        print("Kredensial admin tidak ditemukan. Set E2E_ADMIN_PASSWORD atau isi "
              "ADMIN_EMAIL/ADMIN_PASSWORD di backend/.env.")
        return 2

    cfg = {
        "base_url": base_url,
        "api_url": api_url,
        "admin_ident": admin_ident,
        "admin_password": admin_password,
        "uji_demo": not args.skip_demo,
        "demo_admin": os.environ.get("E2E_DEMO_ADMIN", "demo"),
        "demo_peserta": os.environ.get("E2E_DEMO_PESERTA", "demopeserta"),
        "demo_password": os.environ.get("E2E_DEMO_PASSWORD", "demo1234"),
    }

    out_dir = Path(args.out) if args.out else Path(tempfile.mkdtemp(prefix="ekertalangu-e2e-login-"))
    out_dir.mkdir(parents=True, exist_ok=True)
    dipilih = ["desktop", "mobile"] if args.viewport == "both" else [args.viewport]

    print(f"Base URL: {base_url} | API: {api_url}")
    try:
        with sync_playwright() as p:
            for nama in dipilih:
                uji_viewport(p, nama, VIEWPORTS[nama], cfg, out_dir)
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
