/**
 * Persistencia local en el navegador (localStorage) del historial unificado
 * de comprobaciones de ProtegeMe AI.
 *
 * Todos los datos permanecen exclusivamente en este navegador y nunca se
 * sincronizan con otros dispositivos ni se envían a bases de datos externas.
 */

import { isAnalysisResult } from './analysis.js';

export const HISTORY_STORAGE_KEY = 'protegeme_ai_history_v1';
export const HISTORY_EXPORT_VERSION = 1;
export const MAX_HISTORY_ITEMS = 50;
export const MAX_HISTORY_IMPORT_BYTES = 2_000_000;

export const HISTORY_TYPES = ['message', 'email', 'url', 'image'];
const VALID_HISTORY_TYPES = new Set(HISTORY_TYPES);

export const HISTORY_TYPE_META = {
  message: {
    id: 'message',
    label: 'Mensaje',
    pluralLabel: 'Mensajes',
    icon: 'message',
    analyzeAnotherLabel: 'Analizar otro mensaje',
  },
  email: {
    id: 'email',
    label: 'Correo',
    pluralLabel: 'Correos',
    icon: 'mail',
    analyzeAnotherLabel: 'Analizar otro correo',
  },
  url: {
    id: 'url',
    label: 'Enlace',
    pluralLabel: 'Enlaces',
    icon: 'link',
    analyzeAnotherLabel: 'Comprobar otro enlace',
  },
  image: {
    id: 'image',
    label: 'Captura',
    pluralLabel: 'Capturas',
    icon: 'image',
    analyzeAnotherLabel: 'Analizar otra captura',
  },
};

function getDefaultStorage() {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `hist-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function truncateText(value, maxLength = 160) {
  if (typeof value !== 'string') {
    return '';
  }
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return '';
  }
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '';
  }
  if (bytes >= 1_000_000) {
    return `${(bytes / 1_000_000).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function buildMessageInputSummary(text) {
  return truncateText(text, 160) || 'Mensaje analizado';
}

export function buildEmailInputSummary(payload = {}) {
  const parts = [];
  if (typeof payload.subject === 'string' && payload.subject.trim()) {
    parts.push(truncateText(payload.subject, 90));
  }
  if (typeof payload.sender_address === 'string' && payload.sender_address.trim()) {
    parts.push(truncateText(payload.sender_address, 80));
  } else if (typeof payload.sender_name === 'string' && payload.sender_name.trim()) {
    parts.push(truncateText(payload.sender_name, 60));
  }
  if (parts.length > 0) {
    return parts.join(' · ');
  }
  return truncateText(payload.body, 160) || 'Correo electrónico analizado';
}

export function buildUrlInputSummary(url) {
  return truncateText(url, 220) || 'Enlace analizado';
}

export function buildImageInputSummary(file) {
  const name =
    file && typeof file.name === 'string' && file.name.trim()
      ? truncateText(file.name, 100)
      : 'Captura de pantalla';
  const sizeLabel = file ? formatFileSize(file.size) : '';
  return sizeLabel ? `${name} (${sizeLabel})` : name;
}

function isValidEntry(entry) {
  return Boolean(
    entry &&
      typeof entry === 'object' &&
      !Array.isArray(entry) &&
      typeof entry.id === 'string' &&
      entry.id.trim() &&
      VALID_HISTORY_TYPES.has(entry.type) &&
      typeof entry.createdAt === 'string' &&
      !Number.isNaN(Date.parse(entry.createdAt)) &&
      typeof entry.inputSummary === 'string' &&
      isAnalysisResult(entry.result),
  );
}

function sanitizeImportedEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  if (!VALID_HISTORY_TYPES.has(raw.type) || !isAnalysisResult(raw.result)) {
    return null;
  }
  const createdAt =
    typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
      ? new Date(Date.parse(raw.createdAt)).toISOString()
      : null;
  if (!createdAt) {
    return null;
  }
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 128)
      : generateId();
  const inputSummary =
    typeof raw.inputSummary === 'string' && raw.inputSummary.trim()
      ? truncateText(raw.inputSummary, 220)
      : `${HISTORY_TYPE_META[raw.type].label} analizado`;
  const inputMeta =
    raw.inputMeta && typeof raw.inputMeta === 'object' && !Array.isArray(raw.inputMeta)
      ? raw.inputMeta
      : null;

  return {
    id,
    type: raw.type,
    createdAt,
    inputSummary,
    inputMeta,
    result: raw.result,
  };
}

function entryFingerprint(entry) {
  return `${entry.type}|${Date.parse(entry.createdAt)}|${entry.inputSummary}`;
}

function sortChronologicallyDesc(entries) {
  return [...entries].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function persistEntries(entries, storage = getDefaultStorage()) {
  if (!storage || typeof storage.setItem !== 'function') {
    return false;
  }
  let candidate = entries.slice(0, MAX_HISTORY_ITEMS);
  while (candidate.length > 0) {
    try {
      storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(candidate));
      return true;
    } catch {
      // Si se alcanza la cuota del navegador, recortamos entradas antiguas.
      if (candidate.length === 1) {
        return false;
      }
      candidate = candidate.slice(0, Math.max(1, Math.floor(candidate.length / 2)));
    }
  }
  try {
    storage.removeItem?.(HISTORY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadHistory(storage = getDefaultStorage()) {
  if (!storage || typeof storage.getItem !== 'function') {
    return [];
  }
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return sortChronologicallyDesc(parsed.filter(isValidEntry)).slice(
      0,
      MAX_HISTORY_ITEMS,
    );
  } catch {
    return [];
  }
}

export function addHistoryEntry(
  { type, inputSummary, inputMeta = null, result, createdAt },
  storage = getDefaultStorage(),
) {
  const current = loadHistory(storage);
  if (!VALID_HISTORY_TYPES.has(type) || !isAnalysisResult(result)) {
    return current;
  }

  const timestamp =
    typeof createdAt === 'string' && !Number.isNaN(Date.parse(createdAt))
      ? createdAt
      : new Date().toISOString();

  const entry = {
    id: generateId(),
    type,
    createdAt: timestamp,
    inputSummary:
      truncateText(inputSummary, 220) ||
      `${HISTORY_TYPE_META[type].label} analizado`,
    inputMeta: inputMeta && typeof inputMeta === 'object' ? inputMeta : null,
    result,
  };

  const next = sortChronologicallyDesc([entry, ...current]).slice(
    0,
    MAX_HISTORY_ITEMS,
  );
  persistEntries(next, storage);
  return next;
}

export function removeHistoryEntry(id, storage = getDefaultStorage()) {
  const current = loadHistory(storage);
  if (typeof id !== 'string' || !id) {
    return current;
  }
  const next = current.filter((entry) => entry.id !== id);
  if (next.length === 0) {
    clearHistory(storage);
    return [];
  }
  persistEntries(next, storage);
  return next;
}

export function clearHistory(storage = getDefaultStorage()) {
  if (storage && typeof storage.removeItem === 'function') {
    try {
      storage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignoramos errores de acceso al almacenamiento.
    }
  }
  return [];
}

export function buildHistoryExportFilename(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `protegeme-historial-${year}-${month}-${day}.json`;
}

export function serializeHistoryExport(entries, exportedAt = new Date().toISOString()) {
  const validEntries = Array.isArray(entries)
    ? sortChronologicallyDesc(entries.filter(isValidEntry))
    : [];
  return JSON.stringify(
    {
      app: 'ProtegeMe AI',
      version: HISTORY_EXPORT_VERSION,
      exportedAt,
      entries: validEntries,
    },
    null,
    2,
  );
}

export function parseHistoryImport(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return {
      error: 'El archivo seleccionado está vacío.',
    };
  }
  if (rawText.length > MAX_HISTORY_IMPORT_BYTES) {
    return {
      error: 'El archivo supera el tamaño máximo permitido (2 MB).',
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      error: 'El archivo no contiene un formato JSON válido.',
    };
  }

  let rawEntries = null;
  if (Array.isArray(parsed)) {
    rawEntries = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.entries)) {
    rawEntries = parsed.entries;
  } else {
    return {
      error:
        'La estructura del archivo JSON no corresponde a un historial de ProtegeMe AI.',
    };
  }

  const validEntries = [];
  let ignoredCount = 0;
  for (const item of rawEntries) {
    const clean = sanitizeImportedEntry(item);
    if (clean) {
      validEntries.push(clean);
    } else {
      ignoredCount += 1;
    }
  }

  if (validEntries.length === 0) {
    return {
      error: 'No se han encontrado comprobaciones válidas para importar en el archivo.',
    };
  }

  return {
    entries: sortChronologicallyDesc(validEntries),
    ignoredCount,
  };
}

export function importHistoryFromJson(rawText, storage = getDefaultStorage()) {
  const parsed = parseHistoryImport(rawText);
  if (parsed.error) {
    return {
      ok: false,
      error: parsed.error,
      entries: loadHistory(storage),
      addedCount: 0,
      duplicateCount: 0,
      ignoredCount: 0,
    };
  }

  const current = loadHistory(storage);
  const existingIds = new Set(current.map((entry) => entry.id));
  const existingFingerprints = new Set(current.map(entryFingerprint));

  const added = [];
  let duplicateCount = 0;

  for (const entry of parsed.entries) {
    const fingerprint = entryFingerprint(entry);
    if (existingIds.has(entry.id) || existingFingerprints.has(fingerprint)) {
      duplicateCount += 1;
      continue;
    }
    existingIds.add(entry.id);
    existingFingerprints.add(fingerprint);
    added.push(entry);
  }

  const merged = sortChronologicallyDesc([...added, ...current]).slice(
    0,
    MAX_HISTORY_ITEMS,
  );
  persistEntries(merged, storage);

  return {
    ok: true,
    entries: merged,
    addedCount: added.length,
    duplicateCount,
    ignoredCount: parsed.ignoredCount,
  };
}

export function filterHistoryByType(entries, filterType = 'all') {
  if (!Array.isArray(entries)) {
    return [];
  }
  if (!filterType || filterType === 'all') {
    return entries;
  }
  if (!VALID_HISTORY_TYPES.has(filterType)) {
    return entries;
  }
  return entries.filter((entry) => entry.type === filterType);
}

export function countHistoryByType(entries) {
  const counts = {
    all: 0,
    message: 0,
    email: 0,
    url: 0,
    image: 0,
  };
  if (!Array.isArray(entries)) {
    return counts;
  }
  for (const entry of entries) {
    if (entry && VALID_HISTORY_TYPES.has(entry.type)) {
      counts.all += 1;
      counts[entry.type] += 1;
    }
  }
  return counts;
}

export function formatHistoryTimestamp(isoString) {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}
