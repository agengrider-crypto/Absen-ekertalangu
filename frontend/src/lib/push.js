// Utilitas Web Push peserta: dukungan browser, izin, langganan, preferensi.
import { api } from "@/lib/api";

const DEVICE_KEY = "ekertalangu.deviceId";
const NANTI_KEY = "ekertalangu.pushNantiSampai";

export function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

export function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
}

export function isStandalone() {
  try {
    if (window.matchMedia("(display-mode: standalone)").matches) return true;
    if (window.matchMedia("(display-mode: fullscreen)").matches) return true;
    if (window.navigator.standalone === true) return true;
  } catch { /* abaikan */ }
  return false;
}

export function pushDidukung() {
  if (typeof window === "undefined") return false;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return false;
  }
  // iPhone: push hanya tersedia bila aplikasi sudah ditambahkan ke Layar Utama.
  if (isIos() && !isStandalone()) return false;
  return true;
}

export function izinNotifikasi() {
  if (typeof Notification === "undefined") return "default";
  return Notification.permission;
}

export function bacaNanti() {
  try {
    const raw = localStorage.getItem(NANTI_KEY);
    if (!raw) return 0;
    const t = Number(raw);
    return Number.isFinite(t) ? t : 0;
  } catch {
    return 0;
  }
}

export function tundaAjakan(hari = 7) {
  try {
    localStorage.setItem(NANTI_KEY, String(Date.now() + hari * 24 * 60 * 60 * 1000));
  } catch { /* abaikan */ }
}

export function ajakanDitunda() {
  return bacaNanti() > Date.now();
}

export async function daftarServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

export async function langgananAktif() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function aktifkanPush(publicKey) {
  if (!pushDidukung()) return { ok: false, reason: "unsupported" };
  if (!publicKey) return { ok: false, reason: "disabled" };
  const izin = await Notification.requestPermission();
  if (izin !== "granted") return { ok: false, reason: "denied" };
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }
  const json = sub.toJSON();
  await api.post("/push/subscribe", {
    subscription: { endpoint: json.endpoint, keys: json.keys },
    device_id: deviceId(),
  });
  return { ok: true, subscription: json };
}

export async function matikanPush() {
  const sub = await langgananAktif();
  if (!sub) return { ok: true };
  try {
    await api.delete("/push/subscribe", { data: { endpoint: sub.endpoint } });
  } catch { /* tetap unsubscribe lokal */ }
  try { await sub.unsubscribe(); } catch { /* abaikan */ }
  return { ok: true };
}
