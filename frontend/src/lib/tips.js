// Konfigurasi tips jalur menu per peran.
// Satu tempat untuk menambah/mengganti tips. Setiap tips boleh punya `syarat`
// (fungsi konteks → boolean) agar hanya tampil saat relevan.
//
// Konteks yang tersedia:
//   { profilLengkap, pernahJadiPenjaga, adaTutorialVideo }
//
// PENTING: hanya sebut menu/jalur yang BENAR-BENAR ada di peran itu.

const SEMUA = [
  { teks: "Lonceng di bagian atas merangkum hal yang perlu ditindaklanjuti." },
  {
    teks: "Butuh bantuan? Buka Pusat Bantuan atau tutorial video.",
    syarat: (k) => k.adaTutorialVideo,
  },
  {
    teks: "Butuh bantuan? Buka menu Pusat Bantuan.",
    syarat: (k) => !k.adaTutorialVideo,
  },
];

const PESERTA = [
  { teks: "Absen mandiri: ketuk tombol Scan di tengah, lalu arahkan kamera ke QR kegiatan." },
  { teks: "QR Pribadi: Beranda, lalu Tampilkan QR Pribadi saya." },
  { teks: "Jadwal kegiatan ada di menu Kegiatan." },
  { teks: "Kehadiran Anda ada di Beranda, bagian Kehadiran Anda." },
  { teks: "Sampaikan kesan dan pesan di Beranda, bagian Kesan & Pesan." },
  { teks: "Ruang Teduh tersedia di menu Ruang Teduh." },
  { teks: "Perbarui data diri di menu Profil." },
  {
    teks: "Lengkapi profil agar mudah masuk kembali.",
    syarat: (k) => !k.profilLengkap,
  },
  {
    teks: "Ditunjuk jadi penjaga absen? Menu Penjaga muncul di bar bawah.",
    syarat: (k) => !k.pernahJadiPenjaga,
  },
];

const PENGURUS = [
  { teks: "Tunjuk petugas presensi: Daftar Kegiatan, buka kegiatan, lalu Petugas presensi." },
  { teks: "Setujui data peserta baru di menu Pendataan." },
  { teks: "Rekap Bulanan: ketuk nama untuk melihat riwayat kehadirannya." },
  { teks: "Rekap Harian menampilkan kehadiran per hari." },
  { teks: "Kalender Kegiatan menampilkan semua jadwal dalam satu tampilan." },
  { teks: "Pengumuman dipakai untuk mengabari semua peserta sekaligus." },
  { teks: "Scan Presensi dipakai untuk absen cepat di lokasi." },
  { teks: "Pendaftaran Kegiatan: buat pendaftaran lalu bagikan ke WhatsApp dengan satu ketukan." },
  { teks: "Kartu Nama: cetak kartu peserta dari menu Kartu Nama." },
  { teks: "Laporan per Peserta membantu melihat siapa yang lama tidak hadir." },
];

const ADMIN = [
  { teks: "Cadangkan data secara berkala: Pengaturan, lalu Cadangan data." },
  { teks: "Peserta sulit masuk? Buka detail peserta, lalu lihat bagian Status login." },
  { teks: "Log Aktivitas menunjukkan siapa mengubah apa dan kapan." },
  { teks: "Reset password menampilkan kata sandi sementara satu kali. Salin sebelum menutup." },
  { teks: "Cek Duplikat membantu merapikan data peserta yang tercatat dua kali." },
  { teks: "Bulk Data dipakai untuk memperbarui banyak data sekaligus." },
  { teks: "Kelompok Sambung mengelompokkan peserta sesuai wilayahnya." },
  { teks: "Pembaruan terbaru muncul otomatis saat ada kabar fitur baru." },
  { teks: "Pendataan bisa menyetujui banyak data sekaligus dengan pilihan centang." },
  { teks: "Aktifkan rekap publik pendaftaran hanya bila perlu." },
];

const GURU = [
  { teks: "Jadwal Saya menampilkan kelas yang Anda ampu." },
  { teks: "Absen Kelas dipakai untuk mencatat kehadiran peserta di kelas Anda." },
  { teks: "Kelas Saya berisi daftar peserta yang Anda ajar." },
  { teks: "Catatan Peserta membantu menyimpan catatan perkembangan peserta." },
  { teks: "Program Pembelajaran berisi materi dan jadwal pengajaran." },
];

/** Tips untuk satu peran (sudah disaring sesuai kondisi pengguna). */
export function tipsUntuk(peran, konteks = {}) {
  const k = {
    profilLengkap: true,
    pernahJadiPenjaga: true,
    adaTutorialVideo: true,
    ...konteks,
  };
  const khusus = peran === "admin" ? ADMIN
    : peran === "pengurus" ? PENGURUS
      : peran === "guru" ? GURU
        : PESERTA;
  return [...SEMUA, ...khusus]
    .filter((t) => !t.syarat || t.syarat(k))
    .map((t) => t.teks);
}
