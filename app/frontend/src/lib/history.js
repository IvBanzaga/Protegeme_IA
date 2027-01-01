/**
 * Persistencia local en el navegador (localStorage) del historial unificado
 * de comprobaciones de ProtegeMe AI.
 *
 * Todos los datos permanecen exclusivamente en este navegador y nunca se
 * sincronizan con otros dispositivos ni se envían a bases de datos externas.
 */

import { isAnalysisResult } from './analysis.js';

export const HISTORY_STORAGE_KEY = 'protegeme_ai_history_v1';
export const MAX_HISTORY_ITEMS = 50;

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
      typeof entry.id === 'string' &&
      entry.id.trim() &&
      VALID_HISTORY_TYPES.has(entry.type) &&
      typeof entry.createdAt === 'string' &&
      !Number.isNaN(Date.parse(entry.createdAt)) &&
      typeof entry.inputSummary === 'string' &&
      isAnalysisResult(entry.result),
  );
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
