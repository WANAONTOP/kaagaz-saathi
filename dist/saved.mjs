import { caseDetails, guides } from './catalog.mjs';

export const storageKey = 'kaagaz-saathi.cases.v1';
const maxCases = 30;

function validCase(value) {
  if (!value || typeof value !== 'object' || !Object.hasOwn(guides, value.guideId)) return false;
  return typeof value.id === 'string' && /^[a-z0-9-]{1,60}$/i.test(value.id) &&
    Number.isInteger(value.completed) && value.completed >= 0 &&
    value.completed <= guides[value.guideId].steps.length &&
    Number.isFinite(value.updatedAt) && value.updatedAt > 0 &&
    value.updatedAt <= 8.64e15;
}

function caseFields({ id, guideId, completed, updatedAt, detail }) {
  const entry = { id, guideId, completed, updatedAt };
  if (Object.hasOwn(caseDetails, detail) && caseDetails[detail].guideId === guideId) entry.detail = detail;
  return entry;
}

export function readCases(storage) {
  const raw = storage.getItem(storageKey);
  if (!raw) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set();
  return parsed.filter((record) => {
    if (!validCase(record) || seen.has(record.id)) return false;
    seen.add(record.id);
    return true;
  }).slice(0, maxCases).map(caseFields);
}

export function saveCase(storage, record) {
  const entry = caseFields(record);
  if (!validCase(entry)) throw new Error('Invalid case');
  const existing = readCases(storage);
  const previous = existing.find((item) => item.id === entry.id);
  if (!previous && existing.length >= maxCases) throw new Error('Saved case limit reached');
  if (previous?.guideId === entry.guideId) {
    entry.completed = Math.max(previous.completed, entry.completed);
    if (previous.detail && !entry.detail) entry.detail = previous.detail;
  }
  storage.setItem(storageKey, JSON.stringify([entry, ...existing.filter((item) => item.id !== entry.id)]));
  return entry;
}

export function removeCase(storage, id) {
  storage.setItem(storageKey, JSON.stringify(readCases(storage).filter((entry) => entry.id !== id)));
}
