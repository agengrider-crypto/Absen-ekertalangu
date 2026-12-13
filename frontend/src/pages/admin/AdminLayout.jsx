// Navigasi Admin/Pengurus: sidebar desktop dan menu bottom-sheet di ponsel.
import { useState, useRef, useEffect, useMemo, lazy, Suspense } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarDays, FileBarChart2, ScrollText,
  ShieldCheck, X, LogOut, MessagesSquare, Megaphone, UserCog, Layers,
  MonitorSmartphone, ListPlus, CopyCheck,
  ClipboardList, HeartHandshake, LifeBuoy, QrCode,
  Calendar1,
  PanelLeftClose, PanelLeftOpen, Wrench, PlayCircle, BarChart3, LayoutGrid, Home,
  Activity, Link2, CalendarPlus, DatabaseBackup,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { K1Mark } from "@/components/Logo";
import { SidebarShell } from "@/components/SidebarShell";
import ProfileMenu from "@/components/ProfileMenu";
import { ADMIN_SIDEBAR } from "@/constants/testIds";
import useAnimatedPresence from "@/hooks/useAnimatedPresence";
import NotificationBell from "@/components/NotificationBell";
import PageTrail from "@/components/PageTrail";
import TipsBar from "@/components/TipsBar";
import InstallAppButton from "@/components/InstallAppButton";
import UpdateModal from "@/components/UpdateModal";
import AnnouncementPopupHost from "@/components/AnnouncementPopupHost";
import DemoBanner from "@/components/DemoBanner";
import BantuanView from "@/components/BantuanView";
import TutorialVideoView from "@/components/TutorialVideoView";
import ErrorBoundary from "@/components/ErrorBoundary";

// Setiap menu dimuat saat dibuka (code splitting) agar muat awal ringan.
const DashboardView = lazy(() => import("./DashboardView"));
const Peserta = lazy(() => import("./Peserta"));
const KartuNamaView = lazy(() => import("./KartuNamaView"));
const PesertaBulkView = lazy(() => import("./PesertaBulkView"));
const PesertaDuplikat = lazy(() => import("./PesertaDuplikat"));
const KegiatanView = lazy(() => import("./KegiatanView"));
const MejaPresensiView = lazy(() => import("./MejaPresensiView"));
const LaporanPesertaView = lazy(() => import("./LaporanPesertaView"));
const LogAktivitas = lazy(() => import("./LogAktivitas"));
const HakAkses = lazy(() => import("./HakAkses"));
const MusyawarahView = lazy(() => import("./MusyawarahView"));
const PengumumanView = lazy(() => import("./PengumumanView"));
const RuangTeduhView = lazy(() => import("./RuangTeduhView"));
const KelompokView = lazy(() => import("./KelompokView"));
const PantauLoginView = lazy(() => import("./PantauLoginView"));
const RekapBulananView = lazy(() => import("./RekapBulananView"));
const RekapHarianView = lazy(() => import("./RekapHarianView"));
const MaintenanceSettings = lazy(() => import("./MaintenanceSettings"));
const PeriksaAplikasiView = lazy(() => import("./PeriksaAplikasiView"));
const CadanganDataView = lazy(() => import("./CadanganDataView"));
const PendataanView = lazy(() => import("./PendataanView"));
const PenjagaAbsen = lazy(() => import("@/pages/peserta/PenjagaAbsen"));
const PendaftaranKegiatanView = lazy(() => import("./PendaftaranKegiatanView"));
const CaraPakaiSettings = lazy(() => import("./CaraPakaiSettings"));
const ProfilTab = lazy(() => import("@/pages/peserta/ProfilTab"));
const KartuAnggotaPage = lazy(() => import("@/pages/peserta/KartuAnggotaPage"));

/** Indikator muat sederhana untuk panel menu. */
function PanelLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center" role="status">
      <span className="text-sm text-[#5F6B63]">Memuat…</span>
    </div>
  );
}

const MENU = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "pengurus"] },
  {
    group: "grup-peserta", label: "Peserta", icon: Users, roles: ["admin", "pengurus"],
    items: [
      { key: "peserta", label: "User", icon: UserCog, roles: ["admin", "pengurus"] },
      { key: "kartu-nama", label: "Kartu Nama", icon: QrCode, roles: ["admin", "pengurus"] },
      { key: "peserta-bulk", label: "Bulk Data", icon: ListPlus, roles: ["admin", "pengurus"] },
      { key: "peserta-duplikat", label: "Cek Duplikat", icon: CopyCheck, roles: ["admin", "pengurus"] },
      { key: "pendataan", label: "Pendataan", icon: Link2, roles: ["admin", "pengurus"] },
      { key: "kelompok", label: "Kelompok Sambung", icon: Layers, roles: ["admin", "pengurus"] },
    ],
  },
  {
    group: "grup-kegiatan", label: "Kegiatan", icon: CalendarDays, roles: ["admin", "pengurus"],
    items: [
      { key: "kegiatan", label: "Daftar Kegiatan", icon: ClipboardList, roles: ["admin", "pengurus"] },
      { key: "meja-presensi", label: "Meja presensi", icon: MonitorSmartphone, roles: ["admin", "pengurus"] },
      { key: "penjaga-absensi", label: "Penjaga absensi", icon: ClipboardList, roles: ["pengurus"] },
      { key: "pengumuman", label: "Pengumuman", icon: Megaphone, roles: ["admin", "pengurus"] },
    ],
  },
  {
    key: "pendaftaran-aktif", label: "Pendaftaran Kegiatan", icon: CalendarPlus,
    roles: ["admin", "pengurus"],
  },
  {
    group: "grup-laporan", label: "Rekap & Laporan", icon: FileBarChart2, roles: ["admin", "pengurus"],
    items: [
      { key: "laporan-peserta", label: "Laporan per Peserta", icon: Users, roles: ["admin", "pengurus"] },
      { key: "rekap-bulanan", label: "Rekap Bulanan", icon: CalendarDays, roles: ["admin", "pengurus"] },
      { key: "rekap-harian", label: "Rekap Harian", icon: Calendar1, roles: ["admin", "pengurus"] },
      { key: "musyawarah", label: "Musyawarah", icon: MessagesSquare, roles: ["admin", "pengurus"] },
      { key: "pengaduan", label: "Laporan Masuk", icon: HeartHandshake, roles: ["admin", "pengurus"] },
    ],
  },
  {
    group: "grup-bantuan", label: "Bantuan", icon: LifeBuoy, roles: ["admin", "pengurus"],
    items: [
      { key: "tutorial-video", label: "Tutorial video", icon: PlayCircle, roles: ["admin", "pengurus"] },
      { key: "bantuan", label: "Pusat Bantuan", icon: LifeBuoy, roles: ["admin", "pengurus"] },
    ],
  },
  {
    group: "grup-pengaturan", label: "Pengaturan", icon: ShieldCheck, roles: ["admin"],
    items: [
      { key: "pemeliharaan", label: "Pemeliharaan", icon: Wrench, roles: ["admin"] },
      { key: "cara-pakai", label: "Video cara pakai", icon: PlayCircle, roles: ["admin"] },
      { key: "cadangan", label: "Cadangan data", icon: DatabaseBackup, roles: ["admin"] },
      { key: "periksa-aplikasi", label: "Periksa aplikasi", icon: Activity, roles: ["admin"] },
      { key: "pantau-login", label: "Aktivitas Login", icon: MonitorSmartphone, roles: ["admin"] },
      { key: "log", label: "Log Aktivitas", icon: ScrollText, roles: ["admin"] },
      { key: "hakakses", label: "Hak Akses", icon: ShieldCheck, roles: ["admin"] },
    ],
  },
];

function buildMenu(role) {
  return MENU
    .filter((m) => m.roles.includes(role))
    .map((m) => (m.items ? { ...m, items: m.items.filter((i) => i.roles.includes(role)) } : m))
    .filter((m) => !m.items || m.items.length > 0);
}

/** Label jejak halaman per menu (Layar: "Jejak halaman di header"). */
const TRAIL_LABEL = {
  dashboard: "Dashboard",
  peserta: "User",
  "kartu-nama": "Kartu Nama",
  "peserta-bulk": "Bulk Data",
  "peserta-duplikat": "Cek Duplikat",
  pendataan: "Pendataan",
  kelompok: "Kelompok Sambung",
  kegiatan: "Kegiatan",
  "meja-presensi": "Meja presensi",
  "penjaga-absensi": "Penjaga absensi",
  pengumuman: "Pengumuman",
  "laporan-peserta": "Laporan per Peserta",
  "rekap-bulanan": "Rekap Bulanan",
  "rekap-harian": "Rekap Harian",
  "pendaftaran-aktif": "Pendaftaran Kegiatan",
  "pendaftaran-rekap": "Pendaftaran Kegiatan",
  "pendaftaran-arsip": "Arsip Pendaftaran",
  pendaftaran: "Pendaftaran Kegiatan",
  musyawarah: "Musyawarah",
  pengaduan: "Laporan Masuk",
  bantuan: "Pusat Bantuan",
  "tutorial-video": "Tutorial video",
  pemeliharaan: "Pemeliharaan",
  "cara-pakai": "Video cara pakai",
  cadangan: "Cadangan data",
  "periksa-aplikasi": "Periksa aplikasi",
  "pantau-login": "Aktivitas Login",
  log: "Log Aktivitas",
  hakakses: "Hak Akses",
};

/** Menu induk untuk jejak tiga tingkat (mis. Kegiatan / Tambah Kegiatan). */
const TRAIL_PARENT = {
  "meja-presensi": "kegiatan",
  "penjaga-absensi": "kegiatan",
  pengumuman: "kegiatan",
  "kartu-nama": "peserta",
  "peserta-bulk": "peserta",
  "peserta-duplikat": "peserta",
  pendataan: "peserta",
  kelompok: "peserta",
  "laporan-peserta": "grup-laporan",
  "rekap-bulanan": "grup-laporan",
  "rekap-harian": "grup-laporan",
  "pendaftaran-aktif": "pendaftaran",
  "pendaftaran-rekap": "pendaftaran",
  "pendaftaran-arsip": "pendaftaran",
  musyawarah: "grup-laporan",
  pengaduan: "grup-laporan",
};

/** Nama grup sidebar (induk breadcrumb) — satu sumber dengan MENU. */
const GROUP_LABEL = Object.fromEntries(
  MENU.filter((m) => m.group).map((m) => [m.group, m.label]),
);

/** Test id tombol menu admin/pengurus (dipertahankan persis seperti sebelumnya). */
function adminTestId(item) {
  if (item.key === "laporan-peserta") return ADMIN_SIDEBAR.participantReport;
  if (item.key === "kartu-nama") return ADMIN_SIDEBAR.nameTags;
  return `nav-${item.key}`;
}

function MobileBottomNav({ active, menuOpen, onNavigate, onOpenMenu, tersembunyi = false,
                          penjagaAktif = false, role = "admin" }) {
  const sections = {
    dashboard: ["dashboard"],
    peserta: ["peserta", "kartu-nama", "peserta-bulk", "peserta-duplikat", "pendataan", "kelompok"],
    kegiatan: ["kegiatan", "meja-presensi", "penjaga-absensi", "pengumuman"],
    rekap: ["laporan-peserta", "rekap-bulanan", "rekap-harian", "musyawarah", "pengaduan"],
  };
  const activeSection = Object.keys(sections).find((key) => sections[key].includes(active));
  // Item "Penjaga absensi" hanya untuk Pengurus yang sedang ditunjuk sebagai
  // petugas presensi (penugasan aktif) — sama seperti tab di area peserta.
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
      style={{ "--ek-nav-total": "6.5rem" }}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#E7E3D8] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(20,32,26,0.06)] backdrop-blur lg:hidden ${tersembunyi ? "hidden" : ""}`}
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
              } ${isActive ? "text-[#0E4E31]" : "text-[#5F6B63] hover:text-[#0E4E31]"}`}
            >
              <span className="relative flex items-center justify-center">
                <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                {item.titik && (
                  <span className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#14633F] ring-2 ring-white" aria-hidden="true" />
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
  // Menu "Penjaga absensi" hanya muncul bila akun ini ditunjuk sebagai petugas
  // presensi pada kegiatan yang masih berjalan — sama seperti di area peserta.
  const [punyaDelegasi, setPunyaDelegasi] = useState(false);
  useEffect(() => {
    let alive = true;
    api.get("/me/delegations")
      .then(({ data }) => { if (alive) setPunyaDelegasi((data || []).length > 0); })
      .catch(() => { if (alive) setPunyaDelegasi(false); });
    return () => { alive = false; };
  }, []);
  const menu = useMemo(
    () => buildMenu(role).map((m) => (m.items
      ? { ...m, items: m.items.filter((i) => i.key !== "penjaga-absensi" || punyaDelegasi) }
      : m)).filter((m) => !m.items || m.items.length > 0),
    [role, punyaDelegasi],
  );
  // "Semua Menu" versi HP tidak menampilkan Penjaga absensi (semua role);
  // sidebar laptop tetap memakai `menu` apa adanya.
  const menuMobile = useMemo(
    () => menu.map((m) => (m.items
      ? { ...m, items: m.items.filter((i) => i.key !== "penjaga-absensi") }
      : m)).filter((m) => !m.items || m.items.length > 0),
    [menu],
  );
  const [active, setActive] = useState(() => {
    const params = new URLSearchParams(location.search);
    if (params.has("laporanPesertaId")) return "laporan-peserta";
    const tab = params.get("tab");
    const valid = menu.flatMap((m) => (m.items ? m.items.map((i) => i.key) : [m.key]));
    // Alamat lama "kalender" dialihkan ke Daftar Kegiatan tampilan kalender.
    if (tab === "kalender" || alamatLamaKalender) return "kegiatan";
    // Alamat lama "scan-presensi" dialihkan ke Meja presensi.
    if (tab === "scan-presensi") return "meja-presensi";
    // "penjaga-absensi" diterima walau daftar delegasi belum selesai dimuat.
    if (tab === "penjaga-absensi" && role === "pengurus") return tab;
    return tab && valid.includes(tab) ? tab : "dashboard";
  });
  // Alamat lama /area/admin/kalender → Daftar Kegiatan tampilan kalender.
  const [kegiatanAwalKalender, setKegiatanAwalKalender] = useState(
    () => alamatLamaKalender || new URLSearchParams(location.search).get("tab") === "kalender",
  );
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

  // Layar Absensi/Scan penjaga punya bar navigasi sendiri → sembunyikan bar admin.
  const penjagaSubLayar = active === "penjaga-absensi"
    && Boolean(new URLSearchParams(location.search).get("jaga"))
    && Boolean(new URLSearchParams(location.search).get("layar"));

  const allKeys = menu.flatMap((m) => (m.items ? m.items.map((i) => i.key) : [m.key]));
  // Pengurus boleh membuka "penjaga-absensi" lewat ?tab= walau menu belum tampil
  // (mis. dari tautan notifikasi). Halaman tetap memeriksa delegasi di server.
  if (role === "pengurus" && !allKeys.includes("penjaga-absensi")) allKeys.push("penjaga-absensi");

  // Dukung navigasi dari luar (mis. tombol "Coba Sekarang" di Update Terbaru)
  // lewat query `?tab=<key>`. Setelah dipakai, query dibersihkan agar refresh
  // tidak memaksa kembali ke tab tersebut.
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
    if (tab === "kalender") {
      // Alamat lama: buka Daftar Kegiatan dengan tampilan kalender.
      setActive("kegiatan");
      setKegiatanAwalKalender(true);
    } else if (tab === "scan-presensi") {
      // Alamat lama: dialihkan ke Meja presensi.
      setActive("meja-presensi");
    } else if (allKeys.includes(tab)) setActive(tab);
    params.delete("tab");
    const qs = params.toString();
    navigate(`${location.pathname}${qs ? `?${qs}` : ""}`, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  const go = (key, filter = "semua") => {
    if (!allKeys.includes(key)) return;
    if (specialPage) {
      setDrawer(false);
      navigate(`/area/${role}?tab=${encodeURIComponent(key)}`);
      return;
    }
    if (key === "rekap-bulanan") setMonthlyRecapFilter(filter);
    if (key === "rekap-harian") setRekapHarianDate(null);
    setActive(key);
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

  /** Rute halaman (mis. "/area/admin/kalender") → kunci menu. */  const goRute = (rute) => {
    const key = String(rute || "").replace(/^\/area\/(admin|pengurus)\/?/, "").replace(/\/+$/, "");
    if (key === "profil" || key === "kartu-anggota") {
      navigate(`/area/${role}/${key}`);
      return;
    }
    // Alamat lama "scan-presensi" dialihkan ke Meja presensi.
    go(key === "scan-presensi" ? "meja-presensi" : (key || "dashboard"));
  };

  const doLogout = async () => {    await logout();
    navigate("/login");
  };

  // Jejak halaman: "E-Kertalangu / <menu>" atau tiga tingkat saat ada sub-halaman.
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
    if (active === "kegiatan" && kegiatanSubPage) {
      return [...base, { label: kegiatanSubPage }];
    }
    return base;
  })();

  return (
    <div className="min-h-screen bg-[#F6F4EE]">
      <UpdateModal onNavigate={goRute} user={user} role={role} />
      <AnnouncementPopupHost user={user} role={role} onNavigate={navigateAnnouncement} />
      {/* Sidebar desktop */}
      <aside className={`hidden lg:flex fixed inset-y-0 left-0 ${collapsed ? "w-[76px]" : "w-[264px]"} bg-white border-r border-[#E7E3D8] flex-col z-30 transition-[width] duration-200`}>
        <SidebarShell
          active={specialPage ? null : active} onNav={go} onLogout={doLogout} menu={menu}
          collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)}
          panelLabel={role === "pengurus" ? "Panel Pengurus" : "Panel Admin"}
          testIdFor={adminTestId}
          collapseTestId={ADMIN_SIDEBAR.collapseButton}
          logoutTestId="button-logout"
        />
      </aside>

      {/* Drawer mobile */}
      {drawerPresent && (
        <div className={`lg:hidden fixed inset-0 z-50 flex items-end ${drawer ? "" : "pointer-events-none"}`} data-testid="admin-mobile-menu-overlay" data-state={drawer ? "open" : "closed"} aria-hidden={!drawer} inert={!drawer}>
          <button
            type="button"
            data-testid={ADMIN_SIDEBAR.overlayBackdrop}
            aria-label="Tutup menu"
            disabled={!drawer}
            onClick={() => setDrawer(false)}
            data-state={drawer ? "open" : "closed"}
            className="app-animated-backdrop absolute inset-0 bg-[rgba(20,32,26,0.5)] backdrop-blur-[2px]"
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
              active={active} onNav={go} onLogout={doLogout} menu={menuMobile}
              collapsed={false} onToggleCollapse={() => {}} onClose={() => setDrawer(false)}
              mobile panelLabel={role === "pengurus" ? "Panel Pengurus" : "Panel Admin"}
              testIdFor={adminTestId}
              closeTestId={ADMIN_SIDEBAR.closeButton}
              logoutTestId="button-logout"
            />
          </aside>
        </div>
      )}

      <div className={collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]"}>
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-[#E7E3D8]">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E3F3EA] p-1 lg:hidden">
                <K1Mark size={28} variant="light" />
              </span>
              <span className="hidden min-w-0 lg:block">
                <PageTrail items={trailItems} />
              </span>
              <span className="min-w-0 lg:hidden">
                <PageTrail items={trailItems} compact />
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <InstallAppButton />
              <NotificationBell onNavigate={(target) => {
                const map = {
                  kegiatan: "kegiatan", pengumuman: "pengumuman",
                  musyawarah: "musyawarah", pengaduan: "pengaduan",
                };
                go(map[target] || "dashboard");
              }} />
              <ProfileMenu role={role} />
            </div>
          </div>
        </header>

        <main
          className="mx-auto max-w-6xl px-4 pt-6 sm:px-8 sm:pt-10 lg:py-10"
          style={{ paddingBottom: "calc(64px + 56px + 32px + 32px + 56px + 52px + 12px + env(safe-area-inset-bottom))" }}
        >
          <DemoBanner />
          <ErrorBoundary resetKey={`${active}-${specialPage || ""}`}>
          <Suspense fallback={<PanelLoading />}>
          {specialPage === "profil" && (
            <ProfilTab
              user={user}
              cardPath={`/area/${role}/kartu-anggota`}
            />
          )}
          {specialPage === "kartu-anggota" && (
            <KartuAnggotaPage profilePath={`/area/${role}/profil`} />
          )}
          {!specialPage && (
          <>
          {active === "dashboard" && (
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
            />
          )}
          {active === "peserta" && (
            <Peserta
              role={role}
              addRequest={addPesertaRequest}
              onAddRequestHandled={() => setAddPesertaRequest(0)}
              initialDetailId={pesertaIdToOpen}
              onInitialDetailHandled={() => setPesertaIdToOpen(null)}
            />
          )}
          {active === "kartu-nama" && <KartuNamaView />}
          {active === "peserta-bulk" && <PesertaBulkView />}
          {active === "peserta-duplikat" && <PesertaDuplikat />}
          {active === "pendataan" && <PendataanView />}
          {active === "kegiatan" && (
            <KegiatanView
              addRequest={addKegiatanRequest}
              initialDetailId={kegiatanIdToOpen}
              initialView={kegiatanAwalKalender ? "calendar" : null}
              onInitialViewHandled={() => setKegiatanAwalKalender(false)}
              onAddRequestHandled={() => setAddKegiatanRequest(0)}
              onInitialDetailHandled={() => setKegiatanIdToOpen(null)}
              onSubPageChange={setKegiatanSubPage}
              onBukaTutorial={() => go("tutorial-video")}
              onBukaMejaPresensi={(id) => { setMejaKegiatanId(id); go("meja-presensi"); }}
            />
          )}
          {active === "bantuan" && <BantuanView role={role} />}
          {active === "tutorial-video" && <TutorialVideoView role={role} />}
          {active === "pemeliharaan" && role === "admin" && <MaintenanceSettings />}
          {active === "cara-pakai" && role === "admin" && <CaraPakaiSettings />}
          {active === "cadangan" && role === "admin" && <CadanganDataView />}
          {active === "periksa-aplikasi" && role === "admin" && <PeriksaAplikasiView />}
          {active === "meja-presensi" && (
            <MejaPresensiView
              initialKegiatanId={mejaKegiatanId}
              onInitialHandled={() => setMejaKegiatanId(null)}
            />
          )}
          {active === "penjaga-absensi" && (
            <PenjagaAbsen onBukaTutorial={() => go("tutorial-video")} />
          )}
          {active === "musyawarah" && <MusyawarahView />}
          {active === "pengumuman" && <PengumumanView />}
          {active === "pengaduan" && <RuangTeduhView />}
          {active === "pendaftaran-aktif" && (
            <PendaftaranKegiatanView mode="aktif" />
          )}
          {active === "pendaftaran-rekap" && (
            <PendaftaranKegiatanView mode="aktif" />
          )}
          {active === "pendaftaran-arsip" && (
            <PendaftaranKegiatanView mode="arsip" />
          )}
          {active === "laporan-peserta" && <LaporanPesertaView />}
          {active === "rekap-bulanan" && (
            <RekapBulananView
              initialFilter={monthlyRecapFilter}
              onOpenHarian={(date) => { go("rekap-harian"); setRekapHarianDate(date); }}
              onOpenPeserta={(id) => { setPesertaIdToOpen(id); go("peserta"); }}
            />
          )}
          {active === "rekap-harian" && <RekapHarianView initialDate={rekapHarianDate} />}
          {active === "pantau-login" && role === "admin" && <PantauLoginView />}
          {active === "kelompok" && <KelompokView />}
          {active === "log" && role === "admin" && <LogAktivitas />}
          {active === "hakakses" && role === "admin" && <HakAkses currentUserId={user?.id} />}
          </>
          )}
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
      {/* Tips dirender ke dalam blok bar navigasi (baris terakhir). */}
      {!penjagaSubLayar && (
        <TipsBar
          peran={role}
          konteks={{
            profilLengkap: user?.profile_complete !== false,
            pernahJadiPenjaga: true,
            adaTutorialVideo: true,
          }}
        />
      )}
    </div>
  );
}
