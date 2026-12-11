import { useEffect, useState } from "react";
import {
  Plus, Loader2, Trash2, Pin, PinOff, AlertCircle, Pencil, Megaphone, LayoutTemplate,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import BarAksiMelayang from "@/components/BarAksiMelayang";
import { CONFIRM_DIALOG } from "@/constants/testIds";

const ROLE_LABEL = { admin: "Admin", pengurus: "Pengurus", peserta: "Peserta" };
const MAX_PINNED = 3;
const POPUP_DESTINATIONS = [
  ["beranda", "Beranda"],
  ["kegiatan", "Kegiatan"],
  ["pendaftaran-aktif", "Pendaftaran kegiatan"],
];

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
  "Agustus", "September", "Oktober", "November", "Desember"];

function tglIndo(ymd) {
  const p = String(ymd || "").slice(0, 10).split("-");
  if (p.length !== 3) return ymd || "-";
  return `${parseInt(p[2], 10)} ${BULAN[parseInt(p[1], 10) - 1]} ${p[0]}`;
}

function hariIni() {
  return new Date().toLocaleDateString("sv-SE");
}

/** Template pengumuman siap pakai berdasarkan kegiatan yang dipilih. */
const TEMPLATES = [
  {
    key: "undangan",
    label: "Undangan Kegiatan",
    build: (k) => ({
      title: k ? `Undangan ${k.base_name || k.name}` : "Undangan Pengajian",
      body: [
        "Assalamu'alaikum warahmatullahi wabarakatuh",
        "",
        "Bismillah, dengan ini kami mengundang peserta untuk menghadiri:",
        `📌 Kegiatan : ${k ? (k.base_name || k.name) : "-"}`,
        `🗓️ Tanggal  : ${k ? tglIndo(k.date) : "-"}`,
        `⏰ Waktu    : ${k ? `${k.start_time}–${k.end_time} WITA` : "-"}${k?.session_label ? ` (sesi ${k.session_label})` : ""}`,
        `📍 Tempat   : ${k?.location || "-"}`,
        `👤 Pengajar : ${k?.teacher || "-"}`,
        k?.material ? `📖 Materi   : ${k.material}` : "",
        "",
        "Mohon hadir tepat waktu. Jazakumullahu khoiro.",
      ].filter((x) => x !== "").join("\n"),
    }),
  },
  {
    key: "pengingat",
    label: "Pengingat Hari-H",
    build: (k) => ({
      title: k ? `Pengingat: ${k.base_name || k.name} hari ini` : "Pengingat Pengajian",
      body: [
        "Assalamu'alaikum warahmatullahi wabarakatuh",
        "",
        `Mengingatkan kembali kegiatan ${k ? (k.base_name || k.name) : "pengajian"} ${k ? `pada ${tglIndo(k.date)}` : ""}`,
        `pukul ${k ? `${k.start_time}–${k.end_time} WITA` : "-"}${k?.location ? ` di ${k.location}` : ""}.`,
        "",
        "Jangan lupa membawa HP untuk absen QR. Jazakumullahu khoiro.",
      ].join("\n"),
    }),
  },
  {
    key: "perubahan",
    label: "Perubahan Jadwal",
    build: (k) => ({
      title: k ? `Perubahan jadwal ${k.base_name || k.name}` : "Perubahan Jadwal Pengajian",
      body: [
        "Assalamu'alaikum warahmatullahi wabarakatuh",
        "",
        `Mohon perhatian, ada perubahan pada kegiatan ${k ? (k.base_name || k.name) : "pengajian"}:`,
        `• Jadwal semula : ${k ? `${tglIndo(k.date)}, ${k.start_time}–${k.end_time} WITA` : "-"}`,
        "• Jadwal baru   : (tulis di sini)",
        "• Alasan        : (tulis di sini)",
        "",
        "Mohon dimaklumi. Jazakumullahu khoiro.",
      ].join("\n"),
    }),
  },
];

function Field({ label, children }) {
  return (
    <div>
      <label className="text-sm font-semibold text-[#14201A]">{label}</label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function FormModal({ initial, kegiatanOptions, pinnedCount, onClose, onDone }) {
  const editing = !!initial;
  const [f, setF] = useState({
    title: initial?.title || "",
    body: initial?.body || "",
    kegiatan_id: initial?.kegiatan_id || "",
    pengajar: initial?.pengajar || "",
    important: initial?.important || false,
    pinned: initial?.pinned || false,
    pin_roles: initial?.pin_roles || ["peserta"],
    popup: initial?.popup || false,
    popup_mulai: initial?.popup_mulai || hariIni(),
    popup_selesai: initial?.popup_selesai || "",
    popup_tombol_teks: initial?.popup_tombol_teks || "",
    popup_tombol_tujuan: initial?.popup_tombol_tujuan || "",
    popup_untuk: initial?.popup_untuk?.length ? initial.popup_untuk : ["semua"],
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const toggleRole = (r) => set("pin_roles", f.pin_roles.includes(r) ? f.pin_roles.filter((x) => x !== r) : [...f.pin_roles, r]);
  const togglePopupAudience = (r) => {
    if (r === "semua") {
      set("popup_untuk", ["semua"]);
      return;
    }
    const roles = f.popup_untuk.filter((x) => x !== "semua");
    set("popup_untuk", roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r]);
  };
  const popupAudience = f.pinned ? f.pin_roles : f.popup_untuk;

  const pinLimitReached = !editing && !initial?.pinned && pinnedCount >= MAX_PINNED;

  const submit = async () => {
    if (!f.title.trim()) { toast.error("Judul wajib diisi"); return; }
    if (f.popup) {
      if (!f.popup_mulai) { toast.error("Tanggal mulai pop-up wajib diisi."); return; }
      if (f.popup_selesai && f.popup_selesai < f.popup_mulai) {
        toast.error("Tanggal selesai tidak boleh sebelum tanggal mulai.");
        return;
      }
      if (!popupAudience.length) { toast.error("Pilih role yang akan menerima pop-up."); return; }
      if (f.popup_tombol_teks.trim() && !f.popup_tombol_tujuan) {
        toast.error("Pilih halaman yang dibuka oleh tombol pop-up.");
        return;
      }
    }
    setSaving(true);
    const payload = {
      title: f.title.trim(), body: f.body, kegiatan_id: f.kegiatan_id || null,
      pengajar: f.pengajar || null, important: f.important, pinned: f.pinned,
      pin_roles: f.pinned ? f.pin_roles : [],
      popup: f.popup,
      popup_mulai: f.popup ? f.popup_mulai : null,
      popup_selesai: f.popup && f.popup_selesai ? f.popup_selesai : null,
      popup_tombol_teks: f.popup ? f.popup_tombol_teks.trim() : "",
      popup_tombol_tujuan: f.popup && f.popup_tombol_teks.trim() ? f.popup_tombol_tujuan : null,
      popup_untuk: f.popup ? popupAudience : [],
    };
    try {
      if (editing) await api.patch(`/staff/pengumuman/${initial.id}`, payload);
      else await api.post("/staff/pengumuman", payload);
      toast.success(editing ? "Pengumuman diperbarui" : "Pengumuman dibuat");
      onDone();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
    setSaving(false);
  };

  return (
    <Modal
      onClose={onClose}
      title={editing ? "Edit pengumuman" : "Pengumuman baru"}
      testid="modal-pengumuman-form"
      maxWidth={640}
      bodyClassName="p-5 space-y-4"
      maxHeight="90vh"
      footer={(
        <button data-testid="peng-submit" onClick={submit} disabled={saving} className="w-full h-12 rounded-xl bg-[#0B6B52] text-white font-semibold hover:bg-[#0E4E31] disabled:opacity-60 inline-flex items-center justify-center gap-2">
          {saving && <Loader2 className="animate-spin" size={18} />} {editing ? "Simpan Perubahan" : "Terbitkan"}
        </button>
      )}
    >
          <Field label="Kegiatan terkait (untuk mengisi template)">
            <select data-testid="peng-kegiatan" value={f.kegiatan_id} onChange={(e) => set("kegiatan_id", e.target.value)} className="w-full h-11 px-3 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F] bg-white">
              <option value="">— Tidak terkait kegiatan —</option>
              {kegiatanOptions.map((k) => (
                <option key={k.id} value={k.id}>
                  {tglIndo(k.date)} · {k.base_name || k.name}{k.session_label ? ` (${k.session_label})` : ""}
                </option>
              ))}
            </select>
          </Field>

          <div className="rounded-2xl border border-[#E7E3D8] bg-[#F6F4EE] p-3">
            <div className="text-sm font-semibold text-[#0E4E31] inline-flex items-center gap-1.5"><LayoutTemplate size={15} /> Template siap pakai</div>
            <p className="text-xs text-[#5F6B63] mt-0.5">Tap salah satu, judul &amp; isi langsung terisi rapi (masih bisa diedit).</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  data-testid={`peng-template-${t.key}`}
                  onClick={() => {
                    const keg = kegiatanOptions.find((k) => k.id === f.kegiatan_id) || null;
                    const res = t.build(keg);
                    setF((p) => ({ ...p, title: res.title, body: res.body, pengajar: keg?.teacher || p.pengajar }));
                    toast.success(`Template "${t.label}" diterapkan`);
                  }}
                  className="h-9 px-3 rounded-lg border-2 border-[#14633F] bg-white text-[#0E4E31] text-xs font-semibold hover:bg-[#E3F3EA]"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Judul">
            <input data-testid="peng-title" value={f.title} onChange={(e) => set("title", e.target.value)} className="w-full h-11 px-3.5 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F]" />
          </Field>
          <Field label="Isi pengumuman">
            <textarea data-testid="peng-body" value={f.body} onChange={(e) => set("body", e.target.value)} rows={9} className="w-full px-3.5 py-2.5 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F] resize-none leading-relaxed" />
          </Field>
          <Field label="Pengajar">
            <input data-testid="peng-pengajar" value={f.pengajar} onChange={(e) => set("pengajar", e.target.value)} className="w-full h-11 px-3.5 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F]" />
          </Field>

          <label className="flex items-center gap-3 cursor-pointer">
            <input data-testid="peng-important" type="checkbox" checked={f.important} onChange={(e) => set("important", e.target.checked)} className="h-4 w-4 accent-[#A32A2A]" />
            <span className="text-sm text-[#14201A]">Tandai <b>Penting</b></span>
          </label>

          <div className="border border-[#E7E3D8] rounded-xl p-3 space-y-2.5">
            <label className="flex items-center gap-3 cursor-pointer">
              <input data-testid="peng-pinned" type="checkbox" checked={f.pinned} disabled={pinLimitReached} onChange={(e) => set("pinned", e.target.checked)} className="h-4 w-4 accent-[#14633F]" />
              <span className="text-sm text-[#14201A]">Pin ke dashboard role</span>
            </label>
            {pinLimitReached && <p className="text-xs text-[#A32A2A]">Sudah ada {MAX_PINNED} pengumuman ter-pin (maksimal {MAX_PINNED}).</p>}
            {f.pinned && (
              <div className="flex gap-2 flex-wrap pl-7">
                {["admin", "pengurus", "peserta"].map((r) => (
                  <button
                    key={r}
                    data-testid={`peng-role-${r}`}
                    type="button"
                    onClick={() => toggleRole(r)}
                    className={`px-3 h-8 rounded-lg text-xs font-semibold border ${f.pin_roles.includes(r) ? "bg-[#14633F] text-white border-[#14633F]" : "bg-white text-[#5F6B63] border-[#E7E3D8]"}`}
                  >
                    {ROLE_LABEL[r]}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="border border-[#E7E3D8] rounded-xl p-3 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                data-testid="peng-popup"
                type="checkbox"
                checked={f.popup}
                onChange={(e) => set("popup", e.target.checked)}
                className="h-4 w-4 accent-[#14633F]"
              />
              <span className="text-sm text-[#14201A]">Tampilkan juga sebagai pop-up saat membuka aplikasi</span>
            </label>
            {f.popup && (
              <div className="space-y-3 pl-7">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Mulai tampil">
                    <input
                      data-testid="peng-popup-mulai"
                      type="date"
                      value={f.popup_mulai}
                      onChange={(e) => set("popup_mulai", e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#8A948D] px-3 text-sm outline-none focus:border-[#14633F]"
                    />
                  </Field>
                  <Field label="Selesai tampil (opsional)">
                    <input
                      data-testid="peng-popup-selesai"
                      type="date"
                      value={f.popup_selesai}
                      onChange={(e) => set("popup_selesai", e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#8A948D] px-3 text-sm outline-none focus:border-[#14633F]"
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Teks tombol (opsional)">
                    <input
                      data-testid="peng-popup-button-text"
                      value={f.popup_tombol_teks}
                      onChange={(e) => set("popup_tombol_teks", e.target.value)}
                      placeholder="Misalnya, Lihat kegiatan"
                      className="h-10 w-full rounded-lg border border-[#8A948D] px-3 text-sm outline-none focus:border-[#14633F]"
                    />
                  </Field>
                  <Field label="Tombol membuka">
                    <select
                      data-testid="peng-popup-destination"
                      value={f.popup_tombol_tujuan}
                      onChange={(e) => set("popup_tombol_tujuan", e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#8A948D] bg-white px-3 text-sm outline-none focus:border-[#14633F]"
                    >
                      <option value="">Pilih halaman</option>
                      {POPUP_DESTINATIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </Field>
                </div>
                <Field label="Tampil untuk">
                  {f.pinned ? (
                    <p className="text-xs leading-relaxed text-[#5F6B63]">
                      Mengikuti role yang dipilih pada “Pin ke dashboard role”.
                      {popupAudience.length === 0 && <span className="block text-[#A32A2A]">Pilih minimal satu role di atas.</span>}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {["semua", "peserta", "pengurus"].map((r) => (
                        <button
                          key={r}
                          data-testid={`peng-popup-role-${r}`}
                          type="button"
                          aria-pressed={popupAudience.includes(r)}
                          onClick={() => togglePopupAudience(r)}
                          className={`h-8 rounded-lg border px-3 text-xs font-semibold ${
                            popupAudience.includes(r)
                              ? "border-[#14633F] bg-[#14633F] text-white"
                              : "border-[#E7E3D8] bg-white text-[#5F6B63]"
                          }`}
                        >
                          {r === "semua" ? "Semua" : ROLE_LABEL[r]}
                        </button>
                      ))}
                    </div>
                  )}
                </Field>
                <div className="hidden overflow-hidden rounded-xl border border-[#D1E8D9] bg-white sm:block" data-testid="peng-popup-preview">
                  <div className="flex items-center gap-2 bg-[#0B6B52] px-3 py-2 text-xs font-semibold text-white">
                    <Megaphone size={14} /> Pratinjau pop-up
                  </div>
                  <div className="p-3">
                    <div className={`text-[10px] font-bold uppercase tracking-wide ${f.important ? "text-[#A32A2A]" : "text-[#0E4E31]"}`}>
                      {f.important ? "Penting" : "Pengumuman"}
                    </div>
                    <div className="mt-1 truncate text-sm font-bold text-[#14201A]">{f.title || "Judul pengumuman"}</div>
                    <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-[#5F6B63]">
                      {f.body || "Isi pengumuman akan tampil di sini."}
                    </p>
                    {f.popup_tombol_teks.trim() && (
                      <span className="mt-2 inline-flex rounded-lg bg-[#14633F] px-2.5 py-1.5 text-[11px] font-semibold text-white">
                        {f.popup_tombol_teks}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
    </Modal>
  );
}

export default function PengumumanView() {
  const [items, setItems] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [kegiatanOptions, setKegiatanOptions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get("/staff/pengumuman");
      setItems(data);
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  useEffect(() => {
    load();
    const month = new Date().toISOString().slice(0, 7);
    api.get(`/admin/kegiatan?month=${month}`).then(({ data }) => setKegiatanOptions(data || [])).catch(() => {});
  }, []);

  const del = async (id) => {
    setDeleteTarget(id);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return false;
    try {
      await api.delete(`/staff/pengumuman/${deleteTarget}`);
      toast.success("Pengumuman dihapus");
      await load();
      return true;
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      return false;
    }
  };

  const togglePin = async (p) => {
    try {
      await api.patch(`/staff/pengumuman/${p.id}`, { pinned: !p.pinned, pin_roles: p.pinned ? [] : (p.pin_roles?.length ? p.pin_roles : ["peserta"]) });
      load();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const pinnedCount = (items || []).filter((p) => p.pinned).length;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#14201A]">Pengumuman</h1>
          <p className="text-[#5F6B63] text-sm">Yang di-pin tampil paling atas & di dashboard role terpilih (maks {MAX_PINNED}).</p>
        </div>
        <button data-testid="button-add-pengumuman" onClick={() => setShowForm(true)} className="hidden items-center gap-2 h-11 px-4 rounded-xl bg-[#14633F] text-white font-semibold text-sm hover:bg-[#0E4E31] lg:inline-flex"><Plus size={18} /> Pengumuman</button>
      </div>

      <BarAksiMelayang
        testid="pengumuman-bar"
        tambah={{ onClick: () => setShowForm(true), label: "Tambah pengumuman" }}
      />

      {items === null ? (
        <div className="p-16 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={30} /></div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E3D8] p-10 text-center text-[#5F6B63]"><Megaphone className="mx-auto mb-2 text-[#5F6B63]" size={32} />Belum ada pengumuman.</div>
      ) : (
        <div className="grid gap-3">
          {items.map((p) => (
            <div key={p.id} className={`bg-white rounded-2xl border p-4 ${p.pinned ? "border-[#14633F]" : "border-[#E7E3D8]"}`} data-testid={`pengumuman-card-${p.id}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {p.pinned && <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-[#E3F3EA] text-[#0E4E31]"><Pin size={11} /> Ter-pin</span>}
                    {p.important && <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-[#FBE5E3] text-[#A32A2A]"><AlertCircle size={11} /> Penting</span>}
                    {p.pinned && p.pin_roles?.map((r) => <span key={r} className="text-xs px-2 py-0.5 rounded-full bg-[#F0EEE6] text-[#5F6B63]">{ROLE_LABEL[r]}</span>)}
                  </div>
                  <h3 className="font-heading font-bold text-[#14201A] mt-1.5">{p.title}</h3>
                  {p.body && <p className="text-sm text-[#5F6B63] mt-1 whitespace-pre-wrap">{p.body}</p>}
                  <div className="text-xs text-[#5F6B63] mt-2 flex flex-wrap gap-x-3">
                    {p.kegiatan_name && <span>Kegiatan: {p.kegiatan_name}</span>}
                    {p.pengajar && <span>Pengajar: {p.pengajar}</span>}
                    <span>oleh {p.created_by}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button data-testid={`peng-pin-${p.id}`} onClick={() => togglePin(p)} title={p.pinned ? "Lepas pin" : "Pin"} className="h-9 w-9 flex items-center justify-center rounded-lg text-[#0E4E31] hover:bg-[#E3F3EA]">{p.pinned ? <PinOff size={16} /> : <Pin size={16} />}</button>
                  <button data-testid={`peng-edit-${p.id}`} onClick={() => setEditItem(p)} className="h-9 w-9 flex items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6]"><Pencil size={16} /></button>
                  <button data-testid={`peng-delete-${p.id}`} onClick={() => del(p.id)} className="h-9 w-9 flex items-center justify-center rounded-lg text-[#A32A2A] hover:bg-[#FBE5E3]"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && <FormModal kegiatanOptions={kegiatanOptions} pinnedCount={pinnedCount} onClose={() => setShowForm(false)} onDone={() => { setShowForm(false); load(); }} />}
      {editItem && <FormModal initial={editItem} kegiatanOptions={kegiatanOptions} pinnedCount={pinnedCount} onClose={() => setEditItem(null)} onDone={() => { setEditItem(null); load(); }} />}
      {deleteTarget && (
        <ConfirmDialog
          title="Hapus pengumuman?"
          description="Hapus pengumuman ini?"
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
