// Sumber tunggal data "Update Terbaru" (changelog) aplikasi.
// Dipakai oleh pop-up catatan rilis (ReleaseNotes) dan halaman Tentang Aplikasi.
// Tambahkan entri baru di PALING ATAS setiap rilis.

export const APP_INFO = {
  name: "E-KERTALANGU",
  tagline: "Absensi Pengajian",
  version: "2.2.0",
  build: "2026.11.09",
  releaseYear: 2026,
  developer: "BrodyCorp",
  developerNote: "Dikembangkan untuk Majelis / Kelompok Kertalangu",
  copyright: "© 2026 BrodyCorp. Seluruh hak cipta dilindungi.",
  description:
    "Aplikasi absensi pengajian untuk Majelis/Kelompok Kertalangu. Mencatat kehadiran lewat " +
    "absen manual, QR pribadi, dan QR kegiatan, lalu menyajikan rekap harian, bulanan, serta " +
    "laporan per peserta — ringkas, ramah lansia, dan bisa dipakai dari HP.",
};

const CHANGELOG_SOURCE = [
  {
    id: "2026-12-23-scan-kegiatan-lebih-cepat",
    date: "2026-12-23",
    jenis: "fitur",
    peran: ["admin", "pengurus"],
    tujuan: "/area/admin/kegiatan",
    title: "Scan kegiatan lebih cepat",
    keterangan:
      "Tombol \"Scan kegiatan\" langsung membuka kamera dan QR kegiatan berdampingan.",
    items: [
      "Tombol \"Scan kegiatan\" langsung membuka kamera dan QR kegiatan berdampingan.",
    ],
  },
  {
    id: "2026-12-23-pilih-kegiatan-kotak-centang",
    date: "2026-12-23",
    jenis: "perubahan",
    peran: ["admin", "pengurus"],
    tujuan: "/area/admin/kegiatan",
    title: "Pilih kegiatan dengan kotak centang",
    keterangan:
      "Tekan \"Pilih\" di Daftar Kegiatan untuk Umumkan, Ubah, atau Hapus beberapa kegiatan sekaligus.",
    items: [
      "Tekan \"Pilih\" di Daftar Kegiatan untuk Umumkan, Ubah, atau Hapus beberapa kegiatan sekaligus.",
    ],
  },
  {
    id: "2026-12-23-absen-mandiri-langsung-beranda",
    date: "2026-12-23",
    jenis: "perbaikan",
    peran: ["peserta"],
    title: "Absen mandiri langsung ke Beranda",
    keterangan:
      "Setelah absen berhasil, layar menutup sendiri atau cukup ketuk di mana saja.",
    items: [
      "Setelah absen berhasil, layar menutup sendiri atau cukup ketuk di mana saja.",
    ],
  },
  {
    id: "2026-12-23-absen-qr-tanpa-login",
    date: "2026-12-23",
    jenis: "fitur",
    peran: ["admin", "pengurus"],
    tujuan: "/area/admin/kegiatan",
    title: "Absen lewat QR tanpa login",
    keterangan:
      "Di kegiatan bertipe Terbuka, peserta cukup scan QR, pilih tanggal lahir, lalu tekan namanya. Nama yang belum ketemu masuk ke \"Menunggu dicek\" di tab Tamu.",
    items: [
      "Di kegiatan bertipe Terbuka, peserta cukup scan QR, pilih tanggal lahir, lalu tekan namanya.",
      "Nama yang belum ketemu masuk ke \"Menunggu dicek\" di tab Tamu.",
    ],
  },
  {
    id: "2026-12-13-umumkan-kegiatan",
    date: "2026-12-13",
    jenis: "fitur",
    peran: ["admin", "pengurus"],
    tujuan: "/area/admin/kegiatan",
    title: "Umumkan kegiatan lebih cepat",
    keterangan:
      "Tekan Umumkan di Daftar Kegiatan, pesan terisi otomatis. Bisa tampil sebagai pop-up.",
    items: [
      "Tekan Umumkan di Daftar Kegiatan, pesan terisi otomatis. Bisa tampil sebagai pop-up.",
    ],
  },
  {
    id: "2026-12-12-profil-kartu-anggota-panel",
    date: "2026-12-12",
    jenis: "fitur",
    peran: ["admin", "pengurus"],
    tujuan: "/area/admin/profil",
    title: "Profil dan Kartu anggota di panel Admin/Pengurus",
    keterangan:
      "Buka Profil saya dan Kartu anggota langsung di panel aktif. Tombol navigasi dan muat ulang tetap membuka halaman yang dituju.",
    items: [
      "Buka Profil saya dari jendela avatar; Kartu anggota tersedia dari halaman Profil.",
      "Tautan Lengkapi dan Ubah data profil tetap berada di panel Admin atau Pengurus.",
    ],
  },
  {
    id: "2026-12-12-label-asal-daerah",
    date: "2026-12-12",
    jenis: "perbaikan",
    peran: ["admin", "pengurus", "peserta"],
    title: "Label Asal daerah lebih jelas",
    keterangan:
      "Label Asal kelompok / daerah disederhanakan menjadi Asal daerah, dengan contoh pengisian Banyuwangi.",
    items: [
      "Data yang tersimpan tetap memakai kolom yang sama.",
      "Label diperbarui pada form peserta, detail profil, dan Kartu anggota.",
    ],
  },
  {
    id: "2026-12-12-pop-up-pengumuman",
    date: "2026-12-12",
    jenis: "fitur",
    peran: ["admin", "pengurus", "guru", "peserta"],
    title: "Pop-up pengumuman dan navigasi",
    keterangan:
      "Pop-up pengumuman, pembaruan ringkas, scroll sidebar, dan label tutorial kini lebih baik.",
    items: [
      "Pengumuman dapat dijadwalkan sebagai pop-up yang muncul sekali per pengguna.",
      "Kartu pembaruan dapat diperluas saat keterangannya melebihi dua baris.",
      "Sidebar desktop memiliki area gulir sendiri; label Baru tutorial di Admin/Pengurus dihapus.",
    ],
  },
  {
    id: "2026-12-11-bulk-data-peserta",
    date: "2026-12-11",
    jenis: "fitur",
    peran: ["admin", "pengurus"],
    title: "Bulk data peserta lebih ringkas",
    keterangan:
      "Tambah peserta lewat tabel yang lebih sederhana, tempel data dari Excel, dan periksa tanggal lahir serta nomor HP sebelum menyimpan.",
    items: [
      "Tabel peserta dimulai dengan tiga baris dan bisa menambah atau menyembunyikan kolom tempat lahir.",
      "Tempel data dari Excel mengisi beberapa baris sekaligus.",
      "Tanggal lahir dan nomor HP ditandai jika formatnya tidak sesuai.",
    ],
  },
  {
    id: "2026-12-11-simpan-manual-musyawarah",
    date: "2026-12-11",
    jenis: "fitur",
    peran: ["admin", "pengurus"],
    title: "Catatan musyawarah tersimpan saat diminta",
    keterangan:
      "Catatan kini disimpan lewat tombol Simpan. Perubahan yang belum disimpan dapat disimpan, dibuang, atau dibatalkan sebelum berpindah.",
    items: [
      "Editor memiliki judul, daftar catatan, dan status penyimpanan.",
      "Ekspor PDF tersedia lewat pilihan rentang tanggal.",
    ],
  },
  {
    id: "2026-12-11-tutorial-video-peserta",
    date: "2026-12-11",
    jenis: "fitur",
    peran: ["peserta"],
    title: "Tutorial video tersedia untuk peserta",
    keterangan:
      "Peserta dapat membuka video yang memang ditujukan untuk peserta dari menu area peserta.",
    items: [
      "Menu tutorial hanya muncul jika ada video untuk peserta.",
      "Label Baru akan hilang setelah halaman tutorial dibuka.",
    ],
  },
  {
    id: "2026-12-11-modal-pindah-peran",
    date: "2026-12-11",
    jenis: "perbaikan",
    peran: ["admin", "guru", "pengurus", "peserta"],
    title: "Pindah peran lebih mudah dipilih",
    keterangan:
      "Pilihan peran kini tampil di jendela modal dengan keterangan, penanda peran aktif, dan navigasi yang sesuai dengan akses akun.",
    items: [
      "Modal dapat ditutup dengan tombol tutup, Escape, atau klik di luar.",
      "Peran yang sedang aktif mendapat fokus awal.",
    ],
  },
  {
    id: "2026-12-04-saran-nama-tidak-error",
    date: "2026-12-04",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Mengetik nama kegiatan tidak lagi gagal tampil",
    keterangan:
      "Daftar saran nama pada langkah Dasar memakai fungsi tanggal yang belum diimpor, sehingga halaman gagal ditampilkan saat saran muncul.",
    items: [
      "Fungsi tanggal untuk label saran nama kini diimpor dengan benar.",
      "Mengetik nama kegiatan menampilkan saran tanpa memunculkan pesan gagal tampil.",
    ],
  },
  {
    id: "2026-12-03-hapus-kegiatan-dialog",
    date: "2026-12-03",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Hapus kegiatan memakai dialog sendiri",
    keterangan:
      "Menghapus kegiatan tidak lagi memakai kotak bawaan browser, baik dari daftar maupun dari menu Aksi di halaman Detail.",
    items: [
      "Bar pilih beberapa hanya muncul saat ada kegiatan dipilih.",
      "Di HP bar melayang berganti menjadi jumlah terpilih dan tombol Hapus.",
      "Dialog hapus: fokus awal di Batalkan, Esc membatalkan, klik di luar tidak menghapus.",
      "Tombol nonaktif selama proses, lalu muncul pesan \"{n} kegiatan dihapus\".",
      "Item \"Mode pos scan\" di menu Aksi hanya tampil di HP.",
    ],
  },
  {
    id: "2026-12-03-kalender-terpadu",
    date: "2026-12-03",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Kalender kegiatan lebih ringkas",
    keterangan:
      "Tampilan kalender hanya menampilkan kalender bulanan, tanpa daftar kegiatan di bawahnya.",
    items: [
      "Daftar \"Akan datang\" dan \"Selesai\" di bawah kalender dihapus.",
      "Ada keterangan warna: hijau berlangsung, biru akan datang, abu-abu selesai.",
      "Chip tanggal memakai jam sesi pertama dan judul kegiatan.",
      "Kartu kegiatan di jendela tanggal bisa diketuk seluruhnya; ikon pensil untuk mengubah.",
      "Tombol tambah kegiatan di tanggal terpilih dibuat lebar dan berwarna hijau.",
    ],
  },
  {
    id: "2026-12-03-pilihan-dan-absen-cepat",
    date: "2026-12-03",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Halaman pilihan dan Absen cepat lebih sederhana",
    keterangan:
      "Halaman Tambah Kegiatan kini tiga pilihan, dan Absen cepat hanya meminta nama, jenis, peserta, dan jam selesai.",
    items: [
      "Pilihan \"Kegiatan multi-sesi\" dihapus; beberapa sesi diatur di langkah Jadwal.",
      "Absen cepat: nama dengan saran, jenis berupa chip, ringkasan peserta dengan tombol Ubah.",
      "Jam cukup satu baris \"Mulai sekarang, selesai {jam} ({durasi})\" dengan tombol Ubah.",
      "Tombol nonaktif setelah diketuk agar tidak tersimpan dua kali.",
    ],
  },
  {
    id: "2026-12-03-wizard-rapi-saran-nama",
    date: "2026-12-03",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Wizard tambah kegiatan lebih rapi dan ada saran nama",
    keterangan:
      "Isian wizard kini satu kolom penuh dengan saran nama kegiatan, jadwal sesi yang ringkas, dan pengaturan lanjutan yang tidak memenuhi layar.",
    items: [
      "Nama kegiatan menampilkan saran dari jadwal sebelumnya.",
      "Jenis, pengajar, materi, dan lokasi memakai lebar penuh.",
      "Alamat Google Maps disembunyikan di balik tautan kecil.",
      "Beberapa waktu dalam sehari memakai saklar dan daftar sesi ringkas.",
      "Jadwal rutin bulanan pindah ke Pengaturan lanjutan.",
      "Pengaturan lanjutan dan Fitur tambahan tertutup bila masih default.",
    ],
  },
  {
    id: "2026-12-03-tinjau-tidak-menyimpan-otomatis",
    date: "2026-12-03",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Langkah Tinjau tidak lagi menyimpan otomatis",
    keterangan:
      "Kegiatan hanya tersimpan setelah tombol Simpan kegiatan diketuk. Masuk ke langkah Tinjau tidak lagi menyimpan, dan ketukan cepat setelahnya diabaikan.",
    items: [
      "Tombol Lanjut dan Simpan kegiatan kini dua elemen terpisah.",
      "Ketukan Simpan diabaikan selama 800 ms setelah masuk langkah Tinjau.",
      "Enter di langkah mana pun tidak menyimpan.",
      "Simpan nonaktif setelah diketuk sampai selesai (mencegah simpan ganda).",
    ],
  },
  {
    id: "2026-12-02-absen-satu-kali-sesi",
    date: "2026-12-02",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Absen satu kali untuk kegiatan bersesi",
    keterangan:
      "Peserta hanya absen di satu sesi. Setelah Hadir/Izin/Sakit, namanya tidak lagi dihitung belum diabsen di sesi lain, dan Alpha otomatis hanya diberikan saat sesi terakhir selesai.",
    items: [
      "Peserta hanya absen di satu sesi; sesi lain menampilkan Sudah absen di sesi lain.",
      "Tombol Pindahkan ke sesi ini dengan dialog Ya/Batal dan Log Aktivitas.",
      "Scan di sesi lain ditolak dengan pesan yang jelas.",
      "Alpha otomatis hanya untuk yang belum punya status di sesi mana pun, saat sesi terakhir selesai.",
      "Pilihan Peserta wajib sesi ini dihapus dari formulir; data lama dibiarkan.",
    ],
  },
  {
    id: "2026-12-02-kalender-terpadu",
    date: "2026-12-02",
    jenis: "fitur",
    tujuan: "/area/admin/kegiatan",
    title: "Kalender kegiatan terpadu di Daftar Kegiatan",
    keterangan:
      "Kalender kini ada di Daftar Kegiatan: kegiatan tampil di dalam kotak tanggal, dan klik tanggal membuka jendela berisi daftar kegiatan hari itu. Menu sidebar Kalender Kegiatan dihapus.",
    items: [
      "Kegiatan tampil di dalam kotak tanggal: chip jam + judul di laptop, titik penanda di HP.",
      "Klik tanggal membuka jendela berisi jumlah kegiatan, kartu per kegiatan, tombol Absensi dan Detail dan edit.",
      "Tombol Tambah kegiatan di tanggal ini selalu tersedia, termasuk tanggal kosong dan tanggal lewat.",
      "Navigasi bulan dan tombol Hari ini tersedia.",
      "Menu sidebar Kalender Kegiatan dihapus; alamat lama dialihkan ke Daftar Kegiatan tampilan kalender.",
      "Pilih semua yang tampil hanya muncul di tampilan daftar.",
    ],
  },
  {
    id: "2026-12-02-regu-undian-tab-pesan-anonim",
    date: "2026-12-02",
    jenis: "fitur",
    tujuan: "/area/admin/kegiatan",
    title: "Tab Regu, nomor undian, dan pesan anonim",
    keterangan:
      "Detail kegiatan punya tab Regu dan Nomor undian bila fiturnya aktif. Peserta yang hadir otomatis ditempatkan. Tab di HP tidak lagi bergeser samping, dan nama pengirim kesan & pesan bisa disembunyikan.",
    items: [
      "Tab Regu dan Nomor undian muncul hanya bila fiturnya aktif pada kegiatan itu.",
      "Peserta yang hadir otomatis masuk regu terkecil dengan jenis kelamin sama dan dapat nomor undian yang belum terpakai.",
      "Acak ulang dan ubah jumlah regu memakai dialog Ya/Batal serta tercatat di Log Aktivitas.",
      "Tab Detail Kegiatan di HP tidak melayang dan tanpa geser samping; ikon di atas, label pendek.",
      "Kesan & pesan: opsi sembunyikan nama pengirim. Hanya Administrator yang bisa membuka nama, dan tercatat di Log Aktivitas.",
    ],
  },
  {
    id: "2026-12-02-wizard-kegiatan",
    date: "2026-12-02",
    jenis: "fitur",
    tujuan: "/area/admin/kegiatan",
    title: "Wizard tambah/edit kegiatan dan fitur tambahan",
    keterangan:
      "Form kegiatan kini berupa wizard 4 langkah (Dasar, Jadwal, Peserta, Tinjau) dengan garis progres. Ada bagian Fitur tambahan: pembagian regu, nomor undian, dan kesan & pesan.",
    items: [
      "Wizard 4 langkah dengan garis progres tipis; HP layar penuh, laptop ±520px.",
      "Fitur tambahan: pembagian regu (2–12), nomor undian, kesan & pesan.",
      "Bagian Pengaturan lanjutan dan Fitur tambahan bisa dilipat, otomatis terbuka bila bukan default.",
      "Tinjau tanpa kotak centang; tombol Simpan selalu aktif dan hanya menyimpan saat ditekan.",
    ],
  },
  {
    id: "2026-12-02-pendaftaran-jenis-kelamin-grup",
    date: "2026-12-02",
    jenis: "fitur",
    tujuan: "/area/admin/pendaftaran-aktif",
    title: "Pendaftaran: jenis kelamin dan acak grup",
    keterangan:
      "Formulir pendaftaran kini meminta jenis kelamin. Detail pendaftaran punya tab Rekap, Daftar, dan Grup; grup diacak di server dengan putra dan putri terpisah serta jumlah merata.",
    items: [
      "Formulir pendaftaran meminta jenis kelamin (diambil dari profil bila sudah ada).",
      "Rekap menampilkan jumlah putra dan putri.",
      "Tab Grup: anggota 2–8 orang, acak di server, putra dan putri terpisah.",
      "Bagikan grup ke WhatsApp hanya berisi nama.",
      "Jalur 'Buat kegiatan berabsen' dihapus dari tampilan.",
    ],
  },
  {
    id: "2026-12-02-rapi-hp",
    date: "2026-12-02",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Bar melayang, modal Aksi, dan Absen Manual lebih rapi di HP",
    keterangan:
      "Bar melayang kini selebar isi halaman dengan ikon tersebar merata. Modal Aksi menjadi kartu kecil di tengah tanpa tombol Tutup besar. Judul ganda di Daftar Kegiatan dihapus dan Absen Manual memakai satu tombol Hadirkan semua.",
    items: [
      "Bar melayang selebar isi halaman, ikon tersebar merata, tinggi 52px.",
      "Modal Aksi berupa kartu kecil di tengah; tutup lewat ikon X atau ketuk di luar.",
      "Judul ganda di Daftar Kegiatan dihapus; navigasi bulan dan pilihan tampilan satu baris.",
      "Absen Manual memakai satu tombol Hadirkan semua dengan dialog Ya/Batal.",
    ],
  },
  {
    id: "2026-12-02-bar-aksi-melayang",
    date: "2026-12-02",
    jenis: "fitur",
    tujuan: "/area/admin/kegiatan",
    title: "Bar tombol melayang di HP",
    keterangan:
      "Halaman admin dan pengurus kini memakai satu bar tombol melayang di HP: cari, filter, tambah, halaman, bagikan, dan aksi. Bar selalu terlihat dan hanya disembunyikan saat papan ketik terbuka.",
    items: [
      "Satu bar tombol melayang di HP untuk halaman admin dan pengurus.",
      "Slot tombol: cari, filter, tambah, halaman, bagikan, dan aksi.",
      "Bar selalu terlihat dan hanya disembunyikan saat papan ketik terbuka.",
    ],
  },
  {
    id: "2026-12-02-petugas-presensi",
    date: "2026-12-02",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Petugas presensi lebih mudah diatur",
    keterangan:
      "Cari nama minimal 2 huruf, klik nama untuk menugaskan, dan ikon tong untuk mencabut. Menu Aksi kegiatan dan jendela Petugas presensi ikut dirapikan.",
    items: [
      "Cari nama minimal 2 huruf, klik nama untuk menugaskan.",
      "Ikon tong untuk mencabut penugasan.",
      "Menu Aksi kegiatan dan jendela Petugas presensi dirapikan.",
    ],
  },
  {
    id: "2026-12-02-cadangan-pendaftaran",
    date: "2026-12-02",
    jenis: "perbaikan",
    tujuan: "/area/admin/cadangan",
    title: "Unduh cadangan Pendaftaran diperbaiki",
    keterangan:
      "Berkas cadangan data Pendaftaran kini bisa diunduh kembali dengan benar.",
    items: [
      "Berkas cadangan data Pendaftaran kini bisa diunduh kembali dengan benar.",
    ],
  },
  {
    id: "2026-11-29-tips-dan-sidebar-peserta",
    date: "2026-11-29",
    jenis: "perbaikan",
    tujuan: "/area/peserta",
    title: "Tips lebih mudah dibaca dan sidebar peserta lebih rapi",
    keterangan:
      "Tips kini berada di bawah bar navigasi dengan huruf lebih besar. Sidebar peserta dikelompokkan menjadi Utama, Absensi, dan Lainnya.",
    items: [
      "Tips kini berada di bawah bar navigasi dengan huruf lebih besar. Sidebar peserta dikelompokkan menjadi Utama, Absensi, dan Lainnya.",
    ],
  },
  {
    id: "2026-11-29-kegiatan-dari-pendaftaran",
    date: "2026-11-29",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Kegiatan dari pendaftaran hanya berisi yang ikut",
    keterangan:
      "Kegiatan yang dibuat dari pendaftaran kini hanya memuat pendaftar yang memilih ikut, sehingga absen dan rekap tidak lagi menampilkan semua peserta.",
    items: [
      "Kegiatan yang dibuat dari pendaftaran kini hanya memuat pendaftar yang memilih ikut, sehingga absen dan rekap tidak lagi menampilkan semua peserta.",
    ],
  },
  {
    id: "2026-11-29-tips-pasang-aplikasi",
    date: "2026-11-29",
    jenis: "fitur",
    tujuan: "/area/peserta",
    title: "Tips dan pasang aplikasi",
    keterangan:
      "Tips jalur menu bergantian sesuai peran di bawah menu, dan ikon untuk memasang aplikasi di layar utama HP.",
    items: [
      "Tips jalur menu bergantian sesuai peran di bawah menu, dan ikon untuk memasang aplikasi di layar utama HP.",
    ],
  },
  {
    id: "2026-11-29-tampilan-peserta-laptop",
    date: "2026-11-29",
    jenis: "perbaikan",
    tujuan: "/area/peserta",
    title: "Tampilan peserta di laptop",
    keterangan:
      "Di laptop, area peserta kini memakai sidebar seperti admin. Di HP tetap sama. Bar bawah penjaga absen kini selalu terlihat.",
    items: [
      "Di laptop, area peserta kini memakai sidebar seperti admin. Di HP tetap sama. Bar bawah penjaga absen kini selalu terlihat.",
    ],
  },
  {
    id: "2026-11-26-rekap-pendaftaran-lengkap",
    date: "2026-11-26",
    jenis: "perbaikan",
    tujuan: "/area/admin/pendaftaran-aktif",
    title: "Rekap pendaftaran lebih lengkap",
    keterangan:
      "Rekap kini menampilkan yang tidak ikut. Alasan bisa ditampilkan di tautan rekap bila diaktifkan admin.",
    items: [
      "Rekap kini menampilkan yang tidak ikut. Alasan bisa ditampilkan di tautan rekap bila diaktifkan admin.",
    ],
  },
  {
    id: "2026-11-26-penjaga-rapi",
    date: "2026-11-26",
    jenis: "fitur",
    tujuan: "/area/peserta",
    title: "Penjaga absen lebih rapi",
    keterangan:
      "Absensi dan scan QR kini punya jalur sendiri langsung dari kartu kegiatan. Kode akses dihapus.",
    items: [
      "Absensi dan scan QR kini punya jalur sendiri langsung dari kartu kegiatan. Kode akses dihapus.",
    ],
  },
  {
    id: "2026-11-26-penjaga-absen",
    date: "2026-11-26",
    jenis: "fitur",
    tujuan: "/area/admin/kegiatan",
    title: "Penjaga absen",
    keterangan:
      "Pengurus bisa menunjuk penjaga absen per kegiatan. Penjaga menandai hadir atau izin, membatalkan catatannya sendiri, menambah tamu, dan membagikan rekap. Kegiatan otomatis selesai saat waktunya habis.",
    items: [
      "Pengurus bisa menunjuk penjaga absen per kegiatan. Penjaga menandai hadir atau izin, membatalkan catatannya sendiri, menambah tamu, dan membagikan rekap. Kegiatan otomatis selesai saat waktunya habis.",
    ],
  },
  {
    id: "2026-11-26-pendaftaran-izin",
    date: "2026-11-26",
    jenis: "fitur",
    tujuan: "/area/admin/pendaftaran-aktif",
    title: "Pendaftaran dan izin lebih mudah",
    keterangan:
      "Peserta cukup cari nama untuk mendaftar atau mengajukan izin. Admin bisa membagikan tautan rekap pendaftaran. Perbaikan error saat mendaftar.",
    items: [
      "Peserta cukup cari nama untuk mendaftar atau mengajukan izin. Admin bisa membagikan tautan rekap pendaftaran. Perbaikan error saat mendaftar.",
    ],
  },
  {
    id: "2026-11-25-pendaftaran-sederhana",
    date: "2026-11-25",
    jenis: "fitur",
    tujuan: "/area/admin/pendaftaran-aktif",
    title: "Pendaftaran kegiatan lebih sederhana dan fleksibel",
    keterangan:
      "Satu daftar, bagikan rekap ke WhatsApp, nomor HP opsional, dan formulir bisa tanpa logo.",
    items: [
      "Satu daftar, bagikan rekap ke WhatsApp, nomor HP opsional, dan formulir bisa tanpa logo.",
    ],
  },
  {
    id: "2026-11-25-login",
    date: "2026-11-25",
    jenis: "perbaikan",
    title: "Login lebih lancar untuk semua akun",
    keterangan:
      "Kata sandi awal menerima DDMMYY atau DDMMYYYY, reset tersimpan, dan pesan gagal lebih jelas.",
    items: [
      "Kata sandi awal menerima DDMMYY atau DDMMYYYY, reset tersimpan, dan pesan gagal lebih jelas.",
    ],
  },
  {
    id: "2026-11-23-pendataan-massal",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin/pendataan",
    title: "Setujui pendataan sekaligus",
    keterangan: "Centang beberapa pengajuan lalu setujui atau tolak sekaligus.",
    items: ["Centang beberapa pengajuan lalu setujui atau tolak sekaligus."],
  },
  {
    id: "2026-11-23-pendaftaran-kegiatan",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin/pendaftaran-aktif",
    title: "Pendaftaran jadi kegiatan berabsen",
    keterangan: "Setelah pendaftaran ditutup, yang ikut langsung jadi peserta kegiatan dan bisa dibagi regu.",
    items: ["Setelah pendaftaran ditutup, yang ikut langsung jadi peserta kegiatan dan bisa dibagi regu."],
  },
  {
    id: "2026-11-23-acak-regu-fix",
    date: "2026-11-23",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Acak regu tidak error lagi",
    keterangan: "Pesan jelas muncul bila peserta kosong atau jumlah regu terlalu banyak.",
    items: ["Pesan jelas muncul bila peserta kosong atau jumlah regu terlalu banyak."],
  },
  {
    id: "2026-11-23-acak-regu",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin/kegiatan",
    title: "Acak regu dan nomor undian",
    keterangan: "Bagi peserta ke regu secara acak dan beri nomor undian di halaman kegiatan.",
    items: ["Bagi peserta ke regu secara acak dan beri nomor undian di halaman kegiatan."],
  },
  {
    id: "2026-11-23-ganti-password",
    date: "2026-11-23",
    jenis: "fitur",
    title: "Ganti password saat login pertama",
    keterangan: "Password awal wajib diganti agar akun lebih aman.",
    items: ["Password awal wajib diganti agar akun lebih aman."],
  },
  {
    id: "2026-11-23-cadangan-data",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin/cadangan",
    title: "Cadangan data",
    keterangan: "Unduh salinan data peserta, kegiatan, absensi, dan pendaftaran dari menu Pengaturan.",
    items: ["Unduh salinan data peserta, kegiatan, absensi, dan pendaftaran dari menu Pengaturan."],
  },
  {
    id: "2026-11-23-rekap-bulanan-info",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin/rekap-bulanan",
    title: "Rekap bulanan lebih informatif",
    keterangan: "Tooltip rincian kehadiran, nama peserta bisa diklik untuk riwayat, tombol sembunyikan berfungsi.",
    items: ["Tooltip rincian kehadiran, nama peserta bisa diklik untuk riwayat, tombol sembunyikan berfungsi."],
  },
  {
    id: "2026-11-23-modal-daftar",
    date: "2026-11-23",
    jenis: "perbaikan",
    title: "Modal pembaruan berbentuk daftar",
    keterangan: "Ada label, tanggal, dan tombol Coba sekarang.",
    items: ["Ada label, tanggal, dan tombol Coba sekarang."],
  },
  {
    id: "2026-11-23-scan-pesan",
    date: "2026-11-23",
    jenis: "perbaikan",
    tujuan: "/area/admin/kegiatan",
    title: "Pesan penolakan Scan Presensi lebih jelas",
    keterangan: "Scan Presensi: pesan penolakan lebih jelas, misalnya di luar jam kegiatan.",
    items: ["Scan Presensi: pesan penolakan lebih jelas, misalnya di luar jam kegiatan."],
  },
  {
    id: "2026-11-23-kategori-generus",
    date: "2026-11-23",
    jenis: "perbaikan",
    tujuan: "/area/admin/peserta",
    title: "Tab Generus/Dewasa mengikuti status pernikahan",
    keterangan: "Tab Generus/Dewasa langsung mengikuti status pernikahan; jenjang hanya untuk Generus.",
    items: ["Perbaikan: tab Generus/Dewasa langsung mengikuti status pernikahan; jenjang hanya untuk Generus."],
  },
  {
    id: "2026-11-23-modal-pembaruan",
    date: "2026-11-23",
    title: "Modal Pembaruan terbaru lebih sederhana",
    keterangan: "Modal Pembaruan terbaru lebih sederhana, dengan tombol WhatsApp ke admin.",
    items: ["Modal Pembaruan terbaru lebih sederhana, dengan tombol WhatsApp ke admin."],
  },
  {
    id: "2026-11-23-kalender-lebar",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin/kalender",
    title: "Kalender kegiatan lebih lebar",
    keterangan: "Kalender kegiatan lebih lebar; klik tanggal langsung ke Absensi atau jendela sesi.",
    items: ["Kalender kegiatan lebih lebar; klik tanggal langsung ke Absensi atau jendela sesi."],
  },
  {
    id: "2026-11-23-dashboard-ringkas",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin",
    title: "Dashboard lebih sederhana",
    keterangan: "Dashboard lebih sederhana dan ringkas.",
    items: ["Dashboard lebih sederhana dan ringkas."],
  },
  {
    id: "2026-11-23-halaman-user",
    date: "2026-11-23",
    jenis: "fitur",
    tujuan: "/area/admin/peserta",
    title: "Halaman User lebih sederhana",
    keterangan: "Daftar nama, filter status, mode Pilih, dan kategori otomatis dari status pernikahan.",
    items: [
      "Halaman User lebih sederhana: daftar nama, filter status, mode Pilih, dan kategori otomatis dari status pernikahan.",
    ],
  },
  {
    id: "2026-11-23-perbaikan-notifikasi",
    date: "2026-11-23",
    jenis: "perbaikan",
    title: "Perbaikan notifikasi dan tanggal lahir",
    keterangan: "Notifikasi, undangan, dan pemeriksa maintenance tidak lagi error; tanggal lahir bisa dipilih lewat kalender.",
    items: [
      "Perbaikan: notifikasi, undangan, dan pemeriksa maintenance tidak lagi error; tanggal lahir bisa dipilih lewat kalender.",
    ],
  },
  {
    id: "2026-11-19-masuk-akun",
    date: "2026-11-19",
    jenis: "fitur",
    title: "Masuk akun lebih ringkas",
    keterangan: "Bisa masuk dengan nomor HP, email, username, atau nama.",
    items: [
      "Masuk akun:",
      "Halaman masuk lebih ringkas. Bisa masuk dengan nomor HP, email, username, atau nama.",
      "Lupa kata sandi? Ketuk satu kali, kata sandi kembali ke tanggal lahir (DDMMYY).",
      "Rekap dan laporan:",
      "Rekap dibuat per kegiatan. Peserta yang sudah hadir di kegiatan sebelumnya pada hari yang sama tidak dihitung lagi sebagai Alpha.",
      "Rekap gabungan tersedia bila dipilih, dengan persen kehadiran.",
      "Kartu angka di rekap bisa diketuk untuk menyaring daftar.",
      "Tautan rekap publik berlaku 7 hari. Jam kehadiran bisa ditampilkan atau disembunyikan lewat saklar saat membagikan.",
      "Pesan WhatsApp rekap lebih singkat: nama kegiatan, tanggal, dan tautan.",
      "Kegiatan:",
      "Tambah Kegiatan lebih ringkas, langkah Peserta disederhanakan.",
      "Pengajar bisa ditandai di data peserta, dan pengajar yang tidak wajib absen dipilih per nama di tiap kegiatan.",
      "Absen sebelumnya kini berupa daftar kegiatan lama: bisa dicari, diisi absennya, atau disalin jadi kegiatan baru.",
      "Tombol X dan Batal di Tambah Kegiatan langsung kembali ke Daftar Kegiatan.",
      "Pos Scan dan tautan kartu tanpa login tersedia untuk pengurus.",
      "Izin dan notifikasi:",
      "Izin lewat HP langsung tercatat Izin di absen manual dan bisa disetujui atau dibatalkan pengurus.",
      "Notifikasi hadir, izin, sakit, dan alpha aktif kembali.",
      "Teks halaman izin diperbarui.",
      "Aplikasi lebih cepat dibuka dan lebih ringan, terutama di daftar yang panjang.",
    ],
  },
  {
    id: "2026-11-18-rekap-rapi",
    date: "2026-11-18",
    jenis: "fitur",
    tujuan: "/area/admin/rekap-bulanan",
    title: "Rekap lebih rapi, tautan lebih aman",
    keterangan: "Tiap tautan rekap kini menampilkan satu kegiatan saja.",
    peran: ["admin", "pengurus"],
    items: [
      "Tiap tautan rekap kini menampilkan satu kegiatan saja. Ketuk Hadir, Izin, Sakit, atau Alpha untuk melihat namanya, dan saring dengan L atau P.",
      "Rekap gabungan dibuat sendiri dari Daftar Kegiatan, dan satu orang dihitung sekali dalam sehari.",
      "Laporan harian tidak lagi memakai angka sesi. Persen hanya ada di total gabungan.",
      "Tombol Bagikan rekap kini di samping Scan kamera. Jam kehadiran bisa ditampilkan atau disembunyikan, dan tautan bisa dinonaktifkan atau dihapus.",
      "Tautan rekap berlaku 7 hari.",
    ],
  },
  {
    id: "2026-11-18-pendataan",
    date: "2026-11-18",
    jenis: "fitur",
    tujuan: "/area/admin/pendataan",
    title: "Pendataan peserta",
    keterangan: "Pengurus bisa membuat tautan agar peserta melengkapi datanya sendiri.",
    peran: ["admin", "pengurus"],
    items: [
      "Pengurus bisa membuat tautan agar peserta melengkapi datanya sendiri.",
      "Isian peserta masuk ke tinjauan lebih dulu dan tidak langsung mengubah data.",
    ],
  },
  {
    id: "2026-11-18-kartu-kategori",
    date: "2026-11-18",
    jenis: "fitur",
    tujuan: "/area/admin/kartu-nama",
    title: "Kartu Nama dengan kategori",
    keterangan: "Kartu menampilkan kategori dan kode QR tetap untuk presensi.",
    peran: ["admin", "pengurus"],
    items: [
      "Kartu menampilkan kategori Bapak-bapak, Ibu-ibu, atau Muda-mudi dan kode QR tetap untuk presensi.",
      "Scan kartu di kegiatan tidak mengharuskan peserta login.",
    ],
  },
  {
    id: "2026-11-18-alamat-baru",
    date: "2026-11-18",
    title: "Alamat baru aplikasi",
    keterangan: "Alamat aplikasi sekarang ekertalangu.vercel.app.",
    items: [
      "Alamat aplikasi sekarang ekertalangu.vercel.app. Alamat lama tetap bisa dibuka dan dialihkan otomatis.",
    ],
  },
  {
    id: "2026-11-16-kartu-nama",
    date: "2026-11-16",
    jenis: "fitur",
    tujuan: "/area/admin/kartu-nama",
    title: "Kartu nama diperbarui",
    keterangan: "Tombol cetak menempel di bawah saat daftar digulir.",
    tujuan: "kartu-nama",
    peran: ["admin", "pengurus"],
    items: ["Tombol cetak menempel di bawah saat daftar digulir."],
  },
  {
    id: "2026-11-16-presensi-kartu",
    date: "2026-11-16",
    jenis: "fitur",
    tujuan: "/area/admin/scan-presensi",
    title: "Presensi dengan kartu",
    keterangan: "Peserta cukup menunjukkan kartu ke kamera di kegiatan yang berlangsung. Kamera dibuat lebih besar dan hasilnya tampil jelas.",
    tujuan: "kegiatan",
    peran: ["admin", "pengurus"],
    items: ["Peserta cukup menunjukkan kartu ke kamera di kegiatan yang berlangsung."],
  },
  {
    id: "2026-11-16-rekap-bulanan",
    date: "2026-11-16",
    jenis: "fitur",
    tujuan: "/area/admin/rekap-bulanan",
    title: "Rekap bulanan baru",
    keterangan: "Hanya kegiatan yang sudah berlangsung yang dihitung.",
    tujuan: "rekap-bulanan",
    peran: ["admin", "pengurus"],
    items: ["Hanya kegiatan yang sudah berlangsung yang dihitung."],
  },
  {
    id: "2026-11-16-laporan-masuk",
    date: "2026-11-16",
    jenis: "fitur",
    tujuan: "/area/admin/pengaduan",
    title: "Laporan masuk",
    keterangan: "Ada status dan catatan pengurus.",
    tujuan: "pengaduan",
    peran: ["admin", "pengurus"],
    items: ["Ada status dan catatan pengurus."],
  },
  {
    id: "2026-11-16-peserta",
    date: "2026-11-16",
    jenis: "fitur",
    tujuan: "/area/admin/peserta",
    title: "Jenjang dan nomor WA wali",
    keterangan: "Ada di data peserta.",
    tujuan: "peserta",
    peran: ["admin", "pengurus"],
    items: ["Ada di data peserta."],
  },
  {
    id: "2026-11-16-menu-hp",
    date: "2026-11-16",
    title: "Menu bawah di HP",
    keterangan: "Beranda, Peserta, Kegiatan, Rekap, Lainnya.",
    peran: ["admin", "pengurus"],
    items: ["Beranda, Peserta, Kegiatan, Rekap, Lainnya."],
  },
  {
    id: "2026-11-16-laporan-peserta",
    date: "2026-11-16",
    title: "Laporan per peserta",
    keterangan: "Hitungan hanya kegiatan yang sudah berlangsung, dan ada mode pilih untuk membagikan banyak tautan sekaligus.",
    tujuan: "laporan-peserta",
    peran: ["admin", "pengurus"],
    items: ["Hitungan hanya kegiatan yang sudah berlangsung."],
  },
  {
    id: "2026-11-16-kalender",
    date: "2026-11-16",
    title: "Kalender kegiatan lebih lega",
    keterangan: "Sel hari lebih besar dan tulisan kegiatan mudah dibaca.",
    tujuan: "kalender",
    peran: ["admin", "pengurus"],
    items: ["Sel hari lebih besar dan tulisan kegiatan mudah dibaca."],
  },
  {
    id: "2026-11-16-tambah-kegiatan",
    date: "2026-11-16",
    title: "Tambah kegiatan jadi halaman",
    keterangan: "Empat cara memulai: absen cepat, absen sebelumnya, kegiatan terjadwal, dan kegiatan multi-sesi.",
    tujuan: "kegiatan",
    peran: ["admin", "pengurus"],
    items: ["Empat cara memulai kegiatan dalam satu halaman."],
  },
  {
    id: "2026-11-16-ruang-teduh",
    date: "2026-11-16",
    title: "Ruang Teduh baru",
    keterangan: "Tampilan lebih sederhana, dan cerita bisa dikirim tanpa nama.",
    peran: ["peserta"],
    items: ["Tampilan lebih sederhana, dan cerita bisa dikirim tanpa nama."],
  },
  {
    id: "2026-11-16-anak-saya",
    date: "2026-11-16",
    title: "Anak saya",
    keterangan: "Orang tua bisa melihat kehadiran dan tugas anaknya di Beranda.",
    peran: ["peserta"],
    items: ["Orang tua bisa melihat kehadiran dan tugas anaknya."],
  },
  {
    id: "2026-11-11-logo",
    date: "2026-11-11",
    title: "Logo Baru K1",
    items: [
      "Seluruh logo lama diganti logo K1 (SVG) dengan wordmark E-Kertalangu dan tagline Absensi Digitalisasi Pengajian.",
      "Logo tampil di login, sidebar admin, menu geser HP, dan header laporan peserta (versi latar gelap).",
      "Favicon, ikon PWA 192/512, dan maskable diperbarui; splash screen dan prompt pemasangan PWA memakai logo K1.",
    ],
  },
  {
    id: "2026-11-09-tema",
    date: "2026-11-09",
    title: "Standar Warna Baru & Halaman Maintenance",
    items: [
      "Seluruh aplikasi memakai satu palet warna: biru (utama), hijau (hadir/aktif), cyan (info), amber (izin), merah (alpha/hapus), abu-abu (netral).",
      "Design token terpusat di src/lib/theme.js dan CSS variable, mudah diubah di masa depan.",
      "QR Code & Barcode tetap hitam di atas putih agar pemindaian tetap cepat.",
      "Halaman Maintenance baru dengan pesan ramah dan tombol Coba Lagi.",
    ],
  },
  {
    id: "2026-11-09-profil",
    date: "2026-11-09",
    title: "Profil & Pesan WhatsApp Lebih Ringkas",
    items: [
      "Pembaruan Terbaru tampil sebagai kartu dengan tombol Coba Sekarang yang langsung membuka fiturnya.",
      "Tombol Ganti Peran dipindah ke luar, di samping profil, dengan ukuran lebih kecil.",
      "Tentang Aplikasi kini fokus pada identitas aplikasi dan Tour Panduan saja.",
      "Teks pesan WhatsApp (laporan, rekap, undangan) dibuat singkat tanpa salam pembuka dan penutup.",
    ],
  },
  {
    id: "2026-11-09-filter-fab",
    date: "2026-11-09",
    title: "Filter Status Pindah ke FAB",
    items: [
      "Baris filter status di atas daftar User dihapus — cukup lewat tombol Filter di bottom bar.",
      "Tab status kegiatan (Semua/Hari ini/Akan datang/Selesai) dihapus dari atas — ada di bottom bar.",
      "Halaman jadi lebih ringkas: judul, pencarian, lalu langsung daftar data.",
    ],
  },
  {
    id: "2026-11-09-rapi",
    date: "2026-11-09",
    title: "Header Rapi, Aksi Pindah ke Bottom Bar",
    items: [
      "Tombol Tambah Peserta dihapus dari header — cukup lewat FAB \"+\" di bottom bar.",
      "Tombol Tambah Kegiatan dihapus dari header — cukup lewat FAB \"+\" di bottom bar.",
      "Animasi Panduan, Daftar, dan Kalender dipindah ke bottom bar pada tampilan mobile.",
      "Semua tombol bottom bar disejajarkan rata dalam satu baris.",
    ],
  },
  {
    id: "2026-11-09-bottom-bar",
    date: "2026-11-09",
    title: "Bottom Action Bar di Ponsel",
    items: [
      "Bar aksi menempel di bawah layar pada tampilan mobile: Cari, Filter, Previous/Next, dan indikator halaman.",
      "FAB hijau \"+\" menonjol di tengah bar untuk menambah data.",
      "Aman dari gesture navigation Android/iPhone (safe area) dan tidak menutupi menu bawah.",
      "Tombol Previous/Next otomatis nonaktif di halaman pertama atau terakhir.",
      "Panel notifikasi dibuat lebih sederhana: satu baris judul + keterangan singkat.",
      "Tour panduan hanya muncul sekali; update berikutnya cukup menampilkan Update Terbaru.",
    ],
  },
  {
    id: "2026-11-09-fab",
    date: "2026-11-09",
    title: "Tombol Melayang di User & Kegiatan",
    items: [
      "Floating Action Button (FAB) melayang di tengah bawah pada daftar User dan Kegiatan.",
      "Satu tombol membuka pencarian, filter status, dan tombol tambah data.",
      "Navigasi halaman sebelumnya/berikutnya langsung dari FAB, lengkap dengan jumlah data.",
      "Daftar User dan Kegiatan kini dibagi per halaman agar lebih ringan di ponsel.",
      "Tombol Salin Tautan pada QR Aktivasi dihapus karena QR sudah memuat tautannya.",
    ],
  },
  {
    id: "2026-11-09-aktivasi",
    date: "2026-11-09",
    title: "QR Aktivasi Akun di Dashboard",
    items: [
      "Kartu QR Aktivasi Akun di Dashboard: jamaah memindai lalu mengaktifkan akunnya sendiri.",
      "Pembesar QR sekali ketuk, plus tombol Salin Tautan dan Cetak QR.",
      "Aktivasi manual: cari nama peserta yang belum aktivasi lalu tekan Aktifkan.",
      "Buat & aktifkan akun baru langsung dari Dashboard dengan mengetik nama dan tanggal lahir.",
      "Tombol Coba Sekarang pada Update Terbaru kini langsung membuka fitur yang dimaksud.",
    ],
  },
  {
    id: "2026-11-09-tentang",
    date: "2026-11-09",
    title: "Tentang Aplikasi & Tour Panduan",
    items: [
      "Menu Tentang Aplikasi: logo, versi, pengembang, tahun rilis, dan hak cipta.",
      "Update Terbaru dengan tombol Lihat Perubahan berisi daftar changelog.",
      "Tour Panduan terpisah: Dashboard → User → Daftar Kegiatan → Rekap & Laporan → Profil.",
    ],
  },
  {
    id: "2026-11-08-user",
    date: "2026-11-08",
    title: "Halaman User lebih rapi",
    items: [
      "Daftar user berupa kartu ringkas: nama, kontak, peran, dan status.",
      "Seluruh baris bisa diketuk untuk membuka detail bertab.",
      "Detail user dibagi menjadi tab Profil, Kehadiran, QR, dan Riwayat.",
      "Semua aksi (ubah data, pindah sambung, reset sandi, nonaktifkan) ada di tombol ⋯.",
    ],
  },
  {
    id: "2026-11-07-absensi",
    date: "2026-11-07",
    title: "Absensi lebih cepat & lengkap",
    items: [
      "Tombol Hadirkan Semua Peserta untuk menandai seluruh peserta wajib sekaligus.",
      "Tutup Absen di Kode Akses — peserta yang belum diabsen otomatis Alpha.",
      "Izin/Sakit meminta alasan dan keterangan opsional.",
      "Posisi tombol Hadir/Izin/Sakit/Alpha dirapikan rata kanan agar mudah dibaca.",
    ],
  },
  {
    id: "2026-11-06-rekap",
    date: "2026-11-06",
    title: "Rekap & laporan",
    items: [
      "Rekap Bulanan bisa menyembunyikan peserta selama tiga bulan di perangkat.",
      "Laporan Tidak Bisa Hadir dengan alasan wajib dan keterangan opsional.",
      "Jenis kegiatan dipilih mendatar, menyesuaikan lebar layar.",
      "Laporan per peserta bisa dibagikan lewat tautan publik.",
    ],
  },
];

const CHANGELOG_SUMMARY = {
  "2026-12-23-scan-kegiatan-lebih-cepat": ["Scan kegiatan lebih cepat", "Tombol \"Scan kegiatan\" langsung membuka kamera dan QR kegiatan berdampingan."],
  "2026-12-23-pilih-kegiatan-kotak-centang": ["Pilih kegiatan dengan kotak centang", "Tekan \"Pilih\" di Daftar Kegiatan untuk Umumkan, Ubah, atau Hapus beberapa kegiatan sekaligus."],
  "2026-12-23-absen-mandiri-langsung-beranda": ["Absen mandiri langsung ke Beranda", "Setelah absen berhasil, layar menutup sendiri atau cukup ketuk di mana saja."],
  "2026-12-23-absen-qr-tanpa-login": ["Absen lewat QR tanpa login", "Di kegiatan bertipe Terbuka, peserta cukup scan QR, pilih tanggal lahir, lalu tekan namanya. Nama yang belum ketemu masuk ke \"Menunggu dicek\" di tab Tamu."],
  "2026-12-12-pop-up-pengumuman": ["Pop-up pengumuman dan navigasi", "Pop-up pengumuman, pembaruan ringkas, scroll sidebar, dan label tutorial kini lebih baik."],
  "2026-12-11-bulk-data-peserta": ["Bulk data peserta lebih ringkas", "Tambah banyak peserta lewat tabel sederhana. Bisa tempel data dari Excel."],
  "2026-12-11-simpan-manual-musyawarah": ["Musyawarah: simpan lewat tombol", "Catatan kini disimpan lewat tombol Simpan, bukan otomatis saat mengetik."],
  "2026-12-11-tutorial-video-peserta": ["Tutorial video untuk peserta", "Peserta dapat membuka video panduan yang memang ditujukan untuk mereka."],
  "2026-12-11-modal-pindah-peran": ["Pindah peran lebih mudah dipilih", "Pilihan peran tampil di jendela, lengkap dengan tanda peran yang aktif."],
  "2026-12-04-saran-nama-tidak-error": ["Saran nama kegiatan tampil normal", "Daftar saran nama kini tampil tanpa error saat langkah Dasar."],
  "2026-12-03-hapus-kegiatan-dialog": ["Hapus kegiatan lebih aman", "Hapus kegiatan memakai dialog konfirmasi, bukan kotak bawaan browser."],
  "2026-12-03-kalender-terpadu": ["Kalender kegiatan lebih ringkas", "Kalender bulanan kini tampil tanpa daftar kegiatan di bawahnya."],
  "2026-12-03-pilihan-dan-absen-cepat": ["Tambah kegiatan lebih sederhana", "Tambah kegiatan dan Absen cepat kini memakai pilihan yang lebih ringkas."],
  "2026-12-03-wizard-rapi-saran-nama": ["Wizard kegiatan lebih rapi", "Form wizard lebih ringkas, dengan saran nama, jadwal sesi, dan pengaturan lanjutan."],
  "2026-12-03-tinjau-tidak-menyimpan-otomatis": ["Simpan kegiatan lewat tombol", "Kegiatan hanya tersimpan setelah tombol Simpan ditekan."],
  "2026-12-02-absen-satu-kali-sesi": ["Absen satu kali per kegiatan", "Peserta tercatat di satu sesi; Alpha diberikan setelah sesi terakhir."],
  "2026-12-02-kalender-terpadu": ["Kalender di Daftar Kegiatan", "Pilih tanggal di kalender untuk melihat kegiatan hari itu."],
  "2026-12-02-regu-undian-tab-pesan-anonim": ["Regu, undian, dan pesan anonim", "Atur regu dan nomor undian; nama pengirim kesan dapat disembunyikan."],
  "2026-12-02-wizard-kegiatan": ["Wizard kegiatan dan fitur tambahan", "Form kegiatan punya empat langkah dan pilihan regu, undian, serta kesan."],
  "2026-12-02-pendaftaran-jenis-kelamin-grup": ["Pendaftaran: gender dan grup", "Form meminta jenis kelamin; grup putra dan putri diacak terpisah."],
  "2026-12-02-rapi-hp": ["Aksi kegiatan lebih rapi di HP", "Aksi kegiatan, modal, dan Absen Manual kini lebih ringkas di HP."],
  "2026-12-02-bar-aksi-melayang": ["Bar aksi di HP", "Bar aksi HP menyediakan cari, filter, tambah, halaman, bagikan, dan aksi."],
  "2026-12-02-petugas-presensi": ["Atur petugas presensi lebih mudah", "Cari petugas, tugaskan dengan ketukan, dan cabut tugas dari menu kegiatan."],
  "2026-12-02-cadangan-pendaftaran": ["Unduh cadangan pendaftaran pulih", "Unduhan cadangan data pendaftaran kembali berfungsi."],
  "2026-11-29-tips-dan-sidebar-peserta": ["Tips dan sidebar peserta lebih rapi", "Tips menu lebih mudah dibaca; sidebar peserta dikelompokkan."],
  "2026-11-29-kegiatan-dari-pendaftaran": ["Kegiatan hanya berisi yang ikut", "Kegiatan dari pendaftaran hanya memuat orang yang memilih ikut."],
  "2026-11-29-tips-pasang-aplikasi": ["Tips dan pasang aplikasi", "Tips berganti sesuai peran; aplikasi bisa dipasang dari HP."],
  "2026-11-29-tampilan-peserta-laptop": ["Tampilan peserta di laptop", "Area peserta memakai sidebar di laptop; tampilan HP tetap."],
  "2026-11-26-rekap-pendaftaran-lengkap": ["Rekap pendaftaran lebih lengkap", "Rekap mencakup yang tidak ikut; alasan bisa dibuka lewat tautan."],
  "2026-11-26-penjaga-rapi": ["Penjaga absen lebih rapi", "Absensi dan scan QR dibuka dari kartu kegiatan; kode akses dihapus."],
  "2026-11-26-penjaga-absen": ["Penjaga absen", "Pengurus menunjuk petugas yang mencatat kehadiran dan izin."],
  "2026-11-26-pendaftaran-izin": ["Pendaftaran dan izin lebih mudah", "Peserta mendaftar atau mengajukan izin dengan mencari nama."],
  "2026-11-25-pendaftaran-sederhana": ["Pendaftaran lebih fleksibel", "Satu daftar, rekap WhatsApp, nomor HP opsional, dan formulir tanpa logo."],
  "2026-11-25-login": ["Login lebih lancar", "Format sandi awal mendukung DDMMYY atau DDMMYYYY; pesan gagal lebih jelas."],
  "2026-11-23-pendataan-massal": ["Setujui pendataan sekaligus", "Beberapa pengajuan bisa disetujui atau ditolak sekaligus."],
  "2026-11-23-pendaftaran-kegiatan": ["Pendaftaran jadi kegiatan berabsen", "Pendaftar yang ikut otomatis masuk ke kegiatan berabsen."],
  "2026-11-23-acak-regu-fix": ["Acak regu tidak error lagi", "Pesan jelas muncul jika peserta kosong atau regu terlalu banyak."],
  "2026-11-23-acak-regu": ["Acak regu dan nomor undian", "Bagi peserta secara acak ke regu dan beri nomor undian."],
  "2026-11-23-ganti-password": ["Ganti password saat login pertama", "Password awal wajib diganti agar akun lebih aman."],
  "2026-11-23-cadangan-data": ["Cadangan data", "Unduh salinan data peserta, kegiatan, absensi, dan pendaftaran."],
  "2026-11-23-rekap-bulanan-info": ["Rekap bulanan lebih informatif", "Lihat rincian kehadiran, riwayat peserta, dan sembunyikan nama."],
  "2026-11-23-modal-daftar": ["Pembaruan berbentuk daftar", "Kartu pembaruan menampilkan label, tanggal, dan tombol Coba sekarang."],
  "2026-11-23-scan-pesan": ["Pesan Scan Presensi lebih jelas", "Alasan penolakan scan, seperti di luar jam kegiatan, kini lebih jelas."],
  "2026-11-23-kategori-generus": ["Kategori ikut status pernikahan", "Tab Generus/Dewasa mengikuti status pernikahan; jenjang untuk Generus."],
  "2026-11-23-modal-pembaruan": ["Pembaruan terbaru lebih sederhana", "Modal pembaruan kini lebih sederhana dan punya tombol WhatsApp admin."],
  "2026-11-23-kalender-lebar": ["Kalender kegiatan lebih lebar", "Pilih tanggal untuk membuka Absensi atau detail sesi kegiatan."],
  "2026-11-23-dashboard-ringkas": ["Dashboard lebih sederhana", "Dashboard dibuat lebih sederhana dan ringkas."],
  "2026-11-23-halaman-user": ["Halaman User lebih sederhana", "Daftar nama, filter status, mode Pilih, dan kategori otomatis."],
  "2026-11-23-perbaikan-notifikasi": ["Notifikasi dan tanggal lahir pulih", "Notifikasi dan maintenance kembali normal; tanggal lahir bisa dipilih."],
  "2026-11-19-masuk-akun": ["Masuk akun lebih ringkas", "Masuk dengan nomor HP, email, username, atau nama."],
  "2026-11-18-rekap-rapi": ["Rekap lebih rapi, tautan lebih aman", "Setiap tautan rekap kini menampilkan satu kegiatan."],
  "2026-11-18-pendataan": ["Pendataan peserta", "Pengurus membuat tautan agar peserta melengkapi datanya sendiri."],
  "2026-11-18-kartu-kategori": ["Kartu Nama dengan kategori", "Kartu menampilkan kategori peserta dan QR tetap untuk presensi."],
  "2026-11-18-alamat-baru": ["Alamat baru aplikasi", "Alamat aplikasi kini ekertalangu.vercel.app."],
  "2026-11-16-kartu-nama": ["Kartu nama diperbarui", "Tombol cetak tetap terlihat saat daftar digulir."],
  "2026-11-16-presensi-kartu": ["Presensi dengan kartu", "Peserta absen dengan kartu; kamera lebih besar dan hasil lebih jelas."],
  "2026-11-16-rekap-bulanan": ["Rekap bulanan baru", "Hitungan hanya mencakup kegiatan yang sudah berlangsung."],
  "2026-11-16-laporan-masuk": ["Laporan masuk", "Laporan kini menampilkan status dan catatan pengurus."],
  "2026-11-16-peserta": ["Jenjang dan nomor WA wali", "Data peserta kini mencakup jenjang dan nomor WhatsApp wali."],
  "2026-11-16-menu-hp": ["Menu bawah di HP", "Navigasi HP berisi Beranda, Peserta, Kegiatan, Rekap, dan Lainnya."],
  "2026-11-16-laporan-peserta": ["Laporan per peserta", "Hitung kegiatan yang berlangsung dan bagikan beberapa tautan sekaligus."],
  "2026-11-16-kalender": ["Kalender kegiatan lebih lega", "Sel hari lebih besar dan judul kegiatan lebih mudah dibaca."],
  "2026-11-16-tambah-kegiatan": ["Tambah kegiatan jadi halaman", "Mulai lewat Absen cepat, salin kegiatan, jadwal, atau multi-sesi."],
  "2026-11-16-ruang-teduh": ["Ruang Teduh baru", "Tampilan lebih sederhana; cerita dapat dikirim tanpa nama."],
  "2026-11-16-anak-saya": ["Anak saya", "Orang tua melihat kehadiran dan tugas anak dari Beranda."],
  "2026-11-11-logo": ["Logo baru K1", "Logo K1 tampil di aplikasi, laporan, ikon, dan layar pemasangan."],
  "2026-11-09-tema": ["Warna dan maintenance baru", "Aplikasi memakai palet warna seragam dan halaman maintenance baru."],
  "2026-11-09-profil": ["Profil dan WhatsApp lebih ringkas", "Pembaruan punya tombol coba; profil dan pesan WhatsApp diringkas."],
  "2026-11-09-filter-fab": ["Filter status pindah ke FAB", "Filter status ada di tombol melayang; daftar lebih ringkas."],
  "2026-11-09-rapi": ["Aksi berpindah ke bottom bar", "Tombol tambah dan navigasi kini tersedia di bar bawah."],
  "2026-11-09-bottom-bar": ["Bottom action bar di ponsel", "Bar aksi ponsel memuat cari, filter, navigasi, dan tambah data."],
  "2026-11-09-fab": ["Tombol melayang di User & Kegiatan", "Tombol melayang memuat cari, filter, tambah, dan navigasi halaman."],
  "2026-11-09-aktivasi": ["QR aktivasi akun di Dashboard", "Peserta mengaktifkan akun dengan QR atau bantuan admin."],
  "2026-11-09-tentang": ["Tentang aplikasi dan tour", "Tentang Aplikasi memuat identitas; tour panduan tersedia terpisah."],
  "2026-11-08-user": ["Halaman User lebih rapi", "Daftar user berupa kartu; ketuk nama untuk melihat detail dan aksi."],
  "2026-11-07-absensi": ["Absensi lebih cepat dan lengkap", "Hadirkan semua peserta sekaligus; izin dan sakit memuat alasan."],
  "2026-11-06-rekap": ["Rekap dan laporan", "Rekap bisa menyembunyikan peserta; laporan juga dapat dibagikan."],
};

export const CHANGELOG = CHANGELOG_SOURCE.map((entry) => {
  const [title, keterangan] = CHANGELOG_SUMMARY[entry.id] || [entry.title, entry.keterangan || entry.items?.[0] || ""];
  return { ...entry, title, keterangan };
});

export const LATEST_CHANGELOG = CHANGELOG[0];

export function formatChangelogDate(iso) {
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
      day: "numeric", month: "long", year: "numeric",
    });
  } catch {
    return iso;
  }
}

/** Tanggal ringkas "23 Nov 2026" (WITA). */
export function formatChangelogDateShort(iso) {
  try {
    return new Date(`${iso}T00:00:00+08:00`).toLocaleDateString("id-ID", {
      timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric",
    });
  } catch {
    return iso;
  }
}

/** Jenis entri: "fitur", "perubahan", atau "perbaikan" (entri lama ditebak dari judul). */
export function jenisEntri(u) {
  if (u?.jenis === "fitur" || u?.jenis === "perubahan" || u?.jenis === "perbaikan") return u.jenis;
  return /^perbaikan\b/i.test(String(u?.title || "")) ? "perbaikan" : "fitur";
}
