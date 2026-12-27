// Halaman "Bantuan" admin/pengurus — menggabungkan Tutorial video + Pusat Bantuan
// menjadi satu halaman bertab: Tutorial, Tanya jawab, Hubungi.
import { lazy, Suspense, useState } from "react";
import { JudulHalaman, TabsGaris } from "./ui";

const TutorialVideoView = lazy(() => import("@/components/TutorialVideoView"));
const BantuanView = lazy(() => import("@/components/BantuanView"));

export default function BantuanAdminView({ role = "admin", initialTab = "tutorial", onTabChange }) {
  const [tab, setTab] = useState(initialTab);
  const ganti = (key) => {
    setTab(key);
    onTabChange?.(key);
  };

  return (
    <div className="admin-masuk">
      <JudulHalaman title="Bantuan" desc="Tutorial video, tanya jawab, dan kontak pengurus." />
      <TabsGaris
        className="mb-5"
        value={tab}
        onChange={ganti}
        tabs={[
          { key: "tutorial", label: "Tutorial", testid: "bantuan-admin-tab-tutorial" },
          { key: "tanya", label: "Tanya jawab", testid: "bantuan-admin-tab-tanya" },
          { key: "hubungi", label: "Hubungi", testid: "bantuan-admin-tab-hubungi" },
        ]}
      />
      <Suspense fallback={<div className="py-10 text-center text-sm text-[#6B776F]">Memuat…</div>}>
        {tab === "tutorial" && <TutorialVideoView role={role} />}
        {tab === "tanya" && <BantuanView role={role} section="faq" />}
        {tab === "hubungi" && <BantuanView role={role} section="kontak" />}
      </Suspense>
    </div>
  );
}
