import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "@/components/Modal";

export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
  testid = "confirm-dialog",
}) {
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const cancelRef = useRef(null);
  const closeRequestRef = useRef(null);

  const confirm = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const completed = await onConfirm();
      if (completed !== false) closeRequestRef.current?.();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      closeRequestRef={closeRequestRef}
      initialFocusRef={cancelRef}
      title={title}
      testid={testid}
      maxWidth={480}
      centerOnMobile
      footer={(
        <div className="grid grid-cols-2 gap-3">
          <button
            ref={cancelRef}
            type="button"
            data-testid={`${testid}-cancel`}
            onClick={() => closeRequestRef.current?.()}
            disabled={busy}
            className="h-11 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:bg-[#F0EEE6] disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="button"
            data-testid={`${testid}-confirm`}
            onClick={confirm}
            disabled={busy}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl font-semibold text-white disabled:opacity-60 ${
              danger ? "bg-[#A32A2A] hover:bg-[#8C2323]" : "bg-[#14633F] hover:bg-[#0E4E31]"
            }`}
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      )}
    >
      <p className="text-sm leading-relaxed text-[#5F6B63]">{description}</p>
    </Modal>
  );
}
