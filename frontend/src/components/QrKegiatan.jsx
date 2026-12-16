import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Maximize2, Minimize2, QrCode } from "lucide-react";
import { api, formatApiErrorDetail } from "@/lib/api";

/** "17:04" → "17.04" (format jam WITA dengan titik). */
export function jamTitik(hhmmText) {
  return String(hhmmText || "-").replace(":", ".");
}

export function rentangJamKegiatan(k) {
  if (!k) return "-";
  return `${jamTitik(k.start_time)}–${jamTitik(k.end_time)} WITA`;
}

/**
 * QR kegiatan berputar untuk petugas (laptop/proyektor).
 * Server mengganti token tiap 30 detik; komponen ini mengambil ulang QR
 * tepat setelah jendela berakhir. Tanpa hitung mundur.
 */
export default function QrKegiatan({ kegiatanId, nama, jam, className = "" }) {
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");
  const [penuh, setPenuh] = useState(false);
  const boxRef = useRef(null);
  const timerRef = useRef(null);

  const muat = useCallback(async () => {
    try {
      const { data } = await api.get(`/staff/kegiatan/${kegiatanId}/absen-qr`);
      setInfo(data);
      setErr("");
      return data;
    } catch (e) {
      setErr(formatApiErrorDetail(e.response?.data?.detail));
      return null;
    }
  }, [kegiatanId]);

  useEffect(() => {
    let batal = false;
    const jadwalkan = (data) => {
      if (batal) return;
      const sisa = data?.valid_until
        ? Math.max(1000, Date.parse(data.valid_until) - Date.now() + 400)
        : 30000;
      timerRef.current = setTimeout(async () => {
        const next = await muat();
        jadwalkan(next);
      }, sisa);
    };
    (async () => {
      const data = await muat();
      jadwalkan(data);
    })();
    return () => {
      batal = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [muat]);

  useEffect(() => {
    const onFs = () => setPenuh(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const togglePenuh = async () => {
    try {
      if (!document.fullscreenElement) {
        await boxRef.current?.requestFullscreen?.();
        setPenuh(true);
      } else {
        await document.exitFullscreen?.();
        setPenuh(false);
      }
    } catch (_) { /* browser menolak */ }
  };

  const namaTampil = info?.kegiatan?.name || nama || "-";
  const jamTampil = rentangJamKegiatan(info?.kegiatan) !== "-"
    ? rentangJamKegiatan(info?.kegiatan)
    : (jam || "-");

  return (
    <div
      ref={boxRef}
      data-testid="qr-kegiatan"
      className={`flex flex-col items-center justify-center bg-white text-center ${penuh ? "h-screen w-screen p-6" : `rounded-2xl p-4 ${className}`}`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F6B63]">
          <QrCode size={15} className="text-[#0E4E31]" /> QR Absen Mandiri
        </span>
        <button
          type="button"
          data-testid="qr-kegiatan-fullscreen"
          onClick={togglePenuh}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E7E3D8] bg-white px-2.5 text-xs font-semibold text-[#14201A] hover:border-[#14633F]"
        >
          {penuh ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          {penuh ? "Keluar" : "Layar penuh"}
        </button>
      </div>

      <div className="mt-3 flex w-full flex-1 items-center justify-center">
        {err ? (
          <p className="p-6 text-sm text-[#A32A2A]">{err}</p>
        ) : !info?.image ? (
          <div className="flex h-56 w-56 items-center justify-center">
            <Loader2 className="animate-spin text-[#0E4E31] motion-reduce:animate-none" size={30} />
          </div>
        ) : (
          <img
            src={info.image}
            alt={`QR absen ${namaTampil}`}
            data-testid="qr-kegiatan-image"
            className={`block h-auto w-full rounded-xl border border-[#E7E3D8] bg-white p-2 ${penuh ? "max-h-[68vh] max-w-[68vh]" : "max-w-[min(26rem,100%)]"}`}
          />
        )}
      </div>

      <div className="mt-3 font-heading text-lg font-bold text-[#14201A]">{namaTampil}</div>
      <div className="mt-0.5 text-sm font-semibold text-[#0E4E31]">{jamTampil}</div>
      <p className="mt-1 text-xs text-[#5F6B63]">QR diperbarui otomatis</p>
    </div>
  );
}
