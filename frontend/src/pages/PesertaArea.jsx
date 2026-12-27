import { useEffect, useState, useMemo, useCallback, lazy, Suspense } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Home, CalendarDays, ScanLine, User, RefreshCw, LogOut, Bell, ClipboardList, Megaphone, X, HeartHandshake, LifeBuoy, MailWarning, MessagesSquare, CheckCircle2, PlayCircle, Menu as MenuIcon, ChevronRight, Info } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import RoleSwitcher from "@/components/RoleSwitcher";
import BantuanView from "@/components/BantuanView";
import TutorialVideoView from "@/components/TutorialVideoView";
import DemoBanner from "@/components/DemoBanner";
import AnnouncementPopupHost from "@/components/AnnouncementPopupHost";
import NotificationBell from "@/components/NotificationBell";
import PageTrail from "@/components/PageTrail";
import ProfileMenu from "@/components/ProfileMenu";
import { SidebarShell } from "@/components/SidebarShell";
import InstallAppButton from "@/components/InstallAppButton";
import useMediaQuery from "@/hooks/useMediaQuery";
import useAnimatedPresence from "@/hooks/useAnimatedPresence";
import UndanganSaya from "./peserta/UndanganSaya";
import AboutApp from "@/components/AboutApp";
import { peranDari } from "@/lib/tutorialHalaman";
import { hasUnreadTutorials, markTutorialsSeen } from "@/lib/tutorialSeen";

// Tab dimuat saat dibuka (code splitting) agar muat awal ringan.
const Beranda = lazy(() => import("./peserta/Beranda"));
const KegiatanList = lazy(() => import("./peserta/KegiatanList"));
const ScanTab = lazy(() => import("./peserta/ScanTab"));
const QrSaya = lazy(() => import("./peserta/QrSaya"));
const ProfilTab = lazy(() => import("./peserta/ProfilTab"));
const RuangTeduh = lazy(() => import("./peserta/RuangTeduh"));
const PenjagaAbsen = lazy(() => import("./peserta/PenjagaAbsen"));
const Notifikasi = lazy(() => import("./peserta/Notifikasi"));

function TabLoading() {
  return (
    <div className="flex min-h-[30vh] items-center justify-center" role="status">
      <span className="text-sm text-[#5F6B63]">Memuat…</span>
    </div>
  );
}

const BASE_TABS = [
  { key: "beranda", label: "Beranda", icon: Home },
  { key: "kegiatan", label: "Kegiatan", icon: CalendarDays },
  { key: "scan", label: "Scan", icon: ScanLine, center: true },
  { key: "curhat", label: "Ruang Teduh", icon: HeartHandshake },
  { key: "profil", label: "Profil", icon: User },
];

// Navigasi bawah HP (restyle 27 Des 2026): Beranda, Kegiatan, Scan (tengah),
// Ruang Teduh, Profil. Tutorial video dibuka dari baris di halaman Profil.
const MOBILE_TABS = [
  { key: "beranda", label: "Beranda", icon: Home },
  { key: "kegiatan", label: "Kegiatan", icon: CalendarDays },
  { key: "scan", label: "Scan", icon: ScanLine, center: true },
  { key: "curhat", label: "Ruang Teduh", icon: HeartHandshake },
  { key: "profil", label: "Profil", icon: User },
];

const PENJAGA_TAB = { key: "penjaga", label: "Penjaga absensi", icon: ClipboardList };
const TUTORIAL_TAB = { key: "tutorial-video", label: "Tutorial video", icon: PlayCircle };

export default function PesertaArea({ user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [params] = useSearchParams();
  const bukaProfilAwal = params.get("tab") === "profil" || Boolean(location.state?.openProfile);
  const tabAwal = params.get("tab");
  const [tab, setTab] = useState(() => {
    if (bukaProfilAwal) return "profil";
    if (["kegiatan", "scan", "notifikasi", "curhat", "profil", "tutorial-video", "bantuan"].includes(tabAwal)) return tabAwal;
    return "beranda";
  });
  const [profileFocusRequest, setProfileFocusRequest] = useState(
    () => Boolean(location.state?.focusMissing),
  );
  const [absenTercatat, setAbsenTercatat] = useState(
    () => location.state?.absenTercatat || null,
  );
  const [scanMode, setScanMode] = useState("qr"); // qr | scan
  const [menuOpen, setMenuOpen] = useState(false);
  const menuPresent = useAnimatedPresence(menuOpen);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [announcementKegiatanId, setAnnouncementKegiatanId] = useState(null);
  const [unread, setUnread] = useState(0);
  const [tutorialVideos, setTutorialVideos] = useState(null);
  const [tutorialUnread, setTutorialUnread] = useState(false);
  const [panel, setPanel] = useState(false);
  const panelPresent = useAnimatedPresence(panel);
  const [switcher, setSwitcher] = useState(false);
  const [penjaga, setPenjaga] = useState(false);
  const multiRole = (user?.roles?.length || 0) > 1;
  const onProfileFocusHandled = useCallback(() => setProfileFocusRequest(false), []);

  // Layar Absensi/Scan penjaga punya bar navigasi sendiri → sembunyikan bar peserta.
  const penjagaSubLayar = tab === "penjaga" && Boolean(params.get("jaga")) && Boolean(params.get("layar"));

  useEffect(() => {
    if (!bukaProfilAwal) return;
    setTab("profil");
    setProfileFocusRequest(Boolean(location.state?.focusMissing));
    const remainingParams = new URLSearchParams(location.search);
    remainingParams.delete("tab");
    const query = remainingParams.toString();
    navigate(`${location.pathname}${query ? `?${query}` : ""}`, { replace: true, state: null });
  }, [bukaProfilAwal, location.pathname, location.search, location.state, navigate]);

  // Bersihkan ?tab= setelah dipakai (mis. dari ketukan notifikasi push).
  useEffect(() => {
    if (!tabAwal) return;
    const remainingParams = new URLSearchParams(location.search);
    remainingParams.delete("tab");
    const query = remainingParams.toString();
    navigate(`${location.pathname}${query ? `?${query}` : ""}`, { replace: true, state: location.state });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pesan hijau singkat setelah absen mandiri berhasil (dari state navigasi).
  useEffect(() => {
    if (!location.state?.absenTercatat) return;
    setAbsenTercatat(location.state.absenTercatat);
    setTab("beranda");
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  useEffect(() => {
    if (!absenTercatat) return undefined;
    const t = setTimeout(() => setAbsenTercatat(null), 8000);
    return () => clearTimeout(t);
  }, [absenTercatat]);

  // Tab "Penjaga Absen" hanya muncul bila pengurus menunjuk akun ini sebagai
  // penjaga absen pada kegiatan yang masih berjalan.
  const TABS = useMemo(() => {
    const tabs = penjaga ? [...BASE_TABS.slice(0, 4), PENJAGA_TAB, BASE_TABS[4]] : [...BASE_TABS];
    if (tutorialVideos?.length) {
      tabs.push({ ...TUTORIAL_TAB, badge: tutorialUnread ? "Baru" : null });
    }
    return tabs;
  }, [penjaga, tutorialVideos, tutorialUnread]);

  useEffect(() => {
    let alive = true;
    api.get("/me/delegations")
      .then(({ data }) => { if (alive) setPenjaga((data || []).length > 0); })
      .catch(() => { if (alive) setPenjaga(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    api.get("/tutorial-video")
      .then(({ data }) => {
        const videos = (data.items || []).filter((video) => peranDari(video).includes("peserta"));
        if (!alive) return;
        setTutorialVideos(videos);
        setTutorialUnread(hasUnreadTutorials(user?.id, videos));
      })
      .catch((error) => {
        if (alive) toast.error(formatApiErrorDetail(error.response?.data?.detail));
      });
    return () => { alive = false; };
  }, [user?.id]);

  const tutorialsViewed = useCallback((videos) => {
    markTutorialsSeen(user?.id, videos);
    setTutorialVideos(videos);
    setTutorialUnread(false);
  }, [user?.id]);

  // FASE 18 — lonceng notifikasi: semua fitur (kegiatan, pengumuman, undangan penting)
  const loadUpdates = () => api.get("/notifications").then(({ data }) => {
    setUpdates(data.items || []);
    setUnread(data.count || 0);
  }).catch(() => {});

  useEffect(() => {
    loadUpdates();
    const t = setInterval(loadUpdates, 60000);
    return () => clearInterval(t);
    // eslint-disable-next-line
  }, []);

  const openBell = async () => {
    const next = !panel;
    setPanel(next);
    if (next && unread > 0) {
      setUnread(0);
      try { await api.post("/notifications/read"); } catch { /* abaikan */ }
    }
  };

  const doLogout = async () => { await logout(); navigate("/login"); };

  // "qr" bukan lagi tab sendiri: pindah ke tab Scan dengan mode QR pribadi.
  const gotoTab = (key) => {
    if (key === "qr") { setScanMode("qr"); setTab("scan"); return; }
    if (key === "scan") setScanMode("scan");
    if (key === "menu") { setMenuOpen(true); return; }
    setTab(key);
  };
  const clearAnnouncementKegiatan = useCallback(() => setAnnouncementKegiatanId(null), []);
  const navigateAnnouncement = (destination) => {
    if (destination && typeof destination === "object" && destination.kegiatan_id) {
      setAnnouncementKegiatanId(destination.kegiatan_id);
      gotoTab("kegiatan");
      return;
    }
    gotoTab(destination === "beranda" ? "beranda" : "kegiatan");
  };

  // Menu sidebar desktop: satu sumber dengan bar bawah HP, dikelompokkan
  // menjadi kategori (Utama / Absensi / Lainnya). Kategori tanpa menu hilang.
  const SIDEBAR_MENU = useMemo(() => {
    const byKey = Object.fromEntries(TABS.map((t) => [t.key, t]));
    const ambil = (keys) => keys.filter((k) => byKey[k]).map((k) => byKey[k]);
    const grup = [
      { group: "utama", label: "Utama", kategori: true, items: ambil(["beranda", "kegiatan"]) },
      { group: "absensi", label: "Absensi", kategori: true, items: ambil(["scan", "penjaga"]) },
      { group: "lainnya", label: "Lainnya", kategori: true, items: ambil(["curhat", "profil", "tutorial-video"]) },
    ];
    return grup.filter((g) => g.items.length > 0);
  }, [TABS]);
  const [collapsed, setCollapsed] = useState(false);
  const layarLebar = useMediaQuery("(min-width: 1024px)");

  const trailItems = useMemo(() => {
    const label = TABS.find((t) => t.key === tab)?.label
      || (tab === "bantuan" ? "Pusat Bantuan" : tab === "notifikasi" ? "Notifikasi" : "Beranda");
    return [{ label }];
  }, [TABS, tab]);

  const isiHalaman = (
    <Suspense fallback={<TabLoading />}>
      {tab === "beranda" && (
        <>
          {absenTercatat && (
            <div
              role="status"
              data-testid="absen-tercatat-pesan"
              className="absen-fade-up mb-3 flex items-center gap-2 rounded-xl border border-[#B7E0C8] bg-[#E3F3EA] px-3.5 py-2.5 text-sm font-semibold text-[#0E4E31]"
            >
              <CheckCircle2 size={17} className="shrink-0" />
              <span className="min-w-0 flex-1">Absen tercatat pukul {absenTercatat.jam}</span>
              <button
                type="button"
                onClick={() => setAbsenTercatat(null)}
                aria-label="Tutup pesan"
                className="shrink-0 rounded-lg p-1 text-[#0E4E31] hover:bg-[#D3EBDD]"
              >
                <X size={15} />
              </button>
            </div>
          )}
          <UndanganSaya />
          <Beranda user={user} onGoto={gotoTab} />
        </>
      )}
      {tab === "kegiatan" && (
        <KegiatanList
          initialDetailId={announcementKegiatanId}
          onInitialDetailHandled={clearAnnouncementKegiatan}
        />
      )}
      {tab === "scan" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E7E3D8] bg-white p-1" role="tablist" aria-label="QR pribadi atau scan kegiatan">
            {[
              { key: "qr", label: "QR saya" },
              { key: "scan", label: "Scan kegiatan" },
            ].map((m) => (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={scanMode === m.key}
                data-testid={`scan-toggle-${m.key}`}
                onClick={() => setScanMode(m.key)}
                className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                  scanMode === m.key ? "bg-[#14633F] text-white" : "text-[#5F6B63] hover:bg-[#F6F4EE]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          {scanMode === "scan" ? <ScanTab /> : <QrSaya user={user} />}
        </div>
      )}
      {tab === "curhat" && <RuangTeduh />}
      {tab === "penjaga" && (
        <PenjagaAbsen onBukaTutorial={() => setTab("bantuan")} />
      )}
      {tab === "tutorial-video" && (
        <TutorialVideoView role="peserta" userId={user?.id} onViewed={tutorialsViewed} />
      )}
      {tab === "bantuan" && <BantuanView />}
      {tab === "notifikasi" && <Notifikasi onBack={() => setTab("beranda")} />}
      {tab === "profil" && (
        <ProfilTab
          user={user}
          focusMissing={profileFocusRequest}
          onFocusMissingHandled={onProfileFocusHandled}
          onOpenTutorial={() => setTab("tutorial-video")}
          onOpenBantuan={() => setTab("bantuan")}
          onOpenLogout={doLogout}
          tutorialBaru={tutorialUnread}
        />
      )}
    </Suspense>
  );

  return (
    <div className="min-h-screen bg-[#F6F4EE] pb-[calc(5.5rem_+_env(safe-area-inset-bottom))] lg:pb-0">
      <AnnouncementPopupHost user={user} role="peserta" onNavigate={navigateAnnouncement} />
      {/* ===== Kerangka layar lebar (lg ke atas): sidebar + header + isi lebar ===== */}
      {layarLebar && (
      <>
      <aside className={`fixed inset-y-0 left-0 ${collapsed ? "w-[76px]" : "w-[264px]"} bg-white border-r border-[#E7E3D8] flex-col z-30 transition-[width] duration-200 flex`}>
        <SidebarShell
          active={tab} onNav={gotoTab} onLogout={doLogout} menu={SIDEBAR_MENU}
          collapsed={collapsed} onToggleCollapse={() => setCollapsed((v) => !v)}
          panelLabel="Area Peserta"
          collapseTestId="peserta-sidebar-collapse-button"
          logoutTestId="peserta-sidebar-logout"
        />
      </aside>

      <div className={`${collapsed ? "pl-[76px]" : "pl-[264px]"}`}>
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-[#E7E3D8]">
          <div className="px-6 h-16 flex items-center justify-between gap-3">
            <PageTrail items={trailItems} />
            <div className="flex shrink-0 items-center gap-2">
              <button data-testid="peserta-bantuan-lg" onClick={() => setTab("bantuan")}
                className={`h-9 w-9 flex items-center justify-center rounded-lg transition-colors ${tab === "bantuan" ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63] hover:bg-[#E3F3EA] hover:text-[#0E4E31]"}`}
                title="Bantuan">
                <LifeBuoy size={18} />
              </button>
              <NotificationBell onNavigate={(target) => gotoTab(target === "kegiatan" ? "kegiatan" : "beranda")} />
              <ProfileMenu role="peserta" />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">
          <DemoBanner />
          {isiHalaman}
        </main>
      </div>
      </>
      )}

      {/* ===== Kerangka HP (di bawah lg): tidak berubah ===== */}
      {!layarLebar && (
      <div>
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-[#E7E3D8] bg-[#FBF9F3]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0E4E31] font-heading text-sm font-bold text-white">K</span>
            <span className="truncate font-heading text-sm font-bold tracking-wide text-[#0E4E31]">E-KERTALANGU</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <InstallAppButton />
            {multiRole && (
              <button data-testid="peserta-switch-role" onClick={() => setSwitcher(true)} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E3F3EA] text-[#0E4E31] transition-colors hover:bg-[#D3EBDD]" title="Pindah peran" aria-label="Pindah peran">
                <RefreshCw size={17} />
              </button>
            )}
            <button data-testid="peserta-bell" onClick={openBell} className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#0E4E31] transition-colors hover:bg-[#E3F3EA]" title="Pemberitahuan" aria-label="Pemberitahuan">
              <Bell size={18} />
              {unread > 0 && (
                <span data-testid="peserta-bell-count" className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#A32A2A] px-1 text-[10px] font-bold text-white ring-2 ring-[#FBF9F3]">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* FASE 12 — panel notifikasi peserta */}
      {panelPresent && (
        <>
          <div className={`app-animated-backdrop fixed inset-0 z-30 ${panel ? "" : "pointer-events-none"}`} data-state={panel ? "open" : "closed"} aria-hidden={!panel} inert={!panel} onClick={() => setPanel(false)} />
          <div className="sticky top-14 z-40 max-w-lg mx-auto px-4">
            <div className="app-animated-panel mt-2 bg-white rounded-2xl border border-[#E7E3D8] shadow-xl overflow-hidden" data-testid="peserta-notif-panel" data-state={panel ? "open" : "closed"} aria-hidden={!panel} inert={!panel}>
              <div className="px-4 py-3 border-b border-[#E7E3D8] flex items-center justify-between">
                <div className="font-heading font-bold text-[#0E4E31] text-sm inline-flex items-center gap-2"><Bell size={15} className="text-[#0E4E31]" /> Notifikasi</div>
                <button onClick={() => setPanel(false)} data-testid="peserta-notif-close" className="h-8 w-8 flex items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6]"><X size={16} /></button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#E7E3D8]">
                {updates.length === 0 ? (
                  <div className="p-6 text-center text-sm text-[#5F6B63]">Belum ada notifikasi baru.</div>
                ) : updates.map((u) => {
                  const meta = u.type === "kegiatan"
                    ? { Icon: CalendarDays, label: "Kegiatan baru", cls: "bg-[#E3F3EA] text-[#0E4E31]", tab: "kegiatan" }
                    : u.type === "kehadiran"
                      ? { Icon: CheckCircle2, label: "Kehadiran", cls: "bg-[#E3F3EA] text-[#0E4E31]", tab: "beranda" }
                      : u.type === "undangan"
                      ? { Icon: MailWarning, label: "Undangan penting", cls: "bg-[#FBE5E3] text-[#A32A2A]", tab: "beranda" }
                      : u.type === "musyawarah"
                        ? { Icon: MessagesSquare, label: "Musyawarah", cls: "bg-[#D9F2F4] text-[#1D4F91]", tab: "beranda" }
                        : { Icon: Megaphone, label: "Pengumuman", cls: "bg-[#FBF1D6] text-[#6B4500]", tab: "beranda" };
                  const Icon = meta.Icon;
                  return (
                    <button
                      key={`${u.type}-${u.id}`}
                      data-testid={`peserta-notif-${u.type}-${u.id}`}
                      onClick={() => { setPanel(false); setTab(meta.tab); }}
                      className="w-full text-left px-4 py-3 hover:bg-[#F6F4EE] flex gap-3"
                    >
                      <span className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center ${meta.cls}`}>
                        <Icon size={17} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">{meta.label}</span>
                        <span className="block font-semibold text-sm text-[#0E4E31] truncate">{u.title}</span>
                        {u.subtitle && <span className="block text-xs text-[#5F6B63] truncate">{u.subtitle}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}

      <main className="max-w-lg mx-auto px-4 py-4">
        <DemoBanner />
        {isiHalaman}
      </main>

      {/* Bottom navigation — 5 tab, Scan bulat menonjol di tengah. */}
      <nav data-ek-bottomnav className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#E7E3D8] bg-white pb-[env(safe-area-inset-bottom)] ${penjagaSubLayar ? "hidden" : ""}`}
        style={{ "--ek-nav-total": "4rem" }}>
        <div className="mx-auto grid max-w-lg items-end" style={{ gridTemplateColumns: `repeat(${MOBILE_TABS.length}, minmax(0, 1fr))` }}>
          {MOBILE_TABS.map((t) => {
            const Icon = t.icon;
            const on = tab === t.key;
            if (t.center) {
              return (
                <button
                  key={t.key}
                  data-testid={`bottomnav-${t.key}`}
                  onClick={() => gotoTab(t.key)}
                  aria-label={t.label}
                  className="flex flex-col items-center justify-end gap-0.5 pb-1.5"
                >
                  <span
                    className={`-mt-6 flex h-[54px] w-[54px] items-center justify-center rounded-full border-4 border-[#FBF9F3] text-white shadow-[0_8px_20px_-6px_rgba(11,107,82,0.6)] transition-transform active:scale-95 ${
                      on ? "bg-[#0E4E31]" : "bg-[#14633F]"
                    }`}
                  >
                    <Icon size={24} strokeWidth={2.2} />
                  </span>
                  <span className={`text-[11px] ${on ? "font-semibold text-[#0E4E31]" : "font-medium text-[#5F6B63]"}`}>
                    {t.label}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={t.key}
                data-testid={`bottomnav-${t.key}`}
                onClick={() => gotoTab(t.key)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 ${on ? "text-[#0E4E31]" : "text-[#5F6B63]"}`}
              >
                <Icon size={22} strokeWidth={on ? 2.4 : 2} />
                <span className={`text-[11px] ${on ? "font-semibold" : "font-medium"}`}>{t.label}</span>
                <span className={`h-1 w-1 rounded-full ${on ? "bg-[#0f6e56]" : "bg-transparent"}`} />
              </button>
            );
          })}
        </div>
      </nav>

      {/* Menu — bottom sheet */}
      {menuPresent && (
        <>
          <div className={`app-animated-backdrop fixed inset-0 z-40 bg-[#111111]/55 ${menuOpen ? "" : "pointer-events-none"}`} data-state={menuOpen ? "open" : "closed"} aria-hidden={!menuOpen} inert={!menuOpen} onClick={() => setMenuOpen(false)} />
          <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-lg px-0" data-state={menuOpen ? "open" : "closed"} aria-hidden={!menuOpen} inert={!menuOpen}>
            <div className="app-animated-panel rounded-t-[24px] bg-white pb-[calc(env(safe-area-inset-bottom)+0.5rem)] shadow-[0_-12px_40px_-12px_rgba(17,17,17,0.35)]" data-testid="peserta-menu-sheet" data-state={menuOpen ? "open" : "closed"}>
              <div className="mx-auto mt-2 h-1.5 w-11 rounded-full bg-[#E7E3D8]" aria-hidden="true" />
              <div className="flex items-center justify-between px-5 pb-1 pt-3">
                <span className="font-heading text-base font-bold text-[#14201A]">Menu</span>
                <button type="button" onClick={() => setMenuOpen(false)} aria-label="Tutup menu" className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6]">
                  <X size={18} />
                </button>
              </div>
              <div className="px-3 pb-2">
                {[
                  ...(penjaga ? [{ key: "penjaga", icon: ClipboardList, title: "Penjaga absensi", sub: "Bantu absen kegiatan yang ditugaskan" }] : []),
                  { key: "curhat", icon: HeartHandshake, title: "Ruang Teduh", sub: "Tempat bercerita dan berbagi" },
                  { key: "notifikasi", icon: Bell, title: "Notifikasi", sub: "Pengingat kegiatan dan pengumuman" },
                  { key: "tutorial-video", icon: PlayCircle, title: "Tutorial video", sub: "Panduan memakai aplikasi" },
                  { key: "bantuan", icon: LifeBuoy, title: "Pusat Bantuan", sub: "Pertanyaan dan kontak pengurus" },
                  { key: "tentang", icon: Info, title: "Tentang aplikasi", sub: "Versi dan pembaruan terbaru" },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      data-testid={`peserta-menu-${item.key}`}
                      onClick={() => {
                        setMenuOpen(false);
                        if (item.key === "tentang") setAboutOpen(true);
                        else setTab(item.key);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-[#F6F4EE]"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3F3EA] text-[#0E4E31]"><Icon size={18} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#14201A]">{item.title}</span>
                        <span className="block truncate text-xs text-[#5F6B63]">{item.sub}</span>
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-[#B8BDB9]" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-testid="peserta-menu-logout"
                  onClick={() => { setMenuOpen(false); doLogout(); }}
                  className="mt-1 flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-[#FBE5E3]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBE5E3] text-[#A32A2A]"><LogOut size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[#A32A2A]">Keluar</span>
                    <span className="block text-xs text-[#5F6B63]">Keluar dari akun ini</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-[#B8BDB9]" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {aboutOpen && <AboutApp onClose={() => setAboutOpen(false)} />}
      </div>
      )}{/* /kerangka HP */}

      {switcher && <RoleSwitcher current="peserta" onClose={() => setSwitcher(false)} />}
    </div>
  );
}
