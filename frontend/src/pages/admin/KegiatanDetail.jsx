import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, CalendarDays, Clock, MapPin, User, BookOpen, Loader2, Search,
  ListChecks, ScanLine, MessageSquareText, UserPlus, PhoneCall,
  Copy, RefreshCw, Download, Send, Trash2, CheckCircle2, AlertTriangle,
  Users, PhoneOff, ClipboardList, MoreHorizontal, Pencil,
  Share2, RotateCcw, Layers, FileBarChart2, CheckCheck, ChevronLeft, ChevronRight,
  Maximize2, Minimize2, MonitorSmartphone, X, Link2, ClipboardCheck, Check, Shuffle, Hash,
  ArrowLeftRight, QrCode,
  ShieldCheck, UserCheck, CircleCheck, CalendarPlus,
} from "lucide-react";
import { toast } from "sonner";
import { ACTIVITIES } from "@/constants/testIds";
import ActionModal from "@/components/ActionModal";
import Modal from "@/components/Modal";
import { useAuth } from "@/context/AuthContext";
import BarAksiMelayang, { FilterBarModal } from "@/components/BarAksiMelayang";
import KegiatanRekapPanel from "./KegiatanRekapPanel";
import ShareRekapDialog from "./ShareRekapDialog";
import { api, formatApiErrorDetail, isOfflineError } from "@/lib/api";
import { useOfflineQueue } from "@/lib/offline";
import OfflineBanner from "@/components/OfflineBanner";
import QrScanner from "@/components/QrScanner";
import QrKegiatan, { rentangJamKegiatan } from "@/components/QrKegiatan";
import { waNumber } from "@/components/ContactButtons";
import {
  typeLabel, typeColor, tanggalPanjang, tanggalSingkat, hhmm,
  AUDIENCE_LABEL, GENDER_FILTER_LABEL, phaseOf, phaseMeta,
} from "./kegiatanUtils";
import { pesanPenolakanScan } from "./adminUtils";
import { DelegasiModal } from "./KegiatanExtras";
import useMediaQuery from "@/hooks/useMediaQuery";
import TombolCaraPakai from "@/components/TombolCaraPakai";

/**
 * FASE 8 — HALAMAN DETAIL ABSEN KEGIATAN.
 *
 * Menggantikan modal absensi yang sempit: sekarang berupa halaman penuh dengan
 * NAVIGASI BAR HORIZONTAL (bisa digeser di HP) berisi seluruh pekerjaan absen
 * pada satu kegiatan — ringkasan, absen manual (mendukung mode offline), scan
 * barcode, daftar tamu, tindak lanjut peserta yang tidak hadir, kode akses, dan
 * kotak pesan/saran.
 */

// Singkatan H / I / A supaya baris absen tetap ringkas di HP.
const STATUS_BTN = {
  hadir: { label: "H", full: "Hadir", on: "bg-[#14633F] text-white", off: "text-[#14633F]" },
  izin: { label: "I", full: "Izin", on: "bg-[#8A5A00] text-white", off: "text-[#6B4500]" },
  sakit: { label: "S", full: "Sakit", on: "bg-[#1D4F91] text-white", off: "text-[#1D4F91]" },
  alpha: { label: "A", full: "Alpha", on: "bg-[#A32A2A] text-white", off: "text-[#A32A2A]" },
};

const FOLLOWUP_META = {
  belum_dihubungi: { label: "Belum dihubungi", cls: "bg-[#F0EEE6] text-[#5F6B63]" },
  sudah_dihubungi: { label: "Sudah dihubungi", cls: "bg-[#D9F2F4] text-[#1D4F91]" },
  akan_hadir: { label: "Akan hadir", cls: "bg-[#E3F3EA] text-[#0E4E31]" },
  tidak_bisa: { label: "Tidak bisa hadir", cls: "bg-[#FBE5E3] text-[#A32A2A]" },
};

export default function KegiatanDetail({ kegiatanId, onBack, onChanged, onEdit,
                                        onReminder, onToggleStatus, onDelete,
                                        onRekapGabungan, onSalinJadwal,
                                        onBukaTutorial, onBukaMejaPresensi }) {
  const [tab, setTab] = useState("manual");
  const [showActions, setShowActions] = useState(false);
  const [delegasiOpen, setDelegasiOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [scanKegiatanOpen, setScanKegiatanOpen] = useState(false);
  // Mode pos lama tetap tersimpan (tidak dihapus) — perangkat presensi sekarang
  // dibuka lewat menu "Meja presensi", bukan dari Detail Kegiatan.
  const [posOpen, setPosOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  // Bar melayang (HP): cari peserta, filter status absen, menu aksi.
  const [cariPeserta, setCariPeserta] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [filterBarOpen, setFilterBarOpen] = useState(false);
  const [drafStatus, setDrafStatus] = useState("semua");
  // Menu "Mode pos scan" hanya untuk laptop; di HP tombolnya tetap ada.
  const layarLebar = useMediaQuery("(min-width: 1024px)");

  const load = useCallback(async (silent = false) => {
    if (!silent) setData((d) => d);
    try {
      const { data: d } = await api.get(`/admin/kegiatan/${kegiatanId}/rekap`);
      setData(d);
      setErr("");
    } catch (e) {
      if (isOfflineError(e)) setErr("Perangkat sedang tanpa internet. Data terakhir tetap ditampilkan.");
      else setErr(formatApiErrorDetail(e.response?.data?.detail));
    }
  }, [kegiatanId]);

  useEffect(() => { load(); }, [load]);

  const k = data?.kegiatan;
  const publik = (k?.audience || "reguler") === "publik";
  const mapLabel = k?.location || k?.maps_query;
  const alphaAllowed = Boolean(k && (
    k.status !== "open"
    || Date.now() >= Date.parse(`${k.date}T${k.end_time}:00+08:00`)
  ));

  const jumlahMenunggu = (data?.qr_publik_menunggu || []).length;
  const TABS = useMemo(() => ([
    { key: "manual", label: "Absen Manual", short: "Absen", icon: ListChecks },
    ...(publik ? [{ key: "tamu", label: "Tamu", short: "Tamu", icon: UserPlus, badge: jumlahMenunggu }] : []),
    { key: "izin", label: "Izin", short: "Izin", icon: ClipboardCheck },
    ...(k?.fitur_regu ? [{ key: "regu", label: "Regu", short: "Regu", icon: Users }] : []),
    ...(k?.fitur_undian ? [{ key: "undian", label: "Nomor undian", short: "Undian", icon: Hash }] : []),
    { key: "rekap", label: "Rekap / Laporan", short: "Rekap", icon: FileBarChart2 },
    { key: "pesan", label: "Pesan / Kesan", short: "Pesan", icon: MessageSquareText },
  ]), [publik, k?.fitur_regu, k?.fitur_undian, jumlahMenunggu]);

  if (!data) {
    return (
      <div>
        <BackBar onBack={onBack} title="Detail Kegiatan" />
        <div className="p-5 flex items-center justify-center gap-2 text-sm text-[#5F6B63]">
          <Loader2 className="animate-spin text-[#0E4E31]" size={20} /> Memuat kegiatan…
        </div>
        {err && <p className="text-center text-sm text-[#A32A2A]">{err}</p>}
      </div>
    );
  }

  const phase = phaseOf(k);
  const pm = phaseMeta(phase);

  return (
    <div data-testid="kegiatan-detail-view">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <BackBar onBack={onBack} title={k.name} />
        <TombolCaraPakai halaman="detail_kegiatan" onBukaTutorial={onBukaTutorial} />
        {/* Tombol header hanya di laptop; di HP dipindah ke BarAksiMelayang. */}
        <button type="button" data-testid="detail-scan-kegiatan"
          onClick={() => setScanKegiatanOpen(true)}
          className="ml-auto hidden h-10 px-3.5 rounded-xl bg-[#14633F] text-white font-semibold text-sm lg:inline-flex items-center gap-2 hover:bg-[#0E4E31]">
          <ScanLine size={17} /> Scan kegiatan
        </button>
        <button type="button" onClick={() => setShareOpen(true)}
          className="hidden h-10 px-3.5 rounded-xl border-2 border-[#E7E3D8] bg-white text-[#5F6B63] font-semibold text-sm lg:inline-flex items-center gap-2 hover:border-[#14633F] hover:text-[#0E4E31]">
          <Share2 size={17} /> Bagikan rekap
        </button>
        <button
          data-testid="kegiatan-detail-actions-button"
          onClick={() => setShowActions(true)}
          className="hidden h-10 px-3.5 rounded-xl border-2 border-[#E7E3D8] bg-white text-[#5F6B63] font-semibold text-sm lg:inline-flex items-center gap-2 hover:border-[#14633F] hover:text-[#0E4E31]"
        >
          <MoreHorizontal size={17} /> Aksi kegiatan
        </button>
      </div>
      {scanOpen && (
        <div className="mb-4">
          <ScanTabPanel kegiatanId={kegiatanId} closed={k.status !== "open"}
            onReload={() => { load(true); if (onChanged) onChanged(); }} />
        </div>
      )}

      {/* Kartu info kegiatan */}
      <div className="bg-white rounded-2xl border border-[#E7E3D8] p-4 sm:p-5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: `${typeColor(k.type)}1a`, color: typeColor(k.type) }}>{typeLabel(k.type)}</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pm.cls}`}>{pm.badge}</span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#D9F2F4] text-[#0E4E31]">{AUDIENCE_LABEL[k.audience] || "Reguler"}</span>
          {(k.filter_labels && k.filter_labels.length
            ? k.filter_labels
            : (k.gender_filter && k.gender_filter !== "semua" ? [GENDER_FILTER_LABEL[k.gender_filter]] : [])
          ).map((l) => (
            <span key={l} className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#FBE5E3] text-[#A32A2A]">{l}</span>
          ))}
        </div>
        <h2 className="font-heading text-xl font-bold text-[#14201A] mt-2">{k.name}</h2>
        <div className="text-sm text-[#5F6B63] mt-2 flex flex-wrap gap-x-5 gap-y-1">
          <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} /> Tanggal {String(k.date || "").split("-")[2] || "—"}</span>
          <span className="inline-flex items-center gap-1.5"><Clock size={15} /> {k.start_time}–{k.end_time} WITA</span>
          {mapLabel && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.maps_query || k.location)}`}
            target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[#0E4E31] underline">
            <MapPin size={15} /> {mapLabel}
          </a>}
          {k.teacher && <span className="inline-flex items-center gap-1.5"><User size={15} /> {k.teacher}</span>}
          {k.material && <span className="inline-flex items-center gap-1.5"><BookOpen size={15} /> {k.material}</span>}
        </div>
        {/* FASE 10 — aksi cepat grup sesi: rekap per sesi & salin jadwal */}
        {(k.session_total || 1) > 1 && k.session_group_id && (
          <div className="mt-3 flex flex-wrap gap-2" data-testid="detail-sesi-actions">
            <button type="button" data-testid="detail-rekap-gabungan" onClick={() => onRekapGabungan && onRekapGabungan(k)}
              className="h-10 px-3.5 rounded-xl bg-[#14633F] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#0E4E31]">
              <FileBarChart2 size={16} /> Rekap Kehadiran per Sesi
            </button>
            <button type="button" data-testid="detail-salin-jadwal" onClick={() => onSalinJadwal && onSalinJadwal(k)}
              className="h-10 px-3.5 rounded-xl border-2 border-[#14633F] text-[#0E4E31] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#E3F3EA]">
              <Copy size={16} /> Salin Jadwal Sesi
            </button>
          </div>
        )}
      </div>

      <nav aria-label="Breadcrumb" className="my-3 flex min-w-0 items-center gap-1 text-[13px]" data-testid={ACTIVITIES.breadcrumb}>
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-2 font-semibold text-[#0E4E31] transition-colors hover:bg-[#E3F3EA]"
        >
          <ChevronLeft size={16} aria-hidden="true" /> Kegiatan
        </button>
        <ChevronRight size={14} className="shrink-0 text-[#8A948D]" aria-hidden="true" />
        <span className="min-w-0 truncate font-medium text-[#5F6B63]" aria-current="page">{k.name}</span>
      </nav>

      {/* Tab Detail Kegiatan: di HP tidak melayang, tanpa geser samping.
          Maksimal 5 tab satu baris, 6-7 tab dua baris; tinggi tab minimal 48px. */}
      <div className="mt-3 rounded-2xl border border-[#E7E3D8] bg-white p-2 lg:sticky lg:top-2 lg:z-20 lg:mx-auto lg:w-fit lg:max-w-full lg:bg-white/95 lg:shadow-lg lg:backdrop-blur">
        <div
          className={`grid gap-1.5 ${TABS.length <= 5 ? "grid-cols-5" : "grid-cols-4"}`}
          data-testid="kegiatan-detail-tabs"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const on = tab === t.key;
            return (
              <button
                key={t.key}
                data-testid={`keg-tab-${t.key}`}
                onClick={() => setTab(t.key)}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1.5 font-semibold transition-colors lg:min-h-11 lg:flex-row lg:gap-2 lg:px-3.5 lg:text-sm ${
                  on
                    ? "bg-[#E3F3EA] text-[#0E4E31] border-[#14633F]"
                    : "bg-[#F0EEE6] text-[#5F6B63] border-transparent hover:bg-[#E7E3D8] hover:text-[#14201A]"
                }`}
              >
                <Icon size={18} className="shrink-0 lg:hidden" aria-hidden="true" />
                <Icon size={16} className="hidden shrink-0 lg:block" aria-hidden="true" />
                <span className="text-[11px] leading-tight lg:hidden">{t.short || t.label}</span>
                <span className="hidden lg:inline">{t.label}</span>
                {t.badge > 0 && (
                  <span
                    data-testid={`keg-tab-badge-${t.key}`}
                    className="ml-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#FBF1D6] px-1.5 py-0.5 text-[10px] font-bold text-[#6B4500]"
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {tab === "manual" && (
          <AbsenManual kegiatanId={kegiatanId} rows={data.rows || []} closed={k.status !== "open"} alphaAllowed={alphaAllowed}
            kegiatan={k}
            filterStatus={filterStatus}
            cariLuar={cariPeserta}
            onReload={() => { load(true); if (onChanged) onChanged(); }} />
        )}
        {tab === "tamu" && (
          <TamuPanel kegiatanId={kegiatanId} guests={data.guests || []}
            menunggu={data.qr_publik_menunggu || []}
            onReload={() => { load(true); if (onChanged) onChanged(); }} />
        )}
        {tab === "publik" && <BarcodePublikPanel kegiatanId={kegiatanId} />}
        {tab === "izin" && <IzinPanel kegiatanId={kegiatanId} />}
        {tab === "regu" && <ReguPanel kegiatanId={kegiatanId} jenis="regu" />}
        {tab === "undian" && <ReguPanel kegiatanId={kegiatanId} jenis="undian" />}
        {tab === "rekap" && <KegiatanRekapPanel kegiatanId={kegiatanId} />}
        {tab === "tindak" && <TindakLanjut kegiatanId={kegiatanId} />}
        {tab === "pesan" && <PesanPanel kegiatanId={kegiatanId} />}
      </div>

      {posOpen && (
        <PosScan kegiatan={k} onClose={() => setPosOpen(false)}
          onReload={() => { load(true); if (onChanged) onChanged(); }} />
      )}
      {scanKegiatanOpen && (
        <ScanKegiatanLayar kegiatan={k} onClose={() => setScanKegiatanOpen(false)}
          onReload={() => { load(true); if (onChanged) onChanged(); }} />
      )}

      <ShareRekapDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        mode="kegiatan"
        id={kegiatanId}
      />

      {showActions && (
        <ActionModal
          testid="kegiatan-detail-actions"
          title="Aksi kegiatan"
          subtitle={k.name}
          onClose={() => setShowActions(false)}
          actions={[
            {
              key: "status",
              testid: "detail-opsi-status",
              label: k.status === "open" ? "Tandai selesai" : "Buka kembali",
              desc: k.status === "open" ? "Tutup absensi kegiatan ini" : "Aktifkan kembali absensi",
              icon: k.status === "open" ? CircleCheck : RotateCcw,
              onClick: () => onToggleStatus && onToggleStatus(k),
            },
            // Di laptop tombol "Scan kegiatan" sudah ada di header, jadi item
            // menu ini hanya ditampilkan di HP.
            layarLebar ? null : {
              key: "scan-kegiatan", testid: "detail-opsi-scan-kegiatan",
              label: "Scan kegiatan",
              desc: "Kamera scan peserta dan QR kegiatan berdampingan", icon: ScanLine,
              onClick: () => { setShowActions(false); setScanKegiatanOpen(true); },
            },
            {
              key: "absen-qr", testid: "detail-opsi-absen-qr", label: "QR Absen Mandiri",
              desc: "Tampilkan QR kegiatan untuk dipindai peserta", icon: QrCode,
              onClick: () => { setShowActions(false); setQrOpen(true); },
            },
            {
              key: "salin", testid: "detail-opsi-salin", label: "Salin ke tanggal lain",
              desc: (k.session_total || 1) > 1 ? "Salin pola semua sesi hari ini ke tanggal lain" : "Salin jadwal ini ke tanggal lain",
              icon: CalendarPlus,
              onClick: () => onSalinJadwal && onSalinJadwal(k),
            },
            {
              key: "edit", testid: "detail-opsi-edit", label: "Edit kegiatan",
              desc: "Ubah nama, jadwal, pengajar", icon: Pencil,
              onClick: () => onEdit && onEdit(k),
            },
            {
              key: "penjaga", testid: "detail-opsi-penjaga", label: "Petugas presensi",
              desc: "Tunjuk peserta yang mengisi absen saat Anda tidak di lokasi", icon: UserCheck,
              onClick: () => { setShowActions(false); setDelegasiOpen(true); },
            },
            {
              key: "delete", testid: "detail-opsi-delete", label: "Hapus kegiatan",
              desc: "Tindakan ini tidak bisa dibatalkan", icon: Trash2, hapus: true,
              onClick: () => onDelete && onDelete(k),
            },
          ]}
        />
      )}
      {delegasiOpen && (
        <DelegasiModal kegiatan={k} onClose={() => { setDelegasiOpen(false); load(true); }} />
      )}
      {qrOpen && (
        <Modal
          onClose={() => setQrOpen(false)}
          title="QR Absen Mandiri"
          subtitle={k.name}
          testid="modal-absen-qr"
          maxWidth={560}
          centerOnMobile
        >
          <QrKegiatan
            kegiatanId={kegiatanId}
            nama={k.name}
            jam={rentangJamKegiatan(k)}
          />
        </Modal>
      )}

      {/* Bar tombol melayang (HP): cari peserta, filter status, scan, bagikan, aksi. */}
      <BarAksiMelayang
        testid="detail-bar"
        cari={{
          nilai: cariPeserta,
          onChange: (v) => { setCariPeserta(v); if (tab !== "manual") setTab("manual"); },
          placeholder: "Cari peserta",
        }}
        filter={{
          aktif: filterStatus !== "semua",
          onBuka: () => { setDrafStatus(filterStatus); setFilterBarOpen(true); },
        }}
        tengah={{ onClick: () => setScanOpen(true), label: "Scan barcode", icon: ScanLine }}
        bagikan={{ onClick: () => setShareOpen(true), label: "Bagikan rekap" }}
        aksi={{ onClick: () => setShowActions(true), label: "Aksi kegiatan" }}
      />

      <FilterBarModal
        open={filterBarOpen}
        onClose={() => setFilterBarOpen(false)}
        onReset={() => setDrafStatus("semua")}
        onApply={() => { setFilterStatus(drafStatus); setFilterBarOpen(false); }}
        testid="detail-filter-bar"
      >
        <div className="flex flex-wrap gap-1.5" data-testid="detail-filter-bar-status">
          {[
            { key: "semua", label: "Semua" },
            { key: "belum", label: "Belum diabsen" },
            { key: "hadir", label: "Hadir" },
            { key: "izin", label: "Izin" },
            { key: "sakit", label: "Sakit" },
            { key: "alpha", label: "Alpha" },
            ...(k?.dari_pendaftaran ? [{ key: "tidak_ikut", label: "Tidak ikut" }] : []),
          ].map((f) => {
            const on = drafStatus === f.key;
            return (
              <button key={f.key} type="button" onClick={() => setDrafStatus(f.key)}
                aria-pressed={on}
                data-testid={`detail-filter-bar-status-${f.key}`}
                className={`inline-flex h-10 items-center rounded-full px-3 text-xs font-semibold ${
                  on ? "border-2 border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border border-[#D9D4C5] bg-white text-[#5F6B63]"
                }`}>
                {f.label}
              </button>
            );
          })}
        </div>
      </FilterBarModal>
    </div>
  );
}

function BackBar({ onBack, title }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <button
        data-testid="kegiatan-detail-back"
        onClick={onBack}
        className="h-10 px-3 rounded-xl border border-[#E7E3D8] bg-white text-[#5F6B63] font-semibold text-sm inline-flex items-center gap-2 hover:border-[#14633F] hover:text-[#0E4E31]"
      >
        <ArrowLeft size={17} /> Kembali
      </button>
      <div className="font-bold text-[#0E4E31] truncate">{title}</div>
    </div>
  );
}

function Stat({ value, label, bg, fg, testid }) {
  return (
    <div className="rounded-xl p-3 text-center" style={{ backgroundColor: bg }} data-testid={testid}>
      <div className="text-xl font-bold" style={{ color: fg }}>{value ?? 0}</div>
      <div className="text-xs text-[#5F6B63]">{label}</div>
    </div>
  );
}

/* ------------------------- Barcode publik (kegiatan terbuka) ------------------------- */
function BarcodePublikPanel({ kegiatanId }) {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    api.get(`/admin/kegiatan/${kegiatanId}/publik-qr`)
      .then(({ data }) => setInfo(data))
      .catch((e) => toast.error(formatApiErrorDetail(e.response?.data?.detail)));
  }, [kegiatanId]);

  if (!info) return <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>;

  const download = () => {
    const a = document.createElement("a");
    a.href = info.image;
    a.download = `barcode_publik_${(info.kegiatan_name || "kegiatan").replace(/\s+/g, "_")}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E7E3D8] p-5 text-center" data-testid="detail-publik-panel">
      <img src={info.image} alt="Barcode Publik" className="mx-auto w-48 h-48 rounded-xl border border-[#E7E3D8] p-2" data-testid="detail-publik-qr" />
      <div className="mt-4 bg-[#F6F4EE] border border-[#E7E3D8] rounded-xl p-3.5 text-left">
        <p className="text-sm font-semibold text-[#0E4E31] flex items-center gap-1.5"><QrCode size={15} /> Barcode absen untuk peserta umum</p>
        <p className="text-xs text-[#5F6B63] mt-1.5 leading-relaxed">
          Kegiatan ini <b>terbuka</b>, sehingga peserta yang <b>belum aktivasi akun</b> cukup
          scan barcode ini, <b>mengisi nama</b>, lalu kehadiran <b>langsung tercatat</b> —
          tanpa perlu login maupun kode akses.
        </p>
      </div>
      <p className="text-xs text-[#5F6B63] mt-3 break-all px-2">{info.link}</p>
      <div className="grid sm:grid-cols-2 gap-2 mt-3">
        <button onClick={() => { navigator.clipboard.writeText(info.link); toast.success("Tautan absen publik disalin"); }}
          data-testid="detail-publik-copy"
          className="h-11 rounded-xl border-2 border-[#14633F] text-[#0E4E31] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#E3F3EA]">
          <Copy size={16} /> Salin Tautan
        </button>
        <button onClick={download} data-testid="detail-publik-download"
          className="h-11 rounded-xl border-2 border-[#E7E3D8] text-[#5F6B63] font-semibold inline-flex items-center justify-center gap-2 hover:border-[#14633F] hover:text-[#0E4E31]">
          <Download size={16} /> Unduh Barcode
        </button>
      </div>
      <button
        onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(info.wa_text || info.link)}`, "_blank")}
        data-testid="detail-publik-share-wa"
        className="mt-2 w-full h-11 rounded-xl bg-[#14633F] text-white font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95"
      >
        <Send size={16} /> Bagikan lewat WhatsApp
      </button>
    </div>
  );
}

/* ------------------------- Absen manual (dengan mode offline) ------------------------- */
// Jumlah baris yang dirender sekaligus; sisanya lewat tombol "Muat lagi".
const DAFTAR_AWAL = 50;

const REASON_OPTIONS = [
  "Sibuk",
  "Ada tamu",
  "Kerja",
  "Sakit ringan",
  "Acara keluarga",
  "Di luar kota",
  "Lainnya",
];

function AbsenManual({ kegiatanId, rows, closed, alphaAllowed, onReload, kegiatan, filterStatus = "semua", cariLuar = "" }) {
  const [tambahOpen, setTambahOpen] = useState(false);
  const [tambahQ, setTambahQ] = useState("");
  const [tambahHasil, setTambahHasil] = useState([]);
  const [tambahBusy, setTambahBusy] = useState(false);
  const [tambahCari, setTambahCari] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(null);
  const [busyAll, setBusyAll] = useState(false);
  const [konfirmasiHadir, setKonfirmasiHadir] = useState(false);
  const [pindahFor, setPindahFor] = useState(null);
  const [reasonFor, setReasonFor] = useState(null); // { user_id, name }
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [batalIzin, setBatalIzin] = useState(null);

  const tinjauIzin = async (row, aksi) => {
    try {
      await api.post(`/staff/kegiatan/${kegiatanId}/izin/${row.user_id}/tinjau`, { aksi });
      toast.success(aksi === "setujui" ? "Izin disetujui." : "Izin dibatalkan.");
      setBatalIzin(null);
      onReload();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const sender = useCallback(async (items) => {
    await api.post(`/admin/kegiatan/${kegiatanId}/absen-batch`, { items });
  }, [kegiatanId]);

  const onSynced = useCallback((n) => {
    toast.success(`${n} absen offline berhasil dikirim ke server.`);
    onReload();
  }, [onReload]);

  const { pending, statusMap, online, syncing, add, flush } =
    useOfflineQueue(`keg_${kegiatanId}`, sender, onSynced);

  const mark = async (userId, status, extra = {}) => {
    if (!online) {
      add({ user_id: userId, status, ...extra });
      toast.info("Tanpa internet — absen disimpan di HP dan dikirim otomatis nanti.");
      return;
    }
    setBusy(userId + status);
    try {
      const { data: res } = await api.post(`/admin/kegiatan/${kegiatanId}/absen`, {
        user_id: userId, status, ...extra,
      });
      if (res?.message) toast.success(res.message);
      onReload();
    } catch (e) {
      if (isOfflineError(e)) {
        add({ user_id: userId, status, ...extra });
        toast.info("Koneksi terputus — absen disimpan di HP dan dikirim otomatis nanti.");
      } else {
        toast.error(formatApiErrorDetail(e.response?.data?.detail));
      }
    } finally { setBusy(null); }
  };

  const openReason = (row) => {
    setReasonFor({ user_id: row.user_id, name: row.name });
    setReason("");
    setNote("");
  };

  const submitReason = async () => {
    if (!reason) {
      toast.error("Pilih alasan terlebih dahulu.");
      return;
    }
    const target = reasonFor;
    setReasonFor(null);
    await mark(target.user_id, "izin", { reason, note: note.trim() || null });
  };

  const hadirSemua = async () => {
    setBusyAll(true);
    try {
      const { data: res } = await api.post(`/admin/kegiatan/${kegiatanId}/hadir-semua`);
      toast.success(res.message || "Selesai.");
      onReload();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBusyAll(false); }
  };

  const pindahSesi = async () => {
    if (!pindahFor) return;
    const target = pindahFor;
    setPindahFor(null);
    try {
      const { data: res } = await api.post(`/admin/kegiatan/${kegiatanId}/pindah-sesi`,
        { user_id: target.user_id });
      toast.success(res.message || "Absen dipindahkan.");
      onReload();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  // Tambah peserta yang lupa mendaftar (khusus kegiatan dari pendaftaran).
  const cariTambah = async (teks) => {
    setTambahQ(teks);
    if (teks.trim().length < 2) { setTambahHasil([]); return; }
    setTambahCari(true);
    try {
      const { data: res } = await api.get("/publik/peserta/cari", { params: { q: teks.trim() } });
      setTambahHasil(res.items || []);
    } catch {
      setTambahHasil([]);
    } finally { setTambahCari(false); }
  };

  const simpanTambah = async (p) => {
    setTambahBusy(true);
    try {
      const { data: res } = await api.post(`/admin/kegiatan/${kegiatanId}/tambah-peserta`,
        { user_id: p.id });
      toast.success(res.sudah_ada
        ? `${res.nama} sudah ada di kegiatan ini.`
        : `${res.nama} ditambahkan ke kegiatan.`);
      setTambahOpen(false);
      setTambahQ("");
      setTambahHasil([]);
      onReload();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setTambahBusy(false); }
  };

  const list = useMemo(() => {
    // Pencarian dari bar melayang (HP) digabung dengan kolom cari inline (laptop).
    const t = (cariLuar || q).trim().toLowerCase();
    let base = t ? rows.filter((r) => (r.name || "").toLowerCase().includes(t)) : rows;
    base = base.map((r) => ({ ...r, status: statusMap[r.user_id] || r.status, queued: Boolean(statusMap[r.user_id]) }));
    // Filter status absen (dipakai bar melayang di HP dan panel filter).
    if (filterStatus && filterStatus !== "semua") {
      if (filterStatus === "belum") base = base.filter((r) => !r.attended_other && !r.status);
      else if (filterStatus === "tidak_ikut") base = base.filter((r) => r.tidak_ikut);
      else base = base.filter((r) => r.status === filterStatus);
    }
    return base;
  }, [rows, q, statusMap, filterStatus, cariLuar]);

  // Daftar panjang dirender bertahap supaya scroll tetap lancar di HP.
  const [visibleCount, setVisibleCount] = useState(DAFTAR_AWAL);
  useEffect(() => { setVisibleCount(DAFTAR_AWAL); }, [q, cariLuar, filterStatus]);
  const listTampil = useMemo(() => list.slice(0, visibleCount), [list, visibleCount]);
  const sisaList = list.length - listTampil.length;

  const belumDiabsen = list.filter((r) => !r.attended_other && !r.status).length;

  // Info spanduk "Dari pendaftaran" (judul + jumlah pendaftar Ikut).
  const dariPendaftaran = kegiatan?.dari_pendaftaran
    ? { judul: kegiatan.name, jumlah: (kegiatan.participant_ids || []).length }
    : null;

  return (
    <div className="space-y-3">
      <OfflineBanner online={online} pending={pending} syncing={syncing} onSync={flush} />
      {dariPendaftaran && (
        <div className="rounded-2xl border border-[#E7E3D8] bg-[#E3F3EA] px-4 py-3 text-sm text-[#0E4E31] flex flex-wrap items-center gap-2"
          data-testid="detail-dari-pendaftaran">
          <ClipboardList size={16} className="shrink-0" />
          <span className="min-w-0 flex-1">
            Dari pendaftaran: <b>{dariPendaftaran.judul}</b> · {dariPendaftaran.jumlah} peserta
          </span>
          <button type="button" data-testid="detail-tambah-peserta"
            onClick={() => { setTambahOpen(true); setTambahQ(""); setTambahHasil([]); }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#14633F] bg-white px-3 text-xs font-semibold text-[#0E4E31] hover:bg-[#F6F4EE]">
            <UserPlus size={14} /> Tambah peserta
          </button>
        </div>
      )}
      {closed && (
        <div className="rounded-2xl border-2 border-[#EAD596] bg-[#FBF1D6] p-4 text-sm text-[#6B4500] flex gap-2.5">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <span>Kegiatan sudah selesai. Absen susulan masih bisa dicatat oleh admin/pengurus.</span>
        </div>
      )}
      <button
        type="button"
        data-testid={ACTIVITIES.markAllPresent}
        onClick={() => setKonfirmasiHadir(true)}
        disabled={busyAll || belumDiabsen === 0}
        className="min-h-11 w-full rounded-xl bg-[#14633F] px-4 font-bold text-white inline-flex items-center justify-center gap-2 hover:bg-[#0E4E31] disabled:opacity-60"
      >
        {busyAll ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
        Hadirkan semua ({belumDiabsen} belum diabsen)
      </button>
      <div className="bg-white rounded-2xl border border-[#E7E3D8] overflow-hidden" data-testid="detail-absen-manual">
        <div className="p-3 bg-[#F6F4EE] border-b border-[#E7E3D8]">
          <div className="relative hidden lg:block">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
            <input
              data-testid="detail-absen-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama peserta..."
              className="w-full h-11 pl-11 pr-4 rounded-xl border border-[#8A948D] outline-none focus:border-[#14633F] bg-white"
            />
          </div>
        </div>
        <div className="divide-y divide-[#E7E3D8]">
          {list.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5F6B63]">Tidak ada peserta pada kegiatan ini.</div>
          ) : listTampil.map((r) => (
            <div key={r.user_id} data-testid={`detail-absen-row-${r.user_id}`} className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[#14201A] text-sm truncate">{r.name}</div>
                <div className="text-xs text-[#5F6B63] flex items-center gap-1.5 flex-wrap">
                  {r.gender === "L" ? "Laki-laki" : r.gender === "P" ? "Perempuan" : "—"}
                  {r.account_status === "pending" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B4500]"><AlertTriangle size={11} /> Belum aktivasi</span>
                  )}
                  {r.status === "hadir" && r.arrival_time && (
                    <span className="font-mono text-[11px] text-[#5F6B63]">{hhmm(r.arrival_time)}</span>
                  )}
                  {r.status === "hadir" && r.sumber === "mandiri" && (
                    <span className="inline-flex items-center rounded-full bg-[#E3F3EA] px-1.5 py-0.5 text-[11px] font-bold text-[#0E4E31]" data-testid={`detail-mandiri-${r.user_id}`}>
                      Mandiri
                    </span>
                  )}
                  {r.status === "hadir" && r.sumber === "qr_publik" && (
                    <span className="inline-flex items-center rounded-full bg-[#E3F3EA] px-1.5 py-0.5 text-[11px] font-bold text-[#0E4E31]" data-testid={`detail-qr-publik-${r.user_id}`}>
                      lewat QR publik
                    </span>
                  )}
                  {r.status === "hadir" && r.sumber === "qr_publik" && r.kelompok && (
                    <span className="text-[11px] text-[#5F6B63]" data-testid={`detail-kelompok-${r.user_id}`}>
                      {r.kelompok}
                    </span>
                  )}
                  {r.status === "hadir" && r.perlu_dicek && (
                    <span className="inline-flex items-center rounded-full bg-[#FBF1D6] px-1.5 py-0.5 text-[11px] font-bold text-[#6B4500]" data-testid={`detail-perlu-dicek-${r.user_id}`}>
                      Perlu dicek
                    </span>
                  )}
                  {r.absence_reason && (
                    <span className="text-[11px] text-[#6B4500]">
                      Alasan: {r.absence_reason}{r.absence_note ? ` · ${r.absence_note}` : ""}
                    </span>
                  )}
                  {r.status === "izin" && r.tinjauan === "belum_ditinjau" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1D6] px-1.5 py-0.5 text-[11px] font-bold text-[#6B4500]">
                      belum ditinjau
                    </span>
                  )}
                  {r.tidak_dihitung && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F0EEE6] px-1.5 py-0.5 text-[11px] font-semibold text-[#5F6B63]">
                      tidak dihitung (pengajar)
                    </span>
                  )}
                  {r.attended_other && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-[#E3F3EA] text-[#0E4E31]">
                      Sudah absen di sesi lain ({r.attended_other_label})
                    </span>
                  )}
                  {r.queued && <span className="text-[11px] font-semibold text-[#8A5A00]">menunggu dikirim</span>}
                  {r.marked_by && (
                    <span className="text-[11px] text-[#8A948D]" data-testid={`detail-marked-by-${r.user_id}`}>
                      dicatat oleh {r.marked_by}
                    </span>
                  )}
                </div>
                {(r.reason || r.note) && (
                  <div className="mt-1 text-[11px] text-[#5F6B63] leading-snug">
                    {r.reason && <span className="font-semibold text-[#6B4500]">Alasan: {r.reason}</span>}
                    {r.reason && r.note && " · "}
                    {r.note && <span>Ket: {r.note}</span>}
                  </div>
                )}
              </div>
              <div className="ml-auto flex w-full items-center justify-end gap-1 shrink-0 sm:w-auto">
                {r.attended_other ? (
                  <button type="button" data-testid={`detail-pindah-sesi-${r.user_id}`}
                    onClick={() => setPindahFor(r)}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#14633F] bg-white px-2.5 text-[11px] font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
                    <ArrowLeftRight size={12} /> Pindahkan ke sesi ini
                  </button>
                ) : (
                  <>
                    {r.status === "izin" && r.tinjauan === "belum_ditinjau" && (
                      <div className="mr-1 flex items-center gap-1">
                        <button type="button" onClick={() => tinjauIzin(r, "setujui")}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#14633F] px-2 text-[11px] font-semibold text-white">
                          <Check size={12} /> Setujui
                        </button>
                        <button type="button" onClick={() => setBatalIzin(r)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#E7E3D8] px-2 text-[11px] font-semibold text-[#A32A2A]">
                          <X size={12} /> Batalkan
                        </button>
                      </div>
                    )}
                    {["hadir", "izin", "sakit", "alpha"].map((s) => {
                      const on = r.status === s;
                      const cfg = STATUS_BTN[s];
                      return (
                        <button
                          key={s}
                          data-testid={`detail-btn-${s}-${r.user_id}`}
                          disabled={busy === r.user_id + s || (s === "alpha" && !alphaAllowed)}
                          onClick={() => (s === "izin" ? openReason(r) : mark(r.user_id, s))}
                          title={s === "alpha" && !alphaAllowed ? "Alpha tersedia setelah kegiatan berakhir" : cfg.full}
                          aria-label={cfg.full}
                          className={`h-11 w-11 rounded-full text-sm font-bold border-2 transition-colors disabled:opacity-50 ${on ? `${cfg.on} border-transparent` : `bg-white ${cfg.off} border-[#D9D4C5] hover:border-current`}`}
                        >
                          {cfg.label}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          ))}
          {sisaList > 0 && (
            <div className="p-3">
              <button
                type="button"
                data-testid="detail-absen-muat-lagi"
                onClick={() => setVisibleCount((n) => n + DAFTAR_AWAL)}
                className="w-full h-11 rounded-xl border-2 border-[#E7E3D8] text-[#0E4E31] font-semibold hover:border-[#14633F] hover:bg-[#E3F3EA]"
              >
                Muat lagi ({sisaList} peserta)
              </button>
            </div>
          )}
        </div>
      </div>
      <button
        data-testid="detail-absen-reload"
        onClick={onReload}
        className="w-full h-11 rounded-xl border-2 border-[#E7E3D8] text-[#5F6B63] font-semibold inline-flex items-center justify-center gap-2 hover:border-[#14633F] hover:text-[#0E4E31]"
      >
        <RefreshCw size={16} /> Muat Ulang Data
      </button>

      {pindahFor && (
        <Modal
          onClose={() => setPindahFor(null)}
          title="Pindahkan ke sesi ini?"
          testid="pindah-sesi-konfirmasi"
          maxWidth={420}
          centerOnMobile
          footer={(
            <div className="flex gap-2">
              <button type="button" onClick={() => setPindahFor(null)}
                className="h-11 flex-1 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">
                Batal
              </button>
              <button type="button" data-testid="pindah-sesi-konfirmasi-ya"
                onClick={pindahSesi}
                className="h-11 flex-1 rounded-xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31]">
                Ya, pindahkan
              </button>
            </div>
          )}
        >
          <p className="text-sm text-[#14201A]">
            Catatan absen <b>{pindahFor.name}</b> di sesi{" "}
            <b>{pindahFor.attended_other_label}</b> akan dipindahkan ke sesi ini.
            Peserta tetap tercatat satu kali pada kegiatan ini.
          </p>
        </Modal>
      )}

      {konfirmasiHadir && (
        <Modal
          onClose={() => setKonfirmasiHadir(false)}
          title="Hadirkan semua peserta?"
          testid="hadir-semua-konfirmasi"
          maxWidth={420}
          centerOnMobile
          footer={(
            <div className="flex gap-2">
              <button type="button" onClick={() => setKonfirmasiHadir(false)}
                className="h-11 flex-1 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">
                Batal
              </button>
              <button type="button" data-testid="hadir-semua-konfirmasi-ya"
                onClick={() => { setKonfirmasiHadir(false); hadirSemua(); }}
                className="h-11 flex-1 rounded-xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31]">
                Ya, hadirkan
              </button>
            </div>
          )}
        >
          <p className="text-sm text-[#14201A]">
            {belumDiabsen} peserta yang belum diabsen akan ditandai <b>Hadir</b>. Status yang sudah
            tercatat tidak diubah.
          </p>
        </Modal>
      )}

      {tambahOpen && (
        <Modal
          onClose={() => setTambahOpen(false)}
          title="Tambah peserta"
          subtitle="Peserta yang lupa mendaftar"
          testid="tambah-peserta-modal"
          maxWidth={520}
          footer={(
            <button type="button" onClick={() => setTambahOpen(false)}
              className="h-11 w-full rounded-xl bg-[#F0EEE6] text-sm font-semibold text-[#5F6B63] hover:bg-[#E7E3D8]">
              Batal
            </button>
          )}
        >
          <div className="space-y-3">
            <p className="text-sm text-[#5F6B63]">
              Cari nama peserta (minimal 2 huruf), lalu pilih untuk menambahkannya ke kegiatan ini.
            </p>
            <div className="relative">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
              <input
                data-testid="tambah-peserta-cari"
                value={tambahQ}
                onChange={(e) => cariTambah(e.target.value)}
                placeholder="Cari nama peserta..."
                className="w-full h-11 pl-11 pr-4 rounded-xl border border-[#8A948D] outline-none focus:border-[#14633F] bg-white"
              />
            </div>
            {tambahCari && <p className="text-xs text-[#5F6B63]">Mencari…</p>}
            {!tambahCari && tambahQ.trim().length >= 2 && tambahHasil.length === 0 && (
              <p className="text-xs text-[#5F6B63]">Nama tidak ditemukan.</p>
            )}
            <div className="divide-y divide-[#E7E3D8] rounded-xl border border-[#E7E3D8] overflow-hidden">
              {tambahHasil.map((p) => (
                <button key={p.id} type="button" disabled={tambahBusy}
                  data-testid={`tambah-peserta-hasil-${p.id}`}
                  onClick={() => simpanTambah(p)}
                  className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE] disabled:opacity-60">
                  <span className="min-w-0 truncate">{p.nama}</span>
                  <UserPlus size={15} className="shrink-0 text-[#14633F]" />
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {reasonFor && (
        <Modal
          onClose={() => setReasonFor(null)}
          title="Alasan Izin"
          subtitle={reasonFor.name}
          testid="reason-modal"
          maxWidth={560}
          zIndex={70}
          bodyClassName="p-5"
        >
            <div className="space-y-3">
              <div>
                <label className="block text-[13px] font-semibold text-[#14201A] mb-2">Pilih alasan *</label>
                <div className="flex flex-wrap gap-2" data-testid="reason-options">
                  {REASON_OPTIONS.map((opt) => {
                    const active = reason === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        data-testid={`reason-opt-${opt}`}
                        onClick={() => setReason(opt)}
                        aria-pressed={active}
                        className={`h-10 px-3.5 rounded-xl border-2 text-sm font-semibold transition-colors ${
                          active
                            ? "bg-[#14633F] text-white border-[#14633F]"
                            : "bg-white text-[#5F6B63] border-[#E7E3D8] hover:border-[#14633F] hover:text-[#0E4E31]"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#14201A] mb-1.5">Keterangan (opsional)</label>
                <textarea
                  data-testid="note-input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  placeholder="Tambahan bila perlu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F] resize-none"
                />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => setReasonFor(null)} className="h-11 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63]">Batalkan</button>
              <button data-testid="reason-submit" onClick={submitReason} disabled={!reason} className="h-11 rounded-xl bg-[#0B6B52] text-white font-semibold disabled:opacity-40">Simpan</button>
            </div>
        </Modal>
      )}

      <Modal
        open={Boolean(batalIzin)}
        onClose={() => setBatalIzin(null)}
        title="Batalkan izin"
        testid="batal-izin-dialog"
        maxWidth={440}
        footer={(
          <div className="flex gap-2">
            <button type="button" onClick={() => setBatalIzin(null)}
              className="h-12 flex-1 rounded-2xl bg-[#F0EEE6] font-semibold text-[#5F6B63] hover:bg-[#E7E3D8]">
              Batal
            </button>
            <button type="button" onClick={() => tinjauIzin(batalIzin, "batalkan")}
              className="h-12 flex-1 rounded-2xl bg-[#A32A2A] font-semibold text-white hover:bg-[#8C2323]">
              Ya
            </button>
          </div>
        )}
      >
        <p className="p-4 text-sm text-[#14201A]">
          Batalkan izin {batalIzin?.name}? Status kembali tanpa catatan dan pengajuan ditandai ditolak.
        </p>
      </Modal>
    </div>
  );
}

/* ------------------------- Scan barcode peserta ------------------------- */
function ScanTabPanel({ kegiatanId, closed, onReload }) {
  const [recent, setRecent] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [flash, setFlash] = useState(null);
  const lock = useRef(false);
  const flashTimer = useRef(null);

  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  const showFlash = (payload) => {
    setFlash(payload);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2000);
  };

  const onDetected = async (text) => {
    if (lock.current) return;
    const raw = (text || "").trim();
    // Dua jenis QR: berputar (EKP:) dan permanen kartu (EKT:).
    if (!raw.startsWith("EKP:") && !raw.startsWith("EKT:")) {
      showFlash({ kind: "bad", name: "Kartu tidak dikenali" });
      return;
    }
    lock.current = true;
    try {
      const { data } = await api.post(`/staff/kegiatan/${kegiatanId}/scan-personal`, { content: raw });
      setRecent((previous) => [
        { ...data, id: `${data.user_id || data.name}-${Date.now()}` },
        ...previous,
      ].slice(0, 10));
      showFlash({
        kind: data.already ? "dup" : "ok",
        name: data.name,
        label: data.already ? "Sudah tercatat tadi" : "Hadir",
      });
      onReload();
    } catch (e) {
      const info = pesanPenolakanScan(e);
      if (info) showFlash({ kind: "bad", name: info.nama, label: info.pesan });
      else toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setTimeout(() => { lock.current = false; }, 1500);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E7E3D8] p-4" data-testid="detail-scan-panel">
      <div className="mb-3 flex items-start justify-between gap-3">
        <p className="text-sm text-[#5F6B63]">
          <ScanLine size={16} className="text-[#0E4E31] inline mr-1.5 -mt-0.5" />
          Arahkan kamera ke kartu peserta atau ke QR dari menu &quot;QR Saya&quot; untuk mencatat kehadiran.
          Mode ini memerlukan internet.
        </p>
        {!closed && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3D8] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0E4E31] hover:bg-[#F0EEE6]"
          >
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {expanded ? "Perkecil" : "Perbesar"}
          </button>
        )}
      </div>
      <div className={expanded ? "grid gap-3" : "grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]"}>
        <div className="min-w-0">
          {closed ? (
            <div className="rounded-xl border border-[#FBE5E3] bg-[#FBE5E3] p-4 text-sm text-[#A32A2A]">
              Kegiatan sudah ditutup sehingga scan barcode dinonaktifkan.
            </div>
          ) : (
            <div className={`relative overflow-hidden rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] ${expanded ? "min-h-[60vh]" : "min-h-[360px]"}`}>
              <QrScanner onDetected={onDetected} large={expanded} wide />
              {flash && (
                <div className="scan-flash pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/45 px-4 text-center">
                  {flash.kind === "bad" ? (
                    <span className="rounded-full bg-[#FBE5E3] px-4 py-2 text-lg font-extrabold text-[#A32A2A]">
                      {flash.name}
                    </span>
                  ) : (
                    <>
                      <span className="text-2xl font-extrabold text-white">{flash.name}</span>
                      <span className={`rounded-full px-3 py-1 text-sm font-bold ${flash.kind === "dup" ? "bg-[#FBF1D6] text-[#6B4500]" : "bg-[#E3F3EA] text-[#0E4E31]"}`}>
                        {flash.label}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <section className="min-h-48 overflow-hidden rounded-xl border border-[#E7E3D8] bg-[#F6F4EE]" data-testid={ACTIVITIES.scanResults}>
          <div className="flex items-center justify-between border-b border-[#E7E3D8] bg-white px-3.5 py-3">
            <h3 className="font-bold text-[#14201A]">Peserta berhasil dipindai</h3>
            <span className="rounded-full bg-[#E3F3EA] px-2 py-0.5 text-xs font-bold text-[#0E4E31]">{recent.length}</span>
          </div>
          {recent.length ? (
            <div className={`divide-y divide-[#E7E3D8] overflow-y-auto ${expanded ? "max-h-40" : "max-h-64"}`}>
              {recent.map((result) => (
                <div key={result.id} className={`flex items-center gap-2.5 px-3.5 text-sm ${expanded ? "py-1.5" : "py-2.5"}`} data-testid={`${ACTIVITIES.scanResultPrefix}-${result.id}`}>
                  <CheckCircle2 size={18} className="shrink-0 text-[#0E4E31]" />
                  <span className="min-w-0 flex-1 truncate font-semibold text-[#14201A]">{result.name}</span>
                  <span className="shrink-0 text-xs text-[#5F6B63]">
                    {result.already ? "Sudah hadir" : "Hadir"}{result.arrival_time ? ` · ${hhmm(result.arrival_time)}` : ""}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-6 text-center text-sm text-[#5F6B63]">Nama peserta yang berhasil dipindai akan tampil di sini.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/* ------------------------- Mode pos scan (layar penuh) ------------------------- */
function PosScan({ kegiatan, onClose, onReload }) {
  const [recent, setRecent] = useState([]);
  const [flash, setFlash] = useState(null);
  const [hadir, setHadir] = useState(0);
  const [total, setTotal] = useState(0);
  const lock = useRef(false);
  const flashTimer = useRef(null);
  const wakeRef = useRef(null);

  const muatJumlah = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/kegiatan/${kegiatan.id}/rekap`);
      setHadir(data?.counts?.hadir || 0);
      setTotal(data?.counts?.total || 0);
    } catch (_) { /* abaikan */ }
  }, [kegiatan.id]);

  useEffect(() => { muatJumlah(); }, [muatJumlah]);

  // Layar tetap menyala selama mode pos aktif.
  useEffect(() => {
    let aktif = true;
    const minta = async () => {
      try {
        if (navigator.wakeLock?.request) {
          const lockObj = await navigator.wakeLock.request("screen");
          if (aktif) wakeRef.current = lockObj;
          else lockObj.release?.();
        }
      } catch (_) { /* perangkat tidak mendukung */ }
    };
    minta();
    return () => {
      aktif = false;
      try { wakeRef.current?.release?.(); } catch (_) { /* abaikan */ }
      wakeRef.current = null;
    };
  }, []);

  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  const showFlash = (payload) => {
    setFlash(payload);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 3000);
  };

  const getar = () => {
    try { navigator.vibrate?.(60); } catch (_) { /* abaikan */ }
  };

  const onDetected = async (text) => {
    if (lock.current) return;
    const raw = (text || "").trim();
    if (!raw.startsWith("EKP:") && !raw.startsWith("EKT:")) {
      showFlash({ kind: "bad", label: "Kartu tidak dikenali" });
      return;
    }
    lock.current = true;
    try {
      const { data } = await api.post(`/staff/kegiatan/${kegiatan.id}/scan-personal`, { content: raw });
      setRecent((prev) => [{ ...data, id: `${data.user_id || data.name}-${Date.now()}` }, ...prev].slice(0, 5));
      showFlash({
        kind: data.already ? "dup" : "ok",
        name: data.name,
        kategori: data.kategori || "",
        label: data.already ? "Sudah hadir" : "Hadir dicatat",
      });
      if (!data.already) getar();
      muatJumlah();
      onReload?.();
    } catch (e) {
      const info = pesanPenolakanScan(e);
      if (info) showFlash({ kind: "bad", name: info.nama, label: info.pesan });
      else toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setTimeout(() => { lock.current = false; }, 1500);
    }
  };

  const berlangsung = kegiatan.status === "open";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F6F4EE]" data-testid="pos-scan">
      <div className="flex items-center gap-2 border-b border-[#E7E3D8] bg-white px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#14201A]">{kegiatan.name}</p>
          <p className="text-xs text-[#5F6B63]">Hadir {hadir} dari {total}</p>
        </div>
        <button type="button" onClick={onClose}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F]">
          <X size={15} /> Keluar
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {!berlangsung ? (
          <div className="rounded-xl border border-[#FBE5E3] bg-[#FBE5E3] p-4 text-sm text-[#A32A2A]">
            Kegiatan ini tidak sedang berlangsung, jadi kamera tidak dibuka.
          </div>
        ) : (
          <>
            <div className="relative overflow-hidden rounded-2xl border border-[#E7E3D8] bg-[#F0EEE6]">
              <QrScanner onDetected={onDetected} large wide />
              {flash && (
                <div className="scan-flash pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/50 px-4 text-center">
                  {flash.kind === "bad" ? (
                    <span className="rounded-full bg-[#FBE5E3] px-4 py-2 text-lg font-extrabold text-[#A32A2A]">
                      {flash.label}
                    </span>
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold text-white">{flash.name}</span>
                      {flash.kategori && (
                        <span className="rounded-full border border-white/60 px-3 py-0.5 text-sm font-semibold text-white">
                          {flash.kategori}
                        </span>
                      )}
                      <span className={`rounded-full px-3 py-1 text-base font-bold ${flash.kind === "dup" ? "bg-[#FBF1D6] text-[#6B4500]" : "bg-[#E3F3EA] text-[#0E4E31]"}`}>
                        {flash.label}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            <section className="mt-3 overflow-hidden rounded-xl border border-[#E7E3D8] bg-white">
              <h3 className="border-b border-[#E7E3D8] px-3.5 py-2.5 text-sm font-bold text-[#14201A]">
                5 peserta terakhir
              </h3>
              {recent.length ? (
                <div className="divide-y divide-[#E7E3D8]">
                  {recent.map((r) => (
                    <div key={r.id} className="flex items-center gap-2.5 px-3.5 py-2 text-sm">
                      <CheckCircle2 size={17} className="shrink-0 text-[#0E4E31]" />
                      <span className="min-w-0 flex-1 truncate font-semibold text-[#14201A]">{r.name}</span>
                      <span className="shrink-0 text-xs text-[#5F6B63]">
                        {r.already ? "Sudah hadir" : "Hadir"}{r.arrival_time ? ` · ${hhmm(r.arrival_time)}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="p-4 text-center text-sm text-[#5F6B63]">Belum ada peserta yang dipindai.</p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------- Scan kegiatan (kamera + QR kegiatan) ------------------------- */
function ScanKegiatanLayar({ kegiatan, onClose, onReload }) {
  const layarLebar = useMediaQuery("(min-width: 1024px)");
  const [tab, setTab] = useState("kamera"); // kamera | qr (HP)
  const [recent, setRecent] = useState([]);
  const [flash, setFlash] = useState(null);
  const [hadir, setHadir] = useState(0);
  const [total, setTotal] = useState(0);
  const lock = useRef(false);
  const flashTimer = useRef(null);

  const muatJumlah = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/kegiatan/${kegiatan.id}/rekap`);
      setHadir(data?.counts?.hadir || 0);
      setTotal(data?.counts?.total || 0);
    } catch (_) { /* abaikan */ }
  }, [kegiatan.id]);

  useEffect(() => { muatJumlah(); }, [muatJumlah]);
  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  const showFlash = (payload) => {
    setFlash(payload);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2500);
  };

  const onDetected = async (text) => {
    if (lock.current) return;
    const raw = (text || "").trim();
    if (!raw.startsWith("EKP:") && !raw.startsWith("EKT:")) {
      showFlash({ kind: "bad", label: "Kartu tidak dikenali" });
      return;
    }
    lock.current = true;
    try {
      const { data } = await api.post(`/staff/kegiatan/${kegiatan.id}/scan-personal`, { content: raw });
      setRecent((prev) => [{ ...data, id: `${data.user_id || data.name}-${Date.now()}` }, ...prev].slice(0, 5));
      showFlash({
        kind: data.already ? "dup" : "ok",
        name: data.name,
        label: data.already ? "Sudah hadir" : "Hadir dicatat",
      });
      muatJumlah();
      onReload?.();
    } catch (e) {
      const info = pesanPenolakanScan(e);
      if (info) showFlash({ kind: "bad", name: info.nama, label: info.pesan });
      else toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setTimeout(() => { lock.current = false; }, 1500);
    }
  };

  const berlangsung = kegiatan.status === "open";
  const kameraAktif = layarLebar || tab === "kamera";

  const panelKamera = (
    <section className="rounded-2xl border border-[#E7E3D8] bg-white p-3" data-testid="scan-kegiatan-kamera">
      <h3 className="mb-2 text-sm font-bold text-[#14201A]">Kamera scan</h3>
      {!berlangsung ? (
        <div className="rounded-xl border border-[#FBE5E3] bg-[#FBE5E3] p-4 text-sm text-[#A32A2A]">
          Kegiatan ini tidak sedang berlangsung, jadi kamera tidak dibuka.
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl border border-[#E7E3D8] bg-[#F0EEE6]">
          <QrScanner onDetected={onDetected} large wide />
          {flash && (
            <div className="scan-flash pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/50 px-4 text-center">
              {flash.kind === "bad" ? (
                <span className="rounded-full bg-[#FBE5E3] px-4 py-2 text-lg font-extrabold text-[#A32A2A]">
                  {flash.label}
                </span>
              ) : (
                <>
                  <span className="text-2xl font-extrabold text-white">{flash.name}</span>
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${flash.kind === "dup" ? "bg-[#FBF1D6] text-[#6B4500]" : "bg-[#E3F3EA] text-[#0E4E31]"}`}>
                    {flash.label}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}
      {recent.length > 0 && (
        <div className="mt-3 divide-y divide-[#E7E3D8] overflow-hidden rounded-xl border border-[#E7E3D8]">
          {recent.map((r) => (
            <div key={r.id} className="flex items-center gap-2.5 px-3 py-2 text-sm">
              <CheckCircle2 size={17} className="shrink-0 text-[#0E4E31]" />
              <span className="min-w-0 flex-1 truncate font-semibold text-[#14201A]">{r.name}</span>
              <span className="shrink-0 text-xs text-[#5F6B63]">
                {r.already ? "Sudah hadir" : "Hadir"}{r.arrival_time ? ` · ${hhmm(r.arrival_time)}` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  const panelQr = (
    <section className="rounded-2xl border border-[#E7E3D8] bg-white p-3" data-testid="scan-kegiatan-qr">
      <h3 className="mb-2 text-sm font-bold text-[#14201A]">QR kegiatan</h3>
      <QrKegiatan kegiatanId={kegiatan.id} nama={kegiatan.name} jam={rentangJamKegiatan(kegiatan)} />
      <p className="mt-2 text-center text-xs text-[#5F6B63]">
        Peserta scan QR ini dengan kamera HP. Berganti otomatis.
      </p>
    </section>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F6F4EE]" data-testid="scan-kegiatan-layar">
      <div className="flex items-center gap-2 border-b border-[#E7E3D8] bg-white px-3 py-2.5">
        <button type="button" onClick={onClose} data-testid="scan-kegiatan-kembali"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F]">
          <ArrowLeft size={15} /> Kembali
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#14201A]">{kegiatan.name}</p>
          <p className="text-xs text-[#5F6B63]" data-testid="scan-kegiatan-jumlah">
            {hadir} dari {total} sudah absen
          </p>
        </div>
      </div>

      {!layarLebar && (
        <div className="grid grid-cols-2 gap-1 border-b border-[#E7E3D8] bg-white p-2" role="tablist" aria-label="Kamera atau QR kegiatan">
          {[
            { key: "kamera", label: "Kamera" },
            { key: "qr", label: "QR kegiatan" },
          ].map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={tab === m.key}
              data-testid={`scan-kegiatan-tab-${m.key}`}
              onClick={() => setTab(m.key)}
              className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                tab === m.key ? "bg-[#14633F] text-white" : "text-[#5F6B63] hover:bg-[#F6F4EE]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        {layarLebar ? (
          <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-2">
            {panelKamera}
            {panelQr}
          </div>
        ) : (
          <div className="mx-auto max-w-lg">
            {kameraAktif ? panelKamera : panelQr}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------- Izin lewat HP peserta ------------------------- */
function IzinPanel({ kegiatanId }) {
  const [items, setItems] = useState([]);
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [putusan, setPutusan] = useState(null);

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/staff/kegiatan/${kegiatanId}/izin`);
      setItems(data.items || []);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setLoading(false); }
  }, [kegiatanId]);

  useEffect(() => { muat(); }, [muat]);

  const buatTautan = async () => {
    try {
      const { data } = await api.post(`/staff/kegiatan/${kegiatanId}/izin-tautan`);
      setLink(data.link);
      try {
        await navigator.clipboard.writeText(data.link);
        toast.success("Tautan izin disalin.");
      } catch (_) {
        toast.success("Tautan izin dibuat.");
      }
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const jalankan = async () => {
    if (!putusan) return;
    try {
      await api.post(`/staff/izin/${putusan.id}/putuskan`, { status: putusan.status });
      toast.success(putusan.status === "disetujui" ? "Izin disetujui." : "Izin ditolak.");
      setPutusan(null);
      muat();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const menunggu = items.filter((i) => i.status === "menunggu");

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-[#E7E3D8] bg-white p-4">
        <h3 className="text-sm font-bold text-[#14201A]">Tautan izin</h3>
        <p className="mt-1 text-sm text-[#5F6B63]">
          Bagikan tautan ini agar peserta bisa mengirim izin dari HP tanpa login.
        </p>
        <button type="button" onClick={buatTautan}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]">
          <Link2 size={16} /> Salin tautan izin
        </button>
        {link && <p className="mt-2 break-all text-xs text-[#5F6B63]">{link}</p>}
      </div>

      <div className="rounded-2xl border border-[#E7E3D8] bg-white">
        <h3 className="border-b border-[#E7E3D8] px-4 py-3 text-sm font-bold text-[#14201A]">
          Izin menunggu ({menunggu.length})
        </h3>
        {loading ? (
          <p className="flex items-center justify-center gap-2 p-5 text-sm text-[#5F6B63]">
            <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> Memuat…
          </p>
        ) : items.length ? (
          <div className="divide-y divide-[#E7E3D8]">
            {items.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                <span className="min-w-0 flex-1 truncate text-sm text-[#14201A]">
                  {r.nama || "-"}
                  <span className="ml-2 text-xs text-[#5F6B63]">
                    {r.alasan}{r.alasan_lain ? `: ${r.alasan_lain}` : ""}
                  </span>
                </span>
                {r.status === "menunggu" ? (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setPutusan({ id: r.id, status: "disetujui", nama: r.nama })}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#14633F] px-2.5 text-xs font-semibold text-white">
                      <Check size={13} /> Setujui
                    </button>
                    <button type="button" onClick={() => setPutusan({ id: r.id, status: "ditolak", nama: r.nama })}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E7E3D8] px-2.5 text-xs font-semibold text-[#A32A2A]">
                      <X size={13} /> Tolak
                    </button>
                  </div>
                ) : (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.status === "disetujui" ? "bg-[#E3F3EA] text-[#0E4E31]" : "bg-[#FBE5E3] text-[#A32A2A]"}`}>
                    {r.status === "disetujui" ? "Disetujui" : "Ditolak"}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="p-5 text-center text-sm text-[#5F6B63]">Belum ada izin yang dikirim.</p>
        )}
      </div>

      <Modal
        open={Boolean(putusan)}
        onClose={() => setPutusan(null)}
        title={putusan?.status === "disetujui" ? "Setujui izin" : "Tolak izin"}
        testid="izin-putusan-dialog"
        maxWidth={440}
        footer={(
          <div className="flex gap-2">
            <button type="button" onClick={() => setPutusan(null)}
              className="h-12 flex-1 rounded-2xl bg-[#F0EEE6] font-semibold text-[#5F6B63] hover:bg-[#E7E3D8]">
              Batal
            </button>
            <button type="button" onClick={jalankan}
              className={`h-12 flex-1 rounded-2xl font-semibold text-white ${putusan?.status === "disetujui" ? "bg-[#14633F] hover:bg-[#0E4E31]" : "bg-[#A32A2A] hover:bg-[#8C2323]"}`}>
              Ya
            </button>
          </div>
        )}
      >
        <p className="p-4 text-sm text-[#14201A]">
          {putusan?.status === "disetujui" ? "Setujui" : "Tolak"} izin dari {putusan?.nama || "peserta"}?
        </p>
      </Modal>
    </div>
  );
}

/* ------------------------- Tamu (kegiatan publik) ------------------------- */
function TamuPanel({ kegiatanId, guests, menunggu = [], onReload }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [hapusTamu, setHapusTamu] = useState(null);
  const [menghapus, setMenghapus] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [pilihAkun, setPilihAkun] = useState(null);
  const [busySemua, setBusySemua] = useState(false);
  const [pesanHijau, setPesanHijau] = useState("");

  const cocokSatu = menunggu.filter((m) => m.jumlah_akun === 1).length;

  const add = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) { toast.error("Mohon isi nama tamu (minimal 2 huruf)."); return; }
    setSaving(true);
    try {
      const { data } = await api.post(`/admin/kegiatan/${kegiatanId}/guest`, { name: name.trim() });
      toast.success(data.message || "Tamu tercatat hadir.");
      setName("");
      onReload();
    } catch (e2) {
      toast.error(formatApiErrorDetail(e2.response?.data?.detail));
    } finally { setSaving(false); }
  };

  const remove = async () => {
    if (!hapusTamu) return;
    setMenghapus(true);
    try {
      await api.delete(`/admin/kegiatan/${kegiatanId}/guest/${hapusTamu.id}`);
      toast.success("Data tamu dihapus.");
      setHapusTamu(null);
      onReload();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
    finally { setMenghapus(false); }
  };

  const hadirkan = async (entry, userId = null) => {
    setBusyId(entry.id);
    try {
      const { data } = await api.post(
        `/admin/kegiatan/${kegiatanId}/qr-publik-menunggu/${entry.id}/hadirkan`,
        userId ? { user_id: userId } : {},
      );
      toast.success(data.message || "Kehadiran dikonfirmasi.");
      setPilihAkun(null);
      onReload();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBusyId(null); }
  };

  const jadikanTamu = async (entry) => {
    setBusyId(entry.id);
    try {
      const { data } = await api.post(
        `/admin/kegiatan/${kegiatanId}/qr-publik-menunggu/${entry.id}/tamu`, {});
      toast.success(data.message || "Tamu tercatat hadir.");
      onReload();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBusyId(null); }
  };

  const hadirkanSemua = async () => {
    setBusySemua(true);
    try {
      const { data } = await api.post(
        `/admin/kegiatan/${kegiatanId}/qr-publik-menunggu/hadirkan-semua`, {});
      setPesanHijau(data.message || `${data.diproses || 0} nama dicocokkan dan kini berstatus Hadir.`);
      onReload();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBusySemua(false); }
  };

  return (
    <div className="space-y-3" data-testid="detail-tamu-panel">
      {menunggu.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E7E3D8] overflow-hidden" data-testid="tamu-menunggu-panel">
          <div className="px-4 py-3 border-b border-[#E7E3D8] flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-[#14201A] text-sm">
              Menunggu dicek ({menunggu.length})
            </div>
            <button
              type="button"
              data-testid="tamu-hadirkan-semua"
              disabled={cocokSatu === 0 || busySemua}
              onClick={hadirkanSemua}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#14633F] px-3 text-xs font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-50"
            >
              {busySemua ? <Loader2 className="animate-spin" size={14} /> : <CheckCheck size={14} />}
              Hadirkan semua yang cocok ({cocokSatu})
            </button>
          </div>
          {pesanHijau && (
            <div className="mx-4 mt-3 rounded-xl bg-[#E3F3EA] px-3 py-2 text-sm font-semibold text-[#0E4E31]" data-testid="tamu-pesan-hijau">
              {pesanHijau}
            </div>
          )}
          <div className="divide-y divide-[#E7E3D8]">
            {menunggu.map((m) => (
              <div key={m.id} data-testid={`tamu-menunggu-row-${m.id}`} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#14201A] text-sm">{m.nama}</div>
                    <div className="text-xs text-[#5F6B63]">
                      {m.waktu ? hhmm(m.waktu) : ""} ·{" "}
                      {m.jumlah_akun === 1
                        ? "Cocok dengan 1 akun"
                        : m.jumlah_akun > 1
                          ? `Ada ${m.jumlah_akun} akun bernama sama`
                          : "Tidak ada di data akun"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.jumlah_akun === 1 && (
                      <button
                        type="button"
                        data-testid={`tamu-hadirkan-${m.id}`}
                        disabled={busyId === m.id}
                        onClick={() => hadirkan(m)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#14633F] px-3 text-xs font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-50"
                      >
                        {busyId === m.id ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />} Hadirkan
                      </button>
                    )}
                    {m.jumlah_akun > 1 && (
                      <button
                        type="button"
                        data-testid={`tamu-pilih-akun-${m.id}`}
                        onClick={() => setPilihAkun(pilihAkun === m.id ? null : m.id)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-[#14633F] px-3 text-xs font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]"
                      >
                        Pilih akun
                      </button>
                    )}
                    {m.jumlah_akun === 0 && (
                      <button
                        type="button"
                        data-testid={`tamu-jadikan-${m.id}`}
                        disabled={busyId === m.id}
                        onClick={() => jadikanTamu(m)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-[#14633F] px-3 text-xs font-semibold text-[#0E4E31] hover:bg-[#E3F3EA] disabled:opacity-50"
                      >
                        {busyId === m.id ? <Loader2 className="animate-spin" size={14} /> : <UserPlus size={14} />} Jadikan tamu
                      </button>
                    )}
                  </div>
                </div>
                {pilihAkun === m.id && m.kandidat?.length > 0 && (
                  <div className="mt-2 space-y-1.5 rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] p-2">
                    {m.kandidat.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        data-testid={`tamu-kandidat-${m.id}-${c.id}`}
                        disabled={busyId === m.id}
                        onClick={() => hadirkan(m, c.id)}
                        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-left hover:border-[#14633F] disabled:opacity-50"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-[#14201A]">{c.name}</span>
                          <span className="block truncate text-xs text-[#5F6B63]">
                            {[c.kelompok, c.kelompok_usia].filter(Boolean).join(" · ") || "—"}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-[#0E4E31]">Hadirkan</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={add} className="bg-white rounded-2xl border border-[#E7E3D8] p-4">
        <div className="font-bold text-[#14201A] text-[15px] flex items-center gap-2"><UserPlus size={17} className="text-[#0E4E31]" /> Tambah Tamu (tanpa akun)</div>
        <p className="text-sm text-[#5F6B63] mt-1">
          Kegiatan terbuka/publik: peserta yang belum aktivasi akun cukup dicatat namanya saja.
        </p>
        <div className="flex gap-2 mt-3 flex-wrap">
          <input
            data-testid="tamu-name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama tamu"
            className="flex-1 min-w-[180px] h-11 px-3.5 rounded-xl border border-[#8A948D] outline-none focus:border-[#14633F] bg-white"
          />
          <button
            data-testid="tamu-add-button"
            type="submit"
            disabled={saving}
            className="h-11 px-4 rounded-xl bg-[#14633F] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#0E4E31] disabled:opacity-60"
          >
            {saving ? <Loader2 className="animate-spin" size={17} /> : <UserPlus size={17} />} Catat Hadir
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-[#E7E3D8] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E7E3D8] font-semibold text-[#14201A] text-sm">
          Daftar Tamu ({guests.length})
        </div>
        {guests.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5F6B63]">Belum ada tamu yang dicatat.</div>
        ) : (
          <div className="divide-y divide-[#E7E3D8]">
            {guests.map((g) => (
              <div key={g.id} data-testid={`tamu-row-${g.id}`} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#14201A] text-sm">{g.name}</div>
                  <div className="text-xs text-[#5F6B63]">
                    Hadir {g.arrival_time ? hhmm(g.arrival_time) : ""} · dicatat oleh {g.added_by || "petugas"}
                    {g.sumber === "qr_publik" && (
                      <span className="ml-1.5 inline-flex items-center rounded-full bg-[#E3F3EA] px-1.5 py-0.5 text-[11px] font-bold text-[#0E4E31]">
                        lewat QR publik
                      </span>
                    )}
                  </div>
                </div>
                <button
                  data-testid={`tamu-delete-${g.id}`}
                  onClick={() => setHapusTamu(g)}
                  aria-label={`Hapus tamu ${g.name}`}
                  className="h-9 w-9 rounded-lg border border-[#FBE5E3] text-[#A32A2A] flex items-center justify-center hover:bg-[#FBE5E3]"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {hapusTamu && (
        <Modal
          onClose={menghapus ? () => {} : () => setHapusTamu(null)}
          title="Hapus tamu?"
          testid="hapus-tamu-dialog"
          maxWidth={440}
          zIndex={80}
          footer={(
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="hapus-tamu-batal"
                onClick={() => setHapusTamu(null)}
                disabled={menghapus}
                className="h-12 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:border-[#14633F] disabled:opacity-50"
              >
                Batalkan
              </button>
              <button
                type="button"
                data-testid="hapus-tamu-konfirmasi"
                onClick={remove}
                disabled={menghapus}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#A32A2A] font-semibold text-white hover:brightness-95 disabled:opacity-50"
              >
                {menghapus ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} Hapus
              </button>
            </div>
          )}
        >
          <p className="text-sm leading-relaxed text-[#14201A]">
            Peserta tamu ini akan dihapus dari daftar hadir kegiatan.
          </p>
          <p className="mt-2 rounded-xl bg-[#F6F4EE] px-3 py-2 text-sm font-semibold text-[#14201A]">
            {hapusTamu.name}
          </p>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------- Tindak lanjut tidak hadir ------------------------- */
function TindakLanjut({ kegiatanId }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);
  const [notes, setNotes] = useState({});

  const load = useCallback(() => {
    api.get(`/staff/kegiatan/${kegiatanId}/tindak-lanjut`)
      .then(({ data: d }) => setData(d))
      .catch((e) => { toast.error(formatApiErrorDetail(e.response?.data?.detail)); setData({ rows: [], previous: null, counts: {} }); });
  }, [kegiatanId]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (row, status) => {
    setBusy(row.user_id + status);
    try {
      const { data: res } = await api.post(`/staff/kegiatan/${kegiatanId}/tindak-lanjut`, {
        user_id: row.user_id, status, note: notes[row.user_id] || null,
      });
      toast.success(res.message);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBusy(null); }
  };

  if (!data) {
    return <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>;
  }

  if (!data.previous) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-[#E7E3D8] p-8 text-center text-sm text-[#5F6B63]" data-testid="tindak-empty">
        Belum ada kegiatan sebelumnya untuk dijadikan rujukan rekap ketidakhadiran.
      </div>
    );
  }

  const c = data.counts || {};
  return (
    <div className="space-y-3" data-testid="detail-tindak-panel">
      <div className="bg-white rounded-2xl border border-[#E7E3D8] p-4">
        <div className="font-bold text-[#14201A] text-[15px] flex items-center gap-2"><ClipboardList size={17} className="text-[#0E4E31]" /> Rekap Tidak Hadir Kegiatan Sebelumnya</div>
        <p className="text-sm text-[#5F6B63] mt-1 leading-relaxed">
          Daftar peserta yang <b>tidak hadir</b> pada kegiatan <b>{data.previous.name}</b>{" "}
          ({tanggalSingkat(data.previous.date)}). Silakan hubungi lewat WhatsApp / telepon,
          lalu tandai apakah mereka <b>akan hadir</b> pada kegiatan ini.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
          <Stat value={c.total} label="Tidak hadir" bg="#FBE5E3" fg="#A32A2A" testid="tindak-total" />
          <Stat value={c.akan_hadir} label="Akan hadir" bg="#F0EEE6" fg="#14201A" testid="tindak-akan" />
          <Stat value={c.tidak_bisa} label="Tidak bisa" bg="#FBF1D6" fg="#6B4500" testid="tindak-tidak" />
          <Stat value={c.belum_dihubungi} label="Belum dihubungi" bg="#F6F4EE" fg="#14201A" testid="tindak-belum" />
        </div>
      </div>

      {data.rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E3D8] p-8 text-center text-sm text-[#0E4E31]">
          Alhamdulillah, semua peserta hadir pada kegiatan sebelumnya.
        </div>
      ) : (
        <div className="space-y-2">
          {data.rows.map((r) => {
            const fu = r.followup || {};
            const meta = FOLLOWUP_META[fu.status] || FOLLOWUP_META.belum_dihubungi;
            const wa = waNumber(r.whatsapp || r.phone);
            const waText = encodeURIComponent(
              `${r.name ? `Halo ${r.name}, ` : "Halo, "}` +
              "kami dari pengurus pengajian. Mohon izin menanyakan, apakah bisa hadir pada kegiatan berikutnya?");
            return (
              <div key={r.user_id} data-testid={`tindak-row-${r.user_id}`} className="bg-white rounded-2xl border border-[#E7E3D8] p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#14201A] text-sm">{r.name}</div>
                    <div className="text-xs text-[#5F6B63]">
                      {r.kelompok_name || "Tanpa kelompok"} · sebelumnya {r.previous_status === "izin" ? "izin" : "tidak hadir"}
                    </div>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${meta.cls}`}>{meta.label}</span>
                </div>

                <div className="flex gap-2 mt-3 flex-wrap">
                  {wa ? (
                    <a
                      data-testid={`tindak-wa-${r.user_id}`}
                      href={`https://wa.me/${wa}?text=${waText}`}
                      target="_blank"
                      rel="noreferrer"
                      className="h-10 px-3.5 rounded-xl bg-[#14633F] text-white font-semibold text-sm inline-flex items-center gap-2 hover:brightness-95"
                    >
                      <Send size={15} /> WhatsApp
                    </a>
                  ) : (
                    <span className="h-10 px-3.5 rounded-xl bg-[#F0EEE6] text-[#5F6B63] font-semibold text-sm inline-flex items-center gap-2">
                      <PhoneOff size={15} /> Nomor belum ada
                    </span>
                  )}
                  {r.phone && (
                    <a
                      data-testid={`tindak-call-${r.user_id}`}
                      href={`tel:${String(r.phone).replace(/\s+/g, "")}`}
                      className="h-10 px-3.5 rounded-xl border-2 border-[#14633F] text-[#0E4E31] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#E3F3EA]"
                    >
                      <PhoneCall size={15} /> Telepon
                    </a>
                  )}
                </div>

                <input
                  data-testid={`tindak-note-${r.user_id}`}
                  value={notes[r.user_id] ?? (fu.note || "")}
                  onChange={(e) => setNotes((p) => ({ ...p, [r.user_id]: e.target.value }))}
                  placeholder="Catatan (mis. sedang sakit, luar kota)"
                  className="mt-2 w-full h-11 px-3.5 rounded-xl border border-[#8A948D] outline-none focus:border-[#14633F] bg-white text-sm"
                />

                <div className="grid grid-cols-3 gap-2 mt-2">
                  <button
                    data-testid={`tindak-set-akan-${r.user_id}`}
                    disabled={busy === r.user_id + "akan_hadir"}
                    onClick={() => setStatus(r, "akan_hadir")}
                    className="h-10 rounded-xl bg-[#14633F] text-white font-semibold text-xs sm:text-sm hover:bg-[#0E4E31] disabled:opacity-60"
                  >
                    Akan Hadir
                  </button>
                  <button
                    data-testid={`tindak-set-tidak-${r.user_id}`}
                    disabled={busy === r.user_id + "tidak_bisa"}
                    onClick={() => setStatus(r, "tidak_bisa")}
                    className="h-10 rounded-xl border-2 border-[#A32A2A] text-[#A32A2A] font-semibold text-xs sm:text-sm hover:bg-[#FBE5E3] disabled:opacity-60"
                  >
                    Tidak Bisa
                  </button>
                  <button
                    data-testid={`tindak-set-hubungi-${r.user_id}`}
                    disabled={busy === r.user_id + "sudah_dihubungi"}
                    onClick={() => setStatus(r, "sudah_dihubungi")}
                    className="h-10 rounded-xl border-2 border-[#E7E3D8] text-[#5F6B63] font-semibold text-xs sm:text-sm hover:border-[#14633F] hover:text-[#0E4E31] disabled:opacity-60"
                  >
                    Sudah Dihubungi
                  </button>
                </div>
                {fu.by && fu.at && (
                  <p className="text-xs text-[#5F6B63] mt-2">Ditandai oleh {fu.by} · {hhmm(fu.at)}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------- Regu & Nomor undian ------------------------- */
function ReguPanel({ kegiatanId, jenis = "regu" }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [tanya, setTanya] = useState(null); // "acak" | "jumlah"
  const [jumlah, setJumlah] = useState(4);
  const [sibuk, setSibuk] = useState(false);
  const { user } = useAuth();
  const isAdmin = (user?.roles || []).includes("admin");

  const muat = useCallback(() => {
    api.get(`/staff/kegiatan/${kegiatanId}/regu-undian`)
      .then(({ data: d }) => { setData(d); setJumlah(d.fitur_regu_jumlah || 4); })
      .catch((e) => { setErr(formatApiErrorDetail(e.response?.data?.detail)); setData(false); });
  }, [kegiatanId]);

  useEffect(() => { muat(); }, [muat]);

  const acakUlang = async () => {
    setSibuk(true);
    try {
      await api.post(`/staff/kegiatan/${kegiatanId}/regu-undian/acak-ulang`, { target: jenis });
      toast.success(jenis === "regu" ? "Regu diacak ulang." : "Nomor undian diacak ulang.");
      setTanya(null);
      muat();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSibuk(false); }
  };

  const ubahJumlah = async () => {
    setSibuk(true);
    try {
      await api.post(`/staff/kegiatan/${kegiatanId}/regu-undian/jumlah-regu`, { jumlah });
      toast.success(`Jumlah regu diubah menjadi ${jumlah}.`);
      setTanya(null);
      muat();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSibuk(false); }
  };

  if (data === null) {
    return <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>;
  }
  if (data === false) {
    return <p className="rounded-2xl border border-[#FBE5E3] bg-white p-6 text-center text-sm text-[#A32A2A]">{err}</p>;
  }

  const tanpaJk = data.tanpa_jenis_kelamin || 0;
  const daftar = jenis === "regu" ? (data.regu || []) : (data.undian || []);
  const kosong = daftar.length === 0;

  return (
    <div className="space-y-3" data-testid={`detail-${jenis}-panel`}>
      <div className="rounded-2xl border border-[#E7E3D8] bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 text-sm font-semibold text-[#14201A]">
            {jenis === "regu"
              ? `Pembagian regu (${data.fitur_regu_jumlah} regu)`
              : "Nomor undian"}
          </p>
          {jenis === "regu" && (
            <button type="button" data-testid="regu-ubah-jumlah"
              onClick={() => setTanya("jumlah")}
              className="min-h-10 rounded-xl border border-[#E7E3D8] bg-white px-3 text-xs font-semibold text-[#14201A] hover:border-[#14633F]">
              Ubah jumlah regu
            </button>
          )}
          <button type="button" data-testid={`${jenis}-acak-ulang`}
            onClick={() => setTanya("acak")} disabled={sibuk}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#14633F] px-3 text-xs font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60">
            <Shuffle size={14} /> Acak ulang
          </button>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#5F6B63]">
          Peserta yang hadir otomatis ditempatkan. Peserta tanpa jenis kelamin
          dikecualikan sampai datanya diisi. Tamu tidak ikut.
        </p>
        {tanpaJk > 0 && (
          <p className="mt-2 rounded-lg bg-[#FBF1D6] px-2.5 py-2 text-xs text-[#6B4500]" data-testid={`${jenis}-tanpa-jk`}>
            {tanpaJk} peserta hadir belum mengisi jenis kelamin ("Belum diisi").
          </p>
        )}
      </div>

      {kosong ? (
        <p className="rounded-2xl border border-[#E7E3D8] bg-white p-8 text-center text-sm text-[#5F6B63]">
          {jenis === "regu"
            ? "Belum ada peserta yang ditempatkan ke regu."
            : "Belum ada nomor undian."}
        </p>
      ) : jenis === "regu" ? (
        <div className="space-y-2">
          {daftar.map((g, gi) => (
            <section key={g.nama || gi} className="rounded-2xl border border-[#E7E3D8] bg-white">
              <h3 className="flex items-center gap-1.5 border-b border-[#E7E3D8] px-3 py-2 text-sm font-bold text-[#14201A]">
                <Users size={15} /> {g.nama || `Regu ${gi + 1}`}
                {g.jenis_kelamin && (
                  <span className="text-xs font-semibold text-[#5F6B63]">
                    · {g.jenis_kelamin === "L" ? "Putra" : "Putri"}
                  </span>
                )}
                <span className="ml-auto text-xs font-semibold text-[#5F6B63]">
                  {(g.anggota || []).length} orang
                </span>
              </h3>
              {(g.anggota || []).length === 0 ? (
                <p className="px-3 py-3 text-xs text-[#5F6B63]">Belum ada anggota.</p>
              ) : (
                <ol className="divide-y divide-[#E7E3D8]">
                  {(g.anggota || []).map((a, i) => (
                    <li key={a.id || `${gi}-${i}`} className="flex gap-2 px-3 py-2">
                      <span className="w-5 shrink-0 text-right text-sm text-[#5F6B63]">{i + 1}.</span>
                      <span className="min-w-0 break-words text-sm text-[#14201A]">{a.nama}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E7E3D8] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7E3D8] bg-[#F6F4EE] text-xs font-semibold text-[#5F6B63]">
              <tr>
                <th className="px-3 py-2.5">Nomor</th>
                <th className="px-3 py-2.5">Nama</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEE6]">
              {daftar.map((u, i) => (
                <tr key={u.id || i}>
                  <td className="px-3 py-2.5 font-bold tabular-nums text-[#0E4E31]">{u.nomor}</td>
                  <td className="px-3 py-2.5 text-[#14201A]">{u.nama}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tanya && (
        <Modal
          onClose={() => setTanya(null)}
          title={tanya === "jumlah" ? "Ubah jumlah regu?" : "Acak ulang?"}
          testid={`${jenis}-konfirmasi`}
          maxWidth={420}
          centerOnMobile
          footer={(
            <div className="flex gap-2">
              <button type="button" onClick={() => setTanya(null)}
                className="h-11 flex-1 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">
                Batal
              </button>
              <button type="button" data-testid={`${jenis}-konfirmasi-ya`}
                onClick={tanya === "jumlah" ? ubahJumlah : acakUlang} disabled={sibuk}
                className="h-11 flex-1 rounded-xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60">
                Ya
              </button>
            </div>
          )}
        >
          {tanya === "jumlah" ? (
            <label className="block text-sm font-semibold text-[#14201A]">
              Jumlah regu (2–12)
              <select value={jumlah} onChange={(e) => setJumlah(Number(e.target.value))}
                data-testid="regu-jumlah-pilih"
                className="mt-2 h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-sm">
                {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
                  <option key={n} value={n}>{n} regu</option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-sm text-[#14201A]">
              Susunan {jenis === "regu" ? "regu" : "nomor undian"} yang ada akan diganti.
              Peserta yang sudah ditempatkan akan diacak ulang.
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}

/* ------------------------- Pesan / saran ------------------------- */
function PesanPanel({ kegiatanId }) {
  const [items, setItems] = useState(null);
  const [terbuka, setTerbuka] = useState({});
  const { user } = useAuth();
  const isAdmin = (user?.roles || []).includes("admin");

  const muat = useCallback(() => {
    api.get(`/admin/kegiatan/${kegiatanId}/feedback`)
      .then(({ data }) => setItems(data || []))
      .catch((e) => { toast.error(formatApiErrorDetail(e.response?.data?.detail)); setItems([]); });
  }, [kegiatanId]);

  useEffect(() => { muat(); }, [muat]);

  const lihatPengirim = async (f) => {
    try {
      const { data } = await api.post(`/admin/kegiatan/${kegiatanId}/feedback/${f.id}/pengirim`);
      setTerbuka((p) => ({ ...p, [f.id]: data.name || "Tanpa nama" }));
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  if (items === null) return <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>;

  return (
    <div className="bg-white rounded-2xl border border-[#E7E3D8] overflow-hidden" data-testid="detail-pesan-panel">
      <div className="px-4 py-3 border-b border-[#E7E3D8] font-semibold text-[#14201A] text-sm">
        Kotak Pesan / Saran ({items.length})
      </div>
      {items.length === 0 ? (
        <div className="p-8 text-center text-sm text-[#5F6B63]">Belum ada pesan / saran dari peserta.</div>
      ) : (
        <div className="divide-y divide-[#E7E3D8] max-h-[60vh] overflow-y-auto">
          {items.map((f) => (
            <div key={f.id} className="px-4 py-3" data-testid={`pesan-${f.id}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 text-sm font-semibold text-[#14201A]">
                  {f.anonim ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span className="text-[#5F6B63]">Pengirim disembunyikan</span>
                      {terbuka[f.id] ? (
                        <span className="font-bold text-[#0E4E31]" data-testid={`pesan-pengirim-${f.id}`}>
                          {terbuka[f.id]}
                        </span>
                      ) : isAdmin ? (
                        <button type="button" data-testid={`pesan-lihat-pengirim-${f.id}`}
                          onClick={() => lihatPengirim(f)}
                          className="rounded-lg border border-[#E7E3D8] px-2 py-0.5 text-[11px] font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
                          Lihat pengirim
                        </button>
                      ) : null}
                    </span>
                  ) : (f.name || "Tanpa nama")}
                </div>
                <div className="shrink-0 text-xs text-[#5F6B63]">{f.created_at ? hhmm(f.created_at) : ""}</div>
              </div>
              <p className="text-sm text-[#5F6B63] mt-0.5 whitespace-pre-wrap break-words">{f.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
