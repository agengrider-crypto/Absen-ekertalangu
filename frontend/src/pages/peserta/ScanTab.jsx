import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserCheck } from "lucide-react";
import { toast } from "sonner";
import QrScanner, { isLaptopWebcam } from "@/components/QrScanner";

// Ambil token absen dari hasil scan, baik berupa URL lengkap
// (https://host/absen/<token>) maupun token mentah.
function extractAbsenToken(text) {
  if (!text) return null;
  const m = text.match(/\/absen\/([^/?#\s]+)/);
  if (m) return m[1];
  return null;
}

export default function ScanTab() {
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  // Bingkai bidik hanya untuk HP; di laptop seluruh bingkai dibaca.
  const laptop = isLaptopWebcam();

  const onDetected = (text) => {
    if (done) return;
    const publik = text && text.match(/\/hadir\/([^/?#\s]+)/);
    if (publik) {
      setDone(true);
      toast.success("QR kegiatan terbaca. Mohon tunggu sebentar...");
      navigate(`/hadir/${publik[1]}`);
      return;
    }
    const token = extractAbsenToken(text);
    if (token) {
      setDone(true);
      toast.success("QR kegiatan terbaca. Mohon tunggu sebentar...");
      navigate(`/absen/${token}`);
      return;
    }
    if (text && text.startsWith("EKP:")) {
      toast.error("Mohon maaf, ini QR pribadi Anda sendiri. Mohon scan QR kegiatan yang disediakan pengurus.");
      return;
    }
    toast.error("Mohon maaf, QR ini bukan QR kegiatan absensi. Mohon scan QR yang disediakan pengurus.");
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[18px] border border-[#E7E3D8] bg-white p-4">
        <div className="rounded-2xl bg-[#111111] p-3">
          <div className="relative overflow-hidden rounded-xl">
            <QrScanner onDetected={onDetected} paused={done} />
            {!laptop && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-40 w-40 rounded-2xl border-2 border-white/80" />
              </div>
            )}
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5F6B63]">
          Arahkan kamera ke QR kegiatan dari pengurus. Absen otomatis tercatat setelah QR terbaca.
        </p>
      </div>

      <div className="flex gap-2.5 rounded-[18px] border border-[#E7E3D8] bg-white p-4 text-sm text-[#0E4E31]">
        <UserCheck size={18} className="mt-0.5 shrink-0" />
        <span>Absen ini hanya untuk dirimu sendiri. Pastikan kegiatan masih berlangsung.</span>
      </div>
    </div>
  );
}
