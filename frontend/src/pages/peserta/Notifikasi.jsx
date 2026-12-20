import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Bell, BellOff, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import {
  aktifkanPush, izinNotifikasi, langgananAktif, matikanPush, pushDidukung,
} from "@/lib/push";

const SAKLAR = [
  { key: "pengingat_harian", label: "Pengingat kegiatan hari ini", sub: "Dikirim tiap pagi kalau hari ini ada kegiatan." },
  { key: "pengumuman", label: "Pengumuman", sub: "Kabar baru dari pengurus." },
  { key: "absen_tercatat", label: "Absen tercatat", sub: "Konfirmasi setelah absen berhasil." },
];

export default function Notifikasi({ onBack }) {
  const [status, setStatus] = useState(null);
  const [pref, setPref] = useState(null);
  const [langganan, setLangganan] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");

  const muat = useCallback(async () => {
    try {
      const { data } = await api.get("/push/status");
      setStatus(data);
      setPref(data.pref || {});
      if (data.enabled) {
        const sub = await langgananAktif();
        setLangganan(Boolean(sub));
      }
    } catch (e) {
      setStatus({ enabled: false });
      setPesan(formatApiErrorDetail(e.response?.data?.detail));
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const ubahPref = async (key, nilai) => {
    const next = { ...pref, [key]: nilai };
    setPref(next);
    try {
      const { data } = await api.patch("/push/pref", { [key]: nilai });
      setPref(data.pref || next);
    } catch (e) {
      setPref(pref);
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const aktifkan = async () => {
    setSibuk(true);
    setPesan("");
    try {
      const res = await aktifkanPush(status?.public_key);
      if (res.ok) {
        setLangganan(true);
        toast.success("Notifikasi aktif di HP ini.");
      } else if (res.reason === "denied") {
        setPesan("Izin notifikasi ditolak. Aktifkan lewat pengaturan browser, lalu muat ulang halaman.");
      } else if (res.reason === "unsupported") {
        setPesan("Browser ini belum mendukung notifikasi.");
      }
    } catch {
      setPesan("Gagal mengaktifkan notifikasi. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  };

  const matikan = async () => {
    setSibuk(true);
    try {
      await matikanPush();
      setLangganan(false);
      toast.success("Notifikasi dimatikan di HP ini.");
    } catch {
      toast.error("Gagal mematikan notifikasi.");
    } finally {
      setSibuk(false);
    }
  };

  const didukung = pushDidukung();
  const ditolak = izinNotifikasi() === "denied";

  return (
    <div className="space-y-4" data-testid="notifikasi-page">
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="notifikasi-back"
          onClick={onBack}
          aria-label="Kembali"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#14201A] hover:bg-[#F0EEE6]"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-heading text-xl font-bold text-[#14201A]">Notifikasi</h1>
      </div>

      {status === null ? (
        <p className="rounded-2xl border border-[#E7E3D8] bg-white p-6 text-center text-sm text-[#5F6B63]">Memuat…</p>
      ) : !status.enabled ? (
        <div className="rounded-2xl border border-[#E7E3D8] bg-white p-5 text-center" data-testid="notifikasi-nonaktif">
          <BellOff className="mx-auto text-[#5F6B63]" size={26} />
          <p className="mt-2 text-sm text-[#5F6B63]">Notifikasi belum tersedia di server.</p>
        </div>
      ) : (
        <>
          {langganan ? (
            <div
              data-testid="notifikasi-aktif"
              className="flex items-center gap-2 rounded-2xl bg-[#14633F] px-4 py-3 text-sm font-semibold text-white"
            >
              <CheckCircle2 size={18} /> Notifikasi aktif di HP ini
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E7E3D8] bg-white p-4" data-testid="notifikasi-belum">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#14201A]">
                <Bell size={17} className="text-[#0E4E31]" /> Notifikasi belum aktif di HP ini
              </div>
              {!didukung ? (
                <p className="mt-2 text-xs text-[#5F6B63]">
                  Browser ini belum mendukung notifikasi. Di iPhone, tambahkan aplikasi ke Layar Utama dulu.
                </p>
              ) : (
                <button
                  type="button"
                  data-testid="notifikasi-aktifkan"
                  onClick={aktifkan}
                  disabled={sibuk}
                  className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60"
                >
                  {sibuk ? "Mengaktifkan…" : "Aktifkan"}
                </button>
              )}
              {ditolak && (
                <p className="mt-2 text-xs text-[#A32A2A]">
                  Izin notifikasi ditolak. Aktifkan lewat pengaturan browser, lalu muat ulang halaman.
                </p>
              )}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-[#E7E3D8] bg-white">
            {SAKLAR.map((s) => {
              const on = Boolean(pref?.[s.key]);
              return (
                <div key={s.key} className="flex items-center gap-3 border-b border-[#E7E3D8] px-4 py-3 last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#14201A]">{s.label}</div>
                    <div className="mt-0.5 text-xs text-[#5F6B63]">{s.sub}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={s.label}
                    data-testid={`notifikasi-switch-${s.key}`}
                    onClick={() => ubahPref(s.key, !on)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      on ? "bg-[#14633F]" : "bg-[#D9D4C5]"
                    }`}
                  >
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                      on ? "translate-x-5" : "translate-x-0.5"
                    }`} />
                  </button>
                </div>
              );
            })}
          </div>

          {langganan && (
            <button
              type="button"
              data-testid="notifikasi-matikan"
              onClick={matikan}
              disabled={sibuk}
              className="text-xs font-semibold text-[#A32A2A] underline disabled:opacity-60"
            >
              Matikan notifikasi di HP ini
            </button>
          )}
          {pesan && <p className="text-xs text-[#A32A2A]">{pesan}</p>}
        </>
      )}
    </div>
  );
}
