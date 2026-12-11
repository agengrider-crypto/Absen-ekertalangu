import { useRef } from "react";
import Modal from "@/components/Modal";

/**
 * ActionModal — daftar aksi (pengganti dropdown).
 * Memakai komponen Modal bersama: kartu tengah di HP, jendela sedang di laptop.
 *
 * Pemakaian:
 *   <ActionModal title="Aksi kegiatan" subtitle={k.name} onClose={...} actions={[
 *     { key: "share", label: "Bagikan rekap", desc: "...", icon: Share2, onClick: fn },
 *     { key: "hapus", label: "Hapus kegiatan", icon: Trash2, hapus: true, onClick: fn },
 *   ]} />
 */
export default function ActionModal({ title, subtitle, actions = [], onClose, testid = "action-modal", children }) {
  const hasDelete = actions.some((a) => a && a.hapus);
  const closeRequestRef = useRef(null);

  return (
    <Modal
      onClose={onClose}
      closeRequestRef={closeRequestRef}
      title={title}
      subtitle={subtitle}
      testid={testid}
      centerOnMobile
      compactHeader
      maxWidth={320}
      bodyClassName="p-2.5"
      footer={
        hasDelete ? (
          <button
            data-testid={`${testid}-cancel`}
            onClick={() => closeRequestRef.current?.()}
            className="h-11 w-full rounded-xl bg-[#F0EEE6] text-sm font-semibold text-[#5F6B63] hover:bg-[#E7E3D8]"
          >
            Batalkan
          </button>
        ) : null
      }
    >
      {children}
      <div className="space-y-1.5">
        {actions.filter(Boolean).map((a) => {
          const Icon = a.icon;
          return (
            <button
              key={a.key}
              data-testid={a.testid || `action-${a.key}`}
              disabled={a.disabled}
              onClick={() => {
                const keepOpen = a.onClick?.();
                if (keepOpen !== false) closeRequestRef.current?.();
              }}
              className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-[46px] lg:py-1 ${
                a.hapus
                  ? "border-[#F3D6D3] hover:bg-[#FBE5E3]"
                  : "border-[#E7E3D8] hover:bg-[#F6F4EE]"
              }`}
            >
              <span
                className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg lg:h-[30px] lg:w-[30px]"
                style={{
                  backgroundColor: a.hapus ? "#FBE5E3" : "#F0EEE6",
                  color: a.hapus ? "#A32A2A" : "#14201A",
                }}
              >
                {Icon && <Icon size={20} className="lg:hidden" />}
                {Icon && <Icon size={16} className="hidden lg:block" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`flex items-center gap-1.5 text-sm font-semibold ${a.hapus ? "text-[#A32A2A]" : "text-[#14201A]"}`}>
                  {a.label}
                  {a.badge && (
                    <span
                      data-testid={`${a.testid || `action-${a.key}`}-badge`}
                      className="shrink-0 rounded-full bg-[#E3F3EA] px-1.5 py-0.5 text-[10px] font-bold text-[#0E4E31]"
                    >
                      {typeof a.badge === "string" ? a.badge : "Baru"}
                    </span>
                  )}
                </span>
                {/* Keterangan hanya di laptop; di HP baris dibuat rapat. */}
                {a.desc && (
                  <span className="mt-0.5 hidden truncate text-[11px] leading-tight text-[#5F6B63] lg:block">{a.desc}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
