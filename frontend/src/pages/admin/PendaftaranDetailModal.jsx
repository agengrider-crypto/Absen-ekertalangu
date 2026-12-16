// Detail satu kegiatan pendaftaran: angka, chip alasan, tab Rekap/Daftar/Grup, aksi.
// Ekspor Excel/PDF dihapus; rekap dibagikan lewat WhatsApp.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2, Copy, Archive, Trash2, RefreshCw, MoreVertical, CalendarClock,
  Link2, MapPin, CalendarDays, Share2, Shuffle, Users, ArrowLeft, X,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import useAnimatedPresence from "@/hooks/useAnimatedPresence";
import { tanggalIndonesia } from "@/lib/wa";
import { PENDAFTARAN } from "@/constants/testIds";
import { useAuth } from "@/context/AuthContext";
import Modal from "@/components/Modal";
import {
  AlasanRingkas, DaftarPeserta, JenisBadge, RekapIkutTidakIkut, StatusKegiatanBadge,
  TombolMaps, teksGrupWhatsApp, waHref,
} from "./pendaftaranBagian";

const TAB = [
  { key: "rekap", label: "Rekap" },
  { key: "daftar", label: "Daftar" },
  { key: "grup", label: "Grup" },
];

export default function PendaftaranDetailModal({
  data, sibuk, onClose, onCopy, onShare, onStatus, onReload, onUbahJadwal,
}) {
  const { user } = useAuth();
  const isAdmin = (user?.roles || []).includes("admin");
  const loading = data?.loading;
  const item = data?.item;
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const [konfirmasiTautan, setKonfirmasiTautan] = useState(false);
  const [menu, setMenu] = useState(false);
  const [membuatUlang, setMembuatUlang] = useState(false);
  const [tab, setTab] = useState("rekap");
  const [filter, setFilter] = useState("semua");
  const [ukuran, setUkuran] = useState(null);
  const [pisahJk, setPisahJk] = useState(null);
  const [tanyaAcak, setTanyaAcak] = useState(false);
  const tanyaAcakPresent = useAnimatedPresence(tanyaAcak);
  const konfirmasiHapusPresent = useAnimatedPresence(konfirmasiHapus);
  const konfirmasiTautanPresent = useAnimatedPresence(konfirmasiTautan);
  const [mengacak, setMengacak] = useState(false);
  const [lengkapiOpen, setLengkapiOpen] = useState(false);
  const [lengkapiClosing, setLengkapiClosing] = useState(false);
  const lengkapiTimer = useRef(null);

  useEffect(() => () => clearTimeout(lengkapiTimer.current), []);

  const bukaLengkapi = () => {
    clearTimeout(lengkapiTimer.current);
    setLengkapiClosing(false);
    setLengkapiOpen(true);
  };

  const tutupLengkapi = (setelah) => {
    if (lengkapiClosing) return;
    setLengkapiClosing(true);
    const kurangiGerak = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    lengkapiTimer.current = setTimeout(() => {
      setLengkapiOpen(false);
      setLengkapiClosing(false);
      setelah?.();
    }, kurangiGerak ? 0 : 200);
  };

  const peserta = useMemo(() => item?.peserta || [], [item]);
  const tampil = useMemo(() => {
    if (filter === "ikut") return peserta.filter((p) => p.kehadiran === "hadir");
    if (filter === "tidak") return peserta.filter((p) => p.kehadiran === "tidak_hadir");
    return peserta;
  }, [peserta, filter]);

  const alasanAda = useMemo(
    () => Object.values(item?.alasan_ringkas || {}).some((n) => n > 0),
    [item],
  );

  const grup = item?.grup || [];
  const ukuranGrup = ukuran ?? item?.grup_ukuran ?? 4;
  const pisahGrup = pisahJk ?? item?.grup_jenis_kelamin ?? true;
  const tanpaJk = item?.tanpa_jk ?? 0;
  const bisaAcak = (item?.ikut ?? 0) > 0 && (!pisahGrup || tanpaJk === 0);

  const buatUlangTautan = async () => {
    setMembuatUlang(true);
    try {
      await api.post(`/staff/pendaftaran/${item.id}/tautan`);
      toast.success("Tautan baru dibuat. Tautan lama tidak berlaku lagi.");
      setKonfirmasiTautan(false);
      setMenu(false);
      await onReload?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setMembuatUlang(false);
    }
  };

  const hapus = async () => {
    try {
      await api.delete(`/staff/pendaftaran/${item.id}`);
      toast.success("Kegiatan dihapus permanen.");
      setKonfirmasiHapus(false);
      onClose?.();
      await onReload?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const acakGrup = async () => {
    setMengacak(true);
    try {
      await api.post(`/staff/pendaftaran/${item.id}/grup`,
        { ukuran: ukuranGrup, pisah_jenis_kelamin: pisahGrup });
      toast.success(grup.length ? "Grup diacak ulang." : "Grup berhasil dibuat.");
      setTanyaAcak(false);
      await onReload?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setMengacak(false);
    }
  };

  return (
    <Modal
      open
      onClose={lengkapiOpen ? () => tutupLengkapi() : onClose}
      title={item?.nama || "Detail Kegiatan"}
      subtitle={item ? tanggalIndonesia(item.tanggal) : undefined}
      testid={PENDAFTARAN.detailModal}
      maxWidth={720}
      header={lengkapiOpen && item ? (
        <div className="flex items-center gap-2 px-4 py-3">
          <button
            type="button"
            data-testid="pendaftaran-lengkapi-back"
            onClick={() => tutupLengkapi()}
            aria-label="Kembali ke tab Grup"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#14201A] hover:bg-[#F0EEE6]"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-base font-bold leading-tight text-[#14201A]">Lengkapi jenis kelamin</h2>
            <p className="truncate text-xs text-[#5F6B63]">{item.nama}</p>
          </div>
          <button
            type="button"
            data-testid="pendaftaran-lengkapi-close"
            onClick={() => tutupLengkapi()}
            aria-label="Tutup"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#5F6B63] hover:bg-[#F0EEE6]"
          >
            <X size={20} />
          </button>
        </div>
      ) : undefined}
      footer={lengkapiOpen ? null : item ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onShare?.(item)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]">
            <Share2 size={16} /> Bagikan ke WhatsApp
          </button>
          <button type="button" data-testid={PENDAFTARAN.detailCopyLink}
            onClick={() => onCopy?.(item)} disabled={!item.link}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F] disabled:opacity-50">
            <Copy size={16} /> Salin link
          </button>
          <div className="relative ml-auto">
            <button type="button" onClick={() => setMenu((v) => !v)}
              aria-label="Aksi lainnya" aria-expanded={menu}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E7E3D8] bg-white text-[#14201A] hover:border-[#14633F]">
              <MoreVertical size={16} />
            </button>
            {menu && (
              <div className="absolute bottom-full right-0 z-20 mb-1 w-60 rounded-xl border border-[#E7E3D8] bg-white p-1 shadow-lg">
                <button type="button" onClick={() => { setMenu(false); onUbahJadwal?.(item); }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE]">
                  <CalendarClock size={15} /> Ubah jadwal pendaftaran
                </button>
                <button type="button" onClick={() => { setMenu(false); setKonfirmasiTautan(true); }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE]">
                  <Link2 size={15} /> Buat ulang tautan
                </button>
                {item.status_tampil !== "arsip" ? (
                  <button type="button" data-testid={PENDAFTARAN.detailArchive}
                    onClick={() => { setMenu(false); onStatus?.(item, "arsip"); }} disabled={sibuk}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE] disabled:opacity-60">
                    <Archive size={15} /> Arsipkan
                  </button>
                ) : (
                  <button type="button" onClick={() => { setMenu(false); onStatus?.(item, "aktif"); }}
                    disabled={sibuk}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE] disabled:opacity-60">
                    <RefreshCw size={15} /> Pulihkan
                  </button>
                )}
                {isAdmin && (
                  <button type="button" data-testid={PENDAFTARAN.detailDelete}
                    onClick={() => { setMenu(false); setKonfirmasiHapus(true); }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[#A32A2A] hover:bg-[#FBE5E3]">
                    <Trash2 size={15} /> Hapus permanen
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}
    >
      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin text-[#0E4E31] motion-reduce:animate-none" size={28} />
        </div>
      ) : !item ? (
        <p className="p-6 text-center text-sm text-[#5F6B63]">Data tidak ditemukan.</p>
      ) : lengkapiOpen ? (
        <LengkapiJenisKelamin
          item={item}
          closing={lengkapiClosing}
          onBack={() => tutupLengkapi()}
          onSaved={async () => {
            await onReload?.();
            tutupLengkapi();
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <JenisBadge wajib={item.wajib_konfirmasi} />
            <StatusKegiatanBadge item={item} />
          </div>

          <div className="space-y-1 rounded-xl bg-[#F6F4EE] px-3 py-2.5 text-sm text-[#5F6B63]">
            <p className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} /> {tanggalIndonesia(item.tanggal)}
            </p>
            {item.lokasi && (
              <p className="inline-flex flex-wrap items-center gap-1.5">
                <MapPin size={14} /> {item.lokasi}
                <TombolMaps item={item} />
              </p>
            )}
            {item.penyelenggara && (
              <p className="text-xs">Penyelenggara: {item.penyelenggara}</p>
            )}
            <p className="text-xs">
              Pendaftaran: {item.pendaftaran_buka ? tanggalIndonesia(item.pendaftaran_buka) : "langsung dibuka"}
              {" — "}
              {item.pendaftaran_tutup ? tanggalIndonesia(item.pendaftaran_tutup) : "-"}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Total", value: item.total, color: "#14201A" },
              { label: "Ikut", value: item.ikut, color: "#0E4E31" },
              { label: "Tidak ikut", value: item.tidak_ikut, color: "#A32A2A" },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-[#E7E3D8] bg-white p-3">
                <p className="text-xs font-semibold text-[#5F6B63]">{k.label}</p>
                <p className="mt-1 text-xl font-bold" style={{ color: k.color }}>{k.value}</p>
              </div>
            ))}
          </div>

          {/* Tab Rekap / Daftar / Grup */}
          <div role="tablist" aria-label="Tampilan detail pendaftaran"
            className="flex gap-1 rounded-xl border border-[#E7E3D8] bg-white p-1">
            {TAB.map((t) => (
              <button key={t.key} type="button" role="tab"
                data-testid={`pendaftaran-tab-${t.key}`}
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`min-h-10 flex-1 rounded-lg text-sm font-semibold ${
                  tab === t.key ? "bg-[#E3F3EA] text-[#0E4E31]" : "text-[#5F6B63]"
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === "rekap" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[#E7E3D8] bg-white p-3">
                  <p className="text-xs font-semibold text-[#5F6B63]">Putra</p>
                  <p className="mt-1 text-lg font-bold text-[#14201A]">{item.putra ?? 0}</p>
                </div>
                <div className="rounded-xl border border-[#E7E3D8] bg-white p-3">
                  <p className="text-xs font-semibold text-[#5F6B63]">Putri</p>
                  <p className="mt-1 text-lg font-bold text-[#14201A]">{item.putri ?? 0}</p>
                </div>
              </div>
              {item.wajib_konfirmasi !== false && alasanAda && (
                <div>
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#5F6B63]">
                    Alasan tidak ikut
                  </p>
                  <AlasanRingkas ringkas={item.alasan_ringkas} />
                </div>
              )}
              <RekapIkutTidakIkut rows={peserta} />
            </div>
          )}

          {tab === "daftar" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "semua", label: `Semua ${peserta.length}` },
                  { key: "ikut", label: `Ikut ${item.ikut}` },
                  { key: "tidak", label: `Tidak ikut ${item.tidak_ikut}` },
                ].map((f) => (
                  <button key={f.key} type="button" onClick={() => setFilter(f.key)}
                    aria-pressed={filter === f.key}
                    className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${
                      filter === f.key
                        ? "border-[#14633F] bg-[#E3F3EA] text-[#0E4E31]"
                        : "border-[#E7E3D8] bg-white text-[#5F6B63]"
                    }`}>
                    {f.label}
                  </button>
                ))}
              </div>
              <DaftarPeserta rows={tampil} />
            </div>
          )}

          {tab === "grup" && (
            <div className="space-y-3">
              <div className="space-y-2 rounded-xl border border-[#E7E3D8] bg-white p-3">
                <label className="flex items-center justify-between gap-2 text-sm font-semibold text-[#14201A]">
                  Anggota per grup
                  <select value={ukuranGrup}
                    data-testid="pendaftaran-grup-ukuran"
                    onChange={(e) => setUkuran(Number(e.target.value))}
                    className="h-10 rounded-lg border border-[#8A948D] bg-white px-2 text-sm">
                    {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>{n} orang</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center justify-between gap-2 text-sm font-semibold text-[#14201A]">
                  Pisahkan putra dan putri
                  <input type="checkbox" checked={pisahGrup}
                    data-testid="pendaftaran-grup-pisah"
                    onChange={(e) => setPisahJk(e.target.checked)}
                    className="h-5 w-5 accent-[#14633F]" />
                </label>
                {!bisaAcak && (
                  <div className="flex items-start justify-between gap-2 rounded-lg bg-[#FBF1D6] px-2.5 py-2 text-xs text-[#6B4500]">
                    <p className="min-w-0 flex-1">
                      {item.ikut === 0
                        ? "Belum ada pendaftar yang ikut."
                        : `${tanpaJk} pendaftar belum mengisi jenis kelamin. Lengkapi dulu, atau matikan pemisahan putra/putri.`}
                    </p>
                    {isAdmin && item.ikut > 0 && tanpaJk > 0 && (
                      <button
                        type="button"
                        data-testid="pendaftaran-grup-lengkapi"
                        onClick={bukaLengkapi}
                        className="shrink-0 rounded-lg bg-[#8A5A00] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#6B4500]"
                      >
                        Lengkapi
                      </button>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button type="button" data-testid="pendaftaran-grup-acak"
                    disabled={!bisaAcak || mengacak}
                    onClick={() => setTanyaAcak(true)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-50">
                    <Shuffle size={16} /> {grup.length ? "Acak ulang" : "Acak grup"}
                  </button>
                  {grup.length > 0 && (
                    <a href={waHref(teksGrupWhatsApp(item))} target="_blank" rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E7E3D8] bg-white px-3 text-sm font-semibold text-[#14201A] hover:border-[#14633F]">
                      <Share2 size={16} /> Bagikan grup
                    </a>
                  )}
                </div>
              </div>

              {grup.length === 0 ? (
                <p className="rounded-xl border border-[#E7E3D8] bg-white p-6 text-center text-sm text-[#5F6B63]">
                  Grup belum dibuat.
                </p>
              ) : (
                <div className="space-y-2">
                  {grup.map((g) => (
                    <section key={g.nomor}
                      className="rounded-xl border border-[#E7E3D8] bg-white">
                      <h3 className="flex items-center gap-1.5 border-b border-[#E7E3D8] px-3 py-2 text-sm font-bold text-[#14201A]">
                        <Users size={15} /> Grup {g.nomor}
                        {g.jenis_kelamin && (
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            g.jenis_kelamin === "L"
                              ? "bg-[#E3EEFB] text-[#1D4F91]"
                              : "bg-[#FCE7F3] text-[#9D174D]"
                          }`}>
                            {g.jenis_kelamin === "L" ? "Putra" : "Putri"}
                          </span>
                        )}
                        <span className="ml-auto text-xs font-semibold text-[#5F6B63]">
                          {g.anggota.length} orang
                        </span>
                      </h3>
                      <ol className="divide-y divide-[#E7E3D8]">
                        {g.anggota.map((a, i) => (
                          <li key={a.id || `${g.nomor}-${i}`} className="flex gap-2 px-3 py-2">
                            <span className="w-5 shrink-0 text-right text-sm text-[#5F6B63]">{i + 1}.</span>
                            <span className="min-w-0 break-words text-sm text-[#14201A]">{a.nama}</span>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tanyaAcakPresent && (
        <div className={`app-animated-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 ${tanyaAcak ? "" : "pointer-events-none"}`}
          data-state={tanyaAcak ? "open" : "closed"} aria-hidden={!tanyaAcak} inert={!tanyaAcak}>
          <div className="app-animated-panel w-full max-w-sm rounded-2xl bg-white p-4" data-state={tanyaAcak ? "open" : "closed"}>
            <p className="text-base font-semibold text-[#14201A]">
              {grup.length ? "Acak ulang grup?" : "Acak grup sekarang?"}
            </p>
            <p className="mt-1 text-sm text-[#5F6B63]">
              {grup.length
                ? "Susunan grup lama akan diganti. Pendaftar baru setelah pengacakan tidak otomatis masuk grup."
                : `${item?.ikut ?? 0} pendaftar yang ikut akan dibagi ke grup berisi ${ukuranGrup} orang.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setTanyaAcak(false)}
                className="min-h-11 rounded-xl border border-[#E7E3D8] bg-white px-4 text-sm font-semibold text-[#14201A]">
                Batal
              </button>
              <button type="button" data-testid="pendaftaran-grup-acak-ya"
                onClick={acakGrup} disabled={mengacak}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white disabled:opacity-60">
                {mengacak && <Loader2 size={15} className="animate-spin motion-reduce:animate-none" />}
                Ya
              </button>
            </div>
          </div>
        </div>
      )}

      {konfirmasiHapusPresent && (
        <div className={`app-animated-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 ${konfirmasiHapus ? "" : "pointer-events-none"}`}
          data-state={konfirmasiHapus ? "open" : "closed"} aria-hidden={!konfirmasiHapus} inert={!konfirmasiHapus}>
          <div className="app-animated-panel w-full max-w-sm rounded-2xl bg-white p-4" data-state={konfirmasiHapus ? "open" : "closed"}>
            <p className="text-base font-semibold text-[#14201A]">Hapus permanen kegiatan?</p>
            <p className="mt-1 text-sm text-[#5F6B63]">
              Jawaban peserta ikut terhapus dan tidak bisa dikembalikan. Tindakan ini
              tidak bisa dibatalkan.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setKonfirmasiHapus(false)}
                className="min-h-11 rounded-xl border border-[#E7E3D8] bg-white px-4 text-sm font-semibold text-[#14201A]">
                Batal
              </button>
              <button type="button" data-testid={PENDAFTARAN.detailDeleteConfirm}
                onClick={hapus}
                className="min-h-11 rounded-xl bg-[#A32A2A] px-4 text-sm font-semibold text-white">
                Ya, hapus permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {konfirmasiTautanPresent && (
        <div className={`app-animated-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 ${konfirmasiTautan ? "" : "pointer-events-none"}`}
          data-state={konfirmasiTautan ? "open" : "closed"} aria-hidden={!konfirmasiTautan} inert={!konfirmasiTautan}>
          <div className="app-animated-panel w-full max-w-sm rounded-2xl bg-white p-4" data-state={konfirmasiTautan ? "open" : "closed"}>
            <p className="text-base font-semibold text-[#14201A]">Buat ulang tautan?</p>
            <p className="mt-1 text-sm text-[#5F6B63]">Tautan lama tidak berlaku lagi.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setKonfirmasiTautan(false)}
                className="min-h-11 rounded-xl border border-[#E7E3D8] bg-white px-4 text-sm font-semibold text-[#14201A]">
                Batal
              </button>
              <button type="button" onClick={buatUlangTautan} disabled={membuatUlang}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white disabled:opacity-60">
                {membuatUlang && <Loader2 size={15} className="animate-spin motion-reduce:animate-none" />}
                Ya
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Panel "Lengkapi jenis kelamin" — di dalam jendela detail yang sama. */
function LengkapiJenisKelamin({ item, closing, onBack, onSaved }) {
  const belum = useMemo(
    () => (item?.peserta || []).filter(
      (p) => p.kehadiran === "hadir" && p.jenis_kelamin !== "L" && p.jenis_kelamin !== "P",
    ),
    [item],
  );
  const [pilihan, setPilihan] = useState({});
  const [menyimpan, setMenyimpan] = useState(false);
  const total = belum.length;
  const terisi = Object.values(pilihan).filter((v) => v === "L" || v === "P").length;
  const persen = total ? Math.round((terisi / total) * 100) : 100;

  const pilih = (id, jk) => setPilihan((prev) => ({ ...prev, [id]: jk }));

  const simpan = async () => {
    const items = Object.entries(pilihan)
      .filter(([, jk]) => jk === "L" || jk === "P")
      .map(([id, jenis_kelamin]) => ({ id, jenis_kelamin }));
    if (!items.length) return;
    setMenyimpan(true);
    try {
      const { data } = await api.post(`/staff/pendaftaran/${item.id}/jenis-kelamin`, { items });
      toast.success(`${data.diubah || items.length} jenis kelamin disimpan.`);
      await onSaved?.();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <div
      data-testid="pendaftaran-lengkapi-panel"
      data-state={closing ? "closed" : "open"}
      className={`lengkapi-panel flex max-h-[68vh] flex-col ${closing ? "lengkapi-panel-exit" : "lengkapi-panel-enter"}`}
    >
      <div className="shrink-0 border-b border-[#E7E3D8] px-4 py-3">
        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#14201A]">
          <span>{terisi} dari {total} terisi</span>
          <span className="text-xs font-medium text-[#5F6B63]">{persen}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E3F3EA]">
          <div
            className="h-full rounded-full bg-[#14633F] transition-[width] duration-200 motion-reduce:transition-none"
            style={{ width: `${persen}%` }}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {total === 0 ? (
          <p className="p-6 text-center text-sm text-[#5F6B63]">Semua peserta sudah mengisi jenis kelamin.</p>
        ) : (
          <ul className="divide-y divide-[#E7E3D8]">
            {belum.map((p) => {
              const nilai = pilihan[p.id];
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#14201A]">{p.nama}</span>
                  <span className="flex shrink-0 gap-1.5">
                    {[
                      { key: "L", label: "Putra", on: "bg-[#E3EEFB] text-[#1D4F91] border-[#1D4F91]" },
                      { key: "P", label: "Putri", on: "bg-[#FCE7F3] text-[#9D174D] border-[#9D174D]" },
                    ].map((o) => {
                      const aktif = nilai === o.key;
                      return (
                        <button
                          key={o.key}
                          type="button"
                          data-testid={`lengkapi-${p.id}-${o.key}`}
                          aria-pressed={aktif}
                          onClick={() => pilih(p.id, o.key)}
                          className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                            aktif
                              ? o.on
                              : "border-[#E7E3D8] bg-white text-[#5F6B63] hover:border-[#14633F]"
                          }`}
                        >
                          {o.label}
                        </button>
                      );
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex shrink-0 gap-2 border-t border-[#E7E3D8] bg-white px-4 py-3">
        <button
          type="button"
          data-testid="pendaftaran-lengkapi-batal"
          onClick={onBack}
          disabled={menyimpan}
          className="min-h-11 rounded-xl border border-[#E7E3D8] bg-white px-4 text-sm font-semibold text-[#14201A] hover:border-[#14633F] disabled:opacity-60"
        >
          Batal
        </button>
        <button
          type="button"
          data-testid="pendaftaran-lengkapi-simpan"
          onClick={simpan}
          disabled={terisi === 0 || menyimpan}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-50"
        >
          {menyimpan && <Loader2 size={15} className="animate-spin motion-reduce:animate-none" />}
          Simpan {terisi} perubahan
        </button>
      </div>
    </div>
  );
}
