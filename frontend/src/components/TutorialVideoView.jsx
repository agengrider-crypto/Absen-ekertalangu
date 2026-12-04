// Tutorial video: halaman mulai KOSONG, admin menambah sendiri.
// Data disimpan di koleksi `tutorial_video` (lihat backend/server.py).
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Play, Clock, X, Plus, Pencil, Trash2, Loader2, Video, ShieldCheck, Users, UserCheck, GraduationCap,
  MessageCircle, Link2,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import Modal from "@/components/Modal";
import { HALAMAN_TUTORIAL, peranDari, segarkanTutorial } from "@/lib/tutorialHalaman";

const ROLE_LABEL = { admin: "Administrator", guru: "Guru / Pengajar", pengurus: "Pengurus", peserta: "Peserta" };
const ROLE_ICON = { admin: ShieldCheck, guru: GraduationCap, pengurus: Users, peserta: UserCheck };
const ROLE_OPTIONS = ["admin", "guru", "pengurus", "peserta"];

/** Ambil ID video YouTube dari berbagai bentuk URL. */
function youtubeId(url) {
  const m = String(url || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : "";
}

/** Kode tautan publik acak 24 karakter (crypto, aman URL). */
function buatKodePublik() {
  const bytes = new Uint8Array(18);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  const b64 = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return b64.slice(0, 24);
}

/** Tautan publik absolut untuk sebuah kode. */
function tautanPublik(kode) {
  const asal = typeof window !== "undefined" ? window.location.origin : "";
  return `${asal}/tutorial/${kode}`;
}

/** Pesan WhatsApp untuk sebuah tutorial. */
function pesanWhatsApp(judul, kode) {
  return `Halo, ada tutorial baru di E-Kertalangu: ${judul}.\n`
    + `Tonton di sini: ${tautanPublik(kode)}\n\n`
    + "Tutorial dan bantuan lainnya ada di E-Kertalangu.";
}

/** Daftar peran tutorial (mendukung data lama yang hanya punya satu peran). */
const fld = "w-full h-12 px-3.5 rounded-xl border border-[#8A948D] text-[15px] outline-none focus:border-[#14633F] bg-white";
const lbl = "block text-[13px] font-semibold text-[#14201A] mb-1.5";

function VideoForm({ initial, semuaItem = [], onClose, onSaved }) {
  const editing = Boolean(initial?.id);
  const [judul, setJudul] = useState(initial?.judul || "");
  const [peranList, setPeranList] = useState(() => {
    const awal = peranDari(initial);
    return awal.length ? awal : ["admin"];
  });
  const [durasi, setDurasi] = useState(initial?.durasi || "");
  const [url, setUrl] = useState(initial?.url || "");
  const [tautanOn, setTautanOn] = useState(Boolean(initial?.tautan_publik));
  const [kode, setKode] = useState(initial?.kode_publik || "");
  const [halamanList, setHalamanList] = useState(() => (
    Array.isArray(initial?.halaman_list) ? initial.halaman_list : []
  ));
  const [saving, setSaving] = useState(false);
  const [pesanPeran, setPesanPeran] = useState("");

  const semuaPeran = peranList.length === ROLE_OPTIONS.length;

  // Halaman yang sudah dipakai tutorial LAIN (untuk pesan penggantian).
  const dipakaiLain = useMemo(() => {
    const map = {};
    (semuaItem || []).forEach((v) => {
      if (v.id === initial?.id) return;
      (v.halaman_list || []).forEach((h) => { map[h] = v.judul; });
    });
    return map;
  }, [semuaItem, initial?.id]);

  const toggleHalaman = (key) => {
    setHalamanList((p) => (p.includes(key) ? p.filter((x) => x !== key) : [...p, key]));
  };

  const togglePeran = (r) => {
    setPesanPeran("");
    setPeranList((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
  };

  const toggleSemua = () => {
    setPesanPeran("");
    setPeranList((p) => (p.length === ROLE_OPTIONS.length ? [] : [...ROLE_OPTIONS]));
  };

  const toggleTautan = () => {
    setTautanOn((on) => {
      if (on) { setKode(""); return false; }
      setKode((k) => k || buatKodePublik());
      return true;
    });
  };

  const submit = async () => {
    if (!judul.trim()) { toast.error("Judul tutorial wajib diisi."); return; }
    if (!youtubeId(url)) { toast.error("Tautan harus berupa tautan YouTube."); return; }
    if (peranList.length === 0) { setPesanPeran("Pilih minimal satu peran"); return; }
    setSaving(true);
    try {
      const body = {
        judul: judul.trim(),
        peran_list: peranList,
        peran: peranList[0],
        durasi: durasi.trim(),
        url: url.trim(),
        tautan_publik: tautanOn,
        kode_publik: tautanOn ? kode : null,
        halaman_list: halamanList,
      };
      if (editing) await api.patch(`/admin/tutorial-video/${initial.id}`, body);
      else await api.post("/admin/tutorial-video", body);
      await segarkanTutorial();
      toast.success(editing ? "Tutorial diperbarui." : "Tutorial ditambahkan.");
      onSaved();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSaving(false); }
  };

  const teksPeran = semuaPeran
    ? "Tampil untuk semua peran. Ketuk untuk memilih sebagian saja."
    : peranList.length
      ? `Tampil untuk: ${peranList.map((r) => ROLE_LABEL[r] || r).join(", ")}.`
      : "Belum ada peran dipilih.";

  return (
    <Modal
      onClose={onClose}
      title={editing ? "Ubah tutorial" : "Tambah tutorial"}
      subtitle="Video panduan singkat untuk satu atau beberapa peran."
      testid="modal-tutorial-video"
      maxWidth={520}
      footer={(
        <div className="grid grid-cols-2 gap-2">
          <button type="button" data-testid="tutorial-cancel" onClick={onClose}
            className="h-12 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:border-[#14633F]">
            Batal
          </button>
          <button type="button" data-testid="tutorial-save" onClick={submit} disabled={saving}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0B6B52] font-semibold text-white hover:brightness-110 disabled:opacity-60">
            {saving ? <Loader2 size={16} className="animate-spin" /> : null} Simpan
          </button>
        </div>
      )}
    >
      <div className="space-y-3.5">
        <div>
          <label className={lbl} htmlFor="tutorial-judul">Judul</label>
          <input id="tutorial-judul" data-testid="tutorial-judul" value={judul}
            onChange={(e) => setJudul(e.target.value)} className={fld} autoFocus
            placeholder="mis. Membuat kegiatan baru" />
        </div>

        <div>
          <span className={lbl}>Untuk peran</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Untuk peran">
            <button type="button" data-testid="tutorial-peran-semua"
              aria-pressed={semuaPeran} onClick={toggleSemua}
              className={`h-11 rounded-full border-2 px-4 text-sm font-semibold transition-colors ${
                semuaPeran
                  ? "border-transparent bg-[#14633F] text-white"
                  : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F] hover:text-[#0E4E31]"
              }`}>
              Semua
            </button>
            {ROLE_OPTIONS.map((r) => {
              const on = peranList.includes(r);
              return (
                <button key={r} type="button" data-testid={`tutorial-peran-${r}`}
                  aria-pressed={on} onClick={() => togglePeran(r)}
                  className={`h-11 rounded-full border-2 px-4 text-sm font-semibold transition-colors ${
                    on
                      ? "border-transparent bg-[#14633F] text-white"
                      : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F] hover:text-[#0E4E31]"
                  }`}>
                  {ROLE_LABEL[r]}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5F6B63]" data-testid="tutorial-peran-teks">
            {teksPeran}
          </p>
          {pesanPeran && (
            <p className="mt-1 text-xs font-semibold text-[#A32A2A]" data-testid="tutorial-peran-error">
              {pesanPeran}
            </p>
          )}
        </div>

        <div>
          <label className={lbl} htmlFor="tutorial-durasi">Durasi (opsional)</label>
          <input id="tutorial-durasi" data-testid="tutorial-durasi" value={durasi}
            onChange={(e) => setDurasi(e.target.value)} className={fld} placeholder="mis. 3:20" />
        </div>
        <div>
          <label className={lbl} htmlFor="tutorial-url">Tautan YouTube “Tidak publik”</label>
          <input id="tutorial-url" data-testid="tutorial-url" value={url}
            onChange={(e) => setUrl(e.target.value)} className={fld}
            placeholder="https://youtu.be/…" />
        </div>

        <div>
          <span className={lbl}>Tampilkan juga di halaman</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tampilkan juga di halaman">
            {HALAMAN_TUTORIAL.map((h) => {
              const on = halamanList.includes(h.key);
              return (
                <button key={h.key} type="button" data-testid={`tutorial-halaman-${h.key}`}
                  aria-pressed={on} onClick={() => toggleHalaman(h.key)}
                  className={`h-11 rounded-full border-2 px-4 text-sm font-semibold transition-colors ${
                    on
                      ? "border-transparent bg-[#14633F] text-white"
                      : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F] hover:text-[#0E4E31]"
                  }`}>
                  {h.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5F6B63]" data-testid="tutorial-halaman-teks">
            {halamanList.length === 0
              ? "Opsional. Tanpa pilihan, tutorial hanya tampil di menu Tutorial video."
              : `Tombol "Cara pakai" muncul di: ${halamanList
                .map((k) => HALAMAN_TUTORIAL.find((h) => h.key === k)?.label || k).join(", ")}.`}
          </p>
          {halamanList.filter((k) => dipakaiLain[k]).map((k) => (
            <p key={k} className="mt-1 text-xs font-semibold text-[#6B4500]" data-testid={`tutorial-halaman-bentrok-${k}`}>
              Halaman ini sudah dipakai oleh {dipakaiLain[k]}. Lanjut akan menggantinya.
            </p>
          ))}
        </div>

        <div className="rounded-xl border border-[#E7E3D8] bg-white p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#14201A]">Tautan publik</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#5F6B63]">
                Siapa saja yang punya tautan bisa menonton tanpa login.
              </p>
            </div>
            <button type="button" role="switch" data-testid="tutorial-tautan-publik"
              aria-checked={tautanOn} aria-label="Tautan publik"
              onClick={toggleTautan}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none ${tautanOn ? "bg-[#14633F]" : "bg-[#D9D4C5]"}`}>
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform motion-reduce:transition-none ${tautanOn ? "translate-x-5" : "translate-x-0.5"}`} />
            </button>
          </div>
        </div>

        {tautanOn && (
          <div className="space-y-2.5" data-testid="tutorial-pesan-wa">
            <div className="rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] p-3">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Pesan WhatsApp</div>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#14201A]">
                {pesanWhatsApp(judul.trim() || "{judul}", kode)}
              </p>
            </div>
            {editing ? (
              <a href={`https://wa.me/?text=${encodeURIComponent(pesanWhatsApp(judul.trim(), kode))}`}
                target="_blank" rel="noreferrer" data-testid="tutorial-bagikan-wa"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B6B52] text-sm font-semibold text-white hover:brightness-110">
                <MessageCircle size={16} /> Bagikan ke WhatsApp
              </a>
            ) : (
              <p className="text-xs text-[#5F6B63]" data-testid="tutorial-bagikan-note">
                Tombol bagikan muncul setelah disimpan.
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function TutorialVideoView({ role = "admin" }) {
  const isAdmin = role === "admin";
  const [items, setItems] = useState(null);
  const [canManage, setCanManage] = useState(false);
  const [pick, setPick] = useState(isAdmin ? "semua" : role);
  const [playing, setPlaying] = useState(null);
  const [form, setForm] = useState(null); // null | {} | item
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setItems(null);
    api.get("/tutorial-video")
      .then(({ data }) => { setItems(data.items || []); setCanManage(Boolean(data.can_manage)); })
      .catch((e) => { setItems([]); toast.error(formatApiErrorDetail(e.response?.data?.detail)); });
  }, []);

  useEffect(() => { load(); }, [load]);

  const videos = useMemo(() => {
    const list = items || [];
    if (isAdmin && pick === "semua") return list;
    const target = isAdmin ? pick : role;
    return list.filter((v) => peranDari(v).includes(target));
  }, [items, isAdmin, pick, role]);

  const salinTautan = async (v) => {
    const link = tautanPublik(v.kode_publik);
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Tautan disalin.");
    } catch {
      toast.error("Tautan gagal disalin. Salin manual dari kotak pesan.");
    }
  };

  const remove = async () => {    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/tutorial-video/${confirmDelete.id}`);
      await segarkanTutorial();
      toast.success("Tutorial dihapus.");
      setConfirmDelete(null);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-4" data-testid="tutorial-video-view">
      <div className="rounded-2xl border border-[#E7E3D8] bg-white p-5 sm:p-6">
        <div className="font-heading text-xl font-bold text-[#14201A] sm:text-2xl">Tutorial video</div>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#5F6B63]">
          Tonton langkah singkat memakai aplikasi. Pilih peran untuk melihat video yang sesuai.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(isAdmin
            ? [["semua", "Semua peran"], ...ROLE_OPTIONS.map((r) => [r, ROLE_LABEL[r]])]
            : [[role, ROLE_LABEL[role] || role]]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              data-testid={`tutorial-filter-${key}`}
              onClick={() => setPick(key)}
              aria-pressed={pick === key}
              className={`h-10 rounded-xl border-2 px-3.5 text-sm font-semibold transition-colors ${
                pick === key ? "border-transparent bg-[#14633F] text-white" : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F] hover:text-[#0E4E31]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {items === null ? (
        <div className="flex justify-center rounded-2xl border border-[#E7E3D8] bg-white p-12">
          <Loader2 className="animate-spin text-[#0E4E31]" size={26} />
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E3D8] bg-white p-10 text-center" data-testid="tutorial-empty">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E3F3EA] text-[#0E4E31]">
            <Video size={24} />
          </span>
          <div className="mt-3 font-heading text-base font-bold text-[#14201A]">Belum ada tutorial</div>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#5F6B63]">
            Video panduan akan muncul di sini setelah ditambahkan. Mulai dengan satu video singkat per peran.
          </p>
          {canManage && (
            <button
              type="button"
              data-testid="tutorial-add"
              onClick={() => setForm({})}
              className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#0B6B52] px-4 text-sm font-semibold text-white hover:brightness-110"
            >
              <Plus size={16} /> Tambah tutorial
            </button>
          )}
        </div>
      ) : (
        <>
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="tutorial-add"
                onClick={() => setForm({})}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#0B6B52] px-4 text-sm font-semibold text-white hover:brightness-110"
              >
                <Plus size={16} /> Tambah tutorial
              </button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((v) => {
              const daftarPeran = peranDari(v);
              const Icon = ROLE_ICON[daftarPeran[0]] || Users;
              const vid = youtubeId(v.url);
              return (
                <div key={v.id} className="overflow-hidden rounded-2xl border border-[#E7E3D8] bg-white" data-testid={`tutorial-card-${v.id}`}>
                  <button
                    type="button"
                    onClick={() => setPlaying(v)}
                    className="group block w-full text-left"
                  >
                    <span className="relative block aspect-video bg-[#14201A]">
                      {vid ? (
                        <img src={`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`} alt="" loading="lazy"
                          className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
                      ) : null}
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#0B6B52] shadow-lg">
                          <Play size={20} />
                        </span>
                      </span>
                    </span>
                    <span className="block p-3.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">
                        <Icon size={12} /> {daftarPeran.map((r) => ROLE_LABEL[r] || r).join(", ")}
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-[#14201A]">{v.judul}</span>
                      {v.durasi && (
                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#5F6B63]">
                          <Clock size={12} /> {v.durasi}
                        </span>
                      )}
                    </span>
                  </button>
                  {canManage && (
                    <div className="flex flex-wrap gap-1.5 border-t border-[#F0EEE6] px-3 py-2">
                      <button type="button" data-testid={`tutorial-edit-${v.id}`} onClick={() => setForm(v)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#0E4E31] hover:bg-[#F6F4EE]">
                        <Pencil size={13} /> Ubah
                      </button>
                      <button type="button" data-testid={`tutorial-delete-${v.id}`} onClick={() => setConfirmDelete(v)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#A32A2A] hover:bg-[#FBE5E3]">
                        <Trash2 size={13} /> Hapus
                      </button>
                      {v.tautan_publik && v.kode_publik && (
                        <>
                          <a href={`https://wa.me/?text=${encodeURIComponent(pesanWhatsApp(v.judul, v.kode_publik))}`}
                            target="_blank" rel="noreferrer" data-testid={`tutorial-bagikan-${v.id}`}
                            aria-label={`Bagikan ${v.judul} ke WhatsApp`}
                            className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
                            <MessageCircle size={13} /> Bagikan
                          </a>
                          <button type="button" data-testid={`tutorial-salin-${v.id}`}
                            onClick={() => salinTautan(v)}
                            aria-label={`Salin tautan ${v.judul}`}
                            className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">
                            <Link2 size={13} /> Salin tautan
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {form && (
        <VideoForm
          initial={form.id ? form : null}
          semuaItem={items || []}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}

      {confirmDelete && (
        <Modal
          onClose={() => setConfirmDelete(null)}
          title="Hapus tutorial?"
          testid="tutorial-delete-confirm"
          maxWidth={480}
          footer={(
            <div className="grid grid-cols-2 gap-2">
              <button type="button" data-testid="tutorial-delete-cancel" onClick={() => setConfirmDelete(null)}
                className="h-12 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:border-[#14633F]">
                Batal
              </button>
              <button type="button" data-testid="tutorial-delete-yes" onClick={remove} disabled={deleting}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#A32A2A] font-semibold text-white hover:brightness-95 disabled:opacity-50">
                {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} Ya, hapus
              </button>
            </div>
          )}
        >
          <p className="text-sm leading-relaxed text-[#5F6B63]">
            Tutorial “{confirmDelete.judul}” akan dihapus dan tidak bisa dikembalikan.
          </p>
        </Modal>
      )}

      {playing && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(17,17,17,0.7)] p-4" data-testid="tutorial-player">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-black shadow-2xl">
            <div className="flex items-center justify-between gap-2 bg-[#14201A] px-3 py-2">
              <span className="min-w-0 truncate text-sm font-semibold text-white">{playing.judul}</span>
              <button type="button" data-testid="tutorial-player-close" onClick={() => setPlaying(null)}
                aria-label="Tutup video"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/15">
                <X size={18} />
              </button>
            </div>
            <div className="aspect-video w-full">
              <iframe
                title={playing.judul}
                src={`https://www.youtube-nocookie.com/embed/${youtubeId(playing.url)}?autoplay=1&rel=0`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
