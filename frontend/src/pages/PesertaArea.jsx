import { useEffect, useState, useMemo, useCallback, lazy, Suspense } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Home, CalendarDays, ScanLine, User, ArrowLeftRight, LogOut, Bell, ClipboardList, Megaphone, X, HeartHandshake, LifeBuoy, MailWarning, MessagesSquare, CheckCircle2, PlayCircle } from "lucide-react";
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
import TipsBar from "@/components/TipsBar";
import InstallAppButton from "@/components/InstallAppButton";
import useMediaQuery from "@/hooks/useMediaQuery";
import useAnimatedPresence from "@/hooks/useAnimatedPresence";
import UndanganSaya from "./peserta/UndanganSaya";
import { K1Mark } from "@/components/Logo";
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

const PENJAGA_TAB = { key: "penjaga", label: "Penjaga absensi", icon: ClipboardList };
const TUTORIAL_TAB = { key: "tutorial-video", label: "Tutorial video", icon: PlayCircle };

export default function PesertaArea({ user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [params] = useSearchParams();
  const bukaProfilAwal = params.get("tab") === "profil" || Boolean(location.state?.openProfile);
  const [tab, setTab] = useState(() => bukaProfilAwal ? "profil" : "beranda");
  const [profileFocusRequest, setProfileFocusRequest] = useState(
    () => Boolean(location.state?.focusMissing),
  );
  const [scanMode, setScanMode] = useState("scan"); // scan | qr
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
      || (tab === "bantuan" ? "Pusat Bantuan" : "Beranda");
    return [{ label }];
  }, [TABS, tab]);

  const isiHalaman = (
    <Suspense fallback={<TabLoading />}>
      {tab === "beranda" && <><UndanganSaya /><Beranda user={user} onGoto={gotoTab} /></>}
      {tab === "kegiatan" && (
        <KegiatanList
          initialDetailId={announcementKegiatanId}
          onInitialDetailHandled={clearAnnouncementKegiatan}
        />
      )}
      {tab === "scan" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E7E3D8] bg-white p-1" role="tablist" aria-label="Scan atau QR pribadi">
            {[
              { key: "scan", label: "Scan Kegiatan" },
              { key: "qr", label: "QR Saya" },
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
      {tab === "profil" && (
        <ProfilTab
          user={user}
          focusMissing={profileFocusRequest}
          onFocusMissingHandled={onProfileFocusHandled}
        />
      )}
    </Suspense>
  );

  return (
    <div className="min-h-screen bg-[#F6F4EE] pb-[calc(9.5rem_+_env(safe-area-inset-bottom))] lg:pb-0">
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
      <header className="sticky top-0 z-30 bg-white text-[#0E4E31] border-b border-[#E7E3D8]">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#E3F3EA] flex items-center justify-center overflow-hidden p-0.5">
              <K1Mark size={32} variant="light" />
            </div>
            <span className="font-heading font-bold text-sm">E-KERTALANGU</span>
          </div>
          <div className="flex items-center gap-1">
            <InstallAppButton />
            <button data-testid="peserta-bantuan" onClick={() => setTab("bantuan")}
              className={`h-9 w-9 flex items-center justify-center rounded-lg transition-colors ${tab === "bantuan" ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63] hover:bg-[#E3F3EA] hover:text-[#0E4E31]"}`}
              title="Bantuan">
              <LifeBuoy size={18} />
            </button>
            <button data-testid="peserta-bell" onClick={openBell} className="relative h-9 w-9 flex items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#E3F3EA] hover:text-[#0E4E31] transition-colors" title="Notifikasi">
              <Bell size={18} />
              {unread > 0 && (
                <span data-testid="peserta-bell-count" className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#14633F] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
            {multiRole && (
              <button data-testid="peserta-switch-role" onClick={() => setSwitcher(true)} className="h-9 w-9 flex items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#E3F3EA] hover:text-[#0E4E31] transition-colors" title="Ganti Peran">
                <ArrowLeftRight size={18} />
              </button>
            )}
            <button data-testid="peserta-logout" onClick={doLogout} className="h-9 w-9 flex items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#E3F3EA] hover:text-[#A32A2A] transition-colors" title="Keluar">
              <LogOut size={18} />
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

      {/* Bottom navigation — 5 tab, Scan bulat menonjol di tengah.
          TipsBar dirender ke dalam elemen ini (baris terakhir blok). */}
      <nav data-ek-bottomnav className={`fixed bottom-0 inset-x-0 z-40 border-t border-[#E7E3D8] bg-white pb-[env(safe-area-inset-bottom)] ${penjagaSubLayar ? "hidden" : ""}`}
        style={{ "--ek-nav-total": "6.5rem" }}>
        <div className="max-w-lg mx-auto grid items-end" style={{ gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))` }}>
          {TABS.map((t) => {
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
                    className={`-mt-6 flex h-[54px] w-[54px] items-center justify-center rounded-full border-4 border-[#F6F4EE] text-white shadow-[0_8px_20px_-6px_rgba(11,107,82,0.6)] transition-transform active:scale-95 ${
                      on ? "bg-[#0E4E31]" : "bg-[#14633F]"
                    }`}
                  >
                    <Icon size={24} strokeWidth={2.2} />
                  </span>
                  <span className={`text-[11px] ${on ? "font-semibold text-[#0E4E31]" : "font-medium text-[#5F6B63]"}`}>
                    {t.label}
                  </span>                </button>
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
                <span className={`${TABS.length > 5 ? "text-[10px]" : "text-[11px]"} ${on ? "font-semibold" : "font-medium"}`}>{t.label}</span>
                <span className={`h-1 w-1 rounded-full ${on ? "bg-[#14633F]" : "bg-transparent"}`} />
                {t.badge && <span className="absolute right-0 top-0 rounded-full bg-[#E3F3EA] px-1 text-[8px] font-bold leading-tight text-[#0E4E31]">{t.badge}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Tips jalur menu — dirender ke dalam blok bar navigasi di atas.
          Tidak tampil di layar Absensi penjaga. */}
      {!penjagaSubLayar && (
        <TipsBar
          peran="peserta"
          konteks={{
            profilLengkap: (user?.profile_complete !== false),
            pernahJadiPenjaga: penjaga,
            adaTutorialVideo: false,
          }}
        />
      )}
      </div>
      )}{/* /kerangka HP */}

      {switcher && <RoleSwitcher current="peserta" onClose={() => setSwitcher(false)} />}
    </div>
  );
}
