"""Uji Tahap 1: kegiatan dari pendaftaran hanya berisi pendaftar yang Ikut.

Tanpa data asli (mongomock-motor + httpx).

    pip install mongomock-motor httpx
    python tests/kegiatan_dari_pendaftaran_check.py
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
        # --- akun ---------------------------------------------------------
        await server.db.users.insert_one({
            "_id": server.ObjectId(), "name": "Admin Uji", "username": "adminuji",
            "email": "adminuji@example.com", "phone": "6281100000001",
            "password_hash": server.hash_password("rahasia123"),
            "roles": ["admin", "pengurus", "peserta"], "status": "active",
            "token_version": 0, "is_system": True,
        })
        # 3 peserta yang akan memilih Ikut + 2 yang Tidak ikut + 4 yang tidak
        # mendaftar sama sekali (harus TIDAK masuk kegiatan).
        ikut = [("Ikut Satu", "ikut1", "6281200000011"),
                ("Ikut Dua", "ikut2", "6281200000012"),
                ("Ikut Tiga", "ikut3", "6281200000013")]
        tidak = [("Tidak Satu", "tidak1", "6281200000021"),
                 ("Tidak Dua", "tidak2", "6281200000022")]
        lain = [("Lain Satu", "lain1", "6281200000031"),
                ("Lain Dua", "lain2", "6281200000032"),
                ("Lain Tiga", "lain3", "6281200000033"),
                ("Lain Empat", "lain4", "6281200000034")]
        ids = {}
        for nama, uname, hp in ikut + tidak + lain:
            oid = server.ObjectId()
            ids[nama] = str(oid)
            await server.db.users.insert_one({
                "_id": oid, "name": nama, "username": uname,
                "email": f"{uname}@example.com", "phone": hp,
                "whatsapp": hp, "dob": "1990-01-01", "birthplace": "Denpasar",
                "address": "Jl. Uji", "education": "SMA", "marital": "sudah_menikah",
                "gender": "L", "avatar_gender": "male",
                "password_hash": server.hash_password("rahasia123"),
                "roles": ["peserta"], "status": "active", "token_version": 0,
            })

        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})

        # --- pendaftaran: 3 Ikut, 2 Tidak ikut ----------------------------
        r = await c.post("/api/staff/pendaftaran", json={
            "nama": "Kerja Bakti Uji", "tanggal": "2026-12-20", "lokasi": "Balai",
            "wajib_konfirmasi": True, "hp_wajib": True,
        })
        cek("buat pendaftaran", r.status_code == 200, r.text[:300])
        p = r.json()
        for nama, _, hp in ikut:
            r = await c.post(f"/api/publik/daftar/{p['token']}", json={
                "nama": nama, "nomor_hp": hp, "kehadiran": "hadir"})
            cek(f"daftar ikut: {nama}", r.status_code == 200, r.text[:200])
        for nama, _, hp in tidak:
            r = await c.post(f"/api/publik/daftar/{p['token']}", json={
                "nama": nama, "nomor_hp": hp, "kehadiran": "tidak_hadir",
                "alasan": "Kerja"})
            cek(f"daftar tidak ikut: {nama}", r.status_code == 200, r.text[:200])

        # --- buat kegiatan berabsen --------------------------------------
        r = await c.post(f"/api/staff/pendaftaran/{p['id']}/buat-kegiatan")
        cek("buat kegiatan dari pendaftaran", r.status_code == 200, r.text[:300])
        hasil = r.json()
        kid = hasil["kegiatan_id"]
        cek("3 peserta dipasangkan", hasil.get("peserta") == 3, hasil)

        kdoc = await server.db.kegiatans.find_one({"_id": kid})
        pids = kdoc.get("participant_ids") or []
        cek("participant_ids berisi 3 orang", len(pids) == 3, pids)
        cek("participant_ids = hanya yang Ikut",
            set(pids) == {ids[n] for n, _, _ in ikut}, pids)
        cek("yang Tidak ikut tidak masuk",
            not ({ids[n] for n, _, _ in tidak} & set(pids)))
        cek("yang tidak mendaftar tidak masuk",
            not ({ids[n] for n, _, _ in lain} & set(pids)))

        # --- Absen Manual: hanya 3 peserta -------------------------------
        r = await c.get(f"/api/admin/kegiatan/{kid}/rekap")
        cek("rekap kegiatan", r.status_code == 200, r.text[:200])
        d = r.json()
        nama_rows = {row["name"] for row in d.get("rows") or []}
        cek("Absen Manual hanya 3 peserta", len(d.get("rows") or []) == 3,
            sorted(nama_rows))
        cek("nama yang tampil = yang Ikut",
            nama_rows == {n for n, _, _ in ikut}, sorted(nama_rows))
        cek("belum diabsen = 3", d["counts"]["belum_diabsen"] == 3, d["counts"])
        cek("total = 3", d["counts"]["total"] == 3, d["counts"])
        cek("kegiatan menandai dari_pendaftaran",
            d["kegiatan"].get("dari_pendaftaran") == p["id"],
            d["kegiatan"].get("dari_pendaftaran"))

        # --- Hadirkan semua: hanya 3 -------------------------------------
        r = await c.post(f"/api/admin/kegiatan/{kid}/hadir-semua")
        cek("hadirkan semua", r.status_code == 200, r.text[:200])
        n = await server.db.absensis.count_documents({"kegiatan_id": kid})
        cek("hadir semua hanya menyentuh 3 peserta", n == 3, n)
        r = await c.get(f"/api/admin/kegiatan/{kid}/rekap")
        d = r.json()
        cek("setelah hadir semua: hadir = 3", d["counts"]["hadir"] == 3, d["counts"])
        cek("persentase 100%", d["counts"]["ratio"] == 100.0, d["counts"]["ratio"])

        # --- regu/undian: hanya 3 ----------------------------------------
        r = await c.post(f"/api/staff/kegiatan/{kid}/acak-regu",
                         json={"jumlah_regu": 2, "sumber": "terdaftar"})
        cek("acak regu", r.status_code == 200, r.text[:300])
        regu = r.json().get("regu") or []
        anggota = [a for g in regu for a in (g.get("anggota") or [])]
        cek("regu hanya 3 orang", len(anggota) == 3, len(anggota))
        cek("regu hanya berisi yang Ikut",
            {a.get("nama") for a in anggota} == {n for n, _, _ in ikut},
            sorted(a.get("nama") for a in anggota))

        # --- scan oleh yang Tidak ikut ditolak ---------------------------
        # Kegiatan harus sedang berlangsung agar penolakan berasal dari daftar
        # peserta, bukan dari jam kegiatan.
        await server.db.kegiatans.update_one(
            {"_id": kid}, {"$set": {"date": server.now_wita().strftime("%Y-%m-%d"),
                                    "start_time": "00:00", "end_time": "23:59"}})
        # Buat QR pribadi untuk peserta "Tidak Satu" lalu scan.
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "tidak1", "password": "rahasia123"})
        r = await c.get("/api/me/qr")
        cek("QR pribadi peserta tidak-ikut", r.status_code == 200, r.text[:200])
        qr_tidak = r.json()["content"]
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})
        r = await c.post(f"/api/staff/kegiatan/{kid}/scan-personal",
                         json={"content": qr_tidak})
        cek("scan peserta Tidak ikut ditolak", r.status_code == 400, r.status_code)
        cek("pesan 'Tidak terdaftar di kegiatan ini'",
            "Tidak terdaftar di kegiatan ini" in r.text, r.text[:300])
        n = await server.db.absensis.count_documents(
            {"kegiatan_id": kid, "user_id": ids["Tidak Satu"]})
        cek("tidak membuat catatan absen untuk yang ditolak", n == 0, n)

        # --- scan oleh yang tidak mendaftar juga ditolak ----------------
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "lain1", "password": "rahasia123"})
        r = await c.get("/api/me/qr")
        qr_lain = r.json()["content"]
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})
        r = await c.post(f"/api/staff/kegiatan/{kid}/scan-personal",
                         json={"content": qr_lain})
        cek("scan peserta tidak mendaftar ditolak", r.status_code == 400, r.status_code)
        n = await server.db.absensis.count_documents(
            {"kegiatan_id": kid, "user_id": ids["Lain Satu"]})
        cek("tidak ada catatan absen untuk yang tidak mendaftar", n == 0, n)

        # --- scan sendiri oleh yang tidak terdaftar ditolak -------------
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "tidak1", "password": "rahasia123"})
        r = await c.get(f"/api/me/kegiatan/{kid}")
        cek("detail kegiatan peserta tidak-ikut", r.status_code == 200, r.text[:200])
        # absen mandiri lewat token kegiatan (dibuat lewat endpoint admin).
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})
        r = await c.post(f"/api/admin/kegiatan/{kid}/absen-qr")
        cek("buat token absen kegiatan", r.status_code == 200, r.text[:200])
        token = r.json().get("token")
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "tidak1", "password": "rahasia123"})
        r = await c.post(f"/api/me/absen/{token}/mark")
        cek("absen sendiri oleh yang tidak terdaftar ditolak",
            r.status_code in (400, 403), r.status_code)
        cek("pesan absen sendiri menyebut tidak terdaftar",
            "tidak terdaftar" in r.text.lower(), r.text[:300])

        # --- penjaga melihat daftar yang sama ---------------------------
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})
        await server.db.delegations.insert_one({
            "_id": str(server.uuid.uuid4()), "kegiatan_id": kid,
            "grantee_id": ids["Ikut Satu"], "grantee_name": "Ikut Satu",
            "granted_by": "Admin Uji", "active": True,
            "created_at": server.now_wita().isoformat(),
        })
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "ikut1", "password": "rahasia123"})
        r = await c.get(f"/api/delegate/kegiatan/{kid}")
        cek("penjaga membuka kegiatan", r.status_code == 200, r.text[:200])
        d = r.json()
        cek("penjaga melihat 3 peserta", len(d.get("peserta") or []) == 3,
            len(d.get("peserta") or []))
        cek("penjaga melihat nama yang sama",
            {x["name"] for x in d.get("peserta") or []} == {n for n, _, _ in ikut},
            sorted(x["name"] for x in d.get("peserta") or []))

        # --- tambah peserta yang lupa mendaftar -------------------------
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "adminuji", "password": "rahasia123"})
        r = await c.post(f"/api/admin/kegiatan/{kid}/tambah-peserta",
                         json={"user_id": ids["Lain Satu"]})
        cek("tambah peserta", r.status_code == 200, r.text[:300])
        cek("tambah peserta: bukan duplikat", r.json().get("sudah_ada") is False, r.text[:200])
        kdoc = await server.db.kegiatans.find_one({"_id": kid})
        cek("participant_ids jadi 4", len(kdoc.get("participant_ids") or []) == 4,
            kdoc.get("participant_ids"))
        log = await server.db.activity_logs.find_one({"action": "kegiatan_tambah_peserta"})
        cek("tambah peserta tercatat di Log Aktivitas", bool(log), log)
        r = await c.post(f"/api/admin/kegiatan/{kid}/tambah-peserta",
                         json={"user_id": ids["Lain Satu"]})
        cek("tambah peserta dua kali: sudah_ada", r.json().get("sudah_ada") is True,
            r.text[:200])
        kdoc = await server.db.kegiatans.find_one({"_id": kid})
        cek("tidak menambah ganda", len(kdoc.get("participant_ids") or []) == 4,
            kdoc.get("participant_ids"))

        # --- satu pendaftaran hanya satu kegiatan -----------------------
        r = await c.post(f"/api/staff/pendaftaran/{p['id']}/buat-kegiatan")
        cek("buat kegiatan kedua: tidak membuat baru",
            r.status_code == 200 and r.json().get("dibuat") is False, r.text[:300])
        cek("kegiatan_id sama", r.json().get("kegiatan_id") == kid, r.text[:200])
        n = await server.db.kegiatans.count_documents({"dari_pendaftaran": p["id"]})
        cek("hanya 1 kegiatan dari pendaftaran itu", n == 1, n)

        # --- kegiatan biasa tidak berubah -------------------------------
        r = await c.post("/api/admin/kegiatan", json={
            "name": "Kegiatan Biasa Uji", "type": "rutin", "date": "2026-12-22",
            "start_time": "08:00", "end_time": "10:00", "audience": "reguler",
        })
        cek("buat kegiatan biasa", r.status_code == 200, r.text[:300])
        kb = r.json()[0]
        r = await c.get(f"/api/admin/kegiatan/{kb['id']}/rekap")
        d = r.json()
        cek("kegiatan biasa tetap memakai semua peserta aktif",
            len(d.get("rows") or []) == 9, len(d.get("rows") or []))
        cek("kegiatan biasa tanpa dari_pendaftaran",
            d["kegiatan"].get("dari_pendaftaran") is None,
            d["kegiatan"].get("dari_pendaftaran"))
        r = await c.post(f"/api/admin/kegiatan/{kb['id']}/tambah-peserta",
                         json={"user_id": ids["Lain Satu"]})
        cek("tambah peserta ditolak untuk kegiatan biasa", r.status_code == 400,
            r.status_code)

        # --- alpha otomatis hanya 3 (sebelum tambah) --------------------
        # Kegiatan baru dari pendaftaran untuk uji alpha.
        r = await c.post("/api/staff/pendaftaran", json={
            "nama": "Alpha Uji", "tanggal": "2026-12-23", "lokasi": "Balai",
        })
        p2 = r.json()
        for nama, _, hp in ikut:
            await c.post(f"/api/publik/daftar/{p2['token']}", json={
                "nama": nama, "nomor_hp": hp, "kehadiran": "hadir"})
        r = await c.post(f"/api/staff/pendaftaran/{p2['id']}/buat-kegiatan")
        kid2 = r.json()["kegiatan_id"]
        kdoc2 = await server.db.kegiatans.find_one({"_id": kid2})
        await server.mark_missing_alpha(kdoc2)
        n = await server.db.absensis.count_documents(
            {"kegiatan_id": kid2, "status": "alpha"})
        cek("alpha otomatis hanya 3 peserta", n == 3, n)
        # Peserta di luar daftar tidak boleh mendapat alpha.
        n_lain = await server.db.absensis.count_documents(
            {"kegiatan_id": kid2, "user_id": {"$in": [ids[n] for n, _, _ in lain]}})
        cek("alpha tidak menyentuh peserta di luar daftar", n_lain == 0, n_lain)

        # --- persentase Kehadiran Anda memakai penyebut yang benar ------
        await c.post("/api/auth/logout")
        await c.post("/api/auth/login",
                     json={"identifier": "lain2", "password": "rahasia123"})
        r = await c.get("/api/me/dashboard")
        cek("dashboard peserta", r.status_code == 200, r.text[:200])
        att = r.json().get("attendance") or {}
        cek("Kehadiran Anda: penyebut hanya kegiatan yang memuat peserta ini",
            att.get("total") == 0, att)

    print()
    if GAGAL:
        print(f"GAGAL: {len(GAGAL)} pemeriksaan -> {GAGAL}")
        return 1
    print("SEMUA PEMERIKSAAN LULUS")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
