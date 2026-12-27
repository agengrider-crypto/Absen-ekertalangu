// Komponen visual kecil khusus area admin/pengurus (restyle 27 Des 2026).
// Hanya tampilan: tab garis bawah, judul halaman, dan kelas bersama.

/** Tab garis bawah: tab aktif hijau tebal, bukan tombol kotak. */
export function TabsGaris({ tabs, value, onChange, className = "" }) {
  return (
    <div
      className={`flex gap-5 overflow-x-auto border-b border-[#ECEAE4] ${className}`}
      role="tablist"
      style={{ scrollbarWidth: "none" }}
    >
      {tabs.map((t) => {
        const on = value === t.key;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on}
            data-testid={t.testid}
            onClick={() => onChange(t.key)}
            className={`-mb-px inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-0.5 text-[15px] transition-colors ${
              on
                ? "border-[#0f6e56] font-bold text-[#0f6e56]"
                : "border-transparent font-medium text-[#6B776F] hover:text-[#14201A]"
            }`}
          >
            {t.icon}
            {t.label}
            {t.count !== undefined && (
              <span className={`text-xs font-semibold ${on ? "text-[#0f6e56]" : "text-[#8A948D]"}`}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Judul halaman satu baris + deskripsi singkat abu di bawahnya. */
export function JudulHalaman({ title, desc, aksi, testid }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1
          className="font-heading text-[26px] font-bold leading-tight tracking-tight text-[#14201A] sm:text-[30px]"
          data-testid={testid}
        >
          {title}
        </h1>
        {desc && <p className="mt-1 text-sm text-[#6B776F]">{desc}</p>}
      </div>
      {aksi}
    </div>
  );
}

/** Tombol kembali untuk sub-halaman (mis. Pengaturan > Sistem). */
export function TombolKembali({ onClick, label = "Kembali" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-[#0f6e56] transition-colors hover:bg-[#EAF4EF] hover:px-2"
    >
      <span aria-hidden="true">‹</span> {label}
    </button>
  );
}

/** Kelas baris daftar tanpa kotak: garis tipis, avatar bulat, nama tebal. */
export const BARIS_DAFTAR =
  "flex w-full items-center gap-3 border-b border-[#F0EEE8] px-1 py-3.5 text-left transition-colors last:border-b-0 hover:bg-[#FAFAF7]";

/** Kelas ikon bulat baris daftar. */
export const IKON_BULAT =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F2F1EC] text-[#3E4A44]";

/** Kelas kolom pencarian bulat abu muda tanpa garis tebal. */
export const CARI_BULAT =
  "h-11 w-full rounded-full border-0 bg-[#F3F2ED] pl-10 pr-4 text-[15px] text-[#14201A] outline-none placeholder:text-[#8A948D] focus:bg-[#EEEDE7]";
