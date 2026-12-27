// Pilih Peran — latar hijau muda, kartu peran 2 kolom (kiri & kanan).
// Hanya peran yang dimiliki akun yang ditampilkan.
import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Shield, Users, UserCheck, GraduationCap, LogOut, ChevronRight, RefreshCw, AlertCircle, CheckCircle2, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { K1Mark, K1Wordmark } from "@/components/Logo";
import ProfileMenu from "@/components/ProfileMenu";
import { getActiveRole, setActiveRole, visibleRoles } from "@/lib/roles";
import { posisiToast, bacaNoticeLogin, hapusNoticeLogin } from "@/lib/toast";

const ROLE_ROWS = [
  { key: "admin", icon: Shield, title: "Administrator", desc: "Kelola semua" },
  { key: "guru", icon: GraduationCap, title: "Guru / Pengajar", desc: "Kelas dan pembelajaran" },
  { key: "pengurus", icon: Users, title: "Pengurus", desc: "Absen dan rekap" },
  { key: "peserta", icon: UserCheck, title: "Peserta", desc: "Absen dan riwayat saya" },
];

export default function RoleDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  // Pemberitahuan login dari Login.jsx (perangkat & waktu login) — tampil sebagai
  // kartu di dalam halaman agar tidak menutupi logo/daftar peran di layar kecil.
  const [notice, setNotice] = useState(() => bacaNoticeLogin());
  useEffect(() => {
    hapusNoticeLogin(); // cukup tampil sekali setelah login
  }, []);

  if (!user) return null;

  const roles = user.roles || [];
  const allowed = visibleRoles(user);

  // Akun dengan satu peran langsung masuk areanya.
  if (allowed.length === 1) return <Navigate to={`/area/${allowed[0]}`} replace />;
  const activeRole = getActiveRole(allowed);
  if (activeRole) return <Navigate to={`/area/${activeRole}`} replace />;
  const incomplete = (user.missing_fields || []).length > 0;

  const handleLogout = async () => {
    await logout();
    const posisi = posisiToast("/login");
    toast.success("Anda telah keluar", posisi ? { position: posisi } : undefined);
    navigate("/login");
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#E6F3EC]">
      {/* Aksen hijau lembut di bagian atas (senada halaman Login). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{ background: "radial-gradient(560px 360px at 50% -120px, rgba(20,99,63,0.16), rgba(20,99,63,0) 70%)" }}
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[560px] flex-col px-4 pb-6 pt-5 sm:max-w-[620px] sm:pb-5 sm:pt-6">
        {/* Bar atas: Ganti Akun + menu akun */}
        <div className="flex items-center justify-between gap-3">
          <button
            data-testid="button-account-switcher"
            onClick={handleLogout}
            className="inline-flex h-11 items-center gap-2 rounded-2xl border border-[#DCE9E1] bg-white px-3.5 text-sm font-semibold text-[#0E4E31] shadow-[0_8px_20px_-18px_rgba(14,78,49,0.5)] transition-colors hover:border-[#14633F]"
          >
            <RefreshCw size={17} /> Ganti Akun
          </button>
          <ProfileMenu role={roles[0]} />
        </div>

        {/* Brand: logo di atas → nama aplikasi → tagline */}
        <div className="mt-4 flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5" data-testid="app-logo">
            <K1Mark size={46} variant="light" title="E-KERTALANGU" />
            <div className="flex items-baseline gap-1">
              <K1Wordmark size="text-[23px] sm:text-[25px]" />
              <span className="font-heading text-[23px] font-semibold tracking-tight text-[#14633F] sm:text-[25px]">
                Apps
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-[#5F6B63]">
            Absensi Digitalisasi Pengajian
          </p>
        </div>

        {notice && (
          <div
            data-testid="login-notice"
            role="status"
            className={`mt-4 flex items-start gap-3 rounded-2xl border px-4 py-2.5 ${
              notice.peringatan
                ? "border-[#EAD596] bg-[#FBF1D6] text-[#6B4500]"
                : "border-[#BFE3CF] bg-white text-[#0E4E31]"
            }`}
          >
            {notice.peringatan
              ? <AlertCircle size={18} className="mt-0.5 shrink-0" />
              : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-semibold">
                {notice.judul}{notice.peringatan ? " — login dari perangkat baru" : ""}
              </div>
              {(notice.baris || []).length > 0 && (
                <div className="mt-0.5 space-y-0.5 text-xs leading-relaxed">
                  {(notice.baris || []).map((b, i) => <p key={i}>{b}</p>)}
                  {notice.peringatan && (
                    <p className="font-semibold">Bukan Anda? Segera ganti kata sandi lewat menu Profil.</p>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup pemberitahuan login"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/5"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Kepala halaman — rata kiri */}
        <div className="mt-5 text-left">
          <p className="text-[13px] font-medium text-[#5F6B63]">Masuk sebagai:</p>
          <p className="mt-0.5 text-lg font-extrabold tracking-tight text-[#0E4E31]">{user.name}</p>
          <h1 className="mt-3 font-heading text-[27px] font-extrabold leading-tight tracking-tight text-[#14201A] sm:text-[30px]">
            Pilih Peran Anda
          </h1>
          {allowed.length > 0 && (
            <p className="mt-1.5 text-[15px] text-[#5F6B63]">
              Anda memiliki <b className="font-bold text-[#0E4E31]">{allowed.length} akses</b>, silakan dipilih:
            </p>
          )}
        </div>

        {incomplete && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border-2 border-[#EAD596] bg-[#FBF1D6] p-4" data-testid="role-incomplete-banner">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-[#6B4500]" />
            <div className="text-sm text-[#6B4500]">
              Data profil Anda belum lengkap: <b>{(user.missing_fields || []).join(", ")}</b>.
              Buka menu <b>Profil Saya</b> di kanan atas untuk melengkapinya.
            </div>
          </div>
        )}

        {/* Grid peran 2 kolom (kiri & kanan) */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-3.5" data-testid="role-list">
          {ROLE_ROWS.filter((r) => allowed.includes(r.key)).map((r) => {
            const Icon = r.icon;
            const on = r.key === activeRole;
            return (
              <button
                key={r.key}
                type="button"
                data-testid={`row-role-${r.key}`}
                aria-current={on ? "true" : undefined}
                onClick={() => { setActiveRole(r.key); navigate(`/area/${r.key}`); }}
                className={`flex min-h-[128px] w-full flex-col items-start rounded-[22px] border-[1.5px] p-4 text-left shadow-[0_14px_28px_-24px_rgba(14,78,49,0.45)] transition-colors active:scale-[0.99] sm:min-h-[132px] ${
                  on
                    ? "border-[#14633F] bg-[#E3F3EA]"
                    : "border-[#DCE9E1] bg-white hover:border-[#14633F]"
                }`}
              >
                <span className="mb-3 flex w-full items-start justify-between">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                    on ? "bg-[#14633F] text-white" : "bg-[#E3F3EA] text-[#0E4E31]"
                  }`}>
                    <Icon size={21} />
                  </span>
                  <ChevronRight size={19} className="mt-0.5 shrink-0 text-[#9AA6A0]" />
                </span>
                <span className="block text-[16.5px] font-bold leading-tight text-[#14201A] sm:text-lg">
                  {r.title}
                </span>
                <span className="mt-1 block text-[12.5px] leading-snug text-[#5F6B63] sm:text-[13.5px]">
                  {r.desc}
                </span>
              </button>
            );
          })}
        </div>

        {allowed.length === 0 && (
          <div className="mt-6 text-center text-[#5F6B63]" data-testid="no-roles">
            Akun Anda belum memiliki peran. Hubungi administrator.
          </div>
        )}

        <button
          data-testid="button-logout"
          onClick={handleLogout}
          className="mx-auto mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-base font-semibold text-[#5F6B63] transition-colors hover:bg-white/70 hover:text-[#0E4E31]"
        >
          <LogOut size={19} /> Keluar
        </button>
      </div>
    </div>
  );
}
