import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, CalendarDays, Clock, MapPin, User, BookOpen, Users } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import Modal from "@/components/Modal";
import {
  typeLabel, typeColor, tanggalPanjang, MONTH_SHORT,
  AUDIENCE_LABEL, GENDER_FILTER_LABEL,
} from "@/pages/admin/kegiatanUtils";

const STATUS_STYLE = {
  hadir: { label: "Hadir", cls: "bg-[#E3F3EA] text-[#0E4E31]" },
  izin: { label: "Izin", cls: "bg-[#FBF1D6] text-[#6B4500]" },
  sakit: { label: "Sakit", cls: "bg-[#E3EEFB] text-[#1D4F91]" },
  alpha: { label: "Alpha", cls: "bg-[#FBE5E3] text-[#A32A2A]" },
  belum_diabsen: { label: "Belum diabsen", cls: "bg-[#F0EEE6] text-[#5F6B63]" },
};

function DetailModal({ k, onClose }) {
  const st = STATUS_STYLE[k.my_status] || STATUS_STYLE.belum_diabsen;
  return (
    <Modal onClose={onClose} title="Detail Kegiatan" testid="peserta-kegiatan-detail" maxWidth={640} bodyClassName="p-5 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: `${typeColor(k.type)}1a`, color: typeColor(k.type) }}>{typeLabel(k.type)}</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
            {(k.filter_labels && k.filter_labels.length
              ? k.filter_labels
              : (k.gender_filter && k.gender_filter !== "semua" ? [GENDER_FILTER_LABEL[k.gender_filter]] : [])
            ).map((l) => (
              <span key={l} className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#FBE5E3] text-[#A32A2A]">{l}</span>
            ))}
            {(k.session_total || 1) > 1 && k.session_label && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FBF1D6] text-[#6B4500]">Sesi {k.session_label}</span>
            )}
          </div>
          <h2 className="font-heading text-xl font-bold text-[#14201A]">{k.name}</h2>
          <div className="text-sm text-[#5F6B63] space-y-2">
            <div className="flex items-center gap-2"><CalendarDays size={16} className="text-[#0E4E31]" /> {tanggalPanjang(k.date)}</div>
            <div className="flex items-center gap-2"><Clock size={16} className="text-[#0E4E31]" /> {k.start_time}–{k.end_time} WITA</div>
            {k.location && <div className="flex items-center gap-2"><MapPin size={16} className="text-[#0E4E31]" /> {k.location}</div>}
            {k.teacher && <div className="flex items-center gap-2"><User size={16} className="text-[#0E4E31]" /> {k.teacher}</div>}
            {k.material && <div className="flex items-start gap-2"><BookOpen size={16} className="text-[#0E4E31] mt-0.5" /> {k.material}</div>}
            <div className="flex items-center gap-2"><Users size={16} className="text-[#0E4E31]" /> {AUDIENCE_LABEL[k.audience] || "Reguler"}</div>
          </div>
    </Modal>
  );
}

export default function KegiatanList({ initialDetailId = null, onInitialDetailHandled }) {
  const [month, setMonth] = useState(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Makassar", year: "numeric", month: "2-digit" }).format(new Date()));
  const [items, setItems] = useState(null);
  const [detail, setDetail] = useState(null);
  const [tab, setTab] = useState("akan");
  const handledDetailId = useRef(null);

  useEffect(() => {
    setItems(null);
    api.get(`/me/kegiatan?month=${month}`)
      .then(({ data }) => setItems(data))
      .catch((e) => { toast.error(formatApiErrorDetail(e.response?.data?.detail)); setItems([]); });
  }, [month]);

  useEffect(() => {
    if (!initialDetailId) {
      handledDetailId.current = null;
      return undefined;
    }
    if (items === null || handledDetailId.current === initialDetailId) return undefined;
    handledDetailId.current = initialDetailId;
    const listedActivity = (items || []).find((item) => item.id === initialDetailId);
    if (listedActivity) {
      setDetail(listedActivity);
      onInitialDetailHandled?.();
      return undefined;
    }

    let active = true;
    api.get(`/me/kegiatan/${initialDetailId}`)
      .then(({ data }) => { if (active) setDetail(data); })
      .catch((error) => {
        if (active) toast.error(formatApiErrorDetail(error.response?.data?.detail));
      })
      .finally(() => { if (active) onInitialDetailHandled?.(); });
    return () => { active = false; };
  }, [initialDetailId, items, onInitialDetailHandled]);

  const shift = (d) => {
    const [y, m] = month.split("-").map(Number);
    const nd = new Date(y, m - 1 + d, 1);
    setMonth(`${nd.getFullYear()}-${String(nd.getMonth() + 1).padStart(2, "0")}`);
  };
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const todayYmd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Makassar", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const bulanIni = todayYmd.slice(0, 7) === month;
  const akanDatang = useMemo(() => (items || [])
    .filter((k) => k.date >= todayYmd)
    .sort((a, b) => `${a.date}${a.start_time}`.localeCompare(`${b.date}${b.start_time}`)), [items, todayYmd]);
  const selesai = useMemo(() => (items || [])
    .filter((k) => k.date < todayYmd)
    .sort((a, b) => `${b.date}${b.start_time}`.localeCompare(`${a.date}${a.start_time}`)), [items, todayYmd]);
  const hariIniItems = bulanIni ? akanDatang.filter((k) => k.date === todayYmd) : [];
  const akanItems = akanDatang.filter((k) => k.date !== todayYmd);
  const daftar = tab === "akan" ? akanItems : selesai;

  const Baris = ({ k }) => {
    const [, bln, tgl] = String(k.date || "").split("-");
    const sudahHadir = k.my_status === "hadir";
    return (
      <button
        key={k.id}
        data-testid={`peserta-keg-${k.id}`}
        onClick={() => setDetail(k)}
        className="flex w-full items-center gap-3 rounded-[14px] border border-[#E7E3D8] bg-white p-3 text-left hover:border-[#14633F]"
      >
        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F3FAF5] text-[#0E4E31]">
          <span className="text-base font-bold leading-none">{tgl}</span>
          <span className="mt-0.5 text-[10px] font-semibold uppercase">{MONTH_SHORT[Number(bln) - 1]}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-[#14201A]">{k.name}</span>
          <span className="mt-0.5 block text-xs text-[#5F6B63]">{k.start_time}–{k.end_time} WITA</span>
        </span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${sudahHadir ? "bg-[#E3F3EA] text-[#0E4E31]" : "bg-[#FBF1D6] text-[#6B4500]"}`}>
          {sudahHadir ? "Hadir" : "Belum diabsen"}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold text-[#14201A]">Kegiatan</h1>
      <div className="flex items-center justify-between rounded-xl border border-[#E7E3D8] bg-white p-2">
        <button onClick={() => shift(-1)} aria-label="Bulan sebelumnya" className="h-9 px-3 rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6] font-semibold">‹</button>
        <span className="text-sm font-semibold text-[#14201A]">{monthLabel}</span>
        <button onClick={() => shift(1)} aria-label="Bulan berikutnya" className="h-9 px-3 rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6] font-semibold">›</button>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E7E3D8] bg-white p-1" role="tablist" aria-label="Akan datang atau selesai">
        {[["akan", `Akan datang · ${akanDatang.length}`], ["selesai", `Selesai · ${selesai.length}`]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            data-testid={`peserta-kegiatan-tab-${key}`}
            onClick={() => setTab(key)}
            className={`h-10 rounded-lg text-sm font-semibold transition-colors ${tab === key ? "bg-[#14633F] text-white" : "text-[#5F6B63] hover:bg-[#F6F4EE]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {items === null ? (
        <div className="p-16 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={30} /></div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E3D8] bg-white p-8 text-center text-sm text-[#5F6B63]">Belum ada kegiatan di bulan ini.</div>
      ) : (
        <div className="space-y-4">
          {tab === "akan" && hariIniItems.length > 0 && (
            <section data-testid="peserta-group-hari-ini">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Hari ini</div>
              <div className="space-y-2">{hariIniItems.map((k) => <Baris key={k.id} k={k} />)}</div>
            </section>
          )}
          {tab === "akan" && akanItems.length > 0 && (
            <section data-testid="peserta-group-akan-datang">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Akan datang</div>
              <div className="space-y-2">{akanItems.map((k) => <Baris key={k.id} k={k} />)}</div>
            </section>
          )}
          {tab === "selesai" && selesai.length > 0 && (
            <section data-testid="peserta-group-selesai">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Selesai</div>
              <div className="space-y-2">{selesai.map((k) => <Baris key={k.id} k={k} />)}</div>
            </section>
          )}
          {daftar.length === 0 && (
            <div className="rounded-2xl border border-[#E7E3D8] bg-white p-8 text-center text-sm text-[#5F6B63]">
              {tab === "akan" ? "Belum ada kegiatan di bulan ini." : "Belum ada kegiatan selesai di bulan ini."}
            </div>
          )}
        </div>
      )}

      {detail && <DetailModal k={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}
