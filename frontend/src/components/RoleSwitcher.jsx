// Pemilih peran bersama untuk pemicu desktop dan HP.
import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Users, UserCheck, GraduationCap, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { setActiveRole, visibleRoles } from "@/lib/roles";
import Modal from "@/components/Modal";

const META = {
  admin: { icon: Shield, label: "Administrator", desc: "Kelola semua" },
  guru: { icon: GraduationCap, label: "Guru / Pengajar", desc: "Kelas dan pembelajaran" },
  pengurus: { icon: Users, label: "Pengurus", desc: "Absen dan rekap" },
  peserta: { icon: UserCheck, label: "Peserta", desc: "Absen dan riwayat saya" },
};

export default function RoleSwitcher({ current, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const roles = visibleRoles(user).filter((r) => META[r]);
  const activeRole = roles.includes(current) ? current : roles[0];
  const activeRef = useRef(null);
  const closeRequestRef = useRef(null);

  return (
    <Modal
      onClose={onClose}
      closeRequestRef={closeRequestRef}
      initialFocusRef={activeRef}
      title="Pindah ke"
      subtitle="Pilih tampilan yang ingin dibuka."
      testid="role-switcher-modal"
      maxWidth={560}
      centerOnMobile
      bodyClassName="px-4 py-4"
    >
      <div className="flex flex-col gap-2.5">
        {roles.map((r) => {
          const meta = META[r];
          const Icon = meta.icon;
          const active = r === activeRole;
          return (
            <button
              key={r}
              type="button"
              data-testid={`switch-role-${r}`}
              ref={active ? activeRef : undefined}
              aria-current={active ? "true" : undefined}
              onClick={() => {
                if (!active) {
                  setActiveRole(r);
                  navigate(`/area/${r}`);
                }
                closeRequestRef.current?.();
              }}
              className={`flex min-h-[72px] w-full items-center gap-3 rounded-[18px] border p-2.5 text-left transition-colors ${
                active ? "border-2 border-[#14633F] bg-[#E3F3EA]" : "border-[#E7E3D8] bg-white hover:bg-[#F6F4EE]"
              }`}
            >
              <span
                className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full ${
                  active ? "bg-[#14633F] text-white" : "bg-[#E3F3EA] text-[#0E4E31]"
                }`}
                aria-hidden="true"
              >
                <Icon size={24} strokeWidth={2} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-[#14201A]">{meta.label}</span>
                <span className="mt-0.5 block text-[12.5px] text-[#5F6B63]">{meta.desc}</span>
              </span>

              {active && (
                <span className="flex shrink-0 flex-col items-center gap-0.5">
                  <CheckCircle2 size={20} className="text-[#0E4E31]" aria-hidden="true" />
                  <span className="text-[11px] font-bold text-[#0E4E31]">
                    Aktif
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
