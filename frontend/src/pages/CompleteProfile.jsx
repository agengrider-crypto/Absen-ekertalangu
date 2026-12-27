import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2, Save, ShieldCheck, Camera, Trash2, User as UserIcon,
  LogOut, CheckCircle2, AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PARTICIPANTS } from "@/constants/testIds";
import { useAuth } from "@/context/AuthContext";
import { resizeImageFile } from "@/lib/image";
import { posisiToast } from "@/lib/toast";
import { Logo, K1Mark } from "@/components/Logo";

const inp = "w-full h-12 px-3.5 rounded-xl border border-[#8A948D] text-base outline-none focus:border-[#14633F] bg-white";

function Field({ label, required, filled, children, hint }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-semibold text-[#14201A] mb-1.5">
        {label}
        {required && <span className="text-[#A32A2A]">*</span>}
        {required && filled && <CheckCircle2 size={14} className="text-[#14633F]" />}
      </label>
      {children}
      {hint && <p className="text-xs text-[#5F6B63] mt-1">{hint}</p>}
    </div>
  );
}

/**
 * Gerbang verifikasi akun — tampil SETELAH login selama data wajib belum lengkap.
 * Field wajib: Nama, Jenis Kelamin, Tanggal Lahir, No. HP, Alamat.
 * Pengguna tidak bisa memakai aplikasi sebelum data ini dilengkapi.
 */
export default function CompleteProfile() {
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [f, setF] = useState({
    name: user?.name || "",
    gender: user?.gender || "",
    dob: user?.dob || "",
    phone: user?.phone || "",
    whatsapp: user?.whatsapp || "",
    birthplace: user?.birthplace || "",
    address: user?.address || "",
    education: user?.education || "",
  });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    toast.warning("Mohon lengkapi data akun Anda terlebih dahulu", {
      description: "Data ini dipakai untuk verifikasi kehadiran pengajian.",
      duration: 6000,
      position: posisiToast("/lengkapi-akun"),
    });
  }, []);

  useEffect(() => {
    api.get("/me/photo").then(({ data }) => setPhoto(data.photo || null)).catch(() => {});
  }, []);

  const missing = user?.missing_fields || [];

  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 320);
      await api.post("/me/photo", { photo: dataUrl });
      setPhoto(dataUrl);
      await refresh();
      toast.success("Foto profil tersimpan");
    } catch (err) {
      toast.error(err.message || "Gagal mengunggah foto");
    }
  };

  const removePhoto = async () => {
    try {
      await api.post("/me/photo", { photo: null });
      setPhoto(null);
      await refresh();
      toast.success("Foto dihapus");
    } catch {
      toast.error("Gagal menghapus foto");
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const mustChangePassword = Boolean(user?.must_change_password);
    const need = [
      ["name", "Nama Lengkap"], ["gender", "Jenis Kelamin"],
      ["dob", "Tanggal Lahir"], ["phone", "No. HP"], ["address", "Alamat"],
    ].filter(([k]) => !String(f[k] || "").trim()).map(([, l]) => l);
    if (need.length) {
      toast.error(`Mohon lengkapi: ${need.join(", ")}`);
      return;
    }
    if (mustChangePassword && newPassword.length < 8) {
      toast.error("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (mustChangePassword && newPassword !== confirmPassword) {
      toast.error("Konfirmasi kata sandi belum sama.");
      return;
    }
    setSaving(true);
    try {
      if (mustChangePassword) {
        await api.post("/me/complete-account", { ...f, new_password: newPassword });
      } else {
        await api.patch("/me/profile", f);
      }
      const fresh = await refresh();
      if (fresh && fresh.profile_complete) {
        const tujuan = (fresh.roles || []).length === 1 ? `/area/${fresh.roles[0]}` : "/roles";
        const posisi = posisiToast(tujuan);
        toast.success("Alhamdulillah, data akun Anda sudah lengkap. Jazakumullahu khoiro.",
          posisi ? { position: posisi } : undefined);
        navigate("/roles", { replace: true });
      } else {
        toast.error(`Masih ada data yang kurang: ${(fresh?.missing_fields || []).join(", ")}`);
      }
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-screen bg-[#F6F4EE] pb-12" data-testid="page-complete-profile">
      <header className="bg-[#14633F] text-white">
        <div className="max-w-xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-white flex items-center justify-center overflow-hidden p-0.5">
              <K1Mark size={32} variant="light" />
            </div>
            <div className="leading-tight">
              <div className="font-bold font-heading">E-KERTALANGU</div>
              <div className="text-white/70 text-xs">Verifikasi Akun</div>
            </div>
          </div>
          <button
            data-testid="complete-logout"
            onClick={async () => { await logout(); navigate("/login"); }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/20"
          >
            <LogOut size={16} /> Keluar
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-3">
        <div className="bg-white rounded-2xl border-2 border-[#EAD596] bg-[#FBF1D6] p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="h-11 w-11 shrink-0 rounded-xl bg-[#FBF1D6] text-[#6B4500] flex items-center justify-center">
              <AlertCircle size={22} />
            </span>
            <div>
              <h1 className="font-heading text-lg font-bold text-[#6B4500]">Assalamualaikum, {user?.name}</h1>
              <p className="text-sm text-[#6B4500] mt-1 leading-relaxed">
                Sebelum memakai aplikasi, mohon lengkapi data akun Anda terlebih dahulu.
                Data ini dipakai pengurus untuk verifikasi kehadiran pengajian.
              </p>
              {missing.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5" data-testid="missing-fields">
                  {missing.map((m) => (
                    <span key={m} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white text-[#6B4500] border border-[#EAD596]">
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {user?.must_change_password && (
          <div className="mt-4 rounded-2xl border border-[#EAD596] bg-[#FBF1D6] p-4" data-testid={PARTICIPANTS.temporaryPasswordWarning}>
            <h2 className="font-bold text-[#6B4500]">Ganti kata sandi sementara</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#6B4500]">
              Kata sandi awal memakai tanggal lahir. Buat kata sandi baru yang tidak mudah ditebak;
              Anda harus menggantinya sebelum memakai aplikasi.
            </p>
          </div>
        )}

        {/* Foto profil */}
        <div className="bg-white rounded-2xl border border-[#E7E3D8] p-5 mt-4 flex flex-col items-center">
          <div className="relative">
            <div className="h-24 w-24 rounded-full overflow-hidden bg-[#E3F3EA] flex items-center justify-center border-2 border-[#14633F]/20 text-[#0E4E31] font-bold text-2xl">
              {photo ? <img src={photo} alt="Foto" className="h-full w-full object-cover" data-testid="complete-photo" /> : (initials || <UserIcon size={38} />)}
            </div>
            <button
              data-testid="complete-photo-pick"
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 h-9 w-9 rounded-full bg-[#14633F] text-white flex items-center justify-center shadow-md hover:bg-[#0E4E31]"
            >
              <Camera size={16} />
            </button>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={onPickPhoto} />
          </div>
          <p className="text-xs text-[#5F6B63] mt-3">Foto profil (opsional)</p>
          {photo && (
            <button data-testid="complete-photo-remove" onClick={removePhoto} className="mt-1.5 text-xs text-[#A32A2A] font-semibold inline-flex items-center gap-1">
              <Trash2 size={12} /> Hapus foto
            </button>
          )}
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl border border-[#E7E3D8] p-5 mt-4 space-y-4">
          {user?.must_change_password && (
            <div className="rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] p-4 space-y-3">
              <h2 className="font-bold text-[#14201A]">Buat kata sandi baru</h2>
              <Field label="Kata Sandi Baru" required filled={newPassword.length >= 8} hint="Minimal 8 karakter dan jangan gunakan tanggal lahir.">
                <input
                  data-testid={PARTICIPANTS.setupNewPassword}
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                  className={inp}
                />
              </Field>
              <Field label="Ulangi Kata Sandi Baru" required filled={!!confirmPassword && confirmPassword === newPassword}>
                <input
                  data-testid={PARTICIPANTS.setupConfirmPassword}
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                  className={inp}
                />
              </Field>
            </div>
          )}

          <Field label="Nama Lengkap" required filled={!!f.name.trim()}>
            <input data-testid="complete-name" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Nama sesuai identitas" className={inp} />
          </Field>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Jenis Kelamin" required filled={!!f.gender}>
              <select data-testid="complete-gender" value={f.gender} onChange={(e) => set("gender", e.target.value)} className={inp}>
                <option value="">— Pilih —</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </Field>
            <Field label="Tanggal Lahir" required filled={!!f.dob}>
              <input data-testid="complete-dob" type="date" value={f.dob} onChange={(e) => set("dob", e.target.value)} className={inp} />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="No. HP" required filled={!!f.phone.trim()}>
              <input data-testid="complete-phone" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="08xxxxxxxxxx" className={inp} />
            </Field>
            <Field label="No. WhatsApp" hint="Opsional — kosongkan jika sama dengan No. HP">
              <input data-testid="complete-whatsapp" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="08xxxxxxxxxx" className={inp} />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Tempat Lahir">
              <input data-testid="complete-birthplace" value={f.birthplace} onChange={(e) => set("birthplace", e.target.value)} placeholder="Kota kelahiran" className={inp} />
            </Field>
            <Field label="Pendidikan">
              <input data-testid="complete-education" value={f.education} onChange={(e) => set("education", e.target.value)} placeholder="Mis. SMA / S1" className={inp} />
            </Field>
          </div>

          <Field label="Alamat" required filled={!!f.address.trim()}>
            <textarea
              data-testid="complete-address"
              value={f.address}
              onChange={(e) => set("address", e.target.value)}
              rows={3}
              placeholder="Alamat tempat tinggal saat ini"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#8A948D] text-base outline-none focus:border-[#14633F] resize-none bg-white"
            />
          </Field>

          <button
            data-testid="complete-submit"
            type="submit"
            disabled={saving}
            className="w-full h-[52px] rounded-xl bg-[#14633F] text-white font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-[#0E4E31] disabled:opacity-60"
          >
            {saving ? <Loader2 className="animate-spin" size={19} /> : <ShieldCheck size={19} />}
            {user?.must_change_password ? "Ganti Kata Sandi & Lengkapi Akun" : "Simpan & Verifikasi Akun"}
          </button>
          <p className="text-center text-xs text-[#5F6B63]">
            Tanda <span className="text-[#A32A2A] font-bold">*</span> wajib diisi
          </p>
        </form>

        <div className="flex justify-center mt-8"><Logo size={34} /></div>
        <p className="text-center text-xs text-[#5F6B63] mt-3">© 2026 E-KERTALANGU · Absensi Pengajian</p>
      </main>
    </div>
  );
}
