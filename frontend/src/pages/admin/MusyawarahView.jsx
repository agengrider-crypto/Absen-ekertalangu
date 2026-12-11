import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus, Loader2, Trash2, Send, Download, FileText, Calendar, Link2,
} from "lucide-react";
import { toast } from "sonner";
import { api, formatApiErrorDetail } from "@/lib/api";
import BarAksiMelayang from "@/components/BarAksiMelayang";
import ActionModal from "@/components/ActionModal";
import ConfirmDialog from "@/components/ConfirmDialog";
import Modal from "@/components/Modal";
import { CONFIRM_DIALOG } from "@/constants/testIds";

const CATS = [
  { key: "4S", label: "4S" },
  { key: "tim7", label: "Tim 7" },
  { key: "pleno", label: "Pleno" },
];

const CAT_LABEL = { "4S": "Musyawarah 4S", tim7: "Musyawarah Tim 7", pleno: "Musyawarah Pleno" };

function todayYmd() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function catLabel(category) {
  return CAT_LABEL[category] || "Musyawarah";
}

function titleFromItem(item) {
  return item?.title || String(item?.content || "").split(/\r?\n/, 1)[0].trim();
}

function exportFilename(category, from, to) {
  return `rekap_musyawarah_${category}_${from}_${to}.pdf`;
}

export default function MusyawarahView() {
  const [cat, setCat] = useState("4S");
  const [items, setItems] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [date, setDate] = useState(todayYmd());
  const [saving, setSaving] = useState(false);
  const [saveTime, setSaveTime] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [aksiBarOpen, setAksiBarOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [focusTitle, setFocusTitle] = useState(false);
  const [exFrom, setExFrom] = useState(() => `${todayYmd().slice(0, 7)}-01`);
  const [exTo, setExTo] = useState(todayYmd());
  const snapshot = useRef(null);
  const closePendingRef = useRef(null);
  const titleRef = useRef(null);

  const dirty = Boolean(activeId && snapshot.current?.id === activeId
    && (snapshot.current.title !== title
      || snapshot.current.content !== content
      || snapshot.current.date !== date));

  const selectItemNow = useCallback((item) => {
    const selectedTitle = titleFromItem(item);
    setActiveId(item.id);
    setTitle(selectedTitle);
    setContent(item.content || "");
    setDate(item.date || todayYmd());
    setShareLink("");
    setSaveTime("");
    snapshot.current = {
      id: item.id, title: selectedTitle, content: item.content || "", date: item.date || todayYmd(),
    };
  }, []);

  const load = useCallback(async (selectFirst = true) => {
    try {
      const { data } = await api.get(`/staff/musyawarah?category=${cat}`);
      setItems(data);
      if (selectFirst) {
        if (data.length) selectItemNow(data[0]);
        else {
          setActiveId(null);
          setTitle("");
          setContent("");
          setDate(todayYmd());
          setShareLink("");
          snapshot.current = null;
        }
      }
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    }
  }, [cat, selectItemNow]);

  useEffect(() => {
    setItems(null);
    load(true);
  }, [load]);

  useEffect(() => {
    if (!focusTitle || !activeId) return;
    titleRef.current?.focus();
    setFocusTitle(false);
  }, [focusTitle, activeId]);

  useEffect(() => {
    const onShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty && !saving) saveManual();
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
    // Keep the shortcut bound to the latest editor values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, saving, activeId, title, content, date]);

  const saveManual = async () => {
    if (!activeId || !dirty || saving) return false;
    setSaving(true);
    try {
      const body = { title, content, date };
      const { data } = await api.patch(`/staff/musyawarah/${activeId}`, body);
      const savedTitle = data.title ?? title;
      const savedContent = data.content ?? content;
      const savedDate = data.date || date;
      snapshot.current = { id: activeId, title: savedTitle, content: savedContent, date: savedDate };
      setTitle(savedTitle);
      setContent(savedContent);
      setDate(savedDate);
      setItems((prev) => prev?.map((item) => (
        item.id === activeId ? { ...item, title: savedTitle, content: savedContent, date: savedDate } : item
      )));
      setSaveTime(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false }));
      toast.success("Catatan disimpan.");
      return true;
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const requestAction = (action) => {
    if (dirty) setPendingAction(() => action);
    else action();
  };

  const completePending = async (mode) => {
    if (mode === "cancel") {
      closePendingRef.current?.();
      return;
    }
    const action = pendingAction;
    if (mode === "save") {
      const saved = await saveManual();
      if (!saved) return;
    }
    setPendingAction(null);
    action?.();
  };

  const addNew = async () => {
    try {
      const { data } = await api.post("/staff/musyawarah", { category: cat, title: "", content: "", date: todayYmd() });
      setItems((prev) => [data, ...(prev || []).filter((item) => item.id !== data.id)]);
      selectItemNow(data);
      setFocusTitle(true);
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
    }
  };

  const changeCategory = (nextCategory) => {
    if (nextCategory === cat) return;
    requestAction(() => setCat(nextCategory));
  };

  const chooseItem = (item) => {
    if (item.id === activeId) return;
    requestAction(() => selectItemNow(item));
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return false;
    try {
      await api.delete(`/staff/musyawarah/${deleteTarget}`);
      toast.success("Catatan dihapus.");
      setDeleteTarget(null);
      await load(true);
      return true;
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail));
      return false;
    }
  };

  const shareWa = async () => {
    if (!activeId) return;
    try {
      const { data } = await api.post(`/staff/musyawarah/${activeId}/share`);
      setShareLink(data.link);
      window.open(`https://wa.me/?text=${encodeURIComponent(data.wa_text)}`, "_blank");
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || "Gagal membuat tautan.");
    }
  };

  const copyShareLink = async () => {
    if (!activeId) return;
    try {
      const { data } = await api.post(`/staff/musyawarah/${activeId}/share`);
      setShareLink(data.link);
      try {
        await navigator.clipboard.writeText(data.link);
        toast.success("Tautan musyawarah disalin.");
      } catch {
        toast.info("Tautan siap disalin manual dari kotak di bawah.");
      }
    } catch {
      toast.error("Gagal membuat tautan musyawarah.");
    }
  };

  const downloadPdf = async () => {
    if (!activeId) return;
    try {
      const response = await api.get(`/staff/musyawarah/${activeId}/pdf`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `musyawarah_${cat}_${date}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Gagal mengunduh PDF.");
    }
  };

  const exportPeriod = async () => {
    try {
      const response = await api.get(`/staff/musyawarah-export-pdf?category=${cat}&date_from=${exFrom}&date_to=${exTo}`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = exportFilename(cat, exFrom, exTo);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Rekap PDF diunduh.");
      setExportOpen(false);
    } catch {
      toast.error("Gagal mengekspor rekap.");
    }
  };

  const savedIndicator = saving
    ? <span className="inline-flex items-center gap-1.5 text-[#5F6B63]"><Loader2 size={13} className="animate-spin" /> Menyimpan</span>
    : dirty
      ? <span className="inline-flex items-center gap-1.5 text-[#6B4500]"><span className="h-2 w-2 rounded-full bg-[#D79A00]" /> Belum disimpan</span>
      : <span className="inline-flex items-center gap-1.5 text-[#0E4E31]"><span className="h-2 w-2 rounded-full bg-[#14633F]" /> {saveTime ? `Tersimpan ${saveTime}` : "Tersimpan"}</span>;

  return (
    <div className="pb-20 lg:pb-0">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#14201A]">Musyawarah</h1>
          <p className="mt-1 text-sm text-[#5F6B63]">Tulis catatan, lalu tekan Simpan.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" data-testid="musy-export-open" onClick={() => setExportOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#14633F] px-3 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
            <Download size={15} /> Ekspor PDF
          </button>
          <button type="button" data-testid="button-add-musyawarah" onClick={() => requestAction(addNew)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#14633F] px-3 text-sm font-semibold text-white hover:bg-[#0E4E31]">
            <Plus size={16} /> Catatan baru
          </button>
        </div>
      </div>

      <BarAksiMelayang
        testid="musyawarah-bar"
        aksi={{ onClick: () => setAksiBarOpen(true), label: "Aksi lainnya" }}
      />

      {aksiBarOpen && (
        <ActionModal
          testid="musyawarah-bar-aksi"
          title="Aksi"
          onClose={() => setAksiBarOpen(false)}
          actions={[
            { key: "wa", testid: "musyawarah-bar-aksi-wa", label: "Bagikan ke WhatsApp", icon: Send, onClick: shareWa },
            { key: "link", testid: "musyawarah-bar-aksi-link", label: "Salin tautan", icon: Link2, onClick: copyShareLink },
          ]}
        />
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {CATS.map((category) => (
          <button key={category.key} type="button" data-testid={`tab-musy-${category.key}`}
            onClick={() => changeCategory(category.key)} aria-pressed={cat === category.key}
            className={`h-9 rounded-lg px-3 text-sm font-semibold transition-colors ${
              cat === category.key ? "bg-[#14633F] text-white" : "text-[#5F6B63] hover:bg-[#E3F3EA] hover:text-[#0E4E31]"
            }`}>
            {category.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="max-h-[70vh] overflow-y-auto rounded-2xl border border-[#E7E3D8] bg-white p-2" data-testid="musy-list">
          {items === null ? (
            <div className="flex justify-center p-10"><Loader2 className="animate-spin text-[#0E4E31]" size={24} /></div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-[#5F6B63]">Belum ada catatan.</p>
              <button type="button" data-testid="musy-first-note" onClick={() => requestAction(addNew)}
                className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#14633F] px-3 text-sm font-semibold text-white hover:bg-[#0E4E31]">
                <Plus size={15} /> Buat catatan pertama
              </button>
            </div>
          ) : (
            items.map((item) => (
              <button key={item.id} type="button" data-testid={`musy-item-${item.id}`}
                onClick={() => chooseItem(item)}
                className={`mb-1 w-full rounded-xl px-3 py-2.5 text-left transition-colors ${
                  activeId === item.id ? "bg-[#E3F3EA]" : "hover:bg-[#F6F4EE]"
                }`}>
                <span className="block truncate text-sm font-semibold text-[#14201A]">{titleFromItem(item) || "(tanpa judul)"}</span>
                <span className="mt-1 block text-xs text-[#5F6B63]">{item.date}</span>
              </button>
            ))
          )}
        </div>

        <div className="min-w-0 rounded-2xl border border-[#E7E3D8] bg-white p-4 sm:p-5">
          {!activeId ? (
            <div className="flex min-h-64 flex-col items-center justify-center text-[#5F6B63]">
              <FileText size={40} />
              <p className="mt-3 text-sm">Pilih catatan atau buat catatan baru.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <input ref={titleRef} data-testid="musy-title" value={title} onChange={(event) => setTitle(event.target.value)}
                placeholder="Judul catatan" aria-label="Judul catatan"
                className="w-full min-w-0 border-0 border-b border-[#E7E3D8] bg-transparent pb-3 font-heading text-2xl font-bold text-[#14201A] outline-none placeholder:text-[#8A948D] focus:border-[#14633F] sm:text-3xl" />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm text-[#5F6B63]">
                  <Calendar size={15} />
                  <input data-testid="musy-date" type="date" value={date} onChange={(event) => setDate(event.target.value)}
                    className="h-9 rounded-lg border border-[#E7E3D8] px-2 text-sm text-[#14201A] outline-none focus:border-[#14633F]" />
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-medium" data-testid="musy-save-state">{savedIndicator}</span>
                  <button type="button" data-testid="musy-save" onClick={saveManual} disabled={!dirty || saving}
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-[#14633F] px-3 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:cursor-not-allowed disabled:opacity-45">
                    {saving ? <Loader2 size={15} className="animate-spin" /> : "Simpan"}
                  </button>
                  <button type="button" data-testid="musy-delete" onClick={() => setDeleteTarget(activeId)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-[#A32A2A] hover:bg-[#FBE5E3]">
                    <Trash2 size={15} /> Hapus
                  </button>
                </div>
              </div>

              <textarea data-testid="musy-content" value={content} onChange={(event) => setContent(event.target.value)}
                rows={14} placeholder="Tulis isi catatan musyawarah di sini…"
                className="w-full resize-y rounded-xl border border-[#8A948D] px-4 py-3 text-sm leading-6 outline-none focus:border-[#14633F]" />

              <div className="flex flex-wrap items-center gap-2">
                <button data-testid="musy-share-wa" onClick={shareWa}
                  className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#14633F] px-3 text-sm font-semibold text-white hover:brightness-95">
                  <Send size={15} /> Bagikan ke WhatsApp
                </button>
                <button data-testid="musy-copy-link" onClick={copyShareLink}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#14633F] px-3 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
                  <Link2 size={15} /> Salin tautan
                </button>
                <button data-testid="musy-download-pdf" onClick={downloadPdf}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#14633F] px-3 text-sm font-semibold text-[#0E4E31] hover:bg-[#E3F3EA]">
                  <Download size={15} /> Unduh PDF catatan
                </button>
              </div>
              {shareLink && (
                <div className="rounded-xl border border-[#E7E3D8] bg-[#F6F4EE] px-3 py-2.5" data-testid="musy-share-link">
                  <div className="mb-1 text-[11px] font-bold text-[#0E4E31]">Tautan publik {catLabel(cat)}</div>
                  <div className="break-all font-mono text-[11px] text-[#0E4E31]">{shareLink}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal open={exportOpen} onClose={() => setExportOpen(false)} title={`Ekspor PDF (${CATS.find((category) => category.key === cat)?.label} sesuai tab)`}
        testid="musy-export-modal" maxWidth={480} centerOnMobile
        footer={(
          <div className="flex justify-end gap-2">
            <button type="button" data-testid="musy-export-cancel" onClick={() => setExportOpen(false)}
              className="h-11 rounded-xl border border-[#E7E3D8] px-4 text-sm font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">
              Batal
            </button>
            <button type="button" data-testid="musy-export-download" onClick={exportPeriod}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]">
              <Download size={15} /> Unduh PDF
            </button>
          </div>
        )}>
        <p className="mb-4 text-sm leading-relaxed text-[#5F6B63]">Pilih rentang tanggal catatan yang diekspor.</p>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold text-[#14201A]">Dari
            <input data-testid="musy-export-from" type="date" value={exFrom} onChange={(event) => setExFrom(event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#8A948D] px-2 text-sm outline-none focus:border-[#14633F]" />
          </label>
          <label className="text-sm font-semibold text-[#14201A]">Sampai
            <input data-testid="musy-export-to" type="date" value={exTo} onChange={(event) => setExTo(event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#8A948D] px-2 text-sm outline-none focus:border-[#14633F]" />
          </label>
        </div>
      </Modal>

      <Modal open={Boolean(pendingAction)} onClose={() => setPendingAction(null)} closeRequestRef={closePendingRef}
        title="Simpan perubahan?" testid="musy-unsaved-modal" maxWidth={480} centerOnMobile
        footer={(
          <div className="grid grid-cols-3 gap-2">
            <button type="button" data-testid="musy-unsaved-discard" onClick={() => completePending("discard")}
              className="h-11 rounded-xl bg-[#A32A2A] px-2 text-sm font-semibold text-white hover:bg-[#8C2323]">Buang</button>
            <button type="button" data-testid="musy-unsaved-cancel" onClick={() => completePending("cancel")}
              className="h-11 rounded-xl border border-[#E7E3D8] px-2 text-sm font-semibold text-[#5F6B63] hover:bg-[#F6F4EE]">Batal</button>
            <button type="button" data-testid="musy-unsaved-save" onClick={() => completePending("save")} disabled={saving}
              className="h-11 rounded-xl bg-[#14633F] px-2 text-sm font-semibold text-white hover:bg-[#0E4E31] disabled:opacity-50">Simpan</button>
          </div>
        )}>
        <p className="text-sm leading-relaxed text-[#5F6B63]">Catatan ini belum disimpan. Kalau pindah tanpa menyimpan, perubahan hilang.</p>
      </Modal>

      {deleteTarget && (
        <ConfirmDialog
          title="Hapus catatan?"
          description="Catatan ini akan dihapus dan tidak bisa dikembalikan."
          confirmLabel="Hapus catatan"
          danger
          testid={CONFIRM_DIALOG.musyawarahDelete}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
