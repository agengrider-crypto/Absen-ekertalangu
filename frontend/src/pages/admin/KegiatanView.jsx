import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays, List, Grid3x3, ChevronLeft, ChevronRight, Loader2, X,
  CheckCircle2, Trash2, Search, Copy, Download,
  Clock, ChevronDown, AlertTriangle,
  KeyRound, RefreshCw, Send, Play, SlidersHorizontal, Plus,
  CheckSquare, Table2, Presentation, Pencil, Megaphone,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import { ACTIVITIES } from "@/constants/testIds";
import {
  KEGIATAN_TYPES, typeLabel, timeOptions,
  tanggalPanjang, tanggalSingkat, hhmm, MONTH_SHORT,
  AUDIENCE_OPTIONS, GENDER_FILTER_OPTIONS, AUDIENCE_LABEL,
  phaseOf, phaseGroup, phaseMeta, groupKegiatan,
  MARITAL_FILTER_OPTIONS, AGE_GROUP_OPTIONS, SESSION_LABEL_PRESETS,
  SESSION_DEFAULT_TIME, groupSessions,
} from "./kegiatanUtils";
import KegiatanDetail from "./KegiatanDetail";
import KegiatanFormModal from "./KegiatanFormModal";
import TambahKegiatanView from "./TambahKegiatanView";
import KegiatanBantuanModal from "./KegiatanBantuanModal";
import { ReminderModal } from "./KegiatanExtras";
import { RekapGabunganModal, SalinJadwalModal } from "./SesiExtras";
import Modal from "@/components/Modal";
import ActionModal from "@/components/ActionModal";
import HapusKegiatanDialog from "./HapusKegiatanDialog";
import ListFab, { ListPagination } from "@/components/ListFab";
import BarAksiMelayang, { FilterBarModal } from "@/components/BarAksiMelayang";
import TipsHalaman from "@/components/TipsHalaman";
import useMediaQuery from "@/hooks/useMediaQuery";
import { FormModal as PengumumanFormModal } from "./PengumumanView";

const inp = "w-full h-[46px] px-3.5 rounded-xl border border-[#8A948D] text-base outline-none focus:border-[#14633F] bg-white";
const TIMES = timeOptions();

function todayYmd() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

const HARI_PENDEK = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** Judul ringkas untuk tanggal terpilih di kalender: "Sabtu, 12 Des". */
function judulHari(ymd) {
  const [yy, mm, dd] = String(ymd || "").split("-").map((x) => parseInt(x, 10));
  if (!yy || !mm || !dd) return ymd;
  const dt = new Date(yy, mm - 1, dd);
  return `${HARI_PENDEK[dt.getDay()]}, ${dd} ${MONTH_SHORT[mm - 1]}`;
}

export default function KegiatanView({
  addRequest = 0,
  initialDetailId = null,
  initialView = null,
  onInitialViewHandled,
  onAddRequestHandled,
  onInitialDetailHandled,
  onSubPageChange,
  onBukaTutorial,
  onBukaMejaPresensi,
}) {
  const handledAddRequest = useRef(0);
  const handledInitialDetailId = useRef(null);
  const [month, setMonth] = useState(() => todayYmd().slice(0, 7));
  const [items, setItems] = useState(null);
  const [view, setView] = useState("list");
  const [dayFilter, setDayFilter] = useState("");
  const [dayPick, setDayPick] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [phaseFilter, setPhaseFilter] = useState("all");
  const [showFilter, setShowFilter] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showAddPage, setShowAddPage] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [reminderItem, setReminderItem] = useState(null);
  const [detailKey, setDetailKey] = useState(0);
  const [announcementActivity, setAnnouncementActivity] = useState(null);
  const [announcementPinnedCount, setAnnouncementPinnedCount] = useState(0);
  // FASE 10 — rekap per sesi & salin jadwal sesi
  const [gabunganId, setGabunganId] = useState(null);
  const [salinGroup, setSalinGroup] = useState(null);
  // Mode "Pilih beberapa kegiatan" — masuk lewat tahan lama pada kartu.
  const [modePilih, setModePilih] = useState(false);
  const [selesaiTerbuka, setSelesaiTerbuka] = useState(false);
  const [filterBarOpen, setFilterBarOpen] = useState(false);
  const [aksiBarOpen, setAksiBarOpen] = useState(false);
  // Draf filter untuk jendela Filter (diterapkan lewat "Terapkan").
  const [drafJenis, setDrafJenis] = useState("all");
  const [drafStatus, setDrafStatus] = useState("all");
  // ListFab memakai portal ke body → perlu digating lewat JS, bukan CSS.
  const layarLebar = useMediaQuery("(min-width: 1024px)");

  const load = useCallback(() => {
    setItems(null);
    api.get("/admin/kegiatan")
      .then(({ data }) => setItems(data))
      .catch((e) => { setItems(false); toast.error(formatApiErrorDetail(e.response?.data?.detail)); });
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAnnouncement = useCallback(async (kegiatan) => {
    try {
      const { data } = await api.get("/staff/pengumuman");
      setAnnouncementPinnedCount((data || []).filter((item) => item.pinned).length);
      setAnnouncementActivity(kegiatan);
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    }
  }, []);

  useEffect(() => {
    if (addRequest > handledAddRequest.current) {
      handledAddRequest.current = addRequest;
      setShowAddPage(true);
      onAddRequestHandled?.();
    }
  }, [addRequest, onAddRequestHandled]);

  useEffect(() => {
    if (initialDetailId && initialDetailId !== handledInitialDetailId.current) {
      handledInitialDetailId.current = initialDetailId;
      setDetailId(initialDetailId);
      onInitialDetailHandled?.();
    }
  }, [initialDetailId, onInitialDetailHandled]);

  // Alamat lama /area/admin/kalender → tampilan kalender di Daftar Kegiatan.
  useEffect(() => {
    if (!initialView) return;
    setView(initialView);
    onInitialViewHandled?.();
  }, [initialView, onInitialViewHandled]);

  // Laporkan sub-halaman ke layout supaya jejak halaman di header ikut berubah.
  useEffect(() => {
    if (!onSubPageChange) return;
    if (detailId) onSubPageChange("Detail Kegiatan");
    else if (showAddPage) onSubPageChange("Tambah Kegiatan");
    else if (editItem) onSubPageChange("Ubah Kegiatan");
    else onSubPageChange(null);
  }, [detailId, showAddPage, editItem, onSubPageChange]);

  const [y, m] = month.split("-").map((x) => parseInt(x, 10));
  const shiftMonth = (delta) => {
    let ny = y;
    let nm = m + delta;
    while (nm > 12) { nm -= 12; ny += 1; }
    while (nm < 1) { nm += 12; ny -= 1; }
    setDayFilter("");
    setSelectedIds(new Set());
    setMonth(`${ny}-${String(nm).padStart(2, "0")}`);
  };

  const filtered = useMemo(() => {
    if (!items) return [];
    const term = search.trim().toLocaleLowerCase("id");
    const today = todayYmd();
    return items.filter((k) => {
      if (dayFilter && k.date !== dayFilter) return false;
      if (phaseFilter === "all" && !String(k.date || "").startsWith(month)) return false;
      if (typeFilter !== "all" && k.type !== typeFilter) return false;
      const phase = phaseOf(k);
      if (phaseFilter === "today" && phaseGroup(k) !== "terlaksana") return false;
      if (phaseFilter === "upcoming" && phase !== "akan_datang") return false;
      if (phaseFilter === "completed" && phase !== "selesai") return false;
      if (!term) return true;
      return [k.name, k.teacher, k.location, typeLabel(k.type)]
        .some((value) => String(value || "").toLocaleLowerCase("id").includes(term));
    });
  }, [items, dayFilter, month, typeFilter, phaseFilter, search]);

  // Daftar utama hanya memuat kegiatan hari ini/sedang berlangsung + akan datang.
  // Kegiatan yang sudah lewat (termasuk yang belum ditutup) dan yang selesai
  // dipisah ke tautan "Lihat kegiatan selesai" di bawah daftar.
  const hariIni = todayYmd();
  const aktifItems = useMemo(
    () => filtered.filter((k) => phaseGroup(k) !== "selesai" && String(k.date || "") >= hariIni),
    [filtered, hariIni],
  );
  const selesaiItems = useMemo(
    () => filtered.filter((k) => phaseGroup(k) === "selesai" || String(k.date || "") < hariIni),
    [filtered, hariIni],
  );

  const pageCount = Math.max(1, Math.ceil(aktifItems.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = aktifItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  // Tampilan tabel & slide tetap menampilkan semua kegiatan bulan itu.
  const pageCountAll = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePageAll = Math.min(page, pageCountAll);
  const pagedAll = filtered.slice((safePageAll - 1) * PAGE_SIZE, safePageAll * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, typeFilter, phaseFilter, month, dayFilter]);

  const groups = useMemo(() => groupKegiatan(paged), [paged]);
  const selectedTargets = filtered.filter((k) => selectedIds.has(k.id));
  const selectedVisibleCount = selectedTargets.length;

  // Tahan lama satu kartu → masuk mode pilih dan langsung memilih kartu itu.
  const tahanKartu = (id) => {
    setModePilih(true);
    setSelectedIds((previous) => {
      const next = new Set(previous);
      next.add(id);
      return next;
    });
  };
  const keluarModePilih = () => {
    setModePilih(false);
    setSelectedIds(new Set());
  };

  const openAddPage = () => setShowAddPage(true);

  // Filter lewat jendela bersama (HP). Draf disalin saat jendela dibuka.
  const bukaFilterBar = () => {
    setDrafJenis(typeFilter);
    setDrafStatus(phaseFilter);
    setFilterBarOpen(true);
  };
  const terapkanFilterBar = () => {
    setTypeFilter(drafJenis);
    setPhaseFilter(drafStatus);
    setFilterBarOpen(false);
  };
  const aturUlangFilterBar = () => {
    setDrafJenis("all");
    setDrafStatus("all");
  };
  const filterAktif = typeFilter !== "all" || phaseFilter !== "all";

  // Pindah halaman dari bar melayang + gulir ke atas.
  const gantiHalaman = (target) => {
    setPage(Math.max(1, Math.min(pageCount, target)));
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleStatus = async (k) => {
    try {
      await api.post(`/admin/kegiatan/${k.id}/${k.status === "open" ? "close" : "reopen"}`);
      toast.success(k.status === "open" ? "Kegiatan diselesaikan" : "Kegiatan dibuka kembali");
      load();
      setDetailKey((v) => v + 1);
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  // Hapus satu kegiatan dari halaman Detail — memakai dialog bersama.
  const [hapusTarget, setHapusTarget] = useState(null);
  const [hapusProses, setHapusProses] = useState(false);

  const removeKegiatan = (k) => setHapusTarget([k]);

  const jalankanHapus = async () => {
    const targets = hapusTarget || [];
    if (!targets.length) return;
    setHapusProses(true);
    const deleted = [];
    const failed = [];
    for (const kegiatan of targets) {
      try {
        await api.delete(`/admin/kegiatan/${kegiatan.id}`);
        deleted.push(kegiatan);
      } catch (e) {
        failed.push({ kegiatan, detail: formatApiErrorDetail(e.response?.data?.detail) });
      }
    }
    setSelectedIds((previous) => {
      const next = new Set(previous);
      deleted.forEach((k) => next.delete(k.id));
      return next;
    });
    if (deleted.length) toast.success(`${deleted.length} kegiatan dihapus.`);
    if (failed.length) {
      const failures = failed.map(({ kegiatan, detail }) => `${kegiatan.name}: ${detail}`).join("; ");
      toast.error(`${failed.length} kegiatan gagal dihapus. ${failures}`);
    }
    setHapusProses(false);
    setHapusTarget(null);
    setDetailId(null);
    load();
  };

  // "Pilih semua" hanya untuk kegiatan yang tampil di daftar utama.
  const visibleIds = aktifItems.map((k) => k.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
  const toggleVisibleSelection = () => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (allVisibleSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  };
  const toggleSelection = (id) => setSelectedIds((previous) => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const deleteSelected = async () => {
    const targets = selectedTargets;
    if (!targets.length) return;
    setHapusTarget(targets);
  };

  // Halaman "Tambah Kegiatan" (bukan dropdown).
  if (showAddPage) {
    return (
      <TambahKegiatanView
        onBack={() => setShowAddPage(false)}
        onDone={() => { setShowAddPage(false); load(); }}
        onOpenKegiatan={(id) => { setShowAddPage(false); setDetailId(id); }}
        onBukaTutorial={onBukaTutorial}
      />
    );
  }

  // Semua fitur kegiatan berada DI DALAM halaman detail (klik kegiatan di daftar)
  if (detailId) {
    return (
      <>
        <KegiatanDetail
          key={detailKey}
          kegiatanId={detailId}
          onBack={() => { setDetailId(null); load(); }}
          onChanged={load}
          onEdit={(k) => setEditItem(k)}
          onReminder={(k) => setReminderItem(k)}
          onToggleStatus={toggleStatus}
          onDelete={removeKegiatan}
          onBukaTutorial={onBukaTutorial}
          onBukaMejaPresensi={onBukaMejaPresensi}
          onRekapGabungan={(k) => setGabunganId(k.id)}
          onSalinJadwal={(k) => {
            const grp = (items || []).filter((x) => k.session_group_id && x.session_group_id === k.session_group_id);
            const list = grp.length ? grp.sort((a, b) => (a.session_index ?? 0) - (b.session_index ?? 0)) : [k];
            setSalinGroup({ items: list });
          }}
        />
        {editItem && (
          <KegiatanFormModal
            initial={editItem}
            suggestions={Array.isArray(items) ? items : []}
            onClose={() => setEditItem(null)}
            onDone={() => { setEditItem(null); load(); setDetailKey((v) => v + 1); }}
          />
        )}
        {reminderItem && <ReminderModal kegiatan={reminderItem} onClose={() => setReminderItem(null)} />}
        {gabunganId && <RekapGabunganModal kegiatanId={gabunganId} onClose={() => setGabunganId(null)} />}
        {salinGroup && (
          <SalinJadwalModal group={salinGroup} onClose={() => setSalinGroup(null)}
            onDone={() => { setSalinGroup(null); load(); }} />
        )}
        {hapusTarget && (
          <HapusKegiatanDialog
            targets={hapusTarget}
            deleting={hapusProses}
            onClose={() => setHapusTarget(null)}
            onConfirm={jalankanHapus}
          />
        )}
      </>
    );
  }

  return (
    <div>
      {/* Judul "Kegiatan" tidak diulang di badan halaman — header sudah memuatnya. */}
      <div className="mb-3 flex items-center justify-end">
        <button
          type="button"
          data-testid="kegiatan-add-button"
          onClick={openAddPage}
          className="hidden h-11 items-center gap-1.5 rounded-xl bg-[#0B6B52] px-4 text-sm font-semibold text-white hover:brightness-110 lg:inline-flex"
        >
          <Plus size={17} /> Tambah Kegiatan
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <label className="relative hidden min-w-0 flex-1 lg:block">
          <span className="sr-only">Cari kegiatan</span>
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, pengajar, atau lokasi kegiatan"
            data-testid={ACTIVITIES.search}
            className="h-11 w-full rounded-xl border border-[#8A948D] bg-white pl-11 pr-4 text-base outline-none focus:border-[#14633F]" />
        </label>
        <div className="relative hidden shrink-0 lg:block">
          <button
            type="button"
            onClick={() => setShowFilter((v) => !v)}
            aria-label="Filter kegiatan"
            aria-expanded={showFilter}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 transition-colors ${
              typeFilter !== "all" || phaseFilter !== "all"
                ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]"
                : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F]"
            }`}
          >
            <SlidersHorizontal size={18} />
          </button>
          {showFilter && (
            <div className="absolute right-0 top-[calc(100%+6px)] z-30 w-64 rounded-2xl border border-[#E7E3D8] bg-white p-3 shadow-xl">
              <label htmlFor="kegiatan-type-filter" className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5F6B63]">Jenis</label>
              <select id="kegiatan-type-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}
                data-testid={ACTIVITIES.typeFilter}
                className="h-11 w-full rounded-xl border-2 border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A]">
                <option value="all">Semua jenis</option>
                {KEGIATAN_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
              </select>
              <div className="mb-1 mt-3 text-xs font-bold uppercase tracking-wide text-[#5F6B63]">Status</div>
              <div className="flex flex-wrap gap-1.5" data-testid={ACTIVITIES.phaseFilter}>
                {[
                  { key: "all", label: "Semua" },
                  { key: "upcoming", label: "Akan datang" },
                  { key: "today", label: "Terlaksana" },
                  { key: "completed", label: "Selesai" },
                ].map((f) => {
                  const on = phaseFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      data-testid={`${ACTIVITIES.phasePrefix}-${f.key}`}
                      onClick={() => setPhaseFilter(f.key)}
                      aria-pressed={on}
                      className={`inline-flex h-10 items-center rounded-full px-3 text-xs font-semibold ${
                        on ? "border-2 border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border border-[#D9D4C5] bg-white text-[#5F6B63]"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Filter status kegiatan dipindah ke FAB (bottom bar) */}

      {/* Navigasi bulan + pilihan tampilan dalam satu baris (HP & laptop). */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <button data-testid="button-prev-month" onClick={() => shiftMonth(-1)} aria-label="Bulan sebelumnya" className="h-10 w-10 shrink-0 flex items-center justify-center rounded-xl border border-[#E7E3D8] bg-white hover:border-[#14633F]"><ChevronLeft size={18} /></button>
          <div className="min-w-0 flex-1 truncate text-center font-semibold text-[#14201A] lg:min-w-[150px]">{MONTH_SHORT[m - 1]} {y}</div>
          <button data-testid="button-next-month" onClick={() => shiftMonth(1)} aria-label="Bulan berikutnya" className="h-10 w-10 shrink-0 flex items-center justify-center rounded-xl border border-[#E7E3D8] bg-white hover:border-[#14633F]"><ChevronRight size={18} /></button>
        </div>
        <div className="hidden shrink-0 items-center gap-1 rounded-xl border border-[#E7E3D8] bg-white p-1 lg:flex">
          <button data-testid="view-list" onClick={() => setView("list")} className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-semibold ${view === "list" ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63]"}`}><List size={16} /> Daftar</button>
          <button data-testid="view-calendar" onClick={() => setView("calendar")} className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-semibold ${view === "calendar" ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63]"}`}><Grid3x3 size={16} /> Kalender</button>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-[#E7E3D8] bg-white p-1 lg:hidden">
          <button data-testid="view-list-mobile" onClick={() => setView("list")} aria-label="Tampilan daftar" className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${view === "list" ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63]"}`}><List size={18} /></button>
          <button data-testid="view-calendar-mobile" onClick={() => setView("calendar")} aria-label="Tampilan kalender" className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${view === "calendar" ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63]"}`}><Grid3x3 size={18} /></button>
        </div>
      </div>

      <TipsHalaman halaman="kegiatan" />

      {view === "calendar" && (
        <CalendarMonth
          year={y}
          month={m}
          items={items || []}
          picked={dayPick}
          onPick={(ymd) => setDayPick((prev) => (prev === ymd ? "" : ymd))}
          onToday={() => { setMonth(todayYmd().slice(0, 7)); setDayPick(todayYmd()); }}
          onOpen={(id) => setDetailId(id)}
          onAnnounce={openAnnouncement}
        />
      )}

      {dayFilter && (
        <div className="mb-3 flex items-center gap-2 text-sm">
          <span className="text-[#5F6B63]">Menampilkan:</span>
          <span className="font-semibold text-[#0E4E31]">{tanggalPanjang(dayFilter)}</span>
          <button onClick={() => setDayFilter("")} className="text-[#A32A2A] font-semibold hover:underline">Tampilkan semua</button>
        </div>
      )}

      {/* List */}
      {view === "calendar" ? null : items === null ? (
        <div className="p-16 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={30} /></div>
      ) : items === false ? (
        <div className="rounded-2xl border border-[#FBE5E3] bg-white p-8 text-center">
          <p className="text-sm text-[#5F6B63]">Daftar kegiatan gagal dimuat.</p>
          <button type="button" onClick={load} className="mt-3 min-h-11 rounded-xl bg-[#14633F] px-4 font-semibold text-white">Coba lagi</button>
        </div>
      ) : (
        <div className="kegiatan-tampilan-masuk">
          {/* Mode pilih: bar atas berubah menjadi × / N dipilih / Pilih semua. */}
          {modePilih && (
            <div className="mb-3 flex items-center gap-1 rounded-xl border border-[#E7E3D8] bg-white px-1.5 py-1"
              data-testid="kegiatan-pilih-bar">
              <button type="button" onClick={keluarModePilih} aria-label="Keluar mode pilih"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6]">
                <X size={20} />
              </button>
              <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#14201A]"
                data-testid="kegiatan-pilih-jumlah">
                {selectedVisibleCount} dipilih
              </span>
              <button type="button" onClick={toggleVisibleSelection} data-testid={ACTIVITIES.selectAll}
                className="min-h-10 shrink-0 rounded-lg px-2.5 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
                {allVisibleSelected ? "Batal pilih semua" : "Pilih semua"}
              </button>
            </div>
          )}

          {/* Aksi mode pilih versi laptop (bar melayang hanya untuk HP). */}
          {modePilih && (
            <div className="mb-3 hidden items-center gap-2 rounded-xl bg-[#14201A] px-3 py-2 lg:flex"
              data-testid="kegiatan-aksi-pilih-desktop">
              <span className="min-w-0 flex-1 text-sm font-semibold text-white">{selectedVisibleCount} dipilih</span>
              {selectedVisibleCount === 1 && (
                <button type="button" onClick={() => openAnnouncement(selectedTargets[0])}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-white hover:bg-white/10">
                  <Megaphone size={15} /> Umumkan
                </button>
              )}
              {selectedVisibleCount === 1 && (
                <button type="button" onClick={() => setEditItem(selectedTargets[0])}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-white hover:bg-white/10">
                  <Pencil size={15} /> Ubah
                </button>
              )}
              {selectedVisibleCount > 0 && (
                <button type="button" onClick={deleteSelected}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-[#FF9B9B] hover:bg-white/10">
                  <Trash2 size={15} /> Hapus
                </button>
              )}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E7E3D8] p-10 text-center text-[#5F6B63]">
              {search || typeFilter !== "all" || phaseFilter !== "all" || dayFilter
                ? "Tidak ada kegiatan yang cocok dengan pencarian atau filter."
                : "Belum ada kegiatan pada periode ini."}
            </div>
          ) : view === "table" ? (
            <div className="overflow-x-auto rounded-2xl border border-[#E7E3D8] bg-white" data-testid="kegiatan-tabel">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#E7E3D8] bg-[#F6F4EE] text-xs font-semibold text-[#5F6B63]">
                  <tr>
                    <th className="px-3 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5">Nama</th>
                    <th className="px-3 py-2.5">Jam</th>
                    <th className="px-3 py-2.5">Lokasi</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEE6]">
                  {pagedAll.map((k) => (
                    <tr key={k.id} className="cursor-pointer hover:bg-[#F6F4EE]" onClick={() => setDetailId(k.id)}>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#5F6B63]">{tanggalSingkat(k.date)}</td>
                      <td className="px-3 py-2.5 font-semibold text-[#14201A]">{k.name}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#5F6B63]">{k.start_time}–{k.end_time}</td>
                      <td className="px-3 py-2.5 text-[#5F6B63]">{k.location || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#5F6B63]">{phaseMeta(phaseOf(k)).badge}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <button
                          type="button"
                          data-testid={`${ACTIVITIES.announceButtonPrefix}-${k.id}`}
                          onClick={(event) => { event.stopPropagation(); openAnnouncement(k); }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#14633F] px-2.5 text-xs font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]"
                        >
                          <Megaphone size={14} /> Umumkan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : view === "slide" ? (
            <div className="space-y-3" data-testid="kegiatan-slide">
              {pagedAll.map((k) => (
                <div key={k.id} className="flex min-w-0 items-center gap-2 rounded-2xl border border-[#E7E3D8] bg-white p-3 hover:border-[#14633F] sm:p-5">
                  <button type="button" onClick={() => setDetailId(k.id)} className="min-w-0 flex-1 text-left">
                    <div className="text-xs font-semibold text-[#5F6B63]">{tanggalPanjang(k.date)}</div>
                    <div className="mt-1 truncate font-heading text-lg font-bold text-[#14201A]">{k.name}</div>
                    <div className="mt-1 text-sm text-[#5F6B63]">
                      {k.start_time}–{k.end_time} WITA{k.location ? ` · ${k.location}` : ""}
                    </div>
                  </button>
                  <button
                    type="button"
                    data-testid={`${ACTIVITIES.announceButtonPrefix}-${k.id}`}
                    onClick={() => openAnnouncement(k)}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-[#14633F] px-2 text-[11px] font-semibold text-[#0E4E31] hover:bg-[#E3F3EA] sm:gap-1.5 sm:px-2.5 sm:text-xs"
                  >
                    <Megaphone size={14} /> Umumkan
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Dua bagian saja: Terlaksana dan Akan datang. */}
              {groups.filter((g) => g.key !== "selesai" && g.items.length > 0).map((g) => (
                <section key={g.key} className="mb-5" data-testid={`kegiatan-group-${g.key}`}>
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-[13px] font-bold text-[#14201A]">{g.label}</span>
                    <span className="text-[13px] font-bold text-[#5F6B63]">· {g.items.length}</span>
                  </div>
                  <div className="grid gap-2.5">
                    {groupSessions(g.items).map((grp, i) => (
                      grp.single
                        ? <KegiatanCard key={grp.key} k={grp.k}
                            modePilih={modePilih}
                            selected={selectedIds.has(grp.k.id)}
                            onSelect={() => toggleSelection(grp.k.id)}
                            onOpen={() => setDetailId(grp.k.id)}
                            onTahan={() => tahanKartu(grp.k.id)}
                            delay={Math.min(i, 6) * 40}
                            onAnnounce={openAnnouncement} />
                        : <SessionGroupCard key={grp.key} group={grp} modePilih={modePilih}
                            selectedIds={selectedIds} onToggle={toggleSelection}
                            onOpen={setDetailId} onOpenGabungan={setGabunganId}
                            onAnnounce={openAnnouncement} />
                    ))}
                  </div>
                </section>
              ))}

              {aktifItems.length === 0 && (
                <div className="rounded-2xl border border-[#E7E3D8] bg-white p-8 text-center text-sm text-[#5F6B63]">
                  Tidak ada kegiatan yang sedang berlangsung atau akan datang pada periode ini.
                </div>
              )}

              {/* Tautan kecil di tengah: buka daftar kegiatan selesai bulan ini. */}
              {selesaiItems.length > 0 && (
                <div className="mb-4 flex justify-center">
                  <button
                    type="button"
                    data-testid="kegiatan-selesai-toggle"
                    onClick={() => setSelesaiTerbuka((v) => !v)}
                    aria-expanded={selesaiTerbuka}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-[#5F6B63] hover:bg-[#F0EEE6] hover:text-[#0E4E31]"
                  >
                    <CalendarDays size={14} />
                    {selesaiTerbuka ? "Sembunyikan kegiatan selesai" : `Lihat kegiatan selesai (${selesaiItems.length})`}
                  </button>
                </div>
              )}

              {selesaiTerbuka && selesaiItems.length > 0 && (
                <section className="mb-4" data-testid="kegiatan-group-selesai">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-[13px] font-bold text-[#14201A]">Selesai</span>
                    <span className="text-[13px] font-bold text-[#5F6B63]">· {selesaiItems.length}</span>
                  </div>
                  <div className="grid gap-2.5">
                    {groupSessions(selesaiItems).map((grp, i) => (
                      grp.single
                        ? <KegiatanCard key={grp.key} k={grp.k}
                            modePilih={modePilih}
                            selected={selectedIds.has(grp.k.id)}
                            onSelect={() => toggleSelection(grp.k.id)}
                            onOpen={() => setDetailId(grp.k.id)}
                            onTahan={() => tahanKartu(grp.k.id)}
                            delay={Math.min(i, 6) * 40}
                            onAnnounce={openAnnouncement} />
                        : <SessionGroupCard key={grp.key} group={grp} modePilih={modePilih}
                            selectedIds={selectedIds} onToggle={toggleSelection}
                            onOpen={setDetailId} onOpenGabungan={setGabunganId}
                            onAnnounce={openAnnouncement} />
                    ))}
                  </div>
                </section>
              )}

              <ListPagination
                page={safePage}
                pageCount={pageCount}
                onPrev={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(pageCount, p + 1))}
                total={aktifItems.length}
                pageSize={PAGE_SIZE}
              />
            </>
          )}
        </div>
      )}

      {/* Tombol tambah melayang lama diganti BarAksiMelayang di HP.
          ListFab memakai portal ke body, jadi harus digating lewat JS. */}
      {layarLebar && <ListFab onAdd={openAddPage} addLabel="Tambah Kegiatan" />}

      {/* Ruang kosong di akhir daftar setinggi bar melayang + jarak aman,
          supaya bar tidak menimpa kartu terakhir (termasuk di HP kecil). */}
      <div aria-hidden="true" className="h-[calc(3.25rem+1.5rem)] lg:hidden" />

      {modePilih ? (
        <BarAksiPilih
          jumlah={selectedVisibleCount}
          onUmumkan={selectedVisibleCount === 1 ? () => openAnnouncement(selectedTargets[0]) : null}
          onUbah={selectedVisibleCount === 1 ? () => setEditItem(selectedTargets[0]) : null}
          onHapus={selectedVisibleCount > 0 ? deleteSelected : null}
        />
      ) : (
        <BarAksiMelayang
          testid="kegiatan-bar"
          cari={{
            nilai: search,
            onChange: setSearch,
            placeholder: "Cari kegiatan",
          }}
          filter={{ aktif: filterAktif, onBuka: bukaFilterBar }}
          tambah={{ onClick: openAddPage, label: "Tambah kegiatan" }}
          halaman={{
            page: safePage,
            pageCount,
            onPrev: () => gantiHalaman(safePage - 1),
            onNext: () => gantiHalaman(safePage + 1),
          }}
          aksi={{ onClick: () => setAksiBarOpen(true), label: "Aksi lainnya" }}
        />
      )}

      <FilterBarModal
        open={filterBarOpen}
        onClose={() => setFilterBarOpen(false)}
        onReset={aturUlangFilterBar}
        onApply={terapkanFilterBar}
        testid="kegiatan-filter-bar"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="kegiatan-jenis-bar" className="mb-1.5 block text-xs font-semibold text-[#5F6B63]">Jenis</label>
            <select id="kegiatan-jenis-bar" value={drafJenis} onChange={(e) => setDrafJenis(e.target.value)}
              data-testid="kegiatan-filter-bar-jenis"
              className="h-11 w-full rounded-xl border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A]">
              <option value="all">Semua jenis</option>
              {KEGIATAN_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
          </div>
          <div>
            <div className="mb-1.5 text-xs font-semibold text-[#5F6B63]">Status</div>
            <div className="flex flex-wrap gap-1.5" data-testid="kegiatan-filter-bar-status">
              {[
                { key: "all", label: "Semua" },
                { key: "upcoming", label: "Akan datang" },
                { key: "today", label: "Terlaksana" },
                { key: "completed", label: "Selesai" },
              ].map((f) => {
                const on = drafStatus === f.key;
                return (
                  <button key={f.key} type="button" onClick={() => setDrafStatus(f.key)}
                    aria-pressed={on}
                    data-testid={`kegiatan-filter-bar-status-${f.key}`}
                    className={`inline-flex h-10 items-center rounded-full px-3 text-xs font-semibold ${
                      on ? "border-2 border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border border-[#D9D4C5] bg-white text-[#5F6B63]"
                    }`}>
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </FilterBarModal>

      {aksiBarOpen && (
        <ActionModal
          testid="kegiatan-bar-aksi"
          title="Aksi"
          onClose={() => setAksiBarOpen(false)}
          actions={[
            {
              key: "pilih", testid: "kegiatan-bar-aksi-pilih",
              label: modePilih ? "Selesai pilih beberapa" : "Pilih beberapa kegiatan",
              icon: CheckSquare,
              onClick: () => { setModePilih((v) => !v); setSelectedIds(new Set()); },
            },
            { key: "list", testid: "kegiatan-bar-aksi-list", label: "Tampilan daftar", icon: List,
              onClick: () => setView("list") },
            { key: "table", testid: "kegiatan-bar-aksi-table", label: "Tampilan tabel", icon: Table2,
              onClick: () => setView("table") },
            { key: "slide", testid: "kegiatan-bar-aksi-slide", label: "Tampilan slide", icon: Presentation,
              onClick: () => setView("slide") },
            { key: "refresh", testid: "kegiatan-bar-aksi-refresh", label: "Segarkan", icon: RefreshCw,
              onClick: () => load() },
            { key: "panduan", testid: ACTIVITIES.helpButton, label: "Animasi panduan", icon: Play,
              onClick: () => setShowHelp(true) },
          ]}
        />
      )}

      {hapusTarget && (
        <HapusKegiatanDialog
          targets={hapusTarget}
          deleting={hapusProses}
          onClose={() => setHapusTarget(null)}
          onConfirm={jalankanHapus}
        />
      )}
      {showHelp && <KegiatanBantuanModal onClose={() => setShowHelp(false)} />}
      {/* Ubah satu kegiatan langsung dari daftar (mode pilih → Ubah). */}
      {editItem && (
        <KegiatanFormModal
          initial={editItem}
          suggestions={Array.isArray(items) ? items : []}
          onClose={() => setEditItem(null)}
          onDone={() => { setEditItem(null); setModePilih(false); setSelectedIds(new Set()); load(); }}
        />
      )}
      {gabunganId && <RekapGabunganModal kegiatanId={gabunganId} onClose={() => setGabunganId(null)} />}
      {salinGroup && (
        <SalinJadwalModal group={salinGroup} onClose={() => setSalinGroup(null)}
          onDone={(res) => {
            setSalinGroup(null);
            const d = res?.dates?.[0];
            if (d && d.slice(0, 7) !== month) { setDayFilter(""); setMonth(d.slice(0, 7)); } else load();
          }} />
      )}
      {announcementActivity && (
        <PengumumanFormModal
          kegiatanOptions={items || []}
          selectedKegiatanId={announcementActivity.id}
          fromActivity
          pinnedCount={announcementPinnedCount}
          onClose={() => setAnnouncementActivity(null)}
          onDone={() => setAnnouncementActivity(null)}
        />
      )}
    </div>
  );
}

function FilterBadges({ k }) {
  const labels = k.filter_labels || [];
  if (!labels.length) return null;
  return (
    <>
      {labels.map((l) => (
        <span key={l} data-testid="keg-filter-badge"
          className="inline-flex shrink-0 items-center rounded-full bg-[#F0EEE6] px-2 py-0.5 text-[11px] font-semibold text-[#3A4540]">{l}</span>
      ))}
    </>
  );
}

const MAPS_URL = (k) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.maps_query || k.location)}`;

/**
 * Dialog hapus kegiatan dipindah ke HapusKegiatanDialog.jsx agar dipakai
 * bersama oleh daftar (pilih beberapa) dan menu Aksi di halaman Detail.
 */

function DateBlock({ k, muted = false }) {
  const [, mm, dd] = String(k.date || "").split("-");
  const month = MONTH_SHORT[(parseInt(mm, 10) || 1) - 1];
  const meta = phaseMeta(phaseGroup(k));
  return (
    <div
      data-testid={`${ACTIVITIES.datePrefix}-${k.id}`}
      className="flex h-[60px] w-[52px] shrink-0 flex-col items-center justify-center rounded-[14px] text-center text-white"
      style={{ backgroundColor: muted ? "#4A5650" : meta.solid }}
    >
      <span className="text-[22px] font-bold leading-none tabular-nums">{Number(dd) || "—"}</span>
      <span className="mt-1 text-[11px] font-semibold uppercase tracking-wide">{month}</span>
    </div>
  );
}

/** Jam gaya Indonesia: "19.30–21.00". */
function jamRentang(k) {
  const rapikan = (t) => String(t || "").slice(0, 5).replace(":", ".");
  if (!k?.start_time) return "";
  return `${rapikan(k.start_time)}–${rapikan(k.end_time)}`;
}

/** Judul tanggal kalender: "Sabtu, 12 Des". */
function tanggalHariSingkat(ymd) {
  if (!ymd) return "-";
  const [y, m, d] = String(ymd).slice(0, 10).split("-").map((x) => parseInt(x, 10));
  const dt = new Date(y, m - 1, d);
  const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][dt.getDay()];
  return `${hari}, ${d} ${MONTH_SHORT[m - 1]}`;
}

/** Tahan lama (long press) → jalankan aksi; klik biasa tetap jalan. */
function useTahanLama(onTahan, onKlik) {
  const timerRef = useRef(null);
  const tahanRef = useRef(false);
  const mulai = () => {
    tahanRef.current = false;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      tahanRef.current = true;
      onTahan?.();
    }, 450);
  };
  const batal = () => clearTimeout(timerRef.current);
  const klik = () => {
    batal();
    if (tahanRef.current) { tahanRef.current = false; return; }
    onKlik?.();
  };
  useEffect(() => () => clearTimeout(timerRef.current), []);
  return {
    onPointerDown: mulai,
    onPointerUp: batal,
    onPointerLeave: batal,
    onPointerCancel: batal,
    onContextMenu: (e) => e.preventDefault(),
    onClick: klik,
  };
}

/**
 * Kartu kegiatan — SATU pola untuk semua status.
 * Baris atas: kotak tanggal · nama penuh (maks 2 baris) + jam · label status.
 * Garis pemisah, lalu baris bawah: jumlah absen (atau "Belum dimulai") + Umumkan.
 */
function KegiatanCard({ k, modePilih, selected, onSelect, onOpen, onTahan, onAnnounce, delay = 0 }) {
  const group = phaseGroup(k);
  const meta = phaseMeta(group);
  const counts = k.counts || {};
  const sudah = counts.hadir ?? 0;
  const total = counts.total ?? 0;
  const tahan = useTahanLama(onTahan, onOpen);

  return (
    <div
      role="button"
      tabIndex={0}
      {...tahan}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); }
      }}
      aria-label={`Buka detail kegiatan ${k.name}`}
      data-testid={`kegiatan-card-${k.id}`}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
      className={`kegiatan-kartu-masuk flex cursor-pointer select-none items-stretch gap-2.5 rounded-[18px] border bg-white p-3 outline-none transition-colors hover:border-[#14633F] focus-visible:border-[#14633F] focus-visible:ring-2 focus-visible:ring-[#14633F] focus-visible:ring-offset-1 ${
        selected ? "border-[#14633F] bg-[#F6F4EE]" : "border-[#E7E3D8]"
      }`}
    >
      {modePilih && (
        <label
          className="flex w-6 shrink-0 items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          title={`Pilih kegiatan ${k.name}`}
        >
          <input
            type="checkbox"
            checked={selected}
            onChange={onSelect}
            aria-label={`Pilih kegiatan ${k.name}`}
            data-testid={`${ACTIVITIES.checkboxPrefix}-${k.id}`}
            className="h-5 w-5 accent-[#14633F]"
          />
        </label>
      )}

      <DateBlock k={k} muted={group === "selesai"} />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="line-clamp-2 text-[15px] font-bold leading-snug text-[#14201A]">{k.name}</div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#5F6B63]">
              <Clock size={12} className="shrink-0" /> {jamRentang(k)}
            </div>
          </div>
          <span
            className="mt-0.5 inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold"
            style={{ backgroundColor: meta.iconBg, color: meta.iconColor }}
          >
            {meta.badge}
          </span>
        </div>

        <div className="my-2 border-t border-[#F0EEE6]" aria-hidden="true" />

        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 text-[12px] text-[#5F6B63]">
            {group === "akan_datang" ? (
              "Belum dimulai"
            ) : (
              <>
                <b className="text-[13px] font-bold tabular-nums text-[#14201A]">{sudah}</b>
                {" dari "}
                <b className="text-[13px] font-bold tabular-nums text-[#14201A]">{total}</b>
                {" sudah absen"}
              </>
            )}
          </span>
          <button
            type="button"
            data-testid={`${ACTIVITIES.announceButtonPrefix}-${k.id}`}
            onClick={(event) => { event.stopPropagation(); onAnnounce?.(k); }}
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#14633F] px-2.5 text-[11.5px] font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]"
          >
            <Megaphone size={13} /> Umumkan
          </button>
        </div>
      </div>
    </div>
  );
}

/** Bar aksi gelap saat mode pilih — menggantikan bar melayang. */
function BarAksiPilih({ jumlah, onUmumkan, onUbah, onHapus }) {
  return (
    <div
      className="kegiatan-aksi-naik pointer-events-none fixed inset-x-0 z-30 px-4 lg:hidden"
      style={{ bottom: "calc(var(--ek-nav-total, 4rem) + 0.5rem + env(safe-area-inset-bottom))" }}
      data-testid="kegiatan-aksi-pilih"
    >
      <div className="pointer-events-auto mx-auto flex h-[52px] max-w-lg items-center gap-1 rounded-full bg-[#14201A] px-2 shadow-[0_6px_20px_rgba(20,32,26,0.28)]">
        <span className="min-w-0 flex-1 truncate pl-2 text-sm font-semibold text-white">
          {jumlah} dipilih
        </span>
        {onUmumkan && (
          <button type="button" onClick={onUmumkan} data-testid="kegiatan-aksi-umumkan"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-white hover:bg-white/10">
            <Megaphone size={15} /> Umumkan
          </button>
        )}
        {onUbah && (
          <button type="button" onClick={onUbah} data-testid="kegiatan-aksi-ubah"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-white hover:bg-white/10">
            <Pencil size={15} /> Ubah
          </button>
        )}
        {onHapus && (
          <button type="button" onClick={onHapus} data-testid={ACTIVITIES.deleteSelected}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-[#FF9B9B] hover:bg-white/10">
            <Trash2 size={15} /> Hapus
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * FASE 9 — Kegiatan 1 hari BEBERAPA WAKTU/SESI (pagi/sore/malam).
 *
 * Setiap sesi punya absensi, rekap, kode akses & barcode SENDIRI, sehingga
 * peserta yang hadir sesi pagi tidak otomatis terhitung hadir di sesi lain.
 * Daftar hanya menampilkan ringkasan; rekap per sesi & salin jadwal ada di detail.
 */
function SessionGroupCard({ group, modePilih, selectedIds, onToggle, onOpen, onOpenGabungan, onAnnounce }) {
  const first = group.items[0];
  const times = group.items.map((k) => k.start_time).filter(Boolean);
  const range = times.length ? `${times[0]}–${group.items[group.items.length - 1].end_time}` : "";
  return (
    <div
      className="rounded-[18px] border border-[#E7E3D8] bg-white p-3"
      data-testid={`kegiatan-sesi-group-${first.session_group_id}`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenGabungan?.(first.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpenGabungan?.(first.id); }
        }}
        aria-label={`Buka rekap gabungan semua sesi ${first.base_name || first.name}`}
        data-testid={`kegiatan-sesi-group-header-${first.session_group_id}`}
        className="flex cursor-pointer items-center gap-2.5 rounded-xl outline-none transition-colors hover:bg-[#F6F4EE] focus-visible:ring-2 focus-visible:ring-[#14633F]"
      >
        <DateBlock k={first} />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[15px] font-bold leading-snug text-[#14201A]">
            {first.base_name || first.name}
          </div>
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5F6B63]">
            {range && (
              <span className="inline-flex shrink-0 items-center gap-1">
                <Clock size={12} /> {range.replace(/:/g, ".")}
              </span>
            )}
            <span className="shrink-0 rounded-full bg-[#F0EEE6] px-2 py-0.5 text-[10.5px] font-bold text-[#3A4540]">
              {group.items.length} sesi
            </span>
          </div>
        </div>
        <ChevronRight size={18} className="shrink-0 text-[#D9D4C5]" />
      </div>

      <ul className="mt-2 divide-y divide-[#F0EEE6] border-t border-[#F0EEE6]">
        {group.items.map((k) => {
          const meta = phaseMeta(phaseOf(k));
          const counts = k.counts || {};
          return (
            <li key={k.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => onOpen(k.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(k.id); }
                }}
                aria-label={`Buka detail sesi ${k.session_label || ""} ${first.base_name || first.name}`}
                data-testid={`kegiatan-card-${k.id}`}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-2 outline-none transition-colors hover:bg-[#F6F4EE] focus-visible:bg-[#F6F4EE] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#14633F]"
              >
                {modePilih && (
                  <label
                    className="flex w-6 shrink-0 items-center justify-center"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    title={`Pilih sesi ${k.session_label || ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.has(k.id)}
                      onChange={() => onToggle(k.id)}
                      aria-label={`Pilih sesi ${k.session_label || ""}`}
                      data-testid={`${ACTIVITIES.checkboxPrefix}-${k.id}`}
                      className="h-5 w-5 accent-[#14633F]"
                    />
                  </label>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="shrink-0 text-[12px] font-bold text-[#0E4E31]">{k.session_label || "Sesi"}</span>
                    <span className="min-w-0 truncate text-[11.5px] text-[#5F6B63]">
                      <Clock size={11} className="mr-0.5 inline" /> {jamRentang(k)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#5F6B63]">
                    {phaseGroup(k) === "akan_datang" ? "Belum dimulai" : (
                      <>
                        <b className="font-bold tabular-nums text-[#14201A]">{counts.hadir ?? 0}</b>
                        {" dari "}
                        <b className="font-bold tabular-nums text-[#14201A]">{counts.total ?? 0}</b>
                        {" sudah absen"}
                      </>
                    )}
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${meta.cls}`}>{meta.badge}</span>
                <button
                  type="button"
                  data-testid={`${ACTIVITIES.announceButtonPrefix}-${k.id}`}
                  onClick={(event) => { event.stopPropagation(); onAnnounce?.(k); }}
                  onKeyDown={(event) => event.stopPropagation()}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-[#14633F] px-2 text-[11px] font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]"
                >
                  <Megaphone size={13} /> Umumkan
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}


/**
 * Kisi kalender bulan (Sen–Min) + daftar kegiatan tanggal terpilih di bawahnya.
 * Titik hijau = ada kegiatan yang sudah lewat, biru = akan datang.
 * Hari ini = lingkaran garis hijau; tanggal terpilih = lingkaran hijau penuh.
 */
function CalendarMonth({ year, month, items, picked, onPick, onToday, onOpen, onAnnounce }) {
  const first = new Date(year, month - 1, 1);
  // Senin = kolom pertama → geser hari Minggu (0) ke kolom terakhir.
  const startDow = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  const pad = (d) => `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const today = todayYmd();

  // Kegiatan bersesi digabung menjadi satu penanda per kegiatan.
  const byDate = useMemo(() => {
    const map = {};
    (items || []).forEach((k) => {
      const key = k.date;
      if (!key) return;
      const grup = k.session_group_id;
      const list = map[key] || (map[key] = []);
      if (grup) {
        const ada = list.find((x) => x.session_group_id === grup);
        if (ada) {
          if (String(k.start_time || "") < String(ada.start_time || "")) {
            ada.start_time = k.start_time;
            ada.end_time = k.end_time;
          }
          return;
        }
      }
      list.push({ ...k });
    });
    Object.values(map).forEach((list) => list.sort(
      (a, b) => String(a.start_time || "").localeCompare(String(b.start_time || ""))));
    return map;
  }, [items]);

  const hariTerpilih = picked ? (byDate[picked] || []) : [];

  return (
    <div className="kegiatan-tampilan-masuk">
      <div className="mb-3 rounded-2xl border border-[#E7E3D8] bg-white p-2.5" data-testid="calendar-month">
        <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#5F6B63]">
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => <div key={h} className="py-1">{h}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={`e${i}`} />;
            const ymd = pad(d);
            const list = byDate[ymd] || [];
            const isToday = ymd === today;
            const isPicked = ymd === picked;
            const adaLewat = list.some((k) => phaseGroup(k) !== "akan_datang");
            const adaDepan = list.some((k) => phaseGroup(k) === "akan_datang");
            return (
              <button
                key={ymd}
                data-testid={`cal-day-${ymd}`}
                onClick={() => onPick(ymd)}
                aria-label={`${d} ${MONTH_SHORT[month - 1]} ${year}, ${list.length} kegiatan`}
                aria-pressed={isPicked}
                className="flex min-h-[46px] flex-col items-center justify-start gap-1 rounded-lg py-1 transition-colors hover:bg-[#F6F4EE]"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[12.5px] leading-none ${
                    isPicked
                      ? "bg-[#14633F] font-bold text-white"
                      : isToday
                        ? "border-2 border-[#14633F] font-bold text-[#0E4E31]"
                        : "font-semibold text-[#14201A]"
                  }`}
                >
                  {d}
                </span>
                <span className="flex h-1.5 items-center gap-0.5">
                  {adaLewat && <i className="h-1.5 w-1.5 rounded-full bg-[#14633F]" aria-hidden="true" />}
                  {adaDepan && <i className="h-1.5 w-1.5 rounded-full bg-[#1D4F91]" aria-hidden="true" />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#F0EEE6] pt-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[#5F6B63]">
            <span className="inline-flex items-center gap-1">
              <i className="h-2 w-2 rounded-full bg-[#14633F]" aria-hidden="true" /> Sudah lewat
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="h-2 w-2 rounded-full bg-[#1D4F91]" aria-hidden="true" /> Akan datang
            </span>
          </div>
          <button type="button" data-testid="calendar-today" onClick={onToday}
            className="min-h-8 shrink-0 rounded-lg border border-[#E7E3D8] bg-white px-2.5 text-[11px] font-semibold text-[#0E4E31] hover:border-[#14633F]">
            Hari ini
          </button>
        </div>
      </div>

      {picked && (
        <section className="mb-4" data-testid="kalender-hari">
          <div className="mb-2 flex items-baseline gap-1.5">
            <h3 className="text-[13px] font-bold text-[#14201A]">{tanggalHariSingkat(picked)}</h3>
            <span className="text-[13px] font-bold text-[#5F6B63]">· {hariTerpilih.length} kegiatan</span>
          </div>
          {hariTerpilih.length === 0 ? (
            <p className="rounded-xl border border-[#E7E3D8] bg-white px-3 py-4 text-center text-sm text-[#5F6B63]">
              Belum ada kegiatan pada tanggal ini.
            </p>
          ) : (
            <div className="grid gap-2.5">
              {hariTerpilih.map((k) => (
                <KegiatanCard key={k.id} k={k} modePilih={false} selected={false}
                  onSelect={() => {}} onOpen={() => onOpen(k.id)} onAnnounce={onAnnounce} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function ModalShell({ title, children, onClose, testid, wide }) {
  return (
    <Modal
      onClose={onClose}
      title={title}
      testid={testid}
      maxWidth={wide ? 960 : 640}
      bodyClassName="bg-[#F6F4EE] p-5"
    >
      {children}
    </Modal>
  );
}


const STATUS_BTN = {
  hadir: { label: "Hadir", on: "bg-[#14633F] text-white", off: "text-[#14633F]" },
  izin: { label: "Izin", on: "bg-[#8A5A00] text-white", off: "text-[#6B4500]" },
  sakit: { label: "Sakit", on: "bg-[#1D4F91] text-white", off: "text-[#1D4F91]" },
  alpha: { label: "Alpha", on: "bg-[#A32A2A] text-white", off: "text-[#A32A2A]" },
};

export function AbsensiModal({ kegiatanId, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  // Kolom cari memakai jeda 300 ms sebelum menyaring (debounce).
  const [qDebounced, setQDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);
  const [busy, setBusy] = useState(null);
  const [openManual, setOpenManual] = useState(true);

  const load = useCallback(() => {
    api.get(`/admin/kegiatan/${kegiatanId}/rekap`)
      .then(({ data: d }) => setData(d))
      .catch((e) => toast.error(formatApiErrorDetail(e.response?.data?.detail)));
  }, [kegiatanId]);

  useEffect(() => { load(); }, [load]);

  const mark = async (userId, status) => {
    setBusy(userId + status);
    try {
      const { data: res } = await api.post(`/admin/kegiatan/${kegiatanId}/absen`, { user_id: userId, status });
      // Fase 7: notifikasi HANYA untuk status "hadir" (izin & alpha tanpa notifikasi).
      if (res?.message) toast.success(res.message);
      await load();
      if (onChanged) onChanged();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBusy(null); }
  };

  const rows = useMemo(() => {
    if (!data) return [];
    const t = qDebounced.trim().toLowerCase();
    return t ? data.rows.filter((r) => (r.name || "").toLowerCase().includes(t)) : data.rows;
  }, [data, qDebounced]);

  const k = data?.kegiatan;
  const c = data?.counts || {};
  const alphaAllowed = Boolean(k && (
    k.status !== "open"
    || Date.now() >= Date.parse(`${k.date}T${k.end_time}:00+08:00`)
  ));

  return (
    <ModalShell title={k ? k.name : "Absensi"} onClose={onClose} testid="modal-absensi" wide>
      {!data ? (
        <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <div className="rounded-xl bg-[#F0EEE6] p-3 text-center"><div className="text-xl font-bold text-[#14201A]">{c.total}</div><div className="text-xs text-[#5F6B63]">Total</div></div>
            <div className="rounded-xl bg-[#E3F3EA] p-3 text-center"><div className="text-xl font-bold text-[#0E4E31]">{c.hadir}</div><div className="text-xs text-[#5F6B63]">Hadir</div></div>
            <div className="rounded-xl bg-[#FBF1D6] p-3 text-center"><div className="text-xl font-bold text-[#6B4500]">{c.izin}</div><div className="text-xs text-[#5F6B63]">Izin</div></div>
            <div className="rounded-xl bg-[#E3EEFB] p-3 text-center"><div className="text-xl font-bold text-[#1D4F91]">{c.sakit || 0}</div><div className="text-xs text-[#5F6B63]">Sakit</div></div>
            <div className="rounded-xl bg-[#FBE5E3] p-3 text-center"><div className="text-xl font-bold text-[#A32A2A]">{c.alpha}</div><div className="text-xs text-[#5F6B63]">Alpha</div></div>
          </div>

          {/* Absen manual — bisa dibuka/tutup */}
          <div className="bg-white rounded-2xl border border-[#E7E3D8] overflow-hidden" data-testid="absen-manual-section">
            <button
              data-testid="absen-manual-toggle"
              onClick={() => setOpenManual((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F6F4EE]"
            >
              <span className="flex items-center gap-2.5">
                <span className="h-9 w-9 rounded-xl bg-[#E3F3EA] text-[#14633F] flex items-center justify-center"><CheckCircle2 size={18} /></span>
                <span>
                  <span className="block font-bold text-[#14201A] text-[15px]">Absen Manual</span>
                  <span className="block text-xs text-[#5F6B63]">Tandai Hadir / Izin / Sakit / Alpha per peserta</span>
                </span>
              </span>
              <ChevronDown size={20} className={`text-[#5F6B63] transition-transform ${openManual ? "rotate-180" : ""}`} />
            </button>

            {openManual && (
              <div className="border-t border-[#E7E3D8]">
                <div className="p-3 bg-[#F6F4EE]">
                  <div className="relative">
                    <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
                    <input data-testid="absensi-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama peserta..." className="w-full h-11 pl-11 pr-4 rounded-xl border border-[#8A948D] outline-none focus:border-[#14633F] bg-white" />
                  </div>
                </div>
                <div className="divide-y divide-[#E7E3D8] max-h-[46vh] overflow-y-auto">
                  {rows.length === 0 ? (
                    <div className="p-8 text-center text-[#5F6B63] text-sm">Tidak ada peserta.</div>
                  ) : rows.map((r) => (
                    <div key={r.user_id} data-testid={`absensi-row-${r.user_id}`} className="px-4 py-3 grid grid-cols-[1fr_auto_auto] items-center gap-4">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#14201A] text-sm truncate">{r.name}</div>
                        <div className="text-xs text-[#5F6B63] flex items-center gap-1.5">
                          {r.gender === "L" ? "Laki-laki" : r.gender === "P" ? "Perempuan" : "—"}
                          {r.account_status === "pending" && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B4500]">
                              <AlertTriangle size={11} /> Belum aktivasi
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="w-14 text-center font-mono text-[13px] tabular-nums text-[#5F6B63]">
                        {r.status === "hadir" && r.arrival_time ? hhmm(r.arrival_time) : "—"}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {["hadir", "izin", "sakit", "alpha"].map((s) => {
                          const active = r.status === s;
                          const cfg = STATUS_BTN[s];
                          return (
                            <button
                              key={s}
                              data-testid={`btn-${s}-${r.user_id}`}
                              disabled={busy === r.user_id + s || (s === "alpha" && !alphaAllowed)}
                              onClick={() => mark(r.user_id, s)}
                              title={s === "alpha" && !alphaAllowed ? "Alpha tersedia setelah kegiatan berakhir" : cfg.label}
                              className={`h-11 w-11 rounded-full text-xs font-bold border-2 transition-colors ${active ? `${cfg.on} border-transparent` : `bg-white ${cfg.off} border-[#D9D4C5] hover:border-current`}`}
                            >
                              {cfg.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

function FeedbackModal({ kegiatan, onClose }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    api.get(`/admin/kegiatan/${kegiatan.id}/feedback`)
      .then(({ data }) => setItems(data || []))
      .catch((e) => { toast.error(formatApiErrorDetail(e.response?.data?.detail)); setItems([]); });
  }, [kegiatan.id]);

  return (
    <ModalShell title="Kotak Pesan / Saran" onClose={onClose} testid="modal-feedback">
      <div className="text-sm text-[#5F6B63] mb-3">
        Pesan &amp; saran dari peserta untuk <b className="text-[#14201A]">{kegiatan.name}</b>.
      </div>
      {items === null ? (
        <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E7E3D8] bg-[#F6F4EE] p-8 text-center text-sm text-[#5F6B63]">
          Belum ada pesan / saran dari peserta.
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E7E3D8] bg-white divide-y divide-[#E7E3D8] max-h-[60vh] overflow-y-auto" data-testid="feedback-list">
          {items.map((f) => (
            <div key={f.id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-[#14201A] text-sm">{f.name}</div>
                <div className="text-xs text-[#5F6B63]">{f.created_at ? hhmm(f.created_at) : ""}</div>
              </div>
              <p className="text-sm text-[#5F6B63] mt-0.5 whitespace-pre-wrap break-words">{f.message}</p>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

/**
 * FASE 7 — Bagikan Kegiatan + Kode Akses Absensi (6 digit).
 *
 * Pemegang tautan memasukkan kode akses lalu langsung melihat daftar peserta
 * (aktif maupun belum aktivasi) untuk diabsen manual / scan barcode.
 * Kode berlaku sampai kegiatan ditutup/selesai dan bisa diperbarui kapan pun.
 */
function ShareAbsensiModal({ data, onClose }) {
  const [info, setInfo] = useState(data);
  const [busy, setBusy] = useState(false);

  const copyLink = () => { navigator.clipboard.writeText(info.link); toast.success("Tautan absensi disalin"); };
  const copyCode = () => { navigator.clipboard.writeText(info.code); toast.success("Kode akses disalin"); };
  const download = () => {
    const a = document.createElement("a");
    a.href = info.image;
    a.download = `absensi_${(info.kegiatan_name || "kegiatan").replace(/\s+/g, "_")}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  };
  const shareWa = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(info.wa_text || info.link)}`, "_blank");
  };
  const regenerate = async () => {
    setBusy(true);
    try {
      const { data: d } = await api.post(`/admin/kegiatan/${info.kegiatan_id}/access/regenerate`);
      setInfo({ ...d, kegiatan_id: info.kegiatan_id });
      toast.success("Kode akses baru dibuat. Kode lama sudah tidak berlaku.");
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBusy(false); }
  };

  return (
    <ModalShell title="Bagikan Kegiatan + Kode Akses" onClose={onClose} testid="modal-akses">
      <div className="text-center">
        <img src={info.image} alt="QR Absensi Kegiatan" className="mx-auto w-52 h-52 rounded-xl border border-[#E7E3D8] p-2" data-testid="akses-qr-image" />

        <div className="mt-4 rounded-2xl border-2 border-dashed border-[#14633F] bg-[#F6F4EE] p-4">
          <div className="text-xs font-semibold text-[#0E4E31] flex items-center justify-center gap-1.5">
            <KeyRound size={14} /> KODE AKSES ABSENSI
          </div>
          <div className="mt-1 text-3xl font-bold tracking-[0.35em] text-[#0E4E31]" data-testid="akses-code">{info.code}</div>
          <div className="text-xs text-[#5F6B63] mt-1">
            Berlaku sampai kegiatan <b>ditutup/selesai</b>
            {info.valid_until ? <> · jadwal selesai {tanggalSingkat(String(info.valid_until).slice(0, 10))} {String(info.valid_until).slice(11, 16)} WITA</> : null}
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={copyCode} data-testid="akses-copy-code" className="flex-1 h-10 rounded-xl border-2 border-[#14633F] text-[#0E4E31] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#E3F3EA]"><Copy size={15} /> Salin Kode</button>
            <button onClick={regenerate} disabled={busy} data-testid="akses-regenerate" className="flex-1 h-10 rounded-xl bg-[#14633F] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#0E4E31] disabled:opacity-60">
              {busy ? <Loader2 className="animate-spin" size={15} /> : <RefreshCw size={15} />} Perbarui Kode
            </button>
          </div>
        </div>

        <div className="mt-3 bg-white border border-[#E7E3D8] rounded-xl p-3 text-left">
          <p className="text-xs text-[#5F6B63] leading-relaxed">
            Buka tautan, masukkan kode akses, lalu pilih status peserta.
          </p>
        </div>

        <p className="text-xs text-[#5F6B63] mt-2 break-all px-2">{info.link}</p>

        <div className="flex gap-2 mt-3">
          <button onClick={copyLink} data-testid="akses-copy-link" className="flex-1 h-11 rounded-xl border-2 border-[#14633F] text-[#0E4E31] font-semibold flex items-center justify-center gap-2 hover:bg-[#E3F3EA]"><Copy size={16} /> Salin Link</button>
          <button onClick={download} data-testid="akses-download" className="flex-1 h-11 rounded-xl border-2 border-[#E7E3D8] text-[#5F6B63] font-semibold flex items-center justify-center gap-2 hover:border-[#14633F] hover:text-[#0E4E31]"><Download size={16} /> Unduh QR</button>
        </div>
        <button onClick={shareWa} data-testid="akses-share-wa" className="mt-2 w-full h-11 rounded-xl bg-[#14633F] text-white font-semibold flex items-center justify-center gap-2 hover:brightness-95"><Send size={16} /> Bagikan lewat WhatsApp</button>
      </div>
    </ModalShell>
  );
}
