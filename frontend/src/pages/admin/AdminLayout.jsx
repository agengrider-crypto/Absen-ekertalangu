// Navigasi Admin/Pengurus: sidebar desktop dan bottom-sheet ponsel.
// Restyle 27 Des 2026: 11 menu bergrup, latar putih bersih, halaman lama digabung
// sebagai tab (Rekap, Bantuan, Pengaturan) dan route/tab lama tetap dialihkan.
import { useState, useRef, useEffect, useMemo, lazy, Suspense } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarDays, ShieldCheck, LogOut, MessagesSquare,
  UserCog, Layers, MonitorSmartphone, ClipboardList, HeartHandshake, LifeBuoy, QrCode,
  BarChart3, LayoutGrid, Home, Link2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { K1Mark } from "@/components/Logo";
import { SidebarShell } from "@/components/SidebarShell";
import ProfileMenu, { RoleSwitchButton } from "@/components/ProfileMenu";
import { ADMIN_SIDEBAR } from "@/constants/testIds";
import useAnimatedPresence from "@/hooks/useAnimatedPresence";
import NotificationBell from "@/components/NotificationBell";
import PageTrail from "@/components/PageTrail";
import InstallAppButton from "@/components/InstallAppButton";
import UpdateModal from "@/components/UpdateModal";
import AnnouncementPopupHost from "@/components/AnnouncementPopupHost";
import DemoBanner from "@/components/DemoBanner";
import ErrorBoundary from "@/components/ErrorBoundary";

// Setiap halaman dimuat saat dibuka (code splitting) agar muat awal ringan.
const DashboardView = lazy(() => import("./DashboardView"));
const Peserta = lazy(() => import("./Peserta"));
const KartuNamaView = lazy(() => import("./KartuNamaView"));
const PesertaBulkView = lazy(() => import("./PesertaBulkView"));
const PesertaDuplikat = lazy(() => import("./PesertaDuplikat"));
const KegiatanView = lazy(() => import("./KegiatanView"));
const MejaPresensiView = lazy(() => import("./MejaPresensiView"));
const MusyawarahView = lazy(() => import("./MusyawarahView"));
const PengumumanView = lazy(() => import("./PengumumanView"));
const RuangTeduhView = lazy(() => import("./RuangTeduhView"));
const PendataanView = lazy(() => import("./PendataanView"));
const RekapView = lazy(() => import("./RekapView"));
const BantuanAdminView = lazy(() => import("./BantuanAdminView"));
const PengaturanView = lazy(() => import("./PengaturanView"));
const PenjagaAbsen = lazy(() => import("@/pages/peserta/PenjagaAbsen"));
const ProfilTab = lazy(() => import("@/pages/peserta/ProfilTab"));
const KartuAnggotaPage = lazy(() => import("@/pages/peserta/KartuAnggotaPage"));

/** Indikator muat sederhana untuk panel menu. */
function PanelLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center" role="status">
      <span className="text-sm text-[#6B776F]">Memuat…</span>
    </div>
  );
}

// 11 menu admin/pengurus (bergrup).
const MENU = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "pengurus"] },
  {
    group: "grup-peserta", label: "Peserta", roles: ["admin", "pengurus"],
    items: [
      { key: "peserta", label: "User", icon: UserCog, roles: ["admin", "pengurus"] },
      { key: "kartu-nama", label: "Kartu Nama", icon: QrCode, roles: ["admin", "pengurus"] },
      { key: "pendataan", label: "Pendataan", icon: Link2, roles: ["admin", "pengurus"] },
    ],
  },
  {
    group: "grup-kegiatan", label: "Kegiatan", roles: ["admin", "pengurus"],
    items: [
      { key: "kegiatan", label: "Kegiatan", icon: CalendarDays, roles: ["admin", "pengurus"] },
      { key: "meja-presensi", label: "Meja presensi", icon: MonitorSmartphone, roles: ["admin", "pengurus"] },
      { key: "musyawarah", label: "Musyawarah", icon: MessagesSquare, roles: ["admin", "pengurus"] },
    ],
  },
  {
    group: "grup-laporan", label: "Laporan", roles: ["admin", "pengurus"],
    items: [
      { key: "rekap", label: "Rekap", icon: BarChart3, roles: ["admin", "pengurus"] },
      { key: "pengaduan", label: "Laporan masuk", icon: HeartHandshake, roles: ["admin", "pengurus"] },
    ],
  },
  {
    group: "grup-lainnya", label: "Lainnya", roles: ["admin", "pengurus"],
    items: [
      { key: "bantuan", label: "Bantuan", icon: LifeBuoy, roles: ["admin", "pengurus"] },
      { key: "pengaturan", label: "Pengaturan", icon: ShieldCheck, roles: ["admin", "pengurus"] },
    ],
  },
];

// Halaman yang tidak lagi tampil di sidebar tetapi tetap bisa dibuka (tautan lama).
const HIDDEN_KEYS = ["pengumuman", "peserta-bulk", "peserta-duplikat", "penjaga-absensi"];

function buildMenu(role) {
  return MENU
    .filter((m) => m.roles.includes(role))
    .map((m) => (m.items ? { ...m, items: m.items.filter((i) => i.roles.includes(role)) } : m))
    .filter((m) => !m.items || m.items.length > 0);
}

// Alamat/tab lama → lokasi baru (tidak ada tautan mati).
function resolveKey(key) {
  switch (key) {
    case "rekap-harian": return { key: "rekap", rekapTab: "harian" };
    case "rekap-bulanan": return { key: "rekap", rekapTab: "bulanan" };
    case "laporan-peserta": return { key: "rekap", rekapTab: "peserta" };
    case "tutorial-video": return { key: "bantuan", bantuanTab: "tutorial" };
    case "pemeliharaan": return { key: "pengaturan", pengaturanSub: "sistem", sistemTab: "pemeliharaan" };
    case "periksa-aplikasi": return { key: "pengaturan", pengaturanSub: "sistem", sistemTab: "periksa" };
    case "cadangan": return { key: "pengaturan", pengaturanSub: "sistem", sistemTab: "cadangan" };
    case "pantau-login": return { key: "pengaturan", pengaturanSub: "aktivitas", aktivitasTab: "login" };
    case "log": return { key: "pengaturan", pengaturanSub: "aktivitas", aktivitasTab: "log" };
    case "hakakses": return { key: "pengaturan", pengaturanSub: "hakakses" };
    case "cara-pakai": return { key: "pengaturan", pengaturanSub: "cara-pakai" };
    case "kelompok": return { key: "pengaturan", pengaturanSub: "kelompok" };
    case "pendaftaran-aktif":
    case "pendaftaran-rekap":
    case "pendaftaran-arsip":
    case "pendaftaran": return { key: "kegiatan", kegiatanTab: "pendaftaran" };
    case "kalender": return { key: "kegiatan", kegiatanTab: "kalender" };
    case "scan-presensi": return { key: "meja-presensi" };
    default: return { key };
  }
}

/** Label jejak halaman per menu. */
const TRAIL_LABEL = {
  dashboard: "Dashboard",
  peserta: "User",
  "kartu-nama": "Kartu Nama",
  "peserta-bulk": "Bulk data",
  "peserta-duplikat": "Cek duplikat",
  pendataan: "Pendataan",
  kegiatan: "Kegiatan",
  "meja-presensi": "Meja presensi",
  "penjaga-absensi": "Penjaga absensi",
  pengumuman: "Pengumuman",
  musyawarah: "Musyawarah",
  rekap: "Rekap",
  pengaduan: "Laporan masuk",
  bantuan: "Bantuan",
  pengaturan: "Pengaturan",
};

/** Menu induk untuk jejak tiga tingkat (mis. User / Bulk data). */
const TRAIL_PARENT = {
  "peserta-bulk": "peserta",
  "peserta-duplikat": "peserta",
  pengumuman: "dashboard",
  "penjaga-absensi": "kegiatan",
};

const GROUP_LABEL = Object.fromEntries(
  MENU.filter((m) => m.group).map((m) => [m.group, m.label]),
);

/** Test id tombol menu admin/pengurus. */
function adminTestId(item) {
  if (item.key === "laporan-peserta") return ADMIN_SIDEBAR.participantReport;
  if (item.key === "kartu-nama") return ADMIN_SIDEBAR.nameTags;
  return `nav-${item.key}`;
}

/** Baca ?tab= lama/baru menjadi keadaan awal halaman. */
function bacaLokasi(location, alamatLamaKalender) {
  const base = {
    active: "dashboard", rekapTab: "harian", bantuanTab: "tutorial",
    pengaturanSub: null, sistemTab: "pemeliharaan", aktivitasTab: "login", kegiatanTab: null,
  };
  const params = new URLSearchParams(location.search);
  if (params.has("laporanPesertaId")) return { ...base, active: "rekap", rekapTab: "peserta" };
  const tab = params.get("tab");
  if (alamatLamaKalender || tab === "kalender") return { ...base, active: "kegiatan", kegiatanTab: "kalender" };
  if (!tab) return base;
  if (tab === "bantuan") return { ...base, active: "bantuan", bantuanTab: "tanya" };
  const r = resolveKey(tab);
  return {
    ...base,
    active: r.key,
    rekapTab: r.rekapTab || base.rekapTab,
    bantuanTab: r.bantuanTab || base.bantuanTab,
    pengaturanSub: r.pengaturanSub !== undefined ? r.pengaturanSub : base.pengaturanSub,
    sistemTab: r.sistemTab || base.sistemTab,
    aktivitasTab: r.aktivitasTab || base.aktivitasTab,
    kegiatanTab: r.kegiatanTab || base.kegiatanTab,
  };
}

function MobileBottomNav({ active, menuOpen, onNavigate, onOpenMenu, tersembunyi = false,
                          penjagaAktif = false, role = "admin" }) {
  const sections = {
    dashboard: ["dashboard", "pengumuman"],
    peserta: ["peserta", "kartu-nama", "peserta-bulk", "peserta-duplikat", "pendataan"],
    kegiatan: ["kegiatan", "meja-presensi", "penjaga-absensi", "musyawarah"],
    rekap: ["rekap", "pengaduan"],
    lainnya: ["bantuan", "pengaturan"],
  };
  const activeSection = Object.keys(sections).find((key) => sections[key].includes(active));
  const tampilPenjaga = role === "pengurus" && penjagaAktif;
  const items = [
    { key: "dashboard", label: "Beranda", icon: Home, action: () => onNavigate("dashboard") },
    { key: "peserta", label: "Peserta", icon: Users, action: () => onNavigate("peserta") },
    { key: "kegiatan", label: "Kegiatan", icon: CalendarDays, action: () => onNavigate("kegiatan") },
    { key: "rekap", label: "Rekap", icon: BarChart3, action: () => onNavigate("rekap-bulanan") },
    ...(tampilPenjaga ? [{
      key: "penjaga-absensi", label: "Penjaga absensi", icon: ClipboardList,
      action: () => onNavigate("penjaga-absensi"), duaBaris: true, titik: true,
    }] : []),
    { key: "menu", label: "Lainnya", icon: LayoutGrid, action: onOpenMenu },
  ];

  return (
    <nav
      aria-label="Navigasi utama"
      data-ek-bottomnav
      style={{ "--ek-nav-total": "4rem" }}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#ECEAE4] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden ${tersembunyi ? "hidden" : ""}`}
    >
      <div className="mx-auto grid h-16 max-w-lg"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.key === "menu" ? menuOpen || !activeSection : activeSection === item.key;
          return (
            <button
              key={item.key}
              type="button"
              data-testid={ADMIN_SIDEBAR.mobileNav[item.key] || `admin-mobile-nav-${item.key}`}
              onClick={item.action}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              aria-expanded={item.key === "menu" ? menuOpen : undefined}
              aria-controls={item.key === "menu" ? "admin-mobile-menu" : undefined}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 font-medium leading-none transition-colors ${
                item.duaBaris ? "text-[9.5px]" : "text-xs"
              } ${isActive ? "text-[#0f6e56]" : "text-[#6B776F] hover:text-[#14201A]"}`}
            >
              <span className="relative flex items-center justify-center">
                <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                {item.titik && (
                  <span className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#0f6e56] ring-2 ring-white" aria-hidden="true" />
                )}
              </span>
              <span className={`w-full text-center ${item.duaBaris ? "leading-[1.15]" : "truncate"}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default function AdminLayout({
  user,
  role = "admin",
  alamatLamaKalender = false,
  specialPage = null,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const [punyaDelegasi, setPunyaDelegasi] = useState(false);
  useEffect(() => {
    let alive = true;
    api.get("/me/delegations")
      .then(({ data }) => { if (alive) setPunyaDelegasi((data || []).length > 0); })
      .catch(() => { if (alive) setPunyaDelegasi(false); });
    return () => { alive = false; };
  }, []);
  const menu = useMemo(() => buildMenu(role), [role]);

  const awalRef = useRef(null);
  if (awalRef.current === null) awalRef.current = bacaLokasi(location, alamatLamaKalender);
  const awal = awalRef.current;
  const [active, setActive] = useState(awal.active);
  const [rekapTab, setRekapTab] = useState(awal.rekapTab);
  const [bantuanTab, setBantuanTab] = useState(awal.bantuanTab);
  const [pengaturanSub, setPengaturanSub] = useState(awal.pengaturanSub);
  const [sistemTab, setSistemTab] = useState(awal.sistemTab);
  const [aktivitasTab, setAktivitasTab] = useState(awal.aktivitasTab);
  const [kegiatanAwalView, setKegiatanAwalView] = useState(awal.kegiatanTab);
  const [drawer, setDrawer] = useState(false);
  const drawerPresent = useAnimatedPresence(drawer);
  const [collapsed, setCollapsed] = useState(false);
  const [addPesertaRequest, setAddPesertaRequest] = useState(0);
  const [addKegiatanRequest, setAddKegiatanRequest] = useState(0);
  const [kegiatanIdToOpen, setKegiatanIdToOpen] = useState(null);
  const [mejaKegiatanId, setMejaKegiatanId] = useState(null);
  const [pesertaIdToOpen, setPesertaIdToOpen] = useState(null);
  const [monthlyRecapFilter, setMonthlyRecapFilter] = useState("semua");
  const [rekapHarianDate, setRekapHarianDate] = useState(null);
  const [kegiatanSubPage, setKegiatanSubPage] = useState(null);
  const [pengumumanAuto, setPengumumanAuto] = useState(false);

  const penjagaSubLayar = active === "penjaga-absensi"
    && Boolean(new URLSearchParams(location.search).get("jaga"))
    && Boolean(new URLSearchParams(location.search).get("layar"));

  const menuKeys = useMemo(
    () => menu.flatMap((m) => (m.items ? m.items.map((i) => i.key) : [m.key])),
    [menu],
  );
  const allKeys = useMemo(() => [...menuKeys, ...HIDDEN_KEYS], [menuKeys]);
  const bolehBuka = (key) => allKeys.includes(key) && (key !== "penjaga-absensi" || role === "pengurus");

  const terapkan = (r, { filter = "semua", dariUrl = false } = {}) => {
    const target = r.key === "bantuan" && dariUrl ? "bantuan" : r.key;
    if (!bolehBuka(target)) return false;
    if (r.rekapTab) setRekapTab(r.rekapTab);
    if (r.bantuanTab) setBantuanTab(r.bantuanTab);
    else if (dariUrl && target === "bantuan") setBantuanTab("tanya");
    if (r.pengaturanSub !== undefined) setPengaturanSub(r.pengaturanSub);
    if (r.sistemTab) setSistemTab(r.sistemTab);
    if (r.aktivitasTab) setAktivitasTab(r.aktivitasTab);
    if (r.kegiatanTab) setKegiatanAwalView(r.kegiatanTab);
    if (target === "pengaturan" && r.pengaturanSub === undefined && !dariUrl) setPengaturanSub(null);
    if (target === "kegiatan" && !r.kegiatanTab) setKegiatanAwalView(null);
    if (target === "dashboard") setPengumumanAuto(false);
    if (filter && filter !== "semua") setMonthlyRecapFilter(filter);
    setActive(target);
    return true;
  };

  // Dukung navigasi dari luar (mis. tombol "Coba Sekarang" di Update Terbaru)
  // lewat query `?tab=<key>` — termasuk nama tab lama (dialihkan ke lokasi baru).
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const announcementActivityId = params.get("announcementKegiatanId");
    const tab = params.get("tab");
    if (announcementActivityId) {
      setKegiatanIdToOpen(announcementActivityId);
      setActive("kegiatan");
      params.delete("announcementKegiatanId");
    }
    if (!tab) return;
    terapkan(resolveKey(tab), { dariUrl: true });
    params.delete("tab");
    const qs = params.toString();
    navigate(`${location.pathname}${qs ? `?${qs}` : ""}`, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  const go = (key, filter = "semua") => {
    if (specialPage) {
      setDrawer(false);
      navigate(`/area/${role}?tab=${encodeURIComponent(key)}`);
      return;
    }
    if (key === "rekap-bulanan") setMonthlyRecapFilter(filter);
    if (key === "rekap-harian") setRekapHarianDate(null);
    if (key === "pengumuman") setPengumumanAuto(false);
    if (!terapkan(resolveKey(key), { filter })) return;
    setDrawer(false);
  };

  const navigateAnnouncement = (destination) => {
    if (destination && typeof destination === "object" && destination.kegiatan_id) {
      if (specialPage) {
        navigate(`/area/${role}?tab=kegiatan&announcementKegiatanId=${encodeURIComponent(destination.kegiatan_id)}`);
        return;
      }
      setKegiatanIdToOpen(destination.kegiatan_id);
      go("kegiatan");
      return;
    }
    go(destination === "beranda" ? "dashboard" : destination);
  };

  /** Rute halaman (mis. "/area/admin/kalender") → kunci menu. */
  const goRute = (rute) => {
    const key = String(rute || "").replace(/^\/area\/(admin|pengurus)\/?/, "").replace(/\/+$/, "");
    if (key === "profil" || key === "kartu-anggota") {
      navigate(`/area/${role}/${key}`);
      return;
    }
    go(key || "dashboard");
  };

  const doLogout = async () => {
    await logout();
    navigate("/login");
  };

  const trailItems = (() => {
    if (specialPage === "profil") return [{ label: "Profil saya" }];
    if (specialPage === "kartu-anggota") return [{ label: "Kartu anggota" }];
    const label = TRAIL_LABEL[active] || "Dashboard";
    const parentKey = TRAIL_PARENT[active];
    const parentLabel = parentKey ? (GROUP_LABEL[parentKey] || TRAIL_LABEL[parentKey]) : null;
    const parentClickable = parentKey && !GROUP_LABEL[parentKey];
    const base = parentLabel
      ? [{ label: parentLabel, ...(parentClickable ? { onClick: () => go(parentKey) } : {}) }, { label }]
      : [{ label }];
    if (active === "kegiatan" && kegiatanSubPage) return [...base, { label: kegiatanSubPage }];
    return base;
  })();

  return (
    <div className="min-h-screen bg-white text-[#14201A]">
      <UpdateModal onNavigate={goRute} user={user} role={role} />
      <AnnouncementPopupHost user={user} role={role} onNavigate={navigateAnnouncement} />

      {/* Sidebar desktop */}
      <aside className={`hidden lg:flex fixed inset-y-0 left-0 ${collapsed ? "w-[76px]" : "w-[268px]"} bg-white border-r border-[#ECEAE4] flex-col z-30 transition-[width] duration-200`}>
        <SidebarShell
          active={specialPage ? null : active} onNav={go} onLogout={doLogout} menu={menu}
          collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)}
          panelLabel={role === "pengurus" ? "Panel Pengurus" : "Panel Admin"}
          testIdFor={adminTestId}
          collapseTestId={ADMIN_SIDEBAR.collapseButton}
          logoutTestId="button-logout"
        />
      </aside>

      {/* Drawer menu ponsel */}
      {drawerPresent && (
        <div className={`lg:hidden fixed inset-0 z-50 flex items-end ${drawer ? "" : "pointer-events-none"}`} data-testid="admin-mobile-menu-overlay" data-state={drawer ? "open" : "closed"} aria-hidden={!drawer} inert={!drawer}>
          <button
            type="button"
            data-testid={ADMIN_SIDEBAR.overlayBackdrop}
            aria-label="Tutup menu"
            disabled={!drawer}
            onClick={() => setDrawer(false)}
            data-state={drawer ? "open" : "closed"}
            className="app-animated-backdrop absolute inset-0 bg-[rgba(20,32,26,0.45)]"
          />
          <aside
            id="admin-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Semua Menu"
            aria-labelledby="admin-mobile-menu-title"
            data-state={drawer ? "open" : "closed"}
            className="app-animated-panel relative flex h-[86dvh] max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl"
          >
            <SidebarShell
              active={active} onNav={go} onLogout={doLogout} menu={menu}
              collapsed={false} onToggleCollapse={() => {}} onClose={() => setDrawer(false)}
              mobile panelLabel={role === "pengurus" ? "Panel Pengurus" : "Panel Admin"}
              testIdFor={adminTestId}
              closeTestId={ADMIN_SIDEBAR.closeButton}
              logoutTestId="button-logout"
            />
          </aside>
        </div>
      )}

      <div className={collapsed ? "lg:pl-[76px]" : "lg:pl-[268px]"}>
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-[#F0EEE8] bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#EAF4EF] p-1 lg:hidden">
                <K1Mark size={28} variant="light" />
              </span>
              <span className="hidden min-w-0 lg:block">
                <PageTrail items={trailItems} />
              </span>
              <span className="min-w-0 lg:hidden">
                <PageTrail items={trailItems} compact />
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <InstallAppButton />
              <RoleSwitchButton role={role} />
              <NotificationBell onNavigate={(target) => {
                const map = {
                  kegiatan: "kegiatan", pengumuman: "pengumuman",
                  musyawarah: "musyawarah", pengaduan: "pengaduan",
                };
                go(map[target] || "dashboard");
              }} />
              <ProfileMenu role={role} hideSwitch />
            </div>
          </div>
        </header>

        <main
          className="mx-auto max-w-5xl px-4 pt-7 sm:px-8 sm:pt-10 lg:pb-12"
          style={{ paddingBottom: "calc(64px + 52px + 12px + 16px + env(safe-area-inset-bottom))" }}
        >
          <DemoBanner />
          <ErrorBoundary resetKey={`${active}-${pengaturanSub || ""}-${specialPage || ""}`}>
            <Suspense fallback={<PanelLoading />}>
              <div key={`${active}-${pengaturanSub || ""}-${specialPage || ""}`} className="admin-masuk">
                {specialPage === "profil" && (
                  <ProfilTab user={user} cardPath={`/area/${role}/kartu-anggota`} />
                )}
                {specialPage === "kartu-anggota" && (
                  <KartuAnggotaPage profilePath={`/area/${role}/profil`} />
                )}

                {!specialPage && active === "dashboard" && (
                  <DashboardView
                    user={user}
                    onGoto={go}
                    role={role}
                    onAddPeserta={() => {
                      setActive("peserta");
                      setAddPesertaRequest((request) => request + 1);
                    }}
                    onAddKegiatan={() => {
                      setActive("kegiatan");
                      setAddKegiatanRequest((request) => request + 1);
                    }}
                    onOpenKegiatan={(id) => {
                      setKegiatanIdToOpen(id);
                      setActive("kegiatan");
                    }}
                    onOpenPengumuman={(mode) => {
                      setPengumumanAuto(mode === "baru");
                      setActive("pengumuman");
                    }}
                  />
                )}

                {!specialPage && active === "pengumuman" && (
                  <PengumumanView autoCreate={pengumumanAuto} />
                )}

                {!specialPage && active === "peserta" && (
                  <Peserta
                    role={role}
                    addRequest={addPesertaRequest}
                    onAddRequestHandled={() => setAddPesertaRequest(0)}
                    initialDetailId={pesertaIdToOpen}
                    onInitialDetailHandled={() => setPesertaIdToOpen(null)}
                    onBukaAlatData={(kunci) => go(kunci)}
                  />
                )}
                {!specialPage && active === "kartu-nama" && <KartuNamaView />}
                {!specialPage && active === "peserta-bulk" && <PesertaBulkView />}
                {!specialPage && active === "peserta-duplikat" && <PesertaDuplikat />}
                {!specialPage && active === "pendataan" && <PendataanView />}

                {!specialPage && active === "kegiatan" && (
                  <KegiatanView
                    addRequest={addKegiatanRequest}
                    initialDetailId={kegiatanIdToOpen}
                    initialView={kegiatanAwalView}
                    onInitialViewHandled={() => setKegiatanAwalView(null)}
                    onAddRequestHandled={() => setAddKegiatanRequest(0)}
                    onInitialDetailHandled={() => setKegiatanIdToOpen(null)}
                    onSubPageChange={setKegiatanSubPage}
                    onBukaTutorial={() => go("tutorial-video")}
                    onBukaMejaPresensi={(id) => { setMejaKegiatanId(id); go("meja-presensi"); }}
                  />
                )}

                {!specialPage && active === "meja-presensi" && (
                  <MejaPresensiView
                    initialKegiatanId={mejaKegiatanId}
                    onInitialHandled={() => setMejaKegiatanId(null)}
                  />
                )}
                {!specialPage && active === "penjaga-absensi" && role === "pengurus" && (
                  <PenjagaAbsen onBukaTutorial={() => go("tutorial-video")} />
                )}
                {!specialPage && active === "musyawarah" && <MusyawarahView />}

                {!specialPage && active === "rekap" && (
                  <RekapView
                    key={rekapTab}
                    initialTab={rekapTab}
                    initialDate={rekapHarianDate}
                    initialFilter={monthlyRecapFilter}
                    onTabChange={setRekapTab}
                    onOpenHarian={(date) => { go("rekap-harian"); setRekapHarianDate(date); }}
                    onOpenPeserta={(id) => { setPesertaIdToOpen(id); go("peserta"); }}
                  />
                )}
                {!specialPage && active === "pengaduan" && <RuangTeduhView />}

                {!specialPage && active === "bantuan" && (
                  <BantuanAdminView
                    key={bantuanTab}
                    role={role}
                    initialTab={bantuanTab}
                    onTabChange={setBantuanTab}
                  />
                )}
                {!specialPage && active === "pengaturan" && (
                  <PengaturanView
                    role={role}
                    sub={pengaturanSub}
                    onSubChange={setPengaturanSub}
                    sistemTab={sistemTab}
                    onSistemTabChange={setSistemTab}
                    aktivitasTab={aktivitasTab}
                    onAktivitasTabChange={setAktivitasTab}
                    currentUserId={user?.id}
                  />
                )}
              </div>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <MobileBottomNav
        active={specialPage ? null : active}
        menuOpen={drawer}
        onNavigate={go}
        onOpenMenu={() => setDrawer(true)}
        tersembunyi={penjagaSubLayar}
        penjagaAktif={punyaDelegasi}
        role={role}
      />
    </div>
  );
}
