// Dialog hapus kegiatan bersama — dipakai daftar (pilih beberapa) dan
// menu Aksi di halaman Detail. Menggantikan window.confirm.
// Fokus awal di "Batalkan", Esc = Batalkan, klik di luar = Batalkan (tidak menghapus).
import { useEffect, useRef } from "react";
import { Loader2, Trash2 } from "lucide-react";
import Modal from "@/components/Modal";

/**
 * @param {Array}   targets   kegiatan yang akan dihapus
 * @param {boolean} deleting  proses hapus sedang berjalan
 * @param {function} onClose  batalkan
 * @param {function} onConfirm hapus
 */
export default function HapusKegiatanDialog({ targets = [], deleting = false, onClose, onConfirm }) {
  const batalRef = useRef(null);
  const jumlah = targets.length;
  const satu = jumlah === 1 ? targets[0] : null;

  // Fokus awal selalu di "Batalkan" agar Enter tidak menghapus.
  useEffect(() => {
    const t = setTimeout(() => batalRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, []);

  const judul = satu ? "Hapus kegiatan?" : `Hapus ${jumlah} kegiatan?`;
  const isi = satu
    ? `Kegiatan "${satu.name}" beserta semua data absensinya akan dihapus dan tidak bisa dikembalikan.`
    : `${jumlah} kegiatan beserta semua data absensinya akan dihapus dan tidak bisa dikembalikan.`;

  return (
    <Modal
      onClose={deleting ? () => {} : onClose}
      title={judul}
      testid="hapus-kegiatan-dialog"
      maxWidth={440}
      zIndex={80}
      footer={(
        <div className="grid grid-cols-2 gap-2">
          <button
            ref={batalRef}
            type="button"
            data-testid="hapus-kegiatan-batal"
            onClick={onClose}
            disabled={deleting}
            className="h-12 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:border-[#14633F] disabled:opacity-50"
          >
            Batalkan
          </button>
          <button
            type="button"
            data-testid="hapus-kegiatan-konfirmasi"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#A32A2A] font-semibold text-white hover:brightness-95 disabled:opacity-50"
          >
            {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} Hapus
          </button>
        </div>
      )}
    >
      <p className="text-sm leading-relaxed text-[#14201A]">{isi}</p>
      {jumlah > 1 && (
        <ul className="mt-3 max-h-40 divide-y divide-[#E7E3D8] overflow-y-auto rounded-xl border border-[#E7E3D8]">
          {targets.map((k) => (
            <li key={k.id} className="px-3 py-2 text-sm text-[#14201A]">
              {k.date} · {k.name}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
