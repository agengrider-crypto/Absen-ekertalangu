// Tombol "Cara pakai" + jendela video pendek untuk satu halaman.
//
// Tombol hanya tampil bila baris cara pakai halaman itu aktif dan punya video.
// Video memakai youtube-nocookie tanpa autoplay; iframe dilepas saat jendela
// ditutup agar video berhenti.
import { useState } from "react";
import { Play } from "lucide-react";
import Modal from "@/components/Modal";
import { useCaraPakai } from "@/lib/tutorialHalaman";

/**
 * @param {string} halaman kunci halaman, mis. "tambah_kegiatan"
 * @param {function} onBukaTutorial pindah ke menu Tutorial video
 */
export default function TombolCaraPakai({ halaman, onBukaTutorial }) {
  const video = useCaraPakai(halaman);
  const [buka, setBuka] = useState(false);

  if (!video) return null;

  const label = video.durasi ? `Cara pakai · ${video.durasi}` : "Cara pakai";

  return (
    <>
      <button
        type="button"
        data-testid={`cara-pakai-${halaman}`}
        onClick={() => setBuka(true)}
        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 border-[#14633F] bg-white px-3.5 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]"
      >
        <Play size={15} /> {label}
      </button>

      {buka && (
        <Modal
          onClose={() => setBuka(false)}
          title={`Cara pakai: ${video.label || halaman}`}
          testid="modal-cara-pakai"
          maxWidth={720}
          bodyClassName="p-0"
        >
          <div className="aspect-video w-full bg-black">
            <iframe
              title={`Cara pakai: ${video.label || halaman}`}
              src={`https://www.youtube-nocookie.com/embed/${video.youtube_id}?rel=0`}
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
          <p className="px-4 py-3 text-xs leading-relaxed text-[#5F6B63]">
            Tutorial lainnya ada di{" "}
            <button
              type="button"
              data-testid="cara-pakai-ke-menu"
              onClick={() => { setBuka(false); onBukaTutorial?.(); }}
              className="font-semibold text-[#0E4E31] underline"
            >
              menu Tutorial video
            </button>
            .
          </p>
        </Modal>
      )}
    </>
  );
}
