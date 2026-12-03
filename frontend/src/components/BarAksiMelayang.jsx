// Bar tombol melayang untuk halaman admin/pengurus di HP (< lg).
//
// Satu sumber untuk semua halaman. Bar bulat panjang menempel di atas blok
// bar navigasi bawah + baris tips, selalu terlihat (tanpa logika sembunyi saat
// gulir), dan hanya disembunyikan saat papan ketik terbuka.
//
// Slot yang tersedia (hanya yang diberikan yang tampil):
//   cari, filter, tambah, halaman, tengah, bagikan, aksi
//
// Murni UI: tidak mengubah data, API, atau hak akses.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Search, SlidersHorizontal, Plus, ChevronLeft, ChevronRight,
  Share2, MoreVertical, X, Trash2,
} from "lucide-react";
import Modal from "@/components/Modal";

/** Tinggi pil bar aksi (52px) — dipakai untuk padding bawah isi halaman. */
export const TINGGI_BAR_AKSI = "3.25rem";
/** Jarak pil ke isi halaman di atasnya. */
export const JARAK_BAR_AKSI = "0.75rem";

/**
 * @param {object}   props
 * @param {string}   props.testid
 * @param {object}   props.cari      { aktif, nilai, onChange, placeholder, onTutup }
 * @param {object}   props.filter    { aktif, jumlah, onBuka }
 * @param {object}   props.tambah    { onClick, label }
 * @param {object}   props.halaman   { page, pageCount, onPrev, onNext }
 * @param {object}   props.tengah    { onClick, label, icon }
 * @param {object}   props.bagikan   { onClick, label }
 * @param {object}   props.aksi      { onClick, label }
 * @param {object}   props.pilih     { jumlah, onHapus } — mode pilih beberapa
 */
export default function BarAksiMelayang({
  testid = "bar-aksi",
  cari = null,
  filter = null,
  tambah = null,
  halaman = null,
  tengah = null,
  bagikan = null,
  aksi = null,
  pilih = null,
}) {
  const [cariTerbuka, setCariTerbuka] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const inputRef = useRef(null);
  const barRef = useRef(null);

  // Sembunyikan hanya saat papan ketik terbuka karena input DI LUAR bar
  // (mis. kolom cari inline halaman). Input di dalam bar tidak boleh
  // menyembunyikan bar — kalau tidak, fokusnya hilang dan bar berkedip.
  useEffect(() => {
    const onFocusIn = (e) => {
      const t = e.target;
      if (!t || (t.tagName !== "INPUT" && t.tagName !== "TEXTAREA")) return;
      if (barRef.current && barRef.current.contains(t)) return;
      setKeyboard(true);
    };
    const onFocusOut = () => setKeyboard(false);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  useEffect(() => {
    if (cariTerbuka) {
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [cariTerbuka]);

  const tutupCari = () => {
    setCariTerbuka(false);
    cari?.onChange?.("");
    cari?.onTutup?.();
  };

  const adaIsi = cari || filter || tambah || halaman || tengah || bagikan || aksi || pilih;
  if (!adaIsi) return null;

  // Setiap slot mendapat lebar sama rata (flex-1) agar ikon tersebar dari tepi
  // ke tepi tanpa ruang kosong menumpuk. Slot halaman butuh ruang lebih.
  const slot = "flex min-w-0 flex-1 items-center justify-center";
  const tombolIkon = "flex h-11 w-11 items-center justify-center rounded-full text-[#5F6B63] transition-colors hover:bg-[#F0EEE6] active:bg-[#E7E3D8]";

  // Mode pilih beberapa: isi bar berganti menjadi jumlah terpilih + tombol Hapus.
  const modePilih = Boolean(pilih && pilih.jumlah > 0);

  const isi = modePilih ? (
    <div className="flex min-w-0 flex-1 items-center gap-2 px-2" data-testid={`${testid}-pilih`}>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#14201A]">
        {pilih.jumlah} kegiatan dipilih
      </span>
      <button
        type="button"
        data-testid={`${testid}-pilih-hapus`}
        onClick={pilih.onHapus}
        className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#A32A2A] px-4 text-sm font-semibold text-white hover:brightness-95"
      >
        <Trash2 size={17} /> Hapus
      </button>
    </div>
  ) : cariTerbuka && cari ? (
    <div className="flex min-w-0 flex-1 items-center gap-1.5 px-1">
      <Search size={18} className="shrink-0 text-[#5F6B63]" aria-hidden="true" />
      <input
        ref={inputRef}
        data-testid={`${testid}-cari-input`}
        value={cari.nilai || ""}
        onChange={(e) => cari.onChange?.(e.target.value)}
        placeholder={cari.placeholder || "Cari…"}
        aria-label={cari.placeholder || "Cari"}
        className="h-11 min-w-0 flex-1 bg-transparent text-sm text-[#14201A] outline-none placeholder:text-[#8A948D]"
      />
      <button
        type="button"
        data-testid={`${testid}-cari-tutup`}
        onClick={tutupCari}
        aria-label="Tutup pencarian"
        className={tombolIkon}
      >
        <X size={18} />
      </button>
    </div>
  ) : (
    <>
      {cari && (
        <div className={slot}>
          <button
            type="button"
            data-testid={`${testid}-cari`}
            onClick={() => setCariTerbuka(true)}
            aria-label={cari.placeholder || "Cari"}
            className={tombolIkon}
          >
            <Search size={22} />
          </button>
        </div>
      )}
      {filter && (
        <div className={slot}>
          <button
            type="button"
            data-testid={`${testid}-filter`}
            onClick={filter.onBuka}
            aria-label="Filter"
            aria-pressed={Boolean(filter.aktif)}
            className={`relative ${tombolIkon} ${filter.aktif ? "text-[#0E4E31]" : ""}`}
          >
            <SlidersHorizontal size={22} />
            {filter.aktif && (
              <span
                data-testid={`${testid}-filter-dot`}
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#14633F] ring-2 ring-white"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      )}
      {tambah && (
        <div className={slot}>
          <button
            type="button"
            data-testid={`${testid}-tambah`}
            onClick={tambah.onClick}
            aria-label={tambah.label || "Tambah"}
            title={tambah.label || "Tambah"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B6B52] text-white shadow-[0_6px_16px_-6px_rgba(11,107,82,0.6)] transition-transform active:scale-95"
          >
            <Plus size={22} strokeWidth={2.4} />
          </button>
        </div>
      )}
      {halaman && (
        <div className="flex min-w-0 flex-[1.6] items-center justify-center gap-0.5" data-testid={`${testid}-halaman`}>
          <button
            type="button"
            data-testid={`${testid}-halaman-prev`}
            onClick={halaman.onPrev}
            disabled={halaman.page <= 1}
            aria-label="Halaman sebelumnya"
            className={`${tombolIkon} disabled:opacity-30`}
          >
            <ChevronLeft size={22} />
          </button>
          <span className="min-w-10 text-center text-xs font-bold tabular-nums text-[#0E4E31]">
            {halaman.page}/{halaman.pageCount}
          </span>
          <button
            type="button"
            data-testid={`${testid}-halaman-next`}
            onClick={halaman.onNext}
            disabled={halaman.page >= halaman.pageCount}
            aria-label="Halaman berikutnya"
            className={`${tombolIkon} disabled:opacity-30`}
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}
      {tengah && (
        <div className={slot}>
          <button
            type="button"
            data-testid={`${testid}-tengah`}
            onClick={tengah.onClick}
            aria-label={tengah.label || "Aksi utama"}
            title={tengah.label || "Aksi utama"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#14633F] text-white shadow-[0_6px_16px_-6px_rgba(11,107,82,0.6)] transition-transform active:scale-95"
          >
            {tengah.icon ? <tengah.icon size={22} strokeWidth={2.2} /> : <Plus size={22} />}
          </button>
        </div>
      )}
      {bagikan && (
        <div className={slot}>
          <button
            type="button"
            data-testid={`${testid}-bagikan`}
            onClick={bagikan.onClick}
            aria-label={bagikan.label || "Bagikan"}
            className={tombolIkon}
          >
            <Share2 size={22} />
          </button>
        </div>
      )}
      {aksi && (
        <div className={slot}>
          <button
            type="button"
            data-testid={`${testid}-aksi`}
            onClick={aksi.onClick}
            aria-label={aksi.label || "Aksi lainnya"}
            className={tombolIkon}
          >
            <MoreVertical size={22} />
          </button>
        </div>
      )}
    </>
  );

  // Pil berisi 1-2 slot tidak perlu melebar penuh: batasi ±220px dan tetap di tengah.
  const jumlahSlot = [cari, filter, tambah, halaman, tengah, bagikan, aksi].filter(Boolean).length;
  const pilSempit = jumlahSlot <= 2 && !cariTerbuka && !modePilih;

  const bar = (
    <div
      ref={barRef}
      className="pointer-events-none fixed inset-x-0 z-30 px-4 lg:hidden"
      style={{
        bottom: `calc(var(--ek-nav-total, 6.5rem) + 0.5rem + env(safe-area-inset-bottom))`,
        display: keyboard ? "none" : undefined,
      }}
      data-testid={testid}
    >
      <div
        className={`pointer-events-auto mx-auto flex h-[52px] items-center gap-0.5 rounded-full border border-[#E7E3D8] bg-white/95 px-1 shadow-[0_4px_16px_rgba(20,32,26,0.10)] backdrop-blur ${
          pilSempit ? "max-w-[220px]" : "w-full max-w-lg"
        }`}
      >
        {isi}
      </div>
    </div>
  );

  if (typeof document === "undefined" || !document.body) return bar;
  return createPortal(bar, document.body);
}

/**
 * Jendela filter bersama untuk bar melayang.
 * Tombol "Atur ulang" dan "Terapkan"; isi filter diserahkan lewat children.
 */
export function FilterBarModal({ open, onClose, onReset, onApply, testid = "filter-bar", children }) {
  if (!open) return null;
  return (
    <Modal
      onClose={onClose}
      title="Filter"
      testid={testid}
      size="sedang"
      centerOnMobile
      bodyClassName="p-4"
      footer={(
        <div className="flex gap-2">
          <button
            type="button"
            data-testid={`${testid}-reset`}
            onClick={onReset}
            className="h-11 flex-1 rounded-xl border border-[#E7E3D8] bg-white text-sm font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]"
          >
            Atur ulang
          </button>
          <button
            type="button"
            data-testid={`${testid}-apply`}
            onClick={onApply}
            className="h-11 flex-1 rounded-xl bg-[#14633F] text-sm font-semibold text-white hover:bg-[#0E4E31]"
          >
            Terapkan
          </button>
        </div>
      )}
    >
      {children}
    </Modal>
  );
}
