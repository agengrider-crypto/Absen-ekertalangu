// Halaman publik tutorial (tanpa login). Hanya judul + video YouTube tertanam.
// Tidak menampilkan nama pembuat, peran, atau daftar tutorial lain.
// noindex dipasang lewat header server (X-Robots-Tag) dan meta di halaman ini.
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Loader2, Video } from "lucide-react";
import { api } from "@/lib/api";
import { Logo } from "@/components/Logo";

export default function PublicTutorial() {
  const { kode } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.head.removeChild(meta); };
  }, []);

  useEffect(() => {
    api.get(`/publik/tutorial/${kode}`)
      .then(({ data: d }) => setData(d))
      .catch(() => setErr("Tutorial tidak ditemukan"))
      .finally(() => setLoading(false));
  }, [kode]);

  return (
    <div className="min-h-screen bg-[#F6F4EE] px-4 py-6" data-testid="public-tutorial">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-4 flex items-center gap-2">
          <Logo size={32} />
          <span className="font-heading text-base font-bold text-[#14201A]">E-Kertalangu</span>
        </div>

        {loading ? (
          <div className="flex justify-center rounded-2xl border border-[#E7E3D8] bg-white p-12">
            <Loader2 className="animate-spin text-[#0E4E31]" size={26} />
          </div>
        ) : err ? (
          <div className="rounded-2xl border border-[#E7E3D8] bg-white p-10 text-center" data-testid="public-tutorial-empty">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FBE5E3] text-[#A32A2A]">
              <Video size={24} />
            </span>
            <div className="mt-3 font-heading text-base font-bold text-[#14201A]">{err}</div>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[#5F6B63]">
              Tautan mungkin sudah tidak berlaku.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#E7E3D8] bg-white">
            <div className="aspect-video w-full bg-black">
              <iframe
                title={data.judul}
                src={`https://www.youtube-nocookie.com/embed/${data.video_id}?rel=0`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
            <div className="p-4">
              <h1 className="font-heading text-lg font-bold text-[#14201A]" data-testid="public-tutorial-judul">
                {data.judul}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#5F6B63]">
                Tutorial dan bantuan lainnya ada di{" "}
                <a href="/" className="font-semibold text-[#0E4E31] underline">E-Kertalangu</a>.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
