import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { DATA_GENERATION_HEADER131, DATA_GENERATION_RELOAD131 } from '../../../shared/dataGeneration131';

function disk(): Storage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, get length() { return data.size; }, key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); }, removeItem: key => { data.delete(key); }, clear: () => data.clear() };
}
const auth = (generation = 1, id = 7) => ({ id, dataGeneration131: generation, maintenance131: false });
const key = 'cobrapro.cheques40.intent.v1.7';
const namespaced = (key: string, generation = 1) => `cobrapro:131:g:${generation}:owner:7:${key}`;
let m: typeof import('./dataGeneration131');
beforeEach(async () => { vi.resetModules(); m = await import('./dataGeneration131'); });

describe('authenticated generation131 page snapshot and journals', () => {
  it('unknown generation never reads/adopts journals or creates an intent', () => {
    const storage = disk(); storage.setItem(key, 'old');
    const wrapped = m.operationalStorage131(() => storage);
    expect(() => wrapped.getItem(key)).toThrow(); expect(() => wrapped.setItem(key, 'new')).toThrow();
    expect(storage.getItem(key)).toBe('old');
  });
  it('epoch zero retains exact legacy bytes/keys and UUID; epoch one does not read legacy keys', async () => {
    const storage = disk(); const raw = JSON.stringify({ idempotencyKey: '12345678-1234-4234-8234-123456789abc', request: { value: '1.00' } });
    storage.setItem(key, raw); m.prepareGeneration131(auth(0), [storage]);
    const zero = m.operationalStorage131(() => storage); expect(zero.getItem(key)).toBe(raw); zero.setItem(key, raw); expect(storage.getItem(key)).toBe(raw);
    vi.resetModules(); m = await import('./dataGeneration131'); m.prepareGeneration131(auth(1), [storage]);
    expect(storage.getItem(key)).toBeNull(); storage.setItem(key, raw); // old offline tab rewrites after purge
    expect(m.operationalStorage131(() => storage).getItem(key)).toBeNull();
  });
  it('purges only exact known operational keys of OWNER in both stores, preserves unrelated and other owners', () => {
    const session = disk(), local = disk();
    const own = m.operationalPrefixes131(7).map(prefix => prefix.endsWith(':') ? prefix + 'opaque' : prefix);
    for (const storage of [session, local]) {
      for (const key of own) storage.setItem(key, 'old');
      storage.setItem('theme', 'dark'); storage.setItem('session-settings', 'kept'); storage.setItem('manus-runtime-user-info', 'kept');
      storage.setItem('cobrapro.cheques40.intent.v1.70', 'other-owner'); storage.setItem('cobrapro:131:g:1:owner:7:cobrapro.cheques40.intent.v1.7', 'pending1');
      storage.setItem('cobrapro:telefone41:7unknown:criar', 'unrelated');
    }
    m.prepareGeneration131(auth(), [session, local]);
    for (const storage of [session, local]) {
      for (const key of own) expect(storage.getItem(key)).toBeNull();
      for (const key of ['theme', 'session-settings', 'manus-runtime-user-info', 'cobrapro.cheques40.intent.v1.70', 'cobrapro:telefone41:7unknown:criar']) expect(storage.getItem(key)).not.toBeNull();
      expect(storage.getItem(namespaced(key))).toBe('pending1'); expect(storage.getItem('cobrapro:131:prepared:owner:7')).toBe('1');
    }
  });
  it('known generation1 pending/recovery survives real module reload; marker is not trusted as authority', async () => {
    const storage = disk(); m.prepareGeneration131(auth(), [storage]);
    const wrapped = m.operationalStorage131(() => storage); wrapped.setItem(key, 'same-uuid-pending');
    storage.setItem(key, 'late-old-journal');
    vi.resetModules(); m = await import('./dataGeneration131');
    expect(m.generationSnapshot131()).toBeNull(); m.prepareGeneration131(auth(), [storage]);
    expect(m.operationalStorage131(() => storage).getItem(key)).toBe('same-uuid-pending'); expect(storage.getItem(key)).toBeNull();
  });
  it('adapter enumerates logical keys for existing cross-family guards and preserves closed receipts', () => {
    const storage = disk(); m.prepareGeneration131(auth(), [storage]); const wrapped = m.operationalStorage131(() => storage);
    const pending = 'cobrapro:obrigacoes51:v1:7:' + 'a'.repeat(64) + ':9';
    wrapped.setItem(pending, 'pending'); wrapped.setItem(pending + ':closed:uuid', 'proof');
    storage.setItem(pending + '-old', 'late legacy');
    const keys = Array.from({ length: wrapped.length }, (_, i) => wrapped.key(i));
    expect(keys).toContain(pending); expect(keys).toContain(pending + ':closed:uuid'); expect(keys).not.toContain(pending + '-old');
    expect(wrapped.getItem(pending + ':closed:uuid')).toBe('proof');
    expect(() => wrapped.clear()).toThrow();
  });
  it.each(['get', 'remove', 'set', 'readback', 'enumerate'])('storage %s failure blocks mount with no epoch fallback', failure => {
    const storage = disk(); storage.setItem(key, 'old');
    if (failure === 'get') storage.getItem = () => { throw Error('opaque'); };
    if (failure === 'remove') storage.removeItem = () => { throw Error('opaque'); };
    if (failure === 'set') storage.setItem = () => { throw Error('opaque'); };
    if (failure === 'readback') storage.setItem = () => {};
    if (failure === 'enumerate') storage.key = () => { throw Error('opaque'); };
    expect(() => m.prepareGeneration131(auth(), [storage])).toThrow(); expect(m.generationSnapshot131()).toBeNull(); expect(m.generationBlock131()).not.toBeNull();
  });
  it('generation or owner changes permanently block existing page; A→B→A and late zero never unlock', () => {
    m.prepareGeneration131(auth(4), [disk()]); m.observeAuthGeneration131(auth(5));
    expect(m.generationSnapshot131()).toEqual({ owner: 7, generation: 4 }); expect(m.generationBlock131()).toBe(DATA_GENERATION_RELOAD131);
    m.observeAuthGeneration131(auth(0)); m.observeAuthGeneration131(auth(4)); expect(() => m.prepareGeneration131(auth(4), [disk()])).toThrow();
  });
  it('owner change blocks even when it returns to original; maintenance/invalid fresh DTO blocks', async () => {
    for (const changed of [auth(1, 8), { ...auth(), maintenance131: true }, { id: 7 }, null]) {
      vi.resetModules(); m = await import('./dataGeneration131'); m.prepareGeneration131(auth(), [disk()]); m.observeAuthGeneration131(changed);
      m.observeAuthGeneration131(auth()); expect(m.generationBlock131()).not.toBeNull(); expect(() => m.operationalStorage131(disk).getItem(key)).toThrow();
    }
  });
  it('actual cheque journal keeps original UUID/schema and recovers only new generation bytes', async () => {
    const { lerIntencaoCheque40, reservarIntencaoCheque40 } = await import('./cheques40Intent');
    const storage = disk(); storage.setItem(key, '{old-corrupt-record'); m.prepareGeneration131(auth(), [storage]); const wrapped = m.operationalStorage131(() => storage);
    expect(lerIntencaoCheque40(wrapped, 7)).toBeNull();
    const request = { acao: 'criar' as const, dataOperacao: '2026-11-24', clienteId: 1, contaCaixaId: 101, emitente: 'Teste', numeroCheque: '123', banco: null, agencia: null, conta: null, cpfCnpjEmitente: null, valorNominal: '100.00', dataVencimento: '2026-12-24', taxaDesconto: '3.00', tipoTaxa: 'mensal' as const, observacoes: null };
    const uuid = vi.fn(() => '12345678-1234-4234-8234-123456789abc');
    const intent = reservarIntencaoCheque40(wrapped, 7, request, uuid);
    expect(uuid).toHaveBeenCalledTimes(1); expect(storage.getItem(namespaced(key))).toBe(JSON.stringify(intent));
    vi.resetModules(); m = await import('./dataGeneration131'); m.prepareGeneration131(auth(), [storage]);
    const recovered = await import('./cheques40Intent'); const reopened = m.operationalStorage131(() => storage);
    expect(recovered.lerIntencaoCheque40(reopened, 7)).toEqual(intent);
    expect(() => recovered.reservarIntencaoCheque40(reopened, 7, request, uuid)).toThrow(/pendente/); expect(uuid).toHaveBeenCalledTimes(1);
  });
});

describe('generation131 HTTP snapshot before dispatch and after await', () => {
  it('unknown authenticated POST/recovery query is blocked, preserved auth/profile and reads work without header', async () => {
    const native = vi.fn(async () => new Response('{}')); const transport = m.createGenerationFetch131(native, 'https://app.invalid/dashboard');
    await expect(transport('/api/trpc/caixa.criar', { method: 'POST' })).rejects.toThrow();
    await expect(transport('/api/trpc/vendasFinanceiro73.conferir?input=original')).rejects.toThrow(); expect(native).not.toHaveBeenCalled();
    await transport('/api/trpc/auth.logout', { method: 'POST' }); await transport('/api/trpc/perfil.update', { method: 'POST' }); await transport('/api/trpc/caixa.list');
    expect(native).toHaveBeenCalledTimes(3); expect(new Headers(native.mock.calls[0][1]?.headers).has(DATA_GENERATION_HEADER131)).toBe(false);
  });
  it('preserves querystrings, credentials, signal/body/other headers and immutable generation for batch/individual requests', async () => {
    m.prepareGeneration131(auth(3), [disk()]); const native = vi.fn(async () => new Response('{}'));
    const transport = m.createGenerationFetch131(native, 'https://app.invalid/dashboard'); const abort = new AbortController();
    const input = '/api/trpc/caixa.criar,clientes.update?batch=1&input=%7B%220%22%3A%7B%7D%7D';
    await transport(input, { method: 'POST', body: 'exact-original-body', credentials: 'include', signal: abort.signal, headers: { 'x-custom': 'kept', [DATA_GENERATION_HEADER131]: '999' } });
    const [url, init] = native.mock.calls[0]; expect(url).toBe(input); expect(init).toMatchObject({ body: 'exact-original-body', credentials: 'include', signal: abort.signal });
    expect(new Headers(init?.headers).get(DATA_GENERATION_HEADER131)).toBe('3'); expect(new Headers(init?.headers).get('x-custom')).toBe('kept');
    expect(m.generationSnapshot131()!.generation).toBe(3);
  });
  it('server old-generation rejection displays reload and prevents all later replay/callback success', async () => {
    m.prepareGeneration131(auth(), [disk()]); const native = vi.fn(async () => Response.json({ error: { json: { message: DATA_GENERATION_RELOAD131 } } }));
    const transport = m.createGenerationFetch131(native, 'https://app.invalid/');
    await expect(transport('/api/trpc/caixa.criar', { method: 'POST' })).rejects.toThrow(DATA_GENERATION_RELOAD131);
    await expect(transport('/api/trpc/caixa.criar', { method: 'POST' })).rejects.toThrow(); expect(native).toHaveBeenCalledTimes(1);
  });
  it('fresh auth.me generation change is observed, never adopted into current page', async () => {
    m.prepareGeneration131(auth(1), [disk()]); const transport = m.createGenerationFetch131(async () => Response.json({ result: { data: { json: auth(2) } } }), 'https://app.invalid/');
    await transport('/api/trpc/auth.me'); expect(m.generationSnapshot131()!.generation).toBe(1); expect(m.generationBlock131()).toBe(DATA_GENERATION_RELOAD131);
  });
  it('late successful financial response AFTER auth changed cannot release callbacks or journal writes, even if auth returns to zero', async () => {
    const storage = disk(); m.prepareGeneration131(auth(0), [storage]); const wrapped = m.operationalStorage131(() => storage); wrapped.setItem(key, 'original0');
    let release!: (value: Response) => void; const native = vi.fn(() => new Promise<Response>(resolve => { release = resolve; }));
    const transport = m.createGenerationFetch131(native, 'https://app.invalid/'); const success = vi.fn();
    const result = transport('/api/trpc/caixa.criar', { method: 'POST' }).then(success);
    expect(new Headers(native.mock.calls[0][1]?.headers).get(DATA_GENERATION_HEADER131)).toBe('0');
    m.observeAuthGeneration131(auth(1)); m.observeAuthGeneration131(auth(0)); release(Response.json({ result: { data: { json: { success: true } } } }));
    await expect(result).rejects.toThrow(); expect(success).not.toHaveBeenCalled(); expect(storage.getItem(key)).toBe('original0'); expect(() => wrapped.removeItem(key)).toThrow();
  });
  it('transport cannot parse provider response: operational callback is never authorized', async () => {
    m.prepareGeneration131(auth(), [disk()]); const transport = m.createGenerationFetch131(async () => new Response('not-json'), 'https://app.invalid/');
    await expect(transport('/api/trpc/caixa.criar', { method: 'POST' })).rejects.toThrow(); expect(m.generationSnapshot131()!.generation).toBe(1); expect(m.generationBlock131()).not.toBeNull();
  });
});

describe('generation131 application wiring AST/source safety', () => {
  async function barrierFixture131(storage: Storage, reply: unknown = auth()) {
    const source = ts.createSourceFile('DataGenerationBarrier131.tsx', readFileSync(new URL('../components/DataGenerationBarrier131.tsx', import.meta.url), 'utf8'), 99, true, ts.ScriptKind.TSX);
    const fn = source.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'DataGenerationBarrier131')!;
    const js = ts.transpileModule(fn.getText(source).replace(/^export /, ''), { compilerOptions: { target: 9, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React, jsxFactory: 'element131' } }).outputText;
    let ready = false, started = false, resolve!: (value: unknown) => void;
    const work = new Promise(resolveWork => { resolve = resolveWork; });
    const query = vi.fn(() => work), setData = vi.fn();
    const effects: Array<() => unknown> = [];
    const utils = { client: { auth: { me: { query } } }, auth: { me: { setData } } };
    const bindings: Record<string, unknown> = {
      trpc: { useUtils: () => utils }, useState: () => [ready, (value: boolean) => { ready = value; }],
      useEffect: (effect: () => unknown) => { if (!started) { effects.push(effect); started = true; } },
      useSyncExternalStore: (_subscribe: unknown, get: () => unknown) => get(),
      element131: (type: unknown, props: unknown, ...children: unknown[]) => ({ type, props, children }),
      DashboardLayoutSkeleton: 'skeleton', Button: 'button', window: { sessionStorage: storage, localStorage: disk(), location: {} },
      DATA_GENERATION_UNAVAILABLE131: 'Não foi possível confirmar a base. Recarregue esta página antes de continuar.',
      ...m,
    };
    const component = new Function(...Object.keys(bindings), js + '; return DataGenerationBarrier131;')(...Object.values(bindings));
    const children = { operationalChildren: true };
    return { query, setData, children, render: () => component({ user: auth(0), children }), effects,
      finish: async () => { resolve(reply); await work; await new Promise(resolve => setTimeout(resolve, 0)); } };
  }
  it('actual barrier returns skeleton before fresh auth and purges journals BEFORE operational children mount', async () => {
    const storage = disk(); storage.setItem(key, 'old'); const fixture = await barrierFixture131(storage);
    expect(fixture.render().type).toBe('skeleton'); expect(fixture.query).not.toHaveBeenCalled(); expect(storage.getItem(key)).toBe('old');
    fixture.effects[0](); expect(fixture.render().type).toBe('skeleton'); await fixture.finish();
    expect(storage.getItem(key)).toBeNull(); expect(m.generationSnapshot131()).toEqual({ owner: 7, generation: 1 });
    expect(fixture.setData).toHaveBeenCalledWith(undefined, auth()); expect(fixture.render()).toBe(fixture.children);
    m.observeAuthGeneration131(auth(2)); expect(fixture.render()).not.toBe(fixture.children);
  });
  it('actual barrier keeps children unmounted when storage preparation fails after fresh authentication', async () => {
    const storage = disk(); storage.setItem = () => { throw Error('opaque quota'); }; const fixture = await barrierFixture131(storage);
    expect(fixture.render().type).toBe('skeleton'); fixture.effects[0](); await fixture.finish();
    expect(fixture.render()).not.toBe(fixture.children); expect(m.generationBlock131()).not.toBeNull(); expect(fixture.setData).not.toHaveBeenCalled();
  });
  it('DashboardLayout real guard precedes barrier, which contains the entire desktop/mobile workspace', () => {
    const source = readFileSync(new URL('../components/DashboardLayout.tsx', import.meta.url), 'utf8');
    expect(source.indexOf('if (loading || !user)')).toBeLessThan(source.indexOf('<DataGenerationBarrier131'));
    const ast = ts.createSourceFile('DashboardLayout.tsx', source, 99, true, ts.ScriptKind.TSX);
    let barriers = 0; function walk(node: ts.Node) { if (ts.isJsxElement(node) && node.openingElement.tagName.getText(ast) === 'DataGenerationBarrier131') barriers++; ts.forEachChild(node, walk); } walk(ast); expect(barriers).toBe(2);
    const barrier = readFileSync(new URL('../components/DataGenerationBarrier131.tsx', import.meta.url), 'utf8');
    expect(barrier.indexOf('utils.client.auth.me.query()')).toBeLessThan(barrier.indexOf('prepareGeneration131(fresh'));
    expect(barrier.indexOf('prepareGeneration131(fresh')).toBeLessThan(barrier.indexOf('setReady(true)'));
    expect(barrier).toContain('if (!ready || generationSnapshot131()?.owner !== user.id) return <DashboardLayoutSkeleton />'); expect(barrier).toContain('Recarregar');
  });
  it('all six alternative financial HTTP clients use generation fetch and retain credentials', () => {
    for (const name of ['Caixa37Rpc', 'EmprestimoSeguroRpc', 'EmprestimoMultimodalRpc', 'EmprestimoSeguroRenovar', 'MultaManualRpc', 'ParcelaLegadaReceber']) {
      const source = readFileSync(new URL(`../components/${name}.tsx`, import.meta.url), 'utf8'); expect(source).toContain('apiTrpcFetch131(input, { ...init, credentials: "include" })'); expect(source).not.toContain('globalThis.fetch(input');
    }
  });
});
