// Halaman perangkat presensi (TANPA login, tanpa sidebar aplikasi).
// Satu kegiatan saja: scan QR peserta, absen manual H/I/S/A, dan catat tamu.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Loader2, Maximize2, Minimize2, Camera, Usb, MonitorSmartphone,
  Search, CheckCircle2, AlertTriangle, UserPlus, QrCode,
} from "lucide-react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { K1Mark } from "@/components/Logo";
import QrScanner from "@/components/QrScanner";
import useMediaQuery from "@/hooks/useMediaQuery";
import { PRESENSI } from "@/constants/testIds";
import { tanggalPanjang, hhmm } from "@/pages/admin/kegiatanUtils";

const MODE_KEY = "ekertalangu.presensi.mode";
const MODE = { kamera: "kamera", usb: "usb", pos: "pos" };
const STATUS_BTN = {
  hadir: { label: "H", full: "Hadir", on: "bg-[#14633F] text-white", off: "text-[#14633F]" },
  izin: { label: "I", full: "Izin", on: "bg-[#8A5A00] text-white", off: "text-[#6B4500]" },
  sakit: { label: "S", full: "Sakit", on: "bg-[#1D4F91] text-white", off: "text-[#1D4F91]" },
  alpha: { label: "A", full: "Alpha", on: "bg-[#A32A2A] text-white", off: "text-[#A32A2A]" },
};
const STATUS_LABEL = { hadir: "Hadir", izin: "Izin", sakit: "Sakit", alpha: "Alpha" };

/** Bunyi singkat sukses/gagal (tanpa berkas audio). */
function bunyi(ok) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = ok ? 880 : 240;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
    setTimeout(() => { try { ctx.close(); } catch (_) { /* abaikan */ } }, 400);
  } catch (_) { /* perangkat tidak mendukung audio */ }
}

function bacaMode() {
  try {
    const v = localStorage.getItem(MODE_KEY);
    return v === MODE.usb || v === MODE.pos ? v : MODE.kamera;
  } catch (_) { return MODE.kamera; }
}

export default function PresensiPerangkat() {
  const { kode } = useParams();
  const [info, setInfo] = useState(null);
  const [mati, setMati] = useState(false);
  const [counts, setCounts] = useState({ hadir: 0, izin: 0, sakit: 0, belum: 0 });
  const [peserta, setPeserta] = useState([]);
  const [tamu, setTamu] = useState([]);
  const [mode, setMode] = useState(bacaMode);
  const [flash, setFlash] = useState(null);
  const [recent, setRecent] = useState([]);
  const [layarBesar, setLayarBesar] = useState(false);
  const layarLebar = useMediaQuery("(min-width: 1024px)");
  const flashTimer = useRef(null);
  const lock = useRef(false);

  const muat = useCallback(async () => {
    try {
      const { data } = await api.get(`/presensi/${kode}`);
      setInfo(data);
      setCounts(data.counts || {});
      setPeserta(data.peserta || []);
      setTamu(data.tamu || []);
    } catch (_) {
      setMati(true);
    }
  }, [kode]);

  useEffect(() => { muat(); }, [muat]);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.head.removeChild(meta); };
  }, []);

  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  const tampilFlash = useCallback((payload) => {
    setFlash(payload);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2600);
  }, []);

  const gantiMode = (m) => {
    setMode(m);
    try { localStorage.setItem(MODE_KEY, m); } catch (_) { /* abaikan */ }
  };

  /** Jalur yang sama untuk kamera, scanner USB, dan mode pos. */
  const prosesKode = useCallback(async (teks) => {
    if (lock.current) return;
    const raw = (teks || "").trim();
    if (!raw) return;
    lock.current = true;
    try {
      const { data } = await api.post(`/presensi/${kode}/scan`, { content: raw });
      if (data.counts) setCounts(data.counts);
      setPeserta((prev) => prev.map((p) => (
        p.id === data.user_id ? { ...p, status: "hadir" } : p
      )));
      setRecent((prev) => [
        { id: `${data.user_id}-${Date.now()}`, nama: data.nama,
          already: data.already, jam: data.arrival_time },
        ...prev,
      ].slice(0, 5));
      tampilFlash({
        kind: data.already ? "dup" : "ok",
        nama: data.nama,
        pesan: data.already ? "Sudah absen" : "Hadir",
      });
      bunyi(true);
    } catch (e) {
      const detail = e.response?.data?.detail;
      const pesan = (detail && typeof detail === "object" && detail.pesan)
        ? detail.pesan
        : (e.response?.status === 410 ? "Tautan tidak aktif" : "QR tidak dikenal");
      tampilFlash({ kind: "bad", nama: detail?.nama || null, pesan });
      bunyi(false);
    } finally {
      setTimeout(() => { lock.current = false; }, 1200);
    }
  }, [kode, tampilFlash]);

  const absenManual = async (row, status) => {
    try {
      const { data } = await api.post(`/presensi/${kode}/absen`, {
        user_id: row.id, status,
      });
      if (data.counts) setCounts(data.counts);
      setPeserta((prev) => prev.map((p) => (
        p.id === row.id ? { ...p, status } : p
      )));
      tampilFlash({ kind: "ok", nama: row.nama, pesan: STATUS_LABEL[status] });
      bunyi(true);
    } catch (e) {
      tampilFlash({ kind: "bad", nama: row.nama, pesan: formatApiErrorDetail(e.response?.data?.detail) });
      bunyi(false);
    }
  };

  const catatTamu = async (nama) => {
    const { data } = await api.post(`/presensi/${kode}/tamu`, { name: nama });
    if (data.counts) setCounts(data.counts);
    setTamu((prev) => [...prev, { id: data.id, nama: data.nama, jam: data.jam }]);
    return data;
  };

  const toggleLayarBesar = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        setLayarBesar(true);
      } else {
        await document.exitFullscreen?.();
        setLayarBesar(false);
      }
    } catch (_) { /* browser menolak */ }
  };

  useEffect(() => {
    const onFs = () => setLayarBesar(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  if (mati) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4EE] px-4" data-testid={PRESENSI.tidakAktif}>
        <div className="w-full max-w-sm rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center">
          <AlertTriangle className="mx-auto text-[#A32A2A]" size={32} />
          <p className="mt-3 font-semibold text-[#14201A]">
            Tautan presensi tidak aktif. Hubungi pengurus.
          </p>
        </div>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4EE]">
        <Loader2 className="animate-spin text-[#0E4E31] motion-reduce:animate-none" size={30} />
      </div>
    );
  }

  const k = info.kegiatan || {};
  const layarSempit = !layarLebar;

  return (
    <div className="min-h-screen bg-[#F6F4EE] pb-10">
      <header className="sticky top-0 z-20 border-b border-[#E7E3D8] bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <K1Mark size={34} variant="light" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#14201A]">{k.nama}</p>
            <p className="truncate text-xs text-[#5F6B63]">
              Perangkat presensi · {tanggalPanjang(k.tanggal)}
            </p>
          </div>
          <button
            type="button"
            data-testid={PRESENSI.layarBesar}
            onClick={toggleLayarBesar}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E3D8] bg-white px-3 text-xs font-semibold text-[#14201A] hover:border-[#14633F]"
          >
            {layarBesar ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            {layarBesar ? "Keluar" : "Layar besar"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-4">
        {/* Empat angka */}
        <div className="grid grid-cols-4 gap-2" data-testid="presensi-angka">
          {[
            { key: "hadir", label: "Hadir", cls: "text-[#0E4E31]" },
            { key: "izin", label: "Izin", cls: "text-[#6B4500]" },
            { key: "sakit", label: "Sakit", cls: "text-[#1D4F91]" },
            { key: "belum", label: "Belum absen", cls: "text-[#5F6B63]" },
          ].map((n) => (
            <div key={n.key} className="rounded-2xl border border-[#E7E3D8] bg-white px-2 py-2.5 text-center">
              <div className={`font-heading text-2xl font-extrabold leading-none ${n.cls}`}>{counts[n.key] ?? 0}</div>
              <div className="mt-1 text-[11px] font-semibold text-[#5F6B63]">{n.label}</div>
            </div>
          ))}
        </div>

        <div className={layarSempit ? "mt-3 space-y-3" : "mt-3 grid gap-3 lg:grid-cols-2"}>
          {/* Kolom kiri */}
          <div className="space-y-3">
            <KartuScan
              mode={mode}
              onGantiMode={gantiMode}
              layarSempit={layarSempit}
              onDetected={prosesKode}
              flash={flash}
            />
            <KartuBarcode kode={kode} barcode={info.barcode} />
          </div>

          {/* Kolom kanan */}
          <div className="space-y-3">
            <KartuManual peserta={peserta} onAbsen={absenManual} />
            <KartuTamu tamu={tamu} onCatat={catatTamu} onFlash={tampilFlash} />
          </div>
        </div>
      </main>

      {/* Mode pos: layar penuh, perilaku sama seperti mode pos sebelumnya. */}
      {!layarSempit && mode === MODE.pos && (
        <PosOverlay
          kegiatan={k}
          counts={counts}
          recent={recent}
          flash={flash}
          onDetected={prosesKode}
          onKeluar={() => gantiMode(MODE.kamera)}
        />
      )}
    </div>
  );
}

/* ------------------------- Mode pos (layar penuh) ------------------------- */
function PosOverlay({ kegiatan, counts, recent, flash, onDetected, onKeluar }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F6F4EE]" data-testid="presensi-pos">
      <div className="flex items-center gap-2 border-b border-[#E7E3D8] bg-white px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#14201A]">{kegiatan.nama}</p>
          <p className="text-xs text-[#5F6B63]">Hadir {counts.hadir ?? 0} · Belum {counts.belum ?? 0}</p>
        </div>
        <button type="button" onClick={onKeluar}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F]">
          Keluar
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <div className="relative overflow-hidden rounded-2xl border border-[#E7E3D8] bg-[#F0EEE6]">
          <QrScanner onDetected={onDetected} large wide />
          {flash && (
            <div className="scan-flash pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/50 px-4 text-center">
              {flash.kind === "bad" ? (
                <>
                  {flash.nama && <span className="text-xl font-extrabold text-white">{flash.nama}</span>}
                  <span className="rounded-full bg-[#FBE5E3] px-4 py-2 text-base font-extrabold text-[#A32A2A]">
                    {flash.pesan}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-3xl font-extrabold text-white">{flash.nama}</span>
                  <span className={`rounded-full px-3 py-1 text-base font-bold ${
                    flash.kind === "dup" ? "bg-[#FBF1D6] text-[#6B4500]" : "bg-[#E3F3EA] text-[#0E4E31]"
                  }`}>
                    {flash.pesan}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <section className="mt-3 overflow-hidden rounded-xl border border-[#E7E3D8] bg-white">
          <h3 className="border-b border-[#E7E3D8] px-3.5 py-2.5 text-sm font-bold text-[#14201A]">
            5 peserta terakhir
          </h3>
          {recent.length ? (
            <div className="divide-y divide-[#E7E3D8]">
              {recent.map((r) => (
                <div key={r.id} className="flex items-center gap-2.5 px-3.5 py-2 text-sm">
                  <CheckCircle2 size={17} className="shrink-0 text-[#0E4E31]" />
                  <span className="min-w-0 flex-1 truncate font-semibold text-[#14201A]">{r.nama}</span>
                  <span className="shrink-0 text-xs text-[#5F6B63]">
                    {r.already ? "Sudah hadir" : "Hadir"}{r.jam ? ` · ${hhmm(r.jam)}` : ""}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="p-4 text-center text-sm text-[#5F6B63]">Belum ada peserta yang dipindai.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------ Kartu scan QR ------------------------------ */
function KartuScan({ mode, onGantiMode, layarSempit, onDetected, flash }) {
  const pilihan = layarSempit
    ? []
    : [
      { key: MODE.kamera, label: "Kamera", icon: Camera },
      { key: MODE.usb, label: "Scanner USB", icon: Usb },
      { key: MODE.pos, label: "Mode pos", icon: MonitorSmartphone },
    ];
  const aktif = layarSempit ? MODE.kamera : mode;

  return (
    <section className="rounded-2xl border border-[#E7E3D8] bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading font-bold text-[#14201A]">Scan QR</h2>
        {pilihan.length > 0 && (
          <div className="flex gap-1 rounded-xl bg-[#F0EEE6] p-1">
            {pilihan.map((p) => {
              const Icon = p.icon;
              const on = aktif === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  data-testid={p.key === MODE.kamera ? PRESENSI.modeKamera
                    : p.key === MODE.usb ? PRESENSI.modeUsb : PRESENSI.modePos}
                  onClick={() => onGantiMode(p.key)}
                  aria-pressed={on}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    on ? "bg-white text-[#0E4E31] shadow-sm" : "text-[#5F6B63] hover:text-[#14201A]"
                  }`}
                >
                  <Icon size={14} /> {p.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-2">
        {aktif === MODE.usb ? (
          <ScannerUsb onDetected={onDetected} flash={flash} />
        ) : aktif === MODE.pos ? (
          <div className="rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] p-6 text-center">
            <MonitorSmartphone className="mx-auto text-[#0E4E31]" size={26} />
            <p className="mt-2 text-sm font-semibold text-[#14201A]">Mode pos sedang terbuka.</p>
            <p className="mt-1 text-xs text-[#5F6B63]">
              Kamera tampil penuh di layar. Tekan Keluar untuk kembali.
            </p>
          </div>
        ) : (
          <div className={`relative overflow-hidden rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] ${
            aktif === MODE.pos ? "min-h-[52vh]" : "min-h-[300px]"
          }`}>
            <QrScanner onDetected={onDetected} large wide />
            {flash && (
              <div className="scan-flash pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/50 px-4 text-center">
                {flash.kind === "bad" ? (
                  <>
                    {flash.nama && <span className="text-xl font-extrabold text-white">{flash.nama}</span>}
                    <span className="rounded-full bg-[#FBE5E3] px-4 py-2 text-base font-extrabold text-[#A32A2A]">
                      {flash.pesan}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-extrabold text-white">{flash.nama}</span>
                    <span className={`rounded-full px-3 py-1 text-sm font-bold ${
                      flash.kind === "dup" ? "bg-[#FBF1D6] text-[#6B4500]" : "bg-[#E3F3EA] text-[#0E4E31]"
                    }`}>
                      {flash.pesan}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-[#5F6B63]">
        Arahkan kamera ke QR pribadi peserta (menu “QR Saya”) atau kartu peserta.
      </p>
    </section>
  );
}

/* --------------------------- Scanner USB (laptop) --------------------------- */
function ScannerUsb({ onDetected, flash }) {
  const inputRef = useRef(null);
  const bufRef = useRef("");
  const lastAtRef = useRef(0);
  const terakhirRef = useRef({ teks: "", at: 0 });

  // Kolom isian tak terlihat selalu fokus: klik di mana pun pada kotak ini
  // mengembalikan fokus ke kolom pemindai.
  useEffect(() => {
    const fokus = () => {
      const el = inputRef.current;
      if (el && document.activeElement !== el) el.focus({ preventScroll: true });
    };
    fokus();
    const t = setInterval(fokus, 1000);
    return () => clearInterval(t);
  }, []);

  const onKeyDown = (e) => {
    const now = Date.now();
    if (e.key === "Enter") {
      const teks = bufRef.current.trim();
      bufRef.current = "";
      lastAtRef.current = 0;
      if (!teks) return;
      // Abaikan kode yang sama dalam 3 detik.
      if (teks === terakhirRef.current.teks && now - terakhirRef.current.at < 3000) return;
      terakhirRef.current = { teks, at: now };
      onDetected(teks);
      return;
    }
    if (e.key.length !== 1) return;
    // Ketikan manusia (jeda >= 50 ms) memulai buffer baru.
    if (now - lastAtRef.current >= 50) bufRef.current = "";
    lastAtRef.current = now;
    bufRef.current += e.key;
  };

  return (
    <div className="relative rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] p-4"
      data-testid={PRESENSI.usbStatus}
      onClick={() => inputRef.current?.focus({ preventScroll: true })}>
      <div className="flex items-center gap-2 text-[#0E4E31]">
        <Usb size={18} />
        <span className="font-bold">Siap memindai</span>
      </div>
      <p className="mt-1 text-xs text-[#5F6B63]">
        Tembakkan scanner ke QR peserta. Kolom ini selalu aktif — tidak perlu diklik.
      </p>
      <input
        ref={inputRef}
        data-testid={PRESENSI.usbInput}
        onKeyDown={onKeyDown}
        aria-label="Kolom pemindai USB"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className="absolute inset-0 h-full w-full cursor-default opacity-0"
      />
      {flash && (
        <div className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${
          flash.kind === "bad" ? "bg-[#FBE5E3] text-[#A32A2A]" : "bg-[#E3F3EA] text-[#0E4E31]"
        }`}>
          {flash.nama ? `${flash.nama} · ` : ""}{flash.pesan}
        </div>
      )}
    </div>
  );
}

/* ---------------------------- Barcode kegiatan ---------------------------- */
function KartuBarcode({ kode, barcode }) {
  const boxRef = useRef(null);
  const [penuh, setPenuh] = useState(false);
  const [qr, setQr] = useState(barcode);
  const timerRef = useRef(null);

  // QR kegiatan berganti tiap 30 detik: ambil ulang tepat setelah jendela berakhir.
  useEffect(() => {
    let batal = false;
    const jadwalkan = (data) => {
      if (batal) return;
      const sisa = data?.valid_until
        ? Math.max(1000, Date.parse(data.valid_until) - Date.now() + 400)
        : 30000;
      timerRef.current = setTimeout(async () => {
        try {
          const { data: d } = await api.get(`/presensi/${kode}/qr`);
          if (batal) return;
          setQr(d.barcode);
          jadwalkan(d.barcode);
        } catch (_) {
          jadwalkan(null);
        }
      }, sisa);
    };
    jadwalkan(barcode);
    return () => {
      batal = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [kode, barcode]);

  const toggle = async () => {
    try {
      if (!document.fullscreenElement) {
        await boxRef.current?.requestFullscreen?.();
        setPenuh(true);
      } else {
        await document.exitFullscreen?.();
        setPenuh(false);
      }
    } catch (_) { /* browser menolak */ }
  };

  useEffect(() => {
    const onFs = () => setPenuh(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  return (
    <section className="rounded-2xl border border-[#E7E3D8] bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading font-bold text-[#14201A] flex items-center gap-1.5">
          <QrCode size={16} className="text-[#0E4E31]" /> Barcode kegiatan
        </h2>
        <button
          type="button"
          data-testid={PRESENSI.barcodeFullscreen}
          onClick={toggle}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E7E3D8] bg-white px-2.5 text-xs font-semibold text-[#14201A] hover:border-[#14633F]"
        >
          {penuh ? <Minimize2 size={14} /> : <Maximize2 size={14} />} Layar penuh
        </button>
      </div>
      <div ref={boxRef} className="mt-2 flex flex-col items-center justify-center rounded-xl bg-white p-2">
        {qr?.image ? (
          <img src={qr.image} alt="QR absen kegiatan"
            className="h-auto w-full max-w-[220px] rounded-lg border border-[#E7E3D8] p-1.5" />
        ) : (
          <p className="p-4 text-sm text-[#5F6B63]">QR kegiatan belum tersedia.</p>
        )}
        <p className="mt-1.5 text-center text-xs text-[#5F6B63]">
          Peserta memindai QR ini lewat HP untuk absen sendiri.
        </p>
        <p className="text-center text-[11px] text-[#8A948D]">QR diperbarui otomatis</p>
      </div>
    </section>
  );
}

/* --------------------------- Manual kehadiran --------------------------- */
function KartuManual({ peserta, onAbsen }) {
  const [q, setQ] = useState("");
  const [semua, setSemua] = useState(false);
  const [busy, setBusy] = useState(null);

  const hasil = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t ? peserta.filter((p) => (p.nama || "").toLowerCase().includes(t)) : peserta;
    return list;
  }, [peserta, q]);

  const tampil = semua || q.trim() ? hasil.slice(0, 200) : hasil.slice(0, 6);

  const tekan = async (row, status) => {
    setBusy(`${row.id}-${status}`);
    try { await onAbsen(row, status); } finally { setBusy(null); }
  };

  return (
    <section className="rounded-2xl border border-[#E7E3D8] bg-white p-3">
      <h2 className="font-heading font-bold text-[#14201A]">Manual kehadiran</h2>
      <div className="relative mt-2">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
        <input
          data-testid={PRESENSI.cariPeserta}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama peserta"
          maxLength={60}
          className="h-11 w-full rounded-xl border border-[#8A948D] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#14633F]"
        />
      </div>

      {tampil.length === 0 ? (
        <p className="p-4 text-center text-sm text-[#5F6B63]">
          {peserta.length === 0 ? "Belum ada peserta di kegiatan ini." : "Nama tidak ditemukan."}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-[#E7E3D8]">
          {tampil.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-1.5">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#14201A]">{p.nama}</span>
              {p.status && (
                <span className="shrink-0 rounded-full bg-[#F0EEE6] px-2 py-0.5 text-[11px] font-semibold text-[#5F6B63]">
                  {STATUS_LABEL[p.status] || p.status}
                </span>
              )}
              <span className="flex shrink-0 gap-1">
                {Object.entries(STATUS_BTN).map(([key, meta]) => {
                  const on = p.status === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-testid={`${PRESENSI.statusPrefix}-${key}-${p.id}`}
                      onClick={() => tekan(p, key)}
                      disabled={busy === `${p.id}-${key}`}
                      aria-label={`${meta.full} untuk ${p.nama}`}
                      aria-pressed={on}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                        on ? `${meta.on} border-transparent` : `border-[#E7E3D8] bg-white ${meta.off} hover:bg-[#F6F4EE]`
                      } disabled:opacity-50`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!semua && !q.trim() && hasil.length > 6 && (
        <button
          type="button"
          data-testid={PRESENSI.lihatSemua}
          onClick={() => setSemua(true)}
          className="mt-2 min-h-10 w-full rounded-xl border border-[#E7E3D8] bg-white text-sm font-semibold text-[#0E4E31] hover:bg-[#F6F4EE]"
        >
          Lihat semua ({hasil.length})
        </button>
      )}
    </section>
  );
}

/* ---------------------------- Belum punya akun ---------------------------- */
function KartuTamu({ tamu, onCatat, onFlash }) {
  const [nama, setNama] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const kirim = async (e) => {
    e.preventDefault();
    if (nama.trim().length < 2) { setErr("Nama minimal 2 huruf."); return; }
    setErr("");
    setBusy(true);
    try {
      const data = await onCatat(nama.trim());
      setNama("");
      onFlash({ kind: "ok", nama: data.nama, pesan: "Hadir" });
      bunyi(true);
    } catch (e2) {
      setErr(formatApiErrorDetail(e2.response?.data?.detail));
      bunyi(false);
    } finally { setBusy(false); }
  };

  return (
    <section className="rounded-2xl border border-[#E7E3D8] bg-white p-3">
      <h2 className="font-heading font-bold text-[#14201A] flex items-center gap-1.5">
        <UserPlus size={16} className="text-[#0E4E31]" /> Belum punya akun?
      </h2>
      <p className="mt-1 text-xs text-[#5F6B63]">
        Tulis nama, otomatis tercatat hadir sebagai tamu.
      </p>
      <form onSubmit={kirim} className="mt-2 flex gap-2">
        <input
          data-testid={PRESENSI.tamuInput}
          value={nama}
          onChange={(e) => { setNama(e.target.value); setErr(""); }}
          placeholder="Nama tamu"
          maxLength={80}
          className="h-11 min-w-0 flex-1 rounded-xl border border-[#8A948D] bg-white px-3 text-sm outline-none focus:border-[#14633F]"
        />
        <button
          type="submit"
          data-testid={PRESENSI.tamuSubmit}
          disabled={busy}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#14633F] px-3.5 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60"
        >
          {busy ? <Loader2 size={15} className="animate-spin motion-reduce:animate-none" /> : <CheckCircle2 size={15} />}
          Catat hadir
        </button>
      </form>
      {err && <p className="mt-1.5 text-xs text-[#A32A2A]">{err}</p>}

      {tamu.length > 0 && (
        <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-[#E7E3D8]">
          <ul className="divide-y divide-[#E7E3D8]">
            {tamu.map((t) => (
              <li key={t.id} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                <CheckCircle2 size={14} className="shrink-0 text-[#0E4E31]" />
                <span className="min-w-0 flex-1 truncate font-semibold text-[#14201A]">{t.nama}</span>
                <span className="shrink-0 text-xs text-[#5F6B63]">{hhmm(t.jam)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
