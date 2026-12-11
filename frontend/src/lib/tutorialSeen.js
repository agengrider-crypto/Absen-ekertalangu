const STORAGE_PREFIX = "ekertalangu.tutorialSeen";

function storageKey(userId, videoId) {
  return `${STORAGE_PREFIX}.${encodeURIComponent(userId || "umum")}.${encodeURIComponent(videoId)}`;
}

export function hasUnreadTutorials(userId, videos) {
  try {
    return videos.some((video) => localStorage.getItem(storageKey(userId, video.id)) !== "1");
  } catch {
    return videos.length > 0;
  }
}

export function markTutorialsSeen(userId, videos) {
  try {
    videos.forEach((video) => localStorage.setItem(storageKey(userId, video.id), "1"));
  } catch {
    // Keep the page usable when browser storage is unavailable.
  }
}
