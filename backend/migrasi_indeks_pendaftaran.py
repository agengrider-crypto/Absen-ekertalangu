"""Migrasi indeks `pendaftaran_konfirmasi` — dijalankan MANUAL, bukan otomatis.

Langkah (sesuai persetujuan):
  1. Cek duplikat (kegiatan_id, nomor_hp) yang nomornya terisi. Bila ada: berhenti.
  2. Migrasikan `nomor_hp` kosong ("") dan penanda lama `tanpa-hp:<uuid>` ke null.
  3. Buat indeks BARU `pendaftaran_nomor_unik` (unique, partial nomor_hp > "").
  4. Uji indeks baru (dua pendaftar tanpa HP harus bisa masuk).
  5. Hapus indeks lama `kegiatan_id_1_nomor_hp_1`.
  6. Bila ada langkah gagal: kembalikan ke kondisi semula.

Pemakaian:
    python backend/migrasi_indeks_pendaftaran.py --cek        # hanya laporan
    python backend/migrasi_indeks_pendaftaran.py --terapkan  # jalankan migrasi
"""
import argparse
import json
import os
import sys
import uuid
from datetime import datetime, timezone

from pymongo import MongoClient
from pymongo.errors import OperationFailure

INDEKS_LAMA = "kegiatan_id_1_nomor_hp_1"
INDEKS_BARU = "pendaftaran_nomor_unik"
PENANDA_LAMA = "tanpa-hp:"
KOL = "pendaftaran_konfirmasi"


def baca_env(path=".env"):
    env = {}
    if not os.path.exists(path):
        return env
    for line in open(path, encoding="utf-8", errors="ignore"):
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def daftar_indeks(col):
    return {ix["name"]: ix for ix in col.list_indexes()}


def laporan(col):
    total = col.count_documents({})
    kosong = col.count_documents({"$or": [
        {"nomor_hp": ""}, {"nomor_hp": None}, {"nomor_hp": {"$exists": False}},
        {"nomor_hp": {"$regex": f"^{PENANDA_LAMA}"}}]})
    terisi = total - kosong
    print(f"  total dokumen          : {total}")
    print(f"  nomor HP terisi        : {terisi}")
    print(f"  nomor HP kosong/penanda: {kosong}")
    ix = daftar_indeks(col)
    print(f"  indeks lama  ({INDEKS_LAMA}) : {'ADA' if INDEKS_LAMA in ix else 'tidak ada'}")
    print(f"  indeks baru  ({INDEKS_BARU}) : {'ADA' if INDEKS_BARU in ix else 'tidak ada'}")
    return total, kosong, terisi


def cek_duplikat(col):
    """Duplikat (kegiatan_id, nomor_hp) untuk nomor yang benar-benar terisi."""
    pipeline = [
        {"$match": {"nomor_hp": {"$type": "string", "$nin": [""],
                                 "$not": {"$regex": f"^{PENANDA_LAMA}"}}}},
        {"$group": {"_id": {"kegiatan_id": "$kegiatan_id", "nomor_hp": "$nomor_hp"},
                    "jumlah": {"$sum": 1}, "ids": {"$push": "$_id"},
                    "nama": {"$push": "$nama"}}},
        {"$match": {"jumlah": {"$gt": 1}}},
    ]
    return list(col.aggregate(pipeline))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cek", action="store_true", help="hanya laporkan, tanpa mengubah")
    ap.add_argument("--terapkan", action="store_true", help="jalankan migrasi")
    ap.add_argument("--db", default="ekertalangu")
    args = ap.parse_args()
    if not (args.cek or args.terapkan):
        ap.error("pilih --cek atau --terapkan")

    env = baca_env()
    url = env.get("MONGO_URL") or os.environ.get("MONGO_URL")
    if not url:
        print("MONGO_URL tidak ditemukan (backend/.env).")
        return 2
    cli = MongoClient(url, serverSelectionTimeoutMS=45000, connectTimeoutMS=45000,
                      socketTimeoutMS=45000)
    db = cli[args.db]
    col = db[KOL]

    print(f"Database: {args.db} / koleksi: {KOL}")
    print("\n=== KONDISI AWAL ===")
    laporan(col)

    print("\n=== LANGKAH 1: CEK DUPLIKAT (nomor terisi) ===")
    dups = cek_duplikat(col)
    if dups:
        print(f"  DITEMUKAN {len(dups)} grup duplikat. MIGRASI DIBATALKAN.")
        for d in dups:
            print("   ", json.dumps(d, default=str))
        print("\nTidak ada data yang diubah. Laporkan ke pemilik data.")
        return 1
    print("  tidak ada duplikat — aman dilanjutkan")

    if args.cek:
        print("\n(--cek) Tidak ada perubahan. Jalankan --terapkan untuk migrasi.")
        return 0

    # --- Cadangan ringan: simpan _id + nomor_hp sebelum diubah -------------
    cadangan = [{"_id": r["_id"], "nomor_hp": r.get("nomor_hp")}
                for r in col.find({"$or": [
                    {"nomor_hp": ""}, {"nomor_hp": None},
                    {"nomor_hp": {"$exists": False}},
                    {"nomor_hp": {"$regex": f"^{PENANDA_LAMA}"}}]},
                    {"nomor_hp": 1})]
    berkas = f"cadangan_nomor_hp_{datetime.now(timezone.utc):%Y%m%dT%H%M%SZ}.json"
    with open(berkas, "w", encoding="utf-8") as f:
        json.dump(cadangan, f, default=str)
    print(f"\n  cadangan {len(cadangan)} baris -> {berkas}")

    indeks_awal = set(daftar_indeks(col))
    indeks_baru_dibuat = False
    indeks_lama_dihapus = False
    migrasi_selesai = False
    try:
        # URUTAN PENTING (ditemukan saat uji di database percobaan):
        # Indeks lama `kegiatan_id_1_nomor_hp_1` bersifat unique TANPA partial,
        # sehingga ia MENOLAK lebih dari satu baris `nomor_hp: null` pada
        # kegiatan yang sama. Karena itu migrasi "" -> null TIDAK BISA
        # dijalankan sebelum indeks lama dihapus. Urutan aman:
        #   3. buat indeks baru (data lama masih berisi "" / penanda, jadi
        #      indeks lama masih sah dan indeks baru belum menjaga baris itu)
        #   5. hapus indeks lama
        #   2. baru migrasikan "" / penanda -> null
        #   4. uji indeks baru
        print("\n=== LANGKAH 3: BUAT INDEKS BARU ===")
        col.create_index([("kegiatan_id", 1), ("nomor_hp", 1)], unique=True,
                         name=INDEKS_BARU,
                         partialFilterExpression={"nomor_hp": {"$gt": ""}})
        indeks_baru_dibuat = True
        print(f"  {INDEKS_BARU} dibuat")

        print("\n=== LANGKAH 5: HAPUS INDEKS LAMA ===")
        if INDEKS_LAMA in daftar_indeks(col):
            col.drop_index(INDEKS_LAMA)
            indeks_lama_dihapus = True
            print(f"  {INDEKS_LAMA} dihapus")
        else:
            print(f"  {INDEKS_LAMA} sudah tidak ada")

        print("\n=== LANGKAH 2: MIGRASI NOMOR KOSONG -> null ===")
        r1 = col.update_many({"nomor_hp": ""}, {"$set": {"nomor_hp": None}})
        print(f"  string kosong -> null : {r1.modified_count}")
        r2 = col.update_many({"nomor_hp": {"$regex": f"^{PENANDA_LAMA}"}},
                             {"$set": {"nomor_hp": None}})
        print(f"  penanda lama  -> null : {r2.modified_count}")
        r3 = col.update_many({"nomor_hp": {"$exists": False}},
                             {"$set": {"nomor_hp": None}})
        print(f"  field hilang  -> null : {r3.modified_count}")

        print("\n=== LANGKAH 4: UJI INDEKS BARU ===")
        uji_keg = f"__uji_indeks__{uuid.uuid4().hex}"
        try:
            col.insert_many([
                {"_id": f"uji-a-{uuid.uuid4().hex}", "kegiatan_id": uji_keg,
                 "nomor_hp": None, "nama": "Uji A"},
                {"_id": f"uji-b-{uuid.uuid4().hex}", "kegiatan_id": uji_keg,
                 "nomor_hp": None, "nama": "Uji B"},
            ])
            print("  dua pendaftar tanpa HP: BERHASIL (tidak bentrok)")
            col.insert_one({"_id": f"uji-c-{uuid.uuid4().hex}", "kegiatan_id": uji_keg,
                            "nomor_hp": "628111111111", "nama": "Uji C"})
            try:
                col.insert_one({"_id": f"uji-d-{uuid.uuid4().hex}", "kegiatan_id": uji_keg,
                                "nomor_hp": "628111111111", "nama": "Uji D"})
                raise RuntimeError("indeks baru TIDAK menolak nomor ganda")
            except OperationFailure as e:
                if e.code != 11000:
                    raise
                print("  nomor HP ganda: DITOLAK (kode 11000) — benar")
        finally:
            col.delete_many({"kegiatan_id": uji_keg})
            print("  data uji dibersihkan")

        migrasi_selesai = True

    except Exception as exc:
        print(f"\n!! GAGAL: {exc}")
        print("   Mengembalikan ke kondisi semula...")
        try:
            # Kembalikan nomor_hp lebih dulu (butuh indeks lama untuk validasi).
            for row in cadangan:
                col.update_one({"_id": row["_id"]},
                               {"$set": {"nomor_hp": row["nomor_hp"]}})
            print(f"   {len(cadangan)} baris nomor_hp dipulihkan dari cadangan")
            if indeks_baru_dibuat and INDEKS_BARU in daftar_indeks(col):
                col.drop_index(INDEKS_BARU)
                print(f"   indeks {INDEKS_BARU} dihapus")
            if indeks_lama_dihapus and INDEKS_LAMA not in daftar_indeks(col):
                col.create_index([("kegiatan_id", 1), ("nomor_hp", 1)], unique=True,
                                 name=INDEKS_LAMA)
                print(f"   indeks {INDEKS_LAMA} dipulihkan")
        except Exception as exc2:
            print(f"   PEMULIHAN GAGAL: {exc2}")
            print(f"   Pulihkan manual dari {berkas}")
        return 1

    print("\n=== KONDISI AKHIR ===")
    laporan(col)
    print("\n=== INDEKS AKHIR ===")
    for ix in col.list_indexes():
        print("  ", json.dumps(ix, default=str))
    if migrasi_selesai:
        print("\nMIGRASI SELESAI.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
