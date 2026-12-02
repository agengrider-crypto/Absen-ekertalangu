// Formulir kecil "Absen cepat" / "Absen sebelumnya" (dipakai halaman Tambah Kegiatan).
// Desktop = modal di tengah, HP = panel naik dari bawah (komponen Modal bersama).
// Hanya mengisi nilai default lalu memanggil endpoint simpan yang sudah ada.
import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Users, ArrowRight, Zap, History } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import PesertaPicker from "@/components/PesertaPicker";
import Modal from "@/components/Modal";
import { KEGIATAN_TYPES, nowWita, safeEndTime } from "./kegiatanUtils";

const fld = "w-full h-12 px-3.5 rounded-xl border border-[#8A948D] text-[15px] outline-none focus:border-[#14633F] bg-white transition-colors";
const lbl = "block text-[13px] font-semibold text-[#14201A] mb-1.5";

/** Selisih menit antara dua jam "HH:MM". */
function selisihMenit(mulai, selesai) {
  const [h1, m1] = String(mulai || "00:00").split(":").map(Number);
  const [h2, m2] = String(selesai || "00:00").split(":").map(Number);
  return h2 * 60 + m2 - (h1 * 60 + m1);
}

/** "3 jam", "1,5 jam", "45 menit". */
function labelDurasi(menit) {
  if (menit <= 0) return "0 menit";
  if (menit < 60) return `${menit} menit`;
  return `${String(menit / 60).replace(".", ",")} jam`;
}

/** Saran nama kegiatan: maksimal 5 nama terakhir tanpa duplikat. */
function saranNamaDari(items) {
  const found = new Map();
  (items || []).forEach((k) => {
    const nama = String(k?.name || "").trim();
    if (!nama) return;
    const key = nama.toLowerCase();
    if (found.has(key)) return;
    found.set(key, { nama });
  });
  return Array.from(found.values()).slice(0, 5);
}

/**
 * @param {object} source  kegiatan sumber salinan (opsional)
 * @param {"cepat"|"sebelumnya"} mode  jalur cepat: absen sekarang / kegiatan lampau
 * @param {Array} suggestions  daftar kegiatan tersimpan untuk saran nama
 * @param {function} onClose
 * @param {function} onFullForm  buka formulir lengkap dengan nilai awal
 */
export default function KegiatanQuickAddModal({
  source = null, mode = "cepat", initialDate = null, suggestions = [],
  onClose, onFullForm, onOpenKegiatan,
}) {
  const susulan = mode === "sebelumnya";
  const now = useMemo(() => nowWita(), []);
  const [name, setName] = useState("");
  const [type, setType] = useState(source?.type || "rutin");
  const [date, setDate] = useState(initialDate || now.date);
  const [startTime, setStartTime] = useState(source?.start_time || now.time);
  const [endTime, setEndTime] = useState(source?.end_time || safeEndTime(now.time));
  const [jamTerbuka, setJamTerbuka] = useState(false);
  const [pickMode, setPickMode] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [totalPeserta, setTotalPeserta] = useState(null);
  const [saving, setSaving] = useState(false);
  // Saran nama kegiatan.
  const [saranAktif, setSaranAktif] = useState(false);
  const [saranIndeks, setSaranIndeks] = useState(-1);
  const saranRef = useRef(null);

  const saranNama = useMemo(() => saranNamaDari(suggestions), [suggestions]);
  const saranTerbuka = saranAktif && saranNama.length > 0;

  useEffect(() => {
    api.get("/admin/users")
      .then(({ data }) => setTotalPeserta((data || []).filter((u) => (u.roles || []).includes("peserta")).length))
      .catch(() => setTotalPeserta(null));
  }, []);

  // "Sekarang" selalu memakai jam WITA saat ini.
  useEffect(() => {
    if (!susulan && !initialDate) {
      setDate(now.date);
      setStartTime(now.time);
      setEndTime(safeEndTime(now.time));
    }
  }, [susulan, now, initialDate]);

  // Tutup daftar saran saat mengetuk di luar.
  useEffect(() => {
    if (!saranTerbuka) return undefined;
    const onDown = (e) => {
      if (saranRef.current && !saranRef.current.contains(e.target)) setSaranAktif(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [saranTerbuka]);

  const pilihSaran = (s) => {
    setName(s.nama);
    setSaranAktif(false);
    setSaranIndeks(-1);
  };

  const onNamaKeyDown = (e) => {
    if (!saranTerbuka) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSaranIndeks((i) => (i + 1) % saranNama.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSaranIndeks((i) => (i <= 0 ? saranNama.length - 1 : i - 1));
    } else if (e.key === "Enter" && saranIndeks >= 0) {
      e.preventDefault();
      pilihSaran(saranNama[saranIndeks]);
    } else if (e.key === "Escape") {
      setSaranAktif(false);
    }
  };

  const pesertaLabel = pickMode
    ? `${participants.length} peserta dipilih`
    : `Semua peserta${totalPeserta === null ? "" : ` (${totalPeserta})`}`;

  const durasi = selisihMenit(startTime, endTime);

  const initialForFullForm = () => ({
    name: name.trim(),
    type,
    audience: "publik",
    date,
    start_time: startTime,
    end_time: endTime,
    participant_ids: pickMode ? participants : [],
    susulan,
    multi: false,
  });

  const submit = async () => {
    if (saving) return;
    if (!name.trim()) {
      toast.error("Nama kegiatan wajib diisi.");
      return;
    }
    if (pickMode && participants.length === 0) {
      toast.error("Pilih minimal satu peserta atau kembalikan ke semua peserta.");
      return;
    }
    if (!date) {
      toast.error("Tanggal kegiatan wajib diisi.");
      return;
    }
    if (endTime <= startTime) {
      toast.error("Jam selesai harus setelah jam mulai pada hari yang sama.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post("/admin/kegiatan", {
        name: name.trim(),
        type,
        audience: "publik",
        date,
        start_time: startTime,
        end_time: endTime,
        recurring: false,
        recurring_months: null,
        participant_ids: pickMode ? participants : [],
        attendance_participant_ids: null,
        sessions: [],
        susulan,
      });
      const created = Array.isArray(data) ? data : [data];
      toast.success(susulan ? "Kegiatan susulan dibuat." : "Absen dimulai.");
      onClose?.();
      if (created[0]?.id) onOpenKegiatan?.(created[0].id);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={susulan ? "Absen sebelumnya" : "Absen cepat"}
      subtitle={susulan
        ? "Catat kegiatan yang sudah lewat, lalu isi absennya menyusul."
        : "Mulai absen sekarang tanpa mengisi form lengkap."}
      testid={susulan ? "modal-absen-sebelumnya" : "modal-absen-cepat"}
      maxWidth={520}
      footer={(
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="quick-add-cancel"
              onClick={onClose}
              className="h-12 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:border-[#14633F]"
            >
              Batal
            </button>
            <button
              type="button"
              data-testid="quick-add-submit"
              onClick={submit}
              disabled={saving}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0B6B52] font-semibold text-white hover:brightness-110 disabled:opacity-60"
            >
              {saving ? <Loader2 size={17} className="animate-spin" /> : susulan ? <History size={17} /> : <Zap size={17} />}
              {susulan ? "Simpan & isi absen" : "Mulai absen sekarang"}
            </button>
          </div>
          <button
            type="button"
            data-testid="quick-add-full-form"
            onClick={() => onFullForm?.(initialForFullForm())}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-[#0E4E31] hover:bg-[#F6F4EE]"
          >
            Atur lengkap <ArrowRight size={15} />
          </button>
        </div>
      )}
    >
      <div className="space-y-3.5">
        <div className="relative" ref={saranRef}>
          <label className={lbl} htmlFor="quick-add-name">Nama kegiatan</label>
          <input
            id="quick-add-name"
            data-testid="quick-add-name"
            value={name}
            onChange={(e) => { setName(e.target.value); setSaranAktif(true); }}
            onFocus={() => setSaranAktif(true)}
            onKeyDown={onNamaKeyDown}
            placeholder="Pilih atau ketik"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={saranTerbuka}
            aria-controls="quick-add-nama-saran"
            className={fld}
            autoFocus
          />
          {saranTerbuka && (
            <ul id="quick-add-nama-saran" role="listbox" data-testid="quick-add-nama-saran"
              className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-[#E7E3D8] bg-white p-1 shadow-lg">
              {saranNama.map((s, i) => (
                <li key={`${s.nama}-${i}`} role="option" aria-selected={i === saranIndeks}>
                  <button type="button" data-testid={`quick-add-nama-saran-${i}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pilihSaran(s)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm ${
                      i === saranIndeks ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#14201A] hover:bg-[#F6F4EE]"
                    }`}>
                    <History size={14} className="shrink-0 text-[#5F6B63]" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{s.nama}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <span className={lbl}>Jenis</span>
          <div role="group" aria-label="Jenis kegiatan" className="grid grid-cols-2 gap-2" data-testid="quick-add-type">
            {KEGIATAN_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                data-testid={`quick-add-type-${t.value}`}
                aria-pressed={type === t.value}
                onClick={() => setType(t.value)}
                className={`min-h-11 rounded-xl border-2 px-2 text-sm font-semibold transition-colors ${
                  type === t.value
                    ? "border-[#14633F] bg-[#14633F] text-white"
                    : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {susulan && (
          <div>
            <label className={lbl} htmlFor="quick-add-date">Tanggal</label>
            <input
              id="quick-add-date"
              data-testid="quick-add-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={fld}
            />
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[#14201A]">Peserta</span>
            <button
              type="button"
              data-testid="quick-add-pick-toggle"
              onClick={() => setPickMode((v) => !v)}
              className="min-h-11 text-xs font-semibold text-[#0E4E31] underline"
            >
              {pickMode ? "Pakai semua peserta" : "Ubah"}
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] px-3 py-2.5 text-sm font-semibold text-[#14201A]">
            <Users size={16} className="shrink-0 text-[#0E4E31]" /> {pesertaLabel}
          </div>
          {pickMode && (
            <div className="mt-2">
              <PesertaPicker value={participants} onChange={setParticipants} testid="quick-add-peserta" />
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-[#14201A]" data-testid="quick-add-waktu-ringkas">
              {susulan
                ? `${startTime}-${endTime} (${labelDurasi(durasi)})`
                : `Mulai sekarang, selesai ${endTime} (${labelDurasi(durasi)})`}
            </p>
            <button
              type="button"
              data-testid="quick-add-waktu-toggle"
              onClick={() => setJamTerbuka((v) => !v)}
              className="min-h-11 shrink-0 text-xs font-semibold text-[#0E4E31] underline"
            >
              {jamTerbuka ? "Tutup" : "Ubah"}
            </button>
          </div>
          {jamTerbuka && (
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <div>
                <label className={lbl} htmlFor="quick-add-start">Jam mulai</label>
                <input id="quick-add-start" data-testid="quick-add-start" type="time" value={startTime}
                  onChange={(e) => setStartTime(e.target.value)} className={fld} />
              </div>
              <div>
                <label className={lbl} htmlFor="quick-add-end">Jam selesai</label>
                <input id="quick-add-end" data-testid="quick-add-end" type="time" value={endTime}
                  onChange={(e) => setEndTime(e.target.value)} className={fld} />
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
