import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

export default function QrSaya({ user }) {
  const [qr, setQr] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef(null);

  const fetchQr = useCallback(async () => {
    try {
      const { data } = await api.get("/me/qr");
      setQr(data);
      setCountdown(data.expires_in || data.rotate_seconds || 60);
    } catch (e) { toast.error("Gagal memuat QR pribadi"); }
  }, []);

  useEffect(() => { fetchQr(); }, [fetchQr]);

  // countdown + auto refresh when window rotates
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { fetchQr(); return qr?.rotate_seconds || 60; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [fetchQr, qr?.rotate_seconds]);

  const download = () => {
    if (!qr?.image) return;
    const a = document.createElement("a");
    a.href = qr.image;
    a.download = `qr-${(user?.name || "peserta").replace(/\s+/g, "_")}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  };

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
            <>
              <div className="rounded-2xl border border-[#E7E3D8] bg-white p-3">
                <img data-testid="personal-qr-image" src={qr.image} alt="QR Pribadi" className="h-56 w-56 object-contain" />
              </div>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#E3F3EA] px-3 py-1 text-xs font-semibold text-[#0E4E31]" data-testid="qr-countdown">
                <RefreshCw size={12} /> QR diperbarui otomatis · {countdown}s
              </span>
            </>
          )}
        </div>
        <p className="mt-3 text-center text-xs leading-relaxed text-[#5F6B63]">
          Tunjukkan QR ini ke petugas, lalu tunggu sebentar sampai terbaca. QR hanya bisa dipindai satu kali dan diganti otomatis setelah terpakai atau 5 menit.
        </p>
      </div>

      <div className="flex gap-2">
        <button data-testid="qr-download" onClick={download} disabled={!qr} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#14633F] font-semibold text-white disabled:opacity-60"><Download size={18} /> Unduh QR</button>
        <button data-testid="qr-refresh" onClick={fetchQr} aria-label="Perbarui QR" className="inline-flex h-12 items-center justify-center rounded-xl border border-[#14633F] px-4 font-semibold text-[#0E4E31]"><RefreshCw size={18} /></button>
      </div>
    </div>
  );
}
