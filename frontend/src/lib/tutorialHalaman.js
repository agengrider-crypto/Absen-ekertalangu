// Sumber bersama data tutorial video untuk tombol "Cara pakai" di halaman.
//
// Daftar tutorial dimuat SEKALI lalu disimpan di memori modul, sehingga setiap
// halaman yang membuka tombol "Cara pakai" tidak memanggil server lagi.
// Pengecekan peran memakai aturan yang sama dengan menu Tutorial video.
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

/** Kunci halaman yang boleh memasang tombol "Cara pakai". */
export const HALAMAN_TUTORIAL = [
  { key: "tambah_kegiatan", label: "Tambah kegiatan" },
  { key: "detail_kegiatan", label: "Detail kegiatan" },
  { key: "penjaga_absensi", label: "Penjaga absensi" },
];

/** Daftar peran tutorial (mendukung data lama yang hanya punya satu peran). */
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

/** Muat daftar tutorial sekali; panggilan berikutnya memakai cache. */
export function muatTutorial(paksa = false) {
  if (cache && !paksa) return Promise.resolve(cache);
  if (sedangMuat) return sedangMuat;
  sedangMuat = api.get("/tutorial-video")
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

/** Kosongkan cache (dipakai setelah tutorial ditambah/diubah/dihapus). */
export function segarkanTutorial() {
  cache = null;
  return muatTutorial(true);
}

/**
 * Tutorial yang dipasang pada satu halaman dan boleh dilihat pengguna ini.
 * @param {string} halaman kunci halaman, mis. "tambah_kegiatan"
 * @param {string[]} roles peran pengguna
 */
export function tutorialUntukHalaman(items, halaman, roles = []) {
  const daftar = Array.isArray(items) ? items : [];
  const cocok = daftar.find((v) => (v.halaman_list || []).includes(halaman));
  if (!cocok) return null;
  const peranVideo = peranDari(cocok);
  const boleh = peranVideo.some((r) => roles.includes(r));
  return boleh ? cocok : null;
}

/** Hook: tutorial untuk satu halaman (null bila tidak ada / tidak untuk peran ini). */
export function useTutorialHalaman(halaman, roles = []) {
  const [items, setItems] = useState(cache);
  const kunciPeran = (roles || []).join(",");

  useEffect(() => {
    let alive = true;
    const dengar = (data) => { if (alive) setItems(data); };
    pendengar.add(dengar);
    muatTutorial().then((data) => { if (alive) setItems(data); });
    return () => { alive = false; pendengar.delete(dengar); };
  }, []);

  return tutorialUntukHalaman(items, halaman, kunciPeran ? kunciPeran.split(",") : []);
}
