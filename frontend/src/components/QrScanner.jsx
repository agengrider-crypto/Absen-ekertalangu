import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, CameraOff, RefreshCw } from "lucide-react";

// html5-qrcode dimuat dinamis: pustaka pemindai hanya diunduh saat kamera dibuka.
let _html5Promise = null;
function loadHtml5Qrcode() {
  if (!_html5Promise) {
    _html5Promise = import("html5-qrcode").then((m) => m.Html5Qrcode);
  }
  return _html5Promise;
}

// Html5QrcodeScannerState: SCANNING = 2, PAUSED = 3
async function safeStop(scanner) {
  if (!scanner) return;
  try {
    const st = scanner.getState ? scanner.getState() : null;
    if (st === 2 || st === 3) {
      await scanner.stop();
    }
  } catch (_) { /* ignore */ }
  try { scanner.clear(); } catch (_) { /* ignore */ }
}

/** Hentikan track kamera yang masih menempel pada elemen video di dalam kontainer. */
function stopTracksIn(containerId) {
  try {
    const root = document.getElementById(containerId);
    if (!root) return;
    root.querySelectorAll("video").forEach((video) => {
      const stream = video.srcObject;
      if (stream) {
        try {
          stream.getTracks().forEach((track) => {
            try { track.stop(); } catch (_) { /* ignore */ }
          });
        } catch (_) { /* ignore */ }
        video.srcObject = null;
      }
    });
  } catch (_) { /* ignore */ }
}

const CAMERA_ERROR_TEXT = {
  NotAllowedError: "Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser, lalu muat ulang.",
  NotReadableError: "Kamera sedang dipakai aplikasi atau tab lain. Tutup yang lain, lalu coba lagi.",
  NotFoundError: "Kamera tidak ditemukan di perangkat ini.",
  OverconstrainedError: "Kamera perangkat ini tidak mendukung pengaturan yang diminta. Coba lagi.",
  SecurityError: "Kamera diblokir oleh pengaturan browser. Pastikan situs dibuka lewat HTTPS.",
};

/** Nama galat kamera (html5-qrcode membungkusnya jadi teks, jadi dicari juga di pesan). */
function cameraErrorName(err) {
  const direct = err?.name || err?.error?.name;
  if (direct && CAMERA_ERROR_TEXT[direct]) return direct;
  const text = String(err?.message || err || "");
  return Object.keys(CAMERA_ERROR_TEXT).find((name) => text.includes(name)) || "";
}

/**
 * True hanya untuk perangkat desktop/laptop (webcam bawaan).
 * HP & tablet tetap memakai alur kamera lama tanpa perubahan apa pun.
 */
export function isLaptopWebcam() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return !/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua);
}

/** Potong tengah bingkai lalu perbesar (faktor 2x / 3x) agar QR terbaca dari jauh. */
function potongDanPerbesar(video, faktor) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;
  const sw = Math.round(vw / faktor);
  const sh = Math.round(vh / faktor);
  const sx = Math.round((vw - sw) / 2);
  const sy = Math.round((vh - sh) / 2);
  const skala = Math.min(2, 960 / sw);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * skala);
  canvas.height = Math.round(sh * skala);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Grayscale + threshold: menaikkan kontras sebelum dibaca ulang. */
function pertegasKontras(canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  let total = 0;
  for (let i = 0; i < d.length; i += 4) {
    total += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
  }
  const rata = total / (d.length / 4 || 1);
  const ambang = Math.max(90, Math.min(190, rata * 0.9));
  for (let i = 0; i < d.length; i += 4) {
    const y = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    const v = y >= ambang ? 255 : 0;
    d[i] = v; d[i + 1] = v; d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Reusable camera QR scanner (robust against React StrictMode double-mount).
 * Props:
 *  - onDetected(text): called when a QR is decoded (debounced for identical reads)
 *  - paused: when true, scanning is temporarily halted
 *  - large: pratinjau memenuhi lebar kartu (dipakai mode "Perbesar")
 *  - wide: pratinjau memenuhi lebar kartu tanpa menambah tinggi
 */
export default function QrScanner({ onDetected, paused = false, large = false, wide = false }) {
  const idRef = useRef(`qr-reader-${Math.random().toString(36).slice(2)}`);
  const hiddenIdRef = useRef(`qr-file-${Math.random().toString(36).slice(2)}`);
  const scannerRef = useRef(null);
  const fileScannerRef = useRef(null);
  const detectorRef = useRef(null);
  const startedRef = useRef(false);
  const lastRef = useRef({ text: "", at: 0 });
  const lastDetectRef = useRef(0);
  const busyRef = useRef(false);
  const pausedRef = useRef(paused);
  const onDetectedRef = useRef(onDetected);
  const laptopRef = useRef(isLaptopWebcam());
  const [status, setStatus] = useState("starting"); // starting | running | error
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [zoom, setZoom] = useState(null); // { min, max, nilai }

  useEffect(() => { onDetectedRef.current = onDetected; }, [onDetected]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  const handle = useCallback((decoded) => {
    const now = Date.now();
    lastDetectRef.current = now;
    if (decoded === lastRef.current.text && now - lastRef.current.at < 2500) return;
    lastRef.current = { text: decoded, at: now };
    onDetectedRef.current?.(decoded);
  }, []);

  /** Baca QR dari canvas: BarcodeDetector bawaan browser dulu, pustaka sebagai cadangan. */
  const bacaCanvas = useCallback(async (canvas) => {
    if (typeof window !== "undefined" && "BarcodeDetector" in window) {
      try {
        if (!detectorRef.current) {
          detectorRef.current = new window.BarcodeDetector({ formats: ["qr_code"] });
        }
        const hasil = await detectorRef.current.detect(canvas);
        if (hasil && hasil.length) return hasil[0].rawValue;
      } catch (_) { /* lanjut ke pustaka */ }
    }
    try {
      const Html5Qrcode = await loadHtml5Qrcode();
      if (!fileScannerRef.current) {
        fileScannerRef.current = new Html5Qrcode(hiddenIdRef.current, { verbose: false });
      }
      const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
      if (!blob) return null;
      const file = new File([blob], "frame.png", { type: "image/png" });
      const hasil = await fileScannerRef.current.scanFileV2(file, false);
      return hasil?.decodedText || null;
    } catch (_) {
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Delay the actual start so StrictMode's mount→unmount→mount cycle
    // cancels the first attempt entirely (prevents double-init / removeChild races).
    const timer = setTimeout(async () => {
      if (cancelled) return;
      // Hentikan kamera lama sebelum membuka yang baru.
      stopTracksIn(idRef.current);

      const laptop = laptopRef.current;

      // Laptop: baca SELURUH bingkai (tanpa qrbox) dengan fps tinggi.
      // HP: tetap kotak tengah 240x240 seperti sebelumnya.
      const scanConfig = laptop
        ? { fps: 25, disableFlip: true }
        : { fps: 10, qrbox: { width: 240, height: 240 }, disableFlip: true };

      // Laptop: minta resolusi setinggi mungkin (ideal 1920x1080, minimal 1280x720).
      const attempts = laptop
        ? [
            {
              videoConstraints: {
                facingMode: { ideal: "environment" },
                width: { ideal: 1920, min: 1280 },
                height: { ideal: 1080, min: 720 },
                frameRate: { ideal: 30, min: 20 },
              },
            },
            {
              videoConstraints: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                frameRate: { ideal: 25 },
              },
            },
            { facingMode: "environment" },
          ]
        : [
            {
              facingMode: "environment",
              videoConstraints: {
                facingMode: { ideal: "environment" },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
            },
            { facingMode: "environment" },
          ];

      let lastError = null;
      let Html5Qrcode = null;
      try {
        Html5Qrcode = await loadHtml5Qrcode();
      } catch (e) {
        lastError = e;
      }
      if (cancelled) return;
      for (let i = 0; Html5Qrcode && i < attempts.length; i += 1) {
        // Instance baru tiap percobaan supaya sisa percobaan gagal tidak mengganggu.
        const scanner = new Html5Qrcode(idRef.current, { verbose: false });
        scannerRef.current = scanner;
        try {
          await scanner.start(attempts[i], scanConfig, handle, () => {});
          lastError = null;
          break;
        } catch (e) {
          lastError = e;
          if (cancelled) break;
          await safeStop(scanner);
          stopTracksIn(idRef.current);
        }
      }

      if (cancelled) { await safeStop(scannerRef.current); scannerRef.current = null; return; }

      if (lastError) {
        const name = cameraErrorName(lastError);
        console.error("Kamera gagal dibuka:", name || "(tanpa nama)", lastError?.message || lastError);
        setStatus("error");
        setError(CAMERA_ERROR_TEXT[name] || "Tidak dapat mengakses kamera perangkat ini.");
        return;
      }

      startedRef.current = true;
      lastDetectRef.current = Date.now();
      setStatus("running");
      // Fokus otomatis + zoom (bila didukung) diterapkan SETELAH kamera menyala.
      try {
        const video = document.getElementById(idRef.current)?.querySelector("video");
        const track = video?.srcObject?.getVideoTracks?.()[0];
        if (track) {
          const caps = track.getCapabilities ? track.getCapabilities() : {};
          if (Array.isArray(caps?.focusMode) && caps.focusMode.includes("continuous")) {
            await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
          }
          // Tombol 1x/2x hanya muncul bila webcam benar-benar mendukung zoom.
          if (laptop && caps?.zoom && typeof caps.zoom.max === "number"
              && typeof caps.zoom.min === "number" && caps.zoom.max > caps.zoom.min) {
            setZoom({ min: caps.zoom.min, max: caps.zoom.max, nilai: caps.zoom.min });
          }
        }
      } catch (_) { /* perangkat tidak mendukung fokus kontinu / zoom */ }
    }, 130);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      const s = scannerRef.current;
      scannerRef.current = null;
      startedRef.current = false;
      stopTracksIn(idRef.current);
      safeStop(s);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, handle]);

  useEffect(() => {
    const s = scannerRef.current;
    if (!s || !startedRef.current) return;
    try {
      const st = s.getState ? s.getState() : null;
      if (paused && st === 2) s.pause(true);
      else if (!paused && st === 3) s.resume();
    } catch (_) { /* ignore */ }
  }, [paused]);

  // Laptop saja: bila ±1 detik belum terbaca, coba ulang pada gambar yang
  // diperbesar (crop tengah 2x lalu 3x) + kontras dinaikkan. Berhenti begitu terbaca.
  useEffect(() => {
    if (!laptopRef.current || status !== "running") return undefined;
    let cancelled = false;
    const id = setInterval(async () => {
      if (cancelled || pausedRef.current || busyRef.current) return;
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastDetectRef.current < 1000) return;
      const video = document.getElementById(idRef.current)?.querySelector("video");
      if (!video || !video.videoWidth) return;
      busyRef.current = true;
      try {
        for (const faktor of [2, 3]) {
          for (const kontras of [false, true]) {
            if (cancelled || pausedRef.current) return;
            const canvas = potongDanPerbesar(video, faktor);
            if (!canvas) continue;
            if (kontras) pertegasKontras(canvas);
            const teks = await bacaCanvas(canvas);
            if (teks) { handle(teks); return; }
          }
        }
      } finally {
        busyRef.current = false;
      }
    }, 600);
    return () => { cancelled = true; clearInterval(id); };
  }, [status, bacaCanvas, handle]);

  const aturZoom = async (nilai) => {
    try {
      const video = document.getElementById(idRef.current)?.querySelector("video");
      const track = video?.srcObject?.getVideoTracks?.()[0];
      if (!track) return;
      await track.applyConstraints({ advanced: [{ zoom: nilai }] });
      setZoom((z) => (z ? { ...z, nilai } : z));
    } catch (_) { /* webcam menolak zoom */ }
  };

  return (
    <div className={`relative w-full ${large || wide ? "" : "max-w-xs mx-auto"}`}>
      {/* Reader container: MUST stay free of React-rendered children */}
      <div
        id={idRef.current}
        className={`qr-reader-box w-full overflow-hidden rounded-2xl bg-black/5 ${large ? "qr-reader-box-large min-h-[360px]" : "min-h-[240px]"}`}
      />
      {/* Wadah tersembunyi untuk pembacaan cadangan (pustaka) dari canvas. */}
      <div id={hiddenIdRef.current} className="hidden" aria-hidden="true" />
      {zoom && (
        <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-black/55 p-1">
          {[1, 2].map((kali) => {
            const nilai = Math.min(zoom.max, Math.max(zoom.min, zoom.min * kali));
            const aktif = Math.abs(zoom.nilai - nilai) < 0.01;
            return (
              <button
                key={kali}
                type="button"
                onClick={() => aturZoom(nilai)}
                className={`h-8 min-w-10 rounded-full px-2 text-xs font-bold ${aktif ? "bg-white text-[#14201A]" : "text-white"}`}
              >
                {kali}x
              </button>
            );
          })}
        </div>
      )}
      {status !== "running" && (
        <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
          {status === "starting" && (
            <div className="pointer-events-none flex flex-col items-center gap-2 text-[#5F6B63]">
              <Loader2 className="animate-spin text-[#0E4E31]" size={28} />
              <span className="text-sm">Menyalakan kamera…</span>
            </div>
          )}
          {status === "error" && (
            <div className="flex flex-col items-center gap-2 text-[#A32A2A]">
              <CameraOff size={26} />
              <span className="text-sm">{error}</span>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStatus("starting");
                  setAttempt((n) => n + 1);
                }}
                className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F]"
              >
                <RefreshCw size={15} /> Coba lagi
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
