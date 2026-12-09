import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { observable } from '@trpc/server/observable';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryDom88, MemoryNode88 } from '../lib/loan88.memory-dom';

// Only the application's tRPC singleton and translation boundary are replaced.
// Providers/hooks, React19 effects/reconciliation, QueryClient, Button and the
// ENTIRE current component (including all private wrappers) execute unchanged.
vi.mock('@/lib/trpc', async () => {
  const { createTRPCReact } = await import('@trpc/react-query');
  return { trpc: createTRPCReact() };
});
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'pt-BR' } }) }));
import { trpc as applicationTRPC } from '@/lib/trpc';
import AutocadastroClientes122 from './AutocadastroClientes122';
const trpc = applicationTRPC as any;

const source = fs.readFileSync(new URL('./AutocadastroClientes122.tsx', import.meta.url), 'utf8');
const SOURCE_SHA122 = '1cc1bcb7c480010552bd04f29f0a1e326ce47556eef92569b3a7a87251201f2b';
const A = 41, B = 82, scopeA = 'a'.repeat(64), scopeB = 'b'.repeat(64);
const key = '11111111-1111-4111-8111-111111111111';
const linkId = '22222222-2222-4222-8222-222222222222';
const rowId = '33333333-3333-4333-8333-333333333333';
const token = 'A'.repeat(43);
const expires = '2027-01-01T00:00:00.000Z';
const link = (chave = key) => ({ id: linkId, emissaoChave: chave, expiraEm: expires, revogadoEm: null });
const row = (owner: number) => ({ id: rowId, linkId, nome: `Pessoa Ficticia ${owner}`, telefone: '+55 11 00000-0000', email: `ficcao${owner}@example.invalid`, expiraEm: expires });
function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
type Operation122 = {
  path: string; input: any; owner: number; scope: string; signal: AbortSignal | null | undefined;
  unsubscribed: boolean; delivered: boolean;
};
let owner: number, scope: string;
let host: ReturnType<typeof memoryDom88>;
let root: Root | undefined, outer: QueryClient;
let clients: Set<QueryClient>, operations: Operation122[];
let execute: ReturnType<typeof vi.fn>;
let nextAuth: ReturnType<typeof deferred<any>> | undefined;
let nextSession: ReturnType<typeof deferred<any>> | undefined;
let clipboard: ReturnType<typeof vi.fn>;
let invalidations: ReturnType<typeof vi.spyOn>;
let errors: ReturnType<typeof vi.spyOn>, warnings: ReturnType<typeof vi.spyOn>;

/** Host-only extension: properties used by ReactDOM input/select initialization.
 * No hook driver, fake React scheduler, copied component or browser is involved.
 * Handlers come from committed ReactDOM host props; this is NOT DOM-event/E2E proof.
 */
function formHost122() {
  const h = memoryDom88();
  const create = h.document.createElement;
  h.document.createElement = (name: string) => {
    const node: any = create(name);
    // MemoryNode88 uses a TS-private `value` backing textContent. Real inputs
    // need an independent .value; never let input secrets become host text.
    let content = '';
    Object.defineProperty(node, 'textContent', {
      get: () => content + node.childNodes.map((n: MemoryNode88) => n.textContent).join(''),
      set: (value: string) => {
        node.childNodes.forEach((n: MemoryNode88) => { n.parentNode = null; });
        node.childNodes = []; content = String(value ?? '');
      },
    });
    node.value = ''; node.defaultValue = ''; node.checked = false; node.disabled = false;
    if (name.toLowerCase() === 'select') Object.defineProperty(node, 'options', {
      get: () => descendants(node).filter(n => n.nodeName === 'OPTION'),
    });
    return node;
  };
  h.window.location = { origin: 'https://first-party.example.invalid' };
  return h;
}
function descendants(node: MemoryNode88): any[] {
  return [node as any, ...node.childNodes.flatMap(descendants)];
}
function props(node: MemoryNode88): any {
  const name = Object.keys(node).find(k => k.startsWith('__reactProps$'));
  if (!name) throw new Error(`No committed React props on ${node.nodeName}`);
  return (node as any)[name];
}
function button(label: string) {
  const found = descendants(host.container).find(n => n.nodeName === 'BUTTON' && n.textContent === label);
  if (!found) throw new Error(`Missing button: ${label}; rendered: ${host.container.textContent}`);
  return found;
}
const text = () => host.container.textContent;
const secret = () => descendants(host.container).find(n => n.getAttribute('id') === 'segredo122')?.value;
async function flush() {
  // TanStack observer notifications use timers as well as promise jobs.
  for (let i = 0; i < 6; i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 1)); });
}
async function click(label: string) {
  const control = button(label);
  expect(props(control).disabled).not.toBe(true);
  await act(async () => { props(control).onClick(); });
  await flush();
}
async function manualRecover(tipo: 'emissao' | 'decisao' = 'emissao') {
  const input = descendants(host.container).find(n => n.nodeName === 'INPUT' && props(n).maxLength === 36)!;
  const select = descendants(host.container).find(n => n.nodeName === 'SELECT')!;
  await act(async () => {
    props(input).onChange({ target: { value: key } });
    props(select).onChange({ target: { value: tipo } });
  });
  await flush(); await click('Consultar sem executar de novo');
}
const mutations = () => operations.filter(o => o.path === 'autocadastro122.executar');
const last = (acao: string) => mutations().filter(o => o.input.pedido.acao === acao).at(-1)!;
function privateClient() {
  const found = [...clients].filter(c => c !== outer).at(-1);
  if (!found) throw new Error('The real private QueryClient did not mount');
  return found;
}
function confirmed(estado: 'aprovado' | 'rejeitado' = 'aprovado', resultOwner = owner) {
  return { ownerId: resultOwner, status: 'confirmed', result: { solicitacaoId: rowId, estado, clienteId: estado === 'aprovado' ? 901 : null } };
}
async function mount(strict = false) {
  const client = trpc.createClient({ links: [() => ({ op }: any) => observable((observer: any) => {
    const record: Operation122 = { path: op.path, input: op.input, owner, scope, signal: op.signal, unsubscribed: false, delivered: false };
    operations.push(record);
    let result: Promise<unknown>;
    if (op.path === 'auth.me') {
      const held = nextAuth; nextAuth = undefined;
      result = held?.promise ?? Promise.resolve({ id: owner, role: 'user' });
    } else if (op.path === 'autocadastro122.sessao') {
      const held = nextSession; nextSession = undefined;
      result = held?.promise ?? Promise.resolve({ ownerId: owner, sessionScope: scope });
    } else if (op.path === 'autocadastro122.executar') result = Promise.resolve().then(() => execute(op.input, record));
    else result = Promise.reject(new Error(`Unexpected local procedure ${op.path}`));
    // Deliberately hostile transport: a response still attempts delivery after
    // unsubscribe/AbortSignal, as a response already in flight could do.
    void result.then(data => { record.delivered = true; observer.next({ result: { data } }); observer.complete(); }, error => observer.error(error));
    return () => { record.unsubscribed = true; };
  })] });
  root = createRoot(host.container as any);
  const page = React.createElement(AutocadastroClientes122);
  const tree = React.createElement(trpc.Provider, { client, queryClient: outer },
    React.createElement(QueryClientProvider, { client: outer }, page));
  await act(async () => root!.render(strict ? React.createElement(React.StrictMode, null, tree) : tree));
  await flush();
}
async function authTransition(newOwner: number, newScope: string) {
  owner = newOwner; scope = newScope;
  const held = deferred<any>(); nextAuth = held;
  let completion!: Promise<void>;
  await act(async () => { completion = outer.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('auth') }); });
  await flush();
  expect(text()).toContain('Confirme a sessão');
  expect(secret()).toBeUndefined();
  await act(async () => held.resolve({ id: newOwner, role: 'user' }));
  await completion; await flush();
}
async function scopeTransition(newScope: string) {
  const own = privateClient(); scope = newScope;
  const held = deferred<any>(); nextSession = held;
  let completion!: Promise<void>;
  await act(async () => { completion = own.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('sessao') }); });
  await flush();
  expect(text()).toContain('Nenhuma solicitação é exibida');
  expect(secret()).toBeUndefined();
  await act(async () => held.resolve({ ownerId: owner, sessionScope: newScope }));
  await completion; await flush();
}
function noPrivatePayloadInCaches() {
  const raw = JSON.stringify([...clients].map(c => ({
    queries: c.getQueryCache().getAll().map(q => ({ key: q.queryKey, data: q.state.data })),
    mutations: c.getMutationCache().getAll().map(m => m.state),
  })));
  expect(raw).not.toContain(token);
  expect(raw).not.toMatch(/Pessoa Ficticia|ficcao\d+@|00000-0000|emissaoChave/);
  expect(outer.getQueryCache().getAll().every(q => !JSON.stringify(q.queryKey).includes('autocadastro122'))).toBe(true);
}

beforeEach(() => {
  owner = A; scope = scopeA; operations = []; clients = new Set(); nextAuth = undefined; nextSession = undefined;
  host = formHost122();
  vi.stubGlobal('window', host.window); vi.stubGlobal('document', host.document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // The existing root config preserves JSX; support its classic transform too
  // without editing the application import, tsconfig or Vitest configuration.
  vi.stubGlobal('React', React);
  vi.stubGlobal('crypto', { randomUUID: vi.fn(() => key) });
  clipboard = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText: clipboard } });
  const mountClient = QueryClient.prototype.mount;
  vi.spyOn(QueryClient.prototype, 'mount').mockImplementation(function (this: QueryClient) {
    clients.add(this); return mountClient.call(this);
  });
  outer = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false }, mutations: { retry: false } } });
  invalidations = vi.spyOn(outer, 'invalidateQueries');
  execute = vi.fn(async (input: any) => {
    const pedido = input.pedido;
    if (pedido.acao === 'listar') return { ownerId: owner, status: 'links', links: [] };
    if (pedido.acao === 'pendentes') return { ownerId: owner, status: 'pending', offset: pedido.offset, total: 1, solicitacoes: [row(owner)] };
    if (pedido.acao === 'emitir') return { ownerId: owner, status: 'issued', link: link(pedido.chave), token };
    if (pedido.acao === 'decidir') return confirmed(pedido.intent.acao === 'aprovar' ? 'aprovado' : 'rejeitado');
    if (pedido.acao === 'recuperar') return { ownerId: owner, status: 'not_found' };
    throw new Error('Unexpected fixture operation');
  });
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
  try {
    if (root) await act(async () => root!.unmount());
    root = undefined;
    for (const client of clients) { await client.cancelQueries(); client.clear(); }
    await flush();
    expect(errors.mock.calls).toEqual([]); expect(warnings.mock.calls).toEqual([]);
  } finally { vi.restoreAllMocks(); vi.unstubAllGlobals(); }
});

describe('autocadastro122 — componente completo montado em React19, sem browser/rede/SQL', () => {
  it('fixa o componente completo atual, sem extração/reimplementação de funções', () => {
    expect(createHash('sha256').update(source).digest('hex')).toBe(SOURCE_SHA122);
    expect(React.version).toBe('19.2.1');
  });

  it.each([{ label: 'A→B', nextOwner: B, nextScope: scopeB }, { label: 'ABA', nextOwner: A, nextScope: scopeA }])(
    '$label destrói cache/mount e bloqueia emissão tardia da geração anterior', async ({ nextOwner, nextScope }) => {
      await mount(); expect(text()).toContain(row(A).nome);
      const own = privateClient(), late = deferred<any>();
      execute.mockImplementationOnce(() => late.promise);
      await click('Emitir link secreto');
      const old = last('emitir'); expect(old).toBeDefined();
      // ABA must confirm B first; a transient A→A revalidation must KEEP UUID.
      if (nextOwner === A) await authTransition(B, scopeB);
      await authTransition(nextOwner, nextScope);
      const fresh = privateClient();
      expect(fresh).not.toBe(own); expect(fresh).not.toBe(outer);
      expect(own.getQueryCache().getAll()).toHaveLength(0);
      expect(old.signal?.aborted).toBe(true);
      const count = operations.length;
      await act(async () => late.resolve({ ownerId: A, status: 'issued', link: link(), token }));
      await flush();
      expect(old.delivered).toBe(true);
      expect(operations).toHaveLength(count);
      expect(secret()).toBeUndefined(); expect(text()).not.toContain('Link emitido.');
      expect(text()).toContain(row(nextOwner).nome);
      if (nextOwner === B) expect(text()).not.toContain(row(A).nome);
      expect(mutations().filter(o => o !== old).slice(-2).every(o => o.input.sessionScope === nextScope)).toBe(true);
      expect(invalidations).not.toHaveBeenCalled(); noPrivatePayloadInCaches();
    });

  it('troca sessionScope com owner igual e não aceita resposta tardia nem owner estrangeiro', async () => {
    await mount();
    const late = deferred<any>(); execute.mockImplementationOnce(() => late.promise);
    await click('Emitir link secreto'); const old = last('emitir');
    await scopeTransition(scopeB);
    expect(old.signal?.aborted).toBe(true);
    await act(async () => late.resolve({ ownerId: A, status: 'issued', link: link(), token })); await flush();
    expect(secret()).toBeUndefined();
    expect(mutations().slice(-2).every(o => o.input.sessionScope === scopeB)).toBe(true);
    execute.mockResolvedValueOnce({ ownerId: B, status: 'issued', link: link(), token });
    await click('Emitir link secreto');
    expect(secret()).toBeUndefined(); expect(text()).not.toContain('Link emitido.');
    noPrivatePayloadInCaches();
  });

  it('StrictMode realmente reexecuta efeitos e o painel completo continua utilizável; unmount aborta tardios', async () => {
    await mount(true);
    expect(text()).toContain(row(A).nome);
    expect(props(button('Emitir link secreto')).disabled).toBe(false);
    // The same instance is mounted/unmounted/mounted by the StrictMode effect replay.
    const calls = (QueryClient.prototype.mount as any).mock.calls.length;
    expect(calls).toBeGreaterThan(2);
    const own = privateClient(), pending = deferred<any>(); execute.mockImplementationOnce(() => pending.promise);
    await click('Aprovar este cadastro'); await click('Confirmar somente esta ação');
    const old = last('decidir'); expect(old.input.pedido.intent.chave).toBe(key);
    await act(async () => root!.unmount()); root = undefined; await flush();
    expect(old.signal?.aborted).toBe(true); expect(own.getQueryCache().getAll()).toHaveLength(0);
    const count = operations.length;
    await act(async () => pending.resolve(confirmed('aprovado', A))); await flush();
    expect(text()).toBe(''); expect(invalidations).not.toHaveBeenCalled();
    expect(operations).toHaveLength(count); noPrivatePayloadInCaches();
  });

  it('unmount durante auth autoritativa não pode iniciar outra consulta de sessão depois do await', async () => {
    await mount();
    const held = deferred<any>(); nextAuth = held;
    await click('Emitir link secreto');
    const pendingAuth = operations.at(-1)!;
    expect(pendingAuth.path).toBe('auth.me');
    expect(last('emitir')).toBeUndefined();
    await act(async () => root!.unmount()); root = undefined;
    expect(pendingAuth.signal?.aborted).toBe(true);
    const count = operations.length;
    await act(async () => held.resolve({ id: A, role: 'user' })); await flush();
    // A hostile transport ignoring abort must not start sessao.query here.
    expect(operations).toHaveLength(count);
    expect(mutations().filter(o => o.input.pedido.acao === 'emitir')).toHaveLength(0);
    expect(text()).toBe(''); expect(invalidations).not.toHaveBeenCalled();
  });

  it('unmount durante sessão autoritativa não inicia mutação após o segundo await', async () => {
    await mount(); const held = deferred<any>(); nextSession = held;
    await click('Emitir link secreto'); const pendingSession = operations.at(-1)!;
    expect(pendingSession.path).toBe('autocadastro122.sessao'); expect(last('emitir')).toBeUndefined();
    await act(async () => root!.unmount()); root = undefined;
    expect(pendingSession.signal?.aborted).toBe(true); const count = operations.length;
    await act(async () => held.resolve({ ownerId: A, sessionScope: scopeA })); await flush();
    expect(operations).toHaveLength(count); expect(text()).toBe('');
    expect(mutations().filter(o => o.input.pedido.acao === 'emitir')).toHaveLength(0);
    expect(invalidations).not.toHaveBeenCalled();
  });

  it('atualização interrompida por owner de resposta divergente não consulta pendentes em seguida', async () => {
    await mount(); await manualRecover();
    const before = operations.length;
    execute.mockResolvedValueOnce({ ownerId: B, status: 'links', links: [] });
    await click('Atualizar painel');
    const started = operations.slice(before);
    expect(started.filter(o => o.path === 'autocadastro122.executar').map(o => o.input.pedido)).toEqual([{ acao: 'listar' }]);
    expect(started.filter(o => o.path === 'auth.me')).toHaveLength(2);
    expect(text()).toContain(key); expect(secret()).toBeUndefined();
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    noPrivatePayloadInCaches();
  });

  it('unmount durante listagem não inicia consulta de pendentes nem conferência após resposta tardia', async () => {
    await mount(); const held = deferred<any>(); execute.mockImplementationOnce(() => held.promise);
    await click('Atualizar painel'); const old = last('listar');
    await act(async () => root!.unmount()); root = undefined;
    expect(old.signal?.aborted).toBe(true); const count = operations.length;
    await act(async () => held.resolve({ ownerId: A, status: 'links', links: [] })); await flush();
    expect(operations).toHaveLength(count); expect(text()).toBe('');
    expect(invalidations).not.toHaveBeenCalled(); noPrivatePayloadInCaches();
  });

  it('B01: revalidação revoga auth imperativa pendente sem perder UUID nem iniciar sessão tardia', async () => {
    await mount(); const held = deferred<any>(); nextAuth = held;
    await click('Emitir link secreto'); const old = operations.at(-1)!;
    expect(old.path).toBe('auth.me'); expect(last('emitir')).toBeUndefined();
    await authTransition(A, scopeA);
    expect(old.signal?.aborted).toBe(true); expect(text()).toContain(key);
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    const count = operations.length;
    await act(async () => held.resolve({ id: A, role: 'user' })); await flush();
    expect(operations).toHaveLength(count); expect(last('emitir')).toBeUndefined();
    await click('Consultar resultado da mesma UUID');
    expect(last('recuperar').input.pedido).toEqual({ acao: 'recuperar', chave: key, tipo: 'emissao' });
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1); noPrivatePayloadInCaches();
  });

  it.each(['auth', 'sessao'] as const)('B01: %s em conferência/erro oculta dados e conserva UUID na mesma sessão', async boundary => {
    await mount();
    execute.mockRejectedValueOnce(new Error('Resposta ficticia perdida'));
    await click('Emitir link secreto');
    const original = last('emitir').input;
    const held = deferred<any>();
    const queryClient = boundary === 'auth' ? outer : privateClient();
    if (boundary === 'auth') nextAuth = held; else nextSession = held;
    let completion!: Promise<void>;
    await act(async () => { completion = queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes(boundary) }); });
    await flush();
    expect(text()).not.toContain(row(A).nome); expect(text()).not.toContain(row(A).email);
    expect(secret()).toBeUndefined(); expect(text()).not.toContain(key);
    expect(descendants(host.container).filter(n => n.nodeName === 'BUTTON')).toHaveLength(1);
    const count = operations.length;
    await act(async () => held.reject(new Error('Revalidação ficticia indisponivel')));
    await completion; await flush();
    expect(operations).toHaveLength(count); expect(text()).not.toContain(row(A).nome);
    expect(secret()).toBeUndefined();
    await click(boundary === 'auth' ? 'Conferir sessão' : 'Conferir autorização');
    expect(text()).toContain(key); expect(text()).toContain(row(A).nome);
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    await click('Consultar resultado da mesma UUID');
    expect(last('recuperar').input).toEqual({ sessionScope: scopeA, pedido: { acao: 'recuperar', chave: original.pedido.chave, tipo: 'emissao' } });
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1); noPrivatePayloadInCaches();
  });

  it('B01: refetch durante emissão pendente aborta a geração sem perder UUID ou publicar segredo tardio', async () => {
    await mount(); const late = deferred<any>(); execute.mockImplementationOnce(() => late.promise);
    await click('Emitir link secreto'); const old = last('emitir');
    await authTransition(A, scopeA);
    expect(old.signal?.aborted).toBe(true); expect(text()).toContain(key);
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    const count = operations.length;
    await act(async () => late.resolve({ ownerId: A, status: 'issued', link: link(), token })); await flush();
    expect(operations).toHaveLength(count); expect(secret()).toBeUndefined();
    expect(text()).toContain(key); expect(text()).not.toContain('Link emitido.');
    execute.mockResolvedValueOnce({ ownerId: A, status: 'issued', link: link() });
    await click('Consultar resultado da mesma UUID');
    expect(last('recuperar').input.pedido.chave).toBe(key);
    expect(secret()).toBeUndefined(); expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
    noPrivatePayloadInCaches();
  });

  it('B01: falha autoritativa posterior à emissão retém UUID através do refetch automático', async () => {
    await mount(); const held = deferred<any>();
    execute.mockImplementationOnce(async () => { nextAuth = held; return { ownerId: A, status: 'issued', link: link(), token }; });
    await click('Emitir link secreto');
    expect(operations.at(-1)?.path).toBe('auth.me');
    await act(async () => held.reject(new Error('Autoridade temporariamente indisponivel'))); await flush();
    expect(text()).toContain(key); expect(secret()).toBeUndefined();
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    await click('Consultar resultado da mesma UUID');
    expect(last('recuperar').input.pedido).toEqual({ acao: 'recuperar', chave: key, tipo: 'emissao' });
    expect(mutations().filter(o => o.input.pedido.acao === 'emitir')).toHaveLength(1);
    noPrivatePayloadInCaches();
  });

  it('B01: decisão incerta sobrevive à mesma sessão com payload original mínimo e reenvio exato', async () => {
    await mount(); await click('Aprovar este cadastro');
    execute.mockRejectedValueOnce(new Error('Decisão ficticia sem resposta'));
    await click('Confirmar somente esta ação'); const original = last('decidir').input;
    await authTransition(A, scopeA); await scopeTransition(scopeA);
    expect(text()).toContain(key); expect(props(button('Emitir link secreto')).disabled).toBe(true);
    await click('Reenviar exatamente a mesma decisão');
    expect(last('decidir').input).toEqual(original);
    expect(invalidations).toHaveBeenCalledTimes(1); expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
    noPrivatePayloadInCaches();
  });

  it('B02: recuperação manual de emissão retém UUID em not_found/erro e depois recupera conclusão tardia', async () => {
    await mount(); await manualRecover();
    expect(text()).toContain(key); expect(text()).toContain('Isso não confirma cancelamento');
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    execute.mockRejectedValueOnce(new Error('Consulta ficticia indisponivel'));
    await click('Consultar resultado da mesma UUID');
    expect(text()).toContain(key); expect(props(button('Emitir link secreto')).disabled).toBe(true);
    await authTransition(A, scopeA);
    expect(text()).toContain(key); expect(props(button('Emitir link secreto')).disabled).toBe(true);
    execute.mockResolvedValueOnce({ ownerId: A, status: 'issued', link: link() });
    await click('Consultar resultado da mesma UUID');
    expect(secret()).toBeUndefined(); expect(text()).toContain('segredo não é recuperável');
    expect(mutations().filter(o => o.input.pedido.acao === 'recuperar').every(o => o.input.pedido.chave === key)).toBe(true);
    expect(mutations().filter(o => o.input.pedido.acao === 'emitir')).toHaveLength(0);
    expect(crypto.randomUUID).not.toHaveBeenCalled(); noPrivatePayloadInCaches();
  });

  it('B02: decisão manual sem payload original só consulta, mesmo após revalidação e erro', async () => {
    await mount(); await manualRecover('decisao');
    expect(text()).toContain(key); expect(text()).not.toContain('Reenviar exatamente a mesma decisão');
    await scopeTransition(scopeA);
    execute.mockRejectedValueOnce(new Error('Consulta ficticia indisponivel'));
    await click('Consultar resultado da mesma UUID');
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    expect(text()).not.toContain('Reenviar exatamente a mesma decisão');
    execute.mockResolvedValueOnce(confirmed()); await click('Consultar resultado da mesma UUID');
    expect(invalidations).toHaveBeenCalledTimes(1);
    expect(mutations().filter(o => o.input.pedido.acao === 'recuperar').every(o => JSON.stringify(o.input.pedido) === JSON.stringify({ acao: 'recuperar', chave: key, tipo: 'decisao' }))).toBe(true);
    expect(mutations().filter(o => ['decidir', 'emitir'].includes(o.input.pedido.acao))).toHaveLength(0);
    expect(crypto.randomUUID).not.toHaveBeenCalled(); noPrivatePayloadInCaches();
  });

  it.each(['owner', 'scope', 'unmount'] as const)('intenção retida é definitivamente esquecida após %s confirmado e não ressurge em ABA', async fence => {
    await mount(); await manualRecover(); expect(text()).toContain(key);
    if (fence === 'owner') { await authTransition(B, scopeB); await authTransition(A, scopeA); }
    else if (fence === 'scope') { await scopeTransition(scopeB); await scopeTransition(scopeA); }
    else { await act(async () => root!.unmount()); root = undefined; await mount(); }
    expect(text()).not.toContain(key); expect(props(button('Emitir link secreto')).disabled).toBe(false);
    expect(text()).not.toContain('Consultar resultado da mesma UUID');
    expect(crypto.randomUUID).not.toHaveBeenCalled(); noPrivatePayloadInCaches();
  });

  it('emissão incerta conserva UUID, consulta a intenção original e não reminta segredo recuperado', async () => {
    await mount();
    execute.mockRejectedValueOnce(new Error('Resposta ficticia perdida'));
    await click('Emitir link secreto');
    const original = last('emitir').input;
    expect(text()).toContain(key); expect(text()).toContain('Operação sem confirmação');
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    await click('Consultar resultado da mesma UUID');
    expect(last('recuperar').input).toEqual({ sessionScope: scopeA, pedido: { acao: 'recuperar', chave: original.pedido.chave, tipo: 'emissao' } });
    expect(text()).toContain('Isso não confirma cancelamento');
    expect(props(button('Emitir link secreto')).disabled).toBe(true);
    execute.mockResolvedValueOnce({ ownerId: A, status: 'issued', link: link(original.pedido.chave) });
    await click('Consultar resultado da mesma UUID');
    expect(secret()).toBeUndefined(); expect(text()).toContain('segredo não é recuperável');
    expect(mutations().filter(o => o.input.pedido.acao === 'emitir')).toHaveLength(1);
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1); expect(clipboard).not.toHaveBeenCalled();
    noPrivatePayloadInCaches();
  });

  it('decisão incerta consulta/reenvia exatamente o original e só aprovação confirmada invalida clientes', async () => {
    await mount(); await click('Aprovar este cadastro');
    expect(text()).toContain(row(A).nome); expect(text()).toContain(row(A).email);
    execute.mockRejectedValueOnce(new Error('Timeout ficticio'));
    await click('Confirmar somente esta ação'); const original = last('decidir').input;
    expect(original.pedido.intent).toEqual({ chave: key, solicitacaoId: rowId, acao: 'aprovar' });
    await click('Consultar resultado da mesma UUID');
    expect(last('recuperar').input.pedido).toEqual({ acao: 'recuperar', chave: key, tipo: 'decisao' });
    expect(invalidations).not.toHaveBeenCalled();
    await click('Reenviar exatamente a mesma decisão');
    expect(last('decidir').input).toEqual(original);
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Cliente aprovado. Nenhuma dívida ou pagamento foi criado.');
    expect(invalidations).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(invalidations.mock.calls)).toContain('clientes');
    expect(text()).not.toContain(row(A).nome); noPrivatePayloadInCaches();
  });

  it('rejeição confirmada não invalida clientes; aprovação tardia após mudança autoritativa não publica/invalida', async () => {
    await mount(); await click('Rejeitar esta solicitação'); await click('Confirmar somente esta ação');
    expect(text()).toContain('Solicitação rejeitada'); expect(invalidations).not.toHaveBeenCalled();
    await click('Atualizar painel');
    const late = deferred<any>(); execute.mockImplementationOnce(() => late.promise);
    await click('Aprovar este cadastro'); await click('Confirmar somente esta ação');
    // Cookie/session changed elsewhere, without a hook refetch yet: the post-await
    // imperative auth/session checks must fence the still-mounted A component.
    owner = B; scope = scopeB;
    await act(async () => late.resolve(confirmed('aprovado', A))); await flush();
    expect(invalidations).not.toHaveBeenCalled();
    expect(text()).not.toContain('Cliente aprovado.');
    expect(text()).not.toContain(row(A).nome); expect(secret()).toBeUndefined();
    noPrivatePayloadInCaches();
  });

  it.each(['owner', 'scope', 'unmount'] as const)('clipboard pendente não publica sucesso/falha depois de %s', async fence => {
    await mount(); await click('Emitir link secreto');
    expect(secret()).toBe(`https://first-party.example.invalid/api/autocadastro122/form#t=${token}`);
    const late = deferred<void>(); clipboard.mockReturnValueOnce(late.promise);
    await click('Copiar link'); expect(clipboard).toHaveBeenCalledTimes(1);
    expect(clipboard).toHaveBeenCalledWith(`https://first-party.example.invalid/api/autocadastro122/form#t=${token}`);
    if (fence === 'owner') await authTransition(B, scopeB);
    else if (fence === 'scope') await scopeTransition(scopeB);
    else { await act(async () => root!.unmount()); root = undefined; }
    await act(async () => {
      if (fence === 'scope') late.reject(new Error('Clipboard ficticio indisponivel'));
      else late.resolve();
    }); await flush();
    expect(secret()).toBeUndefined(); expect(text()).not.toMatch(/Link copiado|Cópia indisponível/);
    expect(invalidations).not.toHaveBeenCalled(); noPrivatePayloadInCaches();
  });
});
