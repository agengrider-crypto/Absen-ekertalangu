// Meja presensi — siapkan tautan perangkat untuk mencatat kehadiran satu kegiatan.
// Perangkat tidak perlu login; tautan bisa dicabut kapan saja.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MonitorSmartphone, Search, Loader2, CalendarDays, Clock, MapPin,
  ExternalLink, Copy, Link2Off, CheckCircle2, AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PRESENSI } from "@/constants/testIds";
import { tanggalSingkat, hhmm } from "./kegiatanUtils";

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
  const [durasi, setDurasi] = useState("selesai");
  const [buka, setBuka] = useState(false);
  const [tautan, setTautan] = useState([]);
  const [memuatTautan, setMemuatTautan] = useState(true);
  const [cabutFor, setCabutFor] = useState(null);
  const [cabutBusy, setCabutBusy] = useState(false);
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

  // Kegiatan yang sudah dipilih dari Detail Kegiatan.
  const onHandledRef = useRef(onInitialHandled);
  useEffect(() => { onHandledRef.current = onInitialHandled; }, [onInitialHandled]);

  useEffect(() => {
    if (!initialKegiatanId) {
      // Reset agar kegiatan yang sama bisa dipilih lagi dari Detail Kegiatan.
      handledInitial.current = null;
      return;
    }
    if (handledInitial.current === initialKegiatanId) return;
    handledInitial.current = initialKegiatanId;
    api.get(`/admin/kegiatan/${initialKegiatanId}`)
      .then(({ data }) => setPilih({
        id: data.id, name: data.name, date: data.date,
        start_time: data.start_time, end_time: data.end_time,
        location: data.location, status: data.status,
      }))
      .catch(() => toast.error("Kegiatan tidak ditemukan."))
      .finally(() => onHandledRef.current?.());
  }, [initialKegiatanId]);

  const bukaPerangkat = async () => {
    if (!pilih) { toast.error("Pilih kegiatan dulu."); return; }
    setBuka(true);
    // Buka tab kosong lebih dulu agar tidak diblokir pemblokir popup browser.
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
    if (!cabutFor) return;
    setCabutBusy(true);
    try {
      await api.post(`/staff/presensi/tautan/${cabutFor.id}/cabut`);
      setTautan((prev) => prev.filter((t) => t.id !== cabutFor.id));
      toast.success("Tautan presensi dicabut.");
      setCabutFor(null);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setCabutBusy(false); }
  };

  const daftar = useMemo(() => hasil || [], [hasil]);
  // Tautan aktif untuk kegiatan terpilih (bila ada, tombol tetap bisa dipakai
  // walau kegiatan baru saja ditutup).
  const tautanTerpilih = useMemo(
    () => (pilih ? tautan.find((t) => t.kegiatan_id === pilih.id) : null),
    [pilih, tautan],
  );
  const bisaBuka = Boolean(pilih) && (pilih.status === "open" || Boolean(tautanTerpilih));

  return (
    <div data-testid="meja-presensi-view">
      <div className="mb-4">
        <h1 className="font-heading text-2xl font-bold text-[#14201A] flex items-center gap-2">
          <MonitorSmartphone size={22} className="text-[#0E4E31]" /> Meja presensi
        </h1>
        <p className="text-[#5F6B63] text-sm mt-1 max-w-2xl leading-relaxed">
          Siapkan perangkat untuk mencatat kehadiran, misalnya laptop di pintu masuk atau HP penjaga.
          Perangkat tidak perlu login dan hanya bisa mencatat untuk satu kegiatan.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Langkah 1 — pilih kegiatan */}
        <section className="bg-white rounded-2xl border border-[#E7E3D8] p-4">
          <h2 className="font-heading font-bold text-[#14201A]">1. Pilih kegiatan</h2>
          <div className="relative mt-2">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
            <input
              data-testid={PRESENSI.search}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama kegiatan"
              maxLength={60}
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#14633F]"
            />
            {cari && (
              <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#0E4E31] motion-reduce:animate-none" />
            )}
          </div>

          <div className="mt-2 max-h-[46vh] overflow-y-auto rounded-xl border border-[#E7E3D8]">
            {hasil === null ? (
              <p className="flex items-center justify-center gap-2 p-6 text-sm text-[#5F6B63]">
                <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> Memuat kegiatan…
              </p>
            ) : daftar.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#5F6B63]">
                Tidak ada kegiatan yang cocok. Coba kata lain.
              </p>
            ) : (
              <ul className="divide-y divide-[#E7E3D8]">
                {daftar.map((k) => {
                  const on = pilih?.id === k.id;
                  return (
                    <li key={k.id}>
                      <button
                        type="button"
                        data-testid={`${PRESENSI.resultPrefix}-${k.id}`}
                        onClick={() => setPilih(k)}
                        aria-pressed={on}
                        className={`flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors ${
                          on ? "bg-[#E3F3EA]" : "hover:bg-[#F6F4EE]"
                        }`}
                      >
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                          on ? "border-[#14633F] bg-[#14633F] text-white" : "border-[#8A948D]"
                        }`}>
                          {on && <CheckCircle2 size={13} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-[#14201A]">
                            {k.base_name || k.name}
                            {k.session_label ? ` · ${k.session_label}` : ""}
                          </span>
                          <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[#5F6B63]">
                            <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {tanggalSingkat(k.date)}</span>
                            <span className="inline-flex items-center gap-1"><Clock size={12} /> {k.start_time}–{k.end_time}</span>
                            {k.location && <span className="inline-flex items-center gap-1"><MapPin size={12} /> {k.location}</span>}
                          </span>
                        </span>
                        {k.status !== "open" && (
                          <span className="shrink-0 rounded-full bg-[#F0EEE6] px-2 py-0.5 text-[11px] font-semibold text-[#5F6B63]">Selesai</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Langkah 2 — lama dipakai + tombol buka */}
        <section className="bg-white rounded-2xl border border-[#E7E3D8] p-4">
          <h2 className="font-heading font-bold text-[#14201A]">2. Lama dipakai</h2>
          <div className="mt-2 space-y-1.5">
            {DURASI.map((d) => {
              const on = durasi === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  data-testid={`${PRESENSI.durasiPrefix}-${d.key}`}
                  onClick={() => setDurasi(d.key)}
                  aria-pressed={on}
                  className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl border-2 px-3 text-left text-sm font-semibold transition-colors ${
                    on ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border-[#E7E3D8] text-[#14201A] hover:border-[#14633F]"
                  }`}
                >
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                    on ? "border-[#14633F]" : "border-[#8A948D]"
                  }`}>
                    {on && <span className="h-2 w-2 rounded-full bg-[#14633F]" />}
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
            className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-bold text-white hover:bg-[#0E4E31] disabled:opacity-50"
          >
            {buka ? <Loader2 size={17} className="animate-spin motion-reduce:animate-none" /> : <ExternalLink size={17} />}
            Buka perangkat
          </button>
          {!pilih ? (
            <p className="mt-2 text-xs text-[#5F6B63]">Pilih kegiatan dulu untuk membuka perangkat.</p>
          ) : !bisaBuka ? (
            <p className="mt-2 text-xs text-[#A32A2A]">
              Kegiatan ini sudah selesai. Pilih kegiatan yang masih berjalan.
            </p>
          ) : null}
        </section>
      </div>

      {/* Tautan aktif */}
      <section className="mt-4">
        <h2 className="mb-2 font-heading font-bold text-[#14201A]">
          Aktif {tautan.length > 0 && <span className="text-sm font-semibold text-[#5F6B63]">({tautan.length})</span>}
        </h2>
        {memuatTautan ? (
          <p className="flex items-center justify-center gap-2 rounded-2xl border border-[#E7E3D8] bg-white p-6 text-sm text-[#5F6B63]">
            <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> Memuat tautan…
          </p>
        ) : tautan.length === 0 ? (
          <p className="rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center text-sm text-[#5F6B63]">
            Belum ada tautan aktif. Pilih kegiatan lalu tekan “Buka perangkat”.
          </p>
        ) : (
          <div className="space-y-3">
            {tautan.map((t) => (
              <div key={t.id} data-testid={`${PRESENSI.aktifPrefix}-${t.id}`}
                className="rounded-2xl border border-[#E7E3D8] bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-heading font-bold text-[#14201A]">{t.kegiatan}</h3>
                    <p className="mt-0.5 text-sm text-[#5F6B63]">
                      {tanggalSingkat(t.tanggal)} · {t.mulai}–{t.selesai} WITA
                    </p>
                    <p className="mt-0.5 text-xs text-[#5F6B63]">
                      Berlaku sampai <b className="text-[#14201A]">{masaBerlaku(t.berlaku_sampai)}</b>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E3F3EA] px-2 py-0.5 text-[11px] font-bold text-[#0E4E31]">Aktif</span>
                </div>

                <label className="mt-3 block text-xs font-semibold text-[#5F6B63]" htmlFor={`tautan-${t.id}`}>
                  Tautan perangkat
                </label>
                <input
                  id={`tautan-${t.id}`}
                  readOnly
                  value={t.link}
                  onFocus={(e) => e.target.select()}
                  className="mt-1 h-11 w-full rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] px-3 text-xs text-[#14201A] outline-none"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    data-testid={PRESENSI.bukaTautan}
                    href={t.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-3.5 text-sm font-semibold text-white hover:bg-[#0E4E31]"
                  >
                    <ExternalLink size={16} /> Buka perangkat
                  </a>
                  <button
                    type="button"
                    data-testid={PRESENSI.salinTautan}
                    onClick={() => salin(t.link)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-[#E7E3D8] bg-white px-3.5 text-sm font-semibold text-[#14201A] hover:border-[#14633F]"
                  >
                    <Copy size={16} /> Salin tautan
                  </button>
                  <button
                    type="button"
                    data-testid={PRESENSI.cabut}
                    onClick={() => setCabutFor(t)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-[#FBE5E3] bg-white px-3.5 text-sm font-semibold text-[#A32A2A] hover:bg-[#FBE5E3]"
                  >
                    <Link2Off size={16} /> Cabut presensi
                  </button>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#5F6B63]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid={PRESENSI.cabutConfirm}>
          <button type="button" aria-label="Tutup" onClick={() => setCabutFor(null)}
            className="absolute inset-0 cursor-default bg-[rgba(17,17,17,0.55)]" />
          <div role="dialog" aria-modal="true" aria-labelledby="cabut-presensi-title"
            className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-[#A32A2A]">
              <AlertTriangle size={20} />
              <h2 id="cabut-presensi-title" className="font-heading font-bold">Cabut tautan presensi?</h2>
            </div>
            <p className="mt-2 text-sm text-[#5F6B63]">
              Perangkat yang memakai tautan ini langsung tidak bisa mencatat kehadiran lagi.
            </p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setCabutFor(null)}
                className="h-11 flex-1 rounded-xl border-2 border-[#E7E3D8] bg-white font-semibold text-[#14201A] hover:border-[#14633F]">
                Batal
              </button>
              <button type="button" onClick={cabut} disabled={cabutBusy}
                className="h-11 flex-1 rounded-xl bg-[#A32A2A] font-semibold text-white hover:bg-[#8C2323] disabled:opacity-60">
                {cabutBusy ? "Mencabut…" : "Ya, cabut"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
