import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Search, Loader2, UserPlus, X, Eye, AlertTriangle,
  ClipboardList, CalendarDays, Heart, Printer, QrCode, ChevronLeft, ChevronRight,
  MoreHorizontal, User as UserIcon, History, SlidersHorizontal, Clock,
  Link2, RefreshCw, Power, Pause, CheckSquare, Upload, Download, ListPlus, Plus, Minus,
} from "lucide-react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { api, API, formatApiErrorDetail } from "@/lib/api";
import { importPesertaFile } from "@/lib/importPeserta";
import { exportPesertaExcel } from "@/lib/exportPesertaExcel";
import {
  formatParticipantDobInput, isValidParticipantDob, isValidParticipantPhone,
} from "@/lib/participantValidation";
import { CONFIRM_DIALOG, PARTICIPANTS } from "@/constants/testIds";
import { DateField } from "@/components/DateField";
import ActionModal from "@/components/ActionModal";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import BarAksiMelayang, { FilterBarModal } from "@/components/BarAksiMelayang";
import TipsHalaman from "@/components/TipsHalaman";
import useMediaQuery from "@/hooks/useMediaQuery";
import PesertaDetailModal from "./PesertaDetailModal";
import NonaktifSementaraModal from "./NonaktifSementaraModal";
import { genderLabel, statusBadge, MARITAL_OPTIONS, potensiGenerus, isGenerus, isGenerusKategori, kategoriPeserta, jenjangEfektif, jenjangLabel, umurPerJuli, golonganPeserta } from "./adminUtils";

const inp = "w-full h-[46px] px-3.5 rounded-xl border border-[#8A948D] text-base outline-none focus:border-[#14633F] bg-white";
const card = "border border-[#E7E3D8] bg-white";

/**
 * FASE 10 — KELENGKAPAN DATA: tanggal lahir & status pernikahan dipakai untuk
 * penyaringan kegiatan (kelompok usia / khusus menikah). Peserta yang datanya
 * kosong tidak akan masuk daftar kegiatan khusus tersebut.
 */
export function dataMissing(u) {
  const m = [];
  if (!u?.dob || !/^\d{4}-\d{2}-\d{2}$/.test(String(u.dob).slice(0, 10))) m.push("dob");
  if (!u?.marital) m.push("marital");
  return m;
}
const MISSING_LABEL = { dob: "Tgl lahir", marital: "Status nikah" };
const ROLE_NAMES = { admin: "Admin", pengurus: "Pengurus", peserta: "Peserta", guru: "Guru" };

function normalizeParticipantDob(value) {
  const dob = String(value || "").slice(0, 10);
  let year;
  let month;
  let day;
  let match = dob.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) [, year, month, day] = match;
  else {
    match = dob.match(/^(\d{2})[-/.](\d{2})[-/.](\d{4})$/);
    if (match) [, day, month, year] = match;
    else {
      match = dob.match(/^(\d{4})[/.](\d{2})[/.](\d{2})$/);
      if (!match) return null;
      [, year, month, day] = match;
    }
  }
  const normalized = `${year}-${month}-${day}`;
  const date = new Date(`${normalized}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== normalized ? null : normalized;
}

function paginationItems(current, total) {
  const items = [];
  for (let number = 1; number <= total; number += 1) {
    if (number === 1 || number === total || Math.abs(number - current) <= 1) {
      items.push(number);
    } else if (items[items.length - 1] !== "…") {
      items.push("…");
    }
  }
  return items;
}

function filterParticipants(users, query, statusFilter, roleFilter, waliMap) {
  if (!users) return [];
  let list = roleFilter === "all" ? users : users.filter((user) => user.roles?.includes(roleFilter));
  if (roleFilter === "generus") {
    list = users.filter((user) => user.roles?.includes("peserta") && isGenerusKategori(user));
  } else if (roleFilter === "dewasa") {
    list = users.filter((user) => user.roles?.includes("peserta") && kategoriPeserta(user) === "dewasa");
  } else if (roleFilter === "wali-belum") {
    list = users.filter((user) => user.roles?.includes("peserta") && isGenerusKategori(user) && !waliMap[user.id]);
  }
  if (statusFilter === "pending") list = list.filter((user) => user.status === "pending");
  else if (statusFilter === "active") list = list.filter((user) => user.status === "active");
  else if (statusFilter === "nonaktif") list = list.filter((user) => user.status === "nonaktif");
  else if (statusFilter === "calon") list = list.filter((user) => user.status === "calon");
  else if (statusFilter === "incomplete") list = list.filter((user) => dataMissing(user).length > 0);
  const term = query.trim().toLowerCase();
  if (!term) return list;
  return list.filter((user) =>
    (user.name || "").toLowerCase().includes(term) ||
    (user.username || "").toLowerCase().includes(term) ||
    (user.phone || "").toLowerCase().includes(term) ||
    (user.birthplace || "").toLowerCase().includes(term));
}

function PesertaAvatar({ user, size = "md" }) {
  const [err, setErr] = useState(false);
  const initials = (user?.name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const box = size === "lg" ? "h-14 w-14 text-base" : "h-10 w-10 text-xs";
  if (user?.has_photo && !err) {
    return (
      <img
        src={`${API}/admin/users/${user.id}/photo`}
        alt={user.name}
        loading="lazy"
        onError={() => setErr(true)}
        className={`${box} shrink-0 rounded-full object-cover border border-[#E7E3D8]`}
        data-testid={`peserta-photo-${user.id}`}
      />
    );
  }
  return (
    <div className={`${box} shrink-0 rounded-full bg-[#E3F3EA] text-[#0E4E31] flex items-center justify-center font-bold`}>
      {initials}
    </div>
  );
}

export default function Peserta({ role = "admin", addRequest = 0, onAddRequestHandled, initialDetailId = null, onInitialDetailHandled, onBukaAlatData }) {
  const isAdmin = role === "admin";
  const navigate = useNavigate();
  const handledAddRequest = useRef(0);
  const importFileRef = useRef(null);
  const [users, setUsers] = useState(null);
  const [kelompok, setKelompok] = useState([]);
  const [waliMap, setWaliMap] = useState({});
  const [q, setQ] = useState("");
  // Kolom cari memakai jeda 300 ms sebelum menyaring (debounce).
  const [qDebounced, setQDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | active | nonaktif | calon | incomplete
  const [showStatusFilter, setShowStatusFilter] = useState(false);
  const roleTabRefs = useRef({});
  const [roleFilter, setRoleFilter] = useState("all");
  // Bar melayang (HP): filter lewat jendela bersama + menu aksi.
  const [filterBarOpen, setFilterBarOpen] = useState(false);
  const [drafStatus, setDrafStatus] = useState("all");
  const [aksiBarOpen, setAksiBarOpen] = useState(false);
  const layarLebar = useMediaQuery("(min-width: 1024px)");
  const [selected, setSelected] = useState(new Set());
  const [detailId, setDetailId] = useState(null);
  const [pilihMode, setPilihMode] = useState(false);
  const [detailTab, setDetailTab] = useState("profil");
  const [actionsFor, setActionsFor] = useState(null);
  const [nonaktifTarget, setNonaktifTarget] = useState(null);
  const [reactivateTarget, setReactivateTarget] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [modal, setModal] = useState(null); // "add" | "bulk" | null
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [bulkJenjang, setBulkJenjang] = useState(false);
  const [alatDataOpen, setAlatDataOpen] = useState(false);
  const [duplikatGrup, setDuplikatGrup] = useState(null);

  // Jumlah nama kembar untuk menu "Alat data" (dibaca saat menu dibuka).
  useEffect(() => {
    if (!alatDataOpen) return;
    api.get("/admin/users/duplikat")
      .then(({ data }) => setDuplikatGrup(data?.total_grup ?? 0))
      .catch(() => setDuplikatGrup(null));
  }, [alatDataOpen]);

  const bukaAlat = (kunci) => {
    setAlatDataOpen(false);
    if (onBukaAlatData) onBukaAlatData(kunci);
    else navigate(`/area/${role}?tab=${kunci}`);
  };
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const openDetail = (id, tab = "profil") => {
    setDetailTab(tab);
    setDetailId(id);
  };

  const reactivateParticipant = async (target) => {
    try {
      await api.post(`/admin/users/${target.id}/reactivate`);
      await load();
      toast.success(`${target.name} diaktifkan kembali`);
      return true;
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      return false;
    }
  };

  useEffect(() => {
    if (!initialDetailId) return;
    openDetail(initialDetailId, "riwayat");
    onInitialDetailHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDetailId]);

  const load = () =>
    api.get("/admin/users")
      .then(({ data }) => setUsers(data))
      .catch((e) => {
        setUsers(false);
        toast.error(formatApiErrorDetail(e.response?.data?.detail));
      });

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const data = await importPesertaFile(file);
      toast.success(`${data.count} peserta diimpor.`);
      await load();
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    } finally {
      setImporting(false);
    }
  };

  const exportExcel = async () => {
    if (!users || exporting) return;
    setExporting(true);
    try {
      const tabName = ({
        all: "Semua", generus: "Generus", dewasa: "Dewasa", guru: "Guru",
        pengurus: "Pengurus", "wali-belum": "Wali belum tertaut",
      })[roleFilter] || "Semua";
      const exportRows = filterParticipants(users, q, statusFilter, roleFilter, waliMap);
      await exportPesertaExcel({ rows: exportRows, users, groups: kelompok, tabName });
      toast.success(`${exportRows.length} peserta diekspor.`);
    } catch {
      toast.error("Gagal mengekspor data peserta.");
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    load();
    api.get("/admin/kelompok")
      .then(({ data }) => setKelompok(data))
      .catch((e) => toast.error(formatApiErrorDetail(e.response?.data?.detail)));
    api.get("/admin/wali-anak")
      .then(({ data }) => {
        const map = {};
        (data || []).forEach((r) => { if (r.anak_id) map[r.anak_id] = r.hubungan; });
        setWaliMap(map);
      })
      .catch(() => setWaliMap({}));
  }, []);

  useEffect(() => {
    if (addRequest > handledAddRequest.current) {
      handledAddRequest.current = addRequest;
      setModal("add");
      onAddRequestHandled?.();
    }
  }, [addRequest, onAddRequestHandled]);

  const counts = useMemo(() => {
    const all = users || [];
    const pesertaOnly = all.filter((u) => u.roles?.includes("peserta"));
    const roleUsers = roleFilter === "all" ? all
      : roleFilter === "generus" ? pesertaOnly.filter((u) => isGenerus(u))
        : roleFilter === "dewasa" ? pesertaOnly.filter((u) => !isGenerus(u))
          : roleFilter === "wali-belum" ? pesertaOnly.filter((u) => isGenerus(u) && !waliMap[u.id])
            : all.filter((u) => u.roles?.includes(roleFilter));
    return {
      all: roleUsers.length,
      pending: roleUsers.filter((u) => u.status === "pending").length,
      active: roleUsers.filter((u) => u.status === "active").length,
      nonaktif: roleUsers.filter((u) => u.status === "nonaktif").length,
      calon: roleUsers.filter((u) => u.status === "calon").length,
      incomplete: roleUsers.filter((u) => dataMissing(u).length > 0).length,
      missingDob: roleUsers.filter((u) => dataMissing(u).includes("dob")).length,
      missingMarital: roleUsers.filter((u) => dataMissing(u).includes("marital")).length,
      generus: all.filter((u) => u.roles?.includes("peserta") && isGenerusKategori(u)).length,
      dewasa: all.filter((u) => u.roles?.includes("peserta") && kategoriPeserta(u) === "dewasa").length,
      waliBelum: all.filter((u) => u.roles?.includes("peserta") && isGenerusKategori(u)
        && !waliMap[u.id]).length,
      roles: {
        peserta: all.filter((u) => u.roles?.includes("peserta")).length,
        pengurus: all.filter((u) => u.roles?.includes("pengurus")).length,
        admin: all.filter((u) => u.roles?.includes("admin")).length,
        guru: all.filter((u) => u.roles?.includes("guru")).length,
      },
    };
  }, [users, roleFilter, waliMap]);

  const filtered = useMemo(() => {
    return filterParticipants(users, qDebounced, statusFilter, roleFilter, waliMap);
  }, [users, qDebounced, statusFilter, roleFilter, waliMap]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [qDebounced, statusFilter, roleFilter]);

  // Tab aktif otomatis tergulir ke tampilan.
  useEffect(() => {
    roleTabRefs.current[roleFilter]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [roleFilter]);

  const selectableParticipants = (users || []).filter((u) =>
    u.roles?.length === 1 && u.roles.includes("peserta"));
  const selectedParticipants = selectableParticipants.filter((u) => selected.has(u.id));
  const deletableSelected = selectedParticipants;
  const activationEligible = filtered.filter((u) =>
    u.roles?.length === 1 && u.roles.includes("peserta") &&
    u.status === "pending" && !!normalizeParticipantDob(u.dob));
  const activatableSelected = selectedParticipants.filter((u) =>
    u.status === "pending" && !!normalizeParticipantDob(u.dob));
  const detailUser = (users || []).find((u) => u.id === detailId);
  const pageItems = paginationItems(safePage, pageCount);
  const resultFrom = filtered.length ? (safePage - 1) * PAGE_SIZE + 1 : 0;
  const resultTo = Math.min(safePage * PAGE_SIZE, filtered.length);

  const toggleOne = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const selectActivatable = () => setSelected((prev) => {
    const next = new Set(prev);
    activationEligible.forEach((u) => next.add(u.id));
    return next;
  });

  const bulkDelete = async () => {
    const ids = deletableSelected.map((u) => u.id);
    if (ids.length === 0) return false;
    try {
      const { data } = await api.post("/admin/users/bulk-delete", { ids });
      toast.success(`${data.deleted} peserta dihapus`);
      setSelected(new Set());
      await load();
      return true;
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      return false;
    }
  };

  const bulkActivate = async () => {
    const ids = activatableSelected.map((u) => u.id);
    if (!ids.length) return false;
    try {
      const { data } = await api.post("/admin/users/bulk-activate", { ids });
      setSelected(new Set());
      await load();
      if (data.activated.length) {
        toast.success(`${data.activated.length} akun diaktifkan. Nama pengguna tercantum di daftar; kata sandi awalnya tanggal lahir (DDMMYYYY) dan wajib diganti saat login.`);
      }
      if (data.skipped.length) {
        toast.warning(`${data.skipped.length} akun tidak diaktifkan. Periksa status dan tanggal lahirnya.`);
      }
      if (!data.activated.length && !data.skipped.length) {
        toast.error("Tidak ada akun yang diproses.");
      }
      return true;
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      return false;
    }
  };

  const requestBulkDelete = () => setConfirmAction({ type: "delete" });
  const requestBulkActivate = () => setConfirmAction({
    type: "activate",
    skippedCount: Math.max(0, selectedParticipants.length - activatableSelected.length),
  });

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-[26px] font-bold leading-tight tracking-tight text-[#14201A] sm:text-[30px]">
            User
            {users && <span className="ml-2 align-middle text-base font-medium text-[#98A29C]">{users.length}</span>}
          </h1>
          <p className="mt-1 text-sm text-[#6B776F]">Kelola akun dan data peserta.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="tombol-alat-data"
            onClick={() => setAlatDataOpen(true)}
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#DDDCD5] bg-white px-4 text-sm font-semibold text-[#14201A] transition-colors hover:border-[#0f6e56] hover:text-[#0f6e56]"
          >
            <MoreHorizontal size={17} /> Alat data
          </button>
          <button type="button" data-testid={PARTICIPANTS.openAdd} onClick={() => setModal("add")}
            className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#0f6e56] px-5 text-sm font-bold text-white transition-colors hover:bg-[#0B5A45]">
            <Plus size={16} /> Tambah peserta
          </button>
          <input ref={importFileRef} data-testid={PARTICIPANTS.importExcelFile} type="file" accept=".xlsx,.xlsm,.csv,.txt" onChange={importFile} className="hidden" />
        </div>
      </div>

      {alatDataOpen && (
        <ActionModal
          title="Alat data"
          onClose={() => setAlatDataOpen(false)}
          testid="alat-data-modal"
          actions={[
            {
              key: "import", testid: PARTICIPANTS.importExcelButton, label: "Import dari Excel",
              desc: "Unggah data peserta dari berkas Excel", icon: Upload, disabled: importing,
              onClick: () => { setAlatDataOpen(false); importFileRef.current?.click(); return false; },
            },
            {
              key: "export", testid: PARTICIPANTS.exportExcelButton, label: "Export",
              desc: "Unduh daftar peserta sebagai Excel", icon: Download, disabled: !users || exporting,
              onClick: () => { setAlatDataOpen(false); exportExcel(); return false; },
            },
            {
              key: "bulk", testid: PARTICIPANTS.openBulkData, label: "Bulk data",
              desc: "Tambah atau tempel banyak nama sekaligus", icon: ListPlus,
              onClick: () => { bukaAlat("peserta-bulk"); return false; },
            },
            {
              key: "duplikat", testid: "alat-data-duplikat",
              label: duplikatGrup ? `Cek duplikat (${duplikatGrup} kembar)` : "Cek duplikat",
              desc: "Temukan nama peserta yang kembar", icon: ClipboardList,
              onClick: () => { bukaAlat("peserta-duplikat"); return false; },
            },
            {
              key: "kelompok", testid: "alat-data-kelompok", label: "Kelola kelompok",
              desc: "Atur kelompok sambung peserta", icon: Link2,
              onClick: () => { bukaAlat("kelompok"); return false; },
            },
          ]}
        />
      )}

      <TipsHalaman halaman="peserta" />

      <div
        className="mb-5 -mx-4 flex gap-5 overflow-x-auto border-b border-[#ECEAE4] px-4 sm:mx-0 sm:px-0"
        role="tablist"
        aria-label="Kategori peran"
        data-testid={PARTICIPANTS.roleFilter}
        style={{ scrollbarWidth: "none", msOverflowStyle: "none", scrollSnapType: "x proximity" }}
      >
        {[
          { key: "all", label: "Semua", count: users?.length || 0 },
          { key: "generus", label: "Generus", count: counts.generus },
          { key: "dewasa", label: "Dewasa", count: counts.dewasa },
          { key: "guru", label: "Guru", count: counts.roles.guru },
          { key: "pengurus", label: "Pengurus", count: counts.roles.pengurus },
          { key: "wali-belum", label: "Wali belum tertaut", count: counts.waliBelum },
        ].filter((tab) => tab.key === "all" || tab.count > 0).map((tab) => {
          const active = roleFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              aria-pressed={active}
              data-testid={`${PARTICIPANTS.roleTabPrefix}-${tab.key}`}
              ref={(node) => { roleTabRefs.current[tab.key] = node; }}
              onClick={() => setRoleFilter(tab.key)}
              className={`-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-0.5 text-[15px] transition-colors ${
                active ? "border-[#0f6e56] font-bold text-[#0f6e56]" : "border-transparent font-medium text-[#6B776F] hover:text-[#14201A]"
              }`}
              style={{ scrollSnapAlign: "start" }}
            >
              {tab.label}
              <span className={`text-xs font-semibold ${active ? "text-[#0f6e56]" : "text-[#98A29C]"}`}>{tab.count}</span>
            </button>
          );
        })}
      </div>

      <div className="mb-4 hidden items-center gap-2 lg:flex">
        <div className="relative min-w-0 flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
          <input
            data-testid="input-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama, nama pengguna, No HP..."
            className="h-11 w-full rounded-full border-0 bg-[#F3F2ED] pl-11 pr-4 text-[15px] text-[#14201A] outline-none placeholder:text-[#8A948D] focus:bg-[#EEEDE7]"
          />
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            data-testid="button-pilih-mode"
            onClick={() => { setPilihMode((v) => !v); setSelected(new Set()); }}
            className={`flex h-11 items-center rounded-xl border-2 px-3 text-sm font-semibold transition-colors ${
              pilihMode
                ? "border-[#A32A2A] bg-white text-[#A32A2A]"
                : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F]"
            }`}
          >
            {pilihMode ? "Batal" : "Pilih"}
          </button>
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            data-testid={PARTICIPANTS.statusFilter}
            onClick={() => setShowStatusFilter((v) => !v)}
            aria-label="Filter status"
            aria-expanded={showStatusFilter}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 transition-colors ${
              statusFilter !== "all"
                ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]"
                : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F]"
            }`}
          >
            <SlidersHorizontal size={18} />
          </button>
          {showStatusFilter && (
            <div className="absolute right-0 top-[calc(100%+6px)] z-30 w-56 rounded-2xl border border-[#E7E3D8] bg-white p-2 shadow-xl">
              {[
                { key: "all", label: "Semua", count: counts.all },
                { key: "active", label: "Aktif", count: counts.active },
                { key: "nonaktif", label: "Nonaktif", count: counts.nonaktif },
              ].map((f) => {
                const on = statusFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    data-testid={`${PARTICIPANTS.statusFilterPrefix}-${f.key}`}
                    onClick={() => { setStatusFilter(f.key); setShowStatusFilter(false); }}
                    aria-pressed={on}
                    className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 text-sm font-semibold ${
                      on ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63] hover:bg-[#F6F4EE]"
                    }`}
                  >
                    {f.label}
                    <span className="rounded-full bg-[#F0EEE6] px-2 py-0.5 text-[11px] text-[#14201A]">{f.count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filter status aktivasi dipindah ke FAB (bottom bar) */}

      {/* FASE 10 — Kelengkapan data (tanggal lahir & status pernikahan) */}
      {users && roleFilter === "peserta" && counts.incomplete > 0 && (
        <div className={`mb-4 rounded-2xl border-2 p-3.5 flex flex-wrap items-center gap-3 ${statusFilter === "incomplete" ? "border-[#A32A2A] bg-[#FBE5E3]" : "border-[#FBE5E3] bg-[#FBE5E3]/60"}`} data-testid="kelengkapan-banner">
          <span className="h-10 w-10 rounded-xl bg-[#A32A2A] text-white flex items-center justify-center shrink-0"><ClipboardList size={18} /></span>
          <div className="flex-1 min-w-[200px]">
            <div className="text-sm font-bold text-[#A32A2A]">
              {counts.incomplete} peserta datanya belum lengkap
            </div>
            <div className="text-xs text-[#A32A2A] mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
              <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Tgl lahir kosong: <b>{counts.missingDob}</b></span>
              <span className="inline-flex items-center gap-1"><Heart size={12} /> Status nikah kosong: <b>{counts.missingMarital}</b></span>
            </div>
            <p className="text-[11px] text-[#5F6B63] mt-1 leading-relaxed">
              Data ini dipakai penyaringan kegiatan khusus (kelompok usia / status pernikahan). Peserta yang datanya
              kosong <b>tidak masuk</b> daftar absen kegiatan khusus tersebut. Klik <b>nama peserta</b> untuk melengkapi.
            </p>
          </div>
          {statusFilter !== "incomplete" ? (
            <button data-testid="kelengkapan-show" onClick={() => setStatusFilter("incomplete")}
              className="h-10 px-4 rounded-xl bg-[#A32A2A] text-white font-semibold text-sm hover:bg-[#A32A2A]">Tampilkan daftar</button>
          ) : (
            <button data-testid="kelengkapan-hide" onClick={() => setStatusFilter("all")}
              className="h-10 px-4 rounded-xl border-2 border-[#A32A2A] text-[#A32A2A] font-semibold text-sm hover:bg-[#FBE5E3]">Tampilkan semua</button>
          )}
        </div>
      )}
      {users && roleFilter === "peserta" && counts.incomplete === 0 && statusFilter === "incomplete" && (
        <div className="mb-4 rounded-2xl border border-[#E7E3D8] bg-[#F6F4EE] p-3.5 text-sm text-[#0E4E31] font-semibold" data-testid="kelengkapan-complete">
          Semua peserta sudah melengkapi tanggal lahir dan status pernikahan.
        </div>
      )}

      <div className="relative rounded-2xl border border-[#E7E3D8] bg-white" data-testid="peserta-table">
        {pilihMode && (
          <div
            className="sticky z-20 flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-[#B9DEC9] bg-[#E3F3EA] p-3 shadow-sm sm:p-4"
            style={{ top: "calc(8px + env(safe-area-inset-top))" }}
            data-testid={PARTICIPANTS.selectionToolbar}
          >
            <div className="min-w-[140px] flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <strong className="text-sm text-[#0E4E31]">
                  Peserta terpilih: {selectedParticipants.length}/{selectableParticipants.length}
                </strong>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  disabled={!selectedParticipants.length}
                  data-testid={PARTICIPANTS.selectionClear}
                  className="text-xs font-semibold text-[#14633F] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Lepas semua
                </button>
              </div>
              <p className="mt-1 text-xs text-[#5F6B63]">Dipakai untuk Aktifkan, Atur jenjang, dan Hapus</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid={PARTICIPANTS.bulkActivateButton}
                onClick={requestBulkActivate}
                disabled={!activatableSelected.length}
                className="min-h-9 rounded-lg bg-[#14633F] px-3 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Aktifkan ({activatableSelected.length})
              </button>
              <button
                type="button"
                data-testid={PARTICIPANTS.bulkJenjangButton}
                onClick={() => setBulkJenjang(true)}
                disabled={!selectedParticipants.length}
                className="min-h-9 rounded-lg border border-[#14633F] bg-white px-3 text-sm font-semibold text-[#14633F] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Atur jenjang ({selectedParticipants.length})
              </button>
              <button
                type="button"
                data-testid={PARTICIPANTS.bulkDeleteButton}
                onClick={requestBulkDelete}
                disabled={!deletableSelected.length}
                className="min-h-9 rounded-lg bg-[#A32A2A] px-3 text-sm font-semibold text-white hover:bg-[#8C2323] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Hapus ({deletableSelected.length})
              </button>
            </div>
          </div>
        )}
        {users === null ? (
          <div className="flex justify-center p-10"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>
        ) : users === false ? (
          <div className="p-10 text-center">
            <p className="text-[#5F6B63]">Daftar akun gagal dimuat.</p>
            <button type="button" onClick={load} className="mt-3 min-h-11 rounded-xl bg-[#14633F] px-4 font-semibold text-white">Coba lagi</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-[#5F6B63]">{q ? "Tidak ada akun yang cocok." : "Belum ada akun pada kategori ini."}</div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-[#E7E3D8] bg-[#F6F4EE] px-4 py-2.5">
              {pilihMode ? (
                <button
                  type="button"
                  onClick={selectActivatable}
                  disabled={!activationEligible.length}
                  data-testid={PARTICIPANTS.selectAllActivatable}
                  className="text-xs font-semibold text-[#14633F] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Pilih yang bisa diaktifkan ({activationEligible.length})
                </button>
              ) : <span />}
              <span className="text-xs text-[#5F6B63]">{filtered.length} akun</span>
            </div>

            <ul className="divide-y divide-[#F0EEE6] pb-3">
              {paged.map((u) => {
                const b = statusBadge(u.status, u.needs_completion);
                const miss = dataMissing(u);
                const isSelected = selected.has(u.id);
                return (
                  <li key={u.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => openDetail(u.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDetail(u.id); }
                      }}
                      aria-label={`Buka detail ${u.name}`}
                      data-testid={`peserta-row-${u.id}`}
                      className={`group flex cursor-pointer items-start gap-3 px-4 py-4 outline-none transition-colors hover:bg-[#F6F4EE] focus-visible:bg-[#F6F4EE] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#14633F] sm:gap-4 ${
                        isSelected ? "bg-[#F6F4EE]" : ""
                      }`}
                    >
                      {pilihMode && u.roles?.length === 1 && u.roles.includes("peserta") ? (
                        <label
                          className="flex h-11 w-11 shrink-0 items-center justify-center"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <input
                            aria-label={`Pilih ${u.name}`}
                            type="checkbox"
                            className="h-4 w-4 accent-[#14633F]"
                            checked={isSelected}
                            onChange={() => toggleOne(u.id)}
                            data-testid={`checkbox-${u.id}`}
                          />
                        </label>
                      ) : pilihMode ? <span className="w-11 shrink-0" aria-hidden="true" /> : null}

                      <span data-testid={`button-avatar-${u.id}`} className="shrink-0">
                        <PesertaAvatar user={u} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span data-testid={`button-detail-${u.id}`} className="truncate text-[15px] font-semibold text-[#14201A]">
                            {u.name}
                          </span>
                          {u.status === "nonaktif" && (
                            <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-[#F0EEE6] px-2.5 text-xs font-semibold text-[#5F6B63]">
                              Nonaktif
                            </span>
                          )}
                          {u.needs_completion && <AlertTriangle size={13} className="shrink-0 text-[#5F6B63]" aria-label="Perlu dilengkapi" />}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setActionsFor(u); }}
                        aria-label={`Aksi lain untuk ${u.name}`}
                        title="Aksi lainnya"
                        data-testid={`button-more-${u.id}`}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#5F6B63] transition-colors hover:bg-[#E3F3EA] hover:text-[#0E4E31] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14633F]"
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <nav className="flex flex-col gap-2 border-t border-[#E7E3D8] px-3 py-3 sm:flex-row sm:items-center sm:justify-between" aria-label="Halaman daftar peserta">
              <span className="text-xs text-[#5F6B63]">Menampilkan {resultFrom}–{resultTo} dari {filtered.length} peserta</span>
              <div className="flex items-center justify-between gap-1 sm:justify-start">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={safePage <= 1}
                  aria-label="Halaman sebelumnya"
                  data-testid={PARTICIPANTS.pagePrevious}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E3D8] text-[#5F6B63] disabled:opacity-35"
                >
                  <ChevronLeft size={17} />
                </button>
                {pageItems.map((number, index) => number === "…" ? (
                  <span key={`ellipsis-${index}`} className="px-1 text-sm text-[#5F6B63]" aria-hidden="true">…</span>
                ) : (
                  <button
                    key={number}
                    type="button"
                    onClick={() => setPage(number)}
                    aria-current={number === safePage ? "page" : undefined}
                    data-testid={`${PARTICIPANTS.pagePrefix}-${number}`}
                    className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${
                      number === safePage ? "bg-[#14633F] text-white" : "text-[#5F6B63] hover:bg-[#F0EEE6]"
                    }`}
                  >
                    {number}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  disabled={safePage >= pageCount}
                  aria-label="Halaman berikutnya"
                  data-testid={PARTICIPANTS.pageNext}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E3D8] text-[#5F6B63] disabled:opacity-35"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </nav>
          </>
        )}
      </div>

      <BarAksiMelayang
        testid="peserta-bar"
        cari={{ nilai: q, onChange: setQ, placeholder: "Cari peserta" }}
        filter={{
          aktif: statusFilter !== "all",
          onBuka: () => { setDrafStatus(statusFilter); setFilterBarOpen(true); },
        }}
        tambah={{ onClick: () => setModal("add"), label: "Tambah peserta" }}
        halaman={{
          page: safePage,
          pageCount,
          onPrev: () => { setPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: "smooth" }); },
          onNext: () => { setPage((p) => Math.min(pageCount, p + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); },
        }}
        aksi={{ onClick: () => setAksiBarOpen(true), label: "Aksi lainnya" }}
      />

      <FilterBarModal
        open={filterBarOpen}
        onClose={() => setFilterBarOpen(false)}
        onReset={() => setDrafStatus("all")}
        onApply={() => { setStatusFilter(drafStatus); setFilterBarOpen(false); }}
        testid="peserta-filter-bar"
      >
        <div className="flex flex-wrap gap-1.5" data-testid="peserta-filter-bar-status">
          {[
            { key: "all", label: "Semua" },
            { key: "active", label: "Aktif" },
            { key: "nonaktif", label: "Nonaktif" },
          ].map((f) => {
            const on = drafStatus === f.key;
            return (
              <button key={f.key} type="button" onClick={() => setDrafStatus(f.key)}
                aria-pressed={on}
                data-testid={`peserta-filter-bar-status-${f.key}`}
                className={`inline-flex h-10 items-center rounded-full px-3 text-xs font-semibold ${
                  on ? "border-2 border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border border-[#D9D4C5] bg-white text-[#5F6B63]"
                }`}>
                {f.label}
              </button>
            );
          })}
        </div>
      </FilterBarModal>

      {aksiBarOpen && (
        <ActionModal
          testid="peserta-bar-aksi"
          title="Aksi"
          onClose={() => setAksiBarOpen(false)}
          actions={[
            {
              key: "pilih", testid: "peserta-bar-aksi-pilih",
              label: pilihMode ? "Batal pilih" : "Pilih beberapa peserta",
              icon: CheckSquare,
              onClick: () => { setPilihMode((v) => !v); setSelected(new Set()); },
            },
            { key: "refresh", testid: "peserta-bar-aksi-refresh", label: "Segarkan", icon: RefreshCw,
              onClick: () => load() },
          ]}
        />
      )}
      {detailId && (
        <PesertaDetailModal
          userId={detailId}
          initialTab={detailTab}
          kelompokList={kelompok}
          canManageRoles={isAdmin}
          canDelete={isAdmin}
          canResetPassword={detailUser?.roles?.length === 1 && detailUser?.roles?.includes("peserta")}
          onClose={() => setDetailId(null)}
          onChanged={load}
          onReloadList={load}
        />
      )}

      {actionsFor && (
        <ActionModal
          testid="peserta-row-actions"
          title="Aksi Peserta"
          subtitle={actionsFor.name}
          onClose={() => setActionsFor(null)}
          actions={[
            {
              key: "detail", testid: "row-action-detail", label: "Buka Detail",
              desc: "Profil lengkap peserta", icon: UserIcon,
              onClick: () => { openDetail(actionsFor.id, "profil"); },
            },
            {
              key: "kehadiran", testid: "row-action-kehadiran", label: "Kehadiran",
              desc: "Ringkasan & riwayat absensi", icon: ClipboardList,
              onClick: () => { openDetail(actionsFor.id, "kehadiran"); },
            },
            {
              key: "qr", testid: "row-action-qr", label: "QR Peserta",
              desc: "Lihat, cetak & unduh QR", icon: QrCode,
              onClick: () => { openDetail(actionsFor.id, "qr"); },
            },
            {
              key: "riwayat", testid: "row-action-riwayat", label: "Riwayat",
              desc: "Informasi akun & aktivitas", icon: History,
              onClick: () => { openDetail(actionsFor.id, "riwayat"); },
            },
            actionsFor.roles?.includes("peserta") &&
            ["active", "nonaktif"].includes(actionsFor.status || "active") && {
              key: "nonaktif", testid: "row-action-nonaktif",
              label: actionsFor.status === "nonaktif" ? "Aktifkan kembali" : "Nonaktif sementara",
              desc: actionsFor.status === "nonaktif"
                ? "Pulihkan peserta ke daftar aktif"
                : "Catat periode nonaktif peserta",
              icon: actionsFor.status === "nonaktif" ? Power : Pause,
              onClick: () => {
                if (actionsFor.status === "nonaktif") setReactivateTarget(actionsFor);
                else setNonaktifTarget(actionsFor);
              },
            },
          ]}
        />
      )}
      {nonaktifTarget && (
        <NonaktifSementaraModal
          user={nonaktifTarget}
          onClose={() => setNonaktifTarget(null)}
          onDone={() => load()}
        />
      )}
      {reactivateTarget && (
        <ConfirmDialog
          title="Aktifkan kembali?"
          description={`${reactivateTarget.name} dapat masuk kembali dan dihitung sebagai peserta aktif.`}
          confirmLabel="Aktifkan kembali"
          testid="peserta-reactivate-confirm"
          onClose={() => setReactivateTarget(null)}
          onConfirm={() => reactivateParticipant(reactivateTarget)}
        />
      )}
      {modal === "add" && <AddModal onClose={() => setModal(null)} onDone={(name) => {
        setModal(null);
        toast.success(`${name} ditambahkan.`);
        load();
      }} />}
      {bulkJenjang && (
        <BulkJenjangModal
          ids={selectedParticipants.map((u) => u.id)}
          onClose={() => { setBulkJenjang(false); setSelected(new Set()); }}
          onDone={() => { setBulkJenjang(false); setSelected(new Set()); load(); }}
        />
      )}
      {confirmAction && (
        <ConfirmDialog
          title={confirmAction.type === "delete" ? `Hapus ${deletableSelected.length} peserta?` : "Aktifkan akun peserta?"}
          description={confirmAction.type === "delete"
            ? `${deletableSelected.slice(0, 3).map((u) => u.name).join(", ")}${deletableSelected.length > 3 ? ` dan ${deletableSelected.length - 3} lainnya` : ""}. Tindakan ini tidak bisa dibatalkan.`
            : `Aktifkan ${activatableSelected.length} akun peserta terpilih? Kata sandi sementara memakai tanggal lahir format DDMMYYYY dan wajib diganti saat pertama masuk.${confirmAction.skippedCount ? ` ${confirmAction.skippedCount} peserta terpilih tidak bisa diaktifkan dan akan dilewati.` : ""}`}
          confirmLabel={confirmAction.type === "delete" ? `Hapus ${deletableSelected.length} peserta` : "Aktifkan akun"}
          danger={confirmAction.type === "delete"}
          testid={confirmAction.type === "delete" ? CONFIRM_DIALOG.participantBulkDelete : CONFIRM_DIALOG.participantBulkActivate}
          onClose={() => { setConfirmAction(null); setSelected(new Set()); }}
          onConfirm={confirmAction.type === "delete" ? bulkDelete : bulkActivate}
        />
      )}
    </div>
  );
}

/** Atur jenjang massal untuk peserta terpilih (koreksi). */
function BulkJenjangModal({ ids, onClose, onDone }) {
  const [jenjangList, setJenjangList] = useState([]);
  const [pick, setPick] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/program/jenjang").then(({ data }) => setJenjangList(data.items || [])).catch(() => {});
  }, []);

  const submit = async () => {
    if (!pick) { toast.error("Pilih jenjang terlebih dahulu."); return; }
    setSaving(true);
    try {
      await api.post("/admin/users/bulk-jenjang", { ids, jenjang: pick });
      toast.success(`Jenjang ${ids.length} peserta diperbarui.`);
      onDone();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  return (
    <ModalShell title="Atur Jenjang" onClose={onClose} testid="bulk-jenjang-modal">
      <div className="space-y-4">
        <p className="text-sm text-[#5F6B63]">
          {ids.length} peserta terpilih akan memakai jenjang yang sama.
        </p>
        <label className="block">
          <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Jenjang</span>
          <select data-testid="bulk-jenjang-select" value={pick} onChange={(e) => setPick(e.target.value)} className={inp}>
            <option value="">Pilih jenjang</option>
            {jenjangList.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
          </select>
        </label>
        <button type="button" data-testid="bulk-jenjang-submit" onClick={submit} disabled={saving}
          className="h-12 w-full rounded-xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60">
          {saving ? "Menyimpan…" : "Simpan jenjang"}
        </button>
      </div>
    </ModalShell>
  );
}

function ModalShell({ title, children, onClose, testid, wide = false }) {
  const bodyRef = useRef(null);
  useEffect(() => {
    // Selalu mulai dari paling atas saat dialog dibuka (induk = area gulir Modal).
    const el = bodyRef.current;
    if (el) {
      el.scrollTop = 0;
      if (el.parentElement) el.parentElement.scrollTop = 0;
    }
  }, []);
  return (
    <Modal
      onClose={onClose}
      title={title}
      testid={testid}
      closeTestId={PARTICIPANTS.closeModal}
      maxWidth={wide ? 960 : 640}
      bodyClassName="bg-[#F6F4EE] p-5"
    >
      <div ref={bodyRef}>{children}</div>
    </Modal>
  );
}

function AddModal({ onClose, onDone }) {
  const [values, setValues] = useState(() => {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return {
      role: "peserta", name: "", gender: "", dob: "", nickname: "", username: "",
      birthplace: "", marital: "", jenjang: "", education: "", occupation: "", hobby: "",
      photo: null, parent_name: "", nomor_wa_wali: "", member_id: "", group_origin: "",
      participant_status: "Baru", joined_at: today.toISOString().slice(0, 10),
      phone: "", whatsapp: "", email: "", address: "", activate_now: true,
      password: "", send_login_info: false,
    };
  });
  const [errors, setErrors] = useState({});
  const [extraOpen, setExtraOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [jenjangList, setJenjangList] = useState([]);
  const refs = useRef({});
  const photoRef = useRef(null);
  const hasContact = Boolean(values.whatsapp.trim() || values.phone.trim());
  const phoneInvalid = Boolean(values.phone.trim() && !isValidParticipantPhone(values.phone.trim()));
  const whatsappInvalid = Boolean(values.whatsapp.trim() && !isValidParticipantPhone(values.whatsapp.trim()));
  const set = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => current[key] ? ({ ...current, [key]: "" }) : current);
  };

  useEffect(() => {
    api.get("/program/jenjang")
      .then(({ data }) => setJenjangList(data.items || []))
      .catch((error) => toast.error(formatApiErrorDetail(error.response?.data?.detail)));
  }, []);

  const note = (text) => <span className="mt-1 block text-xs leading-relaxed text-[#8A948D]">{text}</span>;
  const fieldLabel = (label, required = false) => (
    <span className="mb-1 block text-sm font-semibold text-[#14201A]">
      {label}{required && <span className="ml-1 text-[#A32A2A]">*</span>}
    </span>
  );
  const fieldError = (key) => errors[key] && <span className="mt-1 block text-xs text-[#A32A2A]">{errors[key]}</span>;
  const fieldClass = (key) => `${inp} ${errors[key] ? "border-[#A32A2A] focus:border-[#A32A2A]" : ""}`;
  const fieldRef = (key) => (node) => { refs.current[key] = node; };

  const submit = async (event) => {
    event.preventDefault();
    const name = values.name.trim();
    const nextErrors = {};
    if (!values.role) nextErrors.role = "Pilih peran akun.";
    if (!name) nextErrors.name = "Nama lengkap wajib diisi.";
    if (!values.gender) nextErrors.gender = "Pilih jenis kelamin.";
    if (!isValidParticipantDob(values.dob)) nextErrors.dob = "Tanggal lahir wajib diisi dengan format DD-MM-YYYY.";
    if (phoneInvalid) nextErrors.phone = "No HP diawali 08 atau 62.";
    if (whatsappInvalid) nextErrors.whatsapp = "Nomor WhatsApp diawali 08 atau 62.";
    if (values.activate_now && values.password && values.password.length < 6) {
      nextErrors.password = "Kata sandi minimal 6 karakter.";
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      const firstInvalid = ["role", "name", "gender", "dob", "phone", "whatsapp", "password"]
        .find((key) => nextErrors[key]);
      refs.current[firstInvalid]?.focus();
      return;
    }
    setSaving(true);
    try {
      const password = values.activate_now
        ? values.password || values.dob.replace(/-/g, "")
        : null;
      const { data } = await api.post("/admin/users", {
        name,
        gender: values.gender || null,
        dob: values.dob ? values.dob.split("-").reverse().join("-") : null,
        phone: values.phone.trim() || null,
        whatsapp: values.whatsapp.trim() || null,
        email: values.email.trim() || null,
        address: values.address.trim() || null,
        birthplace: values.birthplace.trim() || null,
        marital: values.marital || null,
        jenjang: values.jenjang || null,
        education: values.education || null,
        occupation: values.occupation || null,
        hobby: values.hobby || null,
        nickname: values.nickname.trim() || values.username.trim() || null,
        username: values.username.trim() || values.nickname.trim() || null,
        photo: values.photo,
        parent_name: values.parent_name.trim() || null,
        nomor_wa_wali: values.nomor_wa_wali.trim() || null,
        member_id: values.member_id.trim() || null,
        group_origin: values.group_origin.trim() || null,
        participant_status: values.participant_status || null,
        joined_at: values.joined_at || null,
        roles: [values.role],
        activate_now: values.activate_now,
        password,
      });
      if (values.send_login_info && hasContact) {
        const contactNumber = (values.whatsapp.trim() || values.phone.trim()).replace(/\D/g, "");
        const waNumber = contactNumber.startsWith("0") ? `62${contactNumber.slice(1)}` : contactNumber;
        const initialPassword = password || values.dob.replace(/-/g, "");
        const message = [
          `Info login ${name}`,
          `Nama pengguna: ${data.username || values.username || values.nickname}`,
          `Kata sandi awal: ${initialPassword}`,
          "Setelah masuk, segera ganti kata sandi demi keamanan.",
        ].join("\n");
        window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
      }
      onDone(name);
    } catch (error) {
      const detail = error.response?.data?.detail;
      if (error.response?.status === 409 && /nama pengguna/i.test(String(detail || ""))) {
        setErrors((current) => ({ ...current, username: "Nama pengguna sudah dipakai orang lain." }));
        refs.current.username?.focus();
      } else {
        toast.error(formatApiErrorDetail(detail));
      }
    } finally {
      setSaving(false);
    }
  };

  const sectionHeading = (title) => (
    <div className="mb-3 border-t border-dashed border-[#8A948D] pt-3 text-[11px] font-bold tracking-[0.12em] text-[#14633F]">
      {title}
    </div>
  );
  const switchControl = (key, label, description, disabled = false) => {
    const checked = Boolean(values[key] && (key !== "send_login_info" || (hasContact && values.activate_now)));
    return (
      <div className={`flex items-center justify-between gap-3 ${disabled ? "opacity-45" : ""}`}>
      <div>
        <div className="text-sm font-semibold text-[#14201A]">{label}</div>
        {note(description)}
      </div>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => set(key, !checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 motion-reduce:transition-none disabled:cursor-not-allowed ${checked ? "bg-[#14633F]" : "bg-[#C8CECA]"}`}
      >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 motion-reduce:transition-none ${checked ? "translate-x-5" : "translate-x-0"}`} />
      </button>
      </div>
    );
  };

  return (
    <Modal
      onClose={onClose}
      title="Tambah peserta"
      testid={PARTICIPANTS.addModal}
      maxWidth={720}
      maxHeight="90vh"
      centerOnMobile
      bodyClassName="bg-[#F6F4EE] p-4 sm:p-5"
      footer={(
        <div className="flex justify-end gap-2">
          <button type="button" data-testid={PARTICIPANTS.addCancel} onClick={onClose}
            className="h-11 rounded-xl border border-[#E7E3D8] px-4 text-sm font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">
            Batal
          </button>
          <button type="submit" form="peserta-quick-add-form" data-testid={PARTICIPANTS.addSubmit} disabled={saving}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-55">
            {saving ? <Loader2 size={16} className="animate-spin" /> : null} Simpan
          </button>
        </div>
      )}
    >
      <form id="peserta-quick-add-form" onSubmit={submit} className="space-y-4" data-testid={PARTICIPANTS.addForm}>
        <section className={`${card} rounded-2xl p-4 sm:p-5`}>
          <h3 className="mb-4 text-base font-bold text-[#14201A]">Wajib diisi</h3>
          <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
            <label>
              {fieldLabel("Peran akun", true)}
              <select ref={fieldRef("role")} value={values.role} onChange={(e) => set("role", e.target.value)} className={fieldClass("role")}>
                <option value="peserta">Peserta</option>
                <option value="pengurus">Pengurus</option>
              </select>
              {note("Menentukan menu yang bisa dibuka.")}{fieldError("role")}
            </label>
            <label>
              {fieldLabel("Nama lengkap", true)}
              <input ref={fieldRef("name")} data-testid={PARTICIPANTS.addName} autoFocus value={values.name}
                onChange={(e) => set("name", e.target.value)} placeholder="Nama peserta" className={fieldClass("name")} />
              {note("Ditulis sesuai nama sehari-hari.")}{fieldError("name")}
            </label>
            <label>
              {fieldLabel("Jenis kelamin", true)}
              <select ref={fieldRef("gender")} data-testid={PARTICIPANTS.addGender} value={values.gender}
                onChange={(e) => set("gender", e.target.value)} className={fieldClass("gender")}>
                <option value="">Pilih jenis kelamin</option>
                <option value="L">Laki-laki</option><option value="P">Perempuan</option>
              </select>
              {note("Dipakai untuk pengelompokan data.")}{fieldError("gender")}
            </label>
            <label>
              {fieldLabel("Tanggal lahir", true)}
              <input ref={fieldRef("dob")} data-testid={PARTICIPANTS.addDob} inputMode="numeric" autoComplete="bday"
                value={values.dob} onChange={(e) => { set("dob", formatParticipantDobInput(e.target.value)); setErrors((current) => ({ ...current, dob: "" })); }}
                placeholder="DD-MM-YYYY" className={fieldClass("dob")} />
              {note("Untuk aktivasi akun (kata sandi awal) dan jenjang.")}{fieldError("dob")}
            </label>
          </div>
        </section>

        <section className={`${card} rounded-2xl p-4 sm:p-5`}>
          <button type="button" aria-expanded={extraOpen} onClick={() => setExtraOpen((open) => !open)}
            className="flex w-full items-center justify-between text-left">
            <h3 className="text-base font-bold text-[#14201A]">Data tambahan (opsional)</h3>
            <span className={`transition-transform duration-200 motion-reduce:transition-none ${extraOpen ? "rotate-180" : "rotate-0"}`}>
              {extraOpen ? <Minus size={18} className="text-[#14633F]" /> : <Plus size={18} className="text-[#14633F]" />}
            </span>
          </button>
          <div className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${extraOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
            <div className="overflow-hidden">
              <div className="mt-4 space-y-4">
                {sectionHeading("IDENTITAS")}
                <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
                  <label>
                    {fieldLabel("Nama panggilan / nama pengguna")}
                    <input ref={fieldRef("username")} value={values.username} onChange={(e) => { set("username", e.target.value); setErrors((current) => ({ ...current, username: "" })); }}
                      placeholder="Kosong = dibuat otomatis dari nama" className={fieldClass("username")} />
                    {note("Jika diisi dipakai sebagai nama pengguna.")}{fieldError("username")}
                  </label>
                  <label>
                    {fieldLabel("Tempat lahir")}
                    <input value={values.birthplace} onChange={(e) => set("birthplace", e.target.value)} className={inp} />
                    {note("Tempat lahir sesuai dokumen atau keterangan keluarga.")}
                  </label>
                  <label>
                    {fieldLabel("Status pernikahan")}
                    <select value={values.marital} onChange={(e) => set("marital", e.target.value)} className={inp}>
                      <option value="">Pilih status</option>
                      {MARITAL_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                    {note("Pilih status pernikahan peserta.")}
                  </label>
                  <label>
                    {fieldLabel("Jenjang")}
                    <select value={values.jenjang} onChange={(e) => set("jenjang", e.target.value)} className={inp}>
                      <option value="">Otomatis dari umur</option>
                      {jenjangList.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                    </select>
                    {note("Kosongkan agar jenjang dihitung otomatis dari umur.")}
                  </label>
                  <label>
                    {fieldLabel("Pendidikan")}
                    <select value={values.education} onChange={(e) => set("education", e.target.value)} className={inp}>
                      <option value="">Pilih pendidikan</option>
                      {["Belum sekolah", "TK / PAUD", "SD / MI", "SMP / MTs", "SMA / SMK / MA", "D1 – D3", "S1 / D4", "S2", "S3", "Lainnya"].map((item) => <option key={item}>{item}</option>)}
                    </select>
                    {note("Pilih pendidikan terakhir atau yang sedang ditempuh.")}
                  </label>
                  <label>
                    {fieldLabel("Pekerjaan")}
                    <select value={values.occupation} onChange={(e) => set("occupation", e.target.value)} className={inp}>
                      <option value="">Pilih pekerjaan</option>
                      {["Pelajar / mahasiswa", "Belum bekerja", "Karyawan swasta", "PNS / ASN / TNI / Polri", "Wiraswasta / pengusaha", "Pedagang", "Petani / peternak / nelayan", "Guru / dosen", "Tenaga kesehatan", "Buruh / pekerja harian", "Ibu rumah tangga", "Pensiunan", "Lainnya"].map((item) => <option key={item}>{item}</option>)}
                    </select>
                    {note("Pilih pekerjaan utama saat ini.")}
                  </label>
                  <label className="md:col-span-2">
                    {fieldLabel("Hobi / keahlian")}
                    <select value={values.hobby} onChange={(e) => set("hobby", e.target.value)} className={inp}>
                      <option value="">Pilih hobi atau keahlian</option>
                      {["Olahraga", "Musik", "Seni dan desain", "Memasak", "Komputer / IT", "Foto dan video", "Berbicara di depan umum (MC)", "Menulis", "Mengajar", "Teknik / perbengkelan", "Lainnya"].map((item) => <option key={item}>{item}</option>)}
                    </select>
                    {note("Pilih yang paling sesuai.")}
                  </label>
                  <div className="md:col-span-2">
                    {fieldLabel("Foto profil")}
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#E3F3EA] text-sm font-bold text-[#0E4E31]">
                        {values.photo ? <img src={values.photo} alt="Pratinjau foto profil" className="h-full w-full object-cover" />
                          : (values.name || "?").split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase()}
                      </div>
                      <button type="button" onClick={() => photoRef.current?.click()} className="h-10 rounded-xl border border-[#8A948D] px-3 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">Pilih foto</button>
                      <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        if (file.size > 1.5 * 1024 * 1024) { toast.error("Ukuran foto maksimal 1.5 MB"); return; }
                        const reader = new FileReader();
                        reader.onload = () => set("photo", reader.result);
                        reader.onerror = () => toast.error("Foto gagal dibaca.");
                        reader.readAsDataURL(file);
                      }} />
                    </div>
                    {note("Tidak wajib. Bisa ditambahkan nanti dari profil.")}
                  </div>
                </div>

                {sectionHeading("KELUARGA")}
                <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
                  <label>
                    {fieldLabel("Nama orang tua")}
                    <input value={values.parent_name} onChange={(e) => set("parent_name", e.target.value)} className={inp} />
                    {note("Boleh diisi salah satu.")}
                  </label>
                  <label>
                    {fieldLabel("Nomor WA wali")}
                    <input value={values.nomor_wa_wali} onChange={(e) => set("nomor_wa_wali", e.target.value)} placeholder="08xxxxxxxxxx" className={inp} />
                    {note("Disimpan sebagai 62xxxxxxxxxx.")}
                  </label>
                </div>

                {sectionHeading("KELOMPOK")}
                <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
                  <label>
                    {fieldLabel("ID anggota")}
                    <input value={values.member_id} onChange={(e) => set("member_id", e.target.value)} className={inp} />
                    {note("Kosong jika belum punya.")}
                  </label>
                  <label>
                    {fieldLabel("Asal daerah")}
                    <input value={values.group_origin} onChange={(e) => set("group_origin", e.target.value)} className={inp} placeholder="Contoh: Banyuwangi" />
                    {note("Daerah asal peserta, misalnya Banyuwangi.")}
                  </label>
                  <label>
                    {fieldLabel("Status peserta")}
                    <select value={values.participant_status} onChange={(e) => set("participant_status", e.target.value)} className={inp}>
                      {["Baru", "Tetap", "Pindahan", "Tamu"].map((item) => <option key={item}>{item}</option>)}
                    </select>
                    {note("Status keikutsertaan peserta.")}
                  </label>
                  <label>
                    {fieldLabel("Tanggal bergabung")}
                    <input type="date" value={values.joined_at} onChange={(e) => set("joined_at", e.target.value)} className={inp} />
                    {note("Terisi otomatis hari ini, bisa diubah.")}
                  </label>
                </div>

                {sectionHeading("KONTAK")}
                <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
                  <label>
                    {fieldLabel("Nomor HP")}
                    <input ref={fieldRef("phone")} inputMode="tel" value={values.phone} onChange={(e) => { set("phone", e.target.value); setErrors((current) => ({ ...current, phone: "" })); }} placeholder="08 atau 62" className={fieldClass("phone")} />
                    {note("Nomor yang dapat dihubungi.")}{fieldError("phone")}
                  </label>
                  <label>
                    {fieldLabel("Nomor WhatsApp")}
                    <input ref={fieldRef("whatsapp")} inputMode="tel" value={values.whatsapp} onChange={(e) => { set("whatsapp", e.target.value); setErrors((current) => ({ ...current, whatsapp: "" })); }} placeholder="08 atau 62" className={fieldClass("whatsapp")} />
                    {note("Kosongkan jika sama dengan No HP.")}{fieldError("whatsapp")}
                  </label>
                  <label>
                    {fieldLabel("Email")}
                    <input type="email" value={values.email} onChange={(e) => set("email", e.target.value)} className={inp} />
                    {note("Alamat email aktif (opsional).")}
                  </label>
                  <label className="md:col-span-2">
                    {fieldLabel("Alamat")}
                    <textarea rows={2} value={values.address} onChange={(e) => set("address", e.target.value)} className={`${inp} h-auto py-2.5`} />
                    {note("Alamat tempat tinggal saat ini.")}
                  </label>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={`${card} rounded-2xl p-4 sm:p-5`}>
          <h3 className="mb-4 text-base font-bold text-[#14201A]">Akun</h3>
          <div className="space-y-4">
            {switchControl("activate_now", "Aktifkan akun sekarang", "Kalau mati, peserta tersimpan dulu dan akun diaktifkan nanti.")}
            <label className="block">
              {fieldLabel("Kata sandi awal")}
              <input ref={fieldRef("password")} type="password" autoComplete="new-password" value={values.password}
                onChange={(e) => { set("password", e.target.value); setErrors((current) => ({ ...current, password: "" })); }}
                disabled={!values.activate_now} placeholder="Otomatis dari tanggal lahir" className={`${fieldClass("password")} disabled:bg-[#F0EEE6]`} />
              {note("Otomatis dari tanggal lahir (DDMMYYYY). Ketik sendiri untuk mengganti.")}{fieldError("password")}
            </label>
            {switchControl("send_login_info", "Kirim info login lewat WhatsApp", "Perlu Nomor WhatsApp atau Nomor HP terisi.", !hasContact || !values.activate_now)}
          </div>
        </section>
      </form>
    </Modal>
  );
}

export function AdvancedAddParticipantModal({ kelompok, onClose, onDone }) {
  const [f, setF] = useState({ name: "", gender: "", marital: "", birthplace: "", dob: "", phone: "", whatsapp: "", email: "", address: "", kelompok_id: "", jenjang: "", nomor_wa_wali: "" });
  const [jenjangList, setJenjangList] = useState([]);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const tampilGenerus = potensiGenerus({ dob: f.dob, marital: f.marital });
  const set = (k, v) => {
    setReviewConfirmed(false);
    setF((p) => ({ ...p, [k]: v }));
  };

  useEffect(() => {
    api.get("/program/jenjang").then(({ data }) => setJenjangList(data.items || [])).catch(() => {});
  }, []);

  const nextStep = () => {
    if (step === 0 && !f.name.trim()) {
      toast.error("Nama wajib diisi.");
      return;
    }
    setReviewConfirmed(false);
    setStep((current) => Math.min(current + 1, 2));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (step !== 2) {
      toast.info("Tinjau data peserta terlebih dahulu sebelum menyimpan.");
      return;
    }
    if (!f.name.trim()) { setStep(0); toast.error("Nama wajib diisi"); return; }
    if (!reviewConfirmed) {
      toast.error("Centang konfirmasi setelah memastikan data peserta sudah benar.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/admin/users", {
        name: f.name, gender: f.gender || null, birthplace: f.birthplace || null,
        dob: f.dob || null, phone: f.phone || null, whatsapp: f.whatsapp || null,
        email: f.email || null, address: f.address || null, kelompok_id: f.kelompok_id || null,
        marital: f.marital || null,
        jenjang: f.jenjang || null, nomor_wa_wali: f.nomor_wa_wali || null,
        roles: ["peserta"],
      });
      toast.success(`Peserta "${f.name}" ditambahkan (menunggu aktivasi).`);
      onDone();
    } catch (e2) {
      toast.error(formatApiErrorDetail(e2.response?.data?.detail));
    } finally { setSaving(false); }
  };

  return (
    <ModalShell title="Tambah Peserta" onClose={onClose} testid={PARTICIPANTS.addModal} wide>
      <form onSubmit={submit} className="space-y-4" data-testid={PARTICIPANTS.addForm}>
        <div className="grid grid-cols-3 gap-1">
          {["Data Utama", "Kontak", "Tinjau"].map((label, index) => (
            <button key={label} type="button" onClick={() => index <= step && setStep(index)}
              aria-current={step === index ? "step" : undefined}
              data-testid={`${PARTICIPANTS.addWizardStepPrefix}-${index + 1}`}
              className={`min-h-10 rounded-lg px-1 text-xs font-semibold sm:text-sm ${
                step === index ? "bg-[#14633F] text-white" : step > index ? "bg-[#E3F3EA] text-[#0E4E31]" : "bg-[#F6F4EE] text-[#5F6B63]"
              }`}>
              <span className="mr-1">{index + 1}.</span>{label}
            </button>
          ))}
        </div>

        {step === 0 && <>
        <div className="flex items-start gap-3 rounded-2xl border border-[#E3F3EA] bg-[#E3F3EA] p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#0E4E31]"><UserPlus size={21} /></span>
          <div>
            <h3 className="font-bold text-[#0E4E31]">Akun baru menunggu aktivasi</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#0E4E31]">
              Nama wajib diisi. Data lainnya bisa dilengkapi sekarang atau nanti.
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-[#E7E3D8] bg-white p-4 sm:p-5" data-testid={PARTICIPANTS.addMainSection}>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#14633F] text-sm font-bold text-white">1</span>
            <div>
              <h3 className="font-bold text-[#14201A]">Data utama peserta</h3>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Nama lengkap <span className="text-[#A32A2A]">*</span></span>
              <input data-testid={PARTICIPANTS.addName} required autoFocus value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Masukkan nama peserta" className={inp} />
            </label>
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Jenis kelamin</span>
              <select data-testid={PARTICIPANTS.addGender} value={f.gender} onChange={(e) => set("gender", e.target.value)} className={inp}>
                <option value="">Pilih jenis kelamin</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Status pernikahan</span>
              <select data-testid={PARTICIPANTS.addMarital} value={f.marital} onChange={(e) => set("marital", e.target.value)} className={inp}>
                <option value="">Pilih status</option>
                {MARITAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Tempat lahir</span>
              <input data-testid={PARTICIPANTS.addBirthplace} value={f.birthplace} onChange={(e) => set("birthplace", e.target.value)} placeholder="Contoh: Denpasar" className={inp} />
            </label>
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Tanggal lahir</span>
              <DateField testid={PARTICIPANTS.addDob} value={f.dob} onChange={(v) => set("dob", v)} placeholder="Pilih tanggal lahir" className="h-[46px]" />
              <span className="mt-1 block text-sm text-[#5F6B63]">Diperlukan untuk aktivasi akun.</span>
            </label>
            {tampilGenerus && (
              <>
                <label>
                  <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Jenjang</span>
                  <select data-testid="add-jenjang" value={f.jenjang} onChange={(e) => set("jenjang", e.target.value)} className={inp}>
                    <option value="">Otomatis dari umur</option>
                    {jenjangList.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
                  </select>
                  <span className="mt-1 block text-sm text-[#5F6B63]">Jenjang dihitung dari tanggal lahir per 1 Juli.</span>
                </label>
                <label>
                  <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Nomor WA wali (opsional)</span>
                  <input data-testid="add-nomor-wa-wali" value={f.nomor_wa_wali} onChange={(e) => set("nomor_wa_wali", e.target.value)} placeholder="08xxxxxxxxxx" className={inp} />
                  <span className="mt-1 block text-sm text-[#5F6B63]">Disimpan sebagai 62xxxxxxxxxx.</span>
                </label>
              </>
            )}
          </div>
        </section>
        </>}

        {step === 1 && <section className="rounded-2xl border border-[#E7E3D8] bg-white p-4 sm:p-5" data-testid={PARTICIPANTS.addContactSection}>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E3F3EA] text-sm font-bold text-[#0E4E31]">2</span>
            <div>
              <h3 className="font-bold text-[#14201A]">Kontak dan kelompok</h3>
              <p className="text-sm text-[#5F6B63]">Semua isian pada bagian ini bersifat opsional</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Nomor HP</span>
              <input data-testid={PARTICIPANTS.addPhone} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="08xxxxxxxxxx" className={inp} />
            </label>
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Nomor WhatsApp</span>
              <input data-testid={PARTICIPANTS.addWhatsapp} value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="Opsional" className={inp} />
            </label>
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Email</span>
              <input data-testid={PARTICIPANTS.addEmail} type="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="nama@email.com" className={inp} />
            </label>
            <label>
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Kelompok sambung</span>
              <select data-testid={PARTICIPANTS.addKelompok} value={f.kelompok_id} onChange={(e) => set("kelompok_id", e.target.value)} className={inp}>
                <option value="">Tanpa kelompok</option>
                {kelompok.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
            </label>
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-base font-semibold text-[#14201A]">Alamat</span>
              <input data-testid={PARTICIPANTS.addAddress} value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="Alamat tempat tinggal" className={inp} />
            </label>
          </div>
        </section>
        }

        {step === 2 && <section className="rounded-2xl border border-[#E7E3D8] bg-white p-4 sm:p-5" data-testid={PARTICIPANTS.addWizardReview}>
          <h3 className="mb-3 font-bold text-[#14201A]">Tinjau data peserta</h3>
          <dl className="grid gap-2 sm:grid-cols-2">
            {[
              ["Nama lengkap", f.name],
              ["Jenis kelamin", f.gender === "L" ? "Laki-laki" : f.gender === "P" ? "Perempuan" : "Belum diisi"],
              ["Status pernikahan", MARITAL_OPTIONS.find((option) => option.value === f.marital)?.label || "Belum diisi"],
              ["Tempat, tanggal lahir", [f.birthplace, f.dob].filter(Boolean).join(", ") || "Belum diisi"],
              ["Nomor HP", f.phone || "Belum diisi"],
              ["WhatsApp", f.whatsapp || "Belum diisi"],
              ["Email", f.email || "Belum diisi"],
              ["Kelompok", kelompok.find((item) => item.id === f.kelompok_id)?.name || "Tanpa kelompok"],
              ["Alamat", f.address || "Belum diisi"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-[#F6F4EE] p-3">
                <dt className="text-xs font-semibold text-[#5F6B63]">{label}</dt>
                <dd className="mt-1 break-words text-sm font-medium text-[#14201A]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 rounded-xl bg-[#E3F3EA] p-3 text-sm text-[#0E4E31]">
            Akun peserta akan menunggu aktivasi. Pastikan tanggal lahir benar agar peserta dapat mengaktifkan akunnya.
          </p>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-2 border-[#E7E3D8] bg-white px-3 py-2 text-sm font-semibold text-[#14201A]">
            <input type="checkbox" data-testid={PARTICIPANTS.addWizardConfirm} checked={reviewConfirmed}
              onChange={(event) => setReviewConfirmed(event.target.checked)} className="h-5 w-5 accent-[#14633F]" />
            Saya sudah memeriksa data peserta.
          </label>
        </section>}

        <div className="sticky bottom-0 -mx-5 -mb-5 flex gap-2 border-t border-[#E7E3D8] bg-[#F6F4EE]/95 p-4 backdrop-blur">
          <button data-testid={step === 0 ? PARTICIPANTS.addCancel : PARTICIPANTS.addWizardPrevious} type="button"
            onClick={() => step === 0 ? onClose() : setStep((current) => Math.max(current - 1, 0))}
            className="min-h-12 flex-1 rounded-xl border-2 border-[#E7E3D8] bg-white text-base font-semibold text-[#14201A] hover:bg-[#F0EEE6]">
            {step === 0 ? "Batal" : <><ChevronLeft size={17} className="mr-1 inline" /> Kembali</>}
          </button>
          {step < 2 ? (
            <button data-testid={PARTICIPANTS.addWizardNext} type="button" onClick={nextStep}
              className="min-h-12 flex-[2] rounded-xl bg-[#14633F] text-base font-bold text-white hover:bg-[#0E4E31]">
              Lanjut <ChevronRight size={17} className="ml-1 inline" />
            </button>
          ) : (
            <button data-testid={PARTICIPANTS.addSubmit} type="submit" disabled={saving || !reviewConfirmed}
              className="min-h-12 flex-[2] rounded-xl bg-[#14633F] text-base font-bold text-white inline-flex items-center justify-center gap-2 hover:bg-[#0E4E31] disabled:opacity-60">
              {saving ? <Loader2 className="animate-spin" size={18} /> : <UserPlus size={18} />} Simpan Peserta
            </button>
          )}
        </div>
      </form>
    </ModalShell>
  );
}

export function NameTagView({ users, kelompok, cetak = {}, kartuTautan = {}, onPrinted, onKartuTautan, loading, loadError, onRetry }) {
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cetakFilter, setCetakFilter] = useState("all");
  const [orientation, setOrientation] = useState("portrait");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [printOpen, setPrintOpen] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [alasanLain, setAlasanLain] = useState("");
  const [printError, setPrintError] = useState("");
  const [printing, setPrinting] = useState(false);
  const [gantiTautan, setGantiTautan] = useState(null);
  const [filterBarOpen, setFilterBarOpen] = useState(false);
  const [drafGroup, setDrafGroup] = useState("all");
  const [drafStatus, setDrafStatus] = useState("all");
  const [drafCetak, setDrafCetak] = useState("all");
  const toolbarRef = useRef(null);

  // Bar bawah hanya tampil saat toolbar atas tidak terlihat di layar.
  useEffect(() => {
    const node = toolbarRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      // Tanpa IntersectionObserver: tampilkan bar seperti sebelumnya.
      setToolbarVisible(false);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setToolbarVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users
      .filter((user) => {
        if (groupFilter !== "all" && user.kelompok_id !== groupFilter) return false;
        if (statusFilter !== "all" && user.status !== statusFilter) return false;
        if (cetakFilter === "belum" && cetak[user.id]) return false;
        if (cetakFilter === "sudah" && !cetak[user.id]) return false;
        return !term || (user.name || "").toLowerCase().includes(term);
      })
      .sort((a, b) => (a.name || "").localeCompare(b.name || "", "id"));
  }, [users, search, groupFilter, statusFilter, cetakFilter, cetak]);

  const visibleSelected = filtered.filter((user) => selected.has(user.id));
  const allVisibleSelected = filtered.length > 0 && visibleSelected.length === filtered.length;

  // Keterangan nama kembar: bandingkan nama tanpa huruf besar/kecil & spasi ganda.
  const namaKunci = (user) => String(user?.name || "").trim().toLowerCase().replace(/\s+/g, " ");
  const kelompokNama = useMemo(() => {
    const map = new Map();
    (kelompok || []).forEach((group) => map.set(group.id, group.name));
    return map;
  }, [kelompok]);
  const keteranganKembar = useMemo(() => {
    const hitung = new Map();
    filtered.forEach((user) => {
      const key = namaKunci(user);
      hitung.set(key, (hitung.get(key) || 0) + 1);
    });
    const hasil = new Map();
    filtered.forEach((user) => {
      const key = namaKunci(user);
      if ((hitung.get(key) || 0) < 2) return;
      const kategori = golonganPeserta(user);
      const samaKategori = filtered.filter((other) => namaKunci(other) === key
        && golonganPeserta(other) === kategori).length;
      const namaKelompok = samaKategori > 1 ? (kelompokNama.get(user.kelompok_id) || "") : "";
      hasil.set(user.id, { kategori, kelompok: namaKelompok });
    });
    return hasil;
  }, [filtered, kelompokNama]);

  const toggleVisible = () => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (allVisibleSelected) filtered.forEach((user) => next.delete(user.id));
      else filtered.forEach((user) => next.add(user.id));
      return next;
    });
  };

  const printTags = () => {
    if (!visibleSelected.length) {
      toast.error("Pilih peserta dulu");
      return;
    }
    setAlasan("");
    setAlasanLain("");
    setPrintError("");
    setPrintOpen(true);
  };

  const jalankanCetak = async () => {
    if (!alasan) { setPrintError("Pilih alasan dulu."); return; }
    if (alasan === "Lainnya" && alasanLain.trim().length < 3) {
      setPrintError("Tulis alasannya.");
      return;
    }
    setPrintError("");
    setPrinting(true);
    try {
      await api.post("/staff/kartu-cetak", {
        peserta_ids: visibleSelected.map((u) => u.id),
        alasan,
        alasan_lain: alasan === "Lainnya" ? alasanLain.trim() : null,
      });
      setPrintOpen(false);
      const jumlah = visibleSelected.length;
      toast.success(`${jumlah} kartu dikirim ke cetak. Alasan: ${alasan}.`);
      window.print();
      onPrinted?.();
    } catch (e) {
      setPrintError("Gagal mencatat alasan. Coba lagi.");
    } finally {
      setPrinting(false);
    }
  };

  const tanggalSingkat = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("id-ID", {
      timeZone: "Asia/Makassar", day: "numeric", month: "short",
    });
  };

  const salinTautanKartu = async (user) => {
    try {
      let link = kartuTautan[user.id]?.link;
      if (!link) {
        const { data } = await api.post(`/staff/kartu-tautan/${user.id}`);
        link = data.link;
        onKartuTautan?.();
      }
      await navigator.clipboard.writeText(link);
      toast.success("Tautan kartu disalin.");
    } catch (_) {
      toast.error("Tidak bisa menyalin");
    }
  };

  const gantiTautanKartu = async () => {
    if (!gantiTautan) return;
    try {
      await api.post(`/staff/kartu-tautan/${gantiTautan.id}`);
      toast.success("Tautan kartu diganti. Tautan lama tidak berlaku.");
      setGantiTautan(null);
      onKartuTautan?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  return (
    <div className="space-y-5" data-testid={PARTICIPANTS.nameTagPage}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="inline-flex items-center gap-2 text-xl font-bold text-[#14201A]">
            <QrCode size={22} /> Kartu Nama Peserta
          </h1>
          <p className="mt-1 text-sm text-[#5F6B63]">Pilih peserta, tinjau kartu, lalu cetak name tag.</p>
        </div>
      </header>
      <div className="name-tag-screen-only space-y-4">
        <div className="rounded-2xl border border-[#E3F3EA] bg-[#E3F3EA] p-4 text-sm leading-relaxed text-[#0E4E31]">
          QR di kartu ini permanen dan dipakai presensi lewat scan di kegiatan, untuk peserta yang tidak memakai HP.
          Peserta yang memakai HP tetap memakai QR berputar dari menu peserta.
        </div>
        <div className="hidden gap-3 lg:grid sm:grid-cols-[minmax(0,1fr)_180px_170px_160px]">
          <label className="relative">
            <span className="sr-only">Cari nama peserta</span>
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
            <input
              data-testid={PARTICIPANTS.nameTagSearch}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama peserta"
              className="h-11 w-full rounded-full border-0 bg-[#F3F2ED] pl-11 pr-4 text-[15px] text-[#14201A] outline-none placeholder:text-[#8A948D] focus:bg-[#EEEDE7]"
            />
          </label>
          <label>
            <span className="sr-only">Filter kelompok</span>
            <select
              data-testid={PARTICIPANTS.nameTagGroupFilter}
              value={groupFilter}
              onChange={(event) => setGroupFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]"
            >
              <option value="all">Semua kelompok</option>
              {kelompok.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter status akun</span>
            <select
              data-testid={PARTICIPANTS.nameTagStatusFilter}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]"
            >
              <option value="all">Semua status akun</option>
              <option value="active">Sudah aktif</option>
              <option value="pending">Belum aktivasi</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Filter kartu</span>
            <select
              value={cetakFilter}
              onChange={(event) => setCetakFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]"
            >
              <option value="all">Semua kartu</option>
              <option value="belum">Belum dicetak</option>
              <option value="sudah">Sudah dicetak</option>
            </select>
          </label>
        </div>

        <div ref={toolbarRef} className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#14201A]">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleVisible}
              data-testid={PARTICIPANTS.nameTagSelectVisible}
              className="h-5 w-5 accent-[#14633F]"
            />
            Pilih semua hasil ({filtered.length})
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {selected.size > 0 && (
              <button type="button" onClick={() => setSelected(new Set())} data-testid={PARTICIPANTS.nameTagClearSelection}
                className="min-h-11 rounded-lg border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#5F6B63] hover:border-[#14633F]">
                Hapus pilihan
              </button>
            )}
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold tracking-wide text-[#5F6B63]">Arah kartu</span>
              <div className="flex items-center gap-2">
                <button type="button" aria-pressed={orientation === "portrait"} onClick={() => setOrientation("portrait")}
                  data-testid={PARTICIPANTS.nameTagPortrait}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-semibold ${orientation === "portrait" ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border-[#E7E3D8] bg-white text-[#5F6B63]"}`}>
                  Vertikal
                </button>
                <button type="button" aria-pressed={orientation === "landscape"} onClick={() => setOrientation("landscape")}
                  data-testid={PARTICIPANTS.nameTagLandscape}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-semibold ${orientation === "landscape" ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border-[#E7E3D8] bg-white text-[#5F6B63]"}`}>
                  Horizontal
                </button>
              </div>
            </div>
            <button type="button" aria-expanded={previewOpen} onClick={() => setPreviewOpen((open) => !open)}
              data-testid={PARTICIPANTS.nameTagPreviewToggle} disabled={!visibleSelected.length}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F] disabled:opacity-50">
              <Eye size={16} /> {previewOpen ? "Tutup pratinjau" : `Pratinjau cetak (${visibleSelected.length})`}
            </button>
            <button type="button" onClick={printTags} data-testid={PARTICIPANTS.nameTagPrint}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]">
              <Printer size={16} /> Cetak ({visibleSelected.length})
            </button>
          </div>
        </div>

        {previewOpen && (
          <section className="name-tag-screen-only rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] p-3 sm:p-4" data-testid={PARTICIPANTS.nameTagPreview}>
            <div className="mb-3">
              <h3 className="font-bold text-[#14201A]">Pratinjau siap cetak</h3>
              <p className="text-sm text-[#5F6B63]">{visibleSelected.length} kartu terpilih · {orientation === "portrait" ? "Vertikal" : "Horizontal"}</p>
            </div>
            {visibleSelected.length ? (
              <div className="grid grid-cols-1 justify-items-center gap-4 sm:grid-cols-2">
                {visibleSelected.map((user) => <NameTagCard key={user.id} user={user} orientation={orientation} preview />)}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-[#D9D4C5] bg-white p-5 text-center text-sm text-[#5F6B63]">
                Pilih peserta untuk melihat kartu yang siap dicetak.
              </p>
            )}
          </section>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-[#E7E3D8] bg-white p-8 text-sm text-[#5F6B63]">
            <Loader2 className="animate-spin" size={18} /> Memuat daftar peserta...
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-[#FBE5E3] bg-white p-6 text-center">
            <p className="text-sm text-[#5F6B63]">Daftar peserta gagal dimuat.</p>
            <button type="button" onClick={onRetry} data-testid={PARTICIPANTS.nameTagRetry} className="mt-3 min-h-11 rounded-xl bg-[#14633F] px-4 font-semibold text-white">Coba lagi</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D9D4C5] bg-white p-8 text-center text-sm text-[#5F6B63]">
            Tidak ada peserta yang cocok dengan pencarian atau filter.
          </div>
        ) : (
          <div className={`name-tag-selection-list grid gap-3 pb-24 ${orientation === "portrait" ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"}`} data-orientation={orientation}>
            {filtered.map((user) => (
              <label key={user.id} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium text-[#14201A] name-tag-screen-only ${selected.has(user.id) ? "border-[#14633F] bg-[#E3F3EA]" : "border-[#E7E3D8] bg-white"}`}>
                <input
                  type="checkbox"
                  checked={selected.has(user.id)}
                  onChange={() => setSelected((previous) => {
                    const next = new Set(previous);
                    if (next.has(user.id)) next.delete(user.id);
                    else next.add(user.id);
                    return next;
                  })}
                  data-testid={`${PARTICIPANTS.nameTagCheckboxPrefix}-${user.id}`}
                  className="h-5 w-5 accent-[#14633F]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">
                    {user.name}
                    {keteranganKembar.get(user.id)?.kategori && (
                      <span className="ml-1 text-xs font-normal text-[#5F6B63]">
                        ({keteranganKembar.get(user.id).kategori})
                      </span>
                    )}
                    {keteranganKembar.get(user.id)?.kelompok && (
                      <span className="ml-1 text-xs font-normal text-[#5F6B63]">
                        · {keteranganKembar.get(user.id).kelompok}
                      </span>
                    )}
                  </span>
                  {cetak[user.id] && (
                    <span className="block truncate text-[11px] font-normal text-[#5F6B63]">
                      Kartu dicetak: {tanggalSingkat(cetak[user.id].dicetak_pada)}, {cetak[user.id].alasan}
                    </span>
                  )}
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    <button type="button" onClick={(event) => { event.preventDefault(); salinTautanKartu(user); }}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#E7E3D8] px-2 text-[11px] font-semibold text-[#0E4E31] hover:border-[#14633F]">
                      <Link2 size={12} /> Salin tautan kartu
                    </button>
                    {kartuTautan[user.id] && (
                      <button type="button" onClick={(event) => { event.preventDefault(); setGantiTautan(user); }}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#E7E3D8] px-2 text-[11px] font-semibold text-[#5F6B63] hover:border-[#14633F]">
                        <RefreshCw size={12} /> Ganti tautan
                      </button>
                    )}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
      <div className="name-tag-print-area">
        <div className={`name-tag-print-grid name-tag-print-grid-${orientation}`} data-orientation={orientation}>
          {visibleSelected.map((user) => (
            <NameTagCard key={user.id} user={user} orientation={orientation} />
          ))}
        </div>
      </div>
      {visibleSelected.length > 0 && !toolbarVisible && (
        <div
          className="name-tag-screen-only sticky bottom-0 z-20 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-t border-[#E7E3D8] bg-white/95 px-3 py-2.5 backdrop-blur transition-all duration-200 motion-reduce:transition-none"
          style={{ paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom))" }}
          data-testid="name-tag-sticky-actions"
        >
          <span className="text-sm font-semibold text-[#14201A]">{visibleSelected.length} dipilih</span>
          <div className="flex items-center gap-2">
            <button type="button" aria-expanded={previewOpen} onClick={() => setPreviewOpen((open) => !open)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F]">
              <Eye size={16} /> Pratinjau cetak
            </button>
            <button type="button" onClick={printTags}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]">
              <Printer size={16} /> Cetak
            </button>
          </div>
        </div>
      )}

      <Modal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        title={`Cetak ${visibleSelected.length} kartu`}
        testid="name-tag-print-dialog"
        maxWidth={480}
        footer={(
          <div className="flex gap-2">
            <button type="button" onClick={() => setPrintOpen(false)}
              className="h-12 flex-1 rounded-2xl bg-[#F0EEE6] font-semibold text-[#5F6B63] hover:bg-[#E7E3D8]">
              Batalkan
            </button>
            <button type="button" onClick={jalankanCetak} disabled={printing}
              className="h-12 flex-1 rounded-2xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60">
              {printing ? "Mencatat…" : "Cetak"}
            </button>
          </div>
        )}
      >
        <div className="space-y-3 p-4">
          <p className="text-sm text-[#5F6B63]">
            Alasan ini dicatat untuk semua kartu yang dipilih.
          </p>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[#14201A]">Kenapa perlu kartu fisik?</span>
            <select
              value={alasan}
              onChange={(event) => { setAlasan(event.target.value); setPrintError(""); }}
              className="h-12 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]"
            >
              <option value="">Pilih alasan</option>
              <option value="Tidak punya device">Tidak punya device</option>
              <option value="Sudah sepuh">Sudah sepuh</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </label>
          {alasan === "Lainnya" && (
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-[#14201A]">Tulis alasannya</span>
              <input
                value={alasanLain}
                onChange={(event) => { setAlasanLain(event.target.value); setPrintError(""); }}
                maxLength={100}
                placeholder="Tulis alasannya"
                className="h-12 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]"
              />
            </label>
          )}
          {printError && (
            <p className="rounded-xl bg-[#FBE5E3] p-2.5 text-sm text-[#A32A2A]">{printError}</p>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(gantiTautan)}
        onClose={() => setGantiTautan(null)}
        title="Ganti tautan kartu"
        testid="ganti-tautan-dialog"
        maxWidth={440}
        footer={(
          <div className="flex gap-2">
            <button type="button" onClick={() => setGantiTautan(null)}
              className="h-12 flex-1 rounded-2xl bg-[#F0EEE6] font-semibold text-[#5F6B63] hover:bg-[#E7E3D8]">
              Batal
            </button>
            <button type="button" onClick={gantiTautanKartu}
              className="h-12 flex-1 rounded-2xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31]">
              Ya
            </button>
          </div>
        )}
      >
        <p className="p-4 text-sm text-[#14201A]">
          Ganti tautan kartu {gantiTautan?.name}? Tautan lama langsung tidak berlaku.
        </p>
      </Modal>

      <BarAksiMelayang
        testid="kartu-nama-bar"
        cari={{ nilai: search, onChange: setSearch, placeholder: "Cari nama peserta" }}
        filter={{
          aktif: groupFilter !== "all" || statusFilter !== "all" || cetakFilter !== "all",
          onBuka: () => {
            setDrafGroup(groupFilter);
            setDrafStatus(statusFilter);
            setDrafCetak(cetakFilter);
            setFilterBarOpen(true);
          },
        }}
      />

      <FilterBarModal
        testid="kartu-nama-filter-bar"
        open={filterBarOpen}
        onClose={() => setFilterBarOpen(false)}
        onReset={() => { setDrafGroup("all"); setDrafStatus("all"); setDrafCetak("all"); }}
        onApply={() => {
          setGroupFilter(drafGroup);
          setStatusFilter(drafStatus);
          setCetakFilter(drafCetak);
          setFilterBarOpen(false);
        }}
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#5F6B63]">Kelompok</span>
            <select data-testid="kartu-nama-bar-group" value={drafGroup} onChange={(event) => setDrafGroup(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]">
              <option value="all">Semua kelompok</option>
              {kelompok.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#5F6B63]">Status akun</span>
            <select data-testid="kartu-nama-bar-status" value={drafStatus} onChange={(event) => setDrafStatus(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]">
              <option value="all">Semua status akun</option>
              <option value="active">Sudah aktif</option>
              <option value="pending">Belum aktivasi</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#5F6B63]">Kartu</span>
            <select data-testid="kartu-nama-bar-cetak" value={drafCetak} onChange={(event) => setDrafCetak(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]">
              <option value="all">Semua kartu</option>
              <option value="belum">Belum dicetak</option>
              <option value="sudah">Sudah dicetak</option>
            </select>
          </label>
        </div>
      </FilterBarModal>
    </div>
  );
}

function NameTagCard({ user, orientation, preview = false }) {
  const kategori = golonganPeserta(user);
  return (
    <div className={`name-tag-card name-tag-card-${orientation}${preview ? " name-tag-preview-card" : ""}`}>
      <span className="name-tag-card-merek">E-Kertalangu</span>
      <div className="name-tag-card-identitas">
        <div className="name-tag-card-name">{user.name}</div>
        {kategori && <div className="name-tag-card-kategori">{kategori}</div>}
      </div>
      <QRCodeSVG value={`EKT:${user.id}`} title={`Barcode identitas ${user.name}`} size={108} level="M" fgColor="#000000" bgColor="#FFFFFF" />
      {orientation === "portrait" && (
        <span className="name-tag-card-petunjuk">Tunjukkan ke kamera saat absen</span>
      )}
    </div>
  );
}
