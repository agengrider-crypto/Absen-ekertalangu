// Modal bersama — satu pola untuk SEMUA dialog/popup di aplikasi.
// Desktop: tengah layar, maks 960px, maks 90vh, sudut 24px.
// HP (<640px): bottom sheet, lebar penuh, sudut atas membulat, maks 90vh.
// Header tetap di atas, isi bisa digulir, footer tetap terlihat.
import { useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const FOCUSABLE = [
  "a[href]", "button:not([disabled])", "input:not([disabled])",
  "select:not([disabled])", "textarea:not([disabled])", "[tabindex]:not([tabindex='-1'])",
].join(",");

export default function Modal({
  open = true,
  onClose,
  title,
  subtitle,
  children,
  footer,
  testid = "modal",
  maxWidth = 960,
  zIndex = 60,
  hideClose = false,
  closeTestId,
  header,
  bodyClassName = "",
  className = "",
  maxHeight = "90vh",
  mobileInset = false,
  size = null,
  centerOnMobile = false,
  overlayClassName = "",
  compactHeader = false,
  fullScreenMobile = false,
}) {
  const panelRef = useRef(null);
  const restoreRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const close = useCallback(() => closeRef.current?.(), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      const nodes = panelRef.current?.querySelectorAll(FOCUSABLE);
      if (!nodes || nodes.length === 0) return;
      const list = Array.from(nodes).filter((n) => n.offsetParent !== null);
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);

    const prevOverflow = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    restoreRef.current = document.activeElement;
    // Fokus awal HANYA sekali saat dialog dibuka. Jangan bergantung pada
    // fungsi/prop yang berubah tiap render agar mengetik tidak memindahkan fokus.
    const t = setTimeout(() => {
      const target = panelRef.current?.querySelector(FOCUSABLE);
      (target || panelRef.current)?.focus?.();
    }, 30);

    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPadding;
      clearTimeout(t);
      restoreRef.current?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  // Opsi ukuran bernama (tanpa mengubah perilaku jendela yang sudah ada).
  const UKURAN = { kecil: 380, sedang: 480, besar: 720 };
  const lebar = size && UKURAN[size] ? UKURAN[size] : maxWidth;
  // Posisi: kartu tengah di HP (bukan bottom sheet) bila diminta.
  const tengahHp = centerOnMobile || mobileInset;

  const content = (
    <div
      className={`fixed inset-0 flex justify-center ${
        fullScreenMobile
          ? "items-stretch p-0 sm:items-center sm:p-4"
          : tengahHp ? "items-center p-4 sm:p-6" : "items-end sm:items-center sm:p-4"
      } ${overlayClassName}`}
      style={{ zIndex }}
      data-testid={`${testid}-overlay`}
    >
      <button
        type="button"
        aria-label="Tutup"
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 cursor-default"
        style={{ backgroundColor: "rgba(17,17,17,0.55)" }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? `${testid}-title` : undefined}
        tabIndex={-1}
        data-testid={testid}
        className={`relative flex w-full flex-col overflow-hidden bg-white shadow-[0_24px_64px_-16px_rgba(17,17,17,0.35)] outline-none ${
          fullScreenMobile
            ? "rounded-none sm:rounded-[24px]"
            : tengahHp ? "rounded-[24px]" : "rounded-t-[24px] sm:rounded-[24px]"
        } ${className}`}
        style={{
          maxWidth: `min(${lebar}px, 100%)`,
          maxHeight: fullScreenMobile ? undefined : maxHeight,
          height: fullScreenMobile ? "100%" : undefined,
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {!tengahHp && (
          <div className="mx-auto mt-2 h-1.5 w-11 shrink-0 rounded-full bg-[#E7E3D8] sm:hidden" aria-hidden="true" />
        )}

        {header ? (
          <div className="shrink-0 border-b border-[#E7E3D8] bg-white">{header}</div>
        ) : (title || !hideClose) && (
          <header className={`flex shrink-0 items-start justify-between gap-3 border-b border-[#E7E3D8] px-5 ${compactHeader ? "pb-1.5 pt-1.5" : "pb-3 pt-3"}`}>
            <div className="min-w-0">
              {title && (
                <h2 id={`${testid}-title`} className={`font-heading font-bold leading-tight text-[#14201A] ${compactHeader ? "text-sm" : "text-base"}`}>
                  {title}
                </h2>
              )}
              {subtitle && <p className="mt-0.5 truncate text-[13px] text-[#5F6B63]">{subtitle}</p>}
            </div>
            {!hideClose && (
              <button
                type="button"
                data-testid={closeTestId || `${testid}-close`}
                onClick={close}
                aria-label="Tutup"
                className={`flex shrink-0 items-center justify-center rounded-xl text-[#5F6B63] transition-colors hover:bg-[#F0EEE6] ${compactHeader ? "h-9 w-9" : "h-11 w-11"}`}
              >
                <X size={20} />
              </button>
            )}
          </header>
        )}

        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${/(^|\s)p-/.test(bodyClassName) ? "" : "px-5 py-4"} ${bodyClassName}`}>
          {children}
        </div>

        {footer && (
          <footer className="shrink-0 border-t border-[#E7E3D8] bg-white px-5 py-3">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined" || !document.body) return content;
  return createPortal(content, document.body);
}
