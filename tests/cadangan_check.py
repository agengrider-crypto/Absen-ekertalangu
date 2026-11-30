"""Uji unduh cadangan (Pengaturan > Cadangan data).

Tanpa data asli (mongomock-motor + httpx).

    pip install mongomock-motor httpx openpyxl
    python tests/cadangan_check.py
"""
import asyncio
import io
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("JWT_SECRET", "test-secret")
os.environ.setdefault("DB_NAME", "ekertalangu_test")

try:
    import mongomock_motor  # noqa: E402
    import httpx  # noqa: E402
    from openpyxl import load_workbook  # noqa: E402
except ImportError as exc:  # pragma: no cover
    print(f"Paket uji belum terpasang ({exc.name}). Jalankan:\n"
          "    pip install mongomock-motor httpx openpyxl")
    raise SystemExit(2)

import server  # noqa: E402

_mock = mongomock_motor.AsyncMongoMockClient()
server.client = _mock
server._db_real = _mock[server._DB_NAME]
server._db_demo = _mock[f"{server._DB_NAME}_demo"]

GAGAL = []


def cek(nama, kondisi, info=""):
    if kondisi:
        print(f"  OK   {nama}")
    else:
        print(f"  GAGAL {nama} {info}")
        GAGAL.append(nama)


async def main():
    transport = httpx.ASGITransport(app=server.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        await server.db.users.insert_one({
            "_id": server.ObjectId(), "name": "Admin Uji", "username": "adminuji",
            "email": "adminuji@example.com", "phone": "6281100000001",
            "password_hash": server.hash_password("rahasia123"),
            "roles": ["admin", "pengurus", "peserta"], "status": "active",
            "token_version": 0, "is_system": True,
        })
        # Data contoh untuk tiap kelompok.
        for i in range(3):
            await server.db.users.insert_one({
                "_id": server.ObjectId(), "name": f"Peserta {i}", "username": f"p{i}",
                "email": f"p{i}@example.com", "phone": f"62812000000{i}",
                "dob": "1990-01-01", "password_hash": server.hash_password("rahasia123"),
                "roles": ["peserta"], "status": "active", "token_version": 0,
            })
        await server.db.kegiatans.insert_one({
            "_id": "k1", "name": "Kegiatan Uji", "type": "rutin", "date": "2026-12-01",
            "start_time": "08:00", "end_time": "10:00", "location": "Balai",
            "status": "open", "audience": "reguler",
        })
        await server.db.absensis.insert_one({
            "_id": "a1", "kegiatan_id": "k1", "user_id": "u1", "status": "hadir",
            "arrival_time": "2026-12-01T08:05:00+08:00", "marked_by": "Admin Uji",
            "updated_at": "2026-12-01T08:05:00+08:00",
        })
        await server.db.pendaftaran_kegiatan.insert_one({
            "_id": "p1", "nama": "Pendaftaran Uji", "tanggal": "2026-12-05",
            "lokasi": "Balai", "status": "aktif", "wajib_konfirmasi": True,
            "kegiatan_umum": False, "hp_wajib": True, "rekap_publik": False,
            "rekap_alasan_publik": False, "kegiatan_id": None,
            "dibuat_pada": "2026-11-01T10:00:00+08:00",
        })
        for i, (nama, jawab, alasan) in enumerate([
            ("Ikut Satu", "hadir", None),
            ("Ikut Dua", "hadir", None),
            ("Tidak Satu", "tidak_hadir", "Kerja"),
        ]):
            await server.db.pendaftaran_konfirmasi.insert_one({
                "_id": f"c{i}", "kegiatan_id": "p1", "nama": nama,
                "nomor_hp": f"62813000000{i}", "kehadiran": jawab,
                "alasan": alasan, "alasan_lain": None, "keterangan": None,
                "dibuat_pada": f"2026-11-0{i+1}T10:00:00+08:00",
            })

        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})

        # --- info: angka kartu -------------------------------------------
        r = await c.get("/api/admin/cadangan/info")
        cek("info cadangan", r.status_code == 200, r.text[:200])
        info = r.json()
        cek("info: jumlah pendaftaran = 3", info["jumlah"]["pendaftaran"] == 3,
            info["jumlah"])
        cek("info: jumlah kegiatan pendaftaran = 1",
            info.get("jumlah_kegiatan_pendaftaran") == 1,
            info.get("jumlah_kegiatan_pendaftaran"))

        # --- unduh tiap kelompok -----------------------------------------
        # Baseline dinamis: ensure_init() menanam akun demo, dan akun admin
        # sendiri memegang peran "peserta", jadi jumlahnya tidak tetap.
        harap_peserta = info["jumlah"]["peserta"]
        for kel, harap in [("peserta", harap_peserta), ("kegiatan", 1), ("absensi", 1),
                           ("pendaftaran", 3)]:
            r = await c.post("/api/admin/cadangan",
                             json={"password": "rahasia123", "kelompok": kel})
            cek(f"unduh {kel}: 200", r.status_code == 200, r.text[:300])
            if r.status_code != 200:
                continue
            cek(f"unduh {kel}: ada isi berkas", len(r.content) > 0, len(r.content))
            cek(f"unduh {kel}: header baris = {harap}",
                r.headers.get("x-cadangan-baris") == str(harap),
                r.headers.get("x-cadangan-baris"))
            wb = load_workbook(io.BytesIO(r.content))
            ws = wb[wb.sheetnames[0]]
            cek(f"unduh {kel}: baris data di berkas = {harap}",
                ws.max_row - 1 == harap, ws.max_row - 1)

        # --- pendaftaran: dua lembar + isi lengkap ------------------------
        r = await c.post("/api/admin/cadangan",
                         json={"password": "rahasia123", "kelompok": "pendaftaran"})
        wb = load_workbook(io.BytesIO(r.content))
        cek("pendaftaran: dua lembar", len(wb.sheetnames) == 2, wb.sheetnames)
        cek("pendaftaran: lembar kegiatan ada",
            "Kegiatan Pendaftaran" in wb.sheetnames, wb.sheetnames)
        ws = wb["Pendaftaran"]
        kolom = [c.value for c in ws[1]]
        cek("pendaftaran: kolom jawaban ada", "jawaban" in kolom, kolom)
        cek("pendaftaran: kolom alasan ada", "alasan" in kolom, kolom)
        isi = [[c.value for c in row] for row in ws.iter_rows(min_row=2)]
        jawaban = {row[kolom.index("jawaban")] for row in isi}
        cek("pendaftaran: memuat Ikut dan Tidak ikut",
            jawaban == {"hadir", "tidak_hadir"}, jawaban)
        alasan = [row[kolom.index("alasan")] for row in isi
                  if row[kolom.index("jawaban")] == "tidak_hadir"]
        cek("pendaftaran: alasan Tidak ikut tersimpan", alasan == ["Kerja"], alasan)
        ws2 = wb["Kegiatan Pendaftaran"]
        kolom2 = [c.value for c in ws2[1]]
        cek("pendaftaran: lembar kegiatan memuat nama",
            "nama" in kolom2, kolom2)
        cek("pendaftaran: lembar kegiatan berisi 1 baris", ws2.max_row - 1 == 1,
            ws2.max_row - 1)

        # --- password salah: 400, bukan 500 ------------------------------
        r = await c.post("/api/admin/cadangan",
                         json={"password": "salah", "kelompok": "pendaftaran"})
        cek("password salah: 400", r.status_code == 400, r.status_code)
        cek("password salah: pesan jelas", "Password" in r.text, r.text[:200])

        # --- kelompok tidak valid ----------------------------------------
        r = await c.post("/api/admin/cadangan",
                         json={"password": "rahasia123", "kelompok": "ngawur"})
        cek("kelompok tidak valid: 400", r.status_code == 400, r.status_code)

        # --- kegagalan ekspor: pesan jelas, bukan 500 mentah -------------
        asli = server._cadangan_pendaftaran

        async def rusak():
            raise RuntimeError("uji kegagalan")

        server._cadangan_pendaftaran = rusak
        try:
            r = await c.post("/api/admin/cadangan",
                             json={"password": "rahasia123", "kelompok": "pendaftaran"})
            cek("ekspor gagal: 500 dengan pesan jelas", r.status_code == 500,
                r.status_code)
            cek("ekspor gagal: pesan menyebut kelompok",
                "Gagal menyiapkan cadangan Pendaftaran" in r.text, r.text[:300])
        finally:
            server._cadangan_pendaftaran = asli

        # --- bukan admin ditolak -----------------------------------------
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "p0", "password": "rahasia123"})
        r = await c.post("/api/admin/cadangan",
                         json={"password": "rahasia123", "kelompok": "pendaftaran"})
        cek("peserta ditolak", r.status_code == 403, r.status_code)

    print()
    if GAGAL:
        print(f"GAGAL: {len(GAGAL)} pemeriksaan -> {GAGAL}")
        return 1
    print("SEMUA PEMERIKSAAN LULUS")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
