// Pengaturan > Video cara pakai (khusus Administrator).
//
// Tiga baris tetap: Tambah kegiatan, Detail kegiatan, Penjaga absensi.
// Tiap baris punya tautan YouTube, durasi opsional, dan saklar aktif.
// Disimpan di koleksi `cara_pakai` (terpisah dari tutorial video).
import { useCallback, useEffect, useState } from "react";
import { Loader2, Save, Play } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import { HALAMAN_CARA_PAKAI, segarkanCaraPakai, youtubeId } from "@/lib/tutorialHalaman";

const fld = "w-full h-11 px-3 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F] bg-white";

function BarisCaraPakai({ baris, onSimpan }) {
  // Endpoint ringan hanya mengirim youtube_id; tautan disusun ulang untuk diedit.
  const [url, setUrl] = useState(baris.youtube_id ? `https://youtu.be/${baris.youtube_id}` : "");
  const [durasi, setDurasi] = useState(baris.durasi || "");
  const [aktif, setAktif] = useState(Boolean(baris.aktif));
  const [saving, setSaving] = useState(false);

  const simpan = async () => {
    if (aktif && !youtubeId(url)) {
      toast.error("Isi tautan YouTube sebelum mengaktifkan.");
      return;
    }
    if (url.trim() && !youtubeId(url)) {
      toast.error("Tautan harus berupa tautan YouTube.");
      return;
    }
    setSaving(true);
    try {
      await api.put(`/admin/cara-pakai/${baris.halaman}`, {
        url: url.trim(), durasi: durasi.trim(), aktif,
      });
      await segarkanCaraPakai();
      toast.success("Video cara pakai disimpan.");
      onSimpan();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSaving(false); }
  };

  return (
    <div className="rounded-2xl border border-[#E7E3D8] bg-white p-4" data-testid={`cara-pakai-baris-${baris.halaman}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#14201A]">{baris.label}</div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#5F6B63]">
            Tombol "Cara pakai" muncul di halaman ini bila aktif dan bertautan.
          </p>
        </div>
        <button type="button" role="switch" data-testid={`cara-pakai-aktif-${baris.halaman}`}
          aria-checked={aktif} aria-label={`Aktifkan video ${baris.label}`}
          onClick={() => setAktif((v) => !v)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none ${aktif ? "bg-[#14633F]" : "bg-[#D9D4C5]"}`}>
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform motion-reduce:transition-none ${aktif ? "translate-x-5" : "translate-x-0.5"}`} />
        </button>
      </div>

      <div className="mt-3 space-y-2.5">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#5F6B63]" htmlFor={`cara-pakai-url-${baris.halaman}`}>
            Tautan YouTube
          </label>
          <input id={`cara-pakai-url-${baris.halaman}`} data-testid={`cara-pakai-url-${baris.halaman}`}
            value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="https://youtu.be/…" className={fld} />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#5F6B63]" htmlFor={`cara-pakai-durasi-${baris.halaman}`}>
            Durasi (opsional)
          </label>
          <input id={`cara-pakai-durasi-${baris.halaman}`} data-testid={`cara-pakai-durasi-${baris.halaman}`}
            value={durasi} onChange={(e) => setDurasi(e.target.value)}
            placeholder="mis. 1:13" className={fld} />
        </div>
        <button type="button" data-testid={`cara-pakai-simpan-${baris.halaman}`}
          onClick={simpan} disabled={saving}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B6B52] text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Simpan
        </button>
      </div>
    </div>
  );
}

export default function CaraPakaiSettings() {
  const [items, setItems] = useState(null);

  const load = useCallback(() => {
    setItems(null);
    api.get("/cara-pakai")
      .then(({ data }) => setItems(data.items || []))
      .catch((e) => { setItems([]); toast.error(formatApiErrorDetail(e.response?.data?.detail)); });
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4" data-testid="cara-pakai-settings">
      <div className="rounded-2xl border border-[#E7E3D8] bg-white p-5 sm:p-6">
        <div className="font-heading text-xl font-bold text-[#14201A] sm:text-2xl">Video cara pakai</div>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#5F6B63]">
          Video singkat yang muncul lewat tombol "Cara pakai" di tiap halaman.
          Terpisah dari menu Tutorial video.
        </p>
      </div>

      {items === null ? (
        <div className="flex justify-center rounded-2xl border border-[#E7E3D8] bg-white p-12">
          <Loader2 className="animate-spin text-[#0E4E31]" size={26} />
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {HALAMAN_CARA_PAKAI.map((h) => {
            const baris = (items || []).find((v) => v.halaman === h.key)
              || { halaman: h.key, label: h.label, youtube_id: "", durasi: "", aktif: false };
            return <BarisCaraPakai key={h.key} baris={baris} onSimpan={load} />;
          })}
        </div>
      )}

      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-[#5F6B63]">
        <Play size={13} className="mt-0.5 shrink-0" />
        Semua peran yang bisa membuka halaman itu boleh menonton videonya.
      </p>
    </div>
  );
}
