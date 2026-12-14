// Tips per halaman untuk Admin & Pengurus — SATU tempat untuk mengubah isi tips.
//
// Aturan isi: hanya sebut fitur yang BENAR-BENAR ada di halaman itu.
// 3–4 tips per halaman; urutannya dipakai apa adanya (tips pertama tampil dulu).
//
// Perilaku tampil (lihat components/TipsHalaman.jsx):
//   - satu tips per halaman;
//   - tombol "×" menutup tips itu, tips berikutnya muncul saat halaman dibuka lagi;
//   - bila semua tips halaman sudah ditutup, tidak muncul lagi di perangkat ini.

export const TIPS_HALAMAN = {
  beranda: [
    "Tekan kartu kegiatan untuk melihat siapa yang sudah absen.",
    "Angka merah di lonceng berarti ada pemberitahuan baru.",
    "Ikon lingkaran panah di atas dipakai untuk berpindah role.",
    "Tekan Umumkan di Daftar Kegiatan untuk mengirim pengumuman cepat.",
  ],
  peserta: [
    "Peserta sulit masuk? Buka detail peserta, lalu lihat bagian Akun (status dan kata sandi).",
    "Tekan nama peserta untuk membuka profil dan riwayat kehadirannya.",
    "Pakai Import untuk menambah banyak peserta sekaligus dari Excel.",
    "Aksi di profil peserta dipakai untuk memindahkan atau menghapus peserta.",
  ],
  kegiatan: [
    "Tahan lama satu kegiatan untuk memilih beberapa sekaligus.",
    "Tekan Umumkan di kartu kegiatan, pesannya terisi otomatis.",
    "Kegiatan yang sudah selesai ada di kalender atau di tautan bawah daftar.",
    "Tekan + di bar bawah untuk menambah kegiatan.",
  ],
  rekap: [
    "Pilih bulan di atas untuk melihat rekap kehadiran bulan itu.",
    "Izin dan sakit tidak dihitung hadir dalam persen kehadiran.",
    "Alpha berarti tidak hadir tanpa keterangan.",
  ],
};

const KUNCI_TAMPIL = "ekertalangu.tipsTampil";
const kunciHalaman = (halaman) => `ekertalangu.tipsHalaman.${halaman}`;

/** Saklar "Tampilkan tips" — disimpan di localStorage, aman bila diblokir. */
export function bacaTipsTampil() {
  try {
    return localStorage.getItem(KUNCI_TAMPIL) !== "0";
  } catch { return true; }
}

export function simpanTipsTampil(tampil) {
  try { localStorage.setItem(KUNCI_TAMPIL, tampil ? "1" : "0"); } catch { /* abaikan */ }
}

/** Indeks tips yang sudah ditutup pada satu halaman. */
export function bacaTipsDitutup(halaman) {
  try {
    const raw = JSON.parse(localStorage.getItem(kunciHalaman(halaman)) || "[]");
    return Array.isArray(raw) ? raw.filter((n) => Number.isInteger(n)) : [];
  } catch { return []; }
}

/** Tandai satu tips halaman sudah ditutup (per halaman dan per tips). */
export function tutupTips(halaman, indeks) {
  try {
    const sudah = new Set(bacaTipsDitutup(halaman));
    sudah.add(indeks);
    localStorage.setItem(kunciHalaman(halaman), JSON.stringify([...sudah]));
  } catch { /* abaikan */ }
}

/** Tips berikutnya yang belum ditutup, atau null bila semua sudah ditutup. */
export function tipsBerikutnya(halaman) {
  const daftar = TIPS_HALAMAN[halaman] || [];
  const ditutup = new Set(bacaTipsDitutup(halaman));
  const indeks = daftar.findIndex((_, i) => !ditutup.has(i));
  return indeks < 0 ? null : { indeks, teks: daftar[indeks] };
}
