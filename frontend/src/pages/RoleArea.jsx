import { useEffect } from "react";
import { useNavigate, useParams, useLocation, Navigate } from "react-router-dom";
import { ArrowLeft, Shield, Users, UserCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import ProfileMenu from "@/components/ProfileMenu";
import AdminLayout from "@/pages/admin/AdminLayout";
import GuruArea from "@/pages/GuruArea";
import PesertaArea from "@/pages/PesertaArea";
import { setActiveRole, canOpenRole } from "@/lib/roles";

const META = {
  admin: { icon: Shield, title: "Area Administrator", color: "#5F6B63" },
  pengurus: { icon: Users, title: "Area Pengurus", color: "#1D4F91" },
  peserta: { icon: UserCheck, title: "Area Peserta", color: "#14201A" },
};

export default function RoleArea({ roleOverride }) {
  const { role: routeRole } = useParams();
  const role = roleOverride || routeRole;
  const navigate = useNavigate();
  const { user } = useAuth();
  const location = useLocation();
  // Alamat lama /area/<role>/kalender → Daftar Kegiatan tampilan kalender.
  const alamatLamaKalender = /\/kalender\/?$/.test(location.pathname);
  const specialPage = role === "admin" || role === "pengurus"
    ? location.pathname.endsWith("/kartu-anggota")
      ? "kartu-anggota"
      : location.pathname.endsWith("/profil")
        ? "profil"
        : null
    : null;

  useEffect(() => {
    if (canOpenRole(user, role)) setActiveRole(role);
  }, [role, user]);

  if (!user) return null;
  if (!canOpenRole(user, role)) {
    return <Navigate to="/roles" replace />;
  }

  // Admin & Pengurus: full-screen panel with sidebar navigation
  if (role === "admin" || role === "pengurus") {
    return (
      <AdminLayout
        user={user}
        role={role}
        alamatLamaKalender={alamatLamaKalender}
        specialPage={specialPage}
      />
    );
  }

  // Peserta: mobile-first area with bottom navigation
  if (role === "peserta") {
    return <PesertaArea user={user} />;
  }

  // Guru / Pengajar: area khusus (segera hadir) + menu Bantuan
  if (role === "guru") {
    return <GuruArea user={user} />;
  }

  const meta = META[role] || META.peserta;
  const Icon = meta.icon;

  return (
    <div className="min-h-screen bg-[#F6F4EE]">
      <header className="sticky top-0 z-40 bg-[#F6F4EE]/90 backdrop-blur-md border-b border-[#E7E3D8]">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            data-testid="button-back-roles"
            onClick={() => navigate("/roles")}
            className="inline-flex items-center gap-2 h-11 px-3.5 rounded-xl border border-[#E7E3D8] bg-white text-[#5F6B63] font-semibold text-sm hover:border-[#14633F] hover:text-[#0E4E31] transition-colors"
          >
            <ArrowLeft size={18} /> Pilih Peran
          </button>
          <ProfileMenu role={role} />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${meta.color}1a`, color: meta.color }}>
            <Icon size={26} />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#14201A]">{meta.title}</h1>
            <p className="text-[#5F6B63] text-sm">Masuk sebagai {user.name}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-8 border border-[#E7E3D8] text-center" data-testid="area-placeholder">
          <div className="inline-flex items-center gap-2 bg-[#E3F3EA] text-[#0E4E31] px-3 py-1 rounded-full text-sm font-semibold mb-4">
            Segera Hadir
          </div>
          <p className="text-[#5F6B63] text-lg max-w-xl mx-auto">
            {role === "pengurus"
              ? "Fitur buka sesi presensi, verifikasi kehadiran, dan rekap harian akan hadir pada fase berikutnya."
              : "Fitur presensi via QR, jadwal pengajian, dan riwayat kehadiran akan hadir pada fase berikutnya."}
          </p>
        </div>
      </main>
    </div>
  );
}
