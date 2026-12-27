// Posisi toast untuk halaman tanpa bottom-nav (Pilih Peran, Lengkapi Akun, Ganti Sandi,
// Login): tampilkan di bawah layar agar tidak menutupi logo/header/tombol penting.
// Halaman lain mengembalikan undefined (memakai posisi bawaan Toaster).
const HALAMAN_TOAST_BAWAH = ["/roles", "/lengkapi-akun", "/ganti-sandi", "/login"];

export function posisiToast(tujuan = "") {
  const path = String(tujuan).split("?")[0];
  return HALAMAN_TOAST_BAWAH.includes(path) ? "bottom-center" : undefined;
}

// Pemberitahuan login (perangkat & waktu login) untuk halaman Pilih Peran.
// Disimpan sementara di sessionStorage supaya tidak hilang saat <PublicOnly> di App.js
// mengarahkan ulang ke /roles sesaat setelah login berhasil.
const KUNCI_NOTICE = "ekertalangu.loginNotice";

export function simpanNoticeLogin(notice) {
  try {
    sessionStorage.setItem(KUNCI_NOTICE, JSON.stringify(notice));
  } catch {
    /* penyimpanan tidak tersedia — abaikan */
  }
}

export function bacaNoticeLogin() {
  try {
    const raw = sessionStorage.getItem(KUNCI_NOTICE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function hapusNoticeLogin() {
  try {
    sessionStorage.removeItem(KUNCI_NOTICE);
  } catch {
    /* abaikan */
  }
}
