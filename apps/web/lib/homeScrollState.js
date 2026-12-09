const HOME_SCROLL_STATE_KEY = "mojiji_home_scroll_return";
const HOME_SCROLL_MAX_AGE_MS = 30 * 60 * 1000;

export function saveHomeReturnState({ sectionId = "", scrollY = 0 } = {}) {
  if (typeof window === "undefined") return;
  try {
    const payload = {
      sectionId: String(sectionId || ""),
      scrollY: Math.max(0, Number(scrollY) || 0),
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(HOME_SCROLL_STATE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika sessionStorage dibatasi browser
  }
}

export function readHomeReturnState() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(HOME_SCROLL_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (Date.now() - (Number(parsed.savedAt) || 0) > HOME_SCROLL_MAX_AGE_MS) {
      window.sessionStorage.removeItem(HOME_SCROLL_STATE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearHomeReturnState() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(HOME_SCROLL_STATE_KEY);
  } catch {
    // Abaikan jika sessionStorage dibatasi browser
  }
}
