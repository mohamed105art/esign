import type { AppDatabase } from '../types';
import {
  DEFAULT_SETTINGS,
  INITIAL_CERTIFICATES,
  INITIAL_EXPIRED_CERTIFICATES,
  INITIAL_PENDING_REQUESTS,
  INITIAL_RENEWALS,
} from '../data/seedData';

const DB_NAME = 'ESignJusticeSettatDB';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const RECORD_KEY = 'primary_v1';
const LOCAL_STORAGE_KEY = 'esign_justice_settat_2026_state_v1';
const THEME_STORAGE_KEY = 'esign_justice_settat_theme';

const CURRENT_SCHEMA_VERSION = 3;

export function createInitialDatabase(): AppDatabase {
  let savedTheme: 'light' | 'dark' = 'light';
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    if (t === 'dark' || t === 'light') savedTheme = t;
  } catch {
    // ignore
  }

  return {
    version: CURRENT_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    certificates: INITIAL_CERTIFICATES.map((c) => ({ ...c })),
    expiredCertificates: INITIAL_EXPIRED_CERTIFICATES.map((c) => ({ ...c })),
    pendingRequests: INITIAL_PENDING_REQUESTS.map((r) => ({ ...r })),
    renewals: INITIAL_RENEWALS.map((ren) => ({ ...ren })),
    settings: { ...DEFAULT_SETTINGS, theme: savedTheme },
  };
}

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open error'));
  });
}

async function readFromIndexedDB(): Promise<AppDatabase | null> {
  const db = await openIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(RECORD_KEY);
    req.onsuccess = () => resolve((req.result as AppDatabase | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function writeToIndexedDB(data: AppDatabase): Promise<void> {
  const db = await openIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(data, RECORD_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function readFromLocalStorage(): AppDatabase | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppDatabase;
  } catch {
    return null;
  }
}

function writeToLocalStorage(data: AppDatabase): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem(THEME_STORAGE_KEY, data.settings.theme);
  } catch {
    // quota or private mode fallback
  }
}

export async function loadDatabase(): Promise<{
  data: AppDatabase;
  engine: 'indexeddb' | 'localstorage';
}> {
  try {
    const fromIdb = await readFromIndexedDB();
    if (fromIdb && Array.isArray(fromIdb.certificates)) {
      const normalized = normalizeLoadedDatabase(fromIdb);
      if ((fromIdb.version ?? 1) < CURRENT_SCHEMA_VERSION) {
        const engine = await saveDatabase(normalized);
        return { data: normalized, engine };
      }
      return {
        data: normalized,
        engine: 'indexeddb',
      };
    }
  } catch {
    // Fallback to localStorage below
  }

  const fromLs = readFromLocalStorage();
  if (fromLs && Array.isArray(fromLs.certificates)) {
    const normalized = normalizeLoadedDatabase(fromLs);
    if ((fromLs.version ?? 1) < CURRENT_SCHEMA_VERSION) {
      const engine = await saveDatabase(normalized);
      return { data: normalized, engine };
    }
    try {
      await writeToIndexedDB(normalized);
      return { data: normalized, engine: 'indexeddb' };
    } catch {
      return { data: normalized, engine: 'localstorage' };
    }
  }

  const initial = createInitialDatabase();
  const engine = await saveDatabase(initial);
  return { data: initial, engine };
}

export async function saveDatabase(
  data: AppDatabase
): Promise<'indexeddb' | 'localstorage'> {
  const payload: AppDatabase = {
    ...data,
    version: CURRENT_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };
  writeToLocalStorage(payload);
  try {
    await writeToIndexedDB(payload);
    return 'indexeddb';
  } catch {
    return 'localstorage';
  }
}

export function normalizeLoadedDatabase(raw: Partial<AppDatabase>): AppDatabase {
  const fallback = createInitialDatabase();
  const rawVersion = typeof raw.version === 'number' ? raw.version : 1;

  // Purge any earlier v1/v2 AI-invented prototype certificates, pending items, or fake renewals
  const hasSyntheticRecords =
    rawVersion < CURRENT_SCHEMA_VERSION ||
    (Array.isArray(raw.certificates) &&
      raw.certificates.some((c) => /^CERT-(SDR|CA|TPIS|TPIB|TPIBA)-/.test(String(c.id)))) ||
    (Array.isArray(raw.pendingRequests) &&
      raw.pendingRequests.some((r) => String(r.id).startsWith('REQ-2026-662-'))) ||
    (Array.isArray(raw.renewals) &&
      raw.renewals.some((ren) => /^REN-2025-00[12]$/.test(String(ren.id))));

  if (hasSyntheticRecords) {
    return {
      ...fallback,
      settings: {
        ...fallback.settings,
        theme: raw.settings?.theme === 'dark' ? 'dark' : fallback.settings.theme,
      },
    };
  }

  return {
    version: CURRENT_SCHEMA_VERSION,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    certificates: Array.isArray(raw.certificates) ? raw.certificates : fallback.certificates,
    expiredCertificates: Array.isArray(raw.expiredCertificates)
      ? raw.expiredCertificates
      : fallback.expiredCertificates,
    pendingRequests: Array.isArray(raw.pendingRequests)
      ? raw.pendingRequests
      : fallback.pendingRequests,
    renewals: Array.isArray(raw.renewals) ? raw.renewals : fallback.renewals,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(raw.settings || {}),
    },
  };
}

export function downloadJsonBackup(data: AppDatabase): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `ESign_Justice_Settat_Backup_${stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
