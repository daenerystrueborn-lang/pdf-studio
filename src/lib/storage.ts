import type { StudioDoc } from '../types';

const KEY = 'pdf-studio-doc';

export function saveDoc(doc: StudioDoc): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(doc));
  } catch {
    // storage full — ignore
  }
}

export function loadDoc(): StudioDoc | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StudioDoc;
  } catch {
    return null;
  }
}
