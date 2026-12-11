import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft, ChevronRight, Copy, Download, Loader2, Printer, QrCode, RefreshCw, Search,
} from "lucide-react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { api, formatApiErrorDetail } from "@/lib/api";
import Modal from "@/components/Modal";
import { PARTICIPANTS } from "@/constants/testIds";
import { golonganPeserta } from "./adminUtils";

const CARD_FORMATS = {
  nametag: { label: "Name tag/cocard 7,4 × 10,5 cm (A7, ada lubang tali)", width: 74, height: 105, hole: true },
  atm: { label: "Kartu ATM/KTP 8,56 × 5,4 cm", width: 85.6, height: 54 },
  nama: { label: "Kartu nama 9 × 5,5 cm", width: 90, height: 55 },
  qr: { label: "QR saja 5 × 5,5 cm", width: 50, height: 55, qrOnly: true },
};
const KENDALA = [
  ["", "Pilih kendala"],
  ["tidak_punya_device", "Tidak punya device"],
  ["sepuh", "Sepuh"],
  ["lainnya", "Lainnya"],
];
const PAGE_SIZE = 8;
const QR_SIZES = {
  nametag: { portrait: 4, landscape: 4.6 },
  atm: { portrait: 4.6, landscape: 3.6 },
  nama: { portrait: 4.8, landscape: 3.8 },
  qr: { portrait: 3.4, landscape: 3.4 },
};
const NAME_SIZES = {
  nametag: { portrait: 0.85, landscape: 0.62 },
  atm: { portrait: 0.55, landscape: 0.62 },
  nama: { portrait: 0.55, landscape: 0.62 },
  qr: { portrait: 0.5, landscape: 0.5 },
};
const NAME_WIDTHS = {
  nametag: { portrait: 6.7, landscape: 3.9 },
  atm: { portrait: 4.7, landscape: 2.96 },
  nama: { portrait: 4.8, landscape: 3.2 },
  qr: { portrait: 4.4, landscape: 4.4 },
};

function paginationItems(current, total) {
  const items = [];
  for (let number = 1; number <= total; number += 1) {
    if (number === 1 || number === total || Math.abs(number - current) <= 1) items.push(number);
    else if (items[items.length - 1] !== "…") items.push("…");
  }
  return items;
}

function cardNameSize(format, orientation, name) {
  const maximum = NAME_SIZES[format][orientation];
  const textUnits = Array.from(String(name || "").trim()).reduce((total, character) => {
    if (/\s/.test(character)) return total + 0.3;
    if (/[ilI1|.,'`:;]/.test(character)) return total + 0.3;
    if (/[mwMW@%]/.test(character)) return total + 0.85;
    if (/[A-Z0-9]/.test(character)) return total + 0.65;
    return total + 0.55;
  }, 0);
  const fitSize = (2 * NAME_WIDTHS[format][orientation] * 0.82) / Math.max(textUnits, 0.5);
  return Math.max(0.1, Math.min(maximum, fitSize));
}

export default function KartuNamaView() {
  const [users, setUsers] = useState(null);
  const [kelompok, setKelompok] = useState([]);
  const [cetak, setCetak] = useState({});
  const [kartuTautan, setKartuTautan] = useState({});
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    setUsers(null);
    setLoadError(false);
    try {
      const [usersResponse, groupsResponse, cetakResponse, tautanResponse] = await Promise.all([
        api.get("/admin/users"),
        api.get("/admin/kelompok"),
        api.get("/staff/kartu-cetak"),
        api.get("/staff/kartu-tautan"),
      ]);
      setUsers((usersResponse.data || []).filter((user) => user.roles?.includes("peserta")));
      setKelompok(groupsResponse.data || []);
      setCetak(cetakResponse.data.items || {});
      setKartuTautan(tautanResponse.data.items || {});
    } catch (error) {
      setLoadError(true);
      setUsers([]);
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const refreshPrinted = async () => {
    try {
      const { data } = await api.get("/staff/kartu-cetak");
      setCetak(data.items || {});
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    }
  };

  return (
    <KartuNamaPanel
      users={users || []}
      setUsers={setUsers}
      kelompok={kelompok}
      cetak={cetak}
      kartuTautan={kartuTautan}
      setKartuTautan={setKartuTautan}
      loading={users === null}
      loadError={loadError}
      onRetry={load}
      onPrinted={refreshPrinted}
    />
  );
}

function KartuNamaPanel({ users, setUsers, kelompok, cetak, kartuTautan, setKartuTautan, loading, loadError, onRetry, onPrinted }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cetakFilter, setCetakFilter] = useState("all");
  const [selected, setSelected] = useState(new Set());
  const [page, setPage] = useState(1);
  const [format, setFormat] = useState("nametag");
  const [orientation, setOrientation] = useState("portrait");
  const [previewIndex, setPreviewIndex] = useState(0);
  const [kendalaOpen, setKendalaOpen] = useState(false);
  const [kendala, setKendala] = useState("");
  const [savingKendala, setSavingKendala] = useState(false);
  const [savingUser, setSavingUser] = useState("");
  const [printOpen, setPrintOpen] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [alasanLain, setAlasanLain] = useState("");
  const [printError, setPrintError] = useState("");
  const [printing, setPrinting] = useState(false);
  const [replacingLink, setReplacingLink] = useState(null);
  const previewRef = useRef(null);
  const groups = useMemo(() => new Map(kelompok.map((item) => [item.id, item.name])), [kelompok]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id");
    const termDigits = term.replace(/\D/g, "");
    return users.filter((user) => {
      if (statusFilter === "active" && user.status !== "active") return false;
      if (statusFilter === "inactive" && user.status === "active") return false;
      if (cetakFilter === "belum" && cetak[user.id]) return false;
      if (cetakFilter === "sudah" && !cetak[user.id]) return false;
      if (!term) return true;
      const nameMatch = (user.name || "").toLocaleLowerCase("id").includes(term);
      const phone = String(user.phone || "").toLocaleLowerCase("id");
      const phoneMatch = phone.includes(term) || (termDigits && phone.replace(/\D/g, "").includes(termDigits));
      return nameMatch || phoneMatch;
    }).sort((a, b) => (a.name || "").localeCompare(b.name || "", "id"));
  }, [users, search, statusFilter, cetakFilter, cetak]);

  useEffect(() => { setPage(1); }, [search, statusFilter, cetakFilter]);
  useEffect(() => { setPreviewIndex(0); }, [selected]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const pageUsers = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selectedUsers = users.filter((user) => selected.has(user.id));
  const currentFormat = CARD_FORMATS[format];
  const dimensions = currentFormat.qrOnly
    ? { width: currentFormat.width, height: currentFormat.height }
    : (format === "nametag" ? orientation === "portrait" : orientation === "landscape")
      ? { width: currentFormat.width, height: currentFormat.height }
      : { width: currentFormat.height, height: currentFormat.width };
  const columns = Math.floor((190 + 3) / (dimensions.width + 3));
  const rows = Math.floor((277 + 3) / (dimensions.height + 3));
  const capacity = columns * rows;
  const pageItems = paginationItems(currentPage, pages);
  const rangeFrom = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeTo = Math.min(currentPage * PAGE_SIZE, filtered.length);
  const activePreviewIndex = Math.min(previewIndex, Math.max(0, selectedUsers.length - 1));
  const activePreviewUser = selectedUsers[activePreviewIndex];

  const toggleSelected = (id) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const simpanKendala = async (ids, value) => {
    if (!ids.length) return;
    if (ids.length > 200) {
      toast.error("Maksimal 200 peserta sekali simpan.");
      return false;
    }
    try {
      await api.patch("/staff/kartu-kendala", { peserta_ids: ids, kendala: value || null });
      setUsers((previous) => previous.map((user) => (
        ids.includes(user.id) ? { ...user, kendala_kartu: value || null } : user
      )));
      return true;
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
      return false;
    }
  };

  const terapkanKendala = async () => {
    setSavingKendala(true);
    const success = await simpanKendala(selectedUsers.map((user) => user.id), kendala);
    setSavingKendala(false);
    if (success) {
      toast.success("Kendala peserta diperbarui.");
      setKendalaOpen(false);
    }
  };

  const simpanKendalaBaris = async (user, value) => {
    setSavingUser(user.id);
    await simpanKendala([user.id], value);
    setSavingUser("");
  };

  const bukaPratinjau = () => {
    requestAnimationFrame(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const pilihFormat = (nextFormat) => {
    setFormat(nextFormat);
    setOrientation(nextFormat === "nametag" ? "portrait" : "landscape");
  };

  const siapkanCetak = () => {
    if (!selectedUsers.length) return;
    if (selectedUsers.length > 200) {
      toast.error("Maksimal 200 peserta sekali cetak.");
      return;
    }
    setAlasan("");
    setAlasanLain("");
    setPrintError("");
    setPrintOpen(true);
  };

  const cetakKartu = async () => {
    if (!alasan) { setPrintError("Pilih alasan dulu."); return; }
    if (alasan === "Lainnya" && alasanLain.trim().length < 3) {
      setPrintError("Tulis alasannya.");
      return;
    }
    setPrinting(true);
    try {
      await api.post("/staff/kartu-cetak", {
        peserta_ids: selectedUsers.map((user) => user.id),
        alasan,
        alasan_lain: alasan === "Lainnya" ? alasanLain.trim() : null,
      });
      setPrintOpen(false);
      window.print();
      onPrinted();
    } catch (error) {
      setPrintError(formatApiErrorDetail(error.response?.data?.detail));
    } finally {
      setPrinting(false);
    }
  };

  const copyCardLink = async () => {
    const user = selectedUsers[0];
    if (!user || selectedUsers.length !== 1) return;
    try {
      let link = kartuTautan[user.id]?.link;
      if (!link) {
        const { data } = await api.post(`/staff/kartu-tautan/${user.id}`);
        link = data.link;
        const { data: links } = await api.get("/staff/kartu-tautan");
        setKartuTautan(links.items || {});
      }
      await navigator.clipboard.writeText(link);
      toast.success("Tautan QR disalin.");
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || "Tidak bisa menyalin tautan.");
    }
  };

  const replaceCardLink = async () => {
    if (!replacingLink) return;
    try {
      await api.post(`/staff/kartu-tautan/${replacingLink.id}`);
      const { data } = await api.get("/staff/kartu-tautan");
      setKartuTautan(data.items || {});
      setReplacingLink(null);
      toast.success("Tautan kartu diganti. Tautan lama tidak berlaku.");
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    }
  };

  const downloadQr = () => {
    if (!selectedUsers.length) return;
    let downloaded = 0;
    selectedUsers.forEach((user, index) => {
      const svg = document.querySelector(`[data-kartu-qr="${user.id}"]`);
      if (!svg) return;
      const source = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${(user.name || "peserta").replace(/[<>:"/\\|?*]/g, "-")}-qr.svg`;
      anchor.click();
      downloaded += 1;
      window.setTimeout(() => URL.revokeObjectURL(url), 1000 + index * 250);
    });
    if (downloaded === selectedUsers.length) toast.success(`${downloaded} QR diunduh.`);
    else toast.error(`Hanya ${downloaded} dari ${selectedUsers.length} QR yang dapat disiapkan.`);
  };

  const tanggalSingkat = (iso) => {
    if (!iso) return "";
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("id-ID", {
      timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric",
    });
  };

  return (
    <div className="space-y-4" data-testid={PARTICIPANTS.nameTagPage}>
      <header>
        <h1 className="inline-flex items-center gap-2 text-xl font-bold text-[#14201A]">
          <QrCode size={22} /> Kartu nama
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-[#5F6B63]">
          Kartu ini khusus untuk peserta sepuh atau yang tidak punya perangkat. Peserta cukup menunjukkan kartu, lalu QR-nya dipindai saat kegiatan.
        </p>
      </header>

      <section className="rounded-2xl border border-[#E7E3D8] bg-white p-3 sm:p-4" aria-labelledby="name-tag-selection-heading">
        <h2 id="name-tag-selection-heading" className="font-bold text-[#14201A]">Pilih peserta</h2>
        <p className="mt-1 text-sm text-[#5F6B63]">Cari lewat nama, nomor HP, atau data lain, lalu centang nama di daftar.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-[250px_minmax(160px,1fr)_minmax(160px,1fr)_auto] lg:items-end">
          <label className="col-span-2 block min-w-0 lg:col-span-1">
            <span className="mb-1 block text-xs font-semibold text-[#5F6B63]">Nama peserta</span>
            <span className="relative block">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
              <input
                data-testid={PARTICIPANTS.nameTagSearch}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari peserta"
                className="h-11 w-full rounded-xl border border-[#8A948D] bg-white pl-10 pr-3 text-base outline-none focus:border-[#14633F] lg:w-[250px]"
              />
            </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#5F6B63]">Status</span>
            <select data-testid={PARTICIPANTS.nameTagStatusFilter} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]">
              <option value="all">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Belum aktif</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#5F6B63]">Kartu</span>
            <select data-testid={PARTICIPANTS.nameTagCardFilter} value={cetakFilter} onChange={(event) => setCetakFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]">
              <option value="all">Semua kartu</option>
              <option value="belum">Belum dicetak</option>
              <option value="sudah">Sudah dicetak</option>
            </select>
          </label>
          <button type="button" onClick={() => setPage(1)} data-testid={PARTICIPANTS.nameTagSearchButton}
            className="col-span-2 h-11 rounded-xl bg-[#14633F] px-5 font-semibold text-white hover:bg-[#0E4E31] lg:col-span-1">
            Cari
          </button>
        </div>
      </section>

      <div className="relative space-y-3" data-testid="name-tag-list-wrapper">
      <section className="name-tag-selection-toolbar sticky z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B9DEC9] bg-[#E3F3EA] p-3 shadow-sm sm:p-4"
        style={{ top: "calc(8px + env(safe-area-inset-top))" }}
        data-testid={PARTICIPANTS.nameTagSelectionSummary}>
        <div className="min-w-[140px] flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <strong className="text-sm text-[#0E4E31]">Peserta terpilih: {selected.size}/{users.length}</strong>
            <button type="button" onClick={() => setSelected(new Set())} disabled={!selected.size}
              data-testid={PARTICIPANTS.nameTagClearSelection}
              className="text-xs font-semibold text-[#14633F] underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-40">
              Lepas semua
            </button>
          </div>
          <p className="mt-1 text-xs text-[#5F6B63]">Dipakai untuk Kendala dan Buat QR</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setKendala(""); setKendalaOpen(true); }} disabled={!selected.size}
            data-testid={PARTICIPANTS.nameTagSetIssue}
            className="min-h-9 rounded-lg border border-[#14633F] bg-white px-3 text-sm font-semibold text-[#14633F] disabled:cursor-not-allowed disabled:opacity-40">
            Kendala
          </button>
          <button type="button" onClick={bukaPratinjau} disabled={!selected.size} data-testid={PARTICIPANTS.nameTagCreateQr}
            className="min-h-9 rounded-lg bg-[#14633F] px-3 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:cursor-not-allowed disabled:opacity-40">
            Buat QR ({selected.size})
          </button>
        </div>
      </section>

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
        <div className="rounded-xl border border-dashed border-[#D9D4C5] bg-white p-8 text-left text-sm text-[#5F6B63]">
          Tidak ada peserta yang cocok dengan pencarian atau filter.
        </div>
      ) : (
        <>
          <div className="space-y-2 pb-4" data-testid={PARTICIPANTS.nameTagList}>
            {pageUsers.map((user) => (
              <div key={user.id} className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-left ${selected.has(user.id) ? "border-[#14633F] bg-[#E3F3EA]" : "border-[#E7E3D8] bg-white"}`}>
                <input type="checkbox" checked={selected.has(user.id)} onChange={() => toggleSelected(user.id)}
                  aria-label={`Pilih ${user.name}`} data-testid={`${PARTICIPANTS.nameTagCheckboxPrefix}-${user.id}`}
                  className="h-4 w-4 shrink-0 accent-[#14633F]" />
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-sm text-[#14201A]">{user.name}</strong>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5F6B63]">
                    <span>{groups.get(user.kelompok_id) || "Tanpa kelompok"}</span>
                    <span data-testid={`${PARTICIPANTS.nameTagStatusPrefix}-${user.id}`} className={`rounded-full px-2 py-0.5 ${user.status === "active" ? "bg-[#E3F3EA] text-[#0E4E31]" : "bg-[#F0EEE6] text-[#5F6B63]"}`}>
                      {user.status === "active" ? "Aktif" : "Belum aktif"}
                    </span>
                    {cetak[user.id] && <span data-testid={`${PARTICIPANTS.nameTagPrintedPrefix}-${user.id}`}>Sudah dicetak</span>}
                    {cetak[user.id]?.dicetak_pada && <span>{tanggalSingkat(cetak[user.id].dicetak_pada)}</span>}
                  </div>
                  {kartuTautan[user.id] && (
                    <button type="button" onClick={() => setReplacingLink(user)} data-testid={`${PARTICIPANTS.nameTagReplaceLinkPrefix}-${user.id}`}
                      className="mt-1 inline-flex min-h-7 items-center gap-1 text-[11px] font-semibold text-[#5F6B63] underline underline-offset-2">
                      <RefreshCw size={12} /> Ganti tautan
                    </button>
                  )}
                </div>
                <label className="w-[128px] shrink-0 sm:w-[150px]">
                  <span className="sr-only">Kendala kartu {user.name}</span>
                  <select value={user.kendala_kartu || ""} disabled={savingUser === user.id}
                    onChange={(event) => simpanKendalaBaris(user, event.target.value)}
                    data-testid={`${PARTICIPANTS.nameTagIssuePrefix}-${user.id}`}
                    className="h-9 w-full rounded-lg border border-[#8A948D] bg-white px-2 text-xs text-[#14201A] outline-none focus:border-[#14633F] disabled:opacity-60">
                    {KENDALA.map(([value, label]) => <option key={value || "empty"} value={value}>{label}</option>)}
                  </select>
                </label>
              </div>
            ))}
          </div>
          <nav className="flex flex-col gap-2 rounded-xl border border-[#E7E3D8] bg-white px-3 py-2 sm:flex-row sm:items-center sm:justify-between" aria-label="Halaman daftar peserta">
            <span className="text-xs text-[#5F6B63]">Menampilkan {rangeFrom}–{rangeTo} dari {filtered.length} peserta</span>
            <div className="flex items-center justify-between gap-1 sm:justify-start">
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage <= 1}
                data-testid={PARTICIPANTS.nameTagPaginationPrevious} aria-label="Halaman sebelumnya"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E3D8] text-[#5F6B63] disabled:opacity-40">
                <ChevronLeft size={17} />
              </button>
              {pageItems.map((number, index) => number === "…" ? (
                <span key={`ellipsis-${index}`} className="px-1 text-sm text-[#5F6B63]" aria-hidden="true">…</span>
              ) : (
                <button key={number} type="button" onClick={() => setPage(number)}
                  aria-current={number === currentPage ? "page" : undefined}
                  data-testid={`${PARTICIPANTS.nameTagPaginationPagePrefix}-${number}`}
                  className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${
                    number === currentPage ? "bg-[#14633F] text-white" : "text-[#5F6B63] hover:bg-[#F0EEE6]"
                  }`}>
                  {number}
                </button>
              ))}
              <button type="button" onClick={() => setPage((value) => Math.min(pages, value + 1))} disabled={currentPage >= pages}
                data-testid={PARTICIPANTS.nameTagPaginationNext} aria-label="Halaman berikutnya"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E3D8] text-[#5F6B63] disabled:opacity-40">
                <ChevronRight size={17} />
              </button>
            </div>
          </nav>
        </>
      )}
      </div>

      <section ref={previewRef} className="scroll-mt-24 space-y-4 rounded-2xl border border-[#E7E3D8] bg-white p-3 sm:p-4" aria-labelledby="name-tag-preview-heading">
        <div>
          <h2 id="name-tag-preview-heading" className="font-bold text-[#14201A]">Pratinjau</h2>
          <label className="mt-3 block max-w-lg">
            <span className="mb-1 block text-xs font-semibold text-[#5F6B63]">Format cetak</span>
            <select data-testid={PARTICIPANTS.nameTagFormat} value={format} onChange={(event) => pilihFormat(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-sm outline-none focus:border-[#14633F]">
              {Object.entries(CARD_FORMATS).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
            </select>
          </label>
          {!currentFormat.qrOnly && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" aria-pressed={orientation === "portrait"} onClick={() => setOrientation("portrait")}
                data-testid={PARTICIPANTS.nameTagPortrait}
                className={`min-h-9 rounded-lg border px-3 text-sm font-semibold ${orientation === "portrait" ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border-[#E7E3D8] bg-white text-[#5F6B63]"}`}>
                Tegak
              </button>
              <button type="button" aria-pressed={orientation === "landscape"} onClick={() => setOrientation("landscape")}
                data-testid={PARTICIPANTS.nameTagLandscape}
                className={`min-h-9 rounded-lg border px-3 text-sm font-semibold ${orientation === "landscape" ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border-[#E7E3D8] bg-white text-[#5F6B63]"}`}>
                Mendatar
              </button>
            </div>
          )}
        </div>

        {selectedUsers.length ? (
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-3" aria-label="Navigasi pratinjau kartu">
              <button type="button" onClick={() => setPreviewIndex(Math.max(0, activePreviewIndex - 1))}
                disabled={activePreviewIndex <= 0} aria-label="Kartu sebelumnya" data-testid="name-tag-preview-previous"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E3D8] text-[#5F6B63] disabled:opacity-40">
                <ChevronLeft size={17} />
              </button>
              <span className="min-w-[110px] text-center text-sm font-semibold text-[#5F6B63]">
                Kartu {activePreviewIndex + 1} dari {selectedUsers.length}
              </span>
              <button type="button" onClick={() => setPreviewIndex(Math.min(selectedUsers.length - 1, activePreviewIndex + 1))}
                disabled={activePreviewIndex >= selectedUsers.length - 1} aria-label="Kartu berikutnya" data-testid="name-tag-preview-next"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E3D8] text-[#5F6B63] disabled:opacity-40">
                <ChevronRight size={17} />
              </button>
            </div>
            <KartuNamaCard key={activePreviewUser.id} user={activePreviewUser} format={currentFormat}
              formatKey={format} dimensions={dimensions} orientation={orientation} preview qrId={activePreviewUser.id} />
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#D9D4C5] bg-[#FAFAF7] p-5 text-left text-sm text-[#5F6B63]">
            Pilih peserta untuk menampilkan pratinjau QR.
          </p>
        )}

        <div className="grid gap-3 rounded-xl bg-[#F6F4EE] p-3 sm:grid-cols-[150px_1fr] sm:items-center">
          <div className="kartu-nama-a4-diagram" style={{ "--kartu-diagram-kolom": columns }} aria-label={`Ilustrasi A4, ${capacity} kartu`}>
            {Array.from({ length: Math.min(capacity, 36) }, (_, index) => <span key={index} />)}
          </div>
          <div>
            <strong className="text-sm text-[#14201A]">1 lembar A4 muat ±{capacity} kartu</strong>
            <p className="mt-1 text-xs leading-relaxed text-[#5F6B63]">
              Ukuran cetak {(dimensions.width / 10).toLocaleString("id-ID")} × {(dimensions.height / 10).toLocaleString("id-ID")} cm. Ukuran ini 100% sesuai kertas A4. Saat mencetak pilih skala 100%, bukan “Sesuaikan ke halaman”.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={siapkanCetak} disabled={!selected.size} data-testid={PARTICIPANTS.nameTagPrint}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#14633F] px-3 text-sm font-semibold text-white disabled:opacity-40">
            <Printer size={16} /> Siap cetak
          </button>
          <button type="button" onClick={downloadQr} disabled={!selected.size} data-testid={PARTICIPANTS.nameTagDownload}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#14633F] bg-white px-3 text-sm font-semibold text-[#14633F] disabled:opacity-40">
            <Download size={16} /> Unduh QR
          </button>
          <button type="button" onClick={copyCardLink} disabled={selected.size !== 1} data-testid={PARTICIPANTS.nameTagCopyLink}
            title={selected.size !== 1 ? "Pilih tepat satu peserta untuk menyalin tautannya" : undefined}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] disabled:opacity-40">
            <Copy size={16} /> Salin tautan QR
          </button>
        </div>
      </section>

      <div className="kartu-nama-print-area" aria-hidden="true">
        {Array.from({ length: Math.ceil(selectedUsers.length / capacity) }, (_, pageIndex) => (
          <div className="kartu-nama-print-page" key={pageIndex} style={{
            "--kartu-kolom": columns,
            "--kartu-lebar": `${dimensions.width}mm`,
            "--kartu-tinggi": `${dimensions.height}mm`,
          }}>
            {selectedUsers.slice(pageIndex * capacity, (pageIndex + 1) * capacity).map((user) => (
              <KartuNamaCard key={user.id} user={user} format={currentFormat} formatKey={format}
                dimensions={dimensions} orientation={orientation} qrId={user.id} />
            ))}
          </div>
        ))}
      </div>

      <Modal open={kendalaOpen} onClose={() => setKendalaOpen(false)} title="Kendala" testid={PARTICIPANTS.nameTagIssueModal}
        closeTestId={PARTICIPANTS.nameTagIssueModalClose} maxWidth={480}
        footer={(
          <button type="button" onClick={terapkanKendala} disabled={savingKendala}
            data-testid={PARTICIPANTS.nameTagIssueApply}
            className="h-11 w-full rounded-xl bg-[#14633F] font-semibold text-white disabled:opacity-60">
            {savingKendala ? "Menyimpan..." : "Terapkan"}
          </button>
        )}>
        <div className="space-y-3 p-4">
          <p className="text-sm leading-relaxed text-[#5F6B63]">
            Pilih kendala untuk {selected.size} peserta yang dipilih. Kendala membantu pengurus tahu siapa yang perlu kartu cetak.
          </p>
          <label className="block">
            <span className="sr-only">Pilih kendala</span>
            <select value={kendala} onChange={(event) => setKendala(event.target.value)} data-testid={PARTICIPANTS.nameTagIssueSelect}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]">
              {KENDALA.map(([value, label]) => <option key={value || "empty"} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      </Modal>

      <Modal open={printOpen} onClose={() => setPrintOpen(false)} title={`Siap cetak ${selectedUsers.length} kartu`}
        testid={PARTICIPANTS.nameTagPrintDialog} closeTestId={PARTICIPANTS.nameTagPrintDialogClose} maxWidth={480}
        footer={(
          <div className="flex gap-2">
            <button type="button" onClick={() => setPrintOpen(false)} data-testid={PARTICIPANTS.nameTagPrintCancel}
              className="h-11 flex-1 rounded-xl bg-[#F0EEE6] font-semibold text-[#5F6B63]">Batal</button>
            <button type="button" onClick={cetakKartu} disabled={printing} data-testid={PARTICIPANTS.nameTagPrintConfirm}
              className="h-11 flex-1 rounded-xl bg-[#14633F] font-semibold text-white disabled:opacity-60">
              {printing ? "Menyiapkan..." : "Cetak"}
            </button>
          </div>
        )}>
        <div className="space-y-3 p-4">
          <p className="text-sm text-[#5F6B63]">Alasan cetak tetap dicatat untuk peserta yang dipilih.</p>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[#14201A]">Alasan cetak</span>
            <select value={alasan} onChange={(event) => { setAlasan(event.target.value); setPrintError(""); }}
              data-testid={PARTICIPANTS.nameTagPrintReason}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-base outline-none focus:border-[#14633F]">
              <option value="">Pilih alasan</option>
              <option value="Tidak punya device">Tidak punya device</option>
              <option value="Sudah sepuh">Sudah sepuh</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </label>
          {alasan === "Lainnya" && <input value={alasanLain} onChange={(event) => { setAlasanLain(event.target.value); setPrintError(""); }}
            data-testid={PARTICIPANTS.nameTagPrintReasonOther} maxLength={100} placeholder="Tulis alasannya" className="h-11 w-full rounded-xl border border-[#8A948D] px-3 text-base" />}
          {printError && <p className="rounded-lg bg-[#FBE5E3] p-2 text-sm text-[#A32A2A]">{printError}</p>}
        </div>
      </Modal>

      <Modal open={Boolean(replacingLink)} onClose={() => setReplacingLink(null)} title="Ganti tautan kartu"
        testid={PARTICIPANTS.nameTagReplaceDialog} closeTestId={PARTICIPANTS.nameTagReplaceDialogClose} maxWidth={440}
        footer={(
          <div className="flex gap-2">
            <button type="button" onClick={() => setReplacingLink(null)} data-testid={PARTICIPANTS.nameTagReplaceCancel}
              className="h-11 flex-1 rounded-xl bg-[#F0EEE6] font-semibold text-[#5F6B63]">Batal</button>
            <button type="button" onClick={replaceCardLink} data-testid={PARTICIPANTS.nameTagReplaceConfirm}
              className="h-11 flex-1 rounded-xl bg-[#14633F] font-semibold text-white">Ya, ganti</button>
          </div>
        )}>
        <p className="p-4 text-sm text-[#14201A]">Ganti tautan kartu {replacingLink?.name}? Tautan lama langsung tidak berlaku.</p>
      </Modal>
    </div>
  );
}

function KartuNamaCard({ user, format, formatKey, dimensions, orientation, preview = false, qrId }) {
  const category = golonganPeserta(user);
  const qrSize = QR_SIZES[formatKey][orientation];
  const nameSize = cardNameSize(formatKey, orientation, user.name);
  const categoryCapacity = formatKey === "nametag" && orientation === "portrait" ? 20
    : orientation === "landscape" ? 12 : 18;
  const categoryScale = Math.max(0.5, Math.min(1, categoryCapacity / Math.max(category?.length || 1, 1)));
  const scale = preview ? Math.min(1, 300 / (dimensions.width * 3.7795275591)) : 1;
  const qrRef = (node) => {
    const svg = node?.querySelector("svg");
    if (svg && qrId) svg.dataset.kartuQr = qrId;
  };
  return (
    <div
      className={`kartu-nama-card${preview ? " kartu-nama-card-preview" : ""}${format.qrOnly ? " kartu-nama-card-qr-only" : ""}`}
      style={{
        "--kartu-lebar": `${dimensions.width}mm`,
        "--kartu-tinggi": `${dimensions.height}mm`,
        "--kartu-skala": scale,
        "--kartu-qr-size": `${qrSize}cm`,
        "--kartu-name-size": `${nameSize}cm`,
        "--kartu-category-scale": categoryScale,
      }}
      data-format={formatKey}
      data-orientation={orientation}
      ref={qrRef}
    >
      {format.hole && <span className="kartu-nama-card-hole" aria-hidden="true" />}
      <span className="kartu-nama-card-brand">E-Kertalangu</span>
      <div className="kartu-nama-card-identity">
        <strong>{user.name}</strong>
        {!format.qrOnly && category && <span className="kartu-nama-card-category">{category}</span>}
      </div>
      <div className="kartu-nama-card-qr-frame">
        <QRCodeSVG value={`EKT:${user.id}`} title={`QR ${user.name}`} size={180} level="M" fgColor="#000000" bgColor="#FFFFFF" />
      </div>
      {format.hole && <span className="kartu-nama-card-strip" aria-hidden="true" />}
    </div>
  );
}
