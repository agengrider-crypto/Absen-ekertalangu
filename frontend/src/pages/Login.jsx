import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail, isOfflineError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { K1Mark, K1Wordmark } from "@/components/Logo";
import Modal from "@/components/Modal";
import { ADMIN_WA_NUMBER } from "@/constants/contact";
import SlowConnection from "@/components/SlowConnection";
import { posisiToast, simpanNoticeLogin } from "@/lib/toast";

const WA_LOGIN_TEXT = "Halo admin E-Kertalangu, saya tidak bisa masuk. Nomor HP saya: ";

function waAdminLink() {
  return `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(WA_LOGIN_TEXT)}`;
}

function fmtWaktu(iso) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("id-ID", {
      weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
      timeZone: "Asia/Makassar",
    }) + " WITA";
  } catch { return iso; }
}

/**
 * FASE 11 — Notifikasi login berhasil untuk setiap akun:
 * menampilkan perangkat & waktu login sekarang, serta login terakhir sebelumnya.
 * Bila perangkat belum pernah dipakai akun ini, tampil sebagai peringatan.
 */
function infoLogin(data) {
  const info = data?.login_info;
  const judul = `Selamat datang, ${data?.name || ""}`;
  if (!info) return { judul, baris: [], peringatan: false };
  const dev = info.device?.label || "perangkat ini";
  const baris = [`Login ${fmtWaktu(info.at)} · ${dev}`];
  if (info.first_login) baris.push("Ini login pertama akun Anda.");
  else if (info.previous_at) baris.push(`Login sebelumnya: ${fmtWaktu(info.previous_at)}${info.previous_device ? ` · ${info.previous_device}` : ""}`);
  return { judul, baris, peringatan: !!info.is_new_device };
}

function showLoginNotice(data, tujuan = "") {
  const n = infoLogin(data);
  // Toast di halaman tanpa bottom-nav (mis. Lengkapi Akun) ditaruh di bawah agar
  // tidak menutupi header/tombol Keluar.
  const posisi = posisiToast(tujuan);
  const opsiPosisi = posisi ? { position: posisi } : {};
  const description = n.baris.length ? (
    <span className="whitespace-pre-line" data-testid="login-notice-desc">
      {n.baris.join("\n")}
      {n.peringatan ? "\nBukan Anda? Segera ganti kata sandi lewat menu Profil." : ""}
    </span>
  ) : undefined;
  if (n.peringatan) {
    toast.warning(`${n.judul} — login dari perangkat baru`, { description, duration: 9000, ...opsiPosisi });
  } else if (description) {
    toast.success(n.judul, { description, duration: 6000, ...opsiPosisi });
  } else {
    toast.success(n.judul, opsiPosisi);
  }
}

/** Peran tunggal → langsung masuk areanya tanpa halaman pilih peran. */
function autoRoleTarget(roles = []) {
  return roles.length === 1 ? `/area/${roles[0]}` : "/roles";
}

// Gaya kolom isian login (besar & mudah disentuh).
const INPUT_LOGIN =
  "h-14 w-full rounded-2xl border-[1.5px] border-[#C4CAC5] bg-[#FCFBF8] text-[17px] text-[#14201A] outline-none transition-colors placeholder:text-[16px] placeholder:text-[#8A948D] focus:border-[#14633F] focus:bg-white focus:ring-4 focus:ring-[#14633F]/15";

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { setUser } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState(false);
  const [gagalBerturut, setGagalBerturut] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState("");

  // Tujuan setelah login (mis. dari scan QR absen: /login?next=/absen/<token>)
  const rawNext = params.get("next") || "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "";

  const submit = async (e) => {
    e?.preventDefault?.();
    setError("");
    setConnectionError(false);
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { identifier, password });
      setUser(data);
      const tujuan = data.profile_complete === false || data.must_change_password
        ? "/lengkapi-akun"
        : (next || autoRoleTarget(data.roles));
      if (tujuan === "/roles") {
        // Halaman Pilih Peran: pemberitahuan login tampil sebagai kartu di dalam
        // halaman (bukan toast melayang) agar tidak menutupi logo/daftar peran.
        simpanNoticeLogin(infoLogin(data));
        navigate(tujuan, { replace: true });
        return;
      }
      // FASE 11 — notifikasi login untuk akun ini (perangkat, waktu, login sebelumnya)
      showLoginNotice(data, tujuan);
      if (data.profile_complete === false || data.must_change_password) {
        const posisi = posisiToast(tujuan);
        toast.warning(`Selamat datang, ${data.name}. Mohon lengkapi data akun Anda dahulu.`,
          posisi ? { position: posisi } : undefined);
        navigate("/lengkapi-akun", { replace: true });
        return;
      }
      navigate(tujuan, { replace: true });
    } catch (err) {
      const isConnectionIssue = isOfflineError(err) || err.response?.status >= 500;
      setConnectionError(isConnectionIssue);
      setError(isConnectionIssue ? "" : formatApiErrorDetail(err.response?.data?.detail) || err.message);
      setGagalBerturut((n) => n + 1);
    } finally {
      setLoading(false);
    }
  };

  // "Lupa kata sandi?" — reset ke tanggal lahir (DDMMYY) dengan konfirmasi.
  const mintaReset = () => {
    setResetMsg("");
    if (!identifier.trim()) {
      setError("Isi nama di kolom atas dulu, lalu ketuk Lupa kata sandi.");
      return;
    }
    setError("");
    setResetOpen(true);
  };

  const jalankanReset = async () => {
    setResetBusy(true);
    try {
      const { data } = await api.post("/auth/reset-dob", { identifier });
      setResetMsg(data?.message || "");
      setPassword("");
    } catch (err) {
      setResetMsg(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setResetBusy(false);
      setResetOpen(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#E6F3EC] px-4 py-7">
      {/* Aksen hijau lembut di bagian atas (latar hijau muda). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{ background: "radial-gradient(560px 360px at 50% -120px, rgba(20,99,63,0.16), rgba(20,99,63,0) 70%)" }}
      />

      <div className="relative w-full max-w-[440px]">
        {/* Logo di atas → nama aplikasi → tagline */}
        <div className="mb-5 flex flex-col items-center text-center">
          <K1Mark size={56} variant="light" />
          <div className="mt-2.5 flex items-baseline justify-center gap-1">
            <K1Wordmark size="text-[26px] sm:text-[29px]" />
            <span className="font-heading text-[26px] font-semibold tracking-tight text-[#14633F] sm:text-[29px]">
              Apps
            </span>
          </div>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.17em] text-[#5F6B63]">
            Absensi Digitalisasi Pengajian
          </p>
        </div>

        <div className="rounded-[26px] border border-[#DCE9E1] bg-white p-6 shadow-[0_24px_50px_-34px_rgba(14,78,49,0.38)] sm:p-8">
          <h1 className="font-heading text-[27px] font-extrabold leading-tight tracking-tight text-[#14201A] sm:text-[30px]">
            Masuk akun
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#5F6B63]">
            Selamat datang kembali. Silakan masuk untuk melanjutkan.
          </p>

          {connectionError && (
            <div className="mt-4">
              <SlowConnection onRetry={() => submit()} />
            </div>
          )}

          <form onSubmit={submit} className="mt-5">
            <div>
              <label htmlFor="login-identifier" className="mb-1.5 block text-base font-semibold text-[#14201A]">
                Nomor HP, email, atau nama
              </label>
              <input
                id="login-identifier"
                data-testid="input-login-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => { setIdentifier(e.target.value); setError(""); }}
                placeholder="cth: 0813xxxx atau nama Anda"
                className={`${INPUT_LOGIN} px-4`}
              />
            </div>

            <div className="mt-4">
              <label htmlFor="login-password" className="mb-1.5 block text-base font-semibold text-[#14201A]">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  data-testid="input-login-password"
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className={`${INPUT_LOGIN} pl-4 pr-14`}
                />
                <button
                  type="button"
                  data-testid="button-password-toggle"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#5F6B63] transition-colors hover:bg-[#F0EEE6]"
                >
                  {showPw ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-[#5F6B63]">
                <span className="font-bold text-[#0E4E31]">Pertama kali masuk?</span> Gunakan tanggal lahir, contoh{" "}
                <span className="font-bold text-[#0E4E31]">170894</span> (DDMMYY) atau{" "}
                <span className="font-bold text-[#0E4E31]">17081994</span> (DDMMYYYY).
              </p>
            </div>

            {error && (
              <div className="mt-4">
                <p data-testid="login-error" role="alert" className="text-sm font-semibold text-[#A32A2A]">
                  {error}
                </p>
                {gagalBerturut >= 3 && (
                  <a
                    href={waAdminLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="login-wa-admin"
                    className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#14633F] bg-white px-3 text-[13px] font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]"
                  >
                    <MessageCircle size={15} /> Hubungi admin
                  </a>
                )}
              </div>
            )}

            <button
              data-testid="button-login-submit"
              type="submit"
              disabled={loading}
              className="mt-5 flex h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#14633F] text-[18px] font-bold text-white shadow-[0_12px_24px_-14px_rgba(14,78,49,0.7)] transition-colors hover:bg-[#0E4E31] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" size={22} />
              ) : (
                <>
                  Masuk
                  <ArrowRight size={20} strokeWidth={2.4} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <button
            data-testid="button-forgot-password"
            type="button"
            onClick={mintaReset}
            className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-base font-semibold text-[#0E4E31] transition-colors hover:bg-[#EAF4EE]"
          >
            Lupa kata sandi?
          </button>

          {resetMsg && (
            <p data-testid="reset-result"
              className="mt-2 rounded-xl bg-[#E3F3EA] px-3 py-2 text-[13px] leading-relaxed text-[#0E4E31]">
              {resetMsg}
            </p>
          )}

          <p className="mt-4 text-center text-[12.5px] text-[#6F7C74]">
            © 2026 E-Kertalangu · Absensi Pengajian
          </p>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset kata sandi?"
        testid="reset-dob-dialog"
        maxWidth={440}
        footer={(
          <div className="flex gap-2">
            <button type="button" data-testid="reset-dob-cancel" onClick={() => setResetOpen(false)}
              className="h-12 flex-1 rounded-2xl bg-[#F0EEE6] font-semibold text-[#5F6B63] hover:bg-[#E7E3D8]">
              Batal
            </button>
            <button type="button" data-testid="reset-dob-confirm" onClick={jalankanReset} disabled={resetBusy}
              className="h-12 flex-1 rounded-2xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60">
              {resetBusy ? <Loader2 size={16} className="mx-auto animate-spin motion-reduce:animate-none" /> : "Ya, reset"}
            </button>
          </div>
        )}
      >
        <p className="p-4 text-sm text-[#14201A]">
          Kata sandi akun ini akan diganti dengan tanggal lahir (DDMMYY). Lanjutkan?
        </p>
      </Modal>
    </div>
  );
}
