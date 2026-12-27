// Halaman "Pengaturan" admin/pengurus — daftar baris yang bisa diketuk.
// Menggabungkan halaman lama: Hak akses, Sistem (Pemeliharaan, Periksa aplikasi,
// Cadangan data), Aktivitas (Aktivitas Login, Log Aktivitas), Kelompok sambung,
// dan Video cara pakai. Isi halaman lama tidak diubah.
import { lazy, Suspense } from "react";
import { ShieldCheck, Wrench, Activity, Layers, PlayCircle, ChevronRight } from "lucide-react";
import { JudulHalaman, TabsGaris, TombolKembali, BARIS_DAFTAR, IKON_BULAT } from "./ui";

const HakAkses = lazy(() => import("./HakAkses"));
const MaintenanceSettings = lazy(() => import("./MaintenanceSettings"));
const PeriksaAplikasiView = lazy(() => import("./PeriksaAplikasiView"));
const CadanganDataView = lazy(() => import("./CadanganDataView"));
const PantauLoginView = lazy(() => import("./PantauLoginView"));
const LogAktivitas = lazy(() => import("./LogAktivitas"));
const KelompokView = lazy(() => import("./KelompokView"));
const CaraPakaiSettings = lazy(() => import("./CaraPakaiSettings"));

const BARIS = [
  { key: "hakakses", label: "Hak akses", desc: "Atur peran dan akses pengguna", icon: ShieldCheck, roles: ["admin"] },
  { key: "sistem", label: "Sistem", desc: "Pemeliharaan, periksa aplikasi, cadangan data", icon: Wrench, roles: ["admin"] },
  { key: "aktivitas", label: "Aktivitas", desc: "Aktivitas login dan log aktivitas", icon: Activity, roles: ["admin"] },
  { key: "kelompok", label: "Kelompok sambung", desc: "Kelola kelompok peserta", icon: Layers, roles: ["admin", "pengurus"] },
  { key: "cara-pakai", label: "Video cara pakai", desc: "Video panduan penggunaan aplikasi", icon: PlayCircle, roles: ["admin"] },
];

const TAB_SISTEM = [
  { key: "pemeliharaan", label: "Pemeliharaan", testid: "sistem-tab-pemeliharaan" },
  { key: "periksa", label: "Periksa aplikasi", testid: "sistem-tab-periksa" },
  { key: "cadangan", label: "Cadangan data", testid: "sistem-tab-cadangan" },
];

const TAB_AKTIVITAS = [
  { key: "login", label: "Aktivitas Login", testid: "aktivitas-tab-login" },
  { key: "log", label: "Log Aktivitas", testid: "aktivitas-tab-log" },
];

const JUDUL_SUB = {
  hakakses: { title: "Hak akses", desc: "Atur peran dan akses pengguna." },
  sistem: { title: "Sistem", desc: "Pemeliharaan, periksa aplikasi, dan cadangan data." },
  aktivitas: { title: "Aktivitas", desc: "Aktivitas login dan log aktivitas." },
  kelompok: { title: "Kelompok sambung", desc: "Kelola kelompok peserta." },
  "cara-pakai": { title: "Video cara pakai", desc: "Video panduan penggunaan aplikasi." },
};

export default function PengaturanView({
  role = "admin",
  sub = null,
  onSubChange,
  sistemTab = "pemeliharaan",
  onSistemTabChange,
  aktivitasTab = "login",
  onAktivitasTabChange,
  currentUserId,
}) {
  const baris = BARIS.filter((b) => b.roles.includes(role));

  if (!sub) {
    return (
      <div className="admin-masuk">
        <JudulHalaman title="Pengaturan" desc="Pengelolaan aplikasi dan data." />
        <div className="border-t border-[#F0EEE8]" data-testid="pengaturan-daftar">
          {baris.map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.key}
                type="button"
                data-testid={`pengaturan-${b.key}`}
                onClick={() => onSubChange?.(b.key)}
                className={BARIS_DAFTAR}
              >
                <span className={IKON_BULAT}><Icon size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-[#14201A]">{b.label}</span>
                  <span className="mt-0.5 block text-[13px] text-[#6B776F]">{b.desc}</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-[#B8BDB9]" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const judul = JUDUL_SUB[sub] || { title: "Pengaturan", desc: "" };

  return (
    <div className="admin-masuk">
      <TombolKembali label="Pengaturan" onClick={() => onSubChange?.(null)} />
      <JudulHalaman title={judul.title} desc={judul.desc} />

      <Suspense fallback={<div className="py-10 text-center text-sm text-[#6B776F]">Memuat…</div>}>
        {sub === "hakakses" && role === "admin" && <HakAkses currentUserId={currentUserId} />}

        {sub === "sistem" && role === "admin" && (
          <>
            <TabsGaris
              className="mb-5"
              value={sistemTab}
              onChange={(k) => onSistemTabChange?.(k)}
              tabs={TAB_SISTEM}
            />
            {sistemTab === "pemeliharaan" && <MaintenanceSettings />}
            {sistemTab === "periksa" && <PeriksaAplikasiView />}
            {sistemTab === "cadangan" && <CadanganDataView />}
          </>
        )}

        {sub === "aktivitas" && role === "admin" && (
          <>
            <TabsGaris
              className="mb-5"
              value={aktivitasTab}
              onChange={(k) => onAktivitasTabChange?.(k)}
              tabs={TAB_AKTIVITAS}
            />
            {aktivitasTab === "login" && <PantauLoginView />}
            {aktivitasTab === "log" && <LogAktivitas />}
          </>
        )}

        {sub === "kelompok" && <KelompokView />}
        {sub === "cara-pakai" && role === "admin" && <CaraPakaiSettings />}
      </Suspense>
    </div>
  );
}
