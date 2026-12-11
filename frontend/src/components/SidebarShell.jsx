// Kerangka sidebar bersama untuk area berpane (admin, pengurus, peserta).
// Diekstrak dari AdminLayout agar area peserta di layar lebar memakai gaya,
// ikon, dan perilaku yang sama TANPA menduplikasi markup.
// Tampilan admin/pengurus tidak berubah: semua kelas dan struktur identik.
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { K1Mark, K1Wordmark } from "@/components/Logo";

/** Satu tombol menu sidebar (desktop) atau petak menu (sheet HP). */
export function SidebarNavButton({ item, active, onNav, collapsed, mobile = false, testId }) {
  const Icon = item.icon;
  const on = active === item.key;
  const activeClass = mobile
    ? (on ? "text-[#0E4E31] font-semibold" : "text-[#14201A] hover:bg-[#F6F4EE]")
    : (on ? "bg-[#E3F3EA] text-[#0E4E31] font-semibold" : "text-[#14201A] hover:bg-[#F0EEE6] hover:text-[#0E4E31]");
  // Ukuran petak menu HP memakai piksel tetap (bukan rem/em) agar tidak ikut
  // membesar saat halaman di-zoom atau ukuran font sistem berubah.
  const mobileStyle = mobile
    ? { minHeight: 0, padding: "4px 2px", gap: 4, fontSize: 11, lineHeight: 1.2 }
    : undefined;
  return (
    <button
      data-testid={testId || `nav-${item.key}`}
      type="button"
      disabled={item.comingSoon}
      onClick={() => { if (!item.comingSoon) onNav(item.key); }}
      title={collapsed ? `${item.label}${item.comingSoon ? " — Segera hadir" : ""}` : undefined}
      aria-label={`${item.label}${item.comingSoon ? ", segera hadir" : ""}`}
      aria-current={on ? "page" : undefined}
      aria-disabled={item.comingSoon || undefined}
      style={mobileStyle}
      className={`w-full ${
        mobile
          ? "flex flex-col items-center justify-start text-center"
          : `flex items-center ${collapsed ? "justify-center px-0" : "gap-2.5 px-3"} h-9 text-sm`
      } rounded-lg font-medium transition-colors ${item.comingSoon ? "cursor-not-allowed text-[#5F6B63]" : activeClass}`}
    >
      {mobile ? (
        <span
          style={{ width: 42, height: 42, borderRadius: 14 }}
          className={`flex shrink-0 items-center justify-center ${on ? "bg-[#14633F] text-white" : "bg-[#F0EEE6] text-[#14201A]"}`}
        >
          <Icon size={21} />
        </span>
      ) : <Icon size={18} className={`shrink-0 ${on ? "text-[#14633F]" : "text-[#14201A]"}`} />}
      {(!collapsed || mobile) && (
        <span
          style={mobile ? { width: "100%", lineHeight: 1.2 } : undefined}
          className={mobile ? "flex flex-col items-center justify-start break-words" : "min-w-0 flex-1 text-left"}
        >
          <span className="inline-flex items-center" style={mobile ? { gap: 3 } : { gap: 6 }}>
            {item.label}
            {item.badge && (
              <span
                style={mobile ? { fontSize: 9, padding: "1px 4px", lineHeight: 1.2 } : undefined}
                className={`rounded-full bg-[#E3F3EA] font-bold text-[#0E4E31] ${mobile ? "" : "px-1.5 py-0.5 text-[10px]"}`}
              >
                {item.badge}
              </span>
            )}
          </span>
          {item.comingSoon && <span className="text-xs font-semibold text-[#5F6B63]">Segera hadir</span>}
        </span>
      )}
    </button>
  );
}

/**
 * Isi sidebar: kepala (logo + tombol lipat), daftar menu, dan tombol keluar.
 *
 * @param {Array} menu        daftar menu (boleh bergrup: {group,label,items})
 * @param {string} panelLabel teks kecil di bawah wordmark ("Panel Admin", dst.)
 * @param {Function} testIdFor (item) => test id khusus, opsional
 */
export function SidebarShell({
  active, onNav, onLogout, menu, collapsed, onToggleCollapse, onClose,
  mobile = false, panelLabel = "Panel Admin", testIdFor,
  collapseTestId, closeTestId, logoutTestId,
}) {
  return (
    <div className="flex flex-col h-full">
      {mobile ? (
        <div className="relative shrink-0 border-b border-[#E7E3D8] px-4 pb-4 pt-3">
          <div className="mx-auto mb-2 h-1 w-12 rounded-full bg-[#D9D4C5]" />
          <h2 id="admin-mobile-menu-title" className="text-center text-lg font-bold text-[#14201A]">Semua Menu</h2>
          <button
            data-testid={closeTestId}
            onClick={onClose}
            aria-label="Tutup menu"
            className="absolute right-3 top-5 flex h-10 w-10 items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6]"
          >
            <X size={20} />
          </button>
        </div>
      ) : (
        <div className={`px-3 py-3 flex items-center ${collapsed ? "justify-center" : "justify-between"} gap-2.5 border-b border-[#E7E3D8]`}>
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <K1Mark size={40} variant="light" />
              <div className="leading-tight min-w-0">
                <K1Wordmark size="text-base" />
                <div className="text-[#5F6B63] text-xs">{panelLabel}</div>
              </div>
            </div>
          )}
          <button
            data-testid={collapseTestId}
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
            title={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
            className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6]"
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
        </div>
      )}
      <nav className={`${mobile ? "" : "min-h-0"} flex-1 ${mobile ? "px-4" : collapsed ? "px-2" : "px-2.5"} ${mobile ? "py-4" : "py-2"} overflow-y-auto`}>
        {menu.map((m) => {
          if (!m.items) {
            return (
              <div key={m.key} className={mobile ? "grid grid-cols-4" : ""}
                style={mobile ? { columnGap: 4, rowGap: 8 } : undefined}>
                <SidebarNavButton item={m} active={active} onNav={onNav} collapsed={collapsed}
                  mobile={mobile} testId={testIdFor?.(m)} />
              </div>
            );
          }
          return (
            <div key={m.group} className={mobile ? "" : "pt-2.5"}
              style={mobile ? { paddingTop: 12, paddingBottom: 6 } : undefined}>
              {!collapsed && (
                m.kategori ? (
                  <div className={`pb-1 text-[12.5px] font-medium text-[#5F6B63] ${mobile ? "px-1" : "px-3"}`}
                    style={mobile ? { fontSize: 10.5, lineHeight: 1.2, paddingBottom: 4 } : undefined}>
                    {m.label}
                  </div>
                ) : (
                  <div className={`pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#5F6B63] ${mobile ? "px-1" : "px-3"}`}
                    style={mobile ? { fontSize: 10.5, lineHeight: 1.2, paddingBottom: 4 } : undefined}>
                    {m.label}
                  </div>
                )
              )}
              {collapsed && m.kategori && (
                <div className="mx-2 mb-1.5 border-t border-[#E7E3D8]" aria-hidden="true" />
              )}
              <div className={mobile ? "grid grid-cols-4" : "space-y-0.5"}
                style={mobile ? { columnGap: 4, rowGap: 8 } : undefined}>
                {m.items.map((i) => (
                  <SidebarNavButton key={i.key} item={i} active={active} onNav={onNav}
                    collapsed={collapsed} mobile={mobile} testId={testIdFor?.(i)} />
                ))}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="p-2 border-t border-[#E7E3D8]">
        <button
          data-testid={logoutTestId}
          onClick={onLogout}
          title={collapsed ? "Keluar" : undefined}
          aria-label="Keluar"
          className={`w-full flex items-center ${mobile ? "gap-3 px-4" : collapsed ? "justify-center px-0" : "gap-2.5 px-3"} h-9 rounded-lg text-[#14201A] hover:bg-[#F0EEE6] hover:text-[#A32A2A] font-medium text-sm transition-colors`}
        >
          <LogOut size={18} /> {!collapsed && "Keluar"}
        </button>
      </div>
    </div>
  );
}
