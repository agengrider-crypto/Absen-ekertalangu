# E-KERTALANGU — PRD

## Pembaruan 2026-11-21 — Status Peserta & Sidebar
- Status peserta kini: 🟢 **Aktif**, ⚪ **Nonaktif Sementara**, **Belum Aktivasi**,
  **Calon Peserta** (status lama `pindah` tetap ada).
- Admin dapat menonaktifkan sementara peserta (tidak pernah hadir / lama tidak aktif /
  perlu pengecekan ulang). **Tidak ada data yang dihapus** — data peserta, riwayat absensi,
  dan riwayat kegiatan tetap utuh dan dapat dipulihkan.
- Detail peserta menampilkan kartu **Status peserta** (emoji + penjelasan) dan tombol
  **[Aktifkan Kembali]** saat peserta nonaktif.
- Peserta nonaktif tidak tampil di daftar peserta aktif default, tetap dapat dicari Admin,
  dan tidak dapat login (403).
- Filter status di halaman Peserta: Semua / Aktif / Nonaktif Sementara / Belum Aktivasi /
  Calon Peserta / Data Belum Lengkap, dengan jumlah per status.
- Sidebar dirapikan: tulisan menu hitam (`#14201A`), jarak antar menu lebih rapat
  (baris 36px, gap 10px), label grup lebih kecil, tombol Keluar dirapikan. Routing, nama
  menu, dan seluruh menu lama tidak diubah; mobile sheet "Semua Menu" tidak terpengaruh.
- Backend: `admin_update_user` menerima status `calon`; `_pendaftaran_cocok` mengembalikan
  status `calon`.
- Diuji: 19 pemeriksaan backend (mongomock) + verifikasi UI browser.

## Pembaruan 2026-11-21 — Pendaftaran Kegiatan
- Menu sidebar baru **Pendaftaran Kegiatan** (Admin & Pengurus) dengan submenu
  **Kegiatan Aktif**, **Rekap Kegiatan**, dan **Arsip Pendaftaran**. Menu lama tidak diubah.
- Tujuan: konfirmasi peserta kegiatan lewat **tautan publik WhatsApp** tanpa wajib login
  (`/daftar/{token}`). Form: Nama Lengkap, Nomor HP, 🟢 Saya Hadir / 🔴 Saya Tidak Bisa
  Hadir, alasan wajib saat tidak hadir (Kerja, Sakit, Keperluan keluarga, Luar kota,
  Lainnya), dan kolom keterangan.
- **Keputusan penting**: modul ini **terpisah dari absensi**. Rute publik hanya menulis ke
  `pendaftaran_konfirmasi`; `users` dan `absensis` tidak pernah disentuh. Peserta yang tidak
  ditemukan disimpan sebagai **calon peserta** (`status_akun: "calon"`).
- Pencocokan memakai **Nama + Nomor HP** dengan semua varian nomor (`08…`, `628…`, `+62…`),
  mengikuti pola pencarian pada alur login. Bila ditemukan, halaman menampilkan
  "Peserta terdaftar ditemukan" + status akun (Aktif / Belum Aktivasi).
- Status kegiatan **tidak disimpan sebagai "berlangsung"**: `aktif`/`berlangsung`/`selesai`
  dihitung dari tanggal (WITA) setiap request, sehingga tidak butuh pekerjaan terjadwal.
  `arsip` disimpan karena merupakan tindakan admin.
- Tautan publik hanya menerima konfirmasi selama kegiatan belum selesai; setelah diarsipkan
  endpoint publik membalas **410**.
- Rekap menyertakan persentase kehadiran (`hadir / total_peserta`), rincian jumlah alasan
  tidak hadir, filter periode/kegiatan/status kehadiran, serta export Excel/PDF dan cetak.
- Hapus permanen hanya untuk **Administrator** dengan konfirmasi; arsip tetap menyimpan
  seluruh data peserta, konfirmasi, rekap, dan alasan izin.
- Collection baru: `pendaftaran_kegiatan`, `pendaftaran_konfirmasi`, `pendaftaran_laju`.
  `INIT_VERSION` naik ke 5.
- Diuji: 51 pemeriksaan backend (mongomock) + verifikasi UI di browser.

## Pembaruan 2026-11-06
- Pilihan Hadir/Izin/Sakit/Alpha pada absensi manual dirapikan rata kanan dengan area tekan yang lebih besar.
- Pop-up catatan pembaruan muncul sekali per akun untuk versi terbaru; catatan bertanggal juga tersedia dari Profil Saya, dengan tombol Coba Sekarang menuju area fitur.
- Kode Akses menyediakan tindakan Tutup Absen; penutupan menandai otomatis peserta wajib yang belum memiliki status sebagai Alpha.
- Rekap Bulanan dapat menyembunyikan nama peserta dari daftar selama tiga bulan pada perangkat tersebut; hitungan dan tautan publik tidak terpengaruh.
- Absensi manual menyediakan tindakan Hadirkan Semua; peserta wajib yang belum Hadir dicatat Hadir, termasuk yang sebelumnya Izin/Sakit/Alpha.
- Jenis kegiatan dipilih melalui tombol mendatar yang menyesuaikan lebar layar.
- Peserta dapat melaporkan tidak hadir dengan alasan wajib dan keterangan opsional. Pelaporan ini dicatat sebagai Izin dan pengurus dapat melihat keterangannya.

## Pembaruan 2026-11-05
- Dashboard menampilkan jumlah peserta belum pernah hadir, jarang hadir, dan cukup aktif
  pada bulan berjalan; tiap jumlah membuka Rekap Bulanan dengan filter terkait.
- Daftar peserta di Rekap Bulanan hanya menampilkan persentase ringkas tanpa rincian
  hitungan panjang. Filter Jarang, Belum hadir, dan Cukup aktif dibedakan.
- Daftar nama peserta per pertemuan mewarnai nama dan label status berdasarkan absensi.
- Daftar nama Rekap Bulanan menampilkan label sesi di samping nama peserta
  (misalnya `Ageng (Pagi)`) agar sesi kehadiran mudah diperiksa.
- Splash "Memuat aplikasi" dan indikator loading global dihapus. Pemeriksaan sesi hanya
  menampilkan status teks sederhana; pemuatan data tetap ditangani pada halaman terkait.
- Formulir tambah peserta diperbarui menjadi lebih jelas, ringkas, dan ramah ponsel.
- Rekap per sesi disusun mendatar dengan grafik persentase kehadiran saja.
- Saat kegiatan ditutup manual atau otomatis, peserta wajib yang belum memiliki status
  absensi dicatat otomatis sebagai Alpha. Peserta di luar daftar wajib tetap tidak dihitung.
- Rekap kegiatan menampilkan daftar peserta Izin, Sakit, dan Alpha serta grafik batang
  beranimasi.
- Menu Laporan per Peserta menyediakan daftar bulanan/pekanan, pencarian dan tampilan
  nama saja, pengurutan kehadiran tertinggi/terendah, kotak pilihan peserta, detail enam
  bulan dan kegiatan, serta tautan publik bertoken yang berlaku 30 hari. Pesan WhatsApp
  berisi nama peserta, periode laporan, dan tautan saja.
- Rekap Bulanan: ringkasan gender hanya menampilkan persen; ringkasan sesi sebulan memakai
  kartu mendatar hingga empat kolom. Daftar pertemuan menampilkan hitungan hadir dengan
  tooltip persentase dan dropdown nama/status peserta; rincian sesi per pertemuan hanya
  menampilkan nama sesi dan jam.
- Persentase hadir dihitung dari pertemuan berstatus Hadir dibandingkan pertemuan wajib.
  Hadir pada sesi wajib mana pun dihitung sebagai hadir pada pertemuan itu; sesi opsional
  tidak menambah kewajiban. Tautan publik tetap menampilkan ringkasan tanpa daftar status
  per nama.
- Laporan Kehadiran rentang tanggal dihapus dari navigasi karena Rekap Harian dan Bulanan
  telah tersedia. Endpoint dan tautan publik lama dipertahankan agar tidak merusak tautan
  yang sudah dibagikan; pembuatan tautan tidak lagi menyediakan barcode/QR.
- Pada kegiatan berulang dalam `recurring_group_id` yang sama, peserta yang sudah hadir
  tidak dihitung kembali pada tanggal berikutnya, termasuk jika kehadiran pertamanya
  terjadi sebelum bulan rekap.
- Hapus kegiatan terpilih memakai modal konfirmasi yang menampilkan daftar target.
  Form Tambah Peserta menggunakan langkah Data Utama, Kontak, dan Tinjau sebelum disimpan.
- Petunjuk sandi sementara dipindahkan dari halaman Login ke Aktivasi Akun, teks berbagi
  kode akses diringkas, dan pintasan Dashboard kini menuju Rekap Bulanan.

## Penyempurnaan jadwal dan rekap kegiatan
- Penyimpanan formulir kegiatan mensyaratkan langkah Tinjau dan konfirmasi eksplisit;
  submit dengan Enter di langkah lain tidak menyimpan.
- Kolom pengajar, materi, lokasi, dan alamat Maps menawarkan saran dari jadwal yang ada.
- Rekap multi-sesi berfokus pada status masing-masing sesi tanpa agregat "hadir minimal
  satu sesi" atau "hadir semua sesi". Halaman absensi menyediakan Rekap/Laporan dan
  tautan laporan publik yang dibagikan dengan sesi akses terverifikasi.
- Salin jadwal menampilkan rincian pola setiap sesi dan jumlah jadwal yang akan dibuat
  untuk tanggal tujuan.
- Formulir kegiatan menerima durasi 30/60/90/120 menit atau jam selesai manual dan
  pengulangan bulanan 1/2/3/6/12 jadwal.
- Alamat/kata kunci Maps disimpan sebagai teks; detail kegiatan membentuk tautan Google
  Maps saat ditampilkan. Detail juga memiliki breadcrumb dan navigasi mengambang.
- Peserta wajib dapat ditentukan pada kegiatan tunggal atau tiap sesi. Peserta lain tetap
  terlihat tanpa otomatis dihitung Alpha.
- Absensi mencatat Hadir/Izin/Sakit/Alpha; Alpha diblokir sebelum waktu selesai atau
  kegiatan ditutup, dan status yang belum dicatat tetap kosong/Belum diabsen.
- Rekap kegiatan, harian, bulanan, dan ekspor menampilkan Sakit serta Belum diabsen
  terpisah dari Alpha.

## Penyederhanaan masuk dan QR presensi
- Peran yang terakhir dipilih disimpan di browser. Saat sesi login masih aktif dan situs
  dibuka kembali, pengguna multi-peran langsung diarahkan ke area terakhir; pilihan peran
  dihapus saat keluar akun dan dapat diperbarui lewat Ganti Peran.
- Halaman Kode Akses hanya menampilkan tindakan Bagikan ke WhatsApp dan Perbarui Kode.
- QR pada halaman Scan Presensi dapat diketuk untuk pratinjau besar; salin tautan dan
  unduh QR tidak disediakan di halaman tersebut.

## Pembaruan daftar kegiatan
- Daftar kegiatan mendukung pencarian, filter jenis, filter Hari Ini/Akan Datang/Selesai,
  pilihan kegiatan/sesi, dan penghapusan massal. Filter status mencakup data lintas bulan;
  tampilan Semua mengikuti bulan yang dipilih.
- Formulir kegiatan memakai empat langkah: Kegiatan, Jadwal, Peserta, dan Tinjau.
- Halaman Kegiatan menyediakan animasi panduan pembuatan kegiatan dengan narasi
  suara Bahasa Indonesia yang memprioritaskan suara laki-laki yang tersedia di perangkat,
  teks tersinkron, kontrol putar/jeda, dan navigasi langkah. Bila suara Indonesia tidak
  tersedia, narasi mencoba suara bawaan perangkat. Bila TTS gagal di ponsel, animasi tetap
  berjalan otomatis tanpa suara; panel dapat ditutup melalui tombol X atau tombol Escape.
- Detail kegiatan menyediakan scan barcode di dekat Aksi Kegiatan serta rekap peserta
  hadir, pemisahan jumlah laki-laki/perempuan, dan berbagi tautan melalui WhatsApp.
- Kartu Nama peserta tersedia sebagai halaman khusus pada sidebar, terpisah dari halaman
  pengelolaan peserta.

## Original Problem Statement
Web app absensi pengajian. Fase 1: fondasi autentikasi — Login fleksibel (HP/Email/Username), Pendaftaran & Aktivasi via QR, Role/Dashboard page. Gaya: modern minimalis, putih bersih, aksen hijau tua (#0D5C3A), ramah lansia, mobile-first. Stack: React + FastAPI + MongoDB, JWT auth.

## Architecture
- Backend FastAPI (`/app/backend/server.py`), routes prefixed `/api`. JWT in httpOnly cookies (access 15m + refresh 7d), bcrypt, brute-force lockout, MongoDB.
- QR generated server-side (`qrcode`) and cached in `app_settings` collection (stable across refresh/restart).
- Frontend React (JSX) + Tailwind + shadcn/ui + sonner. AuthContext, protected routes.

## User Personas
- Admin: kelola pengguna, QR publik, (nanti) jadwal & laporan.
- Pengurus: (nanti) buka sesi absen, verifikasi, rekap.
- Peserta/Jamaah: daftar via QR, (nanti) absen, jadwal, riwayat.

## Core Requirements (static)
- Flexible login (email/username/phone) + password show/hide toggle.
- Self-service reset khusus Peserta murni (dob + phone terdaftar).
- QR publik → form daftar → akun aktif role Peserta; terpantau admin.
- QR aktivasi (kode) untuk akun buatan admin.
- Role dashboard hanya menampilkan role yang dimiliki; multi-role didukung.

## Implemented (2026-09-02)
- Auth: login/logout/me/refresh, register(QR), activate, self-reset. JWT cookies, bcrypt, lockout.
- Self-reset dibatasi hanya akun ber-role tunggal `peserta` (cegah takeover admin/pengurus).
- QR publik cached; endpoint `/qr/public`.
- Admin: list users, delete (spam control, tak bisa hapus diri sendiri), patch roles.
- Seed accounts: admin (ageng.rider@gmail.com), pengurus, peserta.
- Frontend: Login (+reset dialog), Register (QR + form), Activate, RoleDashboard (3 kartu, Ganti Akun, avatar+nama), RoleArea (Admin panel + placeholder Pengurus/Peserta).
- Tested: backend 25/27 pass; critical account-takeover + 500s fixed & verified.

## Backlog (next phases)
- P0: Sistem absensi (buka sesi, scan QR kehadiran, verifikasi, rekap harian).
- P1: Manajemen jadwal pengajian; laporan presensi; admin buat akun + generate kode aktivasi/QR per user.
- P2: Reset via OTP WhatsApp/SMS; rate-limit tambahan pendaftaran; role editor UI; input validation kuat (email/phone/password).

## Next Tasks
- Bangun modul sesi absensi Pengurus + presensi QR Peserta.
- UI admin untuk membuat akun & generate QR aktivasi.

## Fase 2 — Tahap A (Backend, 2026-09-03) — SELESAI & TERUJI (18/18)
- Kegiatan: CRUD + recurring 4 minggu; jenis rutin/khusus/asad; waktu WITA (UTC+8) HH:MM.
- Absensi: Hadir/Izin/Alpha (upsert), arrival_time WITA; rekap (counts+gender+rows, default alpha); close/reopen; scheduler auto-close per-kegiatan tiap 60s saat jam selesai WITA lewat.
- QR kegiatan (server-side PNG) + Share link rekap publik `/rekap/{token}` kadaluarsa 7 hari (410 bila expired, 404 invalid).
- Dashboard stats (total peserta L/P, akun aktif/nonaktif, kegiatan bulan ini, rasio kehadiran, donut, tren 6 bulan, upcoming/recent).
- Laporan (summary hadir/izin/alpha+ratio, gender_hadir, per_kegiatan, top_rajin/top_alpha) + export Excel (openpyxl) & PDF (reportlab).
- Koleksi baru: `kegiatans`, `absensis`. Password admin sementara masa percobaan: jokam354.

## API Contracts untuk Frontend (Tahap B)
- Kegiatan: POST/GET `/api/admin/kegiatan` (GET ?month=YYYY-MM | ?date_from&date_to; item punya `counts`), GET/PATCH/DELETE `/api/admin/kegiatan/{id}`, POST `/close`,`/reopen`.
- Absensi: POST `/api/admin/kegiatan/{id}/absen` {user_id,status}, GET `/api/admin/kegiatan/{id}/rekap`.
- QR/Share: POST `/api/admin/kegiatan/{id}/share`, GET `/api/admin/kegiatan/{id}/qr`, publik GET `/api/rekap/{token}`.
- Dashboard: GET `/api/admin/dashboard`. Laporan: GET `/api/admin/laporan?date_from&date_to`, export GET `/api/admin/laporan/export?format=excel|pdf&date_from&date_to` (blob).
- Peserta/User/Kelompok/Logs sudah ada dari Fase 1 (lihat daftar route admin).

## Update (Fitur Tambahan + Fase 3A)
- Foto profil peserta: upload sendiri via menu Profil (resize 320px), thumbnail di tabel Peserta.
- Menu profil pojok kanan (semua area): Profil, Ganti Peran (disembunyikan utk role tunggal), Keluar.
- Pindah sambung: konfirmasi Ya/Tidak + keterangan (tercatat di Log).
- QR Absen Mandiri per kegiatan (/absen/{token}): peserta cari nama sendiri -> Konfirmasi Hadir (hanya saat kegiatan buka). Keterangan panduan di bawah barcode.
- Kotak Pesan / Saran: input di halaman scan (di balik tombol, terpisah dari alur absen); admin baca via kartu Kegiatan > Opsi > Kotak Pesan/Saran. Ucapan sukses: "Alhamdulillah, jazakumullahu khoiro".
- Kartu Kegiatan: menu Opsi (Share, Edit Kegiatan, Rekap Absen, Kotak Pesan/Saran) + Edit Kegiatan (PATCH).
- Fase 3A: role Pengurus dapat akses area (require_staff) dgn sidebar Dashboard/Peserta/Kegiatan/Laporan; admin-only: hapus user, ubah role, kelola kelompok, hapus massal.

## Keputusan Fase 3/4 (disetujui user)
- Delegasi absensi otomatis dicabut saat kegiatan Selesai/ditutup.
- QR pribadi peserta: rotating (berbasis durasi waktu).
- Maks pengumuman di-pin: 3.
- Tech: tetap React JSX (tidak migrasi TS).

## Fase 3 (Pengurus) & Fase 4 (Peserta) — SELESAI & TERUJI backend (41/41)
### Fase 3 (require_staff; admin+pengurus)
- Musyawarah: kategori 4S/Tim 7, auto-save PATCH, PDF (reportlab), Share WA (wa.me), riwayat per tanggal. Endpoints /api/staff/musyawarah[...] + /pdf.
- Pengumuman: CRUD, Penting/Non-penting, Pin ke role (maks 3 global), feed dashboard via GET /api/me/announcements?role=. Endpoints /api/staff/pengumuman[...].
- Pengingat WA: GET /api/staff/kegiatan/{id}/reminder -> text + recipients (wa 62...). Frontend build link wa.me, tap kirim per chat (jalur gratis).
- Delegasi Absensi: POST /api/staff/kegiatan/{id}/delegate (reason wajib, audit log), /delegations, /delegation/{id}/revoke. AUTO-REVOKE saat kegiatan close/auto-close. Peserta terdelegasi: GET /api/me/delegations, GET/POST /api/delegate/kegiatan/{id}[/absen].
- Kegiatan card (Opsi): + Pengingat WA, Scan QR Peserta, Delegasi Absen.
### Fase 4 (Peserta, mobile-first, bottom-nav)
- Dashboard: sapaan + pengumuman ter-pin + jadwal mendatang + ring % kehadiran. GET /api/me/dashboard.
- Kegiatan: lihat detail saja (my_status, tanpa rekap orang lain). GET /api/me/kegiatan[/{id}].
- Scan Barcode Mandiri: kamera (html5-qrcode) baca QR kegiatan -> /absen/{token}.
- QR Pribadi rotating: GET /api/me/qr (EKP:<token> hmac, window 60s, grace 2 window); staff scan via POST /api/staff/kegiatan/{id}/scan-personal. Bisa download.
- Profil: GET/PATCH /api/me/profile + foto /api/me/photo.
- Koleksi baru: musyawarahs, pengumumans, delegations. Dep frontend: html5-qrcode, qrcode.react.

## Fase 3.1 — Perbaikan & Tambahan (SELESAI, backend 4/4 & frontend PASS)
- FIX BUG scan QR runtime error (html5-qrcode + React StrictMode removeChild) -> QrScanner ditulis ulang: delayed-start guard + reader div tanpa child React. Terverifikasi tidak crash.
- FIX pengingat WA (path salah /admin -> /staff/kegiatan/{id}/reminder).
- Delegasi: catatan alasan jadi OPSIONAL (backend & UI).
- Sidebar Pengurus/Admin: tambah menu "Penjaga Absen" (PenjagaAbsenView) untuk kelola delegasi terpusat.
- Dashboard: komposisi jenis kelamin kini tampilkan angka + persentase (Tooltip + legend gender-legend).
- Laporan: tombol "Share WA" (button-share-wa) dgn salam otomatis (harian: kegiatan hari ini; bulanan: rekap sebulan) + penutup "Alhamdulillah jazakumullahu khoiro".
- Musyawarah: Ekspor PDF gabungan per periode (GET /api/staff/musyawarah-export-pdf).
- Peserta Beranda: kartu Riwayat Kehadiran (grafik batang 6 bulan hadir/izin/alpha) via GET /api/me/attendance-history + lonceng notifikasi pengumuman penting (red dot, localStorage lastSeen).
- Responsif: Admin & Pengurus pakai drawer/hamburger di mobile (sudah responsif); Peserta mobile-first bottom-nav.

## Tambahan — QR Aktivasi Akun + Pintasan Dashboard (SELESAI, terverifikasi)
- QR Aktivasi Akun (publik): GET /api/staff/activation-qr (require_staff) -> {url: FRONTEND_URL/activate, image PNG}. Peserta scan -> halaman /activate (Activate.jsx, pencarian nama sudah ada) -> aktivasi akun sendiri. Bisa di-Download & Salin Link dari modal di dashboard. Akses: staff 200, peserta 403, no-auth 401.
- Pintasan Cepat di dashboard Admin & Pengurus (DashboardView, data-testid dashboard-shortcuts): Peserta, Kegiatan, Pengumuman, Penjaga Absen, Laporan, QR Aktivasi. Navigasi via onGoto(setActive).

## Fase 5 — Migrasi Deployment: 1 Project Vercel + MongoDB Atlas (SELESAI)

Tujuan: frontend & backend TIDAK dipisah — satu repo, satu project Vercel, satu domain.
Infrastruktur hanya **Vercel + MongoDB Atlas** (tanpa server/VPS/worker terpisah).

### Struktur baru
- `vercel.json` (root): `builds` = `frontend/package.json` (@vercel/static-build, distDir `build`)
  + `api/index.py` (@vercel/python, includeFiles `backend/**`). `routes`: `/api/*` → function,
  `handle: filesystem` → static, sisanya → `/index.html` (SPA). `crons`: `/api/cron/auto-close` harian.
- `api/index.py`: entrypoint serverless, menambah `backend/` ke sys.path lalu `from server import app`.
  Kode FastAPI tetap di `backend/server.py` agar bisa dijalankan uvicorn di sandbox.
- `requirements.txt` (root) + `api/requirements.txt`: dependency Python MINIMAL untuk lambda.
- `.vercelignore`: exclude node_modules, test, memory, .env.
- `DEPLOY_VERCEL.md` + `vercel-env.example.md`: panduan deploy & daftar env.
- Vercel setup: **Root Directory `./`**, **Framework Preset `Other`**, Build/Output default (diatur vercel.json).

### Perubahan backend (serverless-safe)
- Mongo client: `maxPoolSize=5` saat serverless, `tlsCAFile=certifi.where()` untuk Atlas SRV,
  timeout eksplisit; `MONGO_URL` fallback `MONGODB_URI`; `DB_NAME` default `ekertalangu`.
- `IS_SERVERLESS` dideteksi dari env `VERCEL`/`AWS_LAMBDA_FUNCTION_NAME`.
- Hapus ketergantungan `@app.on_event("startup")`: index+seed dipindah ke `_run_init()` dan
  dipanggil `ensure_init()` (idempoten, satu kali per proses) lewat HTTP middleware
  `bootstrap_middleware`. Ditandai di `app_settings.__init__` dengan `INIT_VERSION` (=3)
  supaya cold start tidak mengulang kerja berat. Naikkan INIT_VERSION bila perlu re-index.
- Scheduler `auto_close_loop()` (while True + sleep 60) HANYA jalan di server persisten
  (`not IS_SERVERLESS and RUN_SCHEDULER != "0"`). Di Vercel diganti:
  - `maybe_auto_close()` — lazy, dipicu tiap request `/api/*`, throttle 60s in-process +
    klaim slot lewat `app_settings.__auto_close__` (aman untuk banyak instance paralel).
  - `GET /api/cron/auto-close` — dipanggil Vercel Cron, diproteksi `CRON_SECRET`
    (header `Authorization: Bearer` atau `X-Cron-Secret`). Tanpa secret → 401.
- `GET /api/health` — status server + ping DB + nama DB + flag serverless (untuk verifikasi deploy).
- `get_jwt_secret()` tidak lagi KeyError saat import; error 500 dengan pesan jelas.
- CORS: `FRONTEND_URL` + `localhost:3000` + `EXTRA_CORS_ORIGINS` (dipisah koma).

### Perubahan frontend
- `src/lib/api.js`: `BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || "")` → bila kosong,
  base menjadi relatif `/api` (satu domain, TANPA CORS). Di Vercel `REACT_APP_BACKEND_URL`
  sengaja TIDAK diset.
- `package.json`: tambah script `vercel-build` = `CI=false craco build` (warning ESLint tidak
  menggagalkan build di Vercel). `frontend/yarn.lock` di-commit agar build reproducible.
- Hapus `frontend/vercel (1).json` (konfigurasi lama, sudah digantikan vercel.json root).

### Env produksi (Vercel)
WAJIB: `MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `FRONTEND_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
OPSIONAL: `CRON_SECRET`, `EXTRA_CORS_ORIGINS`.
JANGAN diset: `REACT_APP_BACKEND_URL` (harus kosong), `RUN_SCHEDULER`.

### Status verifikasi
- Sandbox sudah dialihkan ke MongoDB Atlas (db `ekertalangu`), seed otomatis jalan,
  login admin + dashboard + kegiatan OK di live preview.
- Simulasi serverless (`uvicorn api/index.py --lifespan off`, VERCEL=1) LULUS:
  `/api/health` ok, login 200 (seed via middleware tanpa lifespan), `/api/admin/dashboard` 200,
  `/api/cron/auto-close` 401 tanpa secret & 200 dengan secret.
- `CI=false yarn build` (CRA) sukses: 426 kB gz main.js.
- Catatan serverless: tidak ada tulis ke disk — foto profil & QR disimpan base64 di MongoDB,
  export Excel/PDF di-stream langsung dari memori.

### Hasil pengujian regresi (testing agent, iteration_4)
- Backend 48/53 LULUS. `regression_check: PASSED` — refactor serverless tidak merusak
  endpoint mana pun (auth fleksibel email/username/HP, guard 403/401, CRUD user &
  kegiatan + recurring, absensi upsert, rekap, QR/share + rekap publik, activation-qr,
  laporan + export Excel/PDF valid, reminder WA 200 bukan 404, close/reopen,
  absen mandiri open/closed, seluruh endpoint area peserta).
- Endpoint baru LULUS: `/api/health` 200; `/api/cron/auto-close` 401 tanpa secret,
  200 dengan `Authorization: Bearer` maupun `X-Cron-Secret`.
- FIX: `GET /api/me/profile` sebelumnya 405 (hanya PATCH) → ditambahkan.
- False negative pada laporan agent (API sudah benar, hanya beda nama field yang
  diharapkan agent): `tren` (bukan `tren_6_bulan`), `url` (bukan `link`),
  `per_kegiatan` (bukan `kegiatans`), `announcements` (bukan `recent`).
- False negative frontend "Masuk sebagai Admin tidak navigasi": diverifikasi manual —
  navigasi ke `/area/admin` berhasil dan **10/10 menu sidebar** (Dashboard, Peserta,
  Kegiatan, Penjaga Absen, Musyawarah, Pengumuman, Laporan, Log Aktivitas, Hak Akses,
  Ganti Peran) tampil & bisa diklik tanpa red-screen. Error konsol 401 pada
  `/api/auth/me` + `/api/auth/refresh` adalah perilaku NORMAL saat halaman dibuka
  sebelum login (pengecekan sesi anonim).
- Data uji buatan testing agent sudah dibersihkan dari Atlas; tersisa 3 akun seed
  + 3 kelompok default.

## Fase 6 — Fix base URL QR + Dokumentasi Lengkap (SELESAI)

### Bug: QR pendaftaran mengarah ke domain preview, bukan produksi
Gejala (dilaporkan user): "REGIST QR MASIH MENGARAH KE PREVIEW EMERGENT?"

Penyebab: `get_or_create_public_qr()` menyimpan `link` + `image` PERMANEN di
`app_settings._id="public_qr"`. Sandbox dan produksi memakai database Atlas yang SAMA,
sehingga QR yang pertama kali dibuat di sandbox (domain preview Emergent) terus
disajikan di produksi Vercel. Dibuktikan: dokumen berisi
`link: "https://repo-preview-show.preview.emergentagent.com/register?token=..."`.

Perbaikan:
- `app_settings.public_qr` sekarang menyimpan **hanya `token`** + `created_at`.
  `link` dan gambar QR dihitung ULANG setiap request (membuat PNG QR sangat murah).
  Token tetap stabil sehingga QR yang sudah dicetak tetap sah.
- Helper baru `resolve_base_url(request)` dengan prioritas:
  1. env `FRONTEND_URL` bila diset (produksi)
  2. host request: `x-forwarded-proto` + `x-forwarded-host` (jaring pengaman kalau env
     lupa diisi / custom domain)
  3. `http://localhost:3000`
  `FRONTEND_URL_ENV` string kosong diperlakukan sebagai TIDAK diset.
- SEMUA endpoint penghasil URL kini menerima `request: Request` dan memakai
  `resolve_base_url()`: `/qr/public`, `/staff/activation-qr`,
  `/admin/kegiatan/{id}/qr`, `/admin/kegiatan/{id}/share`,
  `/admin/kegiatan/{id}/absen-qr` (via `ensure_share` & `ensure_absen_token`).
- Cache lama `link`/`image`/`base_url` di Atlas sudah dibersihkan (`$unset`).

ATURAN BARU (masuk AGENTS.md): JANGAN pernah menyimpan URL absolut ke database.

### Verifikasi (testing agent, iteration_5) — 100% LULUS, 0 ISU
- Backend 28/28. `app_settings.public_qr` terbukti hanya menyimpan `token`+`created_at`.
- Prioritas 1: semua endpoint QR memakai `FRONTEND_URL`.
- Prioritas 2: dengan `FRONTEND_URL=` kosong, base URL mengikuti `x-forwarded-host`
  (diuji `absen-ekertalangu.vercel.app` dan `absen.contoh-domain.id`).
- Tautan hasil generate tetap fungsional: `/api/rekap/{token}` 200,
  `/api/absen/{token}` 200, token invalid 404, register token salah 400.
- Regresi aman meski signature endpoint berubah: login email/username/HP, guard
  401/403, dashboard (`tren`), laporan (`per_kegiatan`), export Excel 5.525 B &
  PDF 223.428 B, `/api/health`, `/api/me/profile`, `/api/cron/auto-close`.
- Frontend: kartu QR Pendaftaran & modal QR Aktivasi menampilkan gambar dengan benar,
  tombol Download & Salin Link ada, tanpa error JS.

### Dokumentasi lengkap ditambahkan
`README.md` (overview, tech stack, struktur folder, data flow, coding conventions),
`AGENTS.md` (kontrak kerja AI agent: 12 aturan utama, urutan seksi server.py,
batasan serverless, 11 antipattern nyata, definisi selesai, format commit),
`docs/README.md` (indeks), `docs/ARCHITECTURE.md` (keputusan + alasan + utang teknis),
`docs/API.md` (80 endpoint + guard + nama field), `docs/DATABASE.md` (10 collection +
index), `docs/AUTH.md`, `docs/FEATURES.md`, `docs/TESTING.md`, `docs/TROUBLESHOOTING.md`,
`CHANGELOG.md`.

## Status Workspace (2026-09-13)
- Workspace dipulihkan ke commit Fase 7 (`0ba72e4`) dari PR #5 (PR ditutup tanpa merge di GitHub, kodenya diambil langsung ke branch `main` lokal via fast-forward).
- Fase 7 aktif & terverifikasi live: kode akses absensi 6 digit (`/absen-kode` -> `/absensi/{token}`), halaman absensi publik (Absen Manual + Scan Barcode), menu admin Kelompok Sambung, barcode/QR kegiatan.
- Services: mongodb, backend (8001), frontend (3000) RUNNING. DB schema init v4.
- Perubahan lokal sebelum restore disimpan di `git stash` ("pre-fase7-local").

## Implemented — FASE 8 (2026-09-13)
Revisi & update sesuai permintaan user (8 poin):
1. **Detail absen kegiatan** — modal absensi diganti HALAMAN PENUH `KegiatanDetail.jsx` dengan
   NAVIGASI BAR HORIZONTAL (bisa digeser di HP): Ringkasan, Absen Manual, Scan Barcode,
   Tamu (khusus kegiatan publik), Tidak Hadir Kemarin, Kode Akses, Pesan/Saran.
2. **Filter jenis kelamin kegiatan** — field `gender_filter` (semua|L|P). Daftar absen,
   halaman absensi publik, jadwal peserta, dan laporan otomatis mengikuti filter ini.
   Blok "Pengelompokan Lanjutan — SEGERA HADIR" (sudah/belum menikah, kelompok usia) tampil
   sebagai penanda rencana berikutnya (tombol non-aktif).
3. **Bug fix kotak pesan** — penyebab: komponen `Shell` didefinisikan DI DALAM `SelfAbsen`
   (dan `Avatar` di dalam `ProfileMenu`) sehingga tiap ketikan me-remount subtree → input
   kehilangan fokus/keyboard HP menutup setiap 1 huruf. Kedua komponen dipindah ke level modul.
   Ditambah tombol **Kirim Tanpa Nama (Anonim)** (`button-send-feedback-anonim`).
4. **Mode offline** — `src/lib/offline.js` (antrean localStorage + `useOnline`/`useOfflineQueue`),
   `OfflineBanner.jsx`, dan endpoint batch `POST /api/absensi/{token}/mark-batch` &
   `POST /api/admin/kegiatan/{id}/absen-batch`. Absen saat offline tersimpan di HP, ditandai
   "menunggu dikirim", lalu OTOMATIS tersinkron saat internet kembali (waktu diseragamkan ke WITA).
5. **Koneksi lebih stabil** — axios timeout 25s + retry otomatis 2x untuk GET yang gagal karena
   jaringan, GZip middleware, dan penghapusan N+1 query pada daftar kegiatan (3 query saja) +
   index baru (`guest_absens`, `follow_ups`, `kegiatans.date+start_time`, `access_code`).
6. **Urutan daftar kegiatan** — `phase` dihitung server (`akan_datang|berlangsung|selesai`);
   UI admin & peserta mengelompokkan: Akan Datang (atas) → Berlangsung (tengah) → Selesai (bawah).
7. **Tipe peserta kegiatan** — field `audience`: `reguler` (hanya akun aktivasi) vs
   `publik` (termasuk belum aktivasi + TAMU bebas nama). Endpoint tamu:
   `POST/DELETE /api/admin/kegiatan/{id}/guest`, `POST/DELETE /api/absensi/{token}/guest`
   (khusus publik; kegiatan reguler → 400). Tamu terhitung hadir pada rekap & laporan.
8. **Rekap tidak hadir + janji hadir** — `GET/POST /api/staff/kegiatan/{id}/tindak-lanjut`
   (koleksi `follow_ups`): daftar jamaah yang tidak hadir pada kegiatan SEBELUMNYA, tombol
   WhatsApp/Telepon, catatan, dan status `akan_hadir|tidak_bisa|sudah_dihubungi` ditandai
   oleh pengurus/admin.

Teruji: backend 7/8 skenario agen uji (1 sisanya hanya urutan test, bukan bug) + verifikasi
manual: detail view & tab, bug ketik (14 & 33 karakter penuh, fokus bertahan), kirim anonim,
tamu publik, mode offline (banner + auto-sync), laporan, jadwal peserta.

## Revisi Tambahan (2026-09-15)
1. **Dashboard admin cepat** — `/api/admin/dashboard` dihitung dengan ~6 query saja
   (sebelumnya 3 query PER kegiatan × 6 bulan → timeout/"gagal memuat").
   Rasio & tren dihitung in-memory dari 1x ambil peserta + absensi + tamu.
2. **Daftar kegiatan bersih** — kartu kegiatan hanya menampilkan info kegiatan dan bisa
   diklik. SEMUA fitur (absen manual, scan, tamu, barcode publik, tindak lanjut, kode akses,
   pesan) + tombol "Aksi Kegiatan" (selesai/buka, QR absen mandiri, bagikan rekap, pengingat
   WA, edit, hapus) berada DI DALAM halaman detail. Tab "Ringkasan" dihapus.
3. **Penjaga absen disembunyikan** — menu admin/pengurus, pintasan dashboard, tab peserta,
   dan aksi delegasi tidak lagi ditampilkan (kode & endpoint tetap ada bila ingin diaktifkan).
4. **Filter jenis kelamin ditegakkan** — helper `assert_gender_eligible()` memblokir total
   absen peserta yang tidak sesuai (`/admin/.../absen`, absen-batch, scan-personal staff,
   delegasi, kode akses, absen QR publik). Rekap publik `/api/rekap/{token}` & halaman
   `/api/absen/{token}` kini juga mengikuti filter + menghitung tamu (SUMBER BUG: dua endpoint
   ini sebelumnya memakai SELURUH peserta).
5. **Scan langsung sukses** — halaman `/absen/{token}` otomatis mencatat hadir saat dibuka
   (tanpa tombol "Saya Hadir"; tombol hanya muncul sebagai ulangi bila gagal).
6. **Barcode publik kegiatan terbuka** — `publik_token` + endpoint
   `GET /api/admin/kegiatan/{id}/publik-qr`, `GET/POST /api/hadir/{token}`, halaman
   `/hadir/:token` (`PublicHadir.jsx`): cukup isi NAMA, tanpa login/kode akses.
   Nama yang cocok dengan peserta terdaftar → absen peserta; lainnya → dicatat sebagai tamu.
   Nama peserta yang tidak sesuai filter gender ditolak.

Catatan: atas permintaan user, revisi ini TIDAK diuji oleh testing agent (uji manual sendiri).
Verifikasi yang sudah dilakukan: curl endpoint baru + screenshot alur admin, /hadir, dan
auto-hadir /absen.

## Tambahan (2026-09-15, lanjutan)
- **Status pernikahan peserta** — field baru `marital` (`belum_menikah|sudah_menikah`, divalidasi
  `MARITAL_OPTIONS`). Dropdown tersedia di: form **Tambah Peserta**, **Detail Peserta** (admin/
  pengurus), serta **Profil Saya** (ProfileModal & ProfilTab) sehingga peserta boleh mengisi
  sendiri. Tidak ditampilkan sebagai kolom tabel (sesuai permintaan). Dikirim lewat
  `POST/PATCH /api/admin/users*` dan `PATCH /api/me/profile`, tampil di `public_user()`.
- **Daftar tamu terpisah di laporan** — `build_laporan()` mengembalikan `total_tamu` + `tamu`
  (nama, kegiatan, tanggal, jam hadir, dicatat oleh). Komponen `TamuLaporanList.jsx` dipakai di
  halaman Laporan admin & laporan publik. Export Excel menambah sheet **"Daftar Tamu"** +
  baris Total Tamu di Ringkasan; export PDF menambah tabel **Daftar Tamu** di bawah rincian.

Verifikasi mandiri (tanpa testing agent, sesuai permintaan user): PATCH marital admin & profil
sendiri (nilai invalid ditolak → null), laporan JSON `total_tamu`, sheet Excel "Daftar Tamu",
PDF 223 KB terbentuk, dan screenshot UI (laporan tamu, form tambah, detail peserta).

## FASE 9 (2026-09-16) — Pengelompokan Lanjutan, Sesi Kegiatan, Pintasan Barcode Peserta

Permintaan user (3 poin) — SELESAI, diuji manual (user minta TIDAK memakai testing agent).

### 1. Pengelompokan Lanjutan DIBUKA (sebelumnya "SEGERA HADIR")
- Field kegiatan baru: `marital_filter` (`semua|belum_menikah|sudah_menikah`) dan
  `age_filter` (daftar; kosong = semua usia).
- Kelompok usia dihitung OTOMATIS dari `dob`: anak 0–12, remaja 13–19, muda 20–35,
  dewasa 36–55, lansia 56+ (`AGE_GROUPS`, `age_from_dob()`, `age_group_of()`).
- `match_gender_filter()` (nama dipertahankan, dipakai ~15 endpoint) kini memeriksa
  jenis kelamin + status pernikahan + kelompok usia. `peserta_query_for()` menambahkan
  filter `marital` di level Mongo; usia disaring in-memory.
- `kegiatan_filter_labels()` → daftar label (mis. ["Khusus Perempuan","Khusus Usia Lansia"])
  dipakai badge UI + pesan penolakan absen (`assert_gender_eligible`, absen kode akses,
  absen mandiri QR).
- `serialize_kegiatan()` & `public_kegiatan_info()` mengirim `marital_filter`,
  `age_filter`, `filter_labels`.
- Peserta yang `dob`/`marital` belum diisi TIDAK masuk kegiatan khusus (ada peringatan
  di form kegiatan agar dilengkapi lewat menu Peserta).
- UI: blok "Pengelompokan Lanjutan — AKTIF" di form kegiatan (tombol status pernikahan +
  multi-pilih kelompok usia + tombol "Semua Usia"). Badge filter tampil di kartu kegiatan,
  halaman detail, jadwal peserta, dan halaman absensi publik.

### 2. Kegiatan 1 hari beberapa waktu/SESI (pagi/sore/malam) — rekap TERPISAH
- `POST /api/admin/kegiatan` menerima `sessions: [{label,start_time,end_time}]` (maks 6).
  Setiap sesi dibuat sebagai DOKUMEN KEGIATAN TERSENDIRI yang terhubung lewat
  `session_group_id` + `base_name`, `session_label`, `session_index`, `session_total`.
  Nama tersimpan "Nama Kegiatan (Pagi)" agar rekap/laporan/WA jelas.
- Konsekuensi (SUMBER BUG yang dilaporkan user): absensi, rekap, kode akses 6 digit,
  barcode/QR, tindak lanjut, dan laporan otomatis TERPISAH per sesi. Peserta yang hadir
  sesi pagi TIDAK terhitung hadir di sesi sore/malam, dan peserta lain tetap muncul
  (status alpha) pada rekap sesi berikutnya. Terbukti via uji: rekap Pagi 1 hadir/1 alpha,
  rekap Malam 2 alpha, laporan menampilkan 2 baris terpisah.
- Bisa digabung dengan "kegiatan berulang 4 minggu" (occurrences × sesi).
- UI: checkbox "Beberapa waktu dalam 1 hari (pagi/sore/malam)" + editor daftar sesi
  (nama waktu dengan preset Pagi/Siang/Sore/Malam, jam mulai/selesai, tambah/hapus).
  Daftar kegiatan menggabungkan sesi 1 grup menjadi SATU kartu (`SessionGroupCard`,
  `groupSessions()`), tiap sesi punya baris sendiri + persentase & H/I/A, klik → halaman
  detail sesi tersebut.

### 3. Barcode di dashboard peserta
- Beranda peserta: kartu pintasan "Barcode Saya" (`button-goto-barcode`) → tab Barcode
  (halaman QR pribadi rotating, bisa di-Download) + pintasan "Scan Barcode"
  (`button-goto-scan`). Label tab bawah "QR Saya" → "Barcode".

### Verifikasi manual
curl: buat kegiatan 2–3 sesi (dokumen terpisah + counts), absen sesi Pagi lalu bandingkan
rekap Pagi vs Malam, laporan per_kegiatan 2 baris, filter usia lansia (hanya 1 dari 2 peserta),
filter sudah menikah, penolakan absen peserta tidak sesuai (400 + pesan jelas).
Screenshot: form kegiatan (editor sesi + Pengelompokan Lanjutan AKTIF), kartu grup sesi,
beranda peserta (pintasan barcode), halaman Barcode Saya.
Data uji sudah dihapus kembali dari database.

## FASE 10 — Rekap Gabungan Sesi, Salin Jadwal, Kelengkapan Data (SELESAI)
Permintaan user (3 fitur, tanpa testing agent — verifikasi manual curl + screenshot):

### 1. Rekap Gabungan 1 Hari (semua sesi pagi/sore/malam)
- `GET /api/admin/kegiatan/{kegiatan_id}/rekap-gabungan` — `kegiatan_id` boleh salah satu
  sesi dari grup (`sesi_group_docs()` mengambil semua dokumen dengan `session_group_id` sama).
  Mengembalikan `sessions[]` (counts per sesi) dan `rows[]` (status/arrival_time per sesi,
  `null` bila tidak termasuk daftar sesi). Agregat lintas sesi tidak lagi dikembalikan.
- UI: `SesiExtras.jsx` → `RekapGabunganModal` menampilkan persentase/status per sesi dan
  tabel jamaah × sesi dengan pencarian; tidak ada ringkasan atau filter hadir lintas sesi.
  Tombol: `SessionGroupCard` di daftar kegiatan
  (`sesi-rekap-gabungan-{gid}`), kartu info detail sesi (`detail-rekap-gabungan`), dan
  menu Aksi Kegiatan (`detail-opsi-gabungan`).

### 2. Salin Jadwal Sesi ke tanggal lain
- `POST /api/admin/kegiatan/{kegiatan_id}/salin` body `{dates: [YYYY-MM-DD,...]}` (1–12
  tanggal; `date` tunggal juga diterima). Menyalin seluruh grup sesi (label, jam, jenis,
  pengajar, materi, lokasi, audience, semua filter peserta) ke tiap tanggal dengan
  `session_group_id` BARU per tanggal, kode akses & `akses_token` baru, status open,
  absensi TIDAK disalin, field `copied_from`. Kegiatan tunggal (bukan sesi) juga bisa disalin.
  Tolak bila tanggal tujuan = tanggal asal. Log aktivitas `salin_kegiatan`.
- UI: `SalinJadwalModal` (pratinjau pola sesi, chip cepat Besok / Minggu depan /
  4 minggu ke depan, daftar tanggal multi, tombol "Salin ke N tanggal (M jadwal)").
  Tombol: `SessionGroupCard` (`sesi-salin-jadwal-{gid}`), `KegiatanCard` tunggal
  (`kegiatan-salin-{id}`), detail (`detail-salin-jadwal`, `detail-opsi-salin`).
  Setelah sukses di daftar: otomatis pindah ke bulan tanggal tujuan pertama.

### 3. Kelengkapan Data (tanggal lahir / status pernikahan kosong)
- `GET /api/admin/users/kelengkapan` (didefinisikan SEBELUM `/admin/users/{user_id}`) →
  {total_peserta, belum_lengkap, lengkap, missing_dob, missing_marital, rows[{id,name,
  phone,gender,status,dob,marital,missing[],missing_labels[]}]}.
- UI Peserta (`Peserta.jsx`): chip filter baru "Data Belum Lengkap" (`filter-incomplete`),
  banner kelengkapan (`kelengkapan-banner`) dengan hitungan tgl lahir/status nikah kosong
  + tombol "Tampilkan daftar", kolom tabel "Kelengkapan" (badge "Lengkap" / "Tgl lahir
  kosong" / "Status nikah kosong"), keterangan di baris versi HP. Helper `dataMissing(u)`.
- UI Dashboard admin: kartu peringatan `dashboard-kelengkapan` (klik → menu Peserta).

### Catatan
- `KegiatanCard` diubah dari `<button>` menjadi `<div>` berisi tombol buka
  (`kegiatan-card-open-{id}`) + tombol salin, agar tidak ada nested button.
- Verifikasi: curl ketiga endpoint (rekap gabungan Ibu Jamaah H+A=1/2, Pak Pengurus A+I,
  salin 2 tanggal → 4 jadwal dengan kode akses baru, tolak tanggal sama), screenshot
  dashboard, halaman peserta (filter), daftar kegiatan, modal rekap gabungan, modal salin,
  halaman detail sesi + submit salin "Besok" sukses.

## FASE 11 — Notifikasi Login & Pantau Login (SELESAI)
Pilihan user: notifikasi cukup pesan saat login berhasil (tanpa riwayat di profil);
Pantau Login = panel ringkas Dashboard + halaman penuh; TANPA fitur keluarkan paksa.

### Backend
- Koleksi baru `login_events`: {_id uuid, user_id, name, roles, at (ISO WITA), date
  (YYYY-MM-DD WITA), device {os, browser, kind(hp|tablet|komputer|lainnya), label}, ua, ip,
  is_new_device}. `parse_device()` (parser User-Agent sederhana), `client_ip()`
  (X-Forwarded-For / X-Real-IP).
- `record_login_event()` dipanggil di `POST /auth/login`: simpan event, set
  `users.last_login_at`, `last_login_device`, `$inc login_count`. Respons login kini berisi
  `login_info` {at, device, ip, is_new_device, first_login, login_count, previous_at,
  previous_device}. Tidak pernah melempar error.
- `GET /api/staff/login-monitor?date_from&date_to&q&limit` (admin & pengurus) →
  {today, summary{today_logins, today_users, total_peserta, sudah_login, belum_login,
  ratio_login}, tren[7 hari]{date, logins, users}, events[], never_logged_in[]}.
  BACKFILL sekali per user: peserta tanpa `last_login_at` & belum `login_backfilled`
  dicek ke `activity_logs` (action "login") → isi last_login_at ("Riwayat lama") agar
  peserta yang login sebelum fitur ini tidak salah dihitung "belum pernah login".
- `GET /api/staff/login-monitor/user/{user_id}` → {user{...login_count,last_login_*},
  devices[{label,count}], events[]}.

### Frontend
- `Login.jsx`: `showLoginNotice()` — toast sukses "Selamat datang, X" dengan deskripsi
  "Login <waktu WITA> · <perangkat>" + "Login sebelumnya: ..." (atau "Ini login pertama").
  Bila perangkat baru → toast peringatan "login dari perangkat baru … Bukan Anda? ganti
  kata sandi". Berlaku untuk semua akun (admin/pengurus/peserta).
- `PantauLoginView.jsx` (menu baru "Pantau Login", admin & pengurus, `nav-pantau-login`):
  4 kartu ringkasan (login hari ini, peserta pernah login, belum pernah login, grafik
  batang 7 hari), filter nama + rentang tanggal + chip Hari ini/7 hari/Semua, tab "Login
  Terbaru" (tabel: nama+badge perangkat baru, waktu WITA & relatif, perangkat, IP, peran,
  tombol Riwayat) dan tab "Belum Pernah Login" (daftar + status aktivasi). Auto-refresh
  60 detik. `LoginDetailModal` = riwayat per peserta (total login, login terakhir,
  perangkat yang dipakai, daftar event).
- `DashboardView.jsx`: panel "Pantau Login" ringkas (3 angka + 6 login terbaru, tombol
  "Lihat semua" → menu Pantau Login), refresh 60 detik.

## FASE 12 — 8 Revisi (2026-09-21) — SELESAI (uji manual curl + screenshot, tanpa testing agent)
1. **Rekap sesi jadi LINK**: `POST /api/admin/kegiatan/{id}/share-gabungan` → token grup
   (`group_share_token`, 7 hari) + publik `GET /api/rekap-gabungan/{token}` dan halaman
   `/rekap-gabungan/:token` (`PublicRekapGabungan.jsx`) berisi **bar persen dan status
   masing-masing sesi**. Ringkasan agregat "hadir minimal 1 sesi"/"hadir semua sesi" telah
   dihapus; modal rekap menyediakan "Bagikan ke WhatsApp" dan "Salin Tautan".
   Halaman `/rekap/:token` biasa juga dapat bar persen (hadir/izin/alpha + gender).
2. **Kolom baru per sesi**: `SessionInput` + dokumen kegiatan menerima `teacher/material/location`
   per sesi (kosong = warisi kegiatan induk). Form Tambah Kegiatan punya 3 input per baris sesi
   (`keg-session-teacher-i`, `-material-i`, `-location-i`); kartu sesi & rekap menampilkannya.
3. **Kata "barcode" dihapus di area peserta**: tab "QR Saya", judul "QR Pribadi Saya",
   pintasan "QR Pribadi Saya" & "Scan QR Kegiatan".
4. **Anti dobel sesi**: helper `attended_other_sessions()` + `assert_not_attended_other_session()`.
   Peserta yang sudah HADIR di sesi lain hari yang sama: ditolak (400) di semua jalur absen
   (admin, kode akses, scan QR, absen mandiri), dan di daftar absen namanya ditandai
   "Sudah hadir sesi X" + tombol dimatikan. Tidak lagi dihitung total/alpha
   (`counts.sudah_sesi_lain`).
5. **QR kegiatan harian**: `kegiatan_barcode_expiry` = akhir hari kegiatan (23:59:59 WITA);
   `ensure_absen_token` memakai SATU token untuk semua sesi hari itu; `kegiatan_by_absen_token()`
   mengarahkan ke sesi yang sedang berjalan.
6. **Lonceng peserta berangka**: `GET /api/me/updates` (kegiatan mendatang + pengumuman,
   waktu dinormalkan ke UTC). Badge angka + panel notifikasi di `PesertaArea.jsx`,
   auto-refresh 60 detik, tanda "sudah dibaca" di localStorage `upd_seen_<id>`.
7. **Musyawarah Pleno + share link**: kategori `pleno` (`MUSY_CATEGORIES`/`MUSY_LABEL`),
   tab "Pleno", `POST /api/staff/musyawarah/{id}/share` → `/musyawarah/:token`
   (`PublicMusyawarah.jsx`), tombol "Share Link ke WA" & "Salin Tautan"; PDF ikut label Pleno.
8. **Pantau Login khusus admin**: endpoint `login-monitor*` kini `require_admin` (pengurus 403),
   menu & panel dashboard disembunyikan untuk pengurus.

Script verifikasi: `/app/tests/fase12_check.py`.

### Revisi Rekap Gabungan (2026-09-21, lanjutan FASE 12)
- Peserta yang sudah HADIR di sesi lebih awal → kolom sesi berikutnya berstatus `exempt`
  (ditampilkan ✓ abu-abu, bukan Alpha) pada sesi yang tidak diwajibkan.
- Rekap versi terdahulu juga menampilkan metrik lintas sesi dan badge "Wajib N sesi".
  Keduanya sudah dihapus; tampilan kini hanya berfokus pada status setiap sesi.

## FASE 13 — Sesi Wajib & Rekap Bulanan (2026-09-21) — SELESAI (uji manual, tanpa testing agent)
- **Aturan sesi wajib**: `SessionInput.required` (default True) → dokumen `session_required`,
  ikut di `serialize_kegiatan` & Salin Jadwal. Checkbox "Sesi ini WAJIB dihadiri" per baris sesi
  di form Tambah Kegiatan (`keg-session-required-i`).
  Rekap gabungan: `sessions[].required`, baris jamaah membawa `required_labels`
  → badge **"Wajib Pagi + Sore"** (bukan lagi "N sesi"); sesi opsional yang tidak diabsen
  berstatus `optional` (titik ungu) dan TIDAK dihitung Alpha.
- **Rekap Absen Bulanan** (`GET /api/staff/rekap-bulanan?month=YYYY-MM`, require_staff → admin &
  pengurus): 1 pertemuan = 1 hari kegiatan (hadir di salah satu sesi WAJIB = hadir pertemuan itu).
  Mengembalikan `total_pertemuan`, ringkasan (rata-rata, rajin ≥80%, cukup, jarang <50%,
  belum pernah hadir), `rows` per jamaah (hadir/pertemuan, izin, alpha, ratio, last_date,
  kelompok) diurutkan dari yang paling jarang hadir, serta `per_pertemuan`.
- Menu baru **Rekap Bulanan** (`RekapBulananView.jsx`, ikon CalendarRange) untuk admin & pengurus:
  navigasi bulan, 4 kartu statistik, pencarian nama, filter Semua/Jarang/Belum hadir/Rajin,
  bar persen per jamaah + badge status, daftar pertemuan berbar, tombol "Salin Ringkasan" (teks WA).

## FASE 14 — Tautan Bulanan, Loading Global, Pisah L/P, Ringkas Sesi (2026-09-21)
- **Salin Ringkasan → Salin Tautan + Bagikan ke WhatsApp**: `POST /api/staff/rekap-bulanan/share?month=`
  (koleksi `bulanan_links`, token permanen per bulan) + publik `GET /api/rekap-bulanan/{token}`
  dan halaman `/rekap-bulanan/:token` (`PublicRekapBulanan.jsx`) — bisa dibuka siapa pun,
  lengkap dengan filter nama, tab L/P, bar persen, dan rincian sesi.
- **Loading global (dihapus 2026-11-05)**: sebelumnya interceptor axios menghitung permintaan
  tertunda untuk menampilkan bar/pil "Memuat…" dan `SplashLoading` menjadi layar pembuka.
  Kini halaman memakai indikator pemuatan masing-masing; `SkeletonList` tetap dipakai untuk tabel.
- **Pisah L/P di rekap bulanan**: `gender` di respons (jamaah, hadir, pertemuan, izin, alpha,
  rajin, jarang, ratio per L & P) → 2 bar "Pisah Laki-laki & Perempuan" + tab filter L/P
  pada daftar jamaah (admin & halaman publik).
- **Ringkas sesi 1 bulan**: `per_sesi` (agregat per label sesi: berapa kali kegiatan, hadir/peserta,
  persen, wajib/opsional) + `per_pertemuan[].sesi` (rincian tiap sesi: jam, pengajar, materi,
  hadir/peserta, persen) → panel "Ringkasan Sesi Selama Sebulan" dan chip sesi di daftar pertemuan.

## 27 Sep 2026 — Peninjauan Update Terbaru + Data Contoh Preview
- Lingkungan preview dipulihkan: `qrcode`/`pillow` terpasang ulang (backend gagal start) dan
  `yarn install` (craco hilang) → backend & frontend RUNNING.
- Update terbaru yang ditinjau = commit `14f83d5` (FASE 14): tautan publik rekap bulanan +
  tombol WhatsApp, loading global, panel Pisah L/P, Ringkasan Sesi Sebulan.
- Ditambahkan `scripts/seed_demo.py`: 12 jamaah contoh (6 L / 6 P), 7 hari kegiatan September 2026
  (3 sesi: Pagi/Sore/Malam-opsional) dan 77 absensi → rekap bulanan menampilkan data nyata
  (7 pertemuan, rata-rata 63,3%, L 83,3% vs P 48,2%).
- Diverifikasi manual via screenshot (tanpa testing agent): panel admin Rekap Bulanan &
  halaman publik `/rekap-bulanan/JtTEuE5k-dW6ew`.

## FASE 15 — Sidebar Grouping, Ganti Peran Instan & Pengaduan Jamaah (27 Sep 2026, uji manual tanpa testing agent)
### Sidebar admin/pengurus jadi bergrup (AdminLayout.jsx)
- Dashboard (panel Pantau Login DIHAPUS dari dashboard).
- Grup **Peserta**: User/Jamaah · Bulk Data (halaman sendiri) · Cek Duplikat · Rekap Login
  (khusus admin, halaman sendiri) · Kelompok Sambung (dipindah ke grup Peserta).
- Grup **Kegiatan**: Daftar Kegiatan · Kode Akses · Scan Presensi · Pengumuman.
- Grup **Laporan & Rekap**: Laporan · Rekap Bulanan · Rekap Harian (ComingSoon).
- Menu tunggal: Musyawarah, Pengaduan Jamaah, Log Aktivitas (admin), Hak Akses (admin).
- Pengurus: Dashboard, grup Peserta (tanpa Rekap Login), grup Kegiatan, Musyawarah,
  grup Laporan, Pengaduan Jamaah. Pengurus kini boleh menghapus peserta
  (`DELETE /admin/users/{id}` & `/admin/users/bulk-delete` → require_staff).
### Halaman baru
- `KodeAksesView.jsx` + `GET /api/staff/kode-akses?month=` — tiap kegiatan otomatis punya kode
  akses 6 digit + tautan; tombol Salin Kode/Tautan, Bagikan WhatsApp, Lihat QR, Perbarui Kode.
  Pembuatan kode otomatis dicatat di Log Aktivitas (`buat_kode_akses`).
- `ScanPresensiView.jsx` + `GET /api/staff/scan-presensi?date=` — daftar kegiatan 1 tanggal
  beserta QR kegiatan (unduh/salin tautan) + tombol "Scan QR Jamaah" (kamera).
- `PesertaBulkView.jsx` — grid bulk data + Import Excel + Template.
- `PesertaDuplikat.jsx` + `GET /api/admin/users/duplikat` — grup nama kembar, tanda
  "Tanggal lahir sama", aksi Detail/Hapus.
- `PengaduanView.jsx` + `GET /api/staff/pengaduan`, `POST /api/staff/pengaduan/{id}/baca`.
- `HakAkses.jsx` dirombak: kolom pencarian (min 2 huruf) + daftar pemegang hak akses saat ini.
- Pengumuman Administrator/Pengurus: form satu kolom untuk pengumuman baru, perubahan,
  dan pengingat; template kegiatan mengisi pesan otomatis. Daftar mendukung filter pop-up,
  penting, dan arsip. Pop-up dijadwalkan per penerima, sekali tampil, dengan relasi jadwal
  yang dibaca langsung dari kegiatan; arsip dan catatan tersimpan pada dokumen pengumuman.
- Tombol **Umumkan** pada Daftar Kegiatan membuka form dengan kegiatan terpilih.
- Absen manual kegiatan: tombol status disingkat **H / I / A** (tooltip nama lengkap).
### Ganti peran tanpa logout
- `components/RoleSwitcher.jsx` (ActionModal) dipakai di header panel, sidebar, ProfileMenu,
  dan header area jamaah → klik langsung `navigate('/area/<role>')` tanpa keluar akun.
### Peran peserta
- Tab baru **Curhat** (`peserta/Pengaduan.jsx`): kategori Curhat/Saran/Pengaduan, opsi tanpa nama,
  kata pembuka yang baik, riwayat pesan + status "sudah dibaca pengurus".
  Backend: `POST/GET /api/me/pengaduan` (koleksi `pengaduans`, minimal 10 huruf).
- `peserta/TutorialQr.jsx` — tutorial 3 langkah, tampil di QR Saya (QR pribadi) & Scan (QR kegiatan).
- Banner kelengkapan data di Beranda peserta → mengarah ke tab Profil (akun pribadi).

### Revisi FASE 15 (27 Sep 2026, uji manual)
1. Tombol "Ganti Peran" di header panel DIHAPUS — cukup lewat menu profil (dropdown) & sidebar bawah.
2. Sidebar tidak lagi memakai dropdown: semua menu tampil datar dengan label seksi
   (PESERTA / KEGIATAN / LAPORAN & REKAP).
3. Menu "User / Jamaah" → **User**; tombol Bulk Data, Import Excel & Template dihapus dari halaman
   User (sudah ada di Bulk Data). Import Excel & Template juga dihapus dari halaman Bulk Data
   (khusus entri manual/tempel dari Excel).
4. Tutorial QR (pribadi & kegiatan) dipindah ke **dashboard jamaah** (Beranda), tidak lagi di
   halaman Scan/QR Saya.
5. Banner "data belum lengkap" di dashboard jamaah mengarah ke tab Profil (akun pribadi).
6. Panel **Kesan & Pesan Kegiatan** di dashboard jamaah (`peserta/KesanPesan.jsx`):
   daftar kegiatan yang dihadiri 30 hari terakhir → modal Suka / Tidak Suka + kesan & pesan
   (maks 3000 huruf), status "terkirim". Backend `GET/POST /api/me/kesan-pesan`
   (koleksi `feedbacks`, hanya kegiatan yang benar-benar dihadiri; upsert per jamaah+kegiatan).
   CATATAN: fitur foto selfie pada contoh screenshot BELUM dibuat.

### 27 Sep 2026 — Komentar kode + teks PR
- Ditambahkan komentar penjelas 1 baris di file-file yang diubah sesi ini (AdminLayout, Peserta,
  PesertaBulkView, PesertaDuplikat, KodeAksesView, ScanPresensiView, PengaduanView, HakAkses,
  peserta/Pengaduan, peserta/KesanPesan, peserta/TutorialQr, peserta/Beranda).
- Deskripsi Pull Request siap tempel diberikan ke user (branch "update - terbaru"); PR dibuat
  manual di GitHub.com karena Save to GitHub hanya push branch.

## FASE 16 — Tema "Clean" + Ruang Teduh + Perbaikan Peran (28 Sep 2026, uji manual)
### Tema baru (pilihan user: opsi B dipadukan opsi A)
- Palet: latar off-white `#FAFAF8`, kartu putih, garis hairline `#E8E8E4`, satu aksen indigo kalem
  `#3730A3` (soft `#EEEFFB`, deep `#312E81`, hover `#2A2480`). Semua hex hijau lama
  (#0D5C3A/#094229/#065F46/#E8F5EE/#F0FAF4/dll) dimigrasi otomatis di 63 file.
- Font: body **Hanken Grotesk**, heading **Instrument Sans** (index.css ditulis ulang + token CSS
  dan variabel shadcn disesuaikan). Animasi masuk halus `riseIn` untuk tiap halaman.
- Sidebar panel kini **putih dengan border hairline**, item aktif indigo lembut; header & konten
  lebih lapang (`py-8 sm:py-10`, sidebar 264px).
### Ruang Teduh (pengganti nama Pengaduan/Curhat di semua peran)
- `admin/RuangTeduhView.jsx` & `peserta/RuangTeduh.jsx` (file Pengaduan lama dihapus).
- 6 jenis pesan: Curhat/Konsultasi, Saran & Masukan, Pengaduan, Permohonan Doa, Kendala Hadir,
  Pertanyaan Keagamaan (dikirim backend lewat `GET /api/me/pengaduan`).
- Batas pesan **5000 huruf** (`PENGADUAN_MAX`), minimal 10 huruf.
- Hapus riwayat: `DELETE /api/me/pengaduan/{id}`, `DELETE /api/me/pengaduan` (semua, milik sendiri),
  `DELETE /api/staff/pengaduan/{id}`, `DELETE /api/staff/pengaduan` (semua, tercatat di Log Aktivitas).
### Peran & dashboard
- Label peran: **Adminator / Pengurus / Peserta** (`src/lib/roles.js` → `roleLabel`, `rolesLabel`).
- Tombol "Ganti Peran" di sidebar dihapus (cukup dari menu profil).
- Akun berperan tunggal (mis. jamaah) **langsung masuk areanya** tanpa halaman Pilih Peran
  (Login.jsx `autoRoleTarget` + redirect di RoleDashboard).
- Judul dashboard: label peran + "Selamat datang, {nama} 👋" (admin/pengurus & jamaah).
- Kartu **"Lengkapi Profil Kamu"** di dashboard jamaah: persentase + bar + daftar data kosong,
  tap → tab Profil (`profileCompletion` dari 10 field termasuk foto). Diuji: Budi Santoso 60%.

### Revisi FASE 16 (28 Sep 2026, uji manual)
- Aksen indigo dihapus → **tema monokrom**: putih/off-white dengan aksen hitam `#111114`
  (soft `#F1F1EE`, hover `#000000`); warna grafik sekunder jadi abu netral `#9CA3AF`.
  Token shadcn di index.css disesuaikan (primary/ring/accent → hitam).
- **Lonceng notifikasi Ruang Teduh** (`components/RuangTeduhBell.jsx`) di header panel
  admin/pengurus: angka pesan belum dibaca (polling 45 detik), klik langsung membuka Ruang Teduh.
  Backend baru: `GET /api/staff/pengaduan/unread-count`.
- Jenis pesan **Permohonan Doa dihapus** → tersisa 5: Curhat/Konsultasi, Saran & Masukan,
  Pengaduan, Kendala Hadir, Pertanyaan Keagamaan.

### Revisi FASE 16 lanjutan (28 Sep 2026, uji manual)
- Area jamaah: header hitam diganti **putih dengan tulisan hitam** (border hairline), latar `#FAFAF8`;
  ikon lonceng/keluar jadi abu gelap dengan hover lembut, badge notifikasi hitam.
- **Semua QR jadi hitam**: `make_qr_data_url` fill_color `#0D5C3A` → `#111114` (berlaku untuk QR
  pribadi jamaah, QR absen kegiatan, QR kode akses, QR pendaftaran publik — semuanya digenerate
  saat request, jadi langsung ikut berubah). Warna judul PDF & header Excel juga jadi hitam.

### Revisi teks (28 Sep 2026)
- Judul kartu peran dibersihkan dari teks dalam tanda kurung: **Adminator**, **Pengurus**, **Peserta**
  (sebelumnya "Adminator (Pengelola Sistem)", "Pengurus (Petugas Sesi)", "Peserta / Jamaah").
  Kartu peran juga dibuat monokrom mengikuti tema.
- Kata **"jamaah" diganti "peserta"** di seluruh antarmuka (26 file frontend) dan pesan backend,
  termasuk kunci `gender.*.jamaah` → `gender.*.peserta` (frontend & backend diubah serempak).
  Akun contoh "Ibu Jamaah" di database ikut diganti menjadi "Ibu Peserta".

## FASE 17 — Rekap Berwarna, Persen Ringkas & Rekap Harian Aktif (28 Sep 2026, uji manual)
- **Halaman rekap dikecualikan dari tema monokrom** (`admin/rekapUtils.jsx`): palet hijau (hadir),
  kuning (izin), merah (alpha), teal (aksen), biru/pink (L/P). `PercentBar` default kembali hijau,
  sehingga rekap publik & rekap gabungan ikut berwarna.
- **Rekap Bulanan**: daftar peserta kini memakai **chip persen ringkas** (bukan bar batangan) +
  baris keterangan hitungan tiap peserta, mis. "Hadir 5× (71,4%) + Izin 1× (14,3%) +
  Alpha 1× (14,3%) = 100% dari 7 pertemuan". Ditambah blok "Keterangan hitungan" di bawah tabel
  (rumus persen, penjumlahan 100%, arti warna).
- **Rekap Harian diaktifkan** (`admin/RekapHarianView.jsx`, ganti halaman ComingSoon):
  navigasi tanggal, kartu Peserta/Hadir/Izin/Alpha, bar kehadiran tiap sesi + keterangan hitungan,
  pisah L/P, daftar peserta dengan chip persen + keterangan + rincian status per sesi (bisa dibuka),
  serta blok keterangan hitungan.
  Backend baru: `GET /api/staff/rekap-harian?date=YYYY-MM-DD` (rincian sesi, status per peserta,
  status hari, rasio hadir/izin/alpha, ringkasan gender) + helper `_tanggal_indo`.
- **Area peserta**: kartu Riwayat Kehadiran memakai warna rekap dan menampilkan keterangan
  hitungan bulan ini beserta rumus persennya.

### FASE 17 lanjutan — Tautan Publik Rekap Harian (28 Sep 2026, uji manual)
- Backend: `build_rekap_harian()` dipisah dari route; tambah `POST /api/staff/rekap-harian/share`
  (token permanen per tanggal di koleksi `harian_links`, teks WhatsApp otomatis, tercatat di
  Log Aktivitas sebagai `bagikan_rekap_harian`) dan `GET /api/rekap-harian/{token}` (publik).
- Frontend: panel "Bagikan rekap hari ini" di Rekap Harian (tombol WhatsApp + Salin Tautan +
  kotak tautan) dan halaman publik `pages/PublicRekapHarian.jsx` pada rute `/rekap-harian/:token`.
- Halaman publik memuat: tanggal & nama kegiatan, kartu Peserta/Hadir/Izin/Alpha, bar kehadiran
  tiap sesi (pengajar, lokasi, materi) + keterangan hitungan, pisah L/P, pencarian nama,
  daftar peserta dengan chip persen + keterangan + rincian status tiap sesi (bisa dibuka),
  serta blok keterangan rumus persen.
- Diuji: tautan `/rekap-harian/u8TprXBkjQZ4ug` (23 Sep 2026) terbuka tanpa login, 3 sesi, 14 peserta.

## FASE 18 — Peran Guru, Notifikasi Semua Fitur, Kalender & Undangan Penting (2 Okt 2026, uji manual tanpa testing agent)

### Peran & menu baru
- `VALID_ROLES` backend kini `["admin","pengurus","guru","peserta"]`. Label `guru` = "Guru / Pengajar"
  (`lib/roles.js`), kartu peran baru di `RoleDashboard`, dan area `pages/GuruArea.jsx`
  (Beranda "Segera Hadir" + tab Bantuan). Role `guru` bisa dicentang di Hak Akses & Detail Peserta.
- **Program Pembelajaran** (admin saja) — menu sidebar baru, memakai `ComingSoon`.
- **Bantuan** — `components/BantuanView.jsx` (Segera Hadir) tersedia di panel admin/pengurus
  (menu sidebar), area Guru (tab), dan area Peserta (ikon perisai bantuan di header).
- **Kalender Kegiatan** — menu sidebar baru (`admin/KalenderView.jsx`): grid bulan + jumlah kegiatan
  per tanggal, panel rincian tanggal terpilih (sesi, pengajar, lokasi, H/I/A, persen).

### Notifikasi semua fitur
- Backend: `GET /api/notifications` (agregat Ruang Teduh belum dibaca, Kegiatan baru, Pengumuman,
  Musyawarah, Undangan Penting; peserta hanya melihat yang relevan dengan penyaringan kegiatan) dan
  `POST /api/notifications/read` (tanda sudah dibaca per user di koleksi `notif_reads`).
- Frontend: `components/NotificationBell.jsx` menggantikan `RuangTeduhBell` di panel admin/pengurus
  (dropdown berisi daftar notifikasi, klik langsung membuka menunya). Lonceng peserta memakai
  endpoint yang sama dan menampilkan jenis undangan/musyawarah.

### Perbaikan fitur absensi
- **Form Tambah/Edit Kegiatan baru** (`admin/KegiatanFormModal.jsx`, dipisah dari `KegiatanView.jsx`):
  modal portal berseksi (Informasi / Tanggal & Waktu / Peserta), bottom-sheet di HP dan dialog lebar
  di PC, tombol simpan selalu terlihat di footer.
- **Mode ceklis peserta tertentu**: field baru `participant_ids` pada kegiatan
  (KegiatanInput/Update, `serialize_kegiatan`, `match_gender_filter`, label "Peserta Terpilih (n orang)").
  Komponen `components/PesertaPicker.jsx` (cari, centang semua, kosongkan) dipakai di form kegiatan.
- **Modal profil peserta** (`PesertaDetailModal.jsx`) dipindah ke portal + tampilan modal baru
  (handle bar di HP, header judul + nama).
- **Tab di detail kegiatan dirapikan** menjadi: Absen Manual, Scan Barcode, Tamu (kegiatan publik),
  Rekap / Laporan (`admin/KegiatanRekapPanel.jsx` — tautan publik + QR + bagikan WhatsApp),
  Pesan / Kesan, dan Undangan Penting. Tab Barcode Publik, Tidak Hadir Kemarin, dan Kode Akses
  dihapus dari daftar; aksi "Bagikan Rekap" & "Pengingat WhatsApp" dihapus dari menu Aksi Kegiatan.
- **Filter laporan keaktifan** di Rekap per Peserta: Semua / Rajin Kegiatan (≥80%) / Cukup (50–79%) /
  Jarang (<50%) / Belum Pernah Hadir, lengkap dengan jumlah per kategori.

### Undangan Penting (fitur baru)
- Backend: `GET|POST|DELETE /api/staff/kegiatan/{id}/undangan` (koleksi `undangans`, 1 dokumen per
  kegiatan: daftar `user_ids` + pesan, tercatat di Log Aktivitas) dan `GET /api/me/undangan`.
- Frontend: tab `admin/UndanganPenting.jsx` (ceklis peserta + pesan + batalkan) dan kartu
  `pages/peserta/UndanganSaya.jsx` di beranda peserta; undangan juga muncul di lonceng notifikasi.

### Hasil uji manual (curl + screenshot)
- Kegiatan mode ceklis 3 peserta → rekap hanya 3 nama, label "Peserta Terpilih (3 orang)".
- Undangan terkirim ke 2 peserta → muncul di lonceng admin (2 notifikasi) & beranda peserta
  (Umi Kulsum), `POST /notifications/read` menurunkan hitungan jadi 0.
- Kalender Oktober 2026 menampilkan 1 kegiatan (5 Okt), filter laporan September: Jarang 12 orang,
  Belum Pernah Hadir 2 orang. Area Guru tampil setelah role `guru` diberikan ke Budi Santoso.

### Backlog berikutnya
- P1: isi Program Pembelajaran & Bantuan (masih Segera Hadir), menu khusus role guru.
- P1: unduh PDF/Excel rekap harian; daftar tautan bagikan yang bisa dinonaktifkan.
- P2: kirim undangan penting via WhatsApp massal; grafik tren bulanan; rekap per kelompok sambung.

## FASE 19 — Pusat Bantuan & Mode Demo Terpisah (2 Okt 2026, uji manual tanpa testing agent)

### Pusat Bantuan (menggantikan "Segera Hadir")
- `components/BantuanView.jsx` kini berisi 3 bagian: **Panduan Pemakaian** (tab Peserta /
  Pengurus / Adminator, masing-masing 5–6 langkah bernomor), **Tanya Jawab** (8 pertanyaan,
  accordion), dan **Hubungi Pengurus**.
- Backend baru: `GET /api/bantuan/kontak` — daftar akun admin/pengurus aktif beserta nomor,
  tautan `wa.me` (nomor 08… otomatis jadi 62…), dan email. Dipakai di bagian Hubungi Pengurus.
- Halaman ini dipakai di panel admin/pengurus (menu Bantuan), area Guru (tab Bantuan), dan
  area Peserta (ikon Bantuan di header).

### Mode Demo (database terpisah)
- Backend memakai **proxy database kontekstual**: `_db_real = client[DB_NAME]`,
  `_db_demo = client[DB_NAME + "_demo"]`, dipilih lewat `ContextVar` (`use_demo_db`,
  `is_demo_ctx`). Semua query lama tetap memakai nama `db`, jadi tidak ada perubahan query.
- Token JWT membawa klaim `demo`; `get_current_user` dan `/auth/refresh` memilih database
  sesuai klaim. `/auth/login` mencari akun di data real dulu, lalu di data demo.
- `ensure_demo_init()` menyiapkan index, kelompok, QR publik, dan 3 akun demo
  (`demo`, `demopengurus`, `demopeserta` — sandi `demo1234`) di database demo.
- `public_user()` mengirim flag `demo`; frontend menampilkan `components/DemoBanner.jsx`
  (banner MODE DEMO) di panel admin, area Guru, dan area Peserta. Halaman masuk mendapat
  tombol **Coba Mode Demo** yang mengisi kredensial demo otomatis.
- `scripts/seed_demo_workspace.py` mengisi data contoh demo (6 peserta, 5 pertemuan × 2 sesi
  Sep–Okt 2026, 34 absensi).

### Hasil uji manual (curl + screenshot)
- Login `demo` → `demo=true`; `GET /admin/users` = 9 akun demo saja, kegiatan September = 8 sesi
  bernama "DEMO · …". Login admin real tetap melihat 14 akun & 21 sesi, tanpa nama "Demo".
- `GET /bantuan/kontak`: mode demo mengembalikan Admin/Pengurus Demo, mode real mengembalikan
  Administrator & Pak Pengurus (lengkap dengan tautan wa.me).
- UI: banner MODE DEMO tampil, tab panduan berpindah, accordion FAQ terbuka, kartu kontak
  menampilkan tombol WhatsApp/Telepon/Email.

### Backlog berikutnya
- P1: isi Program Pembelajaran (masih Segera Hadir) + menu khusus role Guru.
- P2: tombol "Reset Data Demo" (bersihkan database demo sekali klik).
- P2: unduh PDF/Excel rekap; kirim undangan penting via WhatsApp massal.

## FASE 20 — Program Pembelajaran & Panduan Bergambar (2 Okt 2026, uji manual tanpa testing agent)

### Program Pembelajaran (menggantikan "Segera Hadir")
- Jenjang tetap (13): **PAUD**, **Cabe Rawit 1–6**, serta Muda-Mudi = **Pra Remaja, Remaja,
  Pra Nikah 1–4** (konstanta `JENJANG` di backend, tidak diubah lewat UI).
- Backend baru (`/api/program/...`): `GET /program/jenjang`, `GET /program/{jenjang_id}`,
  `PUT /program/{id}/kurikulum`, `POST /program/{id}/materi`, `PATCH|DELETE /program/materi/{id}`,
  `POST /program/{id}/jadwal`, `DELETE /program/jadwal/{id}`, `POST /program/upload`,
  `GET /program/file/{file_id}`. Koleksi: `program_kurikulums`, `program_materis`,
  `program_jadwals`, `program_files`.
- Hak ubah: `require_program_editor` → **Adminator & Guru/Pengajar** saja (peran lain hanya melihat).
- Media pembelajaran: tautan (YouTube/Drive/bacaan) **dan unggah berkas** PDF/JPG/PNG/WEBP/GIF
  maksimal 10 MB ke **Emergent Object Storage** (`INTEGRATION_PROXY_URL` + `EMERGENT_LLM_KEY`,
  path `ekertalangu/program/{user_id}/{uuid}.{ext}`, referensi disimpan di MongoDB dengan
  `is_deleted`). Berkas disajikan ulang lewat backend (`/api/program/file/{id}`), bukan URL storage.
- Frontend `admin/ProgramPembelajaran.jsx`: daftar jenjang berkelompok, Kurikulum & Capaian
  (tujuan, metode & media, catatan pengajar), Materi & Media (pekan, uraian, chip tautan/berkas,
  tambah/edit/hapus), dan Jadwal Pembelajaran (hari, jam, pengajar, tempat). Dipakai di menu
  sidebar admin dan tab baru **Program Pembelajaran** di area Guru.
- `scripts/seed_program.py` mengisi kurikulum + 3–4 materi + 1 jadwal untuk ke-13 jenjang
  (varian PAUD / Cabe Rawit / Muda-Mudi), bisa dijalankan untuk data real maupun demo.

### Panduan Bergambar di Bantuan
- `scripts/capture_panduan.py` (Playwright) memotret layar asli aplikasi **memakai akun demo**
  dan menyimpannya ke `frontend/public/panduan/*.jpg` (17 gambar: 5 peserta tampilan HP,
  6 pengurus, 6 admin). Catatan: tangkapan ditulis dulu ke `/tmp` lalu disalin, karena menulis
  langsung ke `public/` memicu reload dev-server saat proses berjalan.
- `components/BantuanView.jsx`: setiap langkah panduan kini menampilkan tangkapan layarnya,
  bisa diklik untuk diperbesar (lightbox via `createPortal`). Panduan admin menambah langkah
  Program Pembelajaran dan Pantau Notifikasi.

### Hasil uji manual (curl + screenshot)
- `GET /program/jenjang` → 13 jenjang, `can_edit=true` untuk admin.
- Unggah `materi.png` → tersimpan di object storage, diunduh kembali 200 `image/png` 1064 byte.
- Materi PAUD dengan 1 tautan + 1 berkas tampil lengkap; jadwal PAUD (Ahad 08:00–09:30) tersimpan.
- UI: halaman Program Pembelajaran tampil untuk PAUD & Pra Nikah 1 (kurikulum, 4 materi, jadwal),
  panduan bergambar tampil untuk Peserta/Pengurus/Adminator, lightbox gambar berfungsi.

### Backlog berikutnya
- P1: catatan/capaian peserta per jenjang (penilaian), kaitkan jenjang ke data peserta.
- P2: tombol "Reset Data Demo"; unduh PDF/Excel rekap; undangan penting via WhatsApp massal.

## Pembaruan 2026-11-04 — Aktivasi dan kartu nama peserta
- Daftar akun memiliki tab kategori Semua, Peserta, Pengurus, Admin, Guru dan filter status/pencarian.
- Aktivasi massal hanya berlaku untuk akun berperan tunggal Peserta yang pending dengan tanggal lahir valid.
- Login awal peserta hasil aktivasi massal memakai nama sebagai username dan DOB format DDMMYYYY sebagai sandi sementara; login wajib dilanjutkan dengan ganti sandi dan lengkapi profil.
- Kartu nama mencetak nama + QR ID akun permanen, dalam orientasi vertikal maupun horizontal. QR permanen hanya untuk identifikasi; QR presensi tetap rotating.
- Akses Kartu Nama tersedia dari sidebar; pratinjau menunjukkan kartu yang dipilih dan orientasinya sebelum dicetak.
- Kotak centang pilih-semua dan tombol aktivasi menghitung hanya akun Peserta tunggal yang pending dengan tanggal lahir valid.
- Label pada kisi menu mobile memiliki tata letak kolom dan tinggi seragam agar tidak bergeser saat nama fitur terbungkus dua baris.

## Pembaruan Halaman Kartu Nama
- Pemilihan peserta mendukung pencarian nama dan nomor HP, filter status/kartu, serta pagination.
- Kendala kartu disimpan opsional per peserta (`tidak_punya_device`, `sepuh`, `lainnya`) dan dapat diterapkan massal.
- Pratinjau/cetak mendukung name tag A7, kartu ATM/KTP, kartu nama, dan QR saja; QR permanen serta tautan kartu menggunakan alur yang sudah ada.

## Pembaruan 27 Des 2026 — Desain ulang halaman Pilih Peran
- Latar hijau muda `#E6F3EC` + aksen radial; brand di atas (logo K1 → "E-Kertalangu Apps"
  → tagline); bar atas "Ganti Akun" + menu akun.
- Kepala rata kiri: "Masuk sebagai:" → nama akun → "Pilih Peran Anda" → "Anda memiliki N
  akses, silakan dipilih:" (N = jumlah peran yang bisa dibuka; "Halo Administrator" dihapus).
- Peran disusun grid 2 kolom kiri–kanan berupa kartu putih terpisah (ikon, panah, judul,
  keterangan; area tekan ±128px). Pemberitahuan login & banner data belum lengkap tetap.
- Diuji: E2E login 146/146 LULUS (Desktop + Mobile); halaman muat tanpa scroll.

## Pembaruan 27 Des 2026 — Desain ulang halaman Login (Opsi B)
- Latar hijau muda `#E6F3EC` + aksen radial hijau lembut; kartu putih di tengah.
- Susunan: logo K1 di atas → "E-Kertalangu Apps" → tagline "Absensi Digitalisasi Pengajian"
  → kartu "Masuk akun" → kolom "Nomor HP, email, atau nama" → kolom "Kata sandi" → catatan
  kecil → tombol Masuk → tombol teks "Lupa kata sandi?" → footer.
- Catatan kecil menyebut contoh `170894` (DDMMYY) atau `17081994` (DDMMYYYY).
- Subjudul "Selamat datang kembali…" dihapus — "Masuk akun" langsung diikuti kolom isian.
- Kolom 56px, tombol Masuk 58px dengan ikon panah, semua `data-testid` & logika tetap.
- Diuji: E2E login 146/146 LULUS (Desktop + Mobile); live preview diperbarui.

## Pembaruan 27 Des 2026 — Pemberitahuan login di Pilih Peran
- Pemberitahuan login di `/roles` tidak lagi berupa toast melayang; menjadi kartu di dalam
  halaman (di atas logo) berisi sapaan, waktu/perangkat login, login sebelumnya, peringatan
  perangkat baru, dan tombol tutup. Tidak menutupi logo, daftar peran, atau tombol Keluar.
- Helper `frontend/src/lib/toast.js`: `posisiToast()` (toast halaman tanpa bottom-nav di
  bawah layar) dan penyimpanan sementara pemberitahuan login di `sessionStorage`
  (`ekertalangu.loginNotice`) agar tidak hilang saat `PublicOnly` mengarahkan ulang.
- Uji E2E login memeriksa kartu pemberitahuan login (tampil, isi, tidak menutupi
  logo/tombol Keluar, bisa ditutup) — 146/146 pemeriksaan LULUS (Desktop + Mobile).

## Pembaruan 27 Des 2026 — Uji E2E login otomatis
- `tests/e2e_login_check.py` (Playwright) menguji login di viewport Desktop 1280×800 dan
  Mobile 390×844:
  - **Negatif**: kata sandi salah (401 + pesan error, tanpa cookie), tautan *Hubungi admin*
    setelah 3× gagal, batas percobaan (Desktop: percobaan ke-11 → 429) dengan identifier
    acak; lupa kata sandi (validasi kosong, dialog Batal, konfirmasi `reset-dob` — 200
    pesan generik atau 429 batas laju).
  - **Admin**: login → pilih peran → dashboard → reload (sesi bertahan) → keluar → guard
    `/area/admin` diarahkan ke `/login?next=...`.
  - **Peran lain (database DEMO)**: peserta (`demopeserta` → `/area/peserta`), akun nonaktif
    sementara (403 "Akun belum aktif"), akun pending (sandi tanggal lahir →
    `/lengkapi-akun`), dan guru (peran `guru` ditambahkan sementara ke `demopeserta` lalu
    dikembalikan; `/area/guru`). Akun/peran demo dibersihkan di blok `finally`.
- Opsi `--skip-demo` dan `--api-url`; kredensial admin dari env atau `backend/.env`;
  screenshot di folder sementara atau `--out`; dokumentasi di `docs/TESTING.md`.
- Diverifikasi: seluruh pemeriksaan LULUS untuk Desktop + Mobile; uji negatif kata sandi
  salah gagal dengan exit code 1.
