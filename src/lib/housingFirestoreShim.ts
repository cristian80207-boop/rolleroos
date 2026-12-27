import type { Application, Certification, Property, Unit } from '../types/housingCompliance';

export const HOUSING_STORE_STORAGE_KEY = 'rollero_housing_portfolio_v1';

export type HousingCollectionName = 'properties' | 'units' | 'applications' | 'certifications';

export interface HousingStoreSnapshot {
  properties: Property[];
  units: Unit[];
  applications: Application[];
  certifications: Certification[];
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface DocRef {
  collectionName: HousingCollectionName;
  id: string;
}

const EMPTY_SNAPSHOT: HousingStoreSnapshot = {
  properties: [],
  units: [],
  applications: [],
  certifications: [],
};

let memoryStore: HousingStoreSnapshot | null = null;
const listeners = new Set<(snap: HousingStoreSnapshot) => void>();

function nowTimestamp() {
  const ms = Date.now();
  const seconds = Math.floor(ms / 1000);
  const nanoseconds = (ms % 1000) * 1_000_000;
  return {
    seconds,
    nanoseconds,
    toDate: () => new Date(ms),
    toMillis: () => ms,
  };
}

function cloneSnapshot(snap: HousingStoreSnapshot): HousingStoreSnapshot {
  return {
    properties: [...snap.properties],
    units: [...snap.units],
    applications: [...snap.applications],
    certifications: [...snap.certifications],
  };
}

function loadStore(): HousingStoreSnapshot {
  if (memoryStore) return memoryStore;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(HOUSING_STORE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HousingStoreSnapshot>;
        memoryStore = {
          properties: Array.isArray(parsed.properties) ? parsed.properties : [],
          units: Array.isArray(parsed.units) ? parsed.units : [],
          applications: Array.isArray(parsed.applications) ? parsed.applications : [],
          certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
        };
        return memoryStore;
      }
    } catch {
      // Fall back to empty snapshot when localStorage is unavailable or invalid
    }
  }
  memoryStore = cloneSnapshot(EMPTY_SNAPSHOT);
  return memoryStore;
}

function persistAndEmit(next: HousingStoreSnapshot): void {
  memoryStore = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HOUSING_STORE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota / storage errors in restricted iframes
    }
  }
  const emitted = cloneSnapshot(next);
  for (const listener of listeners) {
    listener(emitted);
  }
}

export function getHousingSnapshot(): HousingStoreSnapshot {
  return cloneSnapshot(loadStore());
}

export function subscribeHousingStore(
  listener: (snap: HousingStoreSnapshot) => void
): () => void {
  listeners.add(listener);
  listener(cloneSnapshot(loadStore()));
  return () => {
    listeners.delete(listener);
  };
}

export function clearHousingStore(): void {
  persistAndEmit(cloneSnapshot(EMPTY_SNAPSHOT));
}

/** Placeholder handle so ported components keep their familiar call signatures. */
export const db = { kind: 'rollero-housing-local-store' } as const;

export function serverTimestamp() {
  return nowTimestamp();
}

export function makeSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'id';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`Davi Portfolio Ecosystem store error (${operationType} ${path ?? ''}):`, msg);
  throw error instanceof Error ? error : new Error(msg);
}

export function doc(
  _db: unknown,
  collectionName: HousingCollectionName,
  id: string
): DocRef {
  return { collectionName, id };
}

function applySet(
  store: HousingStoreSnapshot,
  ref: DocRef,
  data: Record<string, unknown>
): HousingStoreSnapshot {
  const list = [...store[ref.collectionName]] as unknown as Array<Record<string, unknown> & { id: string }>;
  const idx = list.findIndex((item) => item.id === ref.id);
  const record = { ...data, id: ref.id };
  if (idx >= 0) {
    list[idx] = record;
  } else {
    list.push(record);
  }
  return { ...store, [ref.collectionName]: list };
}

function applyUpdate(
  store: HousingStoreSnapshot,
  ref: DocRef,
  patch: Record<string, unknown>
): HousingStoreSnapshot {
  const list = [...store[ref.collectionName]] as unknown as Array<Record<string, unknown> & { id: string }>;
  const idx = list.findIndex((item) => item.id === ref.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...patch };
  }
  return { ...store, [ref.collectionName]: list };
}

export async function setDoc(ref: DocRef, data: Record<string, unknown>): Promise<void> {
  persistAndEmit(applySet(loadStore(), ref, data));
}

export async function updateDoc(ref: DocRef, patch: Record<string, unknown>): Promise<void> {
  persistAndEmit(applyUpdate(loadStore(), ref, patch));
}

export function writeBatch(_db: unknown) {
  const ops: Array<
    | { kind: 'set'; ref: DocRef; data: Record<string, unknown> }
    | { kind: 'update'; ref: DocRef; patch: Record<string, unknown> }
  > = [];

  return {
    set(ref: DocRef, data: Record<string, unknown>) {
      ops.push({ kind: 'set', ref, data });
    },
    update(ref: DocRef, patch: Record<string, unknown>) {
      ops.push({ kind: 'update', ref, patch });
    },
    async commit() {
      let next = loadStore();
      for (const op of ops) {
        next = op.kind === 'set' ? applySet(next, op.ref, op.data) : applyUpdate(next, op.ref, op.patch);
      }
      persistAndEmit(next);
    },
  };
}
