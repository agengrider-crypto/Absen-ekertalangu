import { useEffect, useRef, useState } from "react";
import {
  Loader2, Copy, Send, Users, ShieldCheck, Trash2,
  CheckCircle2, ScanLine, AlertTriangle, UserCheck, Search, X,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import QrScanner from "@/components/QrScanner";
import Modal from "@/components/Modal";

function ModalShell({ title, children, onClose, testid, wide }) {
  return (
    <Modal
      onClose={onClose}
      title={title}
      testid={testid}
      maxWidth={wide ? 960 : 640}
      bodyClassName="p-5"
    >
      {children}
    </Modal>
  );
}

/* ------------------------- Pengingat WA ------------------------- */
export function ReminderModal({ kegiatan, onClose }) {
  const [data, setData] = useState(null);
  const [text, setText] = useState("");
  const [selected, setSelected] = useState([]);
  const MAX = 5;

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/staff/kegiatan/${kegiatan.id}/reminder`);
        setData(data);
        setText(data.text || "");
      } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
    })();
  }, [kegiatan.id]);

  const toggle = (id) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX) { toast.error(`Maksimal ${MAX} penerima per sesi`); return prev; }
      return [...prev, id];
    });
  };

  const waLink = (wa) => `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
  const copyText = () => { navigator.clipboard.writeText(text); toast.success("Teks disalin"); };

  const recipients = data?.recipients || [];
  const chosen = recipients.filter((r) => selected.includes(r.id));

  return (
    <ModalShell title="Pengingat via WhatsApp" onClose={onClose} testid="modal-reminder-wa" wide>
      {data === null ? (
        <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-[#0E4E31]" size={28} /></div>
      ) : (
        <div className="space-y-4">
          <div className="bg-[#FBF1D6] border border-[#EAD596] rounded-xl p-3 text-sm text-[#6B4500] flex gap-2">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <span>Jalur gratis lewat <b>wa.me</b>. Pilih hingga {MAX} penerima, teks otomatis terisi, lalu tap kirim di tiap chat. Pengiriman massal otomatis butuh WhatsApp Business API berbayar (belum dipakai).</span>
          </div>

          <div>
            <label className="text-sm font-semibold text-[#14201A]">Teks pesan</label>
            <textarea
              data-testid="reminder-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F] resize-none"
            />
            <button onClick={copyText} className="mt-2 inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E7E3D8] text-[#5F6B63] font-semibold text-sm hover:border-[#14633F] hover:text-[#0E4E31]"><Copy size={15} /> Salin Teks</button>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#14201A]">Penerima ({selected.length}/{MAX})</label>
              <span className="text-xs text-[#5F6B63]">{recipients.length} peserta punya nomor</span>
            </div>
            {recipients.length === 0 ? (
              <p className="text-sm text-[#5F6B63] mt-2">Belum ada peserta dengan nomor WhatsApp/HP.</p>
            ) : (
              <div className="mt-1.5 max-h-52 overflow-y-auto border border-[#E7E3D8] rounded-xl divide-y divide-[#F0EEE6]">
                {recipients.map((r) => (
                  <label key={r.id} className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-[#F6F4EE]">
                    <input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} className="h-4 w-4 accent-[#14633F]" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#14201A] truncate">{r.name}</div>
                      <div className="text-xs text-[#5F6B63]">{r.phone}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {chosen.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-[#14201A]">Kirim per chat:</div>
              {chosen.map((r) => (
                <a
                  key={r.id}
                  data-testid={`reminder-send-${r.id}`}
                  href={waLink(r.wa)}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-between gap-2 h-11 px-4 rounded-xl bg-[#14633F] text-white font-semibold text-sm hover:bg-[#0E4E31]"
                >
                  <span className="truncate">Kirim ke {r.name}</span>
                  <Send size={16} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}

/* ------------------------- Petugas presensi ------------------------- */
export function DelegasiModal({ kegiatan, onClose }) {
  const [delegs, setDelegs] = useState([]);
  const [q, setQ] = useState("");
  const [hasil, setHasil] = useState([]);
  const [mencari, setMencari] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const seqRef = useRef(0);
  const timerRef = useRef(null);

  const load = async () => {
    try {
      const { data } = await api.get(`/staff/kegiatan/${kegiatan.id}/delegations`);
      setDelegs(data || []);
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [kegiatan.id]);

  // Pencarian di server dengan jeda 300 ms; permintaan lama dibatalkan.
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const teks = q.trim();
    if (teks.length < 2) { setHasil([]); setMencari(false); return undefined; }
    setMencari(true);
    timerRef.current = setTimeout(async () => {
      const seq = ++seqRef.current;
      try {
        const { data } = await api.get(`/staff/kegiatan/${kegiatan.id}/petugas-cari`,
          { params: { q: teks } });
        if (seq !== seqRef.current) return;   // jawaban usang, abaikan
        setHasil(data.items || []);
      } catch {
        if (seq === seqRef.current) setHasil([]);
      } finally {
        if (seq === seqRef.current) setMencari(false);
      }
    }, 300);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [q, kegiatan.id]);

  const tugaskan = async (p) => {
    if (sibuk) return;                        // cegah klik ganda
    setSibuk(true);
    try {
      await api.post(`/staff/kegiatan/${kegiatan.id}/delegate`, { grantee_id: p.id });
      toast.success(`${p.nama} ditugaskan absen`);
      setQ(""); setHasil([]);
      await load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSibuk(false); }
  };

  const cabut = async (d) => {
    if (sibuk) return;
    setSibuk(true);
    try {
      await api.post(`/staff/delegation/${d.id}/revoke`);
      toast.success(`${d.grantee_name} dicabut tugas absen`);
      await load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSibuk(false); }
  };

  const aktif = delegs.filter((d) => d.active);
  const teks = q.trim();

  return (
    <Modal
      onClose={onClose}
      testid="modal-delegasi"
      maxWidth={640}
      bodyClassName="p-5"
      header={(
        <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <UserCheck size={20} className="shrink-0 text-[#0E4E31]" aria-hidden="true" />
            <h2 id="modal-delegasi-title" className="font-heading text-base font-bold leading-tight text-[#14201A]">
              Petugas presensi
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#5F6B63] hover:bg-[#F0EEE6]">
            <X size={20} />
          </button>
        </div>
      )}
    >
      <div className="space-y-5">
        <div className="bg-[#E3F3EA] border border-[#E3EEFB] rounded-xl p-3 text-sm text-[#1D4F91]">
          Pilih pengguna dari peran apa pun untuk mengisi absen saat Anda tidak di lokasi.
          Tugas berlaku sementara dan otomatis berakhir saat kegiatan selesai.
        </div>

        {kegiatan.status !== "open" ? (
          <div className="text-sm text-[#A32A2A] bg-[#FBE5E3] rounded-xl p-3">
            Kegiatan sudah ditutup — penugasan baru dinonaktifkan.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6B63]" />
              <input
                data-testid="delegasi-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nama pengguna..."
                className="w-full h-11 pl-11 pr-4 rounded-xl border border-[#8A948D] text-sm outline-none focus:border-[#14633F]"
              />
            </div>
            <p className="text-xs text-[#5F6B63]">Ketik minimal 2 huruf</p>

            {teks.length >= 2 && (
              <div className="rounded-xl border border-[#E7E3D8] divide-y divide-[#F0EEE6] overflow-hidden"
                data-testid="delegasi-hasil">
                {mencari && (
                  <div className="px-3 py-3 text-sm text-[#5F6B63]">Mencari…</div>
                )}
                {!mencari && hasil.length === 0 && (
                  <div className="px-3 py-3 text-sm text-[#5F6B63]">Nama tidak ditemukan</div>
                )}
                {!mencari && hasil.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`delegasi-pick-${p.id}`}
                    disabled={sibuk}
                    onClick={() => tugaskan(p)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm text-[#14201A] hover:bg-[#F6F4EE] disabled:opacity-60"
                  >
                    <span className="min-w-0 truncate">{p.nama}</span>
                    <UserCheck size={15} className="shrink-0 text-[#14633F]" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <div className="font-semibold text-[#14201A] text-sm mb-2">Petugas aktif</div>
          {aktif.length === 0 ? (
            <p className="text-sm text-[#5F6B63]" data-testid="delegasi-kosong">Belum ada petugas</p>
          ) : (
            <div className="space-y-2">
              {aktif.map((d) => (
                <div key={d.id}
                  className="border border-[#E7E3D8] bg-[#E3F3EA] rounded-xl px-3 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <UserCheck size={16} className="shrink-0 text-[#0E4E31]" aria-hidden="true" />
                    <span className="min-w-0 truncate text-sm font-semibold text-[#0E4E31]">
                      {d.grantee_name}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid={`delegasi-revoke-${d.id}`}
                    onClick={() => cabut(d)}
                    disabled={sibuk}
                    aria-label={`Cabut tugas ${d.grantee_name}`}
                    title={`Cabut tugas ${d.grantee_name}`}
                    className="shrink-0 flex h-9 w-9 items-center justify-center rounded-lg text-[#A32A2A] hover:bg-[#FBE5E3] disabled:opacity-60"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------- Scan QR Peserta (absen dibantu) ------------------------- */
export function ScanPesertaModal({ kegiatan, onClose, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);

  const onDetected = async (text) => {
    if (busy) return;
    if (!text || (!text.startsWith("EKP:") && !text.startsWith("EKT:"))) {
      toast.error("Mohon maaf, QR ini bukan QR peserta. Mohon peserta membuka menu “QR Saya” atau gunakan kartu peserta.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post(`/staff/kegiatan/${kegiatan.id}/scan-personal`, { content: text });
      setLast(data);
      if (data.already) toast.info(data.message || `${data.name} sudah tercatat hadir sebelumnya.`);
      else toast.success(data.message || `Alhamdulillah, kehadiran ${data.name} berhasil dicatat.`);
      onChanged?.();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
    setTimeout(() => setBusy(false), 1200);
  };

  return (
    <ModalShell title="Absen Scan Barcode" onClose={onClose} testid="modal-scan-peserta">
      {kegiatan.status !== "open" ? (
        <div className="text-sm text-[#A32A2A] bg-[#FBE5E3] rounded-xl p-3">
          Mohon maaf, kegiatan ini sudah ditutup sehingga scan absen dinonaktifkan.
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-[#5F6B63] flex items-start gap-2">
            <ScanLine size={16} className="text-[#0E4E31] shrink-0 mt-0.5" />
            Arahkan kamera ke <b>QR pribadi peserta</b> (menu “QR Saya” pada akun peserta) untuk menandai hadir.
          </p>
          <QrScanner onDetected={onDetected} paused={busy} />
          {last && (
            <div className="bg-[#E3F3EA] border border-[#E7E3D8] rounded-xl p-3 text-center" data-testid="scan-result">
              <CheckCircle2 className="mx-auto text-[#0E4E31]" size={26} />
              <div className="font-bold text-[#0E4E31] mt-1">{last.name}</div>
              <div className="text-xs text-[#5F6B63] mt-0.5">
                {last.message || (last.already ? "Sudah hadir sebelumnya" : "Hadir dicatat")}
              </div>
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}
