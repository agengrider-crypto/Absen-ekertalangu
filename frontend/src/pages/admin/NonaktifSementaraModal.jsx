import { useRef, useState } from "react";
import { Loader2, Pause, X } from "lucide-react";
import { toast } from "sonner";
import Modal from "@/components/Modal";
import { api, formatApiErrorDetail } from "@/lib/api";

const REASONS = ["Kesehatan", "Keluarga", "Pekerjaan/pendidikan", "Lainnya"];
const inputClass = "h-11 w-full rounded-xl border border-[#8A948D] bg-white px-3 text-sm text-[#14201A] outline-none focus:border-[#14633F]";

function localDateValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function NonaktifSementaraModal({ user, onClose, onDone }) {
  const closeRequestRef = useRef(null);
  const today = localDateValue();
  const [form, setForm] = useState({ mulai: today, selesai: "", alasan: "", catatan: "" });
  const [saving, setSaving] = useState(false);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api.post(`/admin/users/${user.id}/nonaktif`, {
        mulai: form.mulai,
        selesai: form.selesai || null,
        alasan: form.alasan,
        catatan: form.catatan.trim() || null,
      });
      toast.success("Peserta dinonaktifkan sementara");
      await onDone?.();
      closeRequestRef.current?.();
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <div className="flex items-center justify-between gap-3 px-5 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF2CC] text-[#8A5A00]">
          <Pause size={19} fill="currentColor" />
        </span>
        <div className="min-w-0">
          <h2 id="nonaktif-sementara-modal-title" className="font-heading text-base font-bold leading-tight text-[#14201A]">
            Nonaktifkan sementara?
          </h2>
          <p className="mt-0.5 truncate text-[13px] text-[#5F6B63]">{user.name}</p>
        </div>
      </div>
      <button
        type="button"
        aria-label="Tutup"
        data-testid="nonaktif-sementara-close"
        disabled={saving}
        onClick={() => closeRequestRef.current?.()}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#5F6B63] hover:bg-[#F0EEE6] disabled:opacity-50"
      >
        <X size={20} />
      </button>
    </div>
  );

  return (
    <Modal
      onClose={onClose}
      closeRequestRef={closeRequestRef}
      title="Nonaktifkan sementara?"
      header={header}
      testid="nonaktif-sementara-modal"
      maxWidth={560}
      centerOnMobile
      footer={(
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="nonaktif-sementara-cancel"
            onClick={() => closeRequestRef.current?.()}
            disabled={saving}
            className="h-11 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:bg-[#F0EEE6] disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            form="nonaktif-sementara-form"
            data-testid="nonaktif-sementara-submit"
            disabled={saving || !form.mulai || !form.alasan}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#14633F] font-semibold text-white hover:bg-[#0E4E31] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            Nonaktifkan
          </button>
        </div>
      )}
    >
      <form id="nonaktif-sementara-form" onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-relaxed text-[#5F6B63]">
          Peserta tidak bisa masuk dan tidak ikut dihitung di kegiatan selama nonaktif. Bisa diaktifkan lagi kapan saja.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[#5F6B63]">
            Mulai
            <input
              type="date"
              required
              max={today}
              value={form.mulai}
              onChange={(event) => update("mulai", event.target.value)}
              data-testid="nonaktif-sementara-mulai"
              className={`${inputClass} mt-1.5`}
            />
          </label>
          <label className="block text-xs font-semibold text-[#5F6B63]">
            Selesai (opsional)
            <input
              type="date"
              min={today}
              value={form.selesai}
              onChange={(event) => update("selesai", event.target.value)}
              data-testid="nonaktif-sementara-selesai"
              className={`${inputClass} mt-1.5`}
            />
          </label>
        </div>
        <label className="block text-xs font-semibold text-[#5F6B63]">
          Alasan
          <select
            required
            value={form.alasan}
            onChange={(event) => update("alasan", event.target.value)}
            data-testid="nonaktif-sementara-alasan"
            className={`${inputClass} mt-1.5`}
          >
            <option value="">Pilih alasan</option>
            {REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-[#5F6B63]">
          Catatan (opsional)
          <textarea
            rows={3}
            maxLength={500}
            value={form.catatan}
            onChange={(event) => update("catatan", event.target.value)}
            data-testid="nonaktif-sementara-catatan"
            className="mt-1.5 w-full resize-y rounded-xl border border-[#8A948D] bg-white px-3 py-2.5 text-sm text-[#14201A] outline-none focus:border-[#14633F]"
          />
        </label>
      </form>
    </Modal>
  );
}
