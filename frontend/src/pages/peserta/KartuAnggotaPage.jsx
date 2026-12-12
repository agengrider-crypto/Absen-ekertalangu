import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, Download, Loader2, Maximize, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import "./KartuAnggotaPage.css";

function roundedRectPath(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Gagal memuat gambar kartu."));
    image.src = source;
  });
}

function drawImageCover(context, image, x, y, width, height, radius) {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;
  context.save();
  roundedRectPath(context, x, y, width, height, radius);
  context.clip();
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
  context.restore();
}

function drawWrappedText(context, value, x, y, maxWidth, lineHeight, maxLines = 2) {
  const words = String(value || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((text, index) => {
    context.fillText(text, x, y + (index * lineHeight), maxWidth);
  });
}

function prefersReducedMotion() {
  return typeof window !== "undefined"
    && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

export default function KartuAnggotaPage({ profilePath = "/area/peserta" }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const qrRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [savingImage, setSavingImage] = useState(false);
  const [fullscreenQr, setFullscreenQr] = useState(false);
  const [closingQr, setClosingQr] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const initials = (user?.name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const qrValue = user?.id ? `EKT:${user.id}` : "";
  const memberId = String(user?.member_id || "").trim();
  const active = (user?.status || "active") === "active";
  const qrUsable = Boolean(active && qrValue && user?.roles?.includes("peserta"));
  const profileNavigationState = profilePath === "/area/peserta" ? { openProfile: true } : undefined;
  const cardDetails = [
    { label: "NAMA", value: user?.name },
    { label: "JENJANG", value: user?.jenjang },
    { label: "ASAL KELOMPOK / DAERAH", value: user?.group_origin },
  ].filter((field) => String(field.value || "").trim());

  const closeFullscreenQr = useCallback(() => {
    if (closingQr) return;
    setClosingQr(true);
    const delay = prefersReducedMotion() ? 0 : 150;
    setTimeout(() => {
      setFullscreenQr(false);
      setClosingQr(false);
    }, delay);
  }, [closingQr]);

  useEffect(() => {
    let alive = true;
    api.get("/me/photo")
      .then(({ data }) => { if (alive) setPhoto(data.photo || null); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!fullscreenQr) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeFullscreenQr();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreenQr, closeFullscreenQr]);

  if (!location.state?.fromProfile) {
    return <Navigate to={profilePath} state={profileNavigationState} replace />;
  }

  const backToProfile = () => {
    if (leaving) return;
    setLeaving(true);
    const delay = prefersReducedMotion() ? 0 : 150;
    setTimeout(() => navigate(profilePath, { state: profileNavigationState }), delay);
  };

  const saveCardImage = async () => {
    if (savingImage) return;
    setSavingImage(true);
    let qrObjectUrl = null;
    let downloadUrl = null;
    try {
      const photoImage = photo ? await loadImage(photo) : null;
      let qrImage = null;
      if (qrUsable) {
        const svg = qrRef.current?.querySelector("svg");
        if (!svg) throw new Error("QR permanen belum siap.");
        const svgText = new XMLSerializer().serializeToString(svg);
        qrObjectUrl = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml;charset=utf-8" }));
        qrImage = await loadImage(qrObjectUrl);
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 630;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Tidak dapat membuat gambar kartu.");

      roundedRectPath(context, 0, 0, canvas.width, canvas.height, 42);
      context.save();
      context.clip();
      context.fillStyle = "#F7F1E1";
      context.fillRect(0, 0, canvas.width, canvas.height);

      const headerGradient = context.createLinearGradient(0, 0, canvas.width, 72);
      headerGradient.addColorStop(0, "#0E4E31");
      headerGradient.addColorStop(1, "#218554");
      context.fillStyle = headerGradient;
      context.fillRect(0, 0, canvas.width, 86);
      context.fillStyle = "#FFFFFF";
      context.font = "700 30px Arial, sans-serif";
      context.textBaseline = "middle";
      context.fillText("KARTU ANGGOTA", 48, 44);
      context.textAlign = "right";
      context.font = "700 23px Arial, sans-serif";
      context.fillText("E-KERTALANGU", 952, 44);
      context.textAlign = "left";

      const photoX = 52;
      const photoY = 132;
      const photoWidth = 150;
      const photoHeight = 188;
      if (photoImage) {
        drawImageCover(context, photoImage, photoX, photoY, photoWidth, photoHeight, 18);
      } else {
        roundedRectPath(context, photoX, photoY, photoWidth, photoHeight, 18);
        context.fillStyle = "#DFF1E5";
        context.fill();
        context.fillStyle = "#0E4E31";
        context.font = "700 54px Arial, sans-serif";
        context.textAlign = "center";
        context.fillText(initials, photoX + (photoWidth / 2), photoY + (photoHeight / 2), photoWidth - 12);
        context.textAlign = "left";
      }

      const detailX = 238;
      const detailWidth = 490;
      let detailY = 150;
      cardDetails.forEach((field) => {
        context.fillStyle = "#728077";
        context.font = "700 17px Arial, sans-serif";
        context.fillText(field.label, detailX, detailY);
        context.fillStyle = "#14201A";
        context.font = "700 28px Arial, sans-serif";
        drawWrappedText(context, field.value, detailX, detailY + 36, detailWidth, 32, 2);
        detailY += 92;
      });

      if (memberId) {
        roundedRectPath(context, 48, 520, 440, 48, 24);
        context.fillStyle = "#DFF1E5";
        context.fill();
        context.fillStyle = "#0E4E31";
        context.font = "700 20px Arial, sans-serif";
        context.fillText(`ID anggota  ${memberId}`, 72, 544, 395);
      }

      roundedRectPath(context, 780, 392, 174, 174, 18);
      context.fillStyle = "#FFFFFF";
      context.fill();
      context.strokeStyle = "#D9D4C5";
      context.lineWidth = 3;
      context.stroke();
      if (qrImage) {
        context.drawImage(qrImage, 795, 407, 144, 144);
      } else {
        context.fillStyle = "#A32A2A";
        context.font = "700 17px Arial, sans-serif";
        context.textAlign = "center";
        drawWrappedText(context, "Kartu tidak berlaku. Hubungi pengurus.", 867, 452, 140, 25, 4);
        context.textAlign = "left";
      }

      context.fillStyle = "#E8F4EA";
      context.fillRect(0, 584, canvas.width, 46);
      context.fillStyle = "#35664A";
      context.font = "600 18px Arial, sans-serif";
      context.textAlign = "center";
      context.fillText("Diterbitkan oleh E-Kertalangu", canvas.width / 2, 607);
      context.restore();

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Gagal menyiapkan gambar kartu.");
      downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `kartu-anggota-${(user.name || "peserta").trim().replace(/\s+/g, "-")}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Gambar kartu berhasil disimpan.");
    } catch (error) {
      toast.error(error.message || "Gagal menyimpan gambar kartu.");
    } finally {
      if (qrObjectUrl) URL.revokeObjectURL(qrObjectUrl);
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setSavingImage(false);
    }
  };

  const qrSize = typeof window === "undefined"
    ? 280
    : Math.min(320, Math.max(180, window.innerWidth - 64));

  return (
    <main className={`min-h-screen bg-[#F6F4EE] px-4 py-5 ${leaving ? "kartu-page-exit pointer-events-none" : "kartu-page-enter"}`} data-testid="member-card-page">
      <div className="mx-auto w-full max-w-[380px]">
        <header className="mb-4 flex items-center gap-2">
          <button
            type="button"
            data-testid="member-card-back"
            onClick={backToProfile}
            aria-label="Kembali ke Profil saya"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#0E4E31] transition-colors duration-[120ms] hover:bg-[#E3F3EA] motion-reduce:transition-none"
          >
            <ChevronLeft size={25} />
          </button>
          <h1 className="font-heading text-xl font-bold text-[#14201A]">Kartu anggota</h1>
        </header>

        <section
          className="kartu-member-card-enter relative aspect-[1.586] w-full overflow-hidden rounded-2xl bg-[#F7F1E1] shadow-[0_8px_24px_rgba(20,32,26,0.12)]"
          data-testid="member-card"
        >
          <div className="absolute inset-x-0 top-0 flex h-[15%] items-center justify-between bg-gradient-to-r from-[#0E4E31] to-[#218554] px-[4%] text-[8px] font-bold tracking-[0.12em] text-white sm:text-[10px]">
            <span>KARTU ANGGOTA</span>
            <span>E-KERTALANGU</span>
          </div>

          <div className="absolute left-[4%] top-[22%] w-[17%] overflow-hidden rounded-md border border-[#C9D9CB] bg-[#DFF1E5]">
            <div className="aspect-[4/5]">
              {photo ? (
                <img src={photo} alt={`Foto ${user.name}`} className="h-full w-full object-cover" data-testid="member-card-photo" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm font-bold text-[#0E4E31] sm:text-lg">
                  {initials}
                </div>
              )}
            </div>
          </div>

          <div className="absolute left-[24%] right-[25%] top-[22%] flex flex-col gap-1.5">
            {cardDetails.map((field) => (
              <div key={field.label} className="min-w-0">
                <p className="truncate text-[6px] font-bold tracking-[0.12em] text-[#728077] sm:text-[8px]">{field.label}</p>
                <p className="line-clamp-2 break-words text-[8px] font-bold leading-tight text-[#14201A] sm:text-[11px]">
                  {field.value}
                </p>
              </div>
            ))}
          </div>

          {memberId && (
            <div className="absolute bottom-[11%] left-[4%] max-w-[62%] truncate rounded-full bg-[#DFF1E5] px-2 py-1 font-mono text-[7px] font-semibold text-[#0E4E31] sm:px-3 sm:text-[9px]">
              ID anggota {memberId}
            </div>
          )}

          <div
            ref={qrRef}
            className={`absolute bottom-[10%] right-[4%] flex aspect-square w-[22%] items-center justify-center rounded-md border p-1 ${
              qrUsable ? "border-[#D9D4C5] bg-white" : "border-[#E5BDB8] bg-[#FFF6F4]"
            }`}
            data-testid="member-card-qr"
          >
            {qrUsable ? (
              <QRCodeSVG value={qrValue} size={72} level="M" includeMargin className="h-full w-full" aria-label="QR permanen kartu anggota" />
            ) : (
              <p className="text-center text-[6px] font-semibold leading-tight text-[#A32A2A] sm:text-[8px]">
                Kartu tidak berlaku. Hubungi pengurus.
              </p>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 flex h-[8%] items-center justify-center bg-[#E8F4EA] text-[7px] font-semibold text-[#35664A] sm:text-[9px]">
            Diterbitkan oleh E-Kertalangu
          </div>
        </section>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="member-card-save-image"
            onClick={saveCardImage}
            disabled={savingImage}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#14633F] bg-white px-2 text-sm font-semibold text-[#0E4E31] transition-colors duration-[120ms] hover:bg-[#E3F3EA] disabled:opacity-60 motion-reduce:transition-none"
          >
            {savingImage ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
            Simpan gambar
          </button>
          <button
            type="button"
            data-testid="member-card-fullscreen-qr"
            onClick={() => setFullscreenQr(true)}
            disabled={!qrUsable}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#14633F] px-2 text-sm font-semibold text-white transition-colors duration-[120ms] hover:bg-[#0E4E31] disabled:cursor-not-allowed disabled:bg-[#AEB7B0] motion-reduce:transition-none"
          >
            <Maximize size={16} /> QR layar penuh
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-[#7A847D]">
          Kartu anggota ini diterbitkan oleh E-Kertalangu dan berlaku selama peserta berstatus aktif. Kartu bersifat pribadi, jangan bagikan QR kepada orang lain.
        </p>
      </div>

      {fullscreenQr && (
        <div
          className={`kartu-qr-screen-enter fixed inset-0 z-[100] flex items-center justify-center bg-white px-6 ${closingQr ? "kartu-qr-screen-exit" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="QR permanen peserta"
          data-testid="member-card-fullscreen"
          onClick={closeFullscreenQr}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeFullscreenQr();
          }}
          tabIndex={-1}
        >
          <button
            type="button"
            aria-label="Tutup QR layar penuh"
            data-testid="member-card-fullscreen-close"
            onClick={(event) => { event.stopPropagation(); closeFullscreenQr(); }}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-[#14201A] transition-colors duration-[120ms] hover:bg-[#F0EEE6] motion-reduce:transition-none"
          >
            <X size={25} />
          </button>
          <div className="kartu-qr-screen-code flex flex-col items-center gap-5">
            <div className="rounded-3xl border border-[#E7E3D8] bg-white p-4 shadow-sm">
              <QRCodeSVG value={qrValue} size={qrSize} level="M" includeMargin aria-label="QR permanen peserta" />
            </div>
            <p className="max-w-[320px] text-center font-heading text-lg font-bold text-[#14201A]">{user.name}</p>
          </div>
        </div>
      )}
    </main>
  );
}
