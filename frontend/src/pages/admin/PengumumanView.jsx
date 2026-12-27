import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle, CalendarDays, Loader2, Megaphone,
  MoreHorizontal, Pin, Plus,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import { ANNOUNCEMENTS, CONFIRM_DIALOG } from "@/constants/testIds";

const ROLE_LABEL = { admin: "Administrator", pengurus: "Pengurus", peserta: "Peserta" };
const MAX_PINNED = 3;
const POPUP_DESTINATIONS = [
  ["beranda", "Beranda"],
  ["kegiatan", "Kegiatan"],
];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
  "Agustus", "September", "Oktober", "November", "Desember"];
const inputClass = "h-11 w-full min-w-0 rounded-xl border border-[#8A948D] bg-white px-3 text-base text-[#14201A] outline-none focus:border-[#14633F]";

function todayYmd() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function tglIndo(value) {
  if (!value) return "";
  const parts = String(value).slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return String(value);
  return `${parts[2]} ${MONTHS[parts[1] - 1]} ${parts[0]}`;
}

function hariTanggal(value) {
  if (!value) return "";
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime())
    ? tglIndo(value)
    : new Intl.DateTimeFormat("id-ID", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    }).format(date);
}

function namaKegiatan(kegiatan) {
  return kegiatan?.base_name || kegiatan?.name || "";
}

function template(kegiatan, kind) {
  const name = namaKegiatan(kegiatan);
  if (!kegiatan || !name) return { title: "", body: "" };
  const date = hariTanggal(kegiatan.date);
  const time = [kegiatan.start_time, kegiatan.end_time].filter(Boolean).join("–");
  const place = kegiatan.location || "";
  const teacher = kegiatan.teacher || "";

  if (kind === "lainnya") return { title: "", body: "" };
  if (kind === "pengingat") {
    return {
      title: `Pengingat: ${name} hari ini`,
      body: [
        "Assalamu'alaikum warahmatullahi wabarakatuh",
        "",
        `Mengingatkan kembali kegiatan ${name}${date ? ` pada ${date}` : ""}`,
        time ? `pukul ${time} WITA${place ? ` di ${place}` : ""}.` : place ? `di ${place}.` : ".",
        "",
        "Jangan lupa membawa HP untuk absen QR. Jazakumullahu khoiro.",
      ].join("\n"),
    };
  }
  if (kind === "perubahan") {
    return {
      title: `Perubahan jadwal ${name}`,
      body: [
        "Assalamu'alaikum warahmatullahi wabarakatuh",
        "",
        `Mohon perhatian, ada perubahan pada kegiatan ${name}:`,
        `• Jadwal semula: ${[date, time && `${time} WITA`, place].filter(Boolean).join(", ")}`,
        "• Jadwal baru: (tulis di sini)",
        "• Alasan: (tulis di sini)",
        "",
        "Mohon dimaklumi. Jazakumullahu khoiro.",
      ].join("\n"),
    };
  }

  const details = [
    `📌 Kegiatan: ${name}`,
    date && `🗓️ Tanggal: ${date}`,
    time && `⏰ Waktu: ${time} WITA`,
    place && `📍 Tempat: ${place}`,
    teacher && `👤 Pengajar: ${teacher}`,
  ].filter(Boolean);
  return {
    title: `Undangan ${name}`,
    body: [
      "Assalamu'alaikum warahmatullahi wabarakatuh",
      "",
      "Bismillah, dengan ini kami mengundang peserta untuk menghadiri:",
      ...details,
      "",
      "Mohon hadir tepat waktu. Jazakumullahu khoiro.",
    ].join("\n"),
  };
}

function SwitchRow({ title, description, checked, onChange, testid, disabled = false }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-[#14201A]">{title}</div>
        {description && <p className="mt-0.5 text-xs leading-snug text-[#5F6B63]">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        data-testid={testid}
        onClick={() => onChange(!checked)}
        disabled={disabled}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-150 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60 ${checked ? "bg-[#14633F]" : "bg-[#B8BDB9]"}`}
      >
        <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 motion-reduce:transition-none ${checked ? "translate-x-6" : ""}`} />
      </button>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="text-sm font-semibold text-[#14201A]">{label}</span>
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

const TYPES = [
  ["undangan", "Undangan"],
  ["pengingat", "Pengingat hari-H"],
  ["perubahan", "Perubahan jadwal"],
  ["lainnya", "Lainnya"],
];

export function FormModal({
  initial,
  kegiatanOptions = [],
  pinnedCount = 0,
  selectedKegiatanId = "",
  fromActivity = false,
  onClose,
  onDone,
}) {
  const editing = Boolean(initial);
  const initialActivityId = initial?.kegiatan_id || selectedKegiatanId || "";
  const currentActivity = kegiatanOptions.find((item) => item.id === initialActivityId);
  const initialMessage = !initial && currentActivity ? template(currentActivity, "undangan") : null;
  const [form, setForm] = useState({
    title: initial?.title || initialMessage?.title || "",
    body: initial?.body_utama !== undefined ? initial.body_utama : initial?.body || initialMessage?.body || "",
    kegiatan_id: initialActivityId,
    pengajar: initial?.pengajar || currentActivity?.teacher || "",
    important: Boolean(initial?.important),
    pinned: Boolean(initial?.pinned),
    pin_roles: initial?.pin_roles?.length ? initial.pin_roles : ["peserta"],
    popup: initial?.popup ?? true,
    popup_mulai: initial?.popup_mulai || todayYmd(),
    popup_selesai: initial?.popup_selesai || "",
    popup_tombol_teks: initial?.popup_tombol_teks || "",
    popup_tombol_tujuan: initial?.popup_tombol_tujuan || "",
    popup_untuk: initial?.popup_untuk?.length ? initial.popup_untuk : ["semua"],
    catatan: initial?.catatan || "",
  });
  const [kind, setKind] = useState("undangan");
  const [manual, setManual] = useState(editing || !initialActivityId);
  const [otherOpen, setOtherOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [messageVisible, setMessageVisible] = useState(true);
  const closeRequestRef = useRef(null);
  const savedRef = useRef(false);
  const set = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  const activity = kegiatanOptions.find((item) => item.id === form.kegiatan_id);
  const pinLimitReached = !editing && !form.pinned && pinnedCount >= MAX_PINNED;
  const popupAudience = form.pinned ? form.pin_roles : form.popup_untuk;

  const applyType = (nextKind, nextActivity = activity) => {
    setKind(nextKind);
    setManual(nextKind === "lainnya");
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setMessageVisible(Boolean(reducedMotion));
    const text = template(nextActivity, nextKind);
    setForm((previous) => ({
      ...previous,
      title: text.title,
      body: text.body,
      pengajar: nextActivity?.teacher || "",
    }));
    if (!reducedMotion) window.setTimeout(() => setMessageVisible(true), 150);
  };

  const changeActivity = (id) => {
    const next = kegiatanOptions.find((item) => item.id === id);
    set("kegiatan_id", id);
    if (id) applyType("undangan", next);
    else setManual(true);
  };

  const togglePinRole = (role) => {
    set("pin_roles", form.pin_roles.includes(role)
      ? form.pin_roles.filter((item) => item !== role)
      : [...form.pin_roles, role]);
  };

  const setAudience = (audience) => set("popup_untuk", [audience]);

  const submit = async () => {
    if (!form.title.trim()) { toast.error("Judul wajib diisi."); return; }
    if (!form.body.trim()) { toast.error("Isi pengumuman wajib diisi."); return; }
    if (form.popup) {
      if (!form.popup_mulai) { toast.error("Tanggal mulai pop-up wajib diisi."); return; }
      if (form.popup_selesai && form.popup_selesai < form.popup_mulai) {
        toast.error("Tanggal selesai tidak boleh sebelum tanggal mulai.");
        return;
      }
      if (!popupAudience.length) { toast.error("Pilih penerima pop-up."); return; }
      if (!form.kegiatan_id && form.popup_tombol_teks.trim() && !form.popup_tombol_tujuan) {
        toast.error("Pilih halaman yang dibuka oleh tombol pop-up.");
        return;
      }
    }

    setSaving(true);
    const payload = {
      title: form.title.trim(),
      body: form.body.trim(),
      kegiatan_id: form.kegiatan_id || null,
      pengajar: activity
        ? activity.teacher || ""
        : form.kegiatan_id
          ? initial?.pengajar || ""
          : form.pengajar.trim(),
      important: form.important,
      pinned: form.pinned,
      pin_roles: form.pinned ? form.pin_roles : [],
      popup: form.popup,
      popup_mulai: form.popup ? form.popup_mulai : null,
      popup_selesai: form.popup && form.popup_selesai
        ? form.popup_selesai
        : (!initial?.popup ? initial?.popup_selesai || null : null),
      popup_tombol_teks: form.popup && !form.kegiatan_id ? form.popup_tombol_teks.trim() : "",
      popup_tombol_tujuan: form.popup && !form.kegiatan_id && form.popup_tombol_teks.trim()
        ? form.popup_tombol_tujuan
        : null,
      popup_untuk: form.popup ? popupAudience : [],
      catatan: form.catatan.trim(),
    };
    try {
      if (editing) await api.patch(`/staff/pengumuman/${initial.id}`, payload);
      else await api.post("/staff/pengumuman", payload);
      toast.success(editing ? "Pengumuman diperbarui." : "Pengumuman diterbitkan.");
      savedRef.current = true;
      closeRequestRef.current?.();
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    } finally {
      setSaving(false);
    }
  };

  const dateSubtitle = currentActivity
    ? `${namaKegiatan(currentActivity)} · ${hariTanggal(currentActivity.date)}`
    : initial?.kegiatan_name
      ? `${initial.kegiatan_name} · ${hariTanggal(initial.kegiatan_date)}`
      : "";

  return (
    <Modal
      onClose={() => (savedRef.current ? onDone() : onClose())}
      closeRequestRef={closeRequestRef}
      title={editing ? "Ubah pengumuman" : "Umumkan kegiatan"}
      subtitle={dateSubtitle}
      testid={ANNOUNCEMENTS.form}
      maxWidth={470}
      maxHeight="90vh"
      centerOnMobile
      closeDuration={150}
      overlayClassName="announcement-modal-overlay"
      bodyClassName="space-y-4 p-5"
      footer={(
        <div className="grid grid-cols-2 gap-3">
          <button type="button" data-testid={ANNOUNCEMENTS.cancel} onClick={() => closeRequestRef.current?.()} className="min-h-11 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:bg-[#F0EEE6]">
            Batal
          </button>
          <button
            type="button"
            data-testid={ANNOUNCEMENTS.submit}
            onClick={submit}
            disabled={saving}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#14633F] px-3 font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60"
          >
            {saving && <Loader2 className="animate-spin" size={17} />}
            {editing ? "Simpan" : "Terbitkan"}
          </button>
        </div>
      )}
    >
      {!fromActivity && (
        <FormField label="Kegiatan (opsional)">
          <select
            data-testid={ANNOUNCEMENTS.activity}
            value={form.kegiatan_id}
            onChange={(event) => changeActivity(event.target.value)}
            className={inputClass}
          >
            <option value="">Tanpa kegiatan</option>
            {initial?.kegiatan_id && !kegiatanOptions.some((item) => item.id === initial.kegiatan_id) && (
              <option value={initial.kegiatan_id}>{initial.kegiatan_name || "Kegiatan tidak tersedia"}</option>
            )}
            {kegiatanOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {tglIndo(item.date)} · {namaKegiatan(item)}{item.session_label ? ` (${item.session_label})` : ""}
              </option>
            ))}
          </select>
        </FormField>
      )}

      {form.kegiatan_id && (
        <section>
          <div className="mb-2 text-sm font-semibold text-[#14201A]">Jenis pengumuman</div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Jenis pengumuman">
            {TYPES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                data-testid={`${ANNOUNCEMENTS.typePrefix}-${value}`}
                aria-pressed={kind === value}
                onClick={() => applyType(value)}
                className={`min-h-10 rounded-xl border px-3 text-sm font-semibold transition-colors ${kind === value ? "border-[#14633F] bg-[#14633F] text-white" : "border-[#D9D4C5] bg-white text-[#36433B] hover:border-[#14633F]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#14201A]">Pesan</span>
          {form.kegiatan_id && !manual && (
            <button type="button" data-testid={ANNOUNCEMENTS.editText} onClick={() => setManual(true)} className="min-h-8 shrink-0 text-sm font-semibold text-[#14633F] hover:underline">
              Ubah teks
            </button>
          )}
        </div>
        {manual ? (
          <div key="manual" className="announcement-message-edit space-y-3">
            <FormField label="Judul">
              <input data-testid={ANNOUNCEMENTS.title} value={form.title} onChange={(event) => set("title", event.target.value)} className={inputClass} />
            </FormField>
            <FormField label="Isi">
              <textarea data-testid={ANNOUNCEMENTS.body} value={form.body} onChange={(event) => set("body", event.target.value)} rows={6} className="min-h-32 w-full resize-y rounded-xl border border-[#8A948D] px-3 py-2.5 text-base leading-relaxed text-[#14201A] outline-none focus:border-[#14633F]" />
            </FormField>
          </div>
        ) : (
          <div key={kind} className={`announcement-message-preview rounded-xl border border-dashed border-[#B8BDB9] bg-[#F8F8F5] p-3 ${messageVisible ? "" : "opacity-0"}`}>
            <div className="break-words font-semibold text-[#14201A]">{form.title}</div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#36433B]">{form.body}</p>
          </div>
        )}
        {form.kegiatan_id && !manual && <p className="mt-1.5 text-xs text-[#5F6B63]">Terisi otomatis dari data kegiatan.</p>}
      </section>

      <SwitchRow
        title="Tampilkan sebagai pop-up"
        description="Muncul sekali untuk tiap penerima saat membuka aplikasi."
        checked={form.popup}
        onChange={(checked) => set("popup", checked)}
        testid={ANNOUNCEMENTS.popupSwitch}
      />

      <section className="overflow-hidden">
        <button
          type="button"
          aria-expanded={otherOpen}
          data-testid={ANNOUNCEMENTS.settingsToggle}
          onClick={() => setOtherOpen((open) => !open)}
          className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
        >
          <span>
            <span className="block text-sm font-semibold text-[#14633F]">Pengaturan lain</span>
            <span className="mt-0.5 block text-xs text-[#737C76]">Penting, catatan, pin, penerima, waktu tampil</span>
          </span>
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xl text-[#14633F] transition-transform duration-200 motion-reduce:transition-none ${otherOpen ? "rotate-180" : ""}`}>
            {otherOpen ? "−" : "+"}
          </span>
        </button>
        <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${otherOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="min-h-0 overflow-hidden">
            <div className="mt-2 space-y-4 rounded-xl border border-[#EEE8D8] bg-[#FCFAF3] p-3">
              <SwitchRow
                title="Tandai penting"
                description="Label merah di daftar dan pop-up."
                checked={form.important}
                onChange={(checked) => set("important", checked)}
                testid={ANNOUNCEMENTS.importantSwitch}
              />
              <FormField label="Catatan tambahan">
                <textarea
                  data-testid={ANNOUNCEMENTS.note}
                  value={form.catatan}
                  onChange={(event) => set("catatan", event.target.value)}
                  rows={2}
                  placeholder="Ditambahkan di akhir isi pesan"
                  className="w-full resize-y rounded-xl border border-[#8A948D] bg-white px-3 py-2 text-base outline-none focus:border-[#14633F]"
                />
              </FormField>
              <SwitchRow
                title="Pin di dashboard"
                description={pinLimitReached ? `Maksimal ${MAX_PINNED} pengumuman dapat dipin.` : ""}
                checked={form.pinned}
                onChange={(checked) => set("pinned", checked)}
                testid={ANNOUNCEMENTS.pinSwitch}
                disabled={pinLimitReached}
              />
              {form.pinned && (
                <div className="flex flex-wrap gap-2">
                  {["admin", "pengurus", "peserta"].map((role) => (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={form.pin_roles.includes(role)}
                      data-testid={`${ANNOUNCEMENTS.rolePrefix}-${role}`}
                      onClick={() => togglePinRole(role)}
                      className={`min-h-9 rounded-lg border px-3 text-sm font-semibold ${form.pin_roles.includes(role) ? "border-[#14633F] bg-[#14633F] text-white" : "border-[#D9D4C5] bg-white text-[#5F6B63]"}`}
                    >
                      {ROLE_LABEL[role]}
                    </button>
                  ))}
                </div>
              )}
              {!form.kegiatan_id && (
                <FormField label="Pengajar">
                  <input data-testid={ANNOUNCEMENTS.teacher} value={form.pengajar} onChange={(event) => set("pengajar", event.target.value)} className={inputClass} />
                </FormField>
              )}
              {form.popup && (
                <>
                  {!form.kegiatan_id && (
                    <>
                      <FormField label="Teks tombol (opsional)">
                        <input data-testid={ANNOUNCEMENTS.popupButtonText} value={form.popup_tombol_teks} onChange={(event) => set("popup_tombol_teks", event.target.value)} className={inputClass} />
                      </FormField>
                      <FormField label="Tombol membuka">
                        <select data-testid={ANNOUNCEMENTS.popupDestination} value={form.popup_tombol_tujuan} onChange={(event) => set("popup_tombol_tujuan", event.target.value)} className={inputClass}>
                          <option value="">Pilih halaman</option>
                          {POPUP_DESTINATIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                      </FormField>
                    </>
                  )}
                  <div>
                    <div className="mb-2 text-sm font-semibold text-[#14201A]">Penerima</div>
                    {form.pinned ? (
                      <p className="text-xs leading-relaxed text-[#5F6B63]">Mengikuti peran yang dipilih pada pengaturan pin.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {["semua", "peserta", "pengurus"].map((audience) => (
                          <button
                            key={audience}
                            type="button"
                            aria-pressed={form.popup_untuk.includes(audience)}
                            data-testid={`${ANNOUNCEMENTS.popupAudiencePrefix}-${audience}`}
                            onClick={() => setAudience(audience)}
                            className={`min-h-9 rounded-lg border px-3 text-sm font-semibold ${form.popup_untuk.includes(audience) ? "border-[#14633F] bg-[#14633F] text-white" : "border-[#D9D4C5] bg-white text-[#5F6B63]"}`}
                          >
                            {audience === "semua" ? "Semua" : ROLE_LABEL[audience]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField label="Mulai tampil">
                      <input data-testid={ANNOUNCEMENTS.popupStart} type="date" value={form.popup_mulai} onChange={(event) => set("popup_mulai", event.target.value)} className={inputClass} />
                    </FormField>
                    <FormField label="Selesai tampil (opsional)">
                      <input data-testid={ANNOUNCEMENTS.popupEnd} type="date" value={form.popup_selesai} onChange={(event) => set("popup_selesai", event.target.value)} className={inputClass} />
                    </FormField>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </Modal>
  );
}

function penerimaLabel(item) {
  const roles = item.pinned ? item.pin_roles : item.popup_untuk;
  if (!roles?.length || roles.includes("semua")) return "Semua";
  return roles.map((role) => ROLE_LABEL[role] || role).join(", ");
}

function popupStatus(item) {
  if (item.arsip) return null;
  const today = todayYmd();
  if (!item.popup) return item.popup_selesai ? "selesai" : null;
  if (item.popup_selesai && String(item.popup_selesai).slice(0, 10) < today) return "selesai";
  if (item.popup_mulai && item.popup_mulai > today) return "terjadwal";
  if (!item.popup_selesai && item.kegiatan_date) {
    const now = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Makassar",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).format(new Date());
    if (`${item.kegiatan_date} ${item.kegiatan_end_time || "23:59"}` < now) return "selesai";
  }
  return "aktif";
}

export default function PengumumanView({ autoCreate = false }) {
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [kegiatanOptions, setKegiatanOptions] = useState([]);
  const [formState, setFormState] = useState(
    autoCreate ? { initial: null, selectedKegiatanId: "", fromActivity: false } : null,
  );
  const [filter, setFilter] = useState("semua");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exitingIds, setExitingIds] = useState([]);
  const [updatedIds, setUpdatedIds] = useState([]);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const { data } = await api.get("/staff/pengumuman");
      setItems(data);
    } catch (error) {
      setItems([]);
      setLoadError(true);
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    }
  }, []);

  useEffect(() => {
    load();
    api.get("/admin/kegiatan")
      .then(({ data }) => setKegiatanOptions(data || []))
      .catch((error) => toast.error(formatApiErrorDetail(error.response?.data?.detail)));
  }, [load]);

  const pinnedCount = (items || []).filter((item) => item.pinned).length;
  const counts = useMemo(() => ({
    semua: (items || []).filter((item) => !item.arsip).length,
    popup: (items || []).filter((item) => !item.arsip && popupStatus(item) === "aktif").length,
    penting: (items || []).filter((item) => !item.arsip && item.important).length,
    arsip: (items || []).filter((item) => item.arsip).length,
  }), [items]);
  const visibleItems = useMemo(() => (items || []).filter((item) => {
    if (filter === "arsip") return item.arsip;
    if (item.arsip) return false;
    if (filter === "popup") return popupStatus(item) === "aktif";
    if (filter === "penting") return item.important;
    return true;
  }), [filter, items]);

  // Daftar panjang dirender bertahap agar scroll tetap lancar.
  const [visibleCount, setVisibleCount] = useState(30);
  useEffect(() => { setVisibleCount(30); }, [filter]);
  const itemsTampil = useMemo(() => visibleItems.slice(0, visibleCount), [visibleItems, visibleCount]);
  const sisaItems = visibleItems.length - itemsTampil.length;

  const animateOut = async (id) => {
    setExitingIds((current) => [...current, id]);
    const delay = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 200;
    await new Promise((resolve) => window.setTimeout(resolve, delay));
    setExitingIds((current) => current.filter((entry) => entry !== id));
  };

  const updateItem = async (item, updates, animate = false) => {
    try {
      await api.patch(`/staff/pengumuman/${item.id}`, updates);
      if (animate) await animateOut(item.id);
      await load();
      if (!animate) {
        setUpdatedIds((current) => [...current.filter((id) => id !== item.id), item.id]);
        const delay = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 200;
        window.setTimeout(() => {
          setUpdatedIds((current) => current.filter((id) => id !== item.id));
        }, delay);
      }
      if (Object.prototype.hasOwnProperty.call(updates, "arsip")) {
        toast.success(updates.arsip ? "Pengumuman diarsipkan." : "Pengumuman dikeluarkan dari arsip.");
      } else if (updates.popup === false) {
        toast.success("Pop-up dihentikan.");
      }
      return true;
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
      return false;
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return false;
    try {
      await api.delete(`/staff/pengumuman/${deleteTarget.id}`);
      await animateOut(deleteTarget.id);
      await load();
      toast.success("Pengumuman dihapus.");
      return true;
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
      return false;
    }
  };

  const tabs = [
    ["semua", "Semua"],
    ["popup", "Pop-up aktif"],
    ["penting", "Penting"],
    ["arsip", "Arsip"],
  ];

  return (
    <div className="min-w-0">
      <div className="mb-5 flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold text-[#14201A]">Pengumuman</h1>
        <button
          type="button"
          data-testid={ANNOUNCEMENTS.addButton}
          onClick={() => setFormState({ initial: null, selectedKegiatanId: "", fromActivity: false })}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]"
        >
          <Plus size={18} /> Pengumuman baru
        </button>
      </div>

      <div className="mb-4 flex max-w-full flex-wrap gap-2" role="group" aria-label="Saring pengumuman">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            data-testid={`${ANNOUNCEMENTS.filterPrefix}-${value}`}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${filter === value ? "border-[#14633F] bg-[#14633F] text-white" : "border-[#D9D4C5] bg-white text-[#36433B]"}`}
          >
            {label} <span className="ml-1 text-xs opacity-80">{counts[value]}</span>
          </button>
        ))}
      </div>

      {items === null ? (
        <div className="flex justify-center p-16"><Loader2 className="animate-spin text-[#0E4E31]" size={30} /></div>
      ) : loadError ? (
        <div className="rounded-2xl border border-[#E7E3D8] bg-white p-8 text-center">
          <p className="text-sm text-[#5F6B63]">Daftar pengumuman gagal dimuat.</p>
          <button type="button" data-testid={ANNOUNCEMENTS.reload} onClick={load} className="mt-3 min-h-11 rounded-xl bg-[#14633F] px-4 font-semibold text-white">Coba lagi</button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E3D8] bg-white p-10 text-center text-[#5F6B63]">
          <Megaphone className="mx-auto mb-2 text-[#5F6B63]" size={32} />
          {filter === "arsip" ? "Belum ada pengumuman yang diarsipkan." : "Belum ada pengumuman."}
        </div>
      ) : (
        <div className="grid min-w-0 gap-3">
          {itemsTampil.map((item) => {
            const status = popupStatus(item);
            return (
              <article
                key={item.id}
                data-testid={`${ANNOUNCEMENTS.cardPrefix}-${item.id}`}
                className={`announcement-card min-w-0 rounded-[14px] border border-[#E7E3D8] bg-white p-4 ${exitingIds.includes(item.id) ? "announcement-card-exit" : updatedIds.includes(item.id) ? "announcement-card-update" : ""}`}
              >
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      {status === "aktif" && <span className="rounded-full bg-[#E3F3EA] px-2 py-0.5 text-[11px] font-semibold text-[#0E4E31]">Pop-up aktif</span>}
                      {(status === "selesai" || status === "terjadwal") && <span className="rounded-full bg-[#F0EEE6] px-2 py-0.5 text-[11px] font-semibold text-[#5F6B63]">{status === "selesai" ? "Pop-up selesai" : "Pop-up terjadwal"}</span>}
                      {item.important && <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE5E3] px-2 py-0.5 text-[11px] font-semibold text-[#A32A2A]"><AlertCircle size={12} /> Penting</span>}
                      {item.pinned && <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1D6] px-2 py-0.5 text-[11px] font-semibold text-[#6B4500]"><Pin size={11} /> Dipin di dashboard</span>}
                    </div>
                    <h2 className="break-words font-heading font-bold text-[#14201A]">{item.title}</h2>
                    <p className="mt-1 text-xs text-[#5F6B63]">
                      Diterbitkan {tglIndo(String(item.created_at || "").slice(0, 10)) || "—"} · untuk {penerimaLabel(item)}
                    </p>
                    {item.body && <p className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#5F6B63]">{item.body}</p>}
                    {item.kegiatan_name && (
                      <span className="mt-2 inline-flex max-w-full items-center gap-1 rounded-full bg-[#F3FAF5] px-2.5 py-1 text-xs font-semibold text-[#0E4E31]">
                        <CalendarDays size={13} className="shrink-0" />
                        <span className="truncate">{item.kegiatan_name}{item.kegiatan_date ? ` · ${hariTanggal(item.kegiatan_date)}` : ""}</span>
                      </span>
                    )}
                  </div>
                  <details className="group relative shrink-0 self-end sm:self-start">
                    <summary
                      aria-label={`Menu pengumuman ${item.title}`}
                      data-testid={`${ANNOUNCEMENTS.menuPrefix}-${item.id}`}
                      className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6] [&::-webkit-details-marker]:hidden"
                    >
                      <MoreHorizontal size={20} />
                    </summary>
                    <div className="absolute right-0 z-20 mt-1 min-w-48 rounded-xl border border-[#E7E3D8] bg-white p-1 shadow-xl">
                      <button type="button" data-testid={`${ANNOUNCEMENTS.menuEditPrefix}-${item.id}`} onClick={(event) => { event.currentTarget.closest("details")?.removeAttribute("open"); setFormState({ initial: item, selectedKegiatanId: "", fromActivity: false }); }} className="block min-h-10 w-full rounded-lg px-3 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE]">Ubah</button>
                      {status === "aktif" && (
                        <button type="button" data-testid={`${ANNOUNCEMENTS.menuStopPrefix}-${item.id}`} onClick={(event) => { event.currentTarget.closest("details")?.removeAttribute("open"); updateItem(item, { popup: false, popup_selesai: todayYmd() }, filter === "popup"); }} className="block min-h-10 w-full rounded-lg px-3 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE]">Hentikan pop-up</button>
                      )}
                      <button type="button" data-testid={`${ANNOUNCEMENTS.menuArchivePrefix}-${item.id}`} onClick={(event) => { event.currentTarget.closest("details")?.removeAttribute("open"); updateItem(item, { arsip: !item.arsip }, true); }} className="block min-h-10 w-full rounded-lg px-3 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE]">
                        {item.arsip ? "Keluarkan dari arsip" : "Arsipkan"}
                      </button>
                      <button type="button" data-testid={`${ANNOUNCEMENTS.menuDeletePrefix}-${item.id}`} onClick={(event) => { event.currentTarget.closest("details")?.removeAttribute("open"); setDeleteTarget(item); }} className="block min-h-10 w-full rounded-lg px-3 text-left text-sm font-semibold text-[#A32A2A] hover:bg-[#FBE5E3]">Hapus</button>
                    </div>
                  </details>
                </div>
              </article>
            );
          })}
          {sisaItems > 0 && (
            <button
              type="button"
              data-testid="pengumuman-muat-lagi"
              onClick={() => setVisibleCount((n) => n + 30)}
              className="min-h-11 rounded-xl border-2 border-[#E7E3D8] bg-white font-semibold text-[#0E4E31] hover:border-[#14633F] hover:bg-[#E3F3EA]"
            >
              Muat lagi ({sisaItems} pengumuman)
            </button>
          )}
        </div>
      )}

      {formState && (
        <FormModal
          initial={formState.initial}
          kegiatanOptions={kegiatanOptions}
          pinnedCount={pinnedCount}
          selectedKegiatanId={formState.selectedKegiatanId}
          fromActivity={formState.fromActivity}
          onClose={() => setFormState(null)}
          onDone={() => { setFormState(null); load(); }}
        />
      )}
      {deleteTarget && (
        <ConfirmDialog
          title="Hapus pengumuman?"
          description="Pengumuman ini akan dihapus dan tidak dapat dipulihkan."
          confirmLabel="Hapus pengumuman"
          danger
          testid={CONFIRM_DIALOG.announcementDelete}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
