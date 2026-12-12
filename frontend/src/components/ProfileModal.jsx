import { useEffect, useRef, useState } from "react";
import { ChevronRight, CreditCard, PencilLine, Sparkles, X } from "lucide-react";
import Modal from "@/components/Modal";
import { useAuth } from "@/context/AuthContext";
import { getProfileCompleteness, hasMemberCard } from "@/lib/profileCompleteness";
import { getActiveRole, roleLabel, visibleRoles } from "@/lib/roles";
import "./ProfileModal.css";

const PROFILE_ACTIONS = [
  {
    key: "profile",
    label: "Ubah data profil",
    description: "Nama, kontak, pendidikan, pekerjaan",
    icon: PencilLine,
  },
  {
    key: "member-card",
    label: "Kartu anggota",
    description: "Lihat dan simpan kartu",
    icon: CreditCard,
  },
  {
    key: "updates",
    label: "Pembaruan terbaru",
    description: "Fitur dan perbaikan aplikasi",
    icon: Sparkles,
  },
];

function Avatar({ photo, initials }) {
  return (
    <div className="flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full bg-[#14633F] text-2xl font-bold text-white">
      {photo ? <img src={photo} alt="Foto profil" className="h-full w-full object-cover" /> : initials}
    </div>
  );
}

function MenuRow({ action, onClick }) {
  const Icon = action.icon;
  return (
    <button
      type="button"
      data-testid={`profile-modal-${action.key}`}
      onClick={onClick}
      className="flex min-h-[62px] w-full items-center gap-3 px-3 text-left transition-colors duration-[120ms] hover:bg-[#E3F3EA] motion-reduce:transition-none"
    >
      <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#E3F3EA] text-[#14633F]">
        <Icon size={17} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#14201A]">{action.label}</span>
        <span className="mt-0.5 block truncate text-xs text-[#7A847D]">{action.description}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-[#7A847D]" />
    </button>
  );
}

export default function ProfileModal({ photo, onClose, role = "peserta" }) {
  const { user } = useAuth();
  const closeRequestRef = useRef(null);
  const actionRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined"
      && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
  );
  const [progressStarted, setProgressStarted] = useState(false);
  const [displayedProgress, setDisplayedProgress] = useState(0);
  const completeness = getProfileCompleteness(user);
  const roles = visibleRoles(user);
  const activeRole = role || getActiveRole(roles) || roles[0];
  const initials = (user?.name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const actions = PROFILE_ACTIONS.filter(
    (action) => action.key !== "member-card" || hasMemberCard(user),
  );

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
    if (reducedMotion) {
      setProgressStarted(true);
      setDisplayedProgress(completeness.percentage);
      return undefined;
    }

    let startTime;
    let frame;
    const animate = (time) => {
      if (startTime === undefined) startTime = time;
      const ratio = Math.min((time - startTime) / 600, 1);
      const eased = 1 - ((1 - ratio) ** 3);
      setDisplayedProgress(Math.round(completeness.percentage * eased));
      if (ratio < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(() => {
      setProgressStarted(true);
      frame = requestAnimationFrame(animate);
    });
    return () => cancelAnimationFrame(frame);
  }, [completeness.percentage, reducedMotion]);

  const closeWithAction = (action) => {
    actionRef.current = action;
    closeRequestRef.current?.();
  };

  return (
    <Modal
      title="Profil saya"
      testid="profile-modal"
      closeTestId="button-close-profile"
      onClose={() => {
        const action = actionRef.current;
        actionRef.current = null;
        onClose?.(action);
      }}
      closeRequestRef={closeRequestRef}
      closeDuration={150}
      maxWidth={400}
      maxHeight="90vh"
      centerOnMobile
      className="profile-window-panel !rounded-[18px] border border-[#E7E3D8] bg-[#F6F4EE]"
      overlayClassName="profile-window-overlay"
      bodyClassName="space-y-3 bg-[#F6F4EE] p-4"
      header={(
        <div className="flex h-[52px] items-center justify-between bg-white px-4">
          <h2 id="profile-modal-title" className="font-heading text-base font-bold text-[#14201A]">
            Profil saya
          </h2>
          <button
            type="button"
            data-testid="button-close-profile"
            aria-label="Tutup profil"
            onClick={() => closeRequestRef.current?.()}
            className="flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-[#D9D4C5] text-[#5F6B63] transition-colors duration-[120ms] hover:bg-[#F0EEE6] motion-reduce:transition-none"
          >
            <X size={16} />
          </button>
        </div>
      )}
    >
      <section className="flex flex-col items-center px-2 pb-1 pt-2 text-center">
        <Avatar photo={photo} initials={initials} />
        <h3 className="mt-2 max-w-full truncate font-heading text-[19px] font-bold text-[#14201A]">
          {user?.name || "Pengguna"}
        </h3>
        <p className="mt-0.5 max-w-full truncate text-xs text-[#7A847D]">{user?.username || "-"}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-1.5">
          {roles.map((item) => {
            const active = item === activeRole;
            return (
              <span
                key={item}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  active ? "bg-[#14633F] text-white" : "bg-[#E3F3EA] text-[#0E4E31]"
                }`}
              >
                {roleLabel(item)}
              </span>
            );
          })}
        </div>
      </section>

      {completeness.percentage < 100 && (
        <section
          className="rounded-xl border border-[#E7E3D8] bg-white px-3.5 py-3"
          data-testid="profile-completeness"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#14201A]">
              Data kamu {displayedProgress}% lengkap
            </span>
            <button
              type="button"
              data-testid="profile-completeness-link"
              onClick={() => closeWithAction("complete")}
              className="inline-flex shrink-0 items-center gap-0.5 text-sm font-bold text-[#14633F] transition-colors duration-[120ms] hover:text-[#0E4E31] motion-reduce:transition-none"
            >
              Lengkapi <ChevronRight size={16} />
            </button>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E7E3D8]">
            <div
              className="h-full rounded-full bg-[#14633F] transition-[width] duration-[600ms] ease-out motion-reduce:transition-none"
              style={{ width: `${progressStarted ? completeness.percentage : 0}%` }}
              data-testid="profile-completeness-progress"
            />
          </div>
        </section>
      )}

      <section
        className="overflow-hidden rounded-xl border border-[#E7E3D8] bg-white divide-y divide-[#E7E3D8]"
        data-testid="profile-modal-actions"
      >
        {actions.map((action) => (
          <MenuRow key={action.key} action={action} onClick={() => closeWithAction(action.key)} />
        ))}
      </section>
    </Modal>
  );
}
