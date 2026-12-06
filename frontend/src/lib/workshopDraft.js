// Автосохранение прогресса мастерской

const DRAFT_KEY = "wfg_gift_draft_v1";

export function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw);
    const age = Date.now() - (draft._savedAt || 0);
    if (age > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return draft;
  } catch (e) {
    return null;
  }
}

export function saveDraft(draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      ...draft,
      _savedAt: Date.now(),
    }));
  } catch (e) {
    /* хранилище недоступно */
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (e) {}
}