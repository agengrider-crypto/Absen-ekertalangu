// Meja presensi — siapkan tautan perangkat untuk mencatat kehadiran satu kegiatan.
// Restyle 27 Des 2026: dua langkah (1. Pilih kegiatan, 2. Lama dipakai).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MonitorSmartphone, Search, Loader2, CalendarDays, Clock, MapPin,
  ExternalLink, Copy, Link2Off, CheckCircle2, ChevronLeft,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PRESENSI } from "@/constants/testIds";
import { tanggalSingkat, hhmm } from "./kegiatanUtils";
import ConfirmDialog from "@/components/ConfirmDialog";
import { JudulHalaman } from "./ui";

const DURASI = [
  { key: "selesai", label: "Sampai kegiatan selesai" },
  { key: "3jam", label: "3 jam" },
  { key: "1hari", label: "1 hari" },
];

function masaBerlaku(iso) {
  if (!iso) return "-";
  const s = String(iso);
  const tanggal = tanggalSingkat(s.slice(0, 10));
  return `${tanggal} · ${hhmm(s)} WITA`;
}

export default function MejaPresensiView({ initialKegiatanId = null, onInitialHandled }) {
  const [q, setQ] = useState("");
  const [hasil, setHasil] = useState(null);
  const [cari, setCari] = useState(false);
  const [pilih, setPilih] = useState(null);
  const [langkah, setLangkah] = useState(1);
  const [durasi, setDurasi] = useState("selesai");
  const [buka, setBuka] = useState(false);
  const [tautan, setTautan] = useState([]);
  const [memuatTautan, setMemuatTautan] = useState(true);
  const [cabutFor, setCabutFor] = useState(null);
  const seq = useRef(0);
  const handledInitial = useRef(null);

  const muatTautan = useCallback(async () => {
    try {
      const { data } = await api.get("/staff/presensi/tautan");
      setTautan(data.items || []);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setMemuatTautan(false);
    }
  }, []);

  useEffect(() => { muatTautan(); }, [muatTautan]);

  // Cari kegiatan (mendatang/hari ini lebih dulu — urutan dari server).
  useEffect(() => {
    const teks = q.trim();
    const id = ++seq.current;
    setCari(true);
    const t = setTimeout(() => {
      api.get("/staff/presensi/kegiatan", { params: teks ? { q: teks } : {} })
        .then(({ data }) => { if (seq.current === id) setHasil(data.items || []); })
        .catch((e) => {
          if (seq.current !== id) return;
          setHasil([]);
          toast.error(formatApiErrorDetail(e.response?.data?.detail));
        })
        .finally(() => { if (seq.current === id) setCari(false); });
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  // Kegiatan yang sudah dipilih dari Detail Kegiatan → langsung ke langkah 2.
  const onHandledRef = useRef(onInitialHandled);
  useEffect(() => { onHandledRef.current = onInitialHandled; }, [onInitialHandled]);

  useEffect(() => {
    if (!initialKegiatanId) {
      handledInitial.current = null;
      return;
    }
    if (handledInitial.current === initialKegiatanId) return;
    handledInitial.current = initialKegiatanId;
    api.get(`/admin/kegiatan/${initialKegiatanId}`)
      .then(({ data }) => {
        setPilih({
          id: data.id, name: data.name, date: data.date,
          start_time: data.start_time, end_time: data.end_time,
          location: data.location, status: data.status,
        });
        setLangkah(2);
      })
      .catch(() => toast.error("Kegiatan tidak ditemukan."))
      .finally(() => onHandledRef.current?.());
  }, [initialKegiatanId]);

  const bukaPerangkat = async () => {
    if (!pilih) { toast.error("Pilih kegiatan dulu."); return; }
    setBuka(true);
    const tab = window.open("", "_blank");
    try {
      const { data } = await api.post("/staff/presensi/tautan", {
        kegiatan_id: pilih.id, durasi,
      });
      if (tab) tab.location.href = data.link;
      else window.open(data.link, "_blank", "noopener,noreferrer");
      setTautan((prev) => [data, ...prev.filter((t) => t.id !== data.id)]);
      toast.success("Perangkat presensi dibuka.");
    } catch (e) {
      try { tab?.close(); } catch (_) { /* abaikan */ }
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setBuka(false); }
  };

  const salin = async (link) => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Tautan disalin.");
    } catch (_) {
      toast.error("Tidak bisa menyalin otomatis. Salin manual dari kolom tautan.");
    }
  };

  const cabut = async () => {
    if (!cabutFor) return false;
    try {
      await api.post(`/staff/presensi/tautan/${cabutFor.id}/cabut`);
      setTautan((prev) => prev.filter((t) => t.id !== cabutFor.id));
      toast.success("Tautan presensi dicabut.");
      return true;
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      return false;
    }
  };

  const daftar = useMemo(() => hasil || [], [hasil]);
  const tautanTerpilih = useMemo(
    () => (pilih ? tautan.find((t) => t.kegiatan_id === pilih.id) : null),
    [pilih, tautan],
  );
  const bisaBuka = Boolean(pilih) && (pilih.status === "open" || Boolean(tautanTerpilih));

  return (
    <div data-testid="meja-presensi-view">
      <JudulHalaman
        title="Meja presensi"
        desc="Siapkan perangkat untuk mencatat kehadiran — tanpa login, hanya untuk satu kegiatan."
      />

      {/* Indikator dua langkah */}
      <div className="mb-5 flex items-center gap-3 text-sm" data-testid="meja-langkah">
        <span className={`inline-flex items-center gap-2 ${langkah === 1 ? "font-bold text-[#0f6e56]" : "text-[#98A29C]"}`}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${langkah === 1 ? "bg-[#0f6e56] text-white" : "bg-[#F2F1EC] text-[#6B776F]"}`}>1</span>
          Pilih kegiatan
        </span>
        <span className="h-px w-8 bg-[#E4E2DA]" aria-hidden="true" />
        <span className={`inline-flex items-center gap-2 ${langkah === 2 ? "font-bold text-[#0f6e56]" : "text-[#98A29C]"}`}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${langkah === 2 ? "bg-[#0f6e56] text-white" : "bg-[#F2F1EC] text-[#6B776F]"}`}>2</span>
          Lama dipakai
        </span>
      </div>

      {/* Langkah 1 — pilih kegiatan */}
      {langkah === 1 && (
        <section className="max-w-2xl" data-testid="meja-langkah-1">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6B776F]" />
            <input
              data-testid={PRESENSI.search}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama kegiatan"
              maxLength={60}
              className="h-12 w-full rounded-full border-0 bg-[#F3F2ED] pl-11 pr-4 text-[15px] text-[#14201A] outline-none placeholder:text-[#8A948D] focus:bg-[#EEEDE7]"
            />
            {cari && (
              <Loader2 size={16} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-[#0f6e56] motion-reduce:animate-none" />
            )}
          </div>

          <div className="mt-3 border-t border-[#F0EEE8]">
            {hasil === null ? (
              <p className="flex items-center justify-center gap-2 py-8 text-sm text-[#6B776F]">
                <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> Memuat kegiatan…
              </p>
            ) : daftar.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#6B776F]">Tidak ada kegiatan yang cocok. Coba kata lain.</p>
            ) : (
              <ul>
                {daftar.map((k) => {
                  const on = pilih?.id === k.id;
                  return (
                    <li key={k.id} className="border-b border-[#F0EEE8] last:border-b-0">
                      <button
                        type="button"
                        data-testid={`${PRESENSI.resultPrefix}-${k.id}`}
                        onClick={() => setPilih(k)}
                        aria-pressed={on}
                        className={`flex w-full items-center gap-3 px-1 py-3.5 text-left transition-colors ${on ? "bg-[#EAF4EF]" : "hover:bg-[#FAFAF7]"}`}
                      >
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                          on ? "border-[#0f6e56] bg-[#0f6e56] text-white" : "border-[#C9CEC9]"
                        }`}>
                          {on && <CheckCircle2 size={13} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-bold font-semibold text-[#14201A]">
                            {k.base_name || k.name}
                            {k.session_label ? ` · ${k.session_label}` : ""}
                          </span>
                          <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-[#6B776F]">
                            <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {tanggalSingkat(k.date)}</span>
                            <span className="inline-flex items-center gap-1"><Clock size={12} /> {k.start_time}–{k.end_time}</span>
                            {k.location && <span className="inline-flex items-center gap-1"><MapPin size={12} /> {k.location}</span>}
                          </span>
                        </span>
                        {k.status !== "open" && (
                          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#98A29C]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#C9CEC9]" aria-hidden="true" /> Selesai
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            data-testid="meja-lanjut"
            onClick={() => setLangkah(2)}
            disabled={!pilih}
            className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0f6e56] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#0B5A45] disabled:opacity-45"
          >
            Lanjut: lama dipakai
          </button>
        </section>
      )}

      {/* Langkah 2 — lama dipakai + tombol buka */}
      {langkah === 2 && (
        <section className="max-w-2xl" data-testid="meja-langkah-2">
          <div className="flex items-start justify-between gap-3 border-b border-[#F0EEE8] pb-4">
            <div className="min-w-0">
              <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#98A29C]">Kegiatan terpilih</div>
              <div className="mt-1 font-heading text-lg font-bold text-[#14201A]">
                {pilih?.name || "Belum ada kegiatan dipilih"}
              </div>
              {pilih && (
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#6B776F]">
                  <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} /> {tanggalSingkat(pilih.date)}</span>
                  <span className="ml-3 inline-flex items-center gap-1.5"><Clock size={13} /> {pilih.start_time}–{pilih.end_time} WITA</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLangkah(1)}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[#0f6e56] hover:bg-[#EAF4EF]"
            >
              <ChevronLeft size={15} /> Ganti
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {DURASI.map((d) => {
              const on = durasi === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  data-testid={`${PRESENSI.durasiPrefix}-${d.key}`}
                  onClick={() => setDurasi(d.key)}
                  aria-pressed={on}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-full border px-4 text-left text-[15px] font-medium transition-colors ${
                    on ? "border-[#0f6e56] bg-[#EAF4EF] text-[#0f6e56] font-semibold" : "border-[#DDDCD5] text-[#14201A] hover:border-[#0f6e56]"
                  }`}
                >
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-[#0f6e56]" : "border-[#C9CEC9]"}`}>
                    {on && <span className="h-2 w-2 rounded-full bg-[#0f6e56]" />}
                  </span>
                  {d.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid={PRESENSI.bukaPerangkat}
            onClick={bukaPerangkat}
            disabled={!bisaBuka || buka}
            className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0f6e56] px-4 text-[15px] font-bold text-white hover:bg-[#0B5A45] disabled:opacity-50"
          >
            {buka ? <Loader2 size={17} className="animate-spin motion-reduce:animate-none" /> : <ExternalLink size={17} />}
            Buka perangkat
          </button>
          {!pilih ? (
            <p className="mt-2 text-[13px] text-[#6B776F]">Pilih kegiatan dulu untuk membuka perangkat.</p>
          ) : !bisaBuka ? (
            <p className="mt-2 text-[13px] text-[#A32A2A]">Kegiatan ini sudah selesai. Pilih kegiatan yang masih berjalan.</p>
          ) : null}
        </section>
      )}

      {/* Tautan aktif */}
      <section className="mt-8 max-w-2xl">
        <h2 className="mb-2 font-heading text-lg font-bold text-[#14201A]">
          Aktif {tautan.length > 0 && <span className="text-sm font-semibold text-[#98A29C]">({tautan.length})</span>}
        </h2>
        {memuatTautan ? (
          <p className="flex items-center justify-center gap-2 py-6 text-sm text-[#6B776F]">
            <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> Memuat tautan…
          </p>
        ) : tautan.length === 0 ? (
          <p className="border-t border-[#F0EEE8] py-4 text-sm text-[#6B776F]">
            Belum ada tautan aktif. Pilih kegiatan lalu tekan “Buka perangkat”.
          </p>
        ) : (
          <div className="border-t border-[#F0EEE8]">
            {tautan.map((t) => (
              <div key={t.id} data-testid={`${PRESENSI.aktifPrefix}-${t.id}`} className="border-b border-[#F0EEE8] py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-heading font-bold text-[#14201A]">{t.kegiatan}</h3>
                    <p className="mt-0.5 text-sm text-[#6B776F]">
                      {tanggalSingkat(t.tanggal)} · {t.mulai}–{t.selesai} WITA
                    </p>
                    <p className="mt-0.5 text-xs text-[#6B776F]">
                      Berlaku sampai <b className="text-[#14201A]">{masaBerlaku(t.berlaku_sampai)}</b>
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#0f6e56]">
                    <span className="h-2 w-2 rounded-full bg-[#0f6e56]" aria-hidden="true" /> Aktif
                  </span>
                </div>

                <label className="mt-3 block text-xs font-semibold text-[#6B776F]" htmlFor={`tautan-${t.id}`}>
                  Tautan perangkat
                </label>
                <input
                  id={`tautan-${t.id}`}
                  readOnly
                  value={t.link}
                  onFocus={(e) => e.target.select()}
                  className="mt-1 h-11 w-full rounded-full border-0 bg-[#F3F2ED] px-4 text-xs text-[#14201A] outline-none"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    data-testid={PRESENSI.bukaTautan}
                    href={t.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0f6e56] px-4 text-sm font-semibold text-white hover:bg-[#0B5A45]"
                  >
                    <ExternalLink size={16} /> Buka perangkat
                  </a>
                  <button
                    type="button"
                    data-testid={PRESENSI.salinTautan}
                    onClick={() => salin(t.link)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#DDDCD5] bg-white px-4 text-sm font-semibold text-[#14201A] hover:border-[#0f6e56]"
                  >
                    <Copy size={16} /> Salin tautan
                  </button>
                  <button
                    type="button"
                    data-testid={PRESENSI.cabut}
                    onClick={() => setCabutFor(t)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#F3D6D3] bg-white px-4 text-sm font-semibold text-[#A32A2A] hover:bg-[#FBE5E3]"
                  >
                    <Link2Off size={16} /> Cabut presensi
                  </button>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#6B776F]">
                  Siapa pun yang memegang tautan ini bisa mencatat kehadiran untuk kegiatan ini saja.
                  Tekan Cabut presensi kalau sudah selesai atau tautan bocor.
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Konfirmasi cabut */}
      {cabutFor && (
        <ConfirmDialog
          title="Cabut tautan presensi?"
          description="Perangkat yang memakai tautan ini langsung tidak bisa mencatat kehadiran lagi."
          confirmLabel="Cabut tautan"
          danger
          testid={PRESENSI.cabutConfirm}
          onClose={() => setCabutFor(null)}
          onConfirm={cabut}
        />
      )}
    </div>
  );
}
