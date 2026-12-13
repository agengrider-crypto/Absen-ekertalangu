// Cache sesi & data awal di perangkat.
// Tujuan: halaman langsung tampil dari data terakhir yang tersimpan, lalu
// diperbarui diam-diam setelah server menjawab. Tidak menyimpan token —
// hanya salinan data tampilan yang memang sudah dikirim ke browser.
const USER_KEY = "ekertalangu.sessionUser";

export function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCachedUser(user) {
  try {
    if (user && typeof user === "object") localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch { /* abaikan */ }
}

export function clearCachedUser() {
  try { localStorage.removeItem(USER_KEY); } catch { /* abaikan */ }
}

/** Baca data cache (dipakai untuk data halaman yang jarang berubah). */
export function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && "data" in parsed ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
  } catch { /* kuota penuh: abaikan, cache hanya mempercepat */ }
}
