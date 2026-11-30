"""Uji Petugas presensi: pencarian calon petugas + penugasan/pencabutan.

Tanpa data asli (mongomock-motor + httpx).

    pip install mongomock-motor httpx
    python tests/petugas_presensi_check.py
"""
import asyncio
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
except ImportError as exc:  # pragma: no cover
    print(f"Paket uji belum terpasang ({exc.name}). Jalankan:\n"
          "    pip install mongomock-motor httpx")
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
        # Calon petugas dari BERBAGAI peran.
        calon = {}
        for nama, uname, roles, status in [
            ("Budi Santoso", "budi", ["peserta"], "active"),
            ("Budi Hartono", "budih", ["pengurus", "peserta"], "active"),
            ("Budi Utomo", "budiu", ["guru", "peserta"], "active"),
            ("Budi Nonaktif", "budin", ["peserta"], "nonaktif"),
            ("Siti Aminah", "siti", ["peserta"], "active"),
        ]:
            oid = server.ObjectId()
            calon[nama] = str(oid)
            await server.db.users.insert_one({
                "_id": oid, "name": nama, "username": uname,
                "email": f"{uname}@example.com", "phone": f"62812{abs(hash(uname)) % 10000000:07d}",
                "dob": "1990-01-01", "password_hash": server.hash_password("rahasia123"),
                "roles": roles, "status": status, "token_version": 0,
            })
        await server.db.kegiatans.insert_one({
            "_id": "k1", "name": "Kegiatan Uji", "type": "rutin", "date": "2026-12-01",
            "start_time": "08:00", "end_time": "10:00", "location": "Balai",
            "status": "open", "audience": "reguler",
        })

        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})

        # --- pencarian: minimal 2 huruf ----------------------------------
        r = await c.get("/api/staff/kegiatan/k1/petugas-cari", params={"q": "B"})
        cek("1 huruf: tanpa hasil", r.status_code == 200 and r.json()["items"] == [],
            r.text[:200])
        r = await c.get("/api/staff/kegiatan/k1/petugas-cari", params={"q": ""})
        cek("kosong: tanpa hasil", r.json()["items"] == [])

        # --- pencarian: semua peran, maksimal 8 --------------------------
        r = await c.get("/api/staff/kegiatan/k1/petugas-cari", params={"q": "Budi"})
        cek("2+ huruf: ada hasil", r.status_code == 200, r.text[:200])
        items = r.json()["items"]
        cek("maksimal 8 hasil", len(items) <= 8, len(items))
        nama = {i["nama"] for i in items}
        cek("mencakup peran peserta", "Budi Santoso" in nama, nama)
        cek("mencakup peran pengurus", "Budi Hartono" in nama, nama)
        cek("mencakup peran guru", "Budi Utomo" in nama, nama)
        cek("mengecualikan nonaktif", "Budi Nonaktif" not in nama, nama)
        cek("hanya field id dan nama",
            all(set(i.keys()) == {"id", "nama"} for i in items),
            items[:1])
        cek("tanpa nomor HP di respons", "nomor_hp" not in r.text and "phone" not in r.text)
        cek("tanpa peran di respons", "roles" not in r.text)

        # --- penugasan tanpa catatan -------------------------------------
        r = await c.post("/api/staff/kegiatan/k1/delegate",
                         json={"grantee_id": calon["Budi Santoso"]})
        cek("tugaskan tanpa catatan: 200", r.status_code == 200, r.text[:300])
        d = r.json()
        cek("tugaskan: aktif", d.get("active") is True, d)
        cek("tugaskan: nama benar", d.get("grantee_name") == "Budi Santoso", d)
        cek("tugaskan: catatan kosong", not d.get("reason"), d.get("reason"))

        # --- petugas aktif dikecualikan dari pencarian -------------------
        r = await c.get("/api/staff/kegiatan/k1/petugas-cari", params={"q": "Budi"})
        nama2 = {i["nama"] for i in r.json()["items"]}
        cek("petugas aktif dikecualikan dari pencarian",
            "Budi Santoso" not in nama2, nama2)

        # --- log aktivitas ----------------------------------------------
        log = await server.db.activity_logs.find_one({"action": "delegasi_absen"})
        cek("log penugasan tercatat", bool(log), log)
        cek("log penugasan menyebut 'petugas presensi'",
            "petugas presensi" in (log or {}).get("detail", ""),
            (log or {}).get("detail"))

        # --- pencabutan --------------------------------------------------
        r = await c.post(f"/api/staff/delegation/{d['id']}/revoke")
        cek("cabut: 200", r.status_code == 200, r.text[:200])
        cek("cabut: tidak aktif", r.json().get("active") is False, r.text[:200])
        log2 = await server.db.activity_logs.find_one({"action": "cabut_delegasi"})
        cek("log pencabutan tercatat", bool(log2), log2)
        cek("log pencabutan menyebut 'petugas presensi'",
            "petugas presensi" in (log2 or {}).get("detail", ""),
            (log2 or {}).get("detail"))

        # --- bisa dicari lagi setelah dicabut ---------------------------
        r = await c.get("/api/staff/kegiatan/k1/petugas-cari", params={"q": "Budi"})
        nama3 = {i["nama"] for i in r.json()["items"]}
        cek("setelah dicabut bisa dicari lagi", "Budi Santoso" in nama3, nama3)

        # --- label notifikasi -------------------------------------------
        cek("label notifikasi 'Petugas presensi'",
            server.NOTIF_SOURCE_LABEL.get("penjaga") == "Petugas presensi",
            server.NOTIF_SOURCE_LABEL.get("penjaga"))

        # --- bukan staf ditolak -----------------------------------------
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "siti", "password": "rahasia123"})
        r = await c.get("/api/staff/kegiatan/k1/petugas-cari", params={"q": "Budi"})
        cek("peserta ditolak pencarian", r.status_code == 403, r.status_code)
        r = await c.post("/api/staff/kegiatan/k1/delegate",
                         json={"grantee_id": calon["Siti Aminah"]})
        cek("peserta ditolak penugasan", r.status_code == 403, r.status_code)

    print()
    if GAGAL:
        print(f"GAGAL: {len(GAGAL)} pemeriksaan -> {GAGAL}")
        return 1
    print("SEMUA PEMERIKSAAN LULUS")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
