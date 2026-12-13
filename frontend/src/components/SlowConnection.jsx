// Pesan ringan saat koneksi lambat/gagal — tanpa layar putih.
import { WifiOff, RefreshCw } from "lucide-react";

export default function SlowConnection({ onRetry, message = "Koneksi lambat, coba lagi" }) {
  return (
    <div className="rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center" role="alert">
      <WifiOff className="mx-auto text-[#5F6B63]" size={26} />
      <p className="mt-2 text-sm text-[#5F6B63]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]"
        >
          <RefreshCw size={16} /> Coba lagi
        </button>
      )}
    </div>
  );
}
