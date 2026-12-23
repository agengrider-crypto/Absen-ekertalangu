import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, ShieldAlert, UserCheck } from "lucide-react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { tanggalPanjang, hhmm } from "./admin/kegiatanUtils";

const DEVICE_KEY = "ekertalangu.deviceId";
const SUKSES_MS = 5000;
const RING_R = 24;
const RING_C = 2 * Math.PI * RING_R;

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

function jamTitik(hhmmText) {
  return String(hhmmText || "-").replace(":", ".");
}

function rentangJam(k) {
  if (!k) return "-";
  return `${jamTitik(k.start_time)}–${jamTitik(k.end_time)} WITA`;
}

function jamTercatat(iso) {
  return `${jamTitik(hhmm(iso))} WITA`;
}

function pakaiGerakDikurangi() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function errorInfo(e) {
  const detail = e?.response?.data?.detail;
  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    return {
      code: detail.code || "",
      message: detail.message || formatApiErrorDetail(detail),
      kegiatan: detail.kegiatan || null,
    };
  }
  return { code: "", message: formatApiErrorDetail(detail), kegiatan: null };
}

/**
 * Alur publik absen QR kegiatan Terbuka (tanpa login):
 * pilih tanggal lahir → tekan nama (disamarkan) → Hadir.
 */
export default function PublicQrAbsen({ token, info }) {
  const [kegiatan, setKegiatan] = useState(info?.kegiatan || null);
  const [layar, setLayar] = useState("tanggal"); // tanggal | nama | tidakada | sukses | selesai
  const [tgl, setTgl] = useState("");
  const [bln, setBln] = useState("");
  const [thn, setThn] = useState("");
  const [errTgl, setErrTgl] = useState("");
  const [cariBusy, setCariBusy] = useState(false);
  const [hasil, setHasil] = useState([]);
  const [pilihBusy, setPilihBusy] = useState(false);
  const [namaInput, setNamaInput] = useState("");
  const [tidakBusy, setTidakBusy] = useState(false);
  const [sukses, setSukses] = useState(null);
  const [galat, setGalat] = useState(null);
  const [sisaMs, setSisaMs] = useState(SUKSES_MS);
  const gerakDikurangi = useRef(pakaiGerakDikurangi());

  const tahunSekarang = new Date().getFullYear();
  const daftarTahun = [];
  for (let y = tahunSekarang; y >= 1940; y -= 1) daftarTahun.push(y);

  // Hitung mundur 5 detik pada layar "Absen tercatat" (pola QrSaya).
  useEffect(() => {
    if (layar !== "sukses" || sukses?.jenis !== "hadir") return undefined;
    setSisaMs(SUKSES_MS);
    const mulai = Date.now();
    const tick = setInterval(() => {
      const lewat = Date.now() - mulai;
      if (lewat >= SUKSES_MS) {
        clearInterval(tick);
        setSisaMs(0);
        setLayar("selesai");
        return;
      }
      setSisaMs(SUKSES_MS - lewat);
    }, 100);
    return () => clearInterval(tick);
  }, [layar, sukses]);

  const cari = async (e) => {
    e.preventDefault();
    if (!tgl || !bln || !thn) {
      setErrTgl("Pilih tanggal, bulan, dan tahun.");
      return;
    }
    setErrTgl("");
    setCariBusy(true);
    try {
      const tanggal_lahir = `${thn}-${String(bln).padStart(2, "0")}-${String(tgl).padStart(2, "0")}`;
      const { data } = await api.post(`/absen/${token}/publik/cari`, {
        tanggal_lahir, device_id: deviceId(),
      });
      setKegiatan(data.kegiatan || kegiatan);
      setHasil(data.hasil || []);
      setLayar("nama");
    } catch (ex) {
      const infoErr = errorInfo(ex);
      if (infoErr.kegiatan) setKegiatan(infoErr.kegiatan);
      if (infoErr.code === "KEDALUWARSA" || infoErr.code === "TIDAK_DIKENAL"
          || infoErr.code === "BELUM_DIBUKA" || infoErr.code === "SUDAH_DITUTUP"
          || infoErr.code === "TERBATAS") {
        setGalat(infoErr);
      } else {
        setErrTgl(infoErr.message || "Terjadi kesalahan. Silakan coba lagi.");
      }
    } finally {
      setCariBusy(false);
    }
  };

  const pilih = async (item) => {
    if (pilihBusy) return;
    setPilihBusy(true);
    try {
      const { data } = await api.post(`/absen/${token}/publik/pilih`, {
        token: item.token, device_id: deviceId(),
      });
      setSukses({ jenis: "hadir", nama: data.nama, arrival_time: data.arrival_time });
      setLayar("sukses");
    } catch (ex) {
      const infoErr = errorInfo(ex);
      if (infoErr.kegiatan) setKegiatan(infoErr.kegiatan);
      if (infoErr.code === "PENANDA_TIDAK_VALID") {
        setLayar("tanggal");
        setErrTgl(infoErr.message || "Pilihan sudah tidak berlaku. Cari ulang nama Anda.");
      } else if (infoErr.code === "KEDALUWARSA" || infoErr.code === "TIDAK_DIKENAL"
          || infoErr.code === "BELUM_DIBUKA" || infoErr.code === "SUDAH_DITUTUP"
          || infoErr.code === "TERBATAS") {
        setGalat(infoErr);
      } else {
        setErrTgl(infoErr.message || "Terjadi kesalahan. Silakan coba lagi.");
        setLayar("tanggal");
      }
    } finally {
      setPilihBusy(false);
    }
  };

  const kirimTidakAda = async (e) => {
    e.preventDefault();
    const nama = namaInput.trim();
    if (nama.length < 2) {
      setErrTgl("Nama minimal 2 huruf.");
      return;
    }
    setErrTgl("");
    setTidakBusy(true);
    try {
      await api.post(`/absen/${token}/publik/tidak-ada`, {
        nama, device_id: deviceId(),
      });
      setSukses({ jenis: "menunggu" });
      setLayar("sukses");
    } catch (ex) {
      const infoErr = errorInfo(ex);
      if (infoErr.kegiatan) setKegiatan(infoErr.kegiatan);
      if (infoErr.code === "KEDALUWARSA" || infoErr.code === "TIDAK_DIKENAL"
          || infoErr.code === "BELUM_DIBUKA" || infoErr.code === "SUDAH_DITUTUP"
          || infoErr.code === "TERBATAS") {
        setGalat(infoErr);
      } else {
        setErrTgl(infoErr.message || "Terjadi kesalahan. Silakan coba lagi.");
      }
    } finally {
      setTidakBusy(false);
    }
  };

  const k = galat?.kegiatan || kegiatan || {};
  const masukLink = `/login?next=${encodeURIComponent(`/absen/${token}`)}`;

  if (galat) {
    const code = galat.code || "";
    const kedaluwarsa = code === "KEDALUWARSA" || code === "TIDAK_DIKENAL";
    const belumDibuka = code === "BELUM_DIBUKA";
    const sudahDitutup = code === "SUDAH_DITUTUP";
    let judul = "Absen tidak dapat diproses";
    let pesan = galat.message || "Terjadi kesalahan. Silakan coba lagi.";
    if (kedaluwarsa) {
      judul = "Kode sudah kedaluwarsa";
      pesan = "Kode sudah kedaluwarsa. Scan ulang QR di layar.";
    } else if (belumDibuka) {
      judul = "Absen belum dibuka";
      pesan = `Absen dibuka pukul ${rentangJam(k)}.`;
    } else if (sudahDitutup) {
      judul = "Absen sudah ditutup";
      pesan = `Jam kegiatan ${rentangJam(k)}.`;
    }
    return (
      <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" data-testid="qr-publik-error">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FBE5E3] text-[#A32A2A]">
          <ShieldAlert size={30} />
        </div>
        <div className="mt-4 font-heading text-lg font-bold text-[#14201A]">{judul}</div>
        <p className="mt-2 text-sm leading-relaxed text-[#5F6B63]">{pesan}</p>
        {k.name && (
          <p className="mt-2 text-xs text-[#5F6B63]">
            {k.name} · {tanggalPanjang(k.date)} · {rentangJam(k)}
          </p>
        )}
        <Link to={masukLink} className="mt-5 inline-flex text-sm font-semibold text-[#0E4E31] underline">
          Sudah punya akun? Masuk
        </Link>
      </div>
    );
  }

  if (layar === "sukses" && sukses) {
    if (sukses.jenis === "hadir") {
      const persen = Math.max(0, Math.min(1, sisaMs / SUKSES_MS));
      const angka = Math.max(1, Math.ceil(sisaMs / 1000));
      return (
        <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" data-testid="qr-publik-sukses">
          <div className="absen-check mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#E3F3EA] text-[#14633F]">
            <CheckCircle2 size={48} strokeWidth={2.5} />
          </div>
          <div className="mt-4 font-heading text-2xl font-bold text-[#14201A]">Absen tercatat</div>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#E3F3EA] px-3 py-1 text-sm font-semibold text-[#0E4E31]">
            <Clock size={15} /> {jamTercatat(sukses.arrival_time)}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#E3F3EA] px-3 py-1 text-sm font-bold text-[#0E4E31]">Hadir</span>
            <span className="text-sm font-semibold text-[#14201A]">Halo, {sukses.nama}</span>
          </div>
          <div className="relative mx-auto mt-5 h-16 w-16">
            <svg viewBox="0 0 56 56" className="h-16 w-16 -rotate-90">
              <circle cx="28" cy="28" r={RING_R} fill="none" stroke="#E3F3EA" strokeWidth="4" />
              <circle
                cx="28" cy="28" r={RING_R} fill="none" stroke="#14633F" strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C * (1 - persen)}
                style={{ transition: gerakDikurangi.current ? "none" : "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-[#0E4E31]">
              {angka}
            </span>
          </div>
        </div>
      );
    }
    return (
      <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" data-testid="qr-publik-sukses">
        <div className="absen-check mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#FBF1D6] text-[#6B4500]">
          <UserCheck size={44} strokeWidth={2.5} />
        </div>
        <div className="mt-4 font-heading text-2xl font-bold text-[#14201A]">Absen tercatat</div>
        <div className="mt-3 inline-flex items-center rounded-full bg-[#FBF1D6] px-3 py-1 text-sm font-bold text-[#6B4500]">
          Menunggu dicek petugas
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5F6B63]">
          Petugas akan memastikan kehadiranmu.
        </p>
        <Link to={masukLink} className="mt-5 inline-flex text-xs font-semibold text-[#0E4E31] underline">
          Masuk ke akun
        </Link>
      </div>
    );
  }

  if (layar === "selesai") {
    return (
      <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" data-testid="qr-publik-selesai">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E3F3EA] text-[#14633F]">
          <CheckCircle2 size={34} strokeWidth={2.5} />
        </div>
        <p className="mt-4 text-base font-semibold text-[#14201A]">
          Selesai. Kamu boleh menutup halaman ini.
        </p>
        <Link to={masukLink} className="mt-4 inline-flex text-xs font-semibold text-[#0E4E31] underline">
          Masuk ke akun
        </Link>
      </div>
    );
  }

  const infoKegiatan = (
    <div className="rounded-2xl border border-[#E7E3D8] bg-white p-4" data-testid="qr-publik-kegiatan">
      <div className="font-heading text-lg font-bold text-[#14201A]">{k.name || "-"}</div>
      <div className="mt-1 text-sm text-[#5F6B63]">
        {tanggalPanjang(k.date)} · {rentangJam(k)}
      </div>
    </div>
  );

  if (layar === "tidakada") {
    return (
      <div className="mt-4 space-y-4">
        {infoKegiatan}
        <form onSubmit={kirimTidakAda} className="absen-fade-up rounded-2xl border border-[#E7E3D8] bg-white p-5" data-testid="qr-publik-tidakada">
          <div className="font-heading text-lg font-bold text-[#14201A]">Namaku tidak ada</div>
          <p className="mt-1 text-sm text-[#5F6B63]">
            Tulis nama lengkapmu. Petugas akan memastikan kehadiranmu.
          </p>
          <label className="mt-4 block text-sm font-semibold text-[#14201A]" htmlFor="qr-publik-nama">Nama lengkap</label>
          <input
            id="qr-publik-nama"
            data-testid="qr-publik-nama-input"
            value={namaInput}
            onChange={(e) => setNamaInput(e.target.value)}
            placeholder="Nama lengkap"
            className="mt-1.5 h-12 w-full rounded-xl border border-[#8A948D] bg-white px-3.5 text-base outline-none focus:border-[#14633F]"
          />
          {errTgl && <p className="mt-2 text-sm font-medium text-[#A32A2A]" data-testid="qr-publik-err">{errTgl}</p>}
          <button
            type="submit"
            data-testid="qr-publik-tidakada-submit"
            disabled={tidakBusy}
            className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#14633F] text-base font-bold text-white hover:bg-[#0E4E31] disabled:opacity-60"
          >
            {tidakBusy ? <span className="absen-ring !h-5 !w-5 !border-2" aria-hidden="true" /> : <UserCheck size={18} />} Absen
          </button>
          <button
            type="button"
            onClick={() => { setErrTgl(""); setLayar("nama"); }}
            className="mt-2 inline-flex h-11 w-full items-center justify-center text-sm font-semibold text-[#0E4E31] underline"
          >
            Kembali
          </button>
        </form>
      </div>
    );
  }

  if (layar === "nama") {
    return (
      <div className="mt-4 space-y-4">
        {infoKegiatan}
        <div className="absen-fade-up rounded-2xl border border-[#E7E3D8] bg-white p-5" data-testid="qr-publik-nama">
          <div className="font-heading text-lg font-bold text-[#14201A]">Tekan namamu</div>
          {hasil.length === 0 ? (
            <p className="mt-3 text-sm text-[#5F6B63]" data-testid="qr-publik-kosong">
              Tidak ada nama dengan tanggal lahir ini.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {hasil.map((item, idx) => (
                <button
                  key={`${item.nama}-${idx}`}
                  type="button"
                  data-testid={`qr-publik-nama-${idx}`}
                  disabled={pilihBusy}
                  onClick={() => pilih(item)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] px-4 py-2.5 text-left hover:border-[#14633F] hover:bg-[#E3F3EA] disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold text-[#14201A]">{item.nama}</span>
                    {item.kelompok && (
                      <span className="block truncate text-xs text-[#5F6B63]">{item.kelompok}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[#0E4E31]">Pilih</span>
                </button>
              ))}
            </div>
          )}
          {errTgl && <p className="mt-2 text-sm font-medium text-[#A32A2A]" data-testid="qr-publik-err">{errTgl}</p>}
          <button
            type="button"
            data-testid="qr-publik-tidakada-btn"
            onClick={() => { setErrTgl(""); setNamaInput(""); setLayar("tidakada"); }}
            className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl border-2 border-[#14633F] text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]"
          >
            Namaku tidak ada
          </button>
          <button
            type="button"
            data-testid="qr-publik-ganti-tanggal"
            onClick={() => { setErrTgl(""); setLayar("tanggal"); }}
            className="mt-2 inline-flex h-11 w-full items-center justify-center text-sm font-semibold text-[#0E4E31] underline"
          >
            Ganti tanggal lahir
          </button>
        </div>
        <p className="text-center">
          <Link to={masukLink} className="text-xs font-semibold text-[#0E4E31] underline">
            Sudah punya akun? Masuk
          </Link>
        </p>
      </div>
    );
  }

  // Layar 1: pilih tanggal lahir.
  return (
    <div className="mt-4 space-y-4">
      {infoKegiatan}
      <form onSubmit={cari} className="absen-fade-up rounded-2xl border border-[#E7E3D8] bg-white p-5" data-testid="qr-publik-tanggal">
        <div className="font-heading text-lg font-bold text-[#14201A]">Pilih tanggal lahirmu</div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <label className="block">
            <span className="text-xs font-semibold text-[#5F6B63]">Tgl</span>
            <select
              data-testid="qr-publik-tgl"
              value={tgl}
              onChange={(e) => setTgl(e.target.value)}
              className="mt-1 h-12 w-full rounded-xl border border-[#8A948D] bg-white px-2 text-base outline-none focus:border-[#14633F]"
            >
              <option value="">—</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#5F6B63]">Bulan</span>
            <select
              data-testid="qr-publik-bln"
              value={bln}
              onChange={(e) => setBln(e.target.value)}
              className="mt-1 h-12 w-full rounded-xl border border-[#8A948D] bg-white px-2 text-base outline-none focus:border-[#14633F]"
            >
              <option value="">—</option>
              {BULAN.map((nama, i) => (
                <option key={nama} value={i + 1}>{nama}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-[#5F6B63]">Tahun</span>
            <select
              data-testid="qr-publik-thn"
              value={thn}
              onChange={(e) => setThn(e.target.value)}
              className="mt-1 h-12 w-full rounded-xl border border-[#8A948D] bg-white px-2 text-base outline-none focus:border-[#14633F]"
            >
              <option value="">—</option>
              {daftarTahun.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
        {errTgl && <p className="mt-2 text-sm font-medium text-[#A32A2A]" data-testid="qr-publik-err">{errTgl}</p>}
        <button
          type="submit"
          data-testid="qr-publik-cari"
          disabled={cariBusy}
          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#14633F] text-base font-bold text-white hover:bg-[#0E4E31] disabled:opacity-60"
        >
          {cariBusy ? <span className="absen-ring !h-5 !w-5 !border-2" aria-hidden="true" /> : null} Cari nama
        </button>
      </form>
      <p className="text-center">
        <Link to={masukLink} className="text-xs font-semibold text-[#0E4E31] underline">
          Sudah punya akun? Masuk
        </Link>
      </p>
    </div>
  );
}
