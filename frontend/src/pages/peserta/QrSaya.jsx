import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, RefreshCw, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { tanggalPanjang, hhmm } from "@/pages/admin/kegiatanUtils";

const POLL_MS = 2000;          // jeda minimum antar pemeriksaan status
const POLL_MAX_MS = 30000;     // batas backoff saat server gagal
const SUKSES_MS = 5000;        // layar "Absen berhasil" tampil 5 detik
const FADE_MS = 150;           // fade saat layar sukses menutup
const RING_R = 24;
const RING_C = 2 * Math.PI * RING_R;

function pakaiGerakDikurangi() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function QrSaya({ user }) {
  const [qr, setQr] = useState(null);
  const [sukses, setSukses] = useState(null);
  const [menutup, setMenutup] = useState(false);
  const [sisaMs, setSisaMs] = useState(SUKSES_MS);
  const timerRef = useRef(null);
  const gerakDikurangi = useRef(pakaiGerakDikurangi());

  const fetchQr = useCallback(async () => {
    try {
      const { data } = await api.get("/me/qr");
      setQr(data);
    } catch (e) { toast.error("Gagal memuat QR pribadi"); }
  }, []);

  useEffect(() => { fetchQr(); }, [fetchQr]);

  // QR berganti sendiri tiap 5 menit, dan langsung diganti setelah berhasil
  // dipindai petugas (dicek lewat /me/qr/status).
  useEffect(() => {
    const rotateMs = (qr?.rotate_seconds || 300) * 1000;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(fetchQr, rotateMs);
    return () => clearInterval(timerRef.current);
  }, [fetchQr, qr?.rotate_seconds]);

  // Polling ringan: hanya saat tab "QR saya" terbuka & halaman terlihat.
  // Berhenti sendiri saat QR berganti, tab pindah, atau layar sukses tampil.
  useEffect(() => {
    if (!qr?.content || sukses) return undefined;
    let berhenti = false;
    let timer = null;
    let jeda = POLL_MS;

    const periksa = async () => {
      if (berhenti) return;
      if (document.visibilityState !== "visible") return;
      try {
        const { data } = await api.get("/me/qr/status", {
          params: { content: qr.content },
        });
        if (berhenti) return;
        jeda = POLL_MS;
        if (data?.used) {
          setSukses({
            kegiatan: data.kegiatan,
            tanggal: data.tanggal,
            arrival_time: data.arrival_time,
          });
          return;
        }
        if (data?.content && data.content !== qr.content) { fetchQr(); return; }
      } catch (_) {
        // Gagal sesaat: ulangi dengan jeda lebih lama, tanpa pesan error.
        jeda = Math.min(jeda * 2, POLL_MAX_MS);
      }
      if (!berhenti) timer = setTimeout(periksa, jeda);
    };

    timer = setTimeout(periksa, POLL_MS);
    const onVisible = () => {
      if (berhenti || document.visibilityState !== "visible") return;
      clearTimeout(timer);
      timer = setTimeout(periksa, POLL_MS);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      berhenti = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetchQr, qr?.content, sukses]);

  // Layar sukses: hitung mundur 5 → 1, lalu fade 150 ms dan kembali ke QR baru.
  useEffect(() => {
    if (!sukses) return undefined;
    setSisaMs(SUKSES_MS);
    setMenutup(false);
    const mulai = Date.now();
    const tick = setInterval(() => {
      const lewat = Date.now() - mulai;
      if (lewat >= SUKSES_MS) {
        clearInterval(tick);
        setSisaMs(0);
        setMenutup(true);
        setTimeout(() => {
          setSukses(null);
          setMenutup(false);
          fetchQr();
        }, FADE_MS);
        return;
      }
      setSisaMs(SUKSES_MS - lewat);
    }, 100);
    return () => clearInterval(tick);
  }, [sukses, fetchQr]);

  if (sukses) {
    const persen = Math.max(0, Math.min(1, sisaMs / SUKSES_MS));
    const angka = Math.max(1, Math.ceil(sisaMs / 1000));
    // Dirender lewat portal ke <body>: animasi masuk `main > *` memakai
    // transform, dan transform pada induk membuat `position: fixed` mengikuti
    // induk itu (bukan viewport) sehingga layar sukses terpotong.
    return createPortal(
      <div
        data-testid="qr-absen-sukses"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white px-6 text-center"
        style={{ opacity: menutup ? 0 : 1, transition: `opacity ${FADE_MS}ms ease-out` }}
      >
        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#E3F3EA] text-[#14633F]">
          <CheckCircle2 size={68} strokeWidth={2.5} />
        </div>
        <div className="mt-5 font-heading text-2xl font-bold text-[#14201A]">Absen berhasil</div>
        <div className="mt-2 text-lg font-semibold text-[#0E4E31]">{user?.name || "-"}</div>
        <div className="mt-4 w-full max-w-sm rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] px-4 py-3 text-left">
          <div className="text-sm font-semibold text-[#14201A]">{sukses.kegiatan || "-"}</div>
          <div className="mt-0.5 text-xs text-[#5F6B63]">{tanggalPanjang(sukses.tanggal)}</div>
          <div className="mt-0.5 text-xs text-[#5F6B63]">
            tercatat {hhmm(sukses.arrival_time).replace(":", ".")} WITA
          </div>
        </div>

        <div className="relative mt-6 h-16 w-16">
          <svg viewBox="0 0 56 56" className="h-16 w-16 -rotate-90">
            <circle cx="28" cy="28" r={RING_R} fill="none" stroke="#E3F3EA" strokeWidth="4" />
            <circle
              cx="28" cy="28" r={RING_R} fill="none" stroke="#14633F" strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C * (1 - persen)}
              style={{
                transition: gerakDikurangi.current ? "none" : "stroke-dashoffset 1s linear",
              }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-[#0E4E31]">
            {angka}
          </span>
        </div>
        <p className="mt-2 text-xs text-[#5F6B63]">Kembali ke halaman QR otomatis.</p>
      </div>,
      document.body
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-[18px] border border-[#E7E3D8] bg-white p-5">
        <div className="text-center text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">
          QR pribadi · {String(user?.name || "").toUpperCase()}
        </div>
        <div className="mt-3 flex flex-col items-center">
          {qr === null ? (
            <div className="flex h-56 w-56 items-center justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={32} /></div>
          ) : (
            <div className="w-full max-w-[26rem] rounded-2xl bg-white">
              <img
                data-testid="personal-qr-image"
                src={qr.image}
                alt="QR Pribadi"
                className="block h-auto w-full"
              />
            </div>
          )}
        </div>
        <p className="mt-3 text-center text-xs leading-relaxed text-[#5F6B63]">
          Tunjukkan QR ini ke petugas, lalu tunggu sebentar sampai terbaca. QR hanya bisa dipindai satu kali dan diganti otomatis setelah terpakai atau 5 menit.
        </p>
      </div>

      <div className="flex gap-2">
        <button data-testid="qr-refresh" onClick={fetchQr} aria-label="Perbarui QR" className="inline-flex h-12 items-center justify-center rounded-xl border border-[#14633F] px-4 font-semibold text-[#0E4E31]"><RefreshCw size={18} /></button>
      </div>
    </div>
  );
}
