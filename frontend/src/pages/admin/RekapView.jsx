// Halaman "Rekap" — menggabungkan Rekap Harian, Rekap Bulanan, dan Laporan per Peserta
// menjadi satu halaman bertab (isi & fungsi halaman lama tidak diubah).
import { lazy, Suspense, useState } from "react";
import { JudulHalaman, TabsGaris } from "./ui";

const RekapHarianView = lazy(() => import("./RekapHarianView"));
const RekapBulananView = lazy(() => import("./RekapBulananView"));
const LaporanPesertaView = lazy(() => import("./LaporanPesertaView"));

export default function RekapView({
  initialTab = "harian",
  initialDate = null,
  initialFilter = "semua",
  onOpenHarian,
  onOpenPeserta,
  onTabChange,
}) {
  const [tab, setTab] = useState(initialTab);
  const ganti = (key) => {
    setTab(key);
    onTabChange?.(key);
  };

  return (
    <div className="admin-masuk">
      <JudulHalaman title="Rekap" desc="Kehadiran harian, bulanan, dan per peserta." />
      <TabsGaris
        className="mb-5"
        value={tab}
        onChange={ganti}
        tabs={[
          { key: "harian", label: "Harian", testid: "rekap-tab-harian" },
          { key: "bulanan", label: "Bulanan", testid: "rekap-tab-bulanan" },
          { key: "peserta", label: "Per peserta", testid: "rekap-tab-peserta" },
        ]}
      />
      <Suspense fallback={<div className="py-10 text-center text-sm text-[#6B776F]">Memuat…</div>}>
        {tab === "harian" && <RekapHarianView initialDate={initialDate} />}
        {tab === "bulanan" && (
          <RekapBulananView
            initialFilter={initialFilter}
            onOpenHarian={onOpenHarian}
            onOpenPeserta={onOpenPeserta}
          />
        )}
        {tab === "peserta" && <LaporanPesertaView />}
      </Suspense>
    </div>
  );
}
