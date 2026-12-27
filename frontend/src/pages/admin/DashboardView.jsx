import { useEffect, useState } from "react";
import {
  CalendarDays, Loader2, CalendarPlus, UserPlus, FileBarChart2, Megaphone, Plus, ChevronRight,
} from "lucide-react";
import { api } from "@/lib/api";
import { DASHBOARD } from "@/constants/testIds";
import MaintenanceBanner from "@/components/MaintenanceBanner";
import TipsHalaman from "@/components/TipsHalaman";
import { useMaintenance } from "@/lib/maintenance";
import { todayIndo } from "./adminUtils";
import { typeLabel, tanggalSingkat } from "./kegiatanUtils";
import { JudulHalaman } from "./ui";

/** Angka ringkas tanpa kotak (tiga angka berderet). */
function Angka({ label, value, testid }) {
  return (
    <div data-testid={testid}>
      <div className="font-heading text-[32px] font-bold leading-none tracking-tight text-[#14201A] sm:text-[40px]">
        {value}
      </div>
      <div className="mt-1.5 text-[13px] text-[#6B776F]">{label}</div>
    </div>
  );
}

export default function DashboardView({
  user,
  onGoto,
  onAddPeserta,
  onAddKegiatan,
  onOpenKegiatan,
  onOpenPengumuman,
  role = "admin",
}) {
  const [d, setD] = useState(null);
  const [pengumuman, setPengumuman] = useState(null);
  const maintenance = useMaintenance();
  const maintenanceOngoing = maintenance.ongoing;
  const adaPemeliharaan = maintenance.state === "scheduled" || maintenance.state === "ongoing";

  useEffect(() => {
    api.get("/admin/dashboard").then(({ data }) => setD(data)).catch(() => setD(false));
    api.get("/staff/pengumuman").then(({ data }) => setPengumuman(Array.isArray(data) ? data : [])).catch(() => setPengumuman([]));
  }, [role]);

  if (d === null) {
    return <div className="p-16 flex justify-center"><Loader2 className="animate-spin text-[#0f6e56]" size={30} /></div>;
  }
  if (d === false) {
    return <div className="p-10 text-center text-[#6B776F]">Gagal memuat data dashboard.</div>;
  }

  const hariIni = new Date().toISOString().slice(0, 10);
  const kegiatanHariIni = (d.upcoming || []).filter((k) => k.date === hariIni).length;

  const shortcuts = [
    { key: "tambah-peserta", label: "Tambah peserta", icon: UserPlus, action: onAddPeserta, testId: DASHBOARD.shortcuts.addPeserta, writes: true },
    { key: "tambah-kegiatan", label: "Tambah kegiatan", icon: CalendarPlus, action: onAddKegiatan, testId: DASHBOARD.shortcuts.addKegiatan, writes: true },
    { key: "rekap-bulanan", label: "Rekap bulanan", icon: FileBarChart2, action: () => onGoto && onGoto("rekap-bulanan"), testId: DASHBOARD.shortcuts.rekapBulanan, writes: false },
  ];

  const daftarPengumuman = (pengumuman || []).slice(0, 3);

  return (
    <div>
      <JudulHalaman
        title={`Selamat datang, ${user?.name || "-"}`}
        desc={<span className="inline-flex items-center gap-1.5"><CalendarDays size={15} /> {todayIndo()}</span>}
        testid={DASHBOARD.welcome}
      />

      <TipsHalaman halaman="beranda" />

      {/* Tiga angka berderet tanpa kotak */}
      <div className="mb-6 grid grid-cols-3 gap-4 border-b border-[#F0EEE8] pb-7" data-testid={DASHBOARD.totalPeserta}>
        <Angka label="Peserta aktif" value={d.total_peserta} testid="dashboard-peserta-aktif" />
        <Angka label="Hadir bulan ini" value={d.hadir_bulan_ini ?? 0} testid="dashboard-hadir-bulan" />
        <Angka label="Kegiatan hari ini" value={kegiatanHariIni} testid="dashboard-kegiatan-hari" />
      </div>

      {/* Pintasan cepat: tombol bergaris (bukan tombol utama) */}
      <div className="mb-8 flex flex-wrap gap-2.5" data-testid={DASHBOARD.shortcutsContainer}>
        {shortcuts.map((s) => {
          const Icon = s.icon;
          const off = s.writes && maintenanceOngoing;
          return (
            <button
              key={s.key}
              data-testid={s.testId}
              onClick={off ? undefined : s.action}
              aria-disabled={off || undefined}
              disabled={off}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-[#DDDCD5] bg-white px-4 text-sm font-semibold text-[#14201A] transition-colors ${
                off ? "cursor-not-allowed opacity-50" : "hover:border-[#0f6e56] hover:text-[#0f6e56]"
              }`}
            >
              <Icon size={16} /> {s.label}
              {maintenanceOngoing && s.writes && <span className="text-[11px] font-medium text-[#98A29C]">Nonaktif</span>}
            </button>
          );
        })}
      </div>

      {/* Perlu perhatian — gabungan banner informasi menjadi satu blok ringkas */}
      <section className="mb-8" data-testid="dashboard-perlu-perhatian">
        <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.1em] text-[#98A29C]">Perlu perhatian</h2>
        {adaPemeliharaan ? (
          <MaintenanceBanner
            state={maintenance.state}
            startAt={maintenance.startAt}
            endAt={maintenance.endAt}
            onDetail={() => onGoto?.("pemeliharaan")}
          />
        ) : (
          <div className="flex items-center gap-2 text-sm text-[#6B776F]">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#0f6e56]" aria-hidden="true" />
            Tidak ada yang perlu ditindaklanjuti.
          </div>
        )}
      </section>

      {/* Kegiatan terdekat */}
      <section className="mb-8" data-testid={DASHBOARD.activitiesSection}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-[#14201A]">Kegiatan terdekat</h2>
          <button
            onClick={() => onGoto && onGoto("kegiatan")}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg text-sm font-semibold text-[#0f6e56] hover:underline"
          >
            Kelola <ChevronRight size={15} />
          </button>
        </div>
        {(!d.upcoming || d.upcoming.length === 0) ? (
          <p className="border-t border-[#F0EEE8] py-4 text-sm text-[#6B776F]">Belum ada kegiatan mendatang.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left" data-testid={DASHBOARD.kegiatanTable}>
              <thead>
                <tr className="border-b border-[#ECEAE4] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#98A29C]">
                  <th scope="col" className="py-2.5 pr-4">Nama kegiatan</th>
                  <th scope="col" className="px-4 py-2.5">Jenis</th>
                  <th scope="col" className="px-4 py-2.5">Tanggal &amp; waktu</th>
                  <th scope="col" className="py-2.5 pl-4 text-right">Kehadiran</th>
                </tr>
              </thead>
              <tbody>
                {d.upcoming.map((k) => (
                  <tr key={k.id} className="border-b border-[#F0EEE8] transition-colors last:border-b-0 hover:bg-[#FAFAF7]">
                    <td className="py-3.5 pr-4 text-[15px] font-semibold text-[#14201A]">
                      <button
                        type="button"
                        data-testid={`${DASHBOARD.kegiatanRowPrefix}-${k.id}`}
                        onClick={() => onOpenKegiatan?.(k.id)}
                        className="text-left hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0f6e56]"
                      >
                        {k.name}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#6B776F]">{typeLabel(k.type)}</td>
                    <td className="px-4 py-3.5 text-sm text-[#6B776F]">
                      {tanggalSingkat(k.date)} · {k.start_time}–{k.end_time}
                    </td>
                    <td className="py-3.5 pl-4 text-right text-sm font-semibold text-[#14201A]">
                      {k.counts?.hadir ?? 0}/{k.counts?.total ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pengumuman — bagian di Dashboard */}
      <section data-testid="dashboard-pengumuman">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-bold text-[#14201A]">Pengumuman</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="dashboard-pengumuman-buat"
              onClick={() => onOpenPengumuman?.("baru")}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#DDDCD5] bg-white px-3.5 text-sm font-semibold text-[#14201A] transition-colors hover:border-[#0f6e56] hover:text-[#0f6e56]"
            >
              <Plus size={15} /> Buat pengumuman
            </button>
            <button
              type="button"
              data-testid="dashboard-pengumuman-kelola"
              onClick={() => onOpenPengumuman?.("kelola")}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-1 text-sm font-semibold text-[#0f6e56] hover:underline"
            >
              Kelola semua <ChevronRight size={15} />
            </button>
          </div>
        </div>
        {pengumuman === null ? (
          <div className="py-4 flex justify-center"><Loader2 className="animate-spin text-[#0f6e56]" size={20} /></div>
        ) : daftarPengumuman.length === 0 ? (
          <p className="border-t border-[#F0EEE8] py-4 text-sm text-[#6B776F]">Belum ada pengumuman.</p>
        ) : (
          <div className="border-t border-[#F0EEE8]">
            {daftarPengumuman.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onOpenPengumuman?.("kelola")}
                className="flex w-full items-center gap-3 border-b border-[#F0EEE8] py-3.5 text-left transition-colors hover:bg-[#FAFAF7]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F2F1EC] text-[#3E4A44]">
                  <Megaphone size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-[#14201A]">{p.title}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-[#6B776F]">{p.body || p.catatan || "—"}</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-[#B8BDB9]" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
