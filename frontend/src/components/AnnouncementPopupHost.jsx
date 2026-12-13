import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronUp, X } from "lucide-react";
import { toast } from "sonner";
import Modal from "@/components/Modal";
import { api, formatApiErrorDetail } from "@/lib/api";
import { ANNOUNCEMENTS } from "@/constants/testIds";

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
    // Backend remains the primary record when local storage is unavailable.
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
  const actionRef = useRef(null);
  const bodyRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const activity = item.kegiatan;

  useEffect(() => {
    const body = bodyRef.current;
    if (body) setHasMore(body.scrollHeight > body.clientHeight + 1);
  }, [item.body]);

  const activityDate = tanggalIndo(activity?.date);
  const activityTime = [activity?.start_time, activity?.end_time].filter(Boolean).join("–");

  const header = (
    <div className="flex items-center gap-3 bg-[#0B6B52] px-5 py-3.5 text-white">
      <CalendarDays size={20} className="shrink-0" />
      <h2 id="announcement-popup-title" className="sr-only">Pengumuman</h2>
      <span className={`min-w-0 flex-1 truncate rounded-full px-2.5 py-1 text-xs font-bold ${item.important ? "bg-[#FBE5E3] text-[#A32A2A]" : "bg-white/15 text-white"}`}>
        {item.important ? "Penting" : "Pengumuman"}
      </span>
      <button
        type="button"
        data-testid={ANNOUNCEMENTS.popupClose}
        aria-label="Tutup pengumuman"
        onClick={() => closeRequestRef.current?.()}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/15"
      >
        <X size={20} />
      </button>
    </div>
  );

  return (
    <Modal
      title="Pengumuman"
      testid={ANNOUNCEMENTS.popup}
      closeTestId={ANNOUNCEMENTS.popupClose}
      closeRequestRef={closeRequestRef}
      onClose={() => onClose(actionRef.current)}
      maxWidth={470}
      centerOnMobile
      hideClose
      header={header}
      closeDuration={150}
      overlayClassName="announcement-modal-overlay"
      bodyClassName="p-0"
    >
      <div className="space-y-4 p-5">
        <div>
          <h3 className="break-words font-heading text-lg font-bold leading-snug text-[#14201A]">
            {item.title}
          </h3>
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
                  data-testid={ANNOUNCEMENTS.popupExpand}
                  onClick={() => setExpanded((value) => !value)}
                  className="mt-1 inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-[#0E4E31] hover:underline"
                >
                  {expanded ? "Lebih sedikit" : "Selengkapnya"}
                  {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              )}
            </div>
          )}
        </div>

        {activity && (
          <div className="rounded-xl border border-[#D1E8D9] bg-[#F3FAF5] p-3" data-testid={ANNOUNCEMENTS.popupActivity}>
            <div className="text-sm font-semibold text-[#0E4E31]">{activity.name}</div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#5F6B63]">
              {activityDate && <span>{activityDate}</span>}
              {activityTime && <span>{activityTime} WITA</span>}
              {activity.location && <span>{activity.location}</span>}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E7E3D8] pt-4">
          {(activity || (item.popup_tombol_teks && item.popup_tombol_tujuan)) && (
            <button
              type="button"
              data-testid={ANNOUNCEMENTS.popupAction}
              onClick={() => {
                actionRef.current = activity
                  ? { kegiatan_id: activity.id }
                  : item.popup_tombol_tujuan;
                closeRequestRef.current?.();
              }}
              className="min-h-11 rounded-xl bg-[#14633F] px-4 text-sm font-semibold text-white hover:bg-[#0E4E31]"
            >
              {activity ? "Lihat kegiatan" : item.popup_tombol_teks}
            </button>
          )}
          <button
            type="button"
            data-testid={ANNOUNCEMENTS.popupDismiss}
            onClick={() => closeRequestRef.current?.()}
            className="min-h-11 px-2 text-sm font-semibold text-[#0E4E31] hover:underline"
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
  const nextTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    clearTimeout(nextTimerRef.current);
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

  useEffect(() => () => clearTimeout(nextTimerRef.current), []);

  const dismiss = async (item, destination) => {
    const markRequest = api.post(`/me/announcement-popups/${item.id}/seen`).catch((error) => {
      markSeenLocally(user?.id, item.id);
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || "Penanda dilihat tersimpan di perangkat ini saja.");
    });
    const delay = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 200;
    nextTimerRef.current = window.setTimeout(() => {
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    }, delay);
    if (destination) onNavigate?.(destination);
    await markRequest;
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
