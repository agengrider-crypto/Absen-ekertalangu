import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { api } from "@/lib/api";
import {
  aktifkanPush, ajakanDitunda, isIos, isStandalone, izinNotifikasi,
  langgananAktif, pushDidukung, tundaAjakan,
} from "@/lib/push";

/**
 * Kartu ajakan "Aktifkan notifikasi" di Beranda peserta.
 * Hanya tampil bila push didukung & aktif di server, belum berlangganan,
 * izin belum ditolak, dan belum ditunda ("Nanti saja").
 */
export default function PushAjakan() {
  const [status, setStatus] = useState(null);
  const [sembunyi, setSembunyi] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");
  const [sudahLangganan, setSudahLangganan] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await api.get("/push/status");
        if (!alive) return;
        setStatus(data);
        if (data?.enabled) {
          const sub = await langgananAktif();
          if (alive) setSudahLangganan(Boolean(sub));
        }
      } catch {
        if (alive) setStatus({ enabled: false });
      }
    })();
    return () => { alive = false; };
  }, []);

  if (sembunyi || !status?.enabled) return null;
  if (sudahLangganan) return null;
  if (ajakanDitunda()) return null;
  if (izinNotifikasi() === "denied") return null;

  const iphoneBelumPasang = isIos() && !isStandalone();
  const didukung = pushDidukung();

  const aktifkan = async () => {
    setSibuk(true);
    setPesan("");
    try {
      const res = await aktifkanPush(status.public_key);
      if (res.ok) {
        setSudahLangganan(true);
        setSembunyi(true);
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

  const nanti = () => {
    tundaAjakan(7);
    setSembunyi(true);
  };

  return (
    <div
      data-testid="push-ajakan"
      className="push-ajakan rounded-[18px] border border-[#E7E3D8] bg-white p-4"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E3F3EA] text-[#0E4E31]">
          <Bell size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="font-heading text-sm font-bold text-[#14201A]">Aktifkan notifikasi</div>
            <button
              type="button"
              onClick={nanti}
              aria-label="Tutup"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#5F6B63] hover:bg-[#F0EEE6]"
            >
              <X size={15} />
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#5F6B63]">
            Dapat pengingat kegiatan dan kabar pengumuman terbaru, tanpa membuka aplikasi.
          </p>

          {iphoneBelumPasang ? (
            <p className="mt-3 rounded-lg bg-[#FBF1D6] px-2.5 py-2 text-xs text-[#6B4500]">
              Di iPhone, tambahkan aplikasi ke Layar Utama dulu agar notifikasi bisa aktif.
            </p>
          ) : !didukung ? (
            <p className="mt-3 text-xs text-[#5F6B63]">Browser ini belum mendukung notifikasi.</p>
          ) : (
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                data-testid="push-aktifkan"
                onClick={aktifkan}
                disabled={sibuk}
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60"
              >
                {sibuk ? "Mengaktifkan…" : "Aktifkan"}
              </button>
              <button
                type="button"
                data-testid="push-nanti"
                onClick={nanti}
                className="text-sm font-semibold text-[#5F6B63] hover:text-[#0E4E31]"
              >
                Nanti saja
              </button>
            </div>
          )}
          {pesan && <p className="mt-2 text-xs text-[#A32A2A]">{pesan}</p>}
        </div>
      </div>
    </div>
  );
}
