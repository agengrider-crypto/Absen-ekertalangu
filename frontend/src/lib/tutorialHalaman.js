// Sumber bersama data "Cara pakai" (video singkat per halaman).
//
// Koleksi terpisah dari tutorial video. Daftar dimuat SEKALI lalu disimpan di
// memori modul, sehingga tombol "Cara pakai" di halaman mana pun tidak
// memanggil server lagi.
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

/** Halaman yang punya tombol "Cara pakai". */
export const HALAMAN_CARA_PAKAI = [
  { key: "tambah_kegiatan", label: "Tambah kegiatan" },
  { key: "detail_kegiatan", label: "Detail kegiatan" },
  { key: "penjaga_absensi", label: "Penjaga absensi" },
];

/** Daftar peran tutorial (dipakai menu Tutorial video). */
export function peranDari(v) {
  if (Array.isArray(v?.peran_list) && v.peran_list.length) return v.peran_list;
  return v?.peran ? [v.peran] : [];
}

/** Ambil ID video YouTube dari berbagai bentuk URL. */
export function youtubeId(url) {
  const m = String(url || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : "";
}

// Cache di memori modul: satu permintaan untuk seluruh sesi aplikasi.
let cache = null;
let sedangMuat = null;
const pendengar = new Set();

function beritahu() {
  pendengar.forEach((fn) => fn(cache));
}

/** Muat daftar cara pakai sekali; panggilan berikutnya memakai cache. */
export function muatCaraPakai(paksa = false) {
  if (cache && !paksa) return Promise.resolve(cache);
  if (sedangMuat) return sedangMuat;
  sedangMuat = api.get("/cara-pakai")
    .then(({ data }) => {
      cache = data.items || [];
      beritahu();
      return cache;
    })
    .catch(() => {
      cache = cache || [];
      return cache;
    })
    .finally(() => { sedangMuat = null; });
  return sedangMuat;
}

/** Kosongkan cache (dipakai setelah pengaturan disimpan). */
export function segarkanCaraPakai() {
  cache = null;
  return muatCaraPakai(true);
}

/** Baris cara pakai untuk satu halaman, hanya bila aktif dan punya video. */
export function caraPakaiUntukHalaman(items, halaman) {
  const daftar = Array.isArray(items) ? items : [];
  const baris = daftar.find((v) => v.halaman === halaman);
  if (!baris || !baris.aktif || !baris.youtube_id) return null;
  return baris;
}

/** Hook: video cara pakai untuk satu halaman (null bila tidak aktif). */
export function useCaraPakai(halaman) {
  const [items, setItems] = useState(cache);

  useEffect(() => {
    let alive = true;
    const dengar = (data) => { if (alive) setItems(data); };
    pendengar.add(dengar);
    muatCaraPakai().then((data) => { if (alive) setItems(data); });
    return () => { alive = false; pendengar.delete(dengar); };
  }, []);

  return caraPakaiUntukHalaman(items, halaman);
}
