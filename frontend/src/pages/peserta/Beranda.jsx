import { useCallback, useEffect, useState } from "react";
import { Loader2, Pin, AlertCircle, QrCode, ScanLine, ChevronRight, UserCog, Star, CheckCircle2 } from "lucide-react";
import Modal from "@/components/Modal";
import ReportHeader from "@/components/ReportHeader";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { api } from "@/lib/api";
import { readCache, writeCache } from "@/lib/sessionCache";
import SlowConnection from "@/components/SlowConnection";
import { tanggalPanjang } from "@/pages/admin/kegiatanUtils";
import KesanPesan from "./KesanPesan";
import AnakSaya from "./AnakSaya";
import TeksPengumuman from "@/components/TeksPengumuman";
import { profileCompletion } from "@/lib/roles";
import { keteranganHitungan } from "@/pages/admin/rekapUtils";
import PushAjakan from "@/components/PushAjakan";

function Ring({ value }) {
  const r = 46, c = 2 * Math.PI * r;
  const off = c - (Math.min(value, 100) / 100) * c;
  return (
    <div className="relative h-24 w-24 shrink-0" data-testid="attendance-ring">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E7E3D8" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="#0f6e56" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-[#0E4E31]">{value}%</span>
        <span className="text-[10px] text-[#5F6B63]">kehadiran</span>
      </div>
    </div>
  );
}

export default function Beranda({ user, onGoto }) {
  // Data terakhir di perangkat tampil lebih dulu, lalu diperbarui diam-diam.
  const [data, setData] = useState(() => readCache("ekertalangu.beranda.dashboard"));
  const [history, setHistory] = useState(() => readCache("ekertalangu.beranda.history"));
  const [kelas, setKelas] = useState(() => readCache("ekertalangu.beranda.kelas") || []);
  const [kesan, setKesan] = useState(() => readCache("ekertalangu.beranda.kesan") || []);
  const [bukaPeng, setBukaPeng] = useState(null);

  const load = useCallback(() => {
    // Empat permintaan berjalan bersamaan (bukan berurutan).
    api.get("/me/dashboard")
      .then(({ data }) => { setData(data); writeCache("ekertalangu.beranda.dashboard", data); })
      .catch(() => setData((prev) => (prev === null ? false : prev)));
    api.get("/me/attendance-history?months=6")
      .then(({ data }) => { setHistory(data); writeCache("ekertalangu.beranda.history", data); })
      .catch(() => {});
    api.get("/me/pengumuman-kelas")
      .then(({ data }) => {
        const items = (data.items || []).slice(0, 2);
        setKelas(items);
        writeCache("ekertalangu.beranda.kelas", items);
      })
      .catch(() => {});
    api.get("/me/kesan-pesan")
      .then(({ data }) => {
        const items = data.items || [];
        setKesan(items);
        writeCache("ekertalangu.beranda.kesan", items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 11) return "Selamat pagi";
    if (h < 15) return "Selamat siang";
    if (h < 19) return "Selamat sore";
    return "Selamat malam";
  })();

  if (data === false) {
    return (
      <div className="p-6">
        <SlowConnection onRetry={load} />
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="flex justify-center p-16" role="status">
        <Loader2 className="animate-spin text-[#0f6e56]" size={30} />
      </div>
    );
  }

  const completion = profileCompletion(user);
  const next = (data?.upcoming || [])[0];
  const cur = history?.current || {};
  const todayYmd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Makassar", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const hariIni = (data?.upcoming || []).find((k) => k.date === todayYmd);
  const belumKesan = (kesan || []).filter((it) => !it.sudah_kirim).length;

  const bukaRiwayat = () => {
    const det = document.getElementById("riwayat-details");
    if (det) det.open = true;
    document.getElementById("riwayat-kehadiran")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const bukaKesan = () => {
    const det = document.getElementById("riwayat-details");
    if (det) det.open = true;
    document.getElementById("kesan-pesan-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-[24px] font-bold leading-tight text-[#14201A]" data-testid="peserta-greeting">
          Halo, {user?.name}
        </h1>
        <p className="mt-1 text-sm text-[#5F6B63]">{greeting}. Semoga harimu lancar.</p>
      </div>

      <PushAjakan />

      {/* 1 — Kegiatan berikutnya */}
      {next ? (
        <div className="rounded-[18px] border border-[#E7E3D8] bg-white p-4" data-testid={`upcoming-${next.id}`}>
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Kegiatan berikutnya</div>
          <h2 className="mt-1 font-heading font-bold text-[#14201A]">{next.name}</h2>
          <div className="mt-1 text-sm text-[#5F6B63]">
            {tanggalPanjang(next.date)} · {next.start_time}–{next.end_time} WITA
          </div>
          {hariIni && (
            hariIni.my_status === "hadir" ? (
              <div
                data-testid="kegiatan-hari-ini-sudah-hadir"
                className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E3F3EA] text-sm font-semibold text-[#0E4E31]"
              >
                <CheckCircle2 size={18} /> Sudah hadir
              </div>
            ) : (
              <button
                type="button"
                data-testid="button-goto-scan"
                onClick={() => onGoto("scan")}
                className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0f6e56] text-sm font-semibold text-white hover:bg-[#0B5A45]"
              >
                <ScanLine size={18} /> Absen sekarang
              </button>
            )
          )}
        </div>
      ) : (
        <div className="rounded-[18px] border border-[#E7E3D8] bg-white p-4" data-testid="upcoming-kosong">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Kegiatan berikutnya</div>
          <p className="mt-1 text-sm text-[#5F6B63]">Belum ada kegiatan mendatang.</p>
        </div>
      )}

      {/* 2 — Kehadiranmu */}
      <div className="rounded-[18px] border border-[#E7E3D8] bg-white p-4" data-testid="peserta-kehadiran-card">
        <div className="text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Kehadiranmu</div>
        <div className="mt-2 flex items-center gap-4">
          <Ring value={data?.attendance?.ratio ?? 0} />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#14201A]">
              {data?.attendance?.hadir ?? 0} dari {data?.attendance?.total ?? 0} pengajian
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1 text-center">
              <span className="rounded-lg bg-[#E3F3EA] px-1 py-1">
                <span className="block text-sm font-bold text-[#0E4E31]">{cur.hadir ?? 0}</span>
                <span className="block text-[10px] text-[#5F6B63]">Hadir</span>
              </span>
              <span className="rounded-lg bg-[#FBF1D6] px-1 py-1">
                <span className="block text-sm font-bold text-[#6B4500]">{cur.izin ?? 0}</span>
                <span className="block text-[10px] text-[#5F6B63]">Izin</span>
              </span>
              <span className="rounded-lg bg-[#E3EEFB] px-1 py-1">
                <span className="block text-sm font-bold text-[#1D4F91]">{cur.sakit ?? 0}</span>
                <span className="block text-[10px] text-[#5F6B63]">Sakit</span>
              </span>
              <span className="rounded-lg bg-[#FBE5E3] px-1 py-1">
                <span className="block text-sm font-bold text-[#A32A2A]">{cur.alpha ?? 0}</span>
                <span className="block text-[10px] text-[#5F6B63]">Alpha</span>
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={bukaRiwayat}
          className="mt-3 inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-[#0f6e56] hover:underline"
        >
          Lihat riwayat <ChevronRight size={14} />
        </button>
      </div>

      {/* 3 — Pengingat profil */}
      {completion.percent < 100 && (
        <button
          type="button"
          data-testid="peserta-kelengkapan-banner"
          onClick={() => onGoto("profil")}
          className="flex w-full items-center gap-2 px-1 py-1 text-left text-sm font-semibold text-[#0f6e56] hover:underline"
        >
          <UserCog size={16} /> Lengkapi profil
          <span className="tabular-nums" data-testid="peserta-kelengkapan-persen">{completion.percent}%</span>
          <ChevronRight size={16} className="ml-auto text-[#5F6B63]" />
        </button>
      )}

      {/* 4 — Tautan QR */}
      <button
        type="button"
        data-testid="button-goto-barcode"
        onClick={() => onGoto("qr")}
        className="flex w-full items-center gap-2 px-1 py-1 text-left text-sm font-semibold text-[#0f6e56] hover:underline"
      >
        <QrCode size={16} /> Tampilkan QR saya
      </button>

      {/* Komponen lain tetap ada, ditampilkan di bawah dan dilipat agar ringan. */}
      <details
        id="riwayat-details"
        className="group rounded-[18px] border border-[#E7E3D8] bg-white"
        data-testid="beranda-lainnya"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3.5 text-sm font-semibold text-[#14201A] [&::-webkit-details-marker]:hidden">
          <span>Riwayat kehadiran &amp; kesan pesan</span>
          <ChevronRight size={17} className="shrink-0 text-[#98A29C] transition-transform group-open:rotate-90" />
        </summary>
        <div className="space-y-4 border-t border-[#F0EEE8] p-4">
          <button
            type="button"
            data-testid="peserta-kesan-card"
            onClick={bukaKesan}
            className="flex w-full items-center gap-3 rounded-[18px] border border-[#E7E3D8] bg-white p-4 text-left hover:border-[#0f6e56]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBF1D6] text-[#6B4500]"><Star size={20} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Kesan &amp; pesan</span>
              <span className="mt-0.5 block text-sm font-semibold text-[#14201A]">
                {belumKesan > 0 ? "Ada kegiatan yang menunggu kesanmu" : "Semua kesan sudah terkirim"}
              </span>
            </span>
            {belumKesan > 0 && (
              <span className="shrink-0 rounded-full bg-[#FBF1D6] px-2 py-0.5 text-xs font-bold text-[#6B4500]">{belumKesan}</span>
            )}
            <ChevronRight size={16} className="shrink-0 text-[#B8BDB9]" />
          </button>

          {/* Pengumuman kelas */}
          {kelas.length > 0 && (
            <div className="rounded-2xl border border-[#E7E3D8] bg-white p-4" data-testid="peserta-pengumuman-kelas">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#5F6B63]">Pengumuman kelas</div>
              <div className="mt-1.5 space-y-2">
                {kelas.map((p) => (
                  <button key={p.id} type="button" onClick={() => setBukaPeng(p)}
                    className="block w-full rounded-xl border border-[#F0EEE6] p-2.5 text-left hover:bg-[#F6F4EE]">
                    <div className="text-sm font-semibold text-[#14201A]">{p.judul}</div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#5F6B63]">{p.isi}</p>
                    <div className="mt-1 text-[11px] text-[#5F6B63]">
                      {p.guru_nama} · {tanggalPanjang(String(p.dibuat_at || "").slice(0, 10))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <Modal open={Boolean(bukaPeng)} onClose={() => setBukaPeng(null)}
            title={bukaPeng?.judul || "Pengumuman"} maxWidth={520} testid="peserta-pengumuman-modal">
            {bukaPeng && (
              <>
                <TeksPengumuman text={bukaPeng.isi} className="text-sm leading-relaxed text-[#14201A]" />
                <div className="mt-3 text-[11px] text-[#5F6B63]">
                  {bukaPeng.guru_nama} · {tanggalPanjang(String(bukaPeng.dibuat_at || "").slice(0, 10))}
                </div>
              </>
            )}
          </Modal>

          {/* Anak saya — hanya tampil bila akun ini wali dari anak tertaut */}
          <AnakSaya />

          {/* Pinned announcements */}
          {(data?.announcements || []).map((a) => (
            <div key={a.id} className={`rounded-2xl p-4 border ${a.important ? "bg-[#FBE5E3] border-[#FBE5E3]" : "bg-white border-[#E7E3D8]"}`} data-testid={`peserta-ann-${a.id}`}>
              <div className="flex items-center gap-2 mb-1">
                <Pin size={13} className="text-[#0E4E31]" />
                {a.important && <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-[#FBE5E3] text-[#A32A2A]"><AlertCircle size={11} /> Penting</span>}
              </div>
              <h3 className="font-heading font-bold text-[#14201A]">{a.title}</h3>
              {a.body && <p className="text-sm text-[#5F6B63] mt-1 whitespace-pre-wrap">{a.body}</p>}
            </div>
          ))}

          <KesanPesan />

          {/* Riwayat kehadiran per bulan */}
          <div id="riwayat-kehadiran" className="bg-white rounded-2xl border border-[#E7E3D8] p-5" data-testid="riwayat-kehadiran">
            <ReportHeader
              title="Laporan Kehadiran Saya"
              subtitle={history?.current?.label || "6 bulan terakhir"}
              showUserIcon
              onUserClick={() => onGoto?.("profil")}
              compact
              testid="riwayat-kehadiran-header"
            />
            <h2 className="font-heading font-bold text-[#14201A] mb-1">Riwayat Kehadiran</h2>
            <p className="text-xs text-[#5F6B63] mb-3">Ringkasan hadir/izin/alpha 6 bulan terakhir</p>
            {history === null ? (
              <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={22} /></div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 mb-4 sm:grid-cols-4">
                  <div className="rounded-xl bg-[#E3F3EA] px-3 py-2 text-center">
                    <div className="text-lg font-bold text-[#0E4E31]" data-testid="riwayat-hadir">{history.current?.hadir ?? 0}</div>
                    <div className="text-[11px] text-[#5F6B63]">Hadir (bln ini)</div>
                  </div>
                  <div className="rounded-xl bg-[#FBF1D6] px-3 py-2 text-center">
                    <div className="text-lg font-bold text-[#6B4500]">{history.current?.izin ?? 0}</div>
                    <div className="text-[11px] text-[#5F6B63]">Izin</div>
                  </div>
                  <div className="rounded-xl bg-[#E3EEFB] px-3 py-2 text-center">
                    <div className="text-lg font-bold text-[#1D4F91]">{history.current?.sakit ?? 0}</div>
                    <div className="text-[11px] text-[#5F6B63]">Sakit</div>
                  </div>
                  <div className="rounded-xl bg-[#FBE5E3] px-3 py-2 text-center">
                    <div className="text-lg font-bold text-[#A32A2A]">{history.current?.alpha ?? 0}</div>
                    <div className="text-[11px] text-[#5F6B63]">Alpha</div>
                  </div>
                </div>
                <div className="mb-3 rounded-xl border border-dashed border-[#E7E3D8] p-3 text-[11px] text-[#5F6B63]" data-testid="riwayat-keterangan">
                  <b className="text-[#0E4E31]">Keterangan bulan ini: </b>
                  {keteranganHitungan({
                    hadir: history.current?.hadir ?? 0,
                    izin: history.current?.izin ?? 0,
                    sakit: history.current?.sakit ?? 0,
                    alpha: history.current?.alpha ?? 0,
                    belum_diabsen: history.current?.belum_diabsen ?? 0,
                    total: history.current?.total ?? 0,
                  })}
                  <div className="mt-1">Peserta yang belum memiliki status tetap tercatat sebagai belum diabsen, bukan Alpha.</div>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={history.months || []} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0EEE6" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#5F6B63" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#5F6B63" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="hadir" name="Hadir" stackId="a" fill="#0f6e56" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="izin" name="Izin" stackId="a" fill="#8A5A00" />
                    <Bar dataKey="alpha" name="Alpha" stackId="a" fill="#A32A2A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </div>
      </details>
    </div>
  );
}
