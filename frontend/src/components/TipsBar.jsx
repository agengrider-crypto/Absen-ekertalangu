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
  const [wadah, setWadah] = useState(null);
  const [layarHp, setLayarHp] = useState(true);
  const timerRef = useRef(null);
  const pudarRef = useRef(null);

  // Tips adalah BAGIAN DARI blok bar navigasi: dirender ke dalam elemen
  // `[data-ek-bottomnav]` sebagai baris terakhir, sehingga urutannya menjadi
  // baris ikon → baris tips → padding area aman. Tidak perlu posisi fixed
  // sendiri dan tidak bisa tertutup bar.
  useEffect(() => {
    const cari = () => setWadah(document.querySelector("[data-ek-bottomnav]"));
    cari();
    const jeda = setTimeout(cari, 200);
    return () => clearTimeout(jeda);
  }, [peran]);

  // Bar navigasi bawah hanya ada di HP (lg:hidden). Di layar lebar tips tidak
  // dirender sama sekali, bukan sekadar disembunyikan.
  useEffect(() => {
    let mq;
    const periksa = () => setLayarHp(window.innerWidth < 1024);
    periksa();
    try {
      mq = window.matchMedia("(min-width: 1024px)");
      mq.addEventListener("change", periksa);
    } catch { /* abaikan */ }
    window.addEventListener("resize", periksa);
    return () => {
      try { if (mq) mq.removeEventListener("change", periksa); } catch { /* abaikan */ }
      window.removeEventListener("resize", periksa);
    };
  }, []);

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

  if (!tampil || daftar.length === 0 || !wadah || !layarHp) return null;

  const teks = daftar[indeks % daftar.length];

  return createPortal(
    <div
      className="border-t border-[#E7E3D8] px-4 py-1.5"
      data-testid="tips-bar"
      aria-live="polite"
    >
      {/* Tinggi minimum 2 baris supaya blok tidak melompat saat tips berganti. */}
      <p
        className={`mx-auto flex min-h-[2.8em] max-w-lg items-center justify-center text-center text-[12px] leading-[1.4] text-[#4A554E] transition-opacity ${
          pudar ? "opacity-0" : "opacity-100"
        } motion-reduce:transition-none`}
        style={{ transitionDuration: `${PUDAR_MS}ms` }}
        data-testid="tips-teks"
      >
        <span>Tip: {teks}</span>
      </p>
    </div>,
    wadah,
  );
}
