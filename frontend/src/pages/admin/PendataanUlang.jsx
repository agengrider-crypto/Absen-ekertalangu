// Bagian "Pendataan ulang" di menu Pendataan (pengurus & administrator).
//
// Menampilkan siapa yang sudah dan belum memperbarui data sejak tanggal mulai,
// lalu mengirim tautan /data hanya ke yang belum.
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2, RefreshCw, Send, Copy, Check, Search, CalendarDays, UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import { tanggalIndonesia, tautanWhatsApp } from "@/lib/wa";
import Modal from "@/components/Modal";

async function salin(teks) {
  try {
    await navigator.clipboard.writeText(teks);
    toast.success("Disalin");
  } catch (_) {
    toast.error("Tidak bisa menyalin");
  }
}

/** Pesan WhatsApp untuk satu peserta. */
function pesanPerOrang(nama, url) {
  return `Assalamualaikum, ${nama}.\n\n`
    + `Mohon perbarui data Anda lewat tautan berikut:\n${url}\n\n`
    + "Cukup isi dan tekan Kirim. Jazakumullahu khoiro.";
}

/** Pesan gabungan untuk grup (satu pesan, hormati filter aktif). */
function pesanGabungan(items) {
  const baris = items.map((it, i) => `${i + 1}. ${it.nama}\n${it.url}`);
  return "Assalamualaikum. Mohon perbarui data lewat tautan masing-masing:\n\n"
    + `${baris.join("\n")}\n\nJazakumullahu khoiro.`;
}

export default function PendataanUlang() {
  const [data, setData] = useState(null);
  const [tautan, setTautan] = useState(null);
  const [tab, setTab] = useState("belum");
  const [cari, setCari] = useState("");
  const [ubahTanggal, setUbahTanggal] = useState(false);
  const [tanggalDraf, setTanggalDraf] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [tandai, setTandai] = useState(null);
  const [menandai, setMenandai] = useState(false);

  const muat = useCallback(async () => {
    try {
      const { data: d } = await api.get("/staff/pendataan-ulang");
      setData(d);
      setTanggalDraf(d.mulai || "");
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      setData({ mulai: "", sudah: [], belum: [], total: 0, persen: 0 });
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  // Tautan per peserta dimuat sekali saat bagian ini dibuka.
  const muatTautan = useCallback(async () => {
    try {
      const { data: d } = await api.post("/staff/pendataan-ulang/tautan");
      setTautan(d.items || []);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
      setTautan([]);
    }
  }, []);

  useEffect(() => { muatTautan(); }, [muatTautan]);

  const petaTautan = useMemo(() => {
    const map = {};
    (tautan || []).forEach((t) => { map[t.id] = t; });
    return map;
  }, [tautan]);

  const belum = useMemo(() => {
    const term = cari.trim().toLowerCase();
    const list = data?.belum || [];
    return term ? list.filter((r) => (r.nama || "").toLowerCase().includes(term)) : list;
  }, [data, cari]);
  const sudah = useMemo(() => {
    const term = cari.trim().toLowerCase();
    const list = data?.sudah || [];
    return term ? list.filter((r) => (r.nama || "").toLowerCase().includes(term)) : list;
  }, [data, cari]);

  const simpanTanggal = async () => {
    if (!tanggalDraf) { toast.error("Pilih tanggal mulai."); return; }
    setSibuk(true);
    try {
      await api.put("/staff/pendataan-ulang/mulai", { mulai: tanggalDraf });
      toast.success("Tanggal mulai disimpan.");
      setUbahTanggal(false);
      await muat();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSibuk(false); }
  };

  const jalankanTandai = async () => {
    if (!tandai) return;
    setMenandai(true);
    try {
      await api.post("/staff/pendataan-ulang/tandai", { peserta_id: tandai.id });
      toast.success("Ditandai sudah memperbarui.");
      setTandai(null);
      await muat();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setMenandai(false); }
  };

  const salinSemua = () => {
    if (!belum.length) { toast.error("Tidak ada peserta untuk disalin."); return; }
    const items = belum.map((r) => ({
      nama: r.nama,
      url: petaTautan[r.id]?.url || "",
    })).filter((it) => it.url);
    if (!items.length) { toast.error("Tautan belum siap. Coba muat ulang."); return; }
    salin(pesanGabungan(items));
  };

  const total = data?.total || 0;
  const persen = data?.persen || 0;

  return (
    <section className="rounded-2xl border border-[#E7E3D8] bg-white" data-testid="pendataan-ulang">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E3D8] px-4 py-3">
        <h2 className="text-sm font-bold text-[#14201A]">Pendataan ulang</h2>
        <button type="button" onClick={() => { muat(); muatTautan(); }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4E31]">
          <RefreshCw size={13} /> Muat ulang
        </button>
      </div>

      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5F6B63]">
          <CalendarDays size={14} className="shrink-0" />
          <span>Dimulai {data?.mulai ? tanggalIndonesia(data.mulai) : "-"}</span>
          <button type="button" data-testid="pendataan-ulang-ubah-tanggal"
            onClick={() => setUbahTanggal((v) => !v)}
            className="font-semibold text-[#0E4E31] underline">
            Ubah tanggal
          </button>
        </div>

        {ubahTanggal && (
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" value={tanggalDraf} onChange={(e) => setTanggalDraf(e.target.value)}
              data-testid="pendataan-ulang-tanggal"
              className="h-11 rounded-xl border border-[#8A948D] bg-white px-3 text-sm" />
            <button type="button" onClick={simpanTanggal} disabled={sibuk}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-60">
              {sibuk ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Simpan
            </button>
            <button type="button" onClick={() => setUbahTanggal(false)}
              className="min-h-11 rounded-xl px-3 text-sm font-semibold text-[#5F6B63] hover:bg-[#F0EEE6]">
              Batal
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#E3F3EA] px-3 py-2 text-center">
            <div className="text-lg font-bold text-[#0E4E31]" data-testid="pendataan-ulang-sudah">{data?.sudah?.length ?? 0}</div>
            <div className="text-[11px] text-[#5F6B63]">Sudah memperbarui</div>
          </div>
          <div className="rounded-xl bg-[#FBF1D6] px-3 py-2 text-center">
            <div className="text-lg font-bold text-[#6B4500]" data-testid="pendataan-ulang-belum">{data?.belum?.length ?? 0}</div>
            <div className="text-[11px] text-[#5F6B63]">Belum memperbarui</div>
          </div>
          <div className="rounded-xl bg-[#F0EEE6] px-3 py-2 text-center">
            <div className="text-lg font-bold text-[#14201A]" data-testid="pendataan-ulang-persen">{persen}%</div>
            <div className="text-[11px] text-[#5F6B63]">Selesai</div>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E7E3D8]" aria-hidden="true">
          <div className="h-full rounded-full bg-[#14633F] transition-all motion-reduce:transition-none"
            style={{ width: `${persen}%` }} />
        </div>
        <p className="text-[11px] text-[#5F6B63]">
          {total} peserta. Peserta yang memperbarui data sejak tanggal mulai dihitung sudah.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
            <input value={cari} onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama" data-testid="pendataan-ulang-cari"
              className="h-11 w-full rounded-xl border border-[#8A948D] bg-white pl-9 pr-3 text-sm" />
          </div>
          <button type="button" onClick={salinSemua} data-testid="pendataan-ulang-salin-semua"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#14633F] bg-white px-3 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
            <Copy size={15} /> Salin semua untuk grup
          </button>
        </div>

        <div className="flex gap-1.5">
          <button type="button" onClick={() => setTab("belum")} data-testid="pendataan-ulang-tab-belum"
            aria-pressed={tab === "belum"}
            className={`min-h-10 rounded-xl px-3 text-sm font-semibold ${
              tab === "belum" ? "bg-[#14633F] text-white" : "border border-[#E7E3D8] bg-white text-[#5F6B63]"
            }`}>
            Belum ({belum.length})
          </button>
          <button type="button" onClick={() => setTab("sudah")} data-testid="pendataan-ulang-tab-sudah"
            aria-pressed={tab === "sudah"}
            className={`min-h-10 rounded-xl px-3 text-sm font-semibold ${
              tab === "sudah" ? "bg-[#14633F] text-white" : "border border-[#E7E3D8] bg-white text-[#5F6B63]"
            }`}>
            Sudah ({sudah.length})
          </button>
        </div>

        {data === null ? (
          <p className="flex items-center justify-center gap-2 p-6 text-sm text-[#5F6B63]">
            <Loader2 size={16} className="animate-spin" /> Memuat…
          </p>
        ) : tab === "belum" ? (
          belum.length ? (
            <div className="divide-y divide-[#E7E3D8] rounded-xl border border-[#E7E3D8]">
              {belum.map((r) => {
                const t = petaTautan[r.id];
                return (
                  <div key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5"
                    data-testid={`pendataan-ulang-baris-${r.id}`}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-[#14201A]">{r.nama}</div>
                      <div className="text-[11px] text-[#5F6B63]">
                        {r.kelompok} · {r.status === "pending" ? "Belum aktivasi" : "Aktif"}
                      </div>
                    </div>
                    {r.nomor_hp && t?.url && (
                      <a href={tautanWhatsApp(r.nomor_hp, pesanPerOrang(r.nama, t.url))}
                        target="_blank" rel="noopener noreferrer"
                        data-testid={`pendataan-ulang-wa-${r.id}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#14633F] px-2.5 text-xs font-semibold text-white hover:bg-[#0E4E31]">
                        <Send size={13} /> Kirim WhatsApp
                      </a>
                    )}
                    <button type="button" onClick={() => t?.url && salin(t.url)}
                      disabled={!t?.url}
                      data-testid={`pendataan-ulang-salin-${r.id}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E7E3D8] px-2.5 text-xs font-semibold text-[#0E4E31] hover:border-[#14633F] disabled:opacity-50">
                      <Copy size={13} /> Salin tautan
                    </button>
                    <button type="button" onClick={() => setTandai(r)}
                      data-testid={`pendataan-ulang-tandai-${r.id}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E7E3D8] px-2.5 text-xs font-semibold text-[#5F6B63] hover:border-[#14633F]">
                      <UserCheck size={13} /> Tandai sudah
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="p-6 text-center text-sm text-[#5F6B63]">
              Semua peserta sudah memperbarui data.
            </p>
          )
        ) : sudah.length ? (
          <div className="divide-y divide-[#E7E3D8] rounded-xl border border-[#E7E3D8]">
            {sudah.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5"
                data-testid={`pendataan-ulang-sudah-${r.id}`}>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-[#14201A]">{r.nama}</div>
                  <div className="text-[11px] text-[#5F6B63]">
                    {r.kelompok} · {r.status === "pending" ? "Belum aktivasi" : "Aktif"}
                  </div>
                </div>
                <span className="text-[11px] text-[#5F6B63]">
                  {r.data_diperbarui_pada ? tanggalIndonesia(r.data_diperbarui_pada) : "-"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="p-6 text-center text-sm text-[#5F6B63]">Belum ada yang memperbarui data.</p>
        )}
      </div>

      {tandai && (
        <Modal
          onClose={menandai ? () => {} : () => setTandai(null)}
          title="Tandai sudah memperbarui?"
          testid="pendataan-ulang-tandai-dialog"
          maxWidth={440}
          zIndex={80}
          footer={(
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setTandai(null)} disabled={menandai}
                className="h-12 rounded-xl border-2 border-[#E7E3D8] font-semibold text-[#5F6B63] hover:border-[#14633F] disabled:opacity-50">
                Batalkan
              </button>
              <button type="button" onClick={jalankanTandai} disabled={menandai}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#14633F] font-semibold text-white hover:brightness-110 disabled:opacity-50">
                {menandai ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Tandai
              </button>
            </div>
          )}
        >
          <p className="text-sm leading-relaxed text-[#14201A]">
            {tandai.nama} akan dihitung sudah memperbarui data.
          </p>
        </Modal>
      )}
    </section>
  );
}
