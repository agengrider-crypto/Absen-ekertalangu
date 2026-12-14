// Kartu tips per halaman (khusus Admin & Pengurus).
//
// Satu tips per halaman, tampil sebagai kartu kecil DI ATAS daftar (bukan
// melayang, bukan menempel di navigasi bawah). "×" menutup tips itu; tips
// berikutnya muncul saat halaman dibuka lagi. Bila semua tips halaman sudah
// ditutup, kartu tidak muncul lagi di perangkat ini.
//
// Isi tips ada di lib/tipsHalaman.js. Murni UI — tidak memanggil API.
import { useEffect, useRef, useState } from "react";
import { Lightbulb, X } from "lucide-react";
import {
  bacaTipsTampil, tipsBerikutnya, tutupTips,
} from "@/lib/tipsHalaman";

const MASUK_MS = 200;
const KELUAR_MS = 150;

function kurangiGerak() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch { return false; }
}

/**
 * @param {string} halaman  kunci halaman di TIPS_HALAMAN (mis. "kegiatan")
 */
export default function TipsHalaman({ halaman }) {
  const [tips, setTips] = useState(() => tipsBerikutnya(halaman));
  const [tampil, setTampil] = useState(() => bacaTipsTampil());
  const [fase, setFase] = useState("masuk");
  const timerRef = useRef(null);

  // Halaman berganti → ambil tips untuk halaman itu.
  useEffect(() => {
    setTips(tipsBerikutnya(halaman));
    setFase("masuk");
  }, [halaman]);

  // Ikuti saklar "Tampilkan tips" dari Profil / Tentang Aplikasi.
  useEffect(() => {
    const onStorage = () => setTampil(bacaTipsTampil());
    window.addEventListener("storage", onStorage);
    window.addEventListener("tips-tampil-berubah", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tips-tampil-berubah", onStorage);
    };
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (!tampil || !tips) return null;

  const tutup = () => {
    if (fase === "keluar") return;
    tutupTips(halaman, tips.indeks);
    if (kurangiGerak()) {
      setTips(null);
      return;
    }
    setFase("keluar");
    timerRef.current = setTimeout(() => setTips(null), KELUAR_MS);
  };

  const gerak = kurangiGerak();
  const gaya = gerak
    ? undefined
    : fase === "keluar"
      ? { animation: `tips-halaman-keluar ${KELUAR_MS}ms ease-in both` }
      : { animation: `tips-halaman-masuk ${MASUK_MS}ms ease-out both` };

  return (
    <div
      data-testid="tips-halaman"
      data-halaman={halaman}
      style={gaya}
      className="mb-3 flex items-start gap-2 rounded-xl bg-[#F1F8F3] px-3 py-2"
    >
      <Lightbulb size={15} className="mt-0.5 shrink-0 text-[#14633F]" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[12px] leading-[1.4] text-[#3A4540] line-clamp-2">
        {tips.teks}
      </p>
      <button
        type="button"
        onClick={tutup}
        aria-label="Tutup tips"
        data-testid="tips-halaman-tutup"
        className="-mr-1 -mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#5F6B63] transition-colors hover:bg-[#E3F3EA] hover:text-[#0E4E31] motion-reduce:transition-none"
      >
        <X size={14} />
      </button>
    </div>
  );
}
