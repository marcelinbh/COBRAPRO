import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { QueryClient, QueryObserver } from '@tanstack/react-query';

const h = vi.hoisted(() => ({
  current: null as any,
  authHook: null as any,
  authQuery: vi.fn(), authFetch: vi.fn(), origemQuery: vi.fn(), contasQuery: vi.fn(),
  origem: {} as any, origemRefetch: vi.fn(), success: vi.fn(), toast: vi.fn(),
  prospectQuote: vi.fn(), prospectReceive: vi.fn(), prospectReconcile: vi.fn(),
  renewalAvailable: vi.fn(), renewalQuote: vi.fn(), renewalPost: vi.fn(),
  legacyQuote: vi.fn(), legacyPost: vi.fn(),
  broadcast: vi.fn(), broadcastPost: vi.fn(),
}));

// Mesmo harness sem DOM de recebimentoValidado.ui.test.ts. Os componentes,
// handlers, refs e effects são reais; primitivas visuais e transportes são inertes.
vi.mock('react', async importOriginal => {
  const actual = await importOriginal<typeof React>();
  const changed = (old: any[] | undefined, next: any[] | undefined) =>
    !old || !next || old.length !== next.length || next.some((v, i) => !Object.is(v, old[i]));
  return {
    ...actual,
    useState: (initial: any) => {
      const r = h.current, i = r.cursor++;
      if (!(i in r.values)) r.values[i] = typeof initial === 'function' ? initial() : initial;
      return [r.values[i], (next: any) => {
        r.values[i] = typeof next === 'function' ? next(r.values[i]) : next;
        r.dirty = true;
      }];
    },
    useRef: (initial: any) => {
      const r = h.current, i = r.cursor++;
      return r.values[i] ?? (r.values[i] = { current: initial });
    },
    useMemo: (fn: any, deps: any[]) => {
      const r = h.current, i = r.cursor++;
      if (changed(r.deps[i], deps)) { r.values[i] = fn(); r.deps[i] = deps; }
      return r.values[i];
    },
    useEffect: (fn: any, deps?: any[]) => {
      const r = h.current, i = r.cursor++;
      if (changed(r.deps[i], deps)) {
        r.effects.push(() => { r.cleanups[i]?.(); r.cleanups[i] = fn(); });
        r.deps[i] = deps;
      }
    },
  };
});
vi.mock('@/components/ui/button', () => ({ Button: 'button' }));
vi.mock('@/components/ui/input', () => ({ Input: 'input' }));
vi.mock('@/components/ui/dialog', () => ({
  Dialog: 'dialog', DialogContent: 'div', DialogHeader: 'header', DialogTitle: 'h2',
}));
vi.mock('sonner', () => ({ toast: { success: h.toast, error: h.toast } }));
// Famílias fora do escopo: não executá-las nem substituir os três alvos reais.
vi.mock('./EmprestimoMultimodalOperacoes', () => ({
  EmprestimoMultimodalReceber: () => null, EmprestimoMultimodalRenovar: () => null,
}));
vi.mock('./MultaManualOperacoes', () => ({
  MultaManualReceber: () => null, MultaManualRenovar: () => null,
}));
vi.mock('@trpc/client', async importOriginal => ({
  ...await importOriginal<any>(),
  httpBatchLink: vi.fn(() => ({})),
  createTRPCProxyClient: () => ({
    emprestimosProspectivos: {
      cotar: { query: h.prospectQuote }, receber: { mutate: h.prospectReceive },
      reconciliar: { mutate: h.prospectReconcile },
    },
    renovacaoProspectiva: {
      disponibilidade: { query: h.renewalAvailable }, cotar: { query: h.renewalQuote },
      renovar: { mutate: h.renewalPost },
    },
    recebimentosLegados: { cotar: { query: h.legacyQuote }, receber: { mutate: h.legacyPost } },
  }),
}));
vi.mock('@/lib/trpc', () => ({
  trpc: {
    auth: { me: { useQuery: (...args: any[]) => {
      // Preservar inclusive a aridade: useQuery() registra [], não opções inventadas.
      h.authQuery(...args);
      return h.authHook(...args);
    } } },
    recebimentosLegados: { origem: { useQuery: (input: any, options: any) => {
      h.origemQuery(input, options);
      return { data: h.origem, isError: false, isLoading: false, isFetching: false, refetch: h.origemRefetch };
    } } },
    caixa: { contas: { useQuery: (input: any, options: any) => {
      h.contasQuery(input, options);
      return { data: [{ id: 3, nome: 'Conta sintética', ativo: true }], isError: false, isLoading: false, isFetching: false };
    } } },
  },
}));

import { EmprestimoSeguroReceber } from './EmprestimoSeguroReceber';
import { EmprestimoSeguroRenovar } from './EmprestimoSeguroRenovar';
import { ParcelaLegadaReceber } from './ParcelaLegadaReceber';
import { RecebimentoValidado } from './RecebimentoValidado';
import { chaveIntencao } from './EmprestimoSeguroRpc';

class MemoryUI {
  values: any[] = []; deps: any[] = []; cleanups: any[] = []; effects: any[] = [];
  cursor = 0; dirty = true; mounted = true; tree: any;
  constructor(public component: any, public props: any) { mountedUIs.push(this); }
  render() {
    if (!this.mounted) throw new Error('Render após unmount');
    let passes = 0;
    do {
      this.dirty = false; this.cursor = 0; h.current = this;
      try { this.tree = this.component(this.props); }
      finally { h.current = null; }
      this.effects.splice(0).forEach(f => f());
      if (++passes > 30) throw new Error('Loop de render');
    } while (this.dirty);
    return this;
  }
  async flush() {
    for (let i = 0; i < 20; i++) {
      await Promise.resolve();
      if (this.dirty && this.mounted) this.render();
    }
    return this;
  }
  unmount() {
    if (!this.mounted) return;
    this.mounted = false; this.cleanups.forEach(f => f?.()); this.dirty = false;
  }
  nodes(type?: any) {
    const list: any[] = [];
    const walk = (node: any) => {
      if (!node) return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (typeof node !== 'object') return;
      if (!type || node.type === type) list.push(node);
      walk(node.props?.children);
    };
    walk(this.tree); return list;
  }
  text(node: any = this.tree): string {
    if (node == null || typeof node === 'boolean') return '';
    if (Array.isArray(node)) return node.map(n => this.text(n)).join(' ');
    return typeof node === 'object' ? this.text(node.props?.children) : String(node);
  }
  click(fragment: string) {
    const node = this.nodes('button').find(n => this.text(n).includes(fragment));
    if (!node || node.props.disabled) throw new Error(`Botão indisponível: ${fragment}\n${this.text()}`);
    node.props.onClick({ stopPropagation() {} }); this.render();
  }
  selectAccount() {
    const node = this.nodes('select')[0];
    if (!node) throw new Error('Seleção explícita de conta ausente');
    node.props.onChange({ target: { value: '3' } }); this.render();
  }
}

// Chave compartilhada sintética, no formato da query auth.me; não é uma prova
// da serialização interna tRPC. A prova é das opções emitidas pelos componentes
// e do lifecycle REAL QueryObserver (subscribe/unsubscribe, cache, refetch).
const AUTH_KEY = [['auth', 'me'], { type: 'query' }] as const;
class AuthObservers {
  client = new QueryClient({ defaultOptions: { queries: {
    retry: false, gcTime: Infinity, staleTime: 0,
    // Não definir refetchOnMount aqui: TanStack deve usar seu default real
    // quando a fonte ainda chama useQuery() sem o segundo argumento.
  } } });
  byUI = new Map<MemoryUI, QueryObserver<any, any, any, any, any>>();
  constructor() {
    this.client.mount();
    this.client.setQueryData(AUTH_KEY, { id: 901 }, { updatedAt: Date.now() - 60_000 });
  }
  useQuery = (_input?: unknown, sourceOptions?: Record<string, unknown>) => {
    const ui: MemoryUI = h.current, slot = ui.cursor++;
    const options: any = {
      // Copiar as opções DA CHAMADA REAL, sem acrescentar a correção em teste.
      ...sourceOptions,
      queryKey: AUTH_KEY,
      queryFn: () => h.authFetch(),
    };
    let observer: QueryObserver<any, any, any, any, any> = ui.values[slot];
    if (!observer) {
      observer = new QueryObserver(this.client, options);
      ui.values[slot] = observer; this.byUI.set(ui, observer);
      const unsubscribe = observer.subscribe(() => { if (ui.mounted) ui.dirty = true; });
      ui.cleanups[slot] = unsubscribe;
    } else {
      observer.setOptions(options, { listeners: false });
    }
    return observer.getCurrentResult();
  };
  observer(ui: MemoryUI) {
    const observer = this.byUI.get(ui);
    if (!observer) throw new Error('Componente real não chamou auth.me.useQuery');
    return observer;
  }
  stale() { return this.client.getQueryCache().find({ queryKey: AUTH_KEY, exact: true })!.isStaleByTime(0); }
  dispose() { this.client.unmount(); this.client.clear(); }
}

const targets = [EmprestimoSeguroReceber, EmprestimoSeguroRenovar, ParcelaLegadaReceber].map(component => ({
  component,
  name: component.name,
  trilho: component === ParcelaLegadaReceber ? 'legado' : 'prospectivo',
}));
type Target = typeof targets[number];
const financialCalls = () => [
  h.prospectQuote, h.prospectReceive, h.prospectReconcile,
  h.renewalAvailable, h.renewalQuote, h.renewalPost, h.legacyQuote, h.legacyPost,
];
const props = () => ({ contratoId: 1, parcelaId: 2, contaCaixaId: 3, origemUserId: 901, onSuccess: h.success });
const origem = (target: Target, userId = 901) => ({ userId, contratoId: 1, parcelaId: 2, trilho: target.trilho, status: 'pendente' });
let mountedUIs: MemoryUI[], auth: AuthObservers;
let storage: any, local: any, network: any, randomUUID: any;

beforeEach(() => {
  vi.clearAllMocks(); mountedUIs = []; h.current = null;
  h.authFetch.mockResolvedValue({ id: 901 }); h.origemRefetch.mockResolvedValue(undefined);
  storage = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn(), clear: vi.fn() };
  local = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn(), clear: vi.fn() };
  network = vi.fn(() => { throw new Error('Rede proibida no teste de sessão77'); });
  randomUUID = vi.fn(() => { throw new Error('UUID novo proibido no teste de sessão77'); });
  vi.stubGlobal('React', React); vi.stubGlobal('fetch', network);
  vi.stubGlobal('sessionStorage', storage); vi.stubGlobal('localStorage', local);
  vi.stubGlobal('window', { sessionStorage: storage, localStorage: local });
  vi.stubGlobal('crypto', { randomUUID });
  h.broadcast.mockImplementation(() => ({ postMessage: h.broadcastPost, close: vi.fn() }));
  vi.stubGlobal('BroadcastChannel', h.broadcast);
  // O relógio visual da renovação é inerte; sem timers reais nem fake timers
  // interferindo no mecanismo de notificação do TanStack.
  vi.stubGlobal('setInterval', vi.fn(() => 77)); vi.stubGlobal('clearInterval', vi.fn());
  auth = new AuthObservers(); h.authHook = auth.useQuery;
});
afterEach(() => {
  try {
    [...mountedUIs].reverse().forEach(ui => ui.unmount()); auth.dispose();
    expect(network).not.toHaveBeenCalled(); expect(randomUUID).not.toHaveBeenCalled();
    financialCalls().forEach(call => expect(call).not.toHaveBeenCalled());
    expect(storage.setItem).not.toHaveBeenCalled(); expect(storage.removeItem).not.toHaveBeenCalled(); expect(storage.clear).not.toHaveBeenCalled();
    Object.values(local).forEach(call => expect(call).not.toHaveBeenCalled());
    expect(h.broadcast).not.toHaveBeenCalled(); expect(h.broadcastPost).not.toHaveBeenCalled();
    expect(h.toast).not.toHaveBeenCalled();
  } finally { h.current = null; h.authHook = null; vi.unstubAllGlobals(); }
});

function assertRealAuthCalls(start: number, target: Target) {
  const calls = h.authQuery.mock.calls.slice(start);
  expect(calls.length, `${target.name}: auth.me real deve ser chamada`).toBeGreaterThan(0);
  for (const call of calls) {
    expect(call, `${target.name}: argumentos reais de trpc.auth.me.useQuery`).toEqual([
      undefined, { refetchOnMount: false },
    ]);
  }
}
function openOwner(target: Target) {
  h.origem = origem(target);
  // Protocolo já existente: o owner foi validado pela página e não revalida ao
  // remontar. Não mudar o default de RecebimentoValidado nem fontes de APP.
  const owner = new MemoryUI(RecebimentoValidado, {
    contratoId: 1, parcelaId: 2, onSuccess: h.success,
    permitirRenovacao: true, revalidarSessaoAoMontar: false,
  }).render();
  owner.click('Receber / conferir');
  if (target.trilho === 'legado') owner.selectAccount();
  expect(owner.nodes(target.component)).toHaveLength(1);
  return owner;
}
function mountActualChild(owner: MemoryUI, target: Target) {
  const node = owner.nodes(target.component)[0];
  if (!node) throw new Error(`Owner não montou ${target.name}`);
  const start = h.authQuery.mock.calls.length;
  const ui = new MemoryUI(node.type, node.props).render();
  return { node, ui, start };
}
function assertNoFinancialChildren(owner: MemoryUI) {
  targets.forEach(target => expect(owner.nodes(target.component)).toHaveLength(0));
}
function expectedStorageKey(target: Target, userId: number) {
  if (target.component === EmprestimoSeguroReceber) return chaveIntencao(userId, 'receber', 2);
  if (target.component === EmprestimoSeguroRenovar) return `cobrapro:renovacao:v1:${userId}:1:2`;
  return `cobrapro:legado:v1:${userId}:1:2`;
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

// RED nas três fontes originais: a chamada capturada é [], e a montagem de um
// observer com auth.me stale inicia queryFn e isFetching no owner. GREEN esperado
// somente com useQuery(undefined, { refetchOnMount: false }) em cada alvo.
describe('sessão77 — opções reais, não regex nem opções reconstruídas no assert', () => {
  it.each(targets)('$name emite apenas refetchOnMount:false na chamada real auth.me', target => {
    const ui = new MemoryUI(target.component, props()).render();
    assertRealAuthCalls(0, target);
    expect(auth.observer(ui).options.refetchOnMount).toBe(false);
    expect(auth.observer(ui).getCurrentResult().isFetching).toBe(false);
    expect(h.authFetch).not.toHaveBeenCalled();
  });
});

describe('sessão77 — causa de refetch-on-mount com TanStack real e owner real', () => {
  it.each(targets)('$name monta/remonta auth stale sem request nem desmontagem circular do owner', target => {
    const owner = openOwner(target);
    expect(auth.stale()).toBe(true);
    expect(h.authFetch).not.toHaveBeenCalled();
    for (let mount = 0; mount < 3; mount++) {
      const child = mountActualChild(owner, target);
      // Verificar antes de resolver microtasks: a fonte original já dispara
      // authFetch durante subscribe(), tornando o resultado do owner fetching.
      expect(h.authFetch, `${target.name}: subscribe não deve revalidar auth.me`).not.toHaveBeenCalled();
      expect(auth.observer(owner).getCurrentResult().isFetching).toBe(false);
      expect(auth.observer(child.ui).getCurrentResult().data).toMatchObject({ id: 901 });
      assertRealAuthCalls(child.start, target);
      owner.render(); expect(owner.nodes(target.component)).toHaveLength(1);
      expect(auth.stale()).toBe(true); // Não obter GREEN artificial por staleTime infinito.
      child.ui.unmount();
    }
    expect(storage.getItem).toHaveBeenCalled();
    expect(storage.getItem.mock.calls.every(([key]: any[]) => key === expectedStorageKey(target, 901))).toBe(true);
    expect(h.success).not.toHaveBeenCalled(); expect(h.origemRefetch).not.toHaveBeenCalled();
  });
});

const externalActions = [
  { name: 'invalidateQueries externo', run: (owner: MemoryUI) => {
    void owner;
    return auth.client.invalidateQueries({ queryKey: AUTH_KEY, exact: true });
  } },
  { name: 'refetch explícito do owner', run: (owner: MemoryUI) => auth.observer(owner).refetch() },
];
describe.each(targets)('sessão77 — $name conserva revalidação externa e identidade', target => {
  it.each(externalActions)('$name ainda revalida auth.me e barra callback de A na sessão B', async action => {
    const owner = openOwner(target), child = mountActualChild(owner, target);
    expect(h.authFetch).not.toHaveBeenCalled(); assertRealAuthCalls(child.start, target);
    const oldCallback = child.node.props.onSuccess;
    const reply = deferred<{ id: number }>(); h.authFetch.mockReturnValueOnce(reply.promise);
    const pending = action.run(owner);
    expect(h.authFetch).toHaveBeenCalledOnce();
    expect(auth.observer(owner).getCurrentResult().isFetching).toBe(true);
    owner.render(); assertNoFinancialChildren(owner);
    expect(h.origemQuery.mock.lastCall).toEqual([
      { contratoId: 1, parcelaId: 2, escopoUserId: 0 }, { enabled: false, retry: false, staleTime: 0 },
    ]);
    oldCallback();
    expect(h.success).not.toHaveBeenCalled(); expect(h.origemRefetch).not.toHaveBeenCalled();
    // MemoryUI não é reconciler React: espelhar explicitamente o unmount que
    // o JSX do owner acabou de exigir, preservando cleanups reais do filho.
    child.ui.unmount();
    reply.resolve({ id: 902 }); await pending; await owner.flush();
    expect(auth.observer(owner).getCurrentResult()).toMatchObject({ data: { id: 902 }, isFetching: false });
    assertNoFinancialChildren(owner);
    owner.click('Receber / conferir');
    // Origem em cache de A não é aceita como origem de B.
    assertNoFinancialChildren(owner);
    expect(owner.text()).toContain('Não foi possível comprovar a origem nesta sessão');
    h.origem = origem(target, 902); owner.render();
    if (target.trilho === 'legado') owner.selectAccount();
    expect(h.origemQuery.mock.lastCall[0].escopoUserId).toBe(902);
    const next = mountActualChild(owner, target);
    expect(next.node.key).not.toBe(child.node.key);
    if (target.component === EmprestimoSeguroRenovar) expect(next.node.props.origemUserId).toBe(902);
    assertRealAuthCalls(next.start, target);
    expect(auth.observer(next.ui).getCurrentResult().data).toMatchObject({ id: 902 });
    expect(h.authFetch).toHaveBeenCalledOnce(); // Montar B não causa outra revalidação.
    expect(storage.getItem.mock.calls.every(([key]: any[]) =>
      key === expectedStorageKey(target, 901) || key === expectedStorageKey(target, 902))).toBe(true);
    expect(storage.getItem).toHaveBeenLastCalledWith(expectedStorageKey(target, 902));
    oldCallback();
    expect(h.success).not.toHaveBeenCalled(); expect(h.origemRefetch).not.toHaveBeenCalled();
    // Callback atual é o protocolo real do owner, não um POST simulado.
    next.node.props.onSuccess();
    expect(h.success).toHaveBeenCalledOnce(); expect(h.origemRefetch).toHaveBeenCalledOnce();
  });
});

describe('sessão77 — callbacks permanecem ligados à geração do owner', () => {
  it.each(targets)('$name não reutiliza callback antigo após A→B→A, mas aceita callback atual', target => {
    const owner = openOwner(target), child = mountActualChild(owner, target);
    expect(h.authFetch).not.toHaveBeenCalled(); assertRealAuthCalls(child.start, target);
    const oldCallback = child.node.props.onSuccess;
    auth.client.setQueryData(AUTH_KEY, { id: 902 }); owner.render();
    assertNoFinancialChildren(owner); child.ui.unmount();
    auth.client.setQueryData(AUTH_KEY, { id: 901 }); owner.render();
    assertNoFinancialChildren(owner);
    owner.click('Receber / conferir');
    if (target.trilho === 'legado') owner.selectAccount();
    const current = mountActualChild(owner, target);
    assertRealAuthCalls(current.start, target);
    oldCallback();
    expect(h.success).not.toHaveBeenCalled(); expect(h.origemRefetch).not.toHaveBeenCalled();
    current.node.props.onSuccess();
    expect(h.success).toHaveBeenCalledOnce(); expect(h.origemRefetch).toHaveBeenCalledOnce();
    expect(h.authFetch).not.toHaveBeenCalled();
  });
});
