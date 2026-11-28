// Baris tips jalur menu di bawah bar navigasi bawah (khusus HP).
// Berganti otomatis tiap 5 detik dengan pudar halus, tanpa permintaan jaringan.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { tipsUntuk } from "@/lib/tips";

const GANTI_MS = 5000;
const PUDAR_MS = 250;
const KUNCI_TIPS = "ekertalangu.tipsTampil";

/** Saklar "Tampilkan tips" — disimpan di localStorage, aman bila diblokir. */
export function bacaTipsTampil() {
  try {
    return localStorage.getItem(KUNCI_TIPS) !== "0";
  } catch { return true; }
}

export function simpanTipsTampil(tampil) {
  try { localStorage.setItem(KUNCI_TIPS, tampil ? "1" : "0"); } catch { /* abaikan */ }
}

/** Indeks awal deterministik dari tanggal WITA agar urutan tiap hari berbeda. */
function indeksAwal(jumlah) {
  if (jumlah <= 1) return 0;
  const wita = new Date(Date.now() + 8 * 3600 * 1000);
  const kunci = wita.getUTCFullYear() * 10000 + (wita.getUTCMonth() + 1) * 100 + wita.getUTCDate();
  return kunci % jumlah;
}

function kurangiGerak() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch { return false; }
}

/**
 * @param {string} peran   "peserta" | "pengurus" | "admin" | "guru"
 * @param {object} konteks syarat tampil tips (lihat lib/tips.js)
 */
export default function TipsBar({ peran = "peserta", konteks = {} }) {
  const daftar = useMemo(() => tipsUntuk(peran, konteks), [peran, konteks]);
  const [tampil, setTampil] = useState(() => bacaTipsTampil());
  const [indeks, setIndeks] = useState(() => indeksAwal(daftar.length));
  const [pudar, setPudar] = useState(false);
  const [jarakBawah, setJarakBawah] = useState(null);
  const timerRef = useRef(null);
  const pudarRef = useRef(null);

  // Tempel tepat di atas bar navigasi bawah. Tinggi bar berbeda per peran
  // (5 atau 6 tab) dan tombol Scan menonjol ke atas, jadi diukur langsung.
  useEffect(() => {
    const ukur = () => {
      const nav = document.querySelector("[data-ek-bottomnav]");
      if (!nav) { setJarakBawah(null); return; }
      let atas = nav.getBoundingClientRect().top;
      nav.querySelectorAll("*").forEach((el) => {
        const t = el.getBoundingClientRect().top;
        if (t > 0 && t < atas) atas = t;
      });
      setJarakBawah(Math.max(0, window.innerHeight - atas + 6));
    };
    ukur();
    const amati = typeof ResizeObserver !== "undefined" ? new ResizeObserver(ukur) : null;
    const nav = document.querySelector("[data-ek-bottomnav]");
    if (amati && nav) amati.observe(nav);
    window.addEventListener("resize", ukur);
    const jeda = setTimeout(ukur, 300);
    return () => {
      if (amati) amati.disconnect();
      window.removeEventListener("resize", ukur);
      clearTimeout(jeda);
    };
  }, [peran]);

  // Ikuti perubahan saklar dari halaman lain (Profil / Tentang Aplikasi).
  useEffect(() => {
    const onStorage = () => setTampil(bacaTipsTampil());
    window.addEventListener("storage", onStorage);
    window.addEventListener("tips-tampil-berubah", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tips-tampil-berubah", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!tampil || daftar.length <= 1) return undefined;
    let hidup = true;

    const bersihkan = () => {
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      if (pudarRef.current) { clearTimeout(pudarRef.current); pudarRef.current = null; }
    };

    const mulai = () => {
      bersihkan();
      timerRef.current = setInterval(() => {
        if (!hidup) return;
        if (kurangiGerak()) {
          setIndeks((i) => (i + 1) % daftar.length);
          return;
        }
        setPudar(true);
        pudarRef.current = setTimeout(() => {
          setIndeks((i) => (i + 1) % daftar.length);
          setPudar(false);
        }, PUDAR_MS);
      }, GANTI_MS);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") mulai();
      else bersihkan();
    };

    mulai();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      hidup = false;
      bersihkan();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [tampil, daftar.length]);

  if (!tampil || daftar.length === 0) return null;

  const teks = daftar[indeks % daftar.length];

  // Portal ke body: `main > *` punya transform (animasi riseIn) sehingga
  // position: fixed akan menempel ke wadah konten, bukan ke layar.
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 z-30 px-4 lg:hidden"
      style={{ bottom: jarakBawah === null ? "calc(4.25rem + env(safe-area-inset-bottom))" : `${jarakBawah}px` }}
      data-testid="tips-bar"
      aria-live="polite"
    >
      <div className="mx-auto max-w-lg">
        <p
          className={`text-center text-[11px] leading-snug text-[#5F6B63] transition-opacity ${
            pudar ? "opacity-0" : "opacity-100"
          } motion-reduce:transition-none`}
          style={{ transitionDuration: `${PUDAR_MS}ms` }}
          data-testid="tips-teks"
        >
          Tip: {teks}
        </p>
        {daftar.length > 1 && (
          <div className="mt-1 flex justify-center gap-1" aria-hidden="true">
            {daftar.map((_, i) => (
              <span
                key={i}
                className={`h-1 w-1 rounded-full ${i === indeks % daftar.length ? "bg-[#14633F]" : "bg-[#D9D4C5]"}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
