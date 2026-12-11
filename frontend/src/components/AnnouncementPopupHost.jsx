import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import Modal from "@/components/Modal";
import { api, formatApiErrorDetail } from "@/lib/api";

const STORAGE_PREFIX = "ekertalangu.announcementPopupSeen";

function localKey(userId, announcementId) {
  return `${STORAGE_PREFIX}.${userId || "umum"}.${announcementId}`;
}

function wasSeenLocally(userId, announcementId) {
  try {
    return localStorage.getItem(localKey(userId, announcementId)) === "1";
  } catch {
    return false;
  }
}

function markSeenLocally(userId, announcementId) {
  try {
    localStorage.setItem(localKey(userId, announcementId), "1");
  } catch {
    // The backend remains the primary record when local storage is unavailable.
  }
}

function tanggalIndo(value) {
  if (!value) return "";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function AnnouncementPopup({ item, onClose }) {
  const closeRequestRef = useRef(null);
  const actionRef = useRef("");
  const bodyRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    const body = bodyRef.current;
    if (body) setHasMore(body.scrollHeight > body.clientHeight + 1);
  }, [item.body]);

  const kegiatanDate = tanggalIndo(item.kegiatan_date);
  const kegiatanTime = [item.kegiatan_start_time, item.kegiatan_end_time].filter(Boolean).join("–");

  return (
    <Modal
      title="Pengumuman"
      testid="announcement-popup"
      closeTestId="announcement-popup-close"
      closeRequestRef={closeRequestRef}
      onClose={() => onClose(actionRef.current)}
      maxWidth={520}
      centerOnMobile
      bodyClassName="p-0"
    >
      <div className="flex items-center gap-2 bg-[#0B6B52] px-5 py-4 text-white">
        <CalendarDays size={20} />
        <span className="font-semibold">Ada pengumuman baru</span>
      </div>
      <div className="space-y-4 p-5">
        {item.kegiatan_name && (
          <div className="rounded-xl border border-[#D1E8D9] bg-[#F3FAF5] p-3" data-testid="announcement-popup-activity">
            <div className="text-xs font-semibold text-[#0E4E31]">{item.kegiatan_name}</div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#5F6B63]">
              {kegiatanDate && <span>{kegiatanDate}</span>}
              {kegiatanTime && <span>{kegiatanTime}</span>}
            </div>
          </div>
        )}
        <div>
          <div className={`text-xs font-bold uppercase tracking-wide ${item.important ? "text-[#A32A2A]" : "text-[#0E4E31]"}`}>
            {item.important ? "Penting" : "Pengumuman"}
          </div>
          <h2 className="mt-1 break-words font-heading text-lg font-bold leading-snug text-[#14201A]">
            {item.title}
          </h2>
          {item.body && (
            <div className="mt-2">
              <p
                ref={bodyRef}
                className={`whitespace-pre-wrap break-words text-sm leading-relaxed text-[#36433B] ${expanded ? "" : "line-clamp-4"}`}
              >
                {item.body}
              </p>
              {hasMore && (
                <button
                  type="button"
                  data-testid="announcement-popup-expand"
                  onClick={() => setExpanded((value) => !value)}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0E4E31] hover:underline"
                >
                  {expanded ? "Lebih sedikit" : "Selengkapnya"}
                  {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E7E3D8] pt-4">
          {item.popup_tombol_teks && item.popup_tombol_tujuan && (
            <button
              type="button"
              data-testid="announcement-popup-action"
              onClick={() => {
                actionRef.current = item.popup_tombol_tujuan;
                closeRequestRef.current?.();
              }}
              className="min-h-10 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]"
            >
              {item.popup_tombol_teks}
            </button>
          )}
          <button
            type="button"
            data-testid="announcement-popup-dismiss"
            onClick={() => closeRequestRef.current?.()}
            className="min-h-10 px-2 text-sm font-semibold text-[#0E4E31] hover:underline"
          >
            Tutup
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function AnnouncementPopupHost({ user, role, onNavigate }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setItems([]);
    setLoaded(false);
    api.get("/me/announcement-popups", { params: { role } })
      .then(({ data }) => {
        if (!active) return;
        setItems((data || []).filter((item) => !wasSeenLocally(user?.id, item.id)));
        setLoaded(true);
      })
      .catch((error) => {
        if (!active) return;
        setLoaded(true);
        toast.error(formatApiErrorDetail(error.response?.data?.detail));
      });
    return () => { active = false; };
  }, [role, user?.id]);

  const dismiss = async (item, destination) => {
    try {
      await api.post(`/me/announcement-popups/${item.id}/seen`);
    } catch (error) {
      markSeenLocally(user?.id, item.id);
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || "Penanda dilihat tersimpan di perangkat ini saja.");
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    if (destination) onNavigate?.(destination);
  };

  if (!loaded || !items.length) return null;
  return (
    <AnnouncementPopup
      key={items[0].id}
      item={items[0]}
      onClose={(destination) => dismiss(items[0], destination)}
    />
  );
}
