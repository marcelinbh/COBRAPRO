import { DATA_GENERATION_HEADER131, DATA_GENERATION_MAINTENANCE131, DATA_GENERATION_RELOAD131, DATA_GENERATION_UNAVAILABLE131, isGenerationMessage131, needsGeneration131, validGeneration131 } from '../../../shared/dataGeneration131';

type Auth131 = { id: number; dataGeneration131: number; maintenance131: boolean };
type Snapshot131 = Readonly<{ owner: number; generation: number }>;
let snapshot: Snapshot131 | null = null;
let blocked: string | null = null;
const listeners = new Set<() => void>();
export const subscribeGeneration131 = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const generationBlock131 = () => blocked;
export const generationSnapshot131 = () => snapshot;
export function blockGeneration131(message = DATA_GENERATION_RELOAD131): void {
  if (blocked) return;
  blocked = message;
  listeners.forEach(listener => listener());
}
function auth131(value: unknown): Auth131 {
  const user = value as Partial<Auth131> | null;
  if (!user || !Number.isSafeInteger(user.id) || user.id! <= 0 || !validGeneration131(user.dataGeneration131) || typeof user.maintenance131 !== 'boolean') throw Error(DATA_GENERATION_UNAVAILABLE131);
  return user as Auth131;
}
export function observeAuthGeneration131(value: unknown): void {
  if (!snapshot || blocked) return;
  try {
    const user = auth131(value);
    if (user.maintenance131) blockGeneration131(DATA_GENERATION_MAINTENANCE131);
    else if (snapshot.owner !== user.id || snapshot.generation !== user.dataGeneration131) blockGeneration131();
  } catch { blockGeneration131(DATA_GENERATION_UNAVAILABLE131); }
}

// Exact operational journal families found in the application. No theme/auth/session settings.
export function operationalPrefixes131(owner: number): readonly string[] {
  return [
    `cobrapro:caixa37:v1:${owner}:`, `cobrapro:caixa45:pendente:${owner}`,
    `cobrapro:multimodal:v1:${owner}:`, `cobrapro:ciclo:v1:${owner}:`,
    `cobrapro:renovacao:v1:${owner}:`, `cobrapro:legado:v1:${owner}:`, `cobrapro:multa36:v1:${owner}:`,
    `cobrapro:calendario44:${owner}:`, `cobrapro:calendario46:${owner}:`,
    `cobrapro:manutencao48:${owner}:`, `cobrapro:juros48:${owner}:`,
    `cobrapro:obrigacoes51:v1:${owner}:`, `cobrapro:sucessores53:v1:${owner}:`,
    `cobrapro:reparcelamento43:v1:${owner}`, `cobrapro:reparcelar47:v2:empresa:${owner}`,
    `cobrapro:despesas:0020:v1:user:${owner}:action:`, `cobrapro:despesas:0038:v38:user:${owner}:ui:`,
    `cobrapro:despesas38:successor-postreset-v1:user:${owner}:uuid:`,
    `cobrapro:despesa-cancelamento-pendente:v1:user:${owner}:original`,
    `cobrapro:despesas49:${owner}:`, `cobrapro:despesas68:${owner}:`, `cobrapro:despesas69:${owner}:`,
    `cobrapro.cheques40.intent.v1.${owner}`, `cobrapro.assinaturas42.pending.${owner}`,
    `cobrapro:telefone41:${owner}:`, `vendas74:intent:${owner}:`, `cobrapro:reconciliacao115:${owner}:`,
  ];
}
export function isOperationalKey131(key: string, owner: number): boolean {
  return operationalPrefixes131(owner).some(prefix => key === prefix || key.startsWith(prefix.endsWith(':') ? prefix : prefix + ':'));
}
const namespace131 = (s: Snapshot131) => `cobrapro:131:g:${s.generation}:owner:${s.owner}:`;
function requireSnapshot131(): Snapshot131 {
  if (blocked || !snapshot) throw Error(blocked ?? DATA_GENERATION_UNAVAILABLE131);
  return snapshot;
}
export function prepareGeneration131(value: unknown, storages: readonly Storage[]): Snapshot131 {
  try {
    if (blocked) throw Error(blocked);
    const user = auth131(value);
    if (user.maintenance131) throw Error(DATA_GENERATION_MAINTENANCE131);
    if (snapshot) {
      observeAuthGeneration131(value);
      return requireSnapshot131();
    }
    const next = Object.freeze({ owner: user.id, generation: user.dataGeneration131 });
    for (const storage of storages) {
      if (next.generation > 0) {
        const keys: string[] = [];
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i);
          if (key && isOperationalKey131(key, next.owner)) keys.push(key);
        }
        // New journals use a separate namespace: late legacy writes are never adopted.
        for (const key of keys) {
          storage.removeItem(key);
          if (storage.getItem(key) !== null) throw Error(DATA_GENERATION_UNAVAILABLE131);
        }
      }
      const marker = `cobrapro:131:prepared:owner:${next.owner}`;
      storage.setItem(marker, String(next.generation));
      if (storage.getItem(marker) !== String(next.generation)) throw Error(DATA_GENERATION_UNAVAILABLE131);
    }
    snapshot = next; // Only after both stores completed successfully; never changes in this page.
    return next;
  } catch (error) {
    const message = error instanceof Error && isGenerationMessage131(error.message) ? error.message : DATA_GENERATION_UNAVAILABLE131;
    blockGeneration131(message);
    throw Error(message);
  }
}

/** Explicit adapter, not a global Storage/prototype patch. Logical keys/UUIDs and guards are unchanged. */
export function operationalStorage131(source: () => Storage): Storage {
  function current() {
    const s = requireSnapshot131();
    return { s, storage: source() };
  }
  function physical(key: string, s: Snapshot131) {
    return s.generation > 0 && isOperationalKey131(key, s.owner) ? namespace131(s) + key : key;
  }
  function keys(): string[] {
    const { s, storage } = current();
    const result: string[] = [], prefix = namespace131(s);
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key) continue;
      if (s.generation > 0 && key.startsWith(prefix)) result.push(key.slice(prefix.length));
      else if (!key.startsWith('cobrapro:131:g:') && !(s.generation > 0 && isOperationalKey131(key, s.owner))) result.push(key);
    }
    return result;
  }
  return {
    get length() { return keys().length; },
    key(index) { return keys()[index] ?? null; },
    getItem(key) { const { s, storage } = current(); return storage.getItem(physical(key, s)); },
    setItem(key, value) { const { s, storage } = current(); storage.setItem(physical(key, s), value); },
    removeItem(key) { const { s, storage } = current(); storage.removeItem(physical(key, s)); },
    clear() { throw Error('Remoção ampla de armazenamento não autorizada.'); },
  };
}
export const operationalLocalStorage131 = operationalStorage131(() => window.localStorage);
export const operationalSessionStorage131 = operationalStorage131(() => window.sessionStorage);
export function operationalStorageEvent131(event: StorageEvent, source: Storage, key: string): boolean {
  const s = requireSnapshot131();
  return event.storageArea === source && (event.key === null || event.key === (s.generation > 0 ? namespace131(s) + key : key));
}

/** No automatic retry/adoption. Header is captured before scheduling/dispatch, not at a later auth read. */
export function createGenerationFetch131(nativeFetch: typeof fetch, baseUrl: string | URL): typeof fetch {
  const base = new URL(baseUrl);
  return async (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(request?.url ?? (input instanceof URL ? input.href : input as string), base);
    if (url.origin !== base.origin || !url.pathname.startsWith('/api/trpc/')) return nativeFetch(input, init);
    const paths = decodeURIComponent(url.pathname.slice('/api/trpc/'.length)).split(',');
    const type = (init?.method ?? request?.method ?? 'GET').toUpperCase() === 'POST' ? 'mutation' : 'query';
    const guarded = paths.some(path => needsGeneration131(path, type));
    if (guarded) requireSnapshot131();
    const captured = snapshot;
    const headers = new Headers(init?.headers ?? request?.headers);
    headers.delete(DATA_GENERATION_HEADER131);
    if (captured) headers.set(DATA_GENERATION_HEADER131, String(captured.generation));
    const response = await nativeFetch(input, { ...init, headers });
    if (captured) {
      // Inspect only the fixed generation signal or auth DTO; never log response data.
      try {
        const json: unknown = await response.clone().json();
        for (const item of Array.isArray(json) ? json : [json]) {
          const message = item?.error?.json?.message ?? item?.error?.message;
          if (isGenerationMessage131(message)) blockGeneration131(message);
          if (paths.includes('auth.me') && item?.result) observeAuthGeneration131(item.result.data?.json ?? item.result.data);
        }
      } catch {
        if (guarded || paths.includes('auth.me')) blockGeneration131(DATA_GENERATION_UNAVAILABLE131);
      }
      if (guarded && (blocked || captured !== snapshot)) throw Error(blocked ?? DATA_GENERATION_RELOAD131);
    }
    return response;
  };
}

export const apiTrpcFetch131: typeof fetch = (input, init) => createGenerationFetch131(
  (url, options) => globalThis.fetch(url, options), window.location.href,
)(input, init);
