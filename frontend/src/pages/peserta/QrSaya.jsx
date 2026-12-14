import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

export default function QrSaya({ user }) {
  const [qr, setQr] = useState(null);
  const timerRef = useRef(null);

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

  useEffect(() => {
    if (!qr?.content) return undefined;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      api.get("/me/qr/status")
        .then(({ data }) => { if (data?.content && data.content !== qr.content) fetchQr(); })
        .catch(() => {});
    };
    const id = setInterval(check, 10000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [fetchQr, qr?.content]);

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
