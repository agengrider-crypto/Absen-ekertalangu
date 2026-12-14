import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User as UserIcon, LogOut, AlertCircle, Sparkles, Info, RefreshCw, Activity } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import ProfileModal from "@/components/ProfileModal";
import ActionModal from "@/components/ActionModal";
import UpdateModal, { hasUnreadUpdate } from "@/components/UpdateModal";
import AboutApp, { hasUnseenTour } from "@/components/AboutApp";
import GuidedTour from "@/components/GuidedTour";
import RoleSwitcher from "@/components/RoleSwitcher";
import { roleLabel, getActiveRole, visibleRoles } from "@/lib/roles";

/**
 * Tombol pindah peran (lingkaran panah putar) — dipakai terpisah di bar atas
 * agar urutannya: ganti role → lonceng → avatar.
 */
export function RoleSwitchButton({ role }) {
  const { user } = useAuth();
  const [showSwitch, setShowSwitch] = useState(false);
  const allowedRoles = visibleRoles(user);
  const activeRole = getActiveRole(allowedRoles) || role || allowedRoles[0];
  if (allowedRoles.length <= 1) return null;
  return (
    <>
      <button
        type="button"
        data-testid="button-switch-role"
        onClick={() => setShowSwitch(true)}
        aria-label={`Pindah ke. Aktif ${roleLabel(activeRole)}`}
        aria-haspopup="dialog"
        aria-expanded={showSwitch}
        title="Pindah ke"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E3D8] bg-white text-[#0E4E31] transition-colors hover:border-[#14633F] hover:bg-[#F6F4EE]"
      >
        <RefreshCw size={17} />
      </button>
      {showSwitch && <RoleSwitcher current={activeRole} onClose={() => setShowSwitch(false)} />}
    </>
  );
}

/**
 * Menu akun di kanan atas.
 * Memakai ACTION MODAL (bukan dropdown) supaya daftar aksi tidak pernah
 * terpotong / muncul ke atas layar pada perangkat kecil.
 *
 * Tombol pindah peran membuka jendela modal bersama.
 */
export default function ProfileMenu({ role, hideSwitch = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSwitch, setShowSwitch] = useState(false);
  const [showUpdates, setShowUpdates] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [unreadUpdate, setUnreadUpdate] = useState(() => hasUnreadUpdate(user?.id, role));
  const [photo, setPhoto] = useState(null);

  const initials = (user?.name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const roles = user?.roles || [];
  const allowedRoles = visibleRoles(user);
  const multiRole = allowedRoles.length > 1;
  const activeRole = getActiveRole(allowedRoles) || role || allowedRoles[0];
  const activeRoleLabel = roleLabel(activeRole);
  const panelRole = role || activeRole || "peserta";
  const isStaffArea = panelRole === "admin" || panelRole === "pengurus";
  const incomplete = (user?.missing_fields || []).length > 0;
  const isStaff = roles.some((r) => r === "admin" || r === "pengurus");
  // Guided tour hanya muncul SEKALI (khusus admin & pengurus). Update berikutnya
  // tidak memunculkan tour lagi — cukup pop-up Update Terbaru.
  useEffect(() => {
    if (!isStaff || !hasUnseenTour()) return;
    const t = setTimeout(() => setTourOpen(true), 900);
    return () => clearTimeout(t);
  }, [isStaff]);

  useEffect(() => {
    let active = true;
    if (user?.has_photo) {
      api.get("/me/photo").then(({ data }) => { if (active) setPhoto(data.photo || null); }).catch(() => {});
    } else {
      setPhoto(null);
    }
    return () => { active = false; };
  }, [user?.has_photo]);

  return (
    <>
      <div className="relative flex items-center gap-1.5">
        {multiRole && !hideSwitch && (
          <button
            type="button"
            data-testid="button-switch-role"
            onClick={() => setShowSwitch(true)}
            aria-label={`Pindah ke. Aktif ${activeRoleLabel}`}
            aria-haspopup="dialog"
            aria-expanded={showSwitch}
            title="Pindah ke"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E3D8] bg-white text-[#0E4E31] transition-colors hover:border-[#14633F] hover:bg-[#F6F4EE]"
          >
            <RefreshCw size={17} />
          </button>
        )}
        <button
          data-testid="button-profile-menu"
          onClick={() => setOpenMenu(true)}
          aria-label="Buka menu akun"
          className="relative flex items-center rounded-full p-1 transition-colors hover:bg-[#F0EEE6]"
        >
          <Avatar size={40} photo={photo} initials={initials} />
          {incomplete && (
            <span data-testid="profile-incomplete-dot" className="absolute -top-0.5 right-0 h-3 w-3 rounded-full bg-[#5F6B63] ring-2 ring-white" />
          )}
          {unreadUpdate && (
            <span data-testid="profile-update-dot" className="absolute right-0 top-0.5 h-2.5 w-2.5 rounded-full bg-[#A32A2A] ring-2 ring-white" />
          )}
        </button>

      </div>

      {openMenu && (
        <ActionModal
          testid="profile-action-modal"
          title={user?.name || "Akun Saya"}
          onClose={() => setOpenMenu(false)}
          actions={[
            {
              key: "profil",
              testid: "menu-profile",
              label: "Profil Saya",
              desc: incomplete ? `Perlu dilengkapi: ${(user.missing_fields || []).join(", ")}` : "Lihat & ubah data diri, foto profil",
              icon: incomplete ? AlertCircle : UserIcon,
              onClick: () => setShowProfile(true),
            },
            {
              key: "update-terbaru",
              testid: "menu-updates",
              label: "Update Terbaru",
              desc: unreadUpdate ? "Ada update baru — ketuk untuk melihat" : "Lihat fitur baru & perbaikan aplikasi",
              icon: Sparkles,
              badge: unreadUpdate ? "Baru" : null,
              onClick: () => setShowUpdates(true),
            },
            ...(roles.includes("admin") ? [{
              key: "periksa-aplikasi",
              testid: "menu-periksa-aplikasi",
              label: "Periksa aplikasi",
              desc: "Cek otomatis kondisi aplikasi (hanya membaca)",
              icon: Activity,
              onClick: () => navigate("/area/admin?tab=periksa-aplikasi"),
            }] : []),
            {
              key: "tentang",
              testid: "menu-about",
              label: "Tentang Aplikasi",
              desc: "Versi, pengembang, dan panduan aplikasi",
              icon: Info,
              onClick: () => setShowAbout(true),
            },
            {
              key: "keluar",
              testid: "menu-logout",
              label: "Keluar",
              desc: "Akhiri sesi akun ini",
              icon: LogOut,
              hapus: true,
              onClick: async () => { await logout(); navigate("/login"); },
            },
          ]}
        >
          <div className="mb-1 flex items-center gap-3.5 rounded-2xl border border-[#E7E3D8] bg-[#F6F4EE] px-3.5 py-3">
            <Avatar size={52} photo={photo} initials={initials} />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#14201A]">{user?.name}</div>
              <div className="truncate text-xs text-[#5F6B63]">{user?.username || user?.phone}</div>
            </div>
          </div>
        </ActionModal>
      )}

      {showSwitch && <RoleSwitcher current={activeRole} onClose={() => setShowSwitch(false)} />}

      {showProfile && (
        <ProfileModal
          photo={photo}
          role={panelRole}
          onClose={(action) => {
            setShowProfile(false);
            if (action === "updates") {
              setShowUpdates(true);
              return;
            }
            if (action === "profile" || action === "complete") {
              navigate(
                isStaffArea ? `/area/${panelRole}/profil` : "/area/peserta",
                {
                  state: {
                    openProfile: !isStaffArea,
                    focusMissing: action === "complete",
                  },
                },
              );
            } else if (action === "member-card") {
              navigate(
                isStaffArea ? `/area/${panelRole}/kartu-anggota` : "/area/peserta/kartu-anggota",
                { state: { fromProfile: true } },
              );
            }
          }}
        />
      )}

      {showUpdates && (
        <UpdateModal
          forceOpen
          user={user}
          role={panelRole}
          onClose={() => { setShowUpdates(false); setUnreadUpdate(hasUnreadUpdate(user?.id, role)); }}
          onNavigate={(rute) => {
            setShowUpdates(false);
            setUnreadUpdate(hasUnreadUpdate(user?.id, role));
            if (!rute) return;
            const key = String(rute).replace(/^\/area\/(admin|pengurus)\/?/, "").replace(/\/+$/, "");
            if (isStaffArea && (key === "profil" || key === "kartu-anggota")) {
              navigate(`/area/${panelRole}/${key}`, key === "kartu-anggota"
                ? { state: { fromProfile: true } }
                : undefined);
              return;
            }
            navigate(`/area/${isStaffArea ? panelRole : "admin"}?tab=${key || "dashboard"}`);
          }}
        />
      )}

      {showAbout && (
        <AboutApp
          onClose={() => setShowAbout(false)}
          onStartTour={() => { setShowAbout(false); setTourOpen(true); }}
        />
      )}

      {tourOpen && (
        <GuidedTour
          onClose={() => setTourOpen(false)}
          onFinish={() => setTourOpen(false)}
        />
      )}
    </>
  );
}

/**
 * Avatar didefinisikan di LUAR komponen agar tidak dibuat ulang tiap render
 * (penyebab input kehilangan fokus / keyboard HP menutup tiap 1 huruf).
 */
function Avatar({ size = 40, photo, initials }) {
  return (
    <div
      className="shrink-0 overflow-hidden rounded-full border-2 border-white bg-[#14633F] font-bold text-white shadow-sm"
      style={{ height: size, width: size, fontSize: size * 0.34, display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      {photo ? <img src={photo} alt="Foto profil" className="h-full w-full object-cover" /> : initials}
    </div>
  );
}
