import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Camera, ChevronRight, CreditCard, Info, Loader2, Save, Trash2, PlayCircle, LifeBuoy, LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { roleLabel } from "@/lib/roles";
import { resizeImageFile } from "@/lib/image";
import AboutApp from "@/components/AboutApp";
import { bacaTipsTampil, simpanTipsTampil } from "@/lib/tipsHalaman";
import { MARITAL_OPTIONS } from "@/pages/admin/adminUtils";
import {
  getProfileCompleteness, hasMemberCard, PROFILE_REQUIRED_FIELD_KEYS,
} from "@/lib/profileCompleteness";
import {
  EDUCATION_OPTIONS, HOBBY_OPTIONS, OCCUPATION_OPTIONS,
} from "@/constants/participantProfileOptions";
import "./ProfilTab.css";

const REQUIRED_FIELDS = PROFILE_REQUIRED_FIELD_KEYS;
const OPTIONAL_FIELDS = [
  { key: "education", label: "Pendidikan", note: "Pilih pendidikan terakhir.", options: EDUCATION_OPTIONS, testId: "profil-education" },
  { key: "occupation", label: "Pekerjaan", note: "Pilih yang paling sesuai.", options: OCCUPATION_OPTIONS, testId: "profil-occupation" },
  { key: "parent_name", label: "Nama orang tua", note: "Boleh diisi salah satu.", testId: "profil-parent-name" },
  { key: "hobby", label: "Hobi / keahlian", note: "Membantu saat memilih petugas kegiatan.", options: HOBBY_OPTIONS, testId: "profil-hobby" },
  { key: "birthplace", label: "Tempat lahir", note: "Kota atau daerah kelahiran.", testId: "profil-birthplace" },
  { key: "marital", label: "Status pernikahan", note: "Pilih status pernikahan.", options: MARITAL_OPTIONS, testId: "profil-marital" },
  { key: "email", label: "Email", note: "Tidak wajib.", type: "email", testId: "profil-email" },
];
const REQUIRED_DEFINITIONS = [
  { key: "name", label: "Nama lengkap", note: "Sesuai nama sehari-hari.", testId: "profil-name" },
  { key: "phone", label: "Nomor HP", note: "Untuk dihubungi pengurus.", type: "tel", testId: "profil-phone" },
  { key: "gender", label: "Jenis kelamin", note: "Pilih sesuai identitas.", options: [
    { value: "L", label: "Laki-laki" },
    { value: "P", label: "Perempuan" },
  ], testId: "profil-gender" },
  { key: "dob", label: "Tanggal lahir", note: "Dipakai untuk jenjang.", type: "date", testId: "profil-dob" },
  { key: "address", label: "Alamat", note: "Cukup nama jalan atau daerah.", full: true, type: "textarea", testId: "profil-address" },
];
const WHATSAPP_FIELD = {
  key: "whatsapp",
  label: "WhatsApp",
  note: "Kosongkan jika sama dengan No HP.",
  type: "tel",
  testId: "profil-whatsapp",
};
const INPUT_BASE = "h-11 w-full rounded-xl border px-3.5 text-sm text-[#14201A] outline-none focus:border-[#14633F]";
const OPTIONAL_INPUT_BASE = "bg-white border-[#8A948D]";

function isFilled(value) {
  return String(value ?? "").trim().length > 0;
}

function profileFieldsFrom(user) {
  return {
    name: user?.name || "",
    phone: user?.phone || "",
    whatsapp: user?.whatsapp || "",
    gender: user?.gender || "",
    dob: user?.dob || "",
    address: user?.address || "",
    birthplace: user?.birthplace || "",
    education: user?.education || "",
    occupation: user?.occupation || "",
    marital: user?.marital || "",
    hobby: user?.hobby || "",
    parent_name: user?.parent_name || "",
    email: user?.email || "",
  };
}

function reducedMotionEnabled() {
  return typeof window !== "undefined"
    && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

function ProfileField({ id, label, required, note, missing, pulse, className = "", style, children }) {
  return (
    <div
      className={`${className} ${pulse ? "profil-field-pulse" : ""}`}
      style={style}
      data-testid={`profil-field-${id}`}
    >
      <label htmlFor={id} className="text-sm font-semibold text-[#14201A]">
        {label} {required && <span className="text-[#A32A2A]">*</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {note && <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#7A847D]">{note}</p>}
      {missing && <p className="mt-1 text-[11.5px] font-medium text-[#946B12]">Belum diisi</p>}
    </div>
  );
}

export default function ProfilTab({
  user,
  cardPath = "/area/peserta/kartu-anggota",
  focusMissing = false,
  onFocusMissingHandled,
  onOpenTutorial = null,
  onOpenBantuan = null,
  onOpenLogout = null,
  tutorialBaru = false,
}) {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fileRef = useRef(null);
  const formRef = useRef(null);
  const fieldRefs = useRef({});
  const focusRequestHandled = useRef(false);
  const displayedProgressRef = useRef(0);
  const [photo, setPhoto] = useState(null);
  const [f, setF] = useState(() => profileFieldsFrom(user));
  const [savedFields, setSavedFields] = useState(() => profileFieldsFrom(user));
  const [saving, setSaving] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [opsionalBuka, setOpsionalBuka] = useState(false);
  const [tipsTampil, setTipsTampil] = useState(() => bacaTipsTampil());
  const [leaving, setLeaving] = useState(false);
  const [highlightField, setHighlightField] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(reducedMotionEnabled);
  const [barStarted, setBarStarted] = useState(false);
  const [displayedProgress, setDisplayedProgress] = useState(0);
  const [progressStripVisible, setProgressStripVisible] = useState(() => {
    const initial = profileFieldsFrom(user);
    return getProfileCompleteness(initial).percentage < 100;
  });

  const progress = getProfileCompleteness(savedFields).percentage;
  const progressCompleteAnimationDone = progress === 100 && displayedProgress === 100;
  const filledOptionalCount = OPTIONAL_FIELDS.filter((field) => isFilled(f[field.key])).length;
  const missingOptionalCount = OPTIONAL_FIELDS.length - filledOptionalCount;
  const optionalHeadingOrder = REQUIRED_DEFINITIONS.length + filledOptionalCount;
  const optionalOrders = useMemo(() => {
    let filledIndex = 0;
    let missingIndex = 0;
    return Object.fromEntries(OPTIONAL_FIELDS.map((field) => {
      if (isFilled(f[field.key])) {
        return [field.key, REQUIRED_DEFINITIONS.length + filledIndex++];
      }
      return [field.key, optionalHeadingOrder + 1 + missingIndex++];
    }));
  }, [f, optionalHeadingOrder]);
  const initials = (user?.name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const metadata = [
    (user?.roles || []).map(roleLabel).filter(Boolean).join(" · "),
    user?.jenjang,
    user?.member_id ? `ID anggota: ${user.member_id}` : "",
  ].filter(Boolean).join(" · ");
  const canShowMemberCard = hasMemberCard(user);

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return undefined;
    const onChange = (event) => setReducedMotion(event.matches);
    if (query.addEventListener) query.addEventListener("change", onChange);
    else query.addListener(onChange);
    return () => {
      if (query.removeEventListener) query.removeEventListener("change", onChange);
      else query.removeListener(onChange);
    };
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/me/photo")
      .then(({ data }) => { if (active) setPhoto(data.photo || null); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setBarStarted(true);
      return undefined;
    }
    const frame = requestAnimationFrame(() => setBarStarted(true));
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      displayedProgressRef.current = progress;
      setDisplayedProgress(progress);
      return undefined;
    }
    const startValue = displayedProgressRef.current;
    let startTime;
    let frame;
    const animate = (time) => {
      if (startTime === undefined) startTime = time;
      const ratio = Math.min((time - startTime) / 600, 1);
      const eased = 1 - ((1 - ratio) ** 3);
      const next = Math.round(startValue + ((progress - startValue) * eased));
      displayedProgressRef.current = next;
      setDisplayedProgress(next);
      if (ratio < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [progress, reducedMotion]);

  useEffect(() => {
    if (progress < 100) {
      setProgressStripVisible(true);
      return undefined;
    }
    if (reducedMotion) {
      setProgressStripVisible(false);
      return undefined;
    }
    const timer = setTimeout(
      () => setProgressStripVisible(false),
      850,
    );
    return () => clearTimeout(timer);
  }, [progress, reducedMotion]);

  const set = (key, value) => setF((current) => ({ ...current, [key]: value }));
  const bindField = (key) => (node) => { fieldRefs.current[key] = node; };

  const focusField = useCallback((key) => {
    const node = fieldRefs.current[key];
    if (!node) return;
    formRef.current?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
    const focusDelay = reducedMotion ? 0 : 280;
    setTimeout(() => {
      node.focus({ preventScroll: true });
      setHighlightField(null);
      requestAnimationFrame(() => setHighlightField(key));
      setTimeout(() => setHighlightField((current) => (current === key ? null : current)), 650);
    }, focusDelay);
  }, [reducedMotion]);

  const completeProfile = useCallback(() => {
    const completeness = getProfileCompleteness(f);
    const firstMissingOptional = OPTIONAL_FIELDS.find(
      (field) => completeness.missingFields.includes(field.key),
    )?.key;
    const firstMissing = firstMissingOptional || completeness.firstMissing;
    if (firstMissing) focusField(firstMissing);
  }, [f, focusField]);

  useEffect(() => {
    if (!(focusMissing || location.state?.focusMissing)) {
      focusRequestHandled.current = false;
      return;
    }
    if (focusRequestHandled.current) return;
    focusRequestHandled.current = true;
    completeProfile();
    onFocusMissingHandled?.();
    if (location.state?.focusMissing) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [
    completeProfile,
    focusMissing,
    location.pathname,
    location.search,
    location.state?.focusMissing,
    navigate,
    onFocusMissingHandled,
  ]);

  const onPickPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 320);
      await api.post("/me/photo", { photo: dataUrl });
      setPhoto(dataUrl);
      toast.success("Foto diperbarui");
    } catch (error) {
      toast.error(error.message || "Gagal mengunggah foto");
    }
    event.target.value = "";
  };

  const removePhoto = async () => {
    try {
      await api.post("/me/photo", { photo: null });
      setPhoto(null);
      toast.success("Foto dihapus");
    } catch {
      toast.error("Gagal menghapus foto");
    }
  };

  const save = async () => {
    const firstRequiredMissing = REQUIRED_FIELDS.find((key) => !isFilled(f[key]));
    if (firstRequiredMissing) {
      toast.error("Mohon lengkapi semua data wajib.");
      focusField(firstRequiredMissing);
      return;
    }
    const email = String(f.email || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Format email belum benar.");
      focusField("email");
      return;
    }
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(f).map(([key, value]) => [key, String(value || "").trim()]),
      );
      const { data } = await api.patch("/me/profile", payload);
      const updated = profileFieldsFrom(data);
      setF(updated);
      setSavedFields(updated);
      await refresh();
      toast.success("Profil berhasil disimpan.");
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    } finally {
      setSaving(false);
    }
  };

  const openMemberCard = () => {
    if (leaving) return;
    setLeaving(true);
    const delay = reducedMotion ? 0 : 150;
    setTimeout(() => navigate(cardPath, { state: { fromProfile: true } }), delay);
  };

  const renderField = (definition, {
    order,
    required = false,
    optional = false,
    full = false,
  } = {}) => {
    const { key, label, note, testId, type, options } = definition;
    const missing = optional && !isFilled(f[key]);
    const controlClass = `${INPUT_BASE} ${missing ? "border-[#E0A82E] bg-[#FFFAEB]" : OPTIONAL_INPUT_BASE}`;
    const controlProps = {
      id: `profil-${key}`,
      ref: bindField(key),
      value: f[key],
      onChange: (event) => set(key, event.target.value),
      className: controlClass,
      "data-testid": testId || `profil-${key}`,
      autoComplete: key === "name" ? "name" : undefined,
    };
    let control;
    if (options) {
      control = (
        <select {...controlProps}>
          <option value="">Pilih {label.toLowerCase()}</option>
          {isFilled(f[key]) && !options.some((option) => (
            (typeof option === "string" ? option : option.value) === f[key]
          )) && <option value={f[key]}>{f[key]}</option>}
          {options.map((option) => {
            const value = typeof option === "string" ? option : option.value;
            const optionLabel = typeof option === "string" ? option : option.label;
            return <option key={value} value={value}>{optionLabel}</option>;
          })}
        </select>
      );
    } else if (type === "textarea") {
      control = <textarea {...controlProps} rows={3} className={`${controlClass} h-[88px] resize-y py-2.5`} />;
    } else {
      control = <input {...controlProps} type={type || "text"} />;
    }
    return (
      <ProfileField
        key={key}
        id={`profil-${key}`}
        label={label}
        required={required}
        note={note}
        missing={missing}
        pulse={highlightField === key}
        className={full ? "md:col-span-2" : ""}
        style={{ order: order ?? 0 }}
      >
        {control}
      </ProfileField>
    );
  };

  const optionalWhatsappOrder = REQUIRED_DEFINITIONS.length + OPTIONAL_FIELDS.length
    + (missingOptionalCount > 0 ? 1 : 0);

  return (
    <div
      className={`profil-page-enter mx-auto w-full max-w-[560px] space-y-4 ${leaving ? "profil-page-exit pointer-events-none" : ""}`}
      data-testid="profil-page"
    >
      <h1 className="font-heading text-2xl font-bold text-[#14201A]">Profil saya</h1>

      <section className="rounded-2xl border border-[#E7E3D8] bg-white p-4 sm:p-5" data-testid="profil-identity-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="relative h-14 w-14 shrink-0">
              <div className="h-14 w-14 overflow-hidden rounded-full border border-[#14633F]/20 bg-[#E3F3EA]">
                {photo ? (
                  <img src={photo} alt={`Foto ${user?.name || "peserta"}`} className="h-full w-full object-cover" data-testid="profil-photo" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-lg font-bold text-[#0E4E31]">
                    {initials}
                  </span>
                )}
              </div>
              <button
                type="button"
                data-testid="profil-photo-pick"
                onClick={() => fileRef.current?.click()}
                aria-label="Ubah foto profil"
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#14633F] text-white shadow transition-colors duration-[120ms] hover:bg-[#0E4E31] motion-reduce:transition-none"
              >
                <Camera size={12} />
              </button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={onPickPhoto} />
            </div>
            <div className="min-w-0">
              <div className="truncate font-heading text-[19px] font-bold text-[#14201A]">{user?.name || "Peserta"}</div>
              <p className="mt-0.5 truncate text-xs text-[#7A847D]">{metadata}</p>
              {photo && (
                <button
                  type="button"
                  data-testid="profil-photo-remove"
                  onClick={removePhoto}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#A32A2A] transition-colors duration-[120ms] hover:text-[#7E1D1D] motion-reduce:transition-none"
                >
                  <Trash2 size={11} /> Hapus foto
                </button>
              )}
            </div>
          </div>
          {canShowMemberCard && (
            <button
              type="button"
              data-testid="profil-member-card"
              onClick={openMemberCard}
              className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[#14633F] px-3 text-sm font-semibold text-[#0E4E31] transition-colors duration-[120ms] hover:bg-[#E3F3EA] motion-reduce:transition-none sm:w-auto"
            >
              <CreditCard size={16} /> Kartu anggota
            </button>
          )}
        </div>
      </section>

      {progressStripVisible && (
        <section
          className={`profil-progress-strip overflow-hidden rounded-[14px] bg-[#FBF1D6] ${progressCompleteAnimationDone ? "max-h-0 p-0 opacity-0" : "max-h-24 px-4 py-3 opacity-100"}`}
          data-testid="profil-completeness"
          aria-hidden={progressCompleteAnimationDone}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#6B4500]">Data kamu {displayedProgress}% lengkap</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E9D9A6]">
                <div
                  className="profil-progress-fill h-full rounded-full bg-[#D39A22]"
                  style={{ width: `${barStarted ? progress : 0}%` }}
                  data-testid="profil-completeness-progress"
                />
              </div>
            </div>
            <button
              type="button"
              data-testid="profil-complete-button"
              onClick={completeProfile}
              className="h-9 shrink-0 rounded-lg bg-[#14633F] px-3 text-sm font-semibold text-white transition-colors duration-[120ms] hover:bg-[#0E4E31] motion-reduce:transition-none"
            >
              Lengkapi
            </button>
          </div>
        </section>
      )}

      <section
        ref={formRef}
        className="scroll-mt-4 rounded-2xl border border-[#E7E3D8] bg-white p-4 sm:p-5"
        data-testid="profil-data-form"
      >
        <h2 className="mb-4 text-[11px] font-bold tracking-[0.13em] text-[#14633F]">DATA DIRI</h2>
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2">
          {REQUIRED_DEFINITIONS.map((definition, index) => renderField(definition, {
            order: index,
            required: true,
            full: definition.full,
          }))}
          <div className="col-span-full border-t border-[#ECEAE4] pt-1">
            <button
              type="button"
              data-testid="profil-opsional-toggle"
              onClick={() => setOpsionalBuka((v) => !v)}
              aria-expanded={opsionalBuka}
              className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm font-semibold text-[#14201A]"
            >
              <span>
                Data tambahan (opsional)
                {missingOptionalCount > 0 && (
                  <span
                    className="ml-2 text-xs font-medium text-[#98A29C]"
                    data-testid="profil-incomplete-optional-heading"
                  >
                    {missingOptionalCount} belum diisi
                  </span>
                )}
              </span>
              <ChevronRight
                size={17}
                className={`shrink-0 text-[#98A29C] transition-transform ${opsionalBuka ? "rotate-90" : ""}`}
              />
            </button>
            {opsionalBuka && (
              <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2">
                {OPTIONAL_FIELDS.map((definition) => renderField(definition, { optional: true }))}
                {renderField(WHATSAPP_FIELD, { optional: true })}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          data-testid="profil-save"
          onClick={save}
          disabled={saving}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#14633F] font-semibold text-white transition-colors duration-[120ms] hover:bg-[#0E4E31] disabled:opacity-60 motion-reduce:transition-none"
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
          Simpan profil
        </button>
      </section>

      {(onOpenTutorial || onOpenBantuan) && (
        <div className="overflow-hidden rounded-2xl border border-[#E7E3D8] bg-white">
          {onOpenTutorial && (
            <button
              type="button"
              data-testid="profil-tutorial-video"
              onClick={onOpenTutorial}
              className="flex w-full items-center justify-between gap-2 border-b border-[#F0EEE8] p-4 text-left transition-colors hover:bg-[#FAFAF7]"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-[#14201A]">
                <PlayCircle size={16} className="text-[#14633F]" /> Tutorial video
                {tutorialBaru && (
                  <span className="rounded-full bg-[#FBF1D6] px-2 py-0.5 text-[11px] font-bold text-[#6B4500]">Baru</span>
                )}
              </span>
              <ChevronRight size={18} className="text-[#5F6B63]" />
            </button>
          )}
          {onOpenBantuan && (
            <button
              type="button"
              data-testid="profil-bantuan"
              onClick={onOpenBantuan}
              className="flex w-full items-center justify-between gap-2 p-4 text-left transition-colors hover:bg-[#FAFAF7]"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-[#14201A]">
                <LifeBuoy size={16} className="text-[#14633F]" /> Pusat Bantuan
              </span>
              <ChevronRight size={18} className="text-[#5F6B63]" />
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        data-testid="profil-about-open"
        onClick={() => setShowAbout(true)}
        className="flex w-full items-center justify-between rounded-2xl border border-[#E7E3D8] bg-white p-4 text-left transition-colors duration-[120ms] hover:border-[#14633F] motion-reduce:transition-none"
      >
        <span className="inline-flex items-center gap-2 font-semibold text-[#14201A]">
          <Info size={16} className="text-[#14633F]" /> Tentang aplikasi
        </span>
        <ChevronRight size={18} className="text-[#5F6B63]" />
      </button>

      {onOpenLogout && (
        <button
          type="button"
          data-testid="profil-keluar"
          onClick={onOpenLogout}
          className="flex w-full items-center justify-between rounded-2xl border border-[#F3D6D3] bg-white p-4 text-left transition-colors hover:bg-[#FBE5E3]"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-[#A32A2A]">
            <LogOut size={16} /> Keluar
          </span>
          <ChevronRight size={18} className="text-[#5F6B63]" />
        </button>
      )}

      <div className="rounded-2xl border border-[#E7E3D8] bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#14201A]">Tampilkan tips</p>
            <p className="mt-0.5 text-xs text-[#5F6B63]">Kartu tips kecil di atas daftar tiap halaman.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={tipsTampil}
            aria-label="Tampilkan tips"
            data-testid="profil-tips-switch"
            onClick={() => {
              const baru = !tipsTampil;
              setTipsTampil(baru);
              simpanTipsTampil(baru);
              window.dispatchEvent(new Event("tips-tampil-berubah"));
            }}
            className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 motion-reduce:transition-none ${
              tipsTampil ? "bg-[#14633F]" : "bg-[#D9D4C5]"
            }`}
          >
            <span className={`h-5 w-5 rounded-full bg-white transition-transform duration-150 motion-reduce:transition-none ${
              tipsTampil ? "translate-x-5" : "translate-x-0"
            }`} />
          </button>
        </div>
      </div>

      {showAbout && <AboutApp onClose={() => setShowAbout(false)} />}
    </div>
  );
}
