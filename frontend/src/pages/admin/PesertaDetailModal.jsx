import { useEffect, useRef, useState } from "react";
import {
  X, Loader2, Save, KeyRound, ArrowRightLeft, Power, Camera, MoreHorizontal, Trash2, ChevronRight,
  Phone, MessageCircle, Mail, MapPin, GraduationCap, User as UserIcon, HeartHandshake,
  QrCode, Printer, Download, ClipboardList, History, CalendarDays, CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { PARTICIPANTS } from "@/constants/testIds";
import { waNumber } from "@/components/ContactButtons";
import { DateField } from "@/components/DateField";
import Modal from "@/components/Modal";
import {
  EDUCATION_OPTIONS, MUBALIGH_OPTIONS, MARITAL_OPTIONS, ACTION_LABELS,
  genderLabel, statusBadge, formatTanggal, formatDateTime, maritalLabel, jenjangLabel, kategoriDariStatus,
} from "./adminUtils";

const inp = "w-full h-[46px] px-3.5 rounded-xl border border-[#8A948D] text-base outline-none focus:border-[#14633F] bg-white";
const lbl = "text-xs font-semibold text-[#5F6B63] mb-1 block";
const card = "bg-white rounded-2xl border border-[#E7E3D8]";

const TABS = [
  { key: "profil", label: "Profil", icon: UserIcon },
  { key: "kehadiran", label: "Kehadiran", icon: ClipboardList },
  { key: "qr", label: "QR", icon: QrCode },
  { key: "riwayat", label: "Riwayat", icon: History },
];

const ROLE_NAMES = { admin: "Admin", pengurus: "Pengurus", peserta: "Peserta", guru: "Guru" };
const PROFILE_EDUCATION_OPTIONS = [...new Set([
  ...EDUCATION_OPTIONS,
  "Belum sekolah", "TK / PAUD", "SD / MI", "SMP / MTs", "SMA / SMK / MA",
  "D1 – D3", "S1 / D4", "Lainnya",
])];
const OCCUPATION_OPTIONS = [
  "Pelajar / mahasiswa", "Belum bekerja", "Karyawan swasta", "PNS / ASN / TNI / Polri",
  "Wiraswasta / pengusaha", "Pedagang", "Petani / peternak / nelayan", "Guru / dosen",
  "Tenaga kesehatan", "Buruh / pekerja harian", "Ibu rumah tangga", "Pensiunan", "Lainnya",
];
const HOBBY_OPTIONS = [
  "Olahraga", "Musik", "Seni dan desain", "Memasak", "Komputer / IT", "Foto dan video",
  "Berbicara di depan umum (MC)", "Menulis", "Mengajar", "Teknik / perbengkelan", "Lainnya",
];
const PARTICIPANT_STATUS_OPTIONS = ["Baru", "Tetap", "Pindahan", "Tamu"];
const STATUS_ABSEN = {
  hadir: { label: "Hadir", cls: "bg-[#E3F3EA] text-[#0E4E31]" },
  izin: { label: "Izin", cls: "bg-[#FBF1D6] text-[#6B4500]" },
  sakit: { label: "Sakit", cls: "bg-[#E3EEFB] text-[#1D4F91]" },
  alpha: { label: "Alpha", cls: "bg-[#FBE5E3] text-[#A32A2A]" },
  belum_diabsen: { label: "Belum diabsen", cls: "bg-[#F0EEE6] text-[#5F6B63]" },
};
const LOG_COLORS = {
  login: "bg-[#D9F2F4] text-[#1D4F91]",
  buat_akun: "bg-[#E3F3EA] text-[#0E4E31]",
  hapus_akun: "bg-[#FBE5E3] text-[#A32A2A]",
  reset_sandi: "bg-[#FBF1D6] text-[#6B4500]",
  pindah_sambung: "bg-[#ECE4FB] text-[#4C2A9B]",
};

function InfoRow({ label, value }) {
  const isEmpty = value === null || value === undefined || value === "";
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#5F6B63]">{label}</div>
      <div className={`mt-0.5 break-words text-sm font-medium ${isEmpty ? "text-[#AEB5B0]" : "text-[#14201A]"}`}>{isEmpty ? "-" : value}</div>
    </div>
  );
}

function currentMonthSummary(activities, now = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  const monthKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const todayKey = `${monthKey}-${pad(now.getDate())}`;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const finished = (activities || []).filter((activity) => {
    const date = String(activity.date || "").slice(0, 10);
    if (!date.startsWith(`${monthKey}-`) || date > todayKey) return false;
    if (date < todayKey) return true;
    const endTime = activity.end_time;
    if (!endTime) return false;
    const [hours, minutes] = String(endTime).split(":").map(Number);
    return Number.isFinite(hours) && Number.isFinite(minutes) && hours * 60 + minutes <= nowMinutes;
  });
  const counts = finished.reduce((result, activity) => {
    if (activity.status === "hadir") result.hadir += 1;
    else if (activity.status === "izin" || activity.status === "sakit") result.izin += 1;
    else if (activity.status === "alpha" || activity.status === "alpa") result.alpa += 1;
    return result;
  }, { hadir: 0, izin: 0, alpa: 0 });
  return {
    ...counts,
    total: finished.length,
    percent: finished.length ? Math.round((counts.hadir / finished.length) * 100) : 0,
    label: new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(now),
  };
}

function ProfileBlock({ title, onEdit, children, testid }) {
  return (
    <section className={`${card} p-4`} data-testid={testid}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold tracking-[0.12em] text-[#14633F]">{title}</h3>
        {onEdit && (
          <button type="button" data-testid={testid === "detail-profile-identity" ? "button-start-edit" : `${testid}-edit`}
            onClick={onEdit} className="h-8 rounded-lg px-2.5 text-xs font-semibold text-[#0E4E31] transition-colors duration-[120ms] hover:bg-[#E3F3EA] motion-reduce:transition-none">
            Ubah
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function ParticipantActionCard({ user }) {
  if (!user) return null;
  const badge = statusBadge(user.status, user.needs_completion);
  const initials = (user.name || "?").split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="mb-4 flex items-center gap-3 rounded-[14px] bg-[#F6F4EE] p-3" data-testid="participant-action-card">
      <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E3F3EA] text-sm font-bold text-[#0E4E31]">
        {user.photo ? <img src={user.photo} alt={user.name} className="h-full w-full object-cover" /> : initials}
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-bold text-[#14201A]">{user.name}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${badge.cls}`}>{badge.label}</span>
          {(user.roles || []).map((role) => (
            <span key={role} className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#5F6B63]">{ROLE_NAMES[role] || role}</span>
          ))}
        </div>
        <div className="mt-1 truncate text-[11px] text-[#5F6B63]">
          {user.jenjang ? jenjangLabel(user.jenjang) : "-"} · {user.username || "-"}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color = "text-[#14201A]" }) {
  return (
    <div className="rounded-xl border border-[#E7E3D8] bg-white p-3 text-center">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5F6B63]">{label}</div>
      <div className={`mt-0.5 text-lg font-bold tabular-nums ${color}`}>{value}</div>
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#E7E3D8] bg-[#F6F4EE] px-4 py-8 text-center">
      <Icon size={22} className="text-[#5F6B63]" />
      <p className="text-sm text-[#5F6B63]">{text}</p>
    </div>
  );
}

export default function PesertaDetailModal({ userId, initialTab = "profil", kelompokList, canManageRoles = true, canResetPassword = false, canDelete = false, onClose, onChanged, onReloadList }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [tab, setTab] = useState(initialTab);
  const [editing, setEditing] = useState(false);
  const [editingSection, setEditingSection] = useState("identity");
  const editSectionRefs = useRef({});
  const [animatedAttendancePercent, setAnimatedAttendancePercent] = useState(0);
  const [attendanceBarPercent, setAttendanceBarPercent] = useState(0);
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsCloseRequestRef = useRef(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [hapusConfirm, setHapusConfirm] = useState(false);
  const [deactivateConfirm, setDeactivateConfirm] = useState(false);
  const [qrActionOpen, setQrActionOpen] = useState(false);
  const [gagal, setGagal] = useState(false);
  const [statusLogin, setStatusLogin] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [resetResult, setResetResult] = useState(null);
  const [moveTarget, setMoveTarget] = useState(undefined);
  const [moveConfirm, setMoveConfirm] = useState(false);
  const [moveKeterangan, setMoveKeterangan] = useState("");
  const [report, setReport] = useState(null);
  const [logs, setLogs] = useState(null);
  const [jenjangList, setJenjangList] = useState([]);
  const [wali, setWali] = useState(null);
  const [tautkan, setTautkan] = useState(null); // "ayah" | "ibu" | "wali" | null
  const [waliQ, setWaliQ] = useState("");
  const [waliCandidates, setWaliCandidates] = useState([]);
  const [lepasWali, setLepasWali] = useState(null);
  const fileRef = useRef(null);

  const loadWali = () =>
    api.get(`/admin/users/${userId}/wali`)
      .then(({ data }) => setWali(data))
      .catch(() => setWali({ rows: [], saran: null }));

  useEffect(() => { loadWali(); /* eslint-disable-next-line */ }, [userId]);

  useEffect(() => {
    if (!tautkan) return undefined;
    let alive = true;
    const t = setTimeout(() => {
      api.get("/admin/users")
        .then(({ data }) => {
          if (!alive) return;
          const term = waliQ.trim().toLowerCase();
          setWaliCandidates((data || [])
            .filter((u) => u.id !== userId && u.roles?.includes("peserta"))
            .filter((u) => !term
              || (u.name || "").toLowerCase().includes(term)
              || (u.username || "").toLowerCase().includes(term)
              || (u.phone || "").toLowerCase().includes(term))
            .slice(0, 20));
        })
        .catch(() => { if (alive) setWaliCandidates([]); });
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [tautkan, waliQ, userId]);

  const tautkanWali = async (waliId, hubungan) => {
    try {
      const { data } = await api.post(`/admin/users/${userId}/wali`, { wali_id: waliId, hubungan });
      setWali((prev) => ({ ...prev, rows: data.rows }));
      setTautkan(null);
      setWaliQ("");
      toast.success("Orang tua ditautkan");
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const lepasTautan = async (hubungan) => {
    try {
      const { data } = await api.delete(`/admin/users/${userId}/wali/${hubungan}`);
      setWali((prev) => ({ ...prev, rows: data.rows }));
      setLepasWali(null);
      toast.success("Tautan dilepas");
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  useEffect(() => {
    api.get("/program/jenjang").then(({ data }) => setJenjangList(data.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!canDelete) return;
    api.get(`/admin/users/${userId}/status-login`)
      .then(({ data }) => setStatusLogin(data))
      .catch(() => setStatusLogin(false));
  }, [userId, canDelete]);

  const load = () =>
    api.get(`/admin/users/${userId}`, { timeout: 15000 })
      .then(({ data }) => { setData(data); setForm(data); setGagal(false); })
      .catch((e) => {
        // Id basi (404/410): pesan ramah, tutup panel, muat ulang daftar.
        const status = e.response?.status;
        if (status === 404 || status === 410) {
          setGagal(true);
          toast.error("Data sudah tidak tersedia");
          onClose?.();
          onChanged?.();
          return;
        }
        // Jangan menggantung di "Memuat data…": tampilkan pesan + tombol coba lagi.
        setGagal(true);
        if (status) {
          toast.error(formatApiErrorDetail(e.response?.data?.detail));
        }
      });

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [userId]);

  useEffect(() => {
    setTab(initialTab);
    setEditing(false);
  }, [initialTab]);

  useEffect(() => {
    let alive = true;
    setReport(null);
    api.get(`/admin/laporan/peserta/${userId}`)
      .then(({ data }) => { if (alive) setReport(data); })
      .catch(() => { if (alive) setReport(false); });
    return () => { alive = false; };
  }, [userId]);

  useEffect(() => {
    if (tab !== "riwayat" || logs !== null) return;
    let alive = true;
    api.get("/admin/logs?limit=500")
      .then(({ data }) => { if (alive) setLogs(data); })
      .catch(() => { if (alive) setLogs(false); });
    return () => { alive = false; };
  }, [tab, logs]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleRole = (r) => {
    setForm((f) => {
      const roles = new Set(f.roles || []);
      if (roles.has(r)) roles.delete(r); else roles.add(r);
      return { ...f, roles: Array.from(roles) };
    });
  };

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) { toast.error("Ukuran foto maksimal 1.5 MB"); return; }
    const reader = new FileReader();
    reader.onload = () => set("photo", reader.result);
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!form.name?.trim()) { toast.error("Nama wajib diisi"); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name, nickname: form.nickname || "", username: form.username || "",
        email: form.email || "", phone: form.phone || "",
        whatsapp: form.whatsapp || "", dob: form.dob || "", birthplace: form.birthplace || "",
        address: form.address || "", gender: form.gender || "",
        education: form.education || "", occupation: form.occupation || "",
        hobby: form.hobby || "", parent_name: form.parent_name || "",
        member_id: form.member_id || "", group_origin: form.group_origin || "",
        participant_status: form.participant_status || "",
        joined_at: form.joined_at || "", mubaligh: form.mubaligh || "",
        marital: form.marital || "",
        jenjang: form.jenjang || "",
        nomor_wa_wali: form.nomor_wa_wali || "",
        pengajar: Boolean(form.pengajar),
        photo: form.photo ?? null, roles: form.roles, kelompok_id: form.kelompok_id || null,
        needs_completion: false,
      };
      await api.patch(`/admin/users/${userId}`, payload);
      toast.success("Data peserta disimpan");
      setEditing(false);
      onChanged?.();
      load();
      // Muat ulang daftar & hitungan tab supaya peserta langsung pindah tab.
      onReloadList?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setSaving(false);
    }
  };

  const doReset = async () => {
    setResetConfirm(false);
    setBusy("reset");
    try {
      const { data } = await api.post(`/admin/users/${userId}/reset-password`);
      setResetResult({ password: data.sandi_sementara, username: data.username });
      setStatusLogin((current) => ({ ...current, sandi_masih_default: true, wajib_ganti: true }));
      onChanged?.();
      load();
      return true;
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      return false;
    } finally {
      setBusy("");
    }
  };

  const toggleStatus = async () => {
    const next = data.status === "active" ? "nonaktif" : "active";
    setBusy("status");
    try {
      await api.patch(`/admin/users/${userId}`, { status: next });
      toast.success(next === "active" ? "Peserta diaktifkan kembali" : "Peserta dinonaktifkan sementara");
      setDeactivateConfirm(false);
      onChanged?.();
      load();
      return true;
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      return false;
    } finally {
      setBusy("");
    }
  };

  const setStatusTo = async (next) => {
    if ((data.status || "active") === next) return;
    setBusy("status");
    try {
      await api.patch(`/admin/users/${userId}`, { status: next });
      const label = next === "active" ? "Aktif"
        : next === "nonaktif" ? "Nonaktif Sementara"
          : next === "calon" ? "Calon Peserta" : "Pindah";
      toast.success(`Status akun diubah menjadi ${label}`);
      onChanged?.();
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setBusy("");
    }
  };

  const doMove = async () => {
    const kid = moveTarget !== undefined ? moveTarget : (form.kelompok_id || "");
    setMoveConfirm(false);
    setBusy("move");
    try {
      await api.post(`/admin/users/${userId}/move`, {
        kelompok_id: kid || null,
        keterangan: moveKeterangan.trim() || null,
      });
      set("kelompok_id", kid || null);
      setMoveKeterangan("");
      setMoveTarget(undefined);
      toast.success("Pindah sambung berhasil");
      onChanged?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setBusy("");
    }
  };

  const printQr = (elementId = `peserta-qr-${userId}`) => {
    const svg = document.getElementById(elementId);
    if (!svg) return;
    const win = window.open("", "_blank", "width=520,height=640");
    if (!win) { toast.error("Izinkan pop-up untuk mencetak QR."); return; }
    const safeName = (data?.name || "Peserta").replace(/[<>&]/g, "");
    win.document.write(
      `<!doctype html><html><head><title>QR ${safeName}</title>` +
      `<style>body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:32px;margin:0}` +
      `h1{font-size:18px;margin:0}p{font-size:12px;color:#5F6B63;margin:0}svg{width:280px;height:280px}</style></head><body>` +
      `<h1>${safeName}</h1>` +
      `<p>Kartu identitas peserta E-KERTALANGU</p>` +
      svg.outerHTML +
      `<p>EKT:${userId}</p>` +
      `</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
  };

  const downloadQr = (elementId = `peserta-qr-${userId}`) => {
    const svg = document.getElementById(elementId);
    if (!svg) return;
    const source = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr-${(data?.name || "peserta").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const badge = data ? statusBadge(data.status, data.needs_completion) : null;
  const kelompokName = data?.kelompok_name
    || kelompokList?.find((k) => k.id === data?.kelompok_id)?.name
    || null;
  const six = report && report !== false ? report.six_months : null;
  const activities = report && report !== false ? (report.activities || []) : [];
  const monthSummary = currentMonthSummary(activities);
  const participantLogs = (logs || []).filter((l) => l.target === userId);

  const startEditing = (section) => {
    setEditingSection(section);
    setTab("profil");
    setEditing(true);
  };

  useEffect(() => {
    if (!editing || tab !== "profil") return undefined;
    const frame = requestAnimationFrame(() => {
      editSectionRefs.current[editingSection]?.scrollIntoView({
        behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [editing, editingSection, tab]);

  useEffect(() => {
    if (tab !== "profil") return undefined;
    setAnimatedAttendancePercent(0);
    setAttendanceBarPercent(0);
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setAnimatedAttendancePercent(monthSummary.percent);
      setAttendanceBarPercent(monthSummary.percent);
      return undefined;
    }
    const start = performance.now();
    let frame;
    const countUp = (time) => {
      const progress = Math.min((time - start) / 600, 1);
      setAnimatedAttendancePercent(Math.round(monthSummary.percent * progress));
      if (progress < 1) frame = requestAnimationFrame(countUp);
    };
    frame = requestAnimationFrame(countUp);
    const barTimer = setTimeout(() => setAttendanceBarPercent(monthSummary.percent), 20);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(barTimer);
    };
  }, [tab, monthSummary.percent]);

  const doHapus = async () => {
    try {
      await api.delete(`/admin/users/${userId}`);
      toast.success("Akun dihapus");
      setHapusConfirm(false);
      onClose?.();
      onChanged?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const chooseParticipantAction = (action) => {
    setPendingAction(action);
    actionsCloseRequestRef.current?.();
  };

  const closeActions = () => {
    setActionsOpen(false);
    const action = pendingAction;
    setPendingAction(null);
    if (action === "edit") startEditing("identity");
    else if (action === "move") { setMoveTarget(undefined); setMoveConfirm(true); }
    else if (action === "qr") setQrActionOpen(true);
    else if (action === "reset") setResetConfirm(true);
    else if (action === "deactivate") setDeactivateConfirm(true);
    else if (action === "delete") setHapusConfirm(true);
  };

  const menuActions = data ? [
    canManageRoles && { key: "edit", label: "Ubah data", description: "Nama, kontak, kelompok, foto", icon: UserIcon },
    canManageRoles && { key: "move", label: "Pindah sambung", description: "Pindahkan ke kelompok lain", icon: ArrowRightLeft },
    { key: "qr", label: "QR barcode", description: "Lihat, cetak, dan unduh QR permanen", icon: QrCode },
    canResetPassword && { key: "reset", label: "Reset sandi", description: "Sandi sementara memakai tanggal lahir", icon: KeyRound },
    canManageRoles && {
      key: "deactivate",
      label: data.status === "active" ? "Nonaktifkan sementara" : "Aktifkan kembali",
      description: data.status === "active" ? "Tidak tampil sebagai peserta aktif" : "Tampilkan kembali sebagai peserta aktif",
      icon: Power,
    },
    canDelete && { key: "delete", label: "Hapus akun", description: "Hapus permanen akun beserta datanya", icon: Trash2, danger: true },
  ].filter(Boolean) : [];
  const regularMenuActions = menuActions.filter((action) => !action.danger);
  const deleteMenuActions = menuActions.filter((action) => action.danger);
  const accountCard = (testid) => (
    <section className={`${card} p-4`} data-testid={testid}>
      <h3 className="mb-3 text-[11px] font-bold tracking-[0.12em] text-[#14633F]">AKUN</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <InfoRow label="Peran" value={(data.roles || []).map((r) => ROLE_NAMES[r] || r).join(" · ")} />
        <InfoRow label="Status" value={data.status === "active" ? "Aktif" : "Belum aktif"} />
        <InfoRow
          label="Kata sandi"
          value={data.status === "pending" || data.must_change_password || statusLogin?.sandi_masih_default
            ? "Belum diganti"
            : "Sudah diganti"}
        />
      </div>
    </section>
  );

  return (
    <>
    <Modal
      onClose={onClose}
      testid="peserta-detail-modal"
      title="Detail peserta"
      closeTestId="button-close-detail"
      maxWidth={1040}
      hideClose
      bodyClassName="bg-[#F6F4EE] p-3 sm:p-5"
      header={(
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <h2 id="peserta-detail-modal-title" className="font-heading text-base font-bold leading-tight text-[#14201A]">Detail peserta</h2>
          <div className="flex shrink-0 items-center gap-1">
            {data && (
              <button
                type="button"
                onClick={() => setActionsOpen(true)}
                aria-label="Aksi peserta"
                title="Aksi peserta"
                data-testid="button-more-actions"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5F6B63] transition-colors duration-[120ms] hover:bg-[#F0EEE6] hover:text-[#0E4E31] motion-reduce:transition-none"
              >
                <MoreHorizontal size={20} />
              </button>
            )}
            <button data-testid="button-close-detail" onClick={onClose} aria-label="Tutup" className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5F6B63] transition-colors duration-[120ms] hover:bg-[#F0EEE6] motion-reduce:transition-none"><X size={20} /></button>
          </div>
        </div>
      )}
    >
        {!data ? (
          gagal ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-16 text-center">
              <p className="text-sm text-[#5F6B63]">Gagal memuat. Coba lagi.</p>
              <button type="button" data-testid="detail-retry"
                onClick={() => { setGagal(false); load(); }}
                className="min-h-11 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]">
                Coba lagi
              </button>
            </div>
          ) : (
            <div className="flex flex-1 justify-center p-16"><Loader2 className="animate-spin text-[#0E4E31]" size={30} /></div>
          )
        ) : (
          <div className="lg:grid lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-4">
            <aside className="mb-4 space-y-3 lg:mb-0">
              <section className={`${card} p-4 text-center`} data-testid="detail-identity-card">
                <div className="mx-auto flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-full bg-[#E3F3EA] text-2xl font-bold text-[#0E4E31]">
                  {data.photo ? <img src={data.photo} alt={data.name} className="h-full w-full object-cover" />
                    : (data.name || "?").split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase()}
                </div>
                <h3 className="mt-3 break-words text-base font-bold text-[#14201A]">{data.name}</h3>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>{badge.label}</span>
                  {(data.roles || []).map((r) => (
                    <span key={r} className="rounded-full bg-[#E3F3EA] px-2 py-0.5 text-[11px] font-medium text-[#14201A]">{ROLE_NAMES[r] || r}</span>
                  ))}
                  <span className="rounded-full bg-[#F0EEE6] px-2 py-0.5 text-[11px] font-medium text-[#5F6B63]">{data.participant_status || "-"}</span>
                </div>
                <div className="mt-2 break-words text-xs text-[#8A948D]">
                  {data.username || "-"} · ID anggota: {data.member_id || "-"}
                </div>
              </section>

              <section className={`${card} p-4`} data-testid="detail-month-attendance">
                <h3 className="text-sm font-semibold text-[#14201A]">Kehadiran · {monthSummary.label}</h3>
                {report === null ? (
                  <div className="mt-3 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={20} /></div>
                ) : (
                  <>
                    <div className="mt-2 text-3xl font-bold tabular-nums text-[#0E4E31]">{animatedAttendancePercent}%</div>
                    <p className="text-xs text-[#5F6B63]">
                      {monthSummary.total
                        ? `${monthSummary.hadir} dari ${monthSummary.total} kegiatan`
                        : "Belum ada kegiatan bulan ini"}
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E3F3EA]">
                      <div
                        className="h-full rounded-full bg-[#14633F] transition-[width] duration-[600ms] ease-out motion-reduce:transition-none"
                        style={{ width: `${attendanceBarPercent}%` }}
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      <StatCard label="Hadir" value={monthSummary.hadir} color="text-[#0E4E31]" />
                      <StatCard label="Izin" value={monthSummary.izin} color="text-[#6B4500]" />
                      <StatCard label="Alpa" value={monthSummary.alpa} color="text-[#A32A2A]" />
                    </div>
                  </>
                )}
              </section>

              <section className={`${card} p-4`} data-testid="detail-contact-card">
                <h3 className="mb-3 text-[11px] font-bold tracking-[0.12em] text-[#14633F]">HUBUNGI</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="min-w-0 text-center">
                    <button type="button" disabled={!data.phone && !data.whatsapp}
                      onClick={() => { const number = data.phone || data.whatsapp; if (number) window.location.href = `tel:${number.replace(/\s+/g, "")}`; }}
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#14633F] text-xs font-semibold text-[#0E4E31] transition-colors duration-[120ms] hover:bg-[#E3F3EA] disabled:opacity-45 motion-reduce:transition-none">
                      <Phone size={15} /> Telepon
                    </button>
                    <div className="mt-1 break-words text-xs text-[#5F6B63]">{data.phone || data.whatsapp || "-"}</div>
                  </div>
                  <div className="min-w-0 text-center">
                    <button type="button" disabled={!waNumber(data.whatsapp || data.phone)}
                      onClick={() => { const number = waNumber(data.whatsapp || data.phone); if (number) window.open(`https://wa.me/${number}`, "_blank", "noopener,noreferrer"); }}
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#14633F] text-xs font-semibold text-white transition-colors duration-[120ms] hover:bg-[#0E4E31] disabled:opacity-45 motion-reduce:transition-none">
                      <MessageCircle size={15} /> WhatsApp
                    </button>
                    <div className="mt-1 break-words text-xs text-[#5F6B63]">
                      {data.whatsapp || (data.phone ? `+${waNumber(data.phone)}` : "-")}
                    </div>
                  </div>
                </div>
              </section>
              <div className="hidden lg:block">{accountCard("detail-account-card-desktop")}</div>
            </aside>

            <div className="min-w-0">
              <div className="mb-3 flex gap-1 overflow-x-auto border-b border-[#E7E3D8]" role="tablist" aria-label="Bagian detail peserta">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.key;
                  return (
                    <button key={t.key} type="button" role="tab" aria-selected={active}
                      data-testid={`detail-tab-${t.key}`} onClick={() => setTab(t.key)}
                      className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 text-sm font-semibold transition-colors duration-[120ms] motion-reduce:transition-none ${
                        active ? "text-[#0E4E31]" : "text-[#5F6B63] hover:text-[#0E4E31]"
                      }`}>
                      <Icon size={15} /> {t.label}
                      <span className={`absolute inset-x-2 bottom-0 h-0.5 rounded-full transition-colors duration-[120ms] motion-reduce:transition-none ${active ? "bg-[#14633F]" : "bg-transparent"}`} />
                    </button>
                  );
                })}
              </div>
              <div className="min-w-0">
            {/* ---------------- PROFIL ---------------- */}
            {tab === "profil" && (
              <div className="space-y-3.5">
                {!editing ? (
                  <>
                    <ProfileBlock title="IDENTITAS" testid="detail-profile-identity" onEdit={canManageRoles ? () => startEditing("identity") : null}>
                      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
                        <InfoRow label="Nama panggilan" value={data.nickname} />
                        <InfoRow label="Jenis kelamin" value={genderLabel(data.gender)} />
                        <InfoRow label="Tempat lahir" value={data.birthplace} />
                        <InfoRow label="Tanggal lahir" value={data.dob ? formatTanggal(data.dob) : null} />
                        <InfoRow label="Pendidikan" value={data.education} />
                        <InfoRow label="Pekerjaan" value={data.occupation} />
                        <InfoRow label="Status pernikahan" value={maritalLabel(data.marital)} />
                        <InfoRow label="Hobi / keahlian" value={data.hobby} />
                      </div>
                    </ProfileBlock>

                    <div className="grid gap-3 md:grid-cols-2">
                      <ProfileBlock title="KELUARGA" testid="detail-profile-family" onEdit={canManageRoles ? () => startEditing("family") : null}>
                        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
                          <InfoRow label="Nama orang tua" value={data.parent_name} />
                          <InfoRow label="Nomor WA wali" value={data.nomor_wa_wali} />
                        </div>
                      </ProfileBlock>
                      <ProfileBlock title="KELOMPOK" testid="detail-profile-group" onEdit={canManageRoles ? () => startEditing("group") : null}>
                        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
                          <InfoRow label="Jenjang" value={data.jenjang ? jenjangLabel(data.jenjang) : null} />
                          <InfoRow label="Asal daerah" value={data.group_origin} />
                          <InfoRow label="Status peserta" value={data.participant_status} />
                          <InfoRow label="Tanggal bergabung" value={data.joined_at ? formatTanggal(data.joined_at) : null} />
                        </div>
                      </ProfileBlock>
                    </div>

                    <ProfileBlock title="KONTAK" testid="detail-profile-contact" onEdit={canManageRoles ? () => startEditing("contact") : null}>
                      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
                        <InfoRow label="Nomor HP" value={data.phone} />
                        <InfoRow label="Nomor WhatsApp" value={data.whatsapp} />
                        <InfoRow label="Email" value={data.email} />
                        <InfoRow label="Alamat" value={data.address} />
                      </div>
                    </ProfileBlock>
                  </>
                ) : (
                  <>
                    <div className={`${card} p-4`}>
                      <div className="flex items-center gap-4">
                        <div className="relative shrink-0">
                          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-[#E3F3EA] text-[#0E4E31]">
                            {form.photo ? <img src={form.photo} alt="foto" className="h-full w-full object-cover" /> : <UserIcon size={36} />}
                          </div>
                          <button
                            data-testid="button-upload-photo"
                            onClick={() => fileRef.current?.click()}
                            className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#14633F] text-white"
                            title="Ganti foto"
                          ><Camera size={15} /></button>
                          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} data-testid="input-photo" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-base font-bold text-[#14201A]">{data.name}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>{badge.label}</span>
                            {(data.roles || []).map((r) => (
                              <span key={r} className="rounded-full bg-[#E3F3EA] px-2 py-0.5 text-[11px] font-medium text-[#14201A]">{ROLE_NAMES[r] || r}</span>
                            ))}
                          </div>
                          <div className="mt-1 truncate text-xs text-[#5F6B63]">
                            {data.username ? `@${data.username}` : "Belum punya nama pengguna"}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div ref={(node) => { editSectionRefs.current.identity = node; }} className={`${card} p-4`}>
                      <div className="mb-3 text-sm font-semibold text-[#14201A]">Biodata</div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className={lbl}>Nama Lengkap *</label>
                          <input data-testid="detail-name" value={form.name || ""} onChange={(e) => set("name", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}>Nama panggilan</label>
                          <input value={form.nickname || ""} onChange={(e) => set("nickname", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}>Nama pengguna</label>
                          <input value={form.username || ""} onChange={(e) => set("username", e.target.value)} className={inp} />
                        </div>
                        <div ref={(node) => { editSectionRefs.current.contact = node; }}>
                          <label className={lbl}><Mail size={12} className="inline mr-1" />Email</label>
                          <input data-testid="detail-email" value={form.email || ""} onChange={(e) => set("email", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}><Phone size={12} className="inline mr-1" />No. Telepon</label>
                          <input data-testid="detail-phone" value={form.phone || ""} onChange={(e) => set("phone", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}><MessageCircle size={12} className="inline mr-1" />WhatsApp</label>
                          <input data-testid="detail-whatsapp" value={form.whatsapp || ""} onChange={(e) => set("whatsapp", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}>Jenis Kelamin</label>
                          <select data-testid="detail-gender" value={form.gender || ""} onChange={(e) => set("gender", e.target.value)} className={inp}>
                            <option value="">- Pilih -</option>
                            <option value="L">Laki-laki</option>
                            <option value="P">Perempuan</option>
                          </select>
                        </div>
                        <div>
                          <label className={lbl}>Tempat Lahir</label>
                          <input data-testid="detail-birthplace" value={form.birthplace || ""} onChange={(e) => set("birthplace", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}>Tanggal Lahir</label>
                          <DateField testid="detail-dob" value={form.dob || ""} onChange={(v) => set("dob", v)} placeholder="Tanggal Lahir" className="h-[46px]" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={lbl}><MapPin size={12} className="inline mr-1" />Alamat</label>
                          <input data-testid="detail-address" value={form.address || ""} onChange={(e) => set("address", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}><GraduationCap size={12} className="inline mr-1" />Pendidikan</label>
                          <select data-testid="detail-education" value={form.education || ""} onChange={(e) => set("education", e.target.value)} className={inp}>
                            <option value="">- Pilih -</option>
                            {PROFILE_EDUCATION_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={lbl}>Pekerjaan</label>
                          <select value={form.occupation || ""} onChange={(e) => set("occupation", e.target.value)} className={inp}>
                            <option value="">- Pilih -</option>
                            {OCCUPATION_OPTIONS.map((option) => <option key={option}>{option}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={lbl}>Hobi / keahlian</label>
                          <select value={form.hobby || ""} onChange={(e) => set("hobby", e.target.value)} className={inp}>
                            <option value="">- Pilih -</option>
                            {HOBBY_OPTIONS.map((option) => <option key={option}>{option}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={lbl}>Kemubalighan</label>
                          <select data-testid="detail-mubaligh" value={form.mubaligh || ""} onChange={(e) => set("mubaligh", e.target.value)} className={inp}>
                            <option value="">- Pilih -</option>
                            {MUBALIGH_OPTIONS.map((o) => <option key={o} value={o} className="capitalize">{o === "sudah" ? "Sudah" : "Belum"}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={lbl}><HeartHandshake size={12} className="inline mr-1" />Status Pernikahan</label>
                          <select data-testid="detail-marital" value={form.marital || ""} onChange={(e) => set("marital", e.target.value)} className={inp}>
                            <option value="">- Pilih -</option>
                            {MARITAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={lbl}>Kategori</label>
                          <div data-testid="detail-kategori"
                            className="flex h-11 items-center rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] px-3 text-sm font-semibold text-[#14201A]">
                            {kategoriDariStatus(form.marital) === "generus" ? "Generus"
                              : kategoriDariStatus(form.marital) === "dewasa" ? "Dewasa"
                                : "Belum ditentukan"}
                          </div>
                          <span className="mt-1 block text-[11px] text-[#5F6B63]">
                            Otomatis dari status pernikahan
                          </span>
                        </div>
                        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-[#E7E3D8] bg-white px-3 py-2 sm:col-span-2">
                          <input data-testid="detail-pengajar" type="checkbox" className="h-4 w-4 accent-[#14633F]"
                            checked={Boolean(form.pengajar)} onChange={(e) => set("pengajar", e.target.checked)} />
                          <span className="text-sm font-semibold text-[#14201A]">Pengajar</span>
                          <span className="text-[11px] text-[#5F6B63]">Tidak dihitung di kegiatan yang menyetel pengajar tidak wajib absen.</span>
                        </label>
                      </div>
                    </div>

                    <div ref={(node) => { editSectionRefs.current.family = node; }} className={`${card} p-4`}>
                      <div className="mb-3 text-sm font-semibold text-[#14201A]">Keluarga</div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={lbl}>Nama orang tua</label>
                          <input value={form.parent_name || ""} onChange={(e) => set("parent_name", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}>Nomor WA wali</label>
                          <input data-testid="detail-nomor-wa-wali" value={form.nomor_wa_wali || ""}
                            onChange={(e) => set("nomor_wa_wali", e.target.value)} placeholder="08xxxxxxxxxx" className={inp} />
                        </div>
                      </div>
                    </div>

                    {kategoriDariStatus(form.marital) === "generus" && (
                    <div className={`${card} p-4`} data-testid="detail-orang-tua">
                      <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#14201A]">
                        <HeartHandshake size={15} /> Orang tua
                      </div>
                      {wali === null ? (
                        <div className="py-3 flex justify-center"><Loader2 size={16} className="animate-spin text-[#0E4E31]" /></div>
                      ) : (
                        <div className="space-y-2">
                          {["ayah", "ibu", "wali"].map((h) => {
                            const row = (wali.rows || []).find((r) => r.hubungan === h) || {};
                            const label = h === "ayah" ? "Ayah" : h === "ibu" ? "Ibu" : "Wali";
                            return (
                              <div key={h} className="flex items-center gap-2" data-testid={`detail-wali-${h}`}>
                                <span className="w-12 shrink-0 text-xs font-semibold text-[#5F6B63]">{label}</span>
                                <span className="min-w-0 flex-1 truncate text-sm text-[#14201A]">
                                  {row.wali_nama || <span className="text-[#8A948D]">Belum ditautkan</span>}
                                </span>
                                {row.wali_nama ? (
                                  <button type="button" onClick={() => setLepasWali(h)}
                                    className="min-h-9 shrink-0 rounded-lg px-2 text-xs font-semibold text-[#A32A2A] hover:bg-[#FBE5E3]">
                                    Lepas
                                  </button>
                                ) : (
                                  <button type="button" onClick={() => setTautkan(h)}
                                    className="min-h-9 shrink-0 rounded-lg border border-[#14633F] px-2 text-xs font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
                                    Tautkan
                                  </button>
                                )}
                              </div>
                            );
                          })}
                          <p className="text-[11px] text-[#5F6B63]">Pilih Wali bila anak tidak punya orang tua.</p>
                          {wali.saran && !(wali.rows || []).some((r) => r.wali_id === wali.saran.wali_id) && (
                            <div className="rounded-xl border border-[#EAD596] bg-[#FBF1D6] p-2.5" data-testid="detail-wali-saran">
                              <p className="text-[11px] leading-relaxed text-[#6B4500]">
                                Nomor WA wali sama dengan akun {wali.saran.nama}. Tautkan sebagai Ayah / Ibu / Wali?
                              </p>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {["ayah", "ibu", "wali"].map((h) => (
                                  <button key={h} type="button" onClick={() => tautkanWali(wali.saran.wali_id, h)}
                                    className="h-8 rounded-lg bg-white px-2.5 text-[11px] font-semibold text-[#6B4500] hover:bg-[#F6F4EE]">
                                    {h === "ayah" ? "Ayah" : h === "ibu" ? "Ibu" : "Wali"}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    )}

                    {canManageRoles && (
                      <div className={`${card} p-4`}>
                        <div className="mb-2 text-sm font-semibold text-[#14201A]">Peran</div>
                        <div className="flex flex-wrap gap-2">
                          {["pengurus", "guru", "peserta"].map((r) => {
                            const on = (form.roles || []).includes(r);
                            return (
                              <label key={r} data-testid={`detail-role-${r}`} className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border-2 px-3.5 text-sm font-semibold capitalize ${on ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]" : "border-[#E7E3D8] text-[#5F6B63]"}`}>
                                <input type="checkbox" className="accent-[#14633F]" checked={on} onChange={() => toggleRole(r)} />{r}
                              </label>
                            );
                          })}
                          {(form.roles || []).includes("admin") && (
                            <span className="inline-flex h-10 items-center rounded-xl border-2 border-[#EAD596] bg-[#FBF1D6] px-3.5 text-sm font-semibold text-[#6B4500]">admin</span>
                          )}
                        </div>
                      </div>
                    )}

                    <div ref={(node) => { editSectionRefs.current.group = node; }} className={`${card} p-4`}>
                      <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#14201A]"><ArrowRightLeft size={15} /> Pindah Sambung (Kelompok)</div>
                      <div className="mb-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={lbl}>Jenjang</label>
                          <select data-testid="detail-jenjang" value={form.jenjang || ""} onChange={(e) => set("jenjang", e.target.value)} className={inp}>
                            <option value="">Otomatis dari umur</option>
                            {jenjangList.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={lbl}>Asal daerah</label>
                          <input value={form.group_origin || ""} onChange={(e) => set("group_origin", e.target.value)} className={inp} placeholder="Contoh: Banyuwangi" />
                        </div>
                        <div>
                          <label className={lbl}>ID anggota</label>
                          <input value={form.member_id || ""} onChange={(e) => set("member_id", e.target.value)} className={inp} />
                        </div>
                        <div>
                          <label className={lbl}>Status peserta</label>
                          <select value={form.participant_status || ""} onChange={(e) => set("participant_status", e.target.value)} className={inp}>
                            <option value="">- Pilih -</option>
                            {PARTICIPANT_STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={lbl}>Tanggal bergabung</label>
                          <input type="date" value={form.joined_at || ""} onChange={(e) => set("joined_at", e.target.value)} className={inp} />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <select
                          data-testid="detail-kelompok"
                          value={moveTarget !== undefined ? moveTarget : (form.kelompok_id || "")}
                          onChange={(e) => setMoveTarget(e.target.value)}
                          disabled={busy === "move"}
                          className={inp}
                        >
                          <option value="">- Tanpa Kelompok -</option>
                          {kelompokList.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                        </select>
                        <button
                          data-testid="button-open-move-confirm"
                          onClick={() => setMoveConfirm(true)}
                          disabled={busy === "move" || (moveTarget === undefined || moveTarget === (form.kelompok_id || ""))}
                          className="flex h-[46px] shrink-0 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-40"
                        >
                          {busy === "move" ? <Loader2 className="animate-spin" size={16} /> : <ArrowRightLeft size={16} />} Pindah
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-[#5F6B63]">Pilih kelompok tujuan lalu tekan Pindah untuk konfirmasi.</p>
                    </div>

                    <div className={`${card} p-4`}>
                      <div className="mb-2 text-[13px] font-semibold text-[#14201A]">Status Peserta</div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="detail-status-picker">
                        {[
                          { v: "active", label: "Aktif", cls: "bg-[#E3F3EA] text-[#0E4E31] border-[#0E4E31]" },
                          { v: "nonaktif", label: "Nonaktif Sementara", cls: "bg-[#F0EEE6] text-[#5F6B63] border-[#5F6B63]" },
                          { v: "pending", label: "Belum Aktivasi", cls: "bg-[#FBF1D6] text-[#6B4500] border-[#6B4500]" },
                          { v: "calon", label: "Calon Peserta", cls: "bg-[#E3EEFB] text-[#1D4F91] border-[#1D4F91]" },
                          { v: "pindah", label: "Pindah", cls: "bg-[#D9F2F4] text-[#1D4F91] border-[#1D4F91]" },
                        ].map((opt) => {
                          const active = (data.status || "active") === opt.v;
                          return (
                            <button
                              key={opt.v}
                              type="button"
                              data-testid={`detail-status-${opt.v}`}
                              disabled={busy === "status"}
                              onClick={() => setStatusTo(opt.v)}
                              className={`min-h-10 rounded-lg border-2 px-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                                active ? opt.cls : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-current"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-2 text-[11px] text-[#5F6B63]">
                        Nonaktif Sementara = tidak tampil sebagai peserta aktif, tetapi data, riwayat absensi,
                        dan riwayat kegiatan tetap tersimpan serta dapat dipulihkan. Pindah = peserta keluar
                        dari kelompok ini (riwayat absensi tetap tersimpan).
                      </p>
                    </div>

                    <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-[#E7E3D8] bg-[#F6F4EE]/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5">
                      <button
                        type="button"
                        data-testid="button-cancel-edit"
                        onClick={() => { setForm(data); setMoveTarget(undefined); setEditing(false); }}
                        className="h-11 rounded-xl border-2 border-[#E7E3D8] bg-white px-4 text-sm font-semibold text-[#5F6B63] hover:bg-[#F0EEE6]"
                      >
                        Batal
                      </button>
                      <button data-testid="button-save-detail" onClick={save} disabled={saving}
                        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#14633F] px-5 text-sm font-bold text-white hover:bg-[#0E4E31] disabled:opacity-60">
                        {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} Simpan
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ---------------- KEHADIRAN ---------------- */}
            {tab === "kehadiran" && (
              <div className="space-y-4">
                {report === null ? (
                  <div className="flex justify-center p-10"><Loader2 className="animate-spin text-[#0E4E31]" size={26} /></div>
                ) : report === false ? (
                  <EmptyState icon={ClipboardList} text="Data kehadiran gagal dimuat." />
                ) : (
                  <>
                    <div className={`${card} p-4`}>
                      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                        <div className="text-sm font-semibold text-[#14201A]">Ringkasan 6 bulan terakhir</div>
                        <div className="text-xs text-[#5F6B63]">{six.summary.hadir} hadir dari {six.summary.total_pertemuan} pertemuan</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <StatCard label="Kehadiran" value={`${six.summary.ratio}%`} color="text-[#0E4E31]" />
                        <StatCard label="Hadir" value={six.summary.hadir} color="text-[#0E4E31]" />
                        <StatCard label="Izin / Sakit" value={`${six.summary.izin} / ${six.summary.sakit}`} color="text-[#6B4500]" />
                        <StatCard label="Alpha" value={six.summary.alpha} color="text-[#A32A2A]" />
                      </div>
                    </div>

                    <div className={`${card} p-4`}>
                      <div className="mb-3 text-sm font-semibold text-[#14201A]">Tren per bulan</div>
                      <div className="space-y-2.5">
                        {six.months.map((item) => (
                          <div key={item.month} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-3">
                            <span className="text-xs font-semibold text-[#5F6B63]">{item.label}</span>
                            <div className="h-2.5 overflow-hidden rounded-full bg-[#E3F3EA]">
                              <div className="h-full rounded-full bg-[#14633F]" style={{ width: `${Math.min(Math.max(item.ratio || 0, 0), 100)}%` }} />
                            </div>
                            <span className="text-right text-xs font-bold tabular-nums text-[#14201A]">{item.ratio}%</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={`${card} overflow-hidden`}>
                      <div className="flex items-center justify-between border-b border-[#E7E3D8] px-4 py-3">
                        <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#14201A]"><CalendarDays size={16} /> Riwayat absensi</div>
                        <span className="text-xs text-[#5F6B63]">{activities.length} pertemuan</span>
                      </div>
                      {activities.length === 0 ? (
                        <div className="p-6"><EmptyState icon={CalendarDays} text="Belum ada kegiatan pada periode ini." /></div>
                      ) : (
                        <ul className="max-h-80 divide-y divide-[#E7E3D8] overflow-y-auto">
                          {activities.map((a) => {
                            const st = STATUS_ABSEN[a.status] || STATUS_ABSEN.belum_diabsen;
                            return (
                              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-semibold text-[#14201A]">
                                    {a.name}{a.session_label ? ` · ${a.session_label}` : ""}
                                  </div>
                                  <div className="text-xs text-[#5F6B63]">
                                    {formatTanggal(a.date)}{a.start_time ? ` · ${a.start_time}${a.end_time ? `–${a.end_time}` : ""}` : ""}
                                  </div>
                                </div>
                                <span className="flex shrink-0 items-center gap-1.5">
                                  {a.status === "hadir" && a.sumber === "mandiri" && (
                                    <span className="rounded-full bg-[#E3F3EA] px-2 py-0.5 text-[11px] font-bold text-[#0E4E31]">Mandiri</span>
                                  )}
                                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ---------------- QR ---------------- */}
            {tab === "qr" && (
              <div className="space-y-4">
                <div className={`${card} flex flex-col items-center gap-4 p-6`}>
                  <div className="rounded-2xl border border-[#E7E3D8] bg-white p-4">
                    <QRCodeSVG
                      id={`peserta-qr-${userId}`}
                      value={`EKT:${userId}`}
                      title={`Barcode identitas ${data.name}`}
                      size={200}
                      level="M"
                      fgColor="#000000"
                      bgColor="#FFFFFF"
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-base font-bold text-[#14201A]">{data.name}</div>
                    <div className="mt-0.5 text-xs text-[#5F6B63]">Kartu identitas peserta · EKT:{userId}</div>
                  </div>
                  <div className="grid w-full gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={printQr}
                      data-testid="button-print-qr"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#14633F] text-sm font-semibold text-white hover:bg-[#0E4E31]"
                    >
                      <Printer size={16} /> Cetak QR
                    </button>
                    <button
                      type="button"
                      onClick={downloadQr}
                      data-testid="button-download-qr"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#E7E3D8] bg-white text-sm font-semibold text-[#0E4E31] hover:border-[#14633F]"
                    >
                      <Download size={16} /> Unduh QR
                    </button>
                  </div>
                </div>
                <p className="rounded-xl bg-[#E3F3EA] p-3 text-xs leading-relaxed text-[#0E4E31]">
                  QR ini permanen untuk identifikasi peserta. QR presensi tetap memakai barcode berputar dari menu peserta.
                </p>
              </div>
            )}

            {/* ---------------- RIWAYAT ---------------- */}
            {tab === "riwayat" && (
              <div className="space-y-3.5">
                <div className={`${card} p-4`}>
                  <div className="mb-3 text-sm font-semibold text-[#14201A]">Informasi akun</div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoRow label="Nama pengguna" value={data.username ? `@${data.username}` : "Belum ada"} />
                    <InfoRow label="Status akun" value={badge.label} />
                    <InfoRow label="Peran" value={(data.roles || []).map((r) => ROLE_NAMES[r] || r).join(", ")} />
                    <InfoRow label="Kelompok" value={kelompokName || "Tanpa kelompok"} />
                    <InfoRow label="Terdaftar" value={data.created_at ? formatDateTime(data.created_at) : "-"} />
                    <InfoRow label="Sumber data" value={data.source === "admin_import" ? "Impor admin" : data.source === "demo" ? "Demo" : "Admin"} />
                  </div>
                </div>

                <div className={`${card} overflow-hidden`}>
                  <div className="flex items-center justify-between border-b border-[#E7E3D8] px-4 py-3">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#14201A]"><History size={16} /> Aktivitas peserta</div>
                    {logs && <span className="text-xs text-[#5F6B63]">{participantLogs.length} catatan</span>}
                  </div>
                  {logs === null ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin text-[#0E4E31]" size={22} /></div>
                  ) : logs === false ? (
                    <div className="p-6"><EmptyState icon={History} text="Riwayat aktivitas gagal dimuat." /></div>
                  ) : participantLogs.length === 0 ? (
                    <div className="p-6"><EmptyState icon={History} text="Belum ada aktivitas tercatat untuk peserta ini." /></div>
                  ) : (
                    <ul className="max-h-80 divide-y divide-[#E7E3D8] overflow-y-auto">
                      {participantLogs.map((l) => (
                        <li key={l.id} className="flex items-start gap-3 px-4 py-3">
                          <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${LOG_COLORS[l.action] || "bg-[#F0EEE6] text-[#5F6B63]"}`}>
                            {ACTION_LABELS[l.action] || l.action}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm text-[#14201A]">{l.detail || "-"}</div>
                            <div className="mt-0.5 text-xs text-[#5F6B63]">
                              oleh <span className="font-medium text-[#5F6B63]">{l.actor_name || "Sistem"}</span> · {formatDateTime(l.at)}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
              <div className="mt-3 lg:hidden">{accountCard("detail-account-card-mobile")}</div>
            </div>
          </div>
        )}
    </Modal>

      {tautkan && (
        <Modal open onClose={() => { setTautkan(null); setWaliQ(""); }}
          title={`Tautkan ${tautkan === "ayah" ? "Ayah" : tautkan === "ibu" ? "Ibu" : "Wali"}`}
          maxWidth={480} testid="detail-wali-picker">
          <input value={waliQ} onChange={(e) => setWaliQ(e.target.value)} autoFocus
            placeholder="Cari nama, nama pengguna, atau No HP…"
            className="h-11 w-full rounded-xl border border-[#8A948D] px-3 text-base outline-none focus:border-[#14633F]" />
          <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-[#E7E3D8]">
            {waliCandidates.length === 0 ? (
              <p className="p-3 text-sm text-[#5F6B63]">Tidak ada akun peserta yang cocok.</p>
            ) : waliCandidates.map((u) => (
              <button key={u.id} type="button" onClick={() => tautkanWali(u.id, tautkan)}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE]">
                <span className="min-w-0 flex-1 truncate">{u.name}</span>
                <span className="shrink-0 text-[11px] text-[#5F6B63]">{u.phone || (u.username ? `@${u.username}` : "")}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      <Modal open={Boolean(lepasWali)} onClose={() => setLepasWali(null)}
        title="Lepas tautan orang tua?" maxWidth={420} hideClose testid="detail-wali-lepas">
        <p className="text-sm text-[#5F6B63]">Akun tetap ada, hanya tautan ke anak ini yang dilepas.</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => setLepasWali(null)}
            className="h-11 flex-1 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">Batal</button>
          <button type="button" onClick={() => lepasTautan(lepasWali)}
            className="h-11 flex-1 rounded-xl bg-[#A32A2A] font-semibold text-white hover:bg-[#8C2323]">Ya, lepas</button>
        </div>
      </Modal>

      <Modal
        open={actionsOpen}
        onClose={closeActions}
        closeRequestRef={actionsCloseRequestRef}
        title="Aksi peserta"
        testid="peserta-more-actions"
        maxWidth={440}
        centerOnMobile
        hideClose
        bodyClassName="bg-white p-4"
        header={(
          <div className="flex items-center justify-between px-4 py-3">
            <h2 id="peserta-more-actions-title" className="text-[11px] font-bold tracking-[0.14em] text-[#8A948D]">AKSI PESERTA</h2>
            <button type="button" aria-label="Tutup" onClick={() => actionsCloseRequestRef.current?.()}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5F6B63] transition-colors duration-[120ms] hover:bg-[#F0EEE6] motion-reduce:transition-none">
              <X size={18} />
            </button>
          </div>
        )}
      >
        <ParticipantActionCard user={data} />
        <div className="space-y-1">
          {regularMenuActions.map((action) => {
            const Icon = action.icon;
            return (
              <button key={action.key} type="button" data-testid={`quick-${action.key}`}
                onClick={() => chooseParticipantAction(action.key)}
                className="flex min-h-[58px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors duration-[120ms] hover:bg-[#F6F4EE] motion-reduce:transition-none">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F3EA] text-[#14633F]">
                  <Icon size={17} strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#14201A]">{action.label}</span>
                  <span className="mt-0.5 block whitespace-nowrap text-[10px] leading-tight text-[#5F6B63]">{action.description}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-[#8A948D]" />
              </button>
            );
          })}
        </div>
        {deleteMenuActions.length > 0 && (
          <div className="mt-3 border-t border-[#E7E3D8] pt-3">
            {deleteMenuActions.map((action) => {
              const Icon = action.icon;
              return (
                <button key={action.key} type="button" data-testid={`quick-${action.key}`}
                  onClick={() => chooseParticipantAction(action.key)}
                  className="flex min-h-[58px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors duration-[120ms] hover:bg-[#FBE5E3] motion-reduce:transition-none">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FBE5E3] text-[#A32A2A]">
                    <Icon size={17} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[#A32A2A]">{action.label}</span>
                    <span className="mt-0.5 block whitespace-nowrap text-[10px] leading-tight text-[#5F6B63]">{action.description}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-[#A32A2A]" />
                </button>
              );
            })}
          </div>
        )}
      </Modal>

      <Modal
        open={hapusConfirm}
        onClose={() => setHapusConfirm(false)}
        title="Hapus akun ini?"
        testid="modal-hapus-akun"
        maxWidth={480}
        zIndex={70}
        bodyClassName="p-5"
        footer={(
          <div className="flex justify-end gap-2">
            <button data-testid="button-hapus-cancel" onClick={() => setHapusConfirm(false)}
              className="h-11 rounded-xl border border-[#E7E3D8] px-4 text-sm font-semibold text-[#5F6B63] transition-colors duration-[120ms] hover:bg-[#F0EEE6] motion-reduce:transition-none">Batal</button>
            <button data-testid="button-hapus-confirm" onClick={doHapus}
              className="h-11 rounded-xl bg-[#A32A2A] px-4 text-sm font-bold text-white transition-colors duration-[120ms] hover:bg-[#8A1F1F] motion-reduce:transition-none">Hapus akun</button>
          </div>
        )}
      >
        <ParticipantActionCard user={data} />
        <p className="text-sm leading-relaxed text-[#5F6B63]">Akun dan seluruh datanya dihapus permanen dan tidak bisa dikembalikan.</p>
        <p className="mt-3 rounded-xl bg-[#FBE5E3] p-3 text-sm font-medium text-[#A32A2A]">
          Riwayat kehadiran {data?.name} juga ikut terhapus.
        </p>
      </Modal>

      <Modal
        open={moveConfirm}
        onClose={() => setMoveConfirm(false)}
        title="Pindah sambung"
        testid="move-confirm-dialog"
        maxWidth={480}
        zIndex={70}
        bodyClassName="p-5"
        footer={(
          <div className="flex justify-end gap-2">
            <button data-testid="button-move-no" onClick={() => setMoveConfirm(false)}
              className="h-11 rounded-xl border border-[#E7E3D8] px-4 text-sm font-semibold text-[#5F6B63] hover:bg-[#F0EEE6]">Batal</button>
            <button data-testid="button-move-yes" onClick={doMove} disabled={busy === "move" || moveTarget === undefined || moveTarget === (form?.kelompok_id || "")}
              className="h-11 rounded-xl bg-[#14633F] px-4 text-sm font-bold text-white hover:bg-[#0E4E31] disabled:opacity-50">
              {busy === "move" ? <Loader2 className="mr-1 inline animate-spin" size={15} /> : null}Pindahkan
            </button>
          </div>
        )}
      >
        <ParticipantActionCard user={data} />
        <label className={lbl}>Kelompok tujuan</label>
        <select
          data-testid="move-target"
          value={moveTarget !== undefined ? moveTarget : (form?.kelompok_id || "")}
          onChange={(event) => setMoveTarget(event.target.value)}
          disabled={busy === "move"}
          className={inp}
        >
          <option value="">Tanpa kelompok</option>
          {kelompokList.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
        </select>
        <p className="mt-1.5 text-xs text-[#5F6B63]">Pindahkan peserta ke kelompok lain atau pilih tanpa kelompok.</p>
        <label className={`${lbl} mt-4`}>Keterangan (opsional)</label>
        <textarea
          data-testid="move-keterangan"
          value={moveKeterangan}
          onChange={(event) => setMoveKeterangan(event.target.value)}
          rows={3}
          placeholder="Contoh: pindah domisili, ikut keluarga, dan sebagainya."
          className="w-full resize-none rounded-xl border border-[#8A948D] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#14633F]"
        />
      </Modal>

      <Modal
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        title="Reset sandi?"
        testid="modal-reset-confirm"
        maxWidth={480}
        zIndex={70}
        bodyClassName="p-5"
        footer={(
          <div className="flex justify-end gap-2">
            <button data-testid="button-reset-cancel" onClick={() => setResetConfirm(false)}
              className="h-11 rounded-xl border border-[#E7E3D8] px-4 text-sm font-semibold text-[#5F6B63] hover:bg-[#F0EEE6]">Batal</button>
            <button data-testid="button-reset-confirm" onClick={doReset} disabled={busy === "reset"}
              className="h-11 rounded-xl bg-[#14633F] px-4 text-sm font-bold text-white hover:bg-[#0E4E31] disabled:opacity-60">
              {busy === "reset" ? <Loader2 className="mr-1 inline animate-spin" size={15} /> : null}Reset sandi
            </button>
          </div>
        )}
      >
        <ParticipantActionCard user={data} />
        <p className="text-sm leading-relaxed text-[#5F6B63]">
          Kata sandi sementara memakai tanggal lahir (DDMMYY) dan wajib diganti saat peserta masuk berikutnya.
        </p>
      </Modal>

      <Modal
        open={deactivateConfirm}
        onClose={() => setDeactivateConfirm(false)}
        title={data?.status === "active" ? "Nonaktifkan sementara?" : "Aktifkan kembali?"}
        testid="modal-deactivate-confirm"
        maxWidth={480}
        zIndex={70}
        bodyClassName="p-5"
        footer={(
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeactivateConfirm(false)}
              className="h-11 rounded-xl border border-[#E7E3D8] px-4 text-sm font-semibold text-[#5F6B63] hover:bg-[#F0EEE6]">Batal</button>
            <button onClick={toggleStatus} disabled={busy === "status"}
              className="h-11 rounded-xl bg-[#14633F] px-4 text-sm font-bold text-white hover:bg-[#0E4E31] disabled:opacity-60">
              {busy === "status" ? <Loader2 className="mr-1 inline animate-spin" size={15} /> : null}
              {data?.status === "active" ? "Nonaktifkan sementara" : "Aktifkan kembali"}
            </button>
          </div>
        )}
      >
        <ParticipantActionCard user={data} />
        <p className="text-sm text-[#5F6B63]">
          {data?.status === "active"
            ? "Peserta tidak tampil sebagai peserta aktif. Data dan riwayat tetap tersimpan."
            : "Peserta kembali tampil sebagai peserta aktif."}
        </p>
      </Modal>

      <Modal
        open={qrActionOpen}
        onClose={() => setQrActionOpen(false)}
        title="QR barcode"
        testid="modal-qr-action"
        maxWidth={480}
        zIndex={70}
        bodyClassName="p-5"
      >
        <ParticipantActionCard user={data} />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E7E3D8] bg-white p-4">
          <QRCodeSVG id={`peserta-qr-action-${userId}`} value={`EKT:${userId}`} title={`Barcode identitas ${data?.name}`} size={190} level="M" fgColor="#000000" bgColor="#FFFFFF" />
          <div className="text-center text-sm font-semibold text-[#14201A]">{data?.name}</div>
          <div className="grid w-full grid-cols-2 gap-2">
            <button type="button" onClick={() => printQr(`peserta-qr-action-${userId}`)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#14633F] text-sm font-semibold text-white hover:bg-[#0E4E31]">
              <Printer size={15} /> Cetak
            </button>
            <button type="button" onClick={() => downloadQr(`peserta-qr-action-${userId}`)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E7E3D8] text-sm font-semibold text-[#0E4E31] hover:border-[#14633F]">
              <Download size={15} /> Unduh
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(resetResult)}
        onClose={() => setResetResult(null)}
        title="Kata sandi direset"
        testid="modal-reset-result"
        maxWidth={480}
        zIndex={70}
        bodyClassName="p-5"
      >
        <ParticipantActionCard user={data} />
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F3EA] text-[#0E4E31]"><CheckCircle2 size={24} /></div>
          <p className="text-sm text-[#5F6B63]">Nama pengguna:</p>
          <div className="my-2 rounded-xl bg-[#F0EEE6] px-3 py-2 font-semibold text-[#0E4E31]" data-testid={PARTICIPANTS.resetUsername}>{resetResult?.username || data?.name}</div>
          <p className="mt-2 text-sm text-[#5F6B63]">Kata sandi sementara:</p>
          <div className="my-2 rounded-xl bg-[#F0EEE6] py-3 font-mono text-2xl font-bold tracking-widest text-[#0E4E31]" data-testid="reset-result-password">{resetResult?.password}</div>
          <p className="text-xs text-[#5F6B63]">Sampaikan dengan aman. Peserta harus mengganti kata sandi ini dan melengkapi data akun setelah masuk.</p>
          <button data-testid="button-reset-result-close" onClick={() => setResetResult(null)}
            className="mt-4 h-11 w-full rounded-xl bg-[#0B6B52] font-bold text-white hover:bg-[#0E4E31]">Tutup</button>
        </div>
      </Modal>
    </>
  );
}
