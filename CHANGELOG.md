# Changelog

Format: perubahan dikelompokkan per rilis/fase. Bahasa Indonesia.

---

## Pembaruan 27 Desember 2026 (Restyle admin 11 menu & navigasi bawah peserta)

- **Sidebar admin/pengurus menjadi 11 menu bergrup**: Dashboard; PESERTA (User, Kartu Nama,
  Pendataan); KEGIATAN (Kegiatan, Meja presensi, Musyawarah); LAPORAN (Rekap, Laporan
  masuk); LAINNYA (Bantuan, Pengaturan). Latar putih bersih, spasi longgar, label grup
  kecil abu, menu aktif berlatar hijau muda (#EAF4EF) dengan teks hijau (#0f6e56).
- **Halaman digabung sebagai tab** (route/tab lama tetap dialihkan, tanpa tautan mati):
  Rekap (Harian, Bulanan, Per peserta); Bantuan (Tutorial, Tanya jawab, Hubungi);
  Pengaturan (Hak akses, Sistem [Pemeliharaan, Periksa aplikasi, Cadangan data],
  Aktivitas [Aktivitas Login, Log Aktivitas], Kelompok sambung, Video cara pakai);
  Kegiatan (Daftar, Kalender, Pendaftaran).
- **User**: tombol utama "+ Tambah peserta"; menu "Alat data" berisi Import dari Excel,
  Export, Bulk data, Cek duplikat (dengan jumlah kembar), dan Kelola kelompok. Tab peran
  dan kolom pencarian memakai gaya garis bawah & kolom bulat abu muda.
- **Dashboard**: tiga angka berderet tanpa kotak, Perlu perhatian, Kegiatan terdekat, dan
  bagian Pengumuman (+ Buat pengumuman, Kelola semua).
- **Meja presensi** menjadi dua langkah: Pilih kegiatan dan Lama dipakai.
- **Peserta (HP)**: navigasi bawah 5 tombol — Beranda, Kegiatan, Scan (tengah), Ruang
  Teduh, Profil; Tutorial video dibuka dari baris di halaman Profil. Beranda diurutkan:
  Kegiatan berikutnya, Kehadiranmu, pengingat profil, "Tampilkan QR saya"; grafik & Kesan
  dan Pesan dilipat di bagian "Riwayat kehadiran & kesan". Profil: data wajib dulu,
  "Data tambahan (opsional)" bisa dilipat, tombol Simpan terlihat.
- Animasi seragam `admin-masuk` (fade + naik 8px, 200 ms, menghormati reduced-motion).
- Tidak mengubah API, logika, data, hak akses, maupun peran Guru/Wali.

## Pembaruan 27 Desember 2026 (Desain ulang halaman Pilih Peran)

- **Latar hijau muda** (`#E6F3EC`) + aksen hijau lembut, senada dengan halaman Login.
- **Brand di atas** (logo K1 → *E-Kertalangu Apps* → tagline), bar atas berisi tombol
  **Ganti Akun** dan menu akun.
- **Kepala halaman rata kiri**: *Masuk sebagai:* → nama akun → **Pilih Peran Anda** →
  *Anda memiliki **N** akses, silakan dipilih:* (N mengikuti jumlah peran akun; teks
  "Halo Administrator" dihapus).
- **Daftar peran jadi grid 2 kolom (kiri & kanan)** berisi kartu putih terpisah dengan ikon
  bulat, panah, judul, dan keterangan; area tekan ±128px. 2 akses → 2 kartu sejajar,
  4 akses → 2×2.
- Kartu pemberitahuan login (kini putih berbingkai hijau) dan banner data belum lengkap
  tetap dipertahankan; semua `data-testid` dan alur (redirect peran tunggal, peran aktif,
  ganti akun, keluar) tidak berubah.
- Diuji: E2E login **146/146 pemeriksaan LULUS** (Desktop 1280×800 + Mobile 390×844);
  halaman muat tepat tanpa scroll menyamping/vertikal.

## Pembaruan 27 Desember 2026 (Desain ulang halaman Login)

- **Latar hijau muda** (`#E6F3EC`) dengan aksen hijau lembut di bagian atas; kartu login
  putih bersih di tengah (bukan lagi latar abu).
- **Susunan vertikal**: logo K1 di atas → **E-Kertalangu Apps** → tagline *Absensi
  Digitalisasi Pengajian* → kartu **Masuk akun** → kolom isian → catatan kecil.
- Kolom lebih tinggi (56px) dengan teks lebih besar; tombol **Masuk** 58px dengan ikon
  panah; **"Lupa kata sandi?"** menjadi tombol teks lebar (bukan link kecil bergaris bawah).
- Catatan kecil: *"Pertama kali masuk? Gunakan tanggal lahir, contoh **170894** (DDMMYY)
  atau **17081994** (DDMMYYYY)."*
- Subjudul *"Selamat datang kembali…"* dihapus: judul **Masuk akun** langsung diikuti kolom
  isian agar kartu lebih ringkas.
- Semua `data-testid` dan logika lama dipertahankan (reset tanggal lahir, batas percobaan,
  tombol Hubungi admin, `next`, notifikasi login, dialog reset).
- Diuji: E2E login **146/146 pemeriksaan LULUS** (Desktop 1280×800 + Mobile 390×844);
  live preview integrated browser diverifikasi.

## Pembaruan 27 Desember 2026 (Pemberitahuan login di Pilih Peran)

- **Pemberitahuan login di `/roles` bukan lagi toast melayang**: tampil sebagai kartu di
  dalam halaman (di atas logo) berisi sapaan, waktu & perangkat login, login sebelumnya,
  peringatan perangkat baru, dan tombol tutup. Tidak lagi menutupi logo, daftar peran,
  atau tombol Keluar — baik di HP maupun laptop.
- Toast di halaman tanpa bottom-nav (`/lengkapi-akun`, `/login`, dll.) ditaruh di bawah
  layar lewat helper `posisiToast()` (`frontend/src/lib/toast.js`).
- Pemberitahuan login disimpan sementara di `sessionStorage` (`ekertalangu.loginNotice`)
  agar tidak hilang saat `PublicOnly` di `App.js` mengarahkan ulang ke `/roles`.
- Uji E2E login diperbarui: memeriksa kartu pemberitahuan login tampil, memuat nama &
  info login, tidak menutupi logo/tombol Keluar, dan bisa ditutup (Desktop + Mobile).

## Pembaruan 27 Desember 2026 (Uji E2E login — negatif & peran lain)

- **Skrip uji E2E login** `tests/e2e_login_check.py` (Playwright) diperluas, tetap
  dijalankan pada viewport **Desktop 1280×800** dan **Mobile 390×844**:
  - **Login negatif**: kata sandi salah (401 + pesan error, tanpa cookie), tautan
    *Hubungi admin* setelah 3× gagal, dan batas percobaan (khusus Desktop: percobaan
    ke-11 → 429 *"Terlalu banyak percobaan"*) memakai identifier acak.
  - **Lupa kata sandi**: validasi identifier kosong, dialog Batal, dan konfirmasi
    `POST /api/auth/reset-dob` (pesan generik 200 atau pesan batas laju 429).
  - **Alur utama Admin**: login → pilih peran → dashboard → reload (sesi bertahan) →
    keluar (cookie terhapus) → guard `/area/admin` diarahkan ke `/login?next=...`.
  - **Peran lain (database DEMO)**: peserta (`demopeserta` → `/area/peserta`), akun
    nonaktif sementara (403 *"Akun belum aktif"*), akun pending (login sandi tanggal
    lahir → `/lengkapi-akun`), dan guru (peran `guru` ditambahkan sementara ke
    `demopeserta` lalu dikembalikan; `/area/guru`). Akun & peran demo selalu
    dibersihkan di blok `finally`.
- Opsi baru: `--skip-demo` dan `--api-url`. Kredensial admin dari
  `E2E_ADMIN_EMAIL`/`E2E_ADMIN_PASSWORD` atau `backend/.env`; screenshot di folder
  sementara atau `--out`. Dokumentasi di `docs/TESTING.md`.
- Diverifikasi: seluruh pemeriksaan LULUS untuk Desktop + Mobile; uji negatif kata sandi
  salah gagal dengan exit code 1.

## Pembaruan 14 Desember 2026 (Kinerja)

- **Muat awal lebih ringan**: font tidak lagi dimuat lewat `@import` CSS (menghambat render);
  data changelog tidak lagi ikut di bundle utama sehingga `main.js` turun dari 426 KB ke 382 KB.
- **Langsung tampil**: sesi terakhir di perangkat dipakai lebih dulu, verifikasi akun berjalan
  di belakang. Beranda menampilkan data cache lalu memperbarui diam-diam.
- **Koneksi lambat**: pesan "Koneksi lambat, coba lagi" dengan tombol coba lagi di login,
  Beranda, dan gerbang sesi — tanpa layar putih.
- **Scroll**: daftar absen kegiatan dan pengumuman dirender bertahap (50/30 item + "Muat lagi"),
  tinggi layar memakai `dvh` di HP.
- **Server**: data demo tidak lagi di-seed saat cold start, `qrcode` diimpor hanya saat dipakai,
  region fungsi Vercel dipatok `sin1` (Singapura), dan indeks MongoDB untuk absensi, login,
  daftar peserta, kegiatan, serta pengumuman ditambahkan.

## Pembaruan 13 Desember 2026 (Pengumuman)

- Tombol **Umumkan** dari Daftar Kegiatan membuka form ringkas dengan pesan otomatis.
- Halaman Pengumuman menyediakan filter pop-up aktif, penting, dan arsip; pop-up penerima
  memakai data jadwal terkini dan penanda sudah dilihat per pengguna.
- Dokumen pengumuman mendukung `kegiatan_id`, `catatan`, `arsip`, serta pengaturan pop-up
  (`popup`, `popup_mulai`, `popup_selesai`, `popup_untuk`).

## Pembaruan Halaman Kartu Nama

- Halaman Kartu nama dirapikan dengan pencarian nama/nomor HP, filter status dan kartu,
  daftar berhalaman, pemilihan peserta, kendala per peserta, serta pratinjau empat format
  cetak. Alur cetak dan tautan QR yang sudah ada tetap digunakan.
- Kendala disimpan opsional pada `users.kendala_kartu` melalui
  `PATCH /api/staff/kartu-kendala` (`require_staff`).

## Pembaruan 5 Desember 2026 (Meja presensi)

- **Menu baru "Meja presensi"** di grup Kegiatan (Administrator & Pengurus, dicek di
  server). Menu "Scan Presensi" dihapus dari sidebar; alamat lama `?tab=scan-presensi`
  dialihkan ke Meja presensi. Menu "Penjaga absensi" dan fitur Petugas presensi tidak
  berubah.
- **Detail Kegiatan**: tombol "Scan Barcode" dan "Mode pos scan" diganti satu tombol
  **Buka meja presensi** (membuka Meja presensi dengan kegiatan itu sudah terpilih).
  Tombol lain (Bagikan rekap, Aksi kegiatan, dll) tetap. Komponen scan lama
  (`ScanTabPanel`, `PosScan`, `QrScanner`) tidak dihapus karena masih dipakai Penjaga
  absensi.
- **Halaman `/presensi/{kode}`** (tanpa login, tanpa sidebar): header logo K + nama
  kegiatan, tombol Layar besar, empat angka (Hadir/Izin/Sakit/Belum absen), kartu Scan QR
  (Kamera | Scanner USB | Mode pos di laptop; hanya Kamera di HP), Barcode kegiatan,
  Manual kehadiran (H/I/S/A), dan "Belum punya akun?" untuk mencatat tamu.
- **Scanner USB** (baru, hanya laptop): kolom isian tak terlihat selalu fokus, menerima
  ketikan cepat (< 50 ms antar karakter) diakhiri Enter, abaikan kode sama dalam 3 detik,
  bunyi singkat sukses/gagal, ingat mode terakhir di perangkat.
- **Koleksi baru `presensi_tautan`** (terpisah dari `kegiatans`): `kegiatan_id`, `kode`,
  `dibuat_oleh`, `berlaku_sampai`, `dicabut_pada`. Tautan tidak aktif bila dicabut,
  lewat `berlaku_sampai`, atau kegiatan sudah selesai. Halaman tidak aktif hanya
  menampilkan "Tautan presensi tidak aktif. Hubungi pengurus." (tanpa info kegiatan),
  dengan header noindex & no-store.
- Absen dari perangkat menyimpan `marked_by = "Perangkat presensi"` + id tautan sebagai
  pencatat. Respons halaman perangkat hanya berisi nama + status (tanpa data pribadi).
  Rate limit per IP & per tautan. Log Aktivitas: tautan dibuat & dicabut.

---

## Pembaruan 4 Desember 2026 (Mengetik nama kegiatan tidak lagi gagal tampil)

- **Penyebab**: dropdown saran nama di langkah Dasar memanggil `tanggalSingkat()` untuk
  label tanggal, tetapi fungsi itu belum diimpor dari `kegiatanUtils`. Begitu saran muncul
  (saat kolom nama difokuskan atau diketik), React melempar `ReferenceError` dan error
  boundary menampilkan "Bagian ini gagal ditampilkan".
- **Perbaikan**: `tanggalSingkat` ditambahkan ke daftar impor di `KegiatanFormModal.jsx`.
  Mengetik nama kegiatan kini menampilkan saran tanpa memunculkan pesan gagal tampil.

---

## Pembaruan 3 Desember 2026 (Hapus kegiatan memakai dialog sendiri)

- **Bar pilih beberapa** hanya muncul saat ada kegiatan dipilih. Isinya
  "{n} kegiatan dipilih" + tombol merah **Hapus** berikon tempat sampah (dan
  "Gabungkan" bila semua tanggalnya sama). Di laptop bar ini tampil di atas daftar
  bersama "Pilih semua yang tampil"; di HP isi bar melayang berganti menjadi jumlah
  terpilih + tombol Hapus. Hanya berlaku pada tampilan daftar.
- **Dialog hapus bersama** dipakai oleh daftar (pilih beberapa) dan menu Aksi di halaman
  Detail, menggantikan `window.confirm`. Judul "Hapus kegiatan?" (satu) atau
  "Hapus {n} kegiatan?" (banyak), tombol **Batalkan** dan **Hapus** (merah). Fokus awal di
  Batalkan, Esc = Batalkan, klik di luar tidak menghapus, tombol nonaktif selama proses,
  lalu muncul pesan "{n} kegiatan dihapus".
- Item **"Mode pos scan"** di menu Aksi hanya tampil di HP; di laptop tombolnya tetap ada
  di header halaman Detail.

---

## Pembaruan 3 Desember 2026 (Kalender kegiatan lebih ringkas)

- Tampilan **Kalender** hanya menampilkan kalender bulanan. Daftar "Akan datang" dan
  "Selesai" di bawah kalender **dihapus**.
- Ditambahkan **keterangan warna** di bawah kalender: hijau = Berlangsung, biru = Akan
  datang, abu-abu = Selesai.
- Chip pada tanggal memakai label **"{jam sesi pertama} {judul kegiatan}"**; titik di HP
  ikut memakai warna status.
- Jendela tanggal: judul memakai format pendek ("2 Des 2026"), jam tanpa "WITA", dan jam
  kartu bersesi memakai rentang sesi pertama s.d. terakhir. Tombol "Absensi" dan
  "Detail dan edit" dihapus — seluruh kartu bisa diketuk (aria-label "Buka {judul}") dan
  ikon pensil di kanan (aria-label "Edit kegiatan") membuka formulir ubah.
- Tombol "Tambah kegiatan di tanggal ini" dibuat lebar dan berwarna hijau.

---

## Pembaruan 3 Desember 2026 (Halaman pilihan dan Absen cepat lebih sederhana)

- **Halaman Tambah Kegiatan** kini **tiga pilihan**: Absen cepat, Absen sebelumnya, dan
  Kegiatan terjadwal. Kartu "Kegiatan multi-sesi" dihapus; keterangan "Kegiatan terjadwal"
  menyebut bahwa beberapa sesi dalam sehari bisa diatur di langkah Jadwal.
- **Absen cepat** diringkas: nama kegiatan dengan **saran nama**, jenis berupa chip,
  ringkasan peserta dengan tombol "Ubah", dan satu baris
  "Mulai sekarang, selesai {jam} ({durasi})" dengan tombol "Ubah" untuk membuka jam mulai
  dan selesai. Pilihan tipe peserta, sesi, tanggal, dan "Waktu" dihapus dari jalur cepat.
- Tombol "Mulai absen sekarang" nonaktif setelah diketuk agar tidak tersimpan dua kali.
  Tautan "Atur lengkap" tetap membuka formulir penuh dengan nilai yang sudah diisi.

---

## Pembaruan 3 Desember 2026 (Wizard tambah kegiatan lebih rapi)

- **Langkah Dasar**: isian satu kolom penuh. Nama kegiatan punya **saran nama** dari jadwal
  tersimpan (maksimal 5, bisa dipilih dengan panah + Enter). Jenis memakai chip 2 kolom di
  HP / 4 kolom di laptop. Pengajar, materi, dan lokasi lebar penuh dengan placeholder
  "Pilih atau ketik". **Alamat Google Maps** disembunyikan di balik tautan kecil dan
  otomatis terbuka bila kegiatan yang diedit sudah punya alamat.
- **Langkah Jadwal**: "Beberapa waktu dalam sehari" kini **saklar**, bukan kotak centang.
  Teks panjang soal absensi/rekap/barcode dan kotak putus-putus dihapus. Saat saklar mati:
  tanggal, mulai, durasi, selesai. Saat menyala: tanggal + baris sesi ringkas
  "{nama} {mulai}–{selesai}" dengan ikon ubah/hapus; ikon ubah membuka isian nama, mulai,
  selesai, dan lokasi opsional dengan tombol "Selesai". Minimal 2 sesi, tombol hapus
  disembunyikan bila tinggal 2. **Jadwal rutin bulanan** pindah ke Pengaturan lanjutan.
- **Langkah Peserta**: **Pengaturan lanjutan** tertutup secara bawaan dan hanya terbuka
  otomatis bila kegiatan yang diedit sudah memakai nilai selain default; judulnya
  menampilkan "default" atau "{n} diatur". **Fitur tambahan** juga tertutup dan menampilkan
  "mati" bila semua saklar mati. Chip kelompok selebar sama (2 kolom HP / 4 kolom laptop).
  "Pilih nama tertentu" menjadi tombol outline kecil. Kartu hijau diringkas menjadi
  "{n} peserta. Tamu bisa ditambah petugas saat absen." Tipe peserta memakai chip
  Terbuka/Terbatas dengan satu baris keterangan, jenis kelamin memakai chip
  Semua/Laki-laki/Perempuan, dan peringatan kuning kelompok usia diganti satu baris info.
- Filter peserta dan cara penyimpanan tidak berubah.

---

## Pembaruan 3 Desember 2026 (Langkah Tinjau tidak menyimpan otomatis)

- **Penyebab**: tombol "Lanjut" dan "Simpan kegiatan" berada pada posisi tree React yang
  sama di footer. Saat `step` berubah 2→3, React memakai ulang elemen DOM yang sama dan
  mengubah `type` dari `button` menjadi `submit` + menambah `form="kegiatan-form"`. Klik
  yang sama (mousedown pada Lanjut, click setelah re-render) jatuh pada elemen yang sudah
  menjadi submit sehingga `onSubmit` berjalan dan kegiatan tersimpan.
- **Perbaikan**: tombol Lanjut (`key="wizard-lanjut"`) dan Simpan (`key="wizard-simpan"`)
  kini dua elemen berbeda; Simpan bertipe `button` dengan `onClick`, bukan `submit`.
  `onSubmit` form hanya `preventDefault()` sehingga Enter di langkah mana pun tidak
  menyimpan. Ketukan Simpan diabaikan 800 ms setelah masuk langkah Tinjau, dan Simpan
  nonaktif selama proses berjalan (mencegah simpan ganda). Ringkasan Tinjau tetap daftar
  otomatis tanpa kotak centang.
- Label tombol memakai sentence case: "Simpan kegiatan" / "Simpan perubahan".

---

## Pembaruan 2 Desember 2026 (Absen satu kali untuk kegiatan bersesi)

- **"Peserta wajib sesi ini" dihapus dari UI** formulir kegiatan. Data lama
  (`session_participant_ids`) dibiarkan tersimpan tetapi **tidak dipakai lagi**.
  Nama waktu, jam, dan lokasi sesi tetap ada.
- **Peserta hanya absen di SATU sesi.** Setelah Hadir/Izin/Sakit di satu sesi, namanya
  hilang dari daftar "belum diabsen" di sesi lain dan **tidak diberi Alpha** di sesi itu.
  Izin dan Sakit diperlakukan sama seperti Hadir.
- Di sesi lain tampil **"Sudah absen di sesi lain (nama sesi)"** dengan tombol
  **"Pindahkan ke sesi ini"** (dialog Ya/Batal, Log Aktivitas `pindah_absen_sesi`).
- **Scan di sesi lain ditolak** dengan pesan "… sudah absen di sesi {nama sesi}. Satu
  kegiatan cukup satu kali absen; gunakan "Pindahkan ke sesi ini" bila perlu dipindah."
- **Alpha otomatis hanya saat sesi TERAKHIR selesai**, dan hanya untuk peserta yang belum
  punya status di sesi mana pun. Menutup sesi bukan terakhir tidak memberi Alpha.
- Rekap menghitung satu kehadiran per kegiatan; regu/undian tetap per kegiatan.
- Endpoint baru: `POST /api/admin/kegiatan/{id}/pindah-sesi`.
- Diuji: hadir di sesi Pagi → absen di Malam ditolak (400); rekap Malam menghitung peserta
  sebagai "sudah sesi lain" (penyebut dikurangi); pindah sesi berhasil (Pagi 1 orang,
  Malam hadir 1); tutup sesi Pagi tanpa Alpha, tutup sesi Malam → Alpha 2.

---

## Pembaruan 2 Desember 2026 (Kalender kegiatan terpadu di Daftar Kegiatan)

- **Kalender di Daftar Kegiatan**: kegiatan tampil **di dalam kotak tanggal**. Laptop:
  chip "jam judul" (hijau = Terlaksana/Selesai, biru = Akan datang), maksimal 2 lalu
  "+n lagi", tinggi kotak ±74–86px. HP: titik penanda. Kegiatan bersesi digabung menjadi
  satu label (jam sesi pertama).
- **Daftar "Rincian" di bawah kalender dihapus** (memang tidak ada di versi ini; dipastikan
  tidak muncul).
- **Navigasi bulan** dan tombol **"Hari ini"** tersedia di bawah kalender.
- **Klik tanggal membuka jendela bersama** (`kalender-hari-modal`): judul
  "{Hari}, {tgl} {Bulan} {tahun}", subjudul "{n} kegiatan" atau "Belum ada kegiatan".
  Tiap kegiatan satu kartu: label jenis, status, label sesi bila ada, judul, jam WITA,
  tombol **Absensi** dan **Detail dan edit**. Tombol lebar
  **"Tambah kegiatan di tanggal ini"** selalu tampil (tanggal kosong, lewat, maupun berisi).
- **Menu sidebar "Kalender Kegiatan" dihapus**; `KalenderView.jsx` dihapus. Alamat lama
  `/area/admin/kalender` (dan `?tab=kalender`) dialihkan ke Daftar Kegiatan dengan tampilan
  kalender. Breadcrumb, pencarian menu, dan tautan "Coba Sekarang" ikut menyesuaikan.
  Hak akses tidak berubah.
- **"Pilih semua yang tampil"** untuk aksi massal hanya muncul di tampilan daftar.
- Diuji: tanggal kosong, tanggal berisi 3 kegiatan, alamat lama `/area/admin/kalender`
  membuka kalender, HP 390px (titik penanda) dan laptop 1280px (chip + "+1 lagi").

---

## Pembaruan 2 Desember 2026 (Tab regu, nomor undian, tab HP tanpa geser, pesan anonim)

- **Tab "Regu" dan "Nomor undian"** di Detail Kegiatan, hanya muncul bila fitur aktif pada
  kegiatan itu (berlaku per kegiatan, bukan per sesi).
- **Penempatan otomatis saat peserta menjadi Hadir**: masuk ke regu terkecil dengan jenis
  kelamin sama (tidak mengacak ulang yang sudah ada) dan mendapat nomor undian acak yang
  belum terpakai. Peserta tanpa jenis kelamin ditandai "Belum diisi" dan dikecualikan
  sampai diisi. Tamu tidak ikut. Berlaku di absen manual, hadir-semua, sinkron offline,
  penjaga absen, dan scan QR.
- **"Acak ulang" dan "Ubah jumlah regu"** memakai dialog Ya/Batal + Log Aktivitas
  (`acak_regu_undian_ulang`, `ubah_jumlah_regu`).
- **Item "Acak regu dan nomor undian" dihapus** dari menu Aksi kegiatan (digantikan tab).
  `AcakKegiatanModal` tidak lagi dipakai di halaman detail.
- **Tab Detail Kegiatan di HP**: tab biasa (tidak melayang, tidak sticky), **tanpa geser
  samping**, ikon di atas dengan label pendek (Absen, Tamu, Izin, Regu, Undian, Rekap,
  Pesan), tinggi minimal 48px. Maksimal 5 tab satu baris, 6–7 tab dua baris. Laptop tetap
  memakai nama lengkap.
- **Kesan dan pesan anonim**: opsi "Sembunyikan nama pengirim". Nama tetap disimpan tetapi
  **tidak dikirim ke klien untuk peran apa pun** (termasuk admin/pengurus). Hanya
  Administrator yang punya tombol "Lihat pengirim" per pesan, dicatat di Log Aktivitas
  (`lihat_pengirim_anonim`).
- Endpoint baru: `GET /api/staff/kegiatan/{id}/regu-undian`,
  `POST .../regu-undian/acak-ulang`, `POST .../regu-undian/jumlah-regu`,
  `POST /api/admin/kegiatan/{id}/feedback/{fid}/pengirim`.
- Diuji: penempatan otomatis (Putri → Regu 1, Putra → Regu 2), acak ulang nomor undian,
  respons API pesan anonim tanpa nama (`name: null, anonim: true`), tombol "Lihat pengirim"
  hanya untuk Administrator, tab HP 5 tab satu baris tanpa overflow, menu Aksi tanpa item acak.

---

## Pembaruan 2 Desember 2026 (Wizard tambah/edit kegiatan + fitur tambahan)

- **Wizard 4 langkah** (Dasar, Jadwal, Peserta, Tinjau) dengan header "Langkah n dari 4"
  dan garis progres tipis. Tombol langkah lama (grid 4 tombol) diganti header ringkas.
- **HP**: layar penuh (header & footer tetap, isi menggulir), input minimal 44px dan font
  16px. **Laptop**: lebar ±520px.
- **Fitur tambahan** (saklar, default mati) di langkah Peserta:
  1. **Pembagian regu** — jumlah regu 2–12 (default 4), "Pisahkan putra dan putri" default hidup.
  2. **Nomor undian** — "Pisahkan putra dan putri" default hidup.
  3. **Kesan dan pesan** — "Sembunyikan nama pengirim" default mati.
  Bagian "Pengaturan lanjutan" dan "Fitur tambahan" bisa dilipat dan otomatis terbuka bila
  nilainya bukan default.
- **Tinjau**: ringkasan otomatis (termasuk ringkasan fitur tambahan), **tanpa kotak centang**.
  Tombol "Simpan kegiatan" selalu aktif, hanya menyimpan saat ditekan, dan nonaktif saat
  menyimpan. Enter di langkah lain tidak menyimpan.
- **Backend**: `KegiatanInput`/`KegiatanUpdate` menerima `fitur_regu`, `fitur_regu_jumlah`
  (dibatasi 2–12), `fitur_regu_pisah_jk`, `fitur_undian`, `fitur_undian_pisah_jk`,
  `fitur_kesan_sembunyikan_nama`; `serialize_kegiatan` mengembalikannya dengan nilai default
  aman untuk kegiatan lama.
- Diuji: wizard tambah kegiatan (Langkah 1→4), saklar regu menyimpan `fitur_regu=true`,
  `fitur_regu_jumlah=4`, `fitur_regu_pisah_jk=true`; simpan tanpa centang berhasil.

---

## Pembaruan 2 Desember 2026 (Pendaftaran: jenis kelamin + acak grup)

- **Jalur "Buka kegiatan / Buat kegiatan berabsen" dihapus dari UI** (tombol di detail
  pendaftaran, dialog "Tutup pendaftaran dan buat kegiatan berabsen", dan dialog "Bagi regu
  sekarang"). Endpoint `POST /staff/pendaftaran/{id}/buat-kegiatan` dan data kegiatan yang
  sudah dibuat **tidak diubah** — hanya jalurnya disembunyikan.
- **Formulir pendaftaran publik** kini wajib memilih **Jenis kelamin** (Putra/Putri).
  Peserta lama yang dipilih lewat pencarian nama memakai `gender` dari profil; bila profil
  kosong, isian formulir dipakai. Jenis kelamin hanya disimpan di `pendaftaran_konfirmasi`
  dan **tidak pernah** tampil di halaman publik, rekap publik, atau pesan WhatsApp.
- **Rekap** menampilkan jumlah **Putra** dan **Putri** (hanya pendaftar Ikut).
- **Detail pendaftaran** kini bertab **Rekap / Daftar / Grup** di bawah kotak info. Footer
  tetap: Bagikan ke WhatsApp, Salin link, ⋮.
- **Tab Grup**: hanya pendaftar Ikut; anggota per grup 2–8 (default 4); "Pisahkan putra dan
  putri" default hidup. Pengacakan di **server** memakai Fisher-Yates dengan
  `secrets.randbelow` (acak kriptografis), putra dengan putra dan putri dengan putri, jumlah
  merata (selisih maksimal 1), hasil disimpan di dokumen kegiatan pendaftaran. Bila ada
  pendaftar tanpa jenis kelamin, pengacakan ditolak dengan jumlah yang belum lengkap.
  "Acak ulang" memakai dialog Ya/Batal. Bagikan grup ke WhatsApp **hanya nama**.
- **Log Aktivitas**: `pendaftaran_acak_grup` ("Mengacak grup pendaftaran") dan
  `pendaftaran_acak_grup_ulang` ("Mengacak ulang grup pendaftaran").
- Endpoint baru: `POST /api/staff/pendaftaran/{id}/grup`.
- Diuji: 7 pendaftar campuran (4 putra, 3 putri) → 2 grup putra + 2 grup putri dengan
  selisih maksimal 1; acak ulang dengan ukuran 2 menghasilkan 2/2/2/1.

---

## Pembaruan 2 Desember 2026 (Revisi tampilan HP)

- **Bar melayang (HP)** kini selebar isi halaman (margin 16px, sejajar kartu), ikon
  tersebar merata dengan slot berlebar sama, tinggi 52px, ikon 22px, area tekan 44px.
  Pil berisi 1–2 slot dibatasi ±220px dan tetap di tengah. Slot halaman "‹ n/total ›"
  mendapat ruang sendiri. Tetap melayang di atas BNB + tips dan hilang hanya saat
  papan ketik terbuka. Padding bawah isi halaman ditambah setara tinggi bar.
- **Modal Aksi (HP)** menjadi kartu kecil di tengah (maks 320px, margin ≥24px), header
  ringkas ±48px, baris berbingkai tinggi 44px, ikon 20px, tanpa deskripsi. Tombol
  "Tutup" besar dihapus — tutup lewat ikon X atau ketuk di luar kartu. Laptop tidak berubah.
- **Header Daftar Kegiatan (HP)**: judul "Kegiatan" ganda di badan halaman dihapus;
  navigasi bulan dan pilihan tampilan (daftar/kalender/panduan) menjadi satu baris.
- **Absen Manual (HP)**: dua tombol "Hadirkan Semua Peserta" dan "Hadir Semua (n belum
  diabsen)" digabung menjadi satu tombol "Hadirkan semua (n belum diabsen)" yang hanya
  tampil aktif bila n > 0, dengan dialog Ya/Batal berisi jumlah peserta. Keduanya
  memanggil endpoint yang sama (`/admin/kegiatan/{id}/hadir-semua`), jadi aman digabung.
  Scroll di dalam daftar peserta dihapus — halaman yang menggulir.
- **Catatan status kegiatan**: kegiatan "pengajian kelompok" 2 Des masuk grup
  **Terlaksana** karena `phase` = `berlangsung` (tanggal = hari ini, status masih
  `open`), sedangkan sesi Malam berlabel "Berlangsung" karena jamnya belum lewat.
  Aturan status tidak diubah (menunggu persetujuan).

---

## Pembaruan 2 Desember 2026 (Bar tombol melayang, petugas presensi, cadangan)

- **Bar tombol melayang di HP** (`components/BarAksiMelayang.jsx`): satu bar bulat panjang
  menempel di atas blok bar navigasi bawah + baris tips, selalu terlihat (tanpa logika
  sembunyi saat gulir), dan hanya disembunyikan saat papan ketik terbuka. Slot tombol:
  `cari`, `filter`, `tambah`, `halaman`, `tengah`, `bagikan`, `aksi` — hanya yang diberikan
  yang tampil. Murni UI: tidak mengubah data, API, atau hak akses.
- **Pemasangan bar melayang**: Daftar Kegiatan dan Detail Kegiatan, lalu halaman admin dan
  pengurus lainnya (Peserta, Kelompok, Hak Akses, Pengumuman, Rekap Harian, Rekap Bulanan,
  Laporan Peserta, Musyawarah, Pantau Login, Pendaftaran Kegiatan, Ruang Teduh). FAB lama
  tetap dipakai di layar lebar.
- **Petugas presensi lebih sederhana**: cari nama minimal 2 huruf, klik nama untuk
  menugaskan, dan ikon tong untuk mencabut penugasan. Menu **Aksi** kegiatan dan jendela
  Petugas presensi dirapikan (`ActionModal`, `Modal`).
- **Perbaikan unduh cadangan Pendaftaran**: berkas cadangan data Pendaftaran bisa diunduh
  kembali dengan benar.
- Diuji: `tests/petugas_presensi_check.py` dan `tests/cadangan_check.py`.

---

## Pembaruan 21 November 2026 (Perbaikan fokus, 404/410, breadcrumb, akun contoh)

Perbaikan: kolom isian dialog tidak lagi kehilangan fokus saat mengetik, error 404/410 pendaftaran dibersihkan, breadcrumb pendaftaran dirapikan, akun contoh bisa dihapus.

---

## Pembaruan 21 November 2026 (Pendaftaran Kegiatan — penyempurnaan)

Pendaftaran kegiatan: jenis Wajib ikut dan Biasa kini berbeda, jadwal buka dan tutup pendaftaran, hitungan mulai dari 0 hanya yang mengisi, form peserta cukup nama dan nomor HP, tombol Google Maps untuk lokasi, error 410 diperbaiki, konfirmasi sebelum hapus dan buat ulang tautan, sidebar diringkas jadi satu menu dengan dua tab.

---

## Pembaruan 21 November 2026 (Status Peserta & Sidebar)

- **Status peserta "Nonaktif Sementara"**: status peserta kini lengkap —
  🟢 **Aktif**, ⚪ **Nonaktif Sementara**, **Belum Aktivasi**, **Calon Peserta**
  (status lama `pindah` tetap dipertahankan).
- Admin dapat menonaktifkan sementara peserta lewat detail peserta. **Data peserta,
  riwayat absensi, dan riwayat kegiatan tidak dihapus** — hanya status yang berubah dan
  dapat dipulihkan kapan saja.
- Halaman detail peserta menampilkan kartu **Status peserta** dengan emoji
  (🟢 Aktif / ⚪ Nonaktif Sementara) beserta penjelasan singkat, dan tombol
  **[Aktifkan Kembali]** yang muncul hanya saat peserta nonaktif.
- Peserta nonaktif **tidak tampil** pada daftar peserta aktif default (query `PESERTA_QUERY`
  hanya `active`/`pending`), **tetap dapat dicari** oleh Admin, dan **tidak dapat login**
  (403 "Akun belum aktif").
- Filter status di halaman Peserta: Semua, Aktif, Nonaktif Sementara, Belum Aktivasi,
  Calon Peserta, Data Belum Lengkap — lengkap dengan jumlah per status.
- Backend: `admin_update_user` menerima status `calon`; pencocokan pendaftaran kegiatan
  mengembalikan status `calon` untuk peserta berstatus calon.
- **Penyegaran tampilan sidebar**: warna tulisan menu menjadi hitam (`#14201A`), jarak antar
  menu dirapatkan (baris 36px, gap 10px, radius 8px), label grup lebih kecil, dan tombol
  Keluar dirapikan. **Routing, nama menu, dan seluruh menu lama tidak diubah**; menu aktif
  tetap terlihat jelas; tampilan mobile (sheet "Semua Menu") tidak terpengaruh.
- Diuji: 19 pemeriksaan backend (mongomock) + verifikasi UI di browser (badge status, filter
  status, detail peserta, aktifkan kembali, riwayat absensi tetap utuh, sidebar desktop &
  mobile).

---

## Pembaruan 21 November 2026 (Pendaftaran Kegiatan)

- **Menu baru "Pendaftaran Kegiatan"** di sidebar Admin/Pengurus dengan tiga submenu:
  **Kegiatan Aktif**, **Rekap Kegiatan**, dan **Arsip Pendaftaran**. Menu lama tidak diubah.
- **Konfirmasi peserta lewat tautan publik WhatsApp** (`/daftar/{token}`) tanpa wajib login.
  Form: Nama Lengkap, Nomor HP, pilihan 🟢 Saya Hadir / 🔴 Saya Tidak Bisa Hadir, alasan
  wajib saat tidak hadir (Kerja, Sakit, Keperluan keluarga, Luar kota, Lainnya), dan kolom
  keterangan.
- **Pencocokan peserta**: Nama + Nomor HP dicocokkan ke database peserta (semua varian
  nomor `08…`/`628…`/`+62…`). Bila ditemukan, halaman menampilkan "Peserta terdaftar
  ditemukan" beserta status akun (Aktif / Belum Aktivasi). Bila tidak ditemukan, konfirmasi
  disimpan sebagai **calon peserta**. **Database peserta utama tidak diubah** — rute publik
  hanya menulis ke `pendaftaran_konfirmasi`.
- **Detail kegiatan admin**: total peserta, hadir, tidak hadir, belum konfirmasi, daftar
  peserta (nama, status akun, kehadiran, alasan izin, keterangan), tombol Salin Link
  WhatsApp, Export Excel, dan Export PDF.
- **Rekap Kegiatan**: ringkasan per kegiatan, statistik hadir/tidak hadir/belum konfirmasi,
  persentase kehadiran, rincian jumlah alasan tidak hadir, tabel rekap, filter periode
  tanggal + kegiatan + status kehadiran, serta export Excel/PDF dan cetak laporan.
- **Arsip**: kegiatan selesai dipindahkan ke Arsip Pendaftaran (data peserta, konfirmasi,
  rekap, dan alasan izin tetap tersimpan). Hapus permanen hanya untuk Administrator dengan
  konfirmasi.
- **Backend**: collection baru `pendaftaran_kegiatan`, `pendaftaran_konfirmasi`,
  `pendaftaran_laju`; 12 endpoint baru (`/api/staff/pendaftaran*`, `/api/publik/daftar/{token}`);
  `INIT_VERSION` naik ke 5.
- **Tidak menyentuh** login, role, absensi QR, database peserta, routing lama, atau session.
- Diuji: 51 pemeriksaan backend (mongomock) + verifikasi UI di browser (login admin,
  sidebar, kartu kegiatan, detail, rekap, arsip, dua empty state, konfirmasi publik,
  export Excel/PDF, filter rekap, peran pengurus, pengecualian mode pemeliharaan).

---

## Pembaruan 11 November 2026 (Logo K1)

- **Logo K1** (SVG) menjadi sumber tunggal di `components/Logo.jsx` — varian `light`
  (kotak hijau `#0B6B52`) dan `dark` (kotak emas `#F2C14E`).
- **Wordmark** "E-Kertalangu" (E- berat 500, Kertalangu berat 800, Plus Jakarta Sans)
  dan **tagline** "Absensi Digitalisasi Pengajian".
- Diterapkan di: login, sidebar admin (40px + "Panel Admin"), menu geser HP,
  header laporan peserta (varian gelap). Header atas dashboard kini tanpa logo.
- **Favicon, ikon PWA 192/512, dan maskable** dibuat ulang dari SVG K1.
- **Splash screen PWA** dan **prompt pemasangan PWA** baru memakai logo K1.
- File lama `logo.png` dan `logo-full.png` dihapus.

## Pembaruan 9 November 2026 (Standar Warna & Maintenance)

- **Design token terpusat**: `frontend/src/lib/theme.js` (COLORS, ROLE_COLORS, ATTENDANCE_COLORS,
  ACCOUNT_COLORS, ACTIVITY_COLORS, UI) + CSS variable di `index.css`. Ubah satu tempat, seluruh UI ikut.
- **Palet standar diterapkan** ke 81 file: Primary biru `#2563EB`, Success hijau `#16A34A`,
  Info cyan `#0891B2`, Warning amber `#D97706`, Sakit biru muda `#2563EB`, Danger merah `#DC2626`,
  Netral abu-abu. Background `#FAFAF8`, card putih, border `#E8E8E4`.
- **Badge status diselaraskan**: Aktif = hijau, Belum Aktivasi = amber, Nonaktif = abu-abu,
  Hadir = hijau, Izin = amber, Sakit = biru, Alpha = merah.
- **QR Code & Barcode** dipaksa hitam `#000000` di atas putih `#FFFFFF` (backend `make_qr_data_url`
  dan `QRCodeSVG` di frontend) agar kontras & kecepatan pindai optimal.
- **Halaman Maintenance** baru (`/maintenance`, atau `?maintenance=1`) dengan ikon Wrench,
  pesan ramah, jam pengecekan, dan tombol Coba Lagi.

## Pembaruan 9 November 2026 (Profil & Pesan WA)

- **Pembaruan Terbaru** kini berbentuk kartu (judul + ringkasan + tombol **Coba Sekarang**)
  sesuai desain; tombol langsung membuka fitur terkait.
- **Ganti Peran** dipindah keluar dari menu profil, menjadi tombol kecil di samping avatar.
- **Tentang Aplikasi** hanya berisi identitas aplikasi + Tour Panduan; daftar perubahan
  dipusatkan di menu Update Terbaru.
- **Teks WhatsApp** (laporan, rekap bulanan/harian, musyawarah, undangan, QR kegiatan)
  dibuat singkat: tanpa salam pembuka dan tanpa penutup syukur.
- Pop-up catatan rilis lama (`ReleaseNotes`) dihapus agar tidak dobel dengan Update Terbaru.

## Pembaruan 9 November 2026 (Filter Status ke FAB)

- Baris **filter status** di atas daftar User dihapus; filter kini hanya lewat tombol **Filter**
  di bottom bar (chip: Semua / Belum Aktivasi / Sudah Aktif / Data Belum Lengkap).
- **Tab status kegiatan** (Semua / Hari ini / Akan datang / Selesai) dihapus dari atas;
  filter yang sama tersedia di bottom bar.
- `data-testid` lama (`status-filter`, `filter-*`, `kegiatan-phase-filter`, `kegiatan-phase-*`)
  dipindahkan ke chip di FAB agar pengujian otomatis tetap berjalan.

## Pembaruan 9 November 2026 (Header Rapi)

- Tombol **Tambah Peserta** dihapus dari header halaman User — cukup lewat FAB `+` di bottom bar.
- Tombol **Tambah Kegiatan** dihapus dari header halaman Kegiatan — cukup lewat FAB `+`.
- **Animasi Panduan**, **Daftar**, dan **Kalender** dipindah ke bottom bar pada tampilan mobile
  (tetap tersedia di header pada desktop).
- Semua tombol bottom bar disejajarkan rata dalam satu baris: Cari · Filter · Prev/Next · Panduan · Daftar · Kalender.

## Pembaruan 9 November 2026 (Bottom Action Bar)

- **Mobile Bottom Action Bar** menempel di bawah layar pada tampilan mobile (User & Kegiatan):
  tombol **Cari**, **Filter**, **Previous/Next**, dan **indikator halaman** (`1 / 18`).
- **FAB hijau "+"** menonjol di tengah bar sebagai tombol tambah data.
- Memakai `env(safe-area-inset-bottom)` agar tidak tertutup gesture navigation Android/iPhone,
  serta diposisikan di atas bottom-nav agar tidak saling menutupi.
- Tombol Previous/Next otomatis nonaktif di halaman pertama/terakhir.
- Panel **notifikasi** disederhanakan: satu baris judul + keterangan singkat, tanpa ikon kategori.
- **Tour panduan hanya muncul sekali**; update berikutnya hanya menampilkan pop-up Update Terbaru.

## Pembaruan 9 November 2026 (FAB)

- **Floating Action Button (FAB)** melayang di tengah bawah pada daftar **User** dan **Kegiatan**.
  Satu tombol membuka panel berisi pencarian, filter status (chip), dan tombol tambah data.
- Navigasi **halaman sebelumnya/berikutnya** ada di FAB, menampilkan rentang data
  (mis. `1–12 / 15`). Daftar User dibagi 20 per halaman, Kegiatan 12 per halaman.
- Pencarian & filter di FAB tersinkron dua arah dengan kontrol yang sudah ada di halaman.
- Tombol **Salin Tautan** pada QR Aktivasi dihapus karena QR sudah memuat tautannya.

## Pembaruan 9 November 2026 (lanjutan)

- **QR Aktivasi Akun** kini tersedia di Dashboard: kartu ringkas dengan QR, tombol **Buka**,
  pembesar QR sekali ketuk, **Salin Tautan**, dan **Cetak QR**.
- **Aktivasi manual** dari Dashboard: cari nama peserta yang belum aktivasi lalu tekan
  **Aktifkan**, atau ketik nama baru (+ tanggal lahir) untuk membuat akun yang langsung aktif.
- Tombol **Coba Sekarang** pada Update Terbaru kini langsung membuka fitur yang dimaksud
  lewat `/area/admin?tab=<fitur>` (sebelumnya selalu kembali ke Dashboard).
- Memperbaiki sisa konflik rebase pada Rekap Bulanan (variabel `hideInactive` yang tidak ada).

## Pembaruan 9 November 2026

- Menambahkan menu **Tentang Aplikasi** (dari menu Profil dan tab Profil peserta) berisi logo,
  nama aplikasi, versi, pengembang (BrodyCorp), tahun rilis, hak cipta, dan deskripsi singkat.
- **Update Terbaru** kini punya tombol **Lihat Perubahan** yang membuka daftar changelog
  dalam accordion. Sumber data changelog dipusatkan di `src/lib/appInfo.js`.
- **Tour Panduan** dipisah dari Update Terbaru dengan tombol **Mulai Tour** yang memandu
  5 langkah: Dashboard → User → Daftar Kegiatan → Rekap & Laporan → Profil.
- Tour tetap muncul otomatis sekali per versi untuk Admin & Pengurus, dan bisa diulang
  kapan saja dari Tentang Aplikasi.

## Pembaruan 6 November 2026

- Merapikan tombol Hadir/Izin/Sakit/Alpha agar rata kanan dengan area tekan lebih besar.
- Menambahkan pop-up catatan rilis bertanggal yang tampil sekali per akun dan dapat dibuka kembali dari Profil Saya; tombol Coba Sekarang mengarah ke area fitur terkait.
- Menambahkan tombol Tutup Absen pada Kode Akses; peserta wajib yang belum memiliki status otomatis ditandai Alpha.
- Menambahkan pengaturan sembunyikan/tampilkan peserta pada Rekap Bulanan selama tiga bulan di perangkat, tanpa mengubah hitungan atau tautan publik.
- Menambahkan tindakan Hadirkan Semua untuk peserta wajib yang belum tercatat Hadir; status sebelumnya dikonfirmasi akan diganti.
- Mengubah pilihan jenis kegiatan menjadi tombol mendatar yang menyesuaikan ukuran layar.
- Menambahkan laporan Tidak Bisa Hadir dengan alasan wajib dan keterangan opsional; status disimpan sebagai Izin dan keterangannya terlihat oleh pengurus.

## Pembaruan 5 November 2026

- Dashboard kini menampilkan jumlah peserta belum pernah hadir, jarang hadir, dan cukup
  aktif; setiap pilihan membuka Rekap Bulanan dengan filter kategori tersebut.
- Menghapus rincian hitungan panjang dari setiap baris peserta Rekap Bulanan; daftar nama
  per pertemuan menampilkan warna sesuai status absensi.
- Menampilkan label sesi di samping nama peserta pada daftar absensi Rekap Bulanan.
- Merapikan Rekap Bulanan: ringkasan gender hanya menampilkan persen, sesi diringkas
  dalam kartu mendatar, dan rincian sesi per pertemuan hanya menampilkan nama serta jam.
  Baris pertemuan kini punya tooltip persentase dan dropdown nama/status peserta, diikuti
  keterangan hitungan yang lebih singkat. Tampilan tautan publik diselaraskan.
- Menghapus layar pembuka "Memuat aplikasi" dan indikator loading global; pemuatan data
  tetap memiliki indikator pada halaman yang membutuhkannya.
- Memperbarui formulir Tambah Peserta dengan bagian Data Utama dan Kontak/Kelompok,
  keterangan aktivasi, serta tombol aksi yang mudah dijangkau di ponsel.
- Rekap beberapa sesi ditampilkan mendatar dengan persentase kehadiran dan grafik
  batang beranimasi.
- Peserta yang sudah hadir pada kegiatan dalam rangkaian berulang tidak dihitung lagi
  pada tanggal berikutnya dalam rekap bulanan, termasuk lintas bulan.
- Laporan Kehadiran dihapus dari navigasi; pintasan menuju Rekap Bulanan, dan navigasi
  ponsel menyediakan tombol Rekap. Tautan lama tetap berfungsi tanpa QR.
- Hapus kegiatan terpilih kini meminta konfirmasi lewat modal berisi nama kegiatan.
  Tambah Peserta disusun sebagai langkah Data Utama, Kontak, dan Tinjau.
- Petunjuk sandi sementara dipindahkan ke Aktivasi Akun dan teks berbagi kode akses
  disederhanakan.
- Saat kegiatan ditutup manual atau otomatis, peserta wajib yang belum memiliki status
  otomatis dicatat Alpha; peserta di luar daftar wajib tetap tidak diubah.
- Rekap kegiatan menampilkan daftar khusus peserta Izin, Sakit, dan Alpha.
- Menyempurnakan Laporan per Peserta: pencarian nama saja, urutan kehadiran tertinggi/
  terendah, pilihan periode bulan sebelumnya, dan tampilan tanpa nomor HP/email.
- Tautan laporan peserta kini publik dengan masa berlaku 30 hari; halaman publik
  menampilkan ringkasan dan kegiatan, sementara pesan WhatsApp hanya berisi nama,
  periode laporan, dan tautan.

---

## Penyempurnaan jadwal dan rekap kegiatan

- Simpan kegiatan hanya tersedia setelah informasi ditinjau dan pengguna mencentang
  konfirmasi; pengiriman formulir dengan tombol Enter tidak melewati langkah tinjau.
- Pengajar, materi, lokasi, dan alamat Maps memberi saran dari jadwal sebelumnya; teks
  contoh pada kolom isian dihilangkan. Salin jadwal menampilkan rincian pola per sesi
  sebelum dibuat di tanggal tujuan.
- Rekap multi-sesi hanya menampilkan kehadiran per sesi. Halaman absensi memiliki tab
  Rekap/Laporan dengan status peserta dan tautan laporan yang dapat dibagikan.
- Formulir jadwal mendukung durasi 30 menit, 1 jam, 1,5 jam, 2 jam, atau jam selesai
  manual; jadwal rutin dapat dibuat bulanan untuk 1, 2, 3, 6, atau 12 bulan.
- Lokasi dapat ditautkan ke Google Maps dari detail kegiatan tanpa menyimpan URL Maps
  di database. Detail menampilkan breadcrumb dan navigasi mengambang; tanggal diringkas
  menjadi angka hari.
- Peserta wajib dapat dipilih untuk kegiatan tunggal maupun tiap sesi. Peserta lain tetap
  tampak di daftar dan tidak otomatis menjadi Alpha.
- Absensi mendukung Hadir, Izin, Sakit, dan Alpha. Alpha baru dapat dicatat setelah
  waktu kegiatan berakhir atau kegiatan ditutup; status kosong tetap Belum diabsen.
- Rekap kegiatan dan gabungan sesi menampilkan status yang konsisten, termasuk peserta
  yang belum diabsen, serta grafik batang beranimasi.

## Penyederhanaan masuk dan QR presensi

- Peran terakhir yang dipilih disimpan di browser agar akun yang masih masuk langsung
  membuka area tersebut saat situs dibuka kembali. Pemilihan peran tetap tersedia saat
  masuk pertama kali dan peran tersimpan diperbarui saat berpindah area; keluar akun
  menghapus pilihan tersebut.
- Halaman Kode Akses hanya menyediakan Bagikan ke WhatsApp dan Perbarui Kode sebagai
  tindakan; tombol salin tautan, salin kode, dan tampilan QR dihapus.
- QR pada halaman Scan Presensi dapat diketuk untuk membuka pratinjau besar. Aksi salin
  tautan dan unduh QR dihapus.

## Pembaruan daftar dan detail kegiatan

- Halaman Kegiatan menyediakan animasi panduan pembuatan kegiatan dengan narasi
  suara Bahasa Indonesia (memprioritaskan suara laki-laki yang tersedia di perangkat),
  teks tersinkron, kontrol putar/jeda, dan navigasi langkah. Jika suara Indonesia tidak
  tersedia, narasi mencoba suara bawaan perangkat; bila TTS gagal di ponsel, animasi tetap
  berjalan otomatis tanpa suara. Panel dapat ditutup dengan tombol X atau Escape.
- Daftar kegiatan mendukung pencarian, filter jenis, status Hari Ini/Akan Datang/Selesai,
  pemilihan kegiatan atau sesi, dan hapus massal dengan laporan bila sebagian gagal.
- Tanggal dan waktu tampil di sisi kiri kartu; beberapa sesi diringkas dalam baris yang
  lebih padat. Tab status memuat kegiatan sesuai status, sementara tampilan Semua mengikuti
  bulan yang dipilih.
- Formulir kegiatan dibagi menjadi langkah Kegiatan, Jadwal, Peserta, dan Tinjau dengan
  navigasi tetap terlihat.
- Scan barcode tersedia di samping Aksi Kegiatan. Tab undangan dan QR Absen Mandiri tidak
  ditampilkan pada detail.
- Rekap menampilkan jumlah hadir laki-laki/perempuan, daftar peserta, serta tautan yang
  dapat disalin atau dibagikan lewat WhatsApp; QR rekap tidak ditampilkan.
- Kartu Nama dipindahkan ke halaman khusus sidebar dengan pratinjau cetak.

## Pembaruan pengelolaan peserta

- Daftar akun kini memiliki tab Semua, Peserta, Pengurus, Admin, dan Guru, serta filter
  status aktivasi dan pencarian nama/nama pengguna/nomor HP.
- Pengurus dapat memilih akun peserta yang belum aktivasi untuk diaktifkan massal.
  Nama dipakai sebagai nama pengguna dan tanggal lahir `DDMMYYYY` menjadi sandi
  sementara; hanya akun berperan tunggal Peserta yang diproses, lalu peserta wajib
  mengganti sandi dan melengkapi profil saat login pertama.
- Formulir Tambah Peserta ditata ulang dan diberi label/keterangan yang lebih jelas.
- Kartu nama peserta menampilkan nama dan QR ID permanen, bisa dicari, difilter menurut
  kelompok/status, dipilih, lalu dicetak vertikal atau horizontal. QR ini tidak dipakai
  untuk presensi; QR presensi tetap berputar. Menu Kartu Nama tersedia di sidebar dan
  menyediakan pratinjau kartu terpilih sebelum dicetak.
- Pemilihan massal menandai hanya peserta tunggal yang masih pending dan memiliki
  tanggal lahir valid; jumlahnya ditampilkan pada kotak centang dan tombol aktivasi.

## Penyederhanaan dashboard Admin & Pengurus

- Sapaan dashboard hanya menampilkan nama pengguna, tanpa label peran.
- Pintasan dibatasi ke Tambah Peserta, Tambah Kegiatan, dan Laporan; dua formulir
  tambah dapat dibuka langsung dari dashboard.
- Statistik jenis kelamin, rasio kehadiran, dan kartu statistik lain dihapus;
  dashboard hanya menampilkan total peserta.
- Tren kehadiran diubah menjadi grafik batang horizontal.
- Kegiatan mendatang ditampilkan dalam tabel; nama kegiatan dapat dipilih untuk
  membuka detailnya.

## Perubahan navigasi Admin & Pengurus

- Sidebar desktop kini dapat diciutkan/dibuka; tampilan menu lebih ringkas dan label
  kategori tidak menggunakan huruf kapital berjarak.
- Navigasi dikelompokkan menjadi Peserta, Kegiatan, Laporan, dan Pengaturan admin.
  Musyawarah dan pesan Ruang Teduh masuk ke kategori Laporan dengan label "Laporan Masuk".
- Program Pembelajaran tidak lagi tampil di sidebar admin karena tersedia di area Guru.
- Menu Pengurus tetap menyediakan Bantuan, tanpa kategori Pengaturan admin.
- Menu ponsel kini memakai Bottom Navigation Bar dengan tombol Beranda, Peserta,
  Kegiatan, Laporan, dan Menu. Menu membuka bottom sheet berisi kisi empat kolom
  untuk fitur tambahan; ikon dan label menu disusun dalam kolom dengan tinggi seragam
  agar teks dua baris tidak menggeser label fitur lain.
- Tampilan mobile dimulai pada skala 100% dan tetap mendukung zoom/pinch; viewport
  tidak membatasi skala maksimum.
- QR pribadi untuk presensi tetap berubah berkala dan tidak digunakan sebagai QR
  identitas pada kartu nama.

## Perbaikan backend Vercel gagal dimuat

- Menambahkan `requests` ke `requirements.txt` root dan `api/requirements.txt`.
  `backend/server.py` mengimpor paket ini, tetapi sebelumnya paket tersebut hanya
  tercantum di `backend/requirements.txt`, sehingga function Vercel dapat gagal saat
  mengimpor entrypoint.

## Perubahan halaman login

- Menghapus tombol "Absen dengan Kode (6 Digit)", "Daftar Baru (Scan QR)", dan
  "Coba Mode Demo", termasuk informasi akun demo, dari halaman login.
- Alur aktivasi akun tetap tersedia. Route pendaftaran dan absen kode tidak dihapus
  agar tautan atau QR yang sudah dibagikan tidak rusak.

## Fase 8 — Detail absen, filter jenis kelamin, tipe publik/tamu, mode offline

### Backend (`backend/server.py`)
- Kegiatan: field baru `audience` (reguler|publik) & `gender_filter` (semua|L|P) + `phase` pada respons.
- Peserta kegiatan disaring per kegiatan (`peserta_for_kegiatan`, `match_gender_filter`).
- Tamu kegiatan publik: koleksi `guest_absens` + endpoint staff & kode-akses (tambah/hapus), ikut dihitung hadir.
- Sinkronisasi absen offline: `POST /api/admin/kegiatan/{id}/absen-batch`, `POST /api/absensi/{token}/mark-batch` (waktu dinormalkan ke WITA).
- Tindak lanjut tidak hadir: koleksi `follow_ups` + `GET/POST /api/staff/kegiatan/{id}/tindak-lanjut`.
- Laporan & rekap menghormati filter peserta + tamu; `/me/kegiatan` & `/me/dashboard` menyembunyikan kegiatan yang tidak sesuai jenis kelamin.
- Performa: GZip middleware, daftar kegiatan tanpa N+1 query, index baru.

### Frontend
- `pages/admin/KegiatanDetail.jsx` (BARU): halaman detail absen dengan navigasi bar horizontal (7 tab).
- `pages/admin/KegiatanView.jsx`: daftar dikelompokkan Akan Datang → Berlangsung → Selesai, badge tipe peserta & jenis kelamin, form kegiatan + pilihan tipe peserta, filter jenis kelamin, blok "Segera Hadir".
- `lib/offline.js` + `components/OfflineBanner.jsx` (BARU): antrean absen offline & auto-sync.
- `lib/api.js`: timeout 25s + retry GET otomatis (stabilitas Vercel).
- `pages/PublicAbsensi.jsx`: badge tipe/filter, tab Tamu, mode offline.
- `pages/SelfAbsen.jsx` & `components/ProfileMenu.jsx`: FIX input kehilangan fokus tiap 1 huruf (komponen dipindah ke level modul) + tombol kirim pesan anonim.
- `pages/peserta/KegiatanList.jsx`: pengelompokan & urutan yang sama untuk jamaah.

## Fase 6 — 8 Revisi UX: Link Laporan, Action Modal, Verifikasi Akun, Absen Terfokus

Menjawab 8 permintaan revisi: laporan berbasis tautan, penggantian dropdown dengan action
modal, verifikasi kelengkapan akun saat login, absen scan yang terfokus 1 peserta,
rekap peserta berbentuk dropdown, penjaga absen dengan 2 cara absen, peserta hasil import
Excel bisa diabsen manual, serta profil untuk semua peran.

### Ditambahkan

- **Tautan laporan publik (permanen)** — `POST /api/admin/laporan/share`
  (body `{date_from, date_to, mode: harian|bulanan|custom}`) membuat token **permanen**
  dan **idempoten** (rentang + mode yang sama memakai token yang sama, sehingga tautan
  yang sudah dibagikan tidak pernah basi). `GET /api/laporan/{token}` dapat dibuka
  **tanpa login**. Koleksi baru: `laporan_links`.
- Halaman publik `PublicLaporan.jsx` di route `/laporan/:token` — ringkasan, kehadiran per
  jenis kelamin, tabel "Rincian per Kegiatan", dropdown "Rekap per Peserta", top rajin/alpha.
- **Absen mandiri terfokus** — `GET /api/me/absen/{token}` dan
  `POST /api/me/absen/{token}/mark` (keduanya **wajib login**). Endpoint hanya
  mengembalikan/menandai data **diri sendiri**; tidak ada daftar peserta lain sehingga
  titip absen tidak mungkin dilakukan.
- **Penjaga absen scan barcode** — `POST /api/delegate/kegiatan/{id}/scan-personal`
  untuk penerima delegasi (sebelumnya hanya staf yang punya endpoint scan).
- `profile_complete` (bool) + `missing_fields` (list label) pada seluruh respons user
  (`public_user`), dengan konstanta `REQUIRED_PROFILE_FIELDS` dan helper
  `profile_missing_fields()`. Field wajib: Nama Lengkap, Jenis Kelamin, Tanggal Lahir,
  No. HP, Alamat (foto profil opsional).
- Field `account_status` pada baris rekap/absen (`/admin/kegiatan/{id}/rekap`,
  `/absen/{token}`, `/delegate/kegiatan/{id}`) dan `per_peserta` pada `/admin/laporan`
  + `/laporan/{token}` — dipakai UI untuk label "Belum aktivasi".
- Komponen `components/ActionModal.jsx` — action sheet serbaguna (bottom-sheet di HP,
  dialog di desktop), dirender lewat `createPortal` ke `document.body`.
- Komponen `components/PesertaRekapList.jsx` — daftar peserta berbentuk dropdown
  (accordion) dengan kolom berjarak `Nama | Jam | Status`, pencarian, dan filter
  Semua/Hadir/Izin/Alpha.
- Halaman `pages/CompleteProfile.jsx` + route `/lengkapi-akun` — gerbang verifikasi akun.
- Halaman `pages/SelfAbsen.jsx` — pengganti `PublicAbsen.jsx`.
- Halaman `pages/peserta/PenjagaAbsen.jsx` — area penjaga absen bagi penerima delegasi,
  dengan mode **Absen Manual** dan **Scan Barcode**.
- `backend/tests/test_smoke_iteration4.py` — smoke/regression test iterasi ini
  (kredensial admin dibaca dari env `ADMIN_EMAIL`/`ADMIN_PASSWORD`).

### Diubah

- **`PESERTA_QUERY` kini mencakup `status: "pending"`** (sebelumnya hanya `active`).
  Peserta hasil import Excel yang belum aktivasi otomatis muncul di daftar absen dan
  **ikut dihitung** pada rekap/laporan. Mereka tetap tidak bisa login/absen mandiri.
- Menu dropdown "Opsi" pada kartu kegiatan diganti **action modal** berisi 8 aksi
  (Rekap Absen, Bagikan Rekap, Pengingat WhatsApp, Scan QR Peserta, Penjaga Absen,
  Edit Kegiatan, Kotak Pesan/Saran, Hapus Kegiatan) — tombol hapus terpisah dihapus.
- `ProfileMenu` tidak lagi memakai dropdown, melainkan action modal; menampilkan foto
  profil asli dan penanda bila data profil belum lengkap.
- `ProfileModal` kini **bisa mengedit** profil (sebelumnya hanya menampilkan) dan
  tersedia untuk **semua peran** (admin, pengurus, peserta).
- `RoleDashboard` memakai foto profil pengguna (sebelumnya foto stok Unsplash
  berdasarkan `avatar_gender`), plus banner peringatan bila data profil belum lengkap.
- `PesertaArea` menampilkan tab **Penjaga** secara dinamis bila pengguna memiliki
  delegasi absen aktif (jumlah kolom bottom-nav ikut menyesuaikan).
- Laporan: tombol "Share WA" (yang menyusun teks template WhatsApp) diganti
  **"Buat Link Laporan"** yang memunculkan modal berisi QR, tautan, Salin Link,
  Unduh QR, dan Bagikan Link via WhatsApp.
- `PublicRekap` dan modal Absensi memakai `PesertaRekapList`; modal Absensi kini punya
  dua bagian yang bisa dibuka/tutup: "Rekap Kehadiran" dan "Absen Manual".
- `PenjagaAbsenView` (sisi pengurus) menyediakan tombol **Absen Manual** dan
  **Scan Barcode** langsung per kegiatan, serta "Aksi Lain" berisi Kelola Delegasi.
- `ScanTab` mengarahkan hasil scan ke `/absen/{token}` dan menegaskan absen hanya untuk
  diri sendiri.
- `AbsensiModal` diekspor dari `KegiatanView` agar bisa dipakai ulang `PenjagaAbsenView`.
- Seluruh pesan sukses/gagal absen ditulis ulang dalam **Bahasa Indonesia yang sopan**
  (mis. "Mohon maaf, kegiatan ini sudah ditutup sehingga absen mandiri tidak dapat
  diproses. Silakan menghubungi pengurus untuk absen susulan.",
  "Alhamdulillah, kehadiran Anda ... berhasil dicatat. Jazakumullahu khoiro.").
- Kelengkapan jenis kelamin dinilai dari field `gender` **mentah**, bukan turunan
  `avatar_gender`, agar pengguna benar-benar memilih sendiri.

### Diperbaiki

- **Modal terpotong** — `ActionModal`/`ProfileModal` sempat terpotong karena elemen
  induk memakai `backdrop-blur`, yang membentuk *containing block* bagi
  `position: fixed`. Diperbaiki dengan `createPortal` ke `document.body`.
- **Kembali ke halaman absen setelah login** — `PublicOnly` langsung melempar pengguna
  ke `/roles` sebelum tujuan `?next=` diproses. `PublicOnly` kini menghormati `?next=`,
  sehingga alur "scan QR → login → absen" kembali ke halaman absen yang benar.
- `POST /api/delegate/kegiatan/{id}/scan-personal` membalas `422` saat body kosong;
  `content` dibuat opsional sehingga pemeriksaan hak akses (`403`) dan pesan Bahasa
  Indonesia yang sopan (`400`) berjalan lebih dulu.

### Dihapus

- `frontend/src/pages/PublicAbsen.jsx` — digantikan `SelfAbsen.jsx`. Halaman lama
  menampilkan seluruh daftar peserta sehingga memungkinkan titip absen.

---

## Fase 5 — Deployment: 1 Project Vercel + MongoDB Atlas

### Ditambahkan

- **Deployment 1 project Vercel** — frontend + backend satu domain, tanpa CORS.
  `vercel.json` memakai `buildCommand` + `outputDirectory` + `functions` + `rewrites`.
- `api/index.py` — entrypoint serverless yang me-re-export FastAPI app dari
  `backend/server.py` (kode backend tetap bisa dijalankan uvicorn di lokal).
- `requirements.txt` (root) + `api/requirements.txt` — dependency Python minimal untuk
  menekan ukuran lambda.
- `.vercelignore`, `.python-version` (3.12).
- `GET /api/health` — status server, ping DB, nama DB, flag serverless.
- `GET /api/cron/auto-close` — dipanggil Vercel Cron, diproteksi `CRON_SECRET`
  (`Authorization: Bearer` atau `X-Cron-Secret`).
- `GET /api/me/profile` — sebelumnya hanya `PATCH` yang terdaftar sehingga `GET` balas 405.
- `resolve_base_url(request)` — base URL untuk QR/tautan: env `FRONTEND_URL` → host
  request (`x-forwarded-*`) → localhost.
- `EXTRA_CORS_ORIGINS` — origin tambahan (dipisah koma).
- `tests/vercel_sim.py` — simulator urutan routing Vercel untuk uji lokal tanpa deploy.
- Dokumentasi: `README.md`, `AGENTS.md`, `docs/` (ARCHITECTURE, API, DATABASE, AUTH,
  FEATURES, TESTING, TROUBLESHOOTING), `DEPLOY_VERCEL.md`, `vercel-env.example.md`,
  `CHANGELOG.md`.
- `frontend/yarn.lock` di-commit agar build Vercel reproducible.
- Script `vercel-build` = `CI=false craco build`.

### Diubah

- **Database dipindah ke MongoDB Atlas** (`DB_NAME=ekertalangu`).
- Mongo client: `maxPoolSize` kecil saat serverless, `tlsCAFile=certifi.where()` untuk
  Atlas SRV, timeout eksplisit, fallback `MONGODB_URI`, `DB_NAME` default `ekertalangu`.
- Index + seed dipindah dari event `startup` ke `_run_init()` yang dipanggil
  `ensure_init()` lewat HTTP middleware, ditandai `app_settings.__init__` (`INIT_VERSION`)
  — cold start tidak mengulang kerja berat.
- Scheduler `while True` diganti `maybe_auto_close()` (lazy per request, throttle 60
  detik, klaim slot lewat `app_settings.__auto_close__`). Loop lama hanya aktif di server
  persisten (`not IS_SERVERLESS and RUN_SCHEDULER != "0"`).
- `get_jwt_secret()` membaca env saat dipakai, bukan saat import — error 500 dengan pesan
  jelas alih-alih modul gagal di-import.
- `frontend/src/lib/api.js` — base URL menjadi relatif (`/api`) bila
  `REACT_APP_BACKEND_URL` kosong.
- Endpoint penghasil URL (`/qr/public`, `/staff/activation-qr`, QR kegiatan, share rekap,
  absen mandiri) sekarang menerima `request` dan memakai `resolve_base_url()`.

### Diperbaiki

- **`/` membalas 404 NOT_FOUND di produksi meski build sukses.** Penyebab: `vercel.json`
  memakai legacy `builds` + `routes`, sehingga output build bersarang dan tidak berada di
  root deployment; aturan `/static/(.*)` → 404 ikut mematikan seluruh JS/CSS.
  Diganti konfigurasi modern dengan `outputDirectory`.
- **QR pendaftaran mengarah ke domain preview, bukan domain produksi.** Penyebab: `link`
  dan gambar QR ikut disimpan di `app_settings.public_qr`, sementara sandbox dan produksi
  memakai database Atlas yang sama. Sekarang hanya token yang disimpan; link dan gambar
  dihitung setiap request.
- `GET /api/me/profile` → 405 Method Not Allowed.

### Dihapus

- `frontend/vercel (1).json` — digantikan `vercel.json` di root.

### Catatan operasional

- Vercel: Root Directory `./`, Framework Preset `Other`, Build & Output Settings default.
- Env wajib: `MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `FRONTEND_URL`, `ADMIN_EMAIL`,
  `ADMIN_PASSWORD`. Opsional: `CRON_SECRET`, `EXTRA_CORS_ORIGINS`.
- **`REACT_APP_BACKEND_URL` tidak boleh diset di Vercel.**
- MongoDB Atlas Network Access wajib `0.0.0.0/0` (IP Vercel dinamis).

---

## Fase 3.1 — Perbaikan & tambahan

### Diperbaiki

- Runtime error scan QR (konflik `html5-qrcode` dengan React StrictMode `removeChild`).
  `QrScanner.jsx` ditulis ulang dengan delayed-start guard dan div reader bebas anak React.
- Pengingat WA 404 — path salah `/admin/...`, seharusnya
  `/api/staff/kegiatan/{id}/reminder`.

### Ditambahkan

- Menu sidebar **Penjaga Absen** untuk kelola delegasi terpusat.
- Komposisi jenis kelamin menampilkan angka + persentase.
- Laporan: tombol **Share WA** dengan salam otomatis (harian/bulanan) ditutup
  "Alhamdulillah jazakumullahu khoiro".
- Musyawarah: ekspor PDF gabungan per periode.
- Peserta: kartu Riwayat Kehadiran (grafik batang 6 bulan) + lonceng notifikasi
  pengumuman penting.
- **QR Aktivasi Akun** — `GET /api/staff/activation-qr`, modal dengan Download PNG &
  Salin Link.
- **Pintasan Cepat** di dashboard Admin & Pengurus.

### Diubah

- Catatan alasan pada delegasi menjadi **opsional**.
- Area Admin & Pengurus responsif (drawer + hamburger di layar kecil).

---

## Fase 3–4 — Pengurus & Peserta

- Area Pengurus: kegiatan, absensi, rekap, musyawarah, pengumuman, delegasi, pengingat WA.
- Area Peserta mobile-first bottom-nav: Beranda, Kegiatan, Scan, QR Saya, Profil.
- QR pribadi rotating (HMAC, jendela 60 detik + grace 1 window).
- QR absen mandiri per kegiatan (`/absen/{token}`) + kolom pesan/kesan.
- Collection baru: `musyawarahs`, `pengumumans`, `delegations`.
- Foto profil peserta (resize 320px di browser, disimpan base64).
- Menu profil pojok kanan di semua area; pindah kelompok dengan konfirmasi + keterangan.

---

## Fase 2 — Kegiatan, absensi, laporan

- CRUD kegiatan + recurring 4 minggu; jenis `rutin`/`khusus`/`asad`; waktu WITA.
- Absensi hadir/izin/alpha (upsert) + rekap; close/reopen; auto-close per kegiatan.
- QR kegiatan + share link rekap publik (kedaluwarsa 7 hari, 410/404).
- Dashboard statistik (total peserta L/P, akun aktif, kegiatan bulan ini, rasio,
  donut, tren 6 bulan, upcoming/recent).
- Laporan + export Excel (openpyxl) & PDF (reportlab).
- Collection baru: `kegiatans`, `absensis`.

---

## Fase 1 — Fondasi autentikasi

- Login fleksibel (email/username/nomor HP) + toggle lihat kata sandi.
- JWT di httpOnly cookie, bcrypt, lockout brute-force (5 gagal / 15 menit).
- Pendaftaran via QR publik; aktivasi akun via pencarian nama + verifikasi tanggal lahir.
- Reset mandiri **dibatasi** akun berperan tunggal `peserta` (mencegah takeover
  admin/pengurus).
- Halaman Pilih Peran; dukungan multi-peran.
- Admin: daftar pengguna, hapus, ubah peran.
- Collection: `users`, `kelompoks`, `activity_logs`, `login_attempts`, `app_settings`.
