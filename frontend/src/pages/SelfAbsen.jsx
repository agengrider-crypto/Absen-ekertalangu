import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Clock, LogIn, ShieldAlert } from "lucide-react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { tanggalPanjang, hhmm } from "./admin/kegiatanUtils";
import { K1Mark } from "@/components/Logo";
import PublicQrAbsen from "./PublicQrAbsen";

const DEVICE_KEY = "ekertalangu.deviceId";
const SUKSES_MS = 5000;
const RING_R = 24;
const RING_C = 2 * Math.PI * RING_R;

function pakaiGerakDikurangi() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Id acak perangkat (disimpan di penyimpanan lokal) untuk deteksi satu HP banyak akun. */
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

/** "17:04" → "17.04" (format jam WITA dengan titik). */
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
 * Absen Mandiri OTOMATIS.
 *
 * Peserta scan QR kegiatan → halaman ini → setelah login langsung mengirim
 * POST sekali untuk mencatat hadir (tanpa tombol). Izin tidak ada di sini;
 * izin tetap lewat tautan izin di Kegiatan.
 */
export default function SelfAbsen() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, verified } = useAuth();

  const [kegiatan, setKegiatan] = useState(null);
  const [fase, setFase] = useState("memuat"); // memuat | mencatat | berhasil | sudah | error
  const [hasil, setHasil] = useState(null);
  const [galat, setGalat] = useState(null);
  const [percobaan, setPercobaan] = useState(0);
  const [publikInfo, setPublikInfo] = useState(null);
  const [sisaMs, setSisaMs] = useState(SUKSES_MS);
  const sudahKirim = useRef(false);
  const gerakDikurangi = useRef(pakaiGerakDikurangi());
  const lanjutRef = useRef(false);

  const lanjutKeBeranda = useCallback(() => {
    if (lanjutRef.current) return;
    lanjutRef.current = true;
    const jam = jamTercatat(hasil?.arrival_time);
    navigate("/area/peserta", {
      replace: true,
      state: { absenTercatat: { jam, kegiatan: hasil?.kegiatan?.name || kegiatan?.name || "" } },
    });
  }, [navigate, hasil, kegiatan]);

  // Layar "Absen berhasil": hitung mundur 5 detik lalu otomatis ke Beranda.
  useEffect(() => {
    if (fase !== "berhasil") return undefined;
    setSisaMs(SUKSES_MS);
    const mulai = Date.now();
    const tick = setInterval(() => {
      const lewat = Date.now() - mulai;
      if (lewat >= SUKSES_MS) {
        clearInterval(tick);
        setSisaMs(0);
        lanjutKeBeranda();
        return;
      }
      setSisaMs(SUKSES_MS - lewat);
    }, 100);
    return () => clearInterval(tick);
  }, [fase, lanjutKeBeranda]);

  // Belum login: kegiatan Terbuka → alur publik tanpa login; Terbatas → arahkan ke login.
  useEffect(() => {
    if (user !== false) return undefined;
    let batal = false;
    (async () => {
      try {
        const { data } = await api.get(`/absen/${token}/publik/info`);
        if (batal) return;
        if (data?.publik) {
          setPublikInfo(data);
        } else {
          navigate(`/login?next=${encodeURIComponent(`/absen/${token}`)}`, { replace: true });
        }
      } catch (e) {
        if (batal) return;
        const info = errorInfo(e);
        if (info.code === "KEDALUWARSA" || info.code === "TIDAK_DIKENAL") {
          setGalat(info);
          setFase("error");
        } else {
          navigate(`/login?next=${encodeURIComponent(`/absen/${token}`)}`, { replace: true });
        }
      }
    })();
    return () => { batal = true; };
  }, [user, token, navigate]);

  const catat = useCallback(async () => {
    setFase("mencatat");
    try {
      const { data } = await api.post(`/me/absen/${token}/mark`, { device_id: deviceId() });
      setKegiatan(data.kegiatan || null);
      setHasil(data);
      setFase(data.already ? "sudah" : "berhasil");
    } catch (e) {
      const info = errorInfo(e);
      if (info.kegiatan) setKegiatan(info.kegiatan);
      setGalat(info);
      setFase("error");
    }
  }, [token]);

  // Setelah login: ambil info kegiatan (GET, tidak mencatat), lalu POST sekali.
  useEffect(() => {
    if (!verified) return undefined;
    if (!user || user === null || user === false) return undefined;
    if (sudahKirim.current) return undefined;
    sudahKirim.current = true;
    let batal = false;
    (async () => {
      try {
        const { data } = await api.get(`/me/absen/${token}`);
        if (batal) return;
        setKegiatan(data.kegiatan || null);
        if (data.state === "belum_dibuka") {
          setGalat({ code: "BELUM_DIBUKA", message: "Absen belum dibuka.", kegiatan: data.kegiatan });
          setFase("error");
          return;
        }
        if (data.state === "ditutup") {
          setGalat({ code: "SUDAH_DITUTUP", message: "Absen sudah ditutup.", kegiatan: data.kegiatan });
          setFase("error");
          return;
        }
        if (!data.me?.is_peserta || data.me?.terdaftar === false) {
          setGalat({
            code: data.me?.is_peserta ? "TIDAK_TERDAFTAR" : "BUKAN_PESERTA",
            message: data.me?.is_peserta
              ? "Anda tidak terdaftar di kegiatan ini."
              : "Akun Anda bukan peserta pengajian.",
            kegiatan: data.kegiatan,
          });
          setFase("error");
          return;
        }
        if (batal) return;
        await catat();
      } catch (e) {
        if (batal) return;
        const info = errorInfo(e);
        if (info.kegiatan) setKegiatan(info.kegiatan);
        setGalat(info);
        setFase("error");
      }
    })();
    return () => { batal = true; };
  }, [verified, user, token, catat, percobaan]);

  if (user === false && publikInfo) {
    return (
      <Shell>
        <PublicQrAbsen token={token} info={publikInfo} />
      </Shell>
    );
  }

  if (user === null || user === false) {
    if (user === false && fase === "error" && galat) {
      const k = galat.kegiatan || {};
      const kedaluwarsa = galat.code === "KEDALUWARSA" || galat.code === "TIDAK_DIKENAL";
      return (
        <Shell>
          <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" data-testid="absen-error">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FBE5E3] text-[#A32A2A]">
              <ShieldAlert size={30} />
            </div>
            <div className="mt-4 font-heading text-lg font-bold text-[#14201A]">
              {kedaluwarsa ? "Kode sudah kedaluwarsa" : "Absen tidak dapat diproses"}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#5F6B63]">
              {kedaluwarsa ? "Kode sudah kedaluwarsa. Scan ulang QR di layar." : galat.message}
            </p>
            {k.name && (
              <p className="mt-2 text-xs text-[#5F6B63]">
                {k.name} · {tanggalPanjang(k.date)} · {rentangJam(k)}
              </p>
            )}
          </div>
        </Shell>
      );
    }
    return (
      <Shell>
        <div className="flex justify-center py-16">
          <span className="absen-ring" aria-hidden="true" />
        </div>
      </Shell>
    );
  }

  if (fase === "memuat" || fase === "mencatat") {
    return (
      <Shell>
        <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-8 text-center" data-testid="absen-mencatat">
          <span className="absen-ring mx-auto" aria-hidden="true" />
          <div className="mt-5 font-heading text-lg font-bold text-[#14201A]">Mencatat kehadiran...</div>
          {kegiatan?.name && (
            <div className="mt-1 text-sm text-[#5F6B63]">{kegiatan.name}</div>
          )}
        </div>
      </Shell>
    );
  }

  if (fase === "berhasil" && hasil) {
    const k = hasil.kegiatan || kegiatan || {};
    const persen = Math.max(0, Math.min(1, sisaMs / SUKSES_MS));
    const angka = Math.max(1, Math.ceil(sisaMs / 1000));
    return (
      <Shell>
        <div
          role="button"
          tabIndex={0}
          onClick={lanjutKeBeranda}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lanjutKeBeranda(); }
          }}
          className="absen-card absen-fade-up mt-6 cursor-pointer rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center"
          data-testid="absen-success"
        >
          <div className="absen-check mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#E3F3EA] text-[#14633F]">
            <CheckCircle2 size={64} strokeWidth={2.5} />
          </div>
          <div className="mt-4 font-heading text-2xl font-bold text-[#14201A]">Absen berhasil</div>
          <div className="mt-1 text-lg font-semibold text-[#0E4E31]">{hasil.name || user?.name || "-"}</div>

          <div className="mt-5 overflow-hidden rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] text-left text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-[#E7E3D8] px-4 py-2.5">
              <span className="text-[#5F6B63]">Kegiatan</span>
              <span className="min-w-0 truncate text-right font-semibold text-[#14201A]">{k.name || "-"}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-[#E7E3D8] px-4 py-2.5">
              <span className="text-[#5F6B63]">Tanggal</span>
              <span className="text-right font-semibold text-[#14201A]">{tanggalPanjang(k.date)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-[#5F6B63]">Tercatat</span>
              <span className="text-right font-semibold text-[#14201A]">{jamTercatat(hasil.arrival_time)}</span>
            </div>
          </div>

          {hasil.izin_diganti && (
            <p className="mt-3 text-xs font-medium text-[#6B4500]" data-testid="absen-izin-diganti">
              Status izin sebelumnya diganti hadir.
            </p>
          )}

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
          <p className="mt-2 text-sm font-semibold text-[#0E4E31]">Kembali ke Beranda otomatis.</p>
          <p className="mt-1 text-xs text-[#5F6B63]">Ketuk di mana saja untuk lanjut</p>
          <p className="mt-4 text-xs leading-relaxed text-[#5F6B63]">
            Salah scan atau ada kendala? Hubungi petugas.
          </p>
        </div>
      </Shell>
    );
  }

  if (fase === "sudah" && hasil) {
    const k = hasil.kegiatan || kegiatan || {};
    return (
      <Shell>
        <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" data-testid="absen-already">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#E3F3EA] text-[#14633F]">
            <CheckCircle2 size={48} strokeWidth={2.5} />
          </div>
          <div className="mt-4 font-heading text-xl font-bold text-[#14201A]">Anda sudah tercatat hadir</div>
          <div className="mt-1 text-sm text-[#5F6B63]">{k.name || "-"}</div>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#E3F3EA] px-3 py-1 text-sm font-semibold text-[#0E4E31]">
            <Clock size={15} /> {jamTercatat(hasil.arrival_time)}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#5F6B63]">
            Salah scan atau ada kendala? Hubungi petugas.
          </p>
        </div>
      </Shell>
    );
  }

  // Error / kondisi lain — satu layar sederhana.
  const k = galat?.kegiatan || kegiatan || {};
  const code = galat?.code || "";
  const kedaluwarsa = code === "KEDALUWARSA" || code === "TIDAK_DIKENAL";
  const belumDibuka = code === "BELUM_DIBUKA";
  const sudahDitutup = code === "SUDAH_DITUTUP";
  const bukanPeserta = code === "BUKAN_PESERTA" || code === "TIDAK_TERDAFTAR";

  let judul = "Absen tidak dapat diproses";
  let pesan = galat?.message || "Terjadi kesalahan. Silakan coba lagi.";
  if (kedaluwarsa) {
    judul = "QR sudah kedaluwarsa";
    pesan = "QR sudah kedaluwarsa. Pindai ulang QR yang sedang tampil.";
  } else if (belumDibuka) {
    judul = "Absen belum dibuka";
    pesan = `Absen dibuka pukul ${rentangJam(k)}.`;
  } else if (sudahDitutup) {
    judul = "Absen sudah ditutup";
    pesan = `Jam kegiatan ${rentangJam(k)}.`;
  } else if (bukanPeserta) {
    judul = "Akun tidak terdaftar";
  }

  return (
    <Shell>
      <div className="absen-card absen-fade-up mt-6 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" data-testid="absen-error">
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
        {!kedaluwarsa && !belumDibuka && !sudahDitutup && !bukanPeserta && (
          <button
            type="button"
            data-testid="absen-coba-lagi"
            onClick={() => { sudahKirim.current = false; setGalat(null); setFase("memuat"); setPercobaan((n) => n + 1); }}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#14633F] text-sm font-semibold text-white hover:bg-[#0E4E31]"
          >
            Coba lagi
          </button>
        )}
        <button
          type="button"
          data-testid="absen-kembali"
          onClick={() => navigate("/roles")}
          className={`${!kedaluwarsa && !belumDibuka && !sudahDitutup && !bukanPeserta ? "mt-2" : "mt-5"} inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#14633F] text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]`}
        >
          <LogIn size={16} /> Kembali ke Beranda
        </button>
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-[#F6F4EE] pb-16">
      <header className="bg-[#14633F] text-white">
        <div className="mx-auto flex max-w-lg items-center gap-2 px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5">
            <K1Mark size={32} variant="light" />
          </div>
          <div className="leading-tight">
            <div className="font-heading font-bold">E-KERTALANGU</div>
            <div className="text-xs text-white/70">Absen Mandiri</div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4">{children}</main>
    </div>
  );
}
