// @vitest-environment node
/** FASE1/78: especificação RED persistente. Não importa o APP, routers, db ou ENV.
 * Corpos TSX reais + Hooks/ReactTree existentes; NÃO é renderer React/DOM.
 * O SDK tRPC/TanStack é real; toda requisição usa fetch de memória, GET apenas.
 * Nenhuma condição por versão, skip, fallback ou normalização para esconder o bug.
 */
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTRPCUntypedClient, httpBatchLink, httpLink, splitLink, TRPCClientError } from '@trpc/client';
import { initTRPC, TRPCError } from '@trpc/server';
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { QueryClient, QueryObserver, hashKey } from '@tanstack/react-query';
import superjson from 'superjson';
import { z } from 'zod';
import { Hooks, ReactTree, compile, deferred, nodes, source, text, treeNodes } from './r1BoundaryHarness';
import { idContratoAcao62 } from './acoesListaEmprestimo62';
import { shouldIsolateReadOnlyQuery } from './readOnlyTransport';
import { availabilityRead71Paths, createAvailabilityRead71Fetch, isAvailabilityRead71Path } from './availabilityRead71';

const page = () => source('pages/EmprestimoDetalhes.tsx');
const SCOPE_A = 'a'.repeat(64), SCOPE_B = 'b'.repeat(64);
const HISTORY = 'contratos.historico', SESSION = 'contratos.historicoSessao';
const MARK_A = 'LEGADO-OWNER-A-NAO-EXIBIR-EM-B';
const MESSAGE = 'Registros legados de alterações; até 100 registros recentes. Esta lista pode não incluir operações dos fluxos atuais e não substitui a confirmação financeira por operação.';
const own = (ownerId = 17, sessionScope = SCOPE_A) => ({ ownerId, sessionScope });
const row = (descricao = MARK_A) => ({ id: 91, tipo: 'edicao_contrato', descricao, valorAnterior: 'LEGADO-123,45', valorNovo: null, createdAt: '2026-01-02T12:00:00Z' });
const envelope = (itens: any[] = [], ownerId = 17, sessionScope = SCOPE_A, contratoId = 31) => ({ ownerId, sessionScope, contratoId, itens });
function snapshot(data: any, flags: Record<string, any> = {}) {
  const s: any = { data, error: null, isPending: false, isLoading: false, isError: false, isFetching: false, fetchStatus: 'idle', status: 'success', isSuccess: true, ...flags };
  if (s.isError) { s.status = 'error'; s.isSuccess = false; s.error ??= new Error('Falha sintética de leitura'); }
  else if (s.isPending) { s.status = 'pending'; s.isSuccess = false; }
  return s;
}
const forbidden = vi.fn((..._args: any[]): never => { throw new Error('Fronteira78 proibida: rede/browser/storage/writer/invalidation financeira'); });
const blocked = () => new Proxy(forbidden, { get: () => forbidden });
beforeEach(() => {
  forbidden.mockClear();
  for (const key of ['fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'window', 'document']) vi.stubGlobal(key, blocked());
});
afterEach(() => { expect(forbidden).not.toHaveBeenCalled(); vi.unstubAllGlobals(); });
async function microtasks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }
async function bounded<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Deadline da fixture de memória78')), 1500); })]); }
  finally { clearTimeout(timer); }
}

type QueryCall = { path: string; input: any; options: any };
/** Query snapshots are injected, not the component/guard/handler under test.
 * All local declarations are transpiled; no future module import can break collection.
 * UI kit/icons and unrelated financial children are inert element types, never invoked.
 * Actual local function children (including a future split of HistoricoAba) are invoked.
 */
function ui(root: 'HistoricoAba' | 'EmprestimoDetalhes' = 'HistoricoAba') {
  const ast = page();
  const states: Record<string, any> = {
    'auth.me': snapshot({ id: 17 }), [SESSION]: snapshot(own()), [HISTORY]: snapshot(undefined),
    'contratos.obterDetalhes': snapshot({ id: 31, userId: 17, user_id: 17, ownerId: 17, clienteNome: MARK_A, modalidade: 'Legado', todasParcelas: [], parcelasComAtraso: [], status: 'ativo', statusObrigacao: 'ativo', totalReceber: '123.45' }),
    'configuracoes.get': snapshot(undefined),
  };
  const refetchWork: Record<string, () => Promise<any>> = {};
  const actions: QueryCall[] = [];
  let calls: QueryCall[] = [], active!: Hooks, props: any = { contratoId: 31 }, route: any = '31', closed = false;
  const instances = new Map<string, { hooks: Hooks; fn: any }>();
  const allowed = new Set(Object.keys(states));
  function record(path: string, input: any, options: any) { return { path, input, options: options ?? {} }; }
  function query(path: string, input: any, options: any) {
    // Observer79 montado, mas nenhuma leitura da prova é autorizada neste harness78.
    if (path === 'recebimentosLegados.comprovante') {
      if (options?.enabled !== false) return forbidden(path);
      calls.push(record(path, input, options));
      return { ...snapshot(undefined), refetch: () => forbidden(path) };
    }
    if (!allowed.has(path)) return forbidden(path);
    const call = record(path, input, options); calls.push(call);
    const result = states[path];
    return { ...result, refetch: () => {
      actions.push(call);
      return refetchWork[path]?.() ?? Promise.resolve({ ...states[path] });
    } };
  }
  function namespace(parts: string[] = []): any {
    return new Proxy({}, { get(_target, key: string) {
      if (key === 'useQuery') return (input: any, options: any) => query(parts.join('.'), input, options);
      if (key === 'query') return (input: any) => {
        const path = parts.join('.');
        if (![HISTORY, SESSION, 'auth.me', 'contratos.obterDetalhes'].includes(path)) return forbidden(path);
        const call = record(path, input, {}); actions.push(call);
        return (refetchWork[path]?.() ?? Promise.resolve(states[path])).then(s => { if (s.isError) throw s.error; return s.data; });
      };
      if (key === 'useUtils') return () => namespace();
      if (key === 'client') return namespace();
      if (['useMutation', 'mutation', 'mutate', 'mutateAsync', 'invalidate', 'setData', 'fetch'].includes(key)) return forbidden;
      if (key === 'then') return undefined;
      return namespace([...parts, key]);
    } });
  }
  const useState = (v: any) => active.useState(v), useRef = (v: any) => active.useRef(v);
  const useMemo = (fn: any, deps: any[]) => active.useMemo(fn, deps), useEffect = (fn: any, deps: any[]) => active.useEffect(fn, deps);
  const useCallback = (fn: any, deps: any[]) => useMemo(() => fn, deps);
  const react = { ...ReactTree, useState, useRef, useMemo, useEffect, useCallback };
  const tags = ['ObservacaoDisponibilidade109', 'Button', 'Badge', 'Alert', 'AlertTitle', 'AlertDescription', 'MessageCircle', 'AlertTriangle', 'Trash2', 'FileText', 'Send', 'ArrowLeft', 'Download', 'Loader2', 'History', 'Clock', 'DeleteEmprestimoDialog', 'OperacoesObrigacao51', 'Comprovantes35Ro', 'ManutencaoSucessor53', 'RecebimentoValidado', 'ManutencaoJuros48', 'ManutencaoCalendario', 'MultaManualAplicar'];
  const bindings: Record<string, any> = {
    React: react, useState, useRef, useMemo, useEffect, useCallback, hashKey, z,
    int32_51: z.number().int().positive().max(2147483647), hash51: z.string().regex(/^[0-9a-f]{64}$/), idContratoAcao62,
    trpc: namespace(), useTranslation: () => ({ t: (key: string) => key }), useParams: () => ({ id: route }),
    useLocation: () => ['/emprestimos/' + route, forbidden], toast: blocked(),
    // Only presentation dependencies of the parent; no writer or journal binding.
    useAcoesListaEmprestimo62: () => undefined,
    useComprovantes35Ro: () => ({ parcelas: [], parcelaId: null, pagina: null, ordinal: 1, selecionada: null, busy: false, habilitada: false, erro: null, buscar: forbidden, gerar: forbidden, selecionar: forbidden, filtrar: forbidden, prepararProxima: forbidden }),
    contagensParcelas51: () => ({ pagas: 0, canceladas: 0, arquivadas: 0 }), statusContrato51: (s: any) => s.status,
    badgeContrato: () => ({ variant: 'outline', label: 'Legado' }), badgeParcela: () => ({ variant: 'outline', label: 'Legado' }),
    referenciaMonetaria51: (s: any) => String(s ?? 'Não confirmado'), REFERENCIA51: 'Referência legada',
    formatarMoeda: (s: any) => String(s ?? ''), formatarData: (s: any) => String(s ?? ''),
    arquivada51: (s: any) => !!s.arquivada, statusParcela51: (s: any) => s.status, rotaReparcelamentoAtual: forbidden,
    ...Object.fromEntries(tags.map(tag => [tag, tag])),
  };
  const body = ast.statements.filter(s => !ts.isImportDeclaration(s) && !ts.isExportDeclaration(s) && !ts.isExportAssignment(s))
    .map(s => s.getText(ast).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
  const real = compile(body + '\nreturn { HistoricoAba, EmprestimoDetalhes, useLeituraHistorico78, useHistoricoConsulta78, consultaPronta78, fichaPropria78 };', bindings);
  // R78-1: só a montagem do antigo root de apresentação passa pelo executor real.
  // As snapshots continuam injetadas; nenhuma guarda/controlador é substituída.
  function HistoricoRoot78({ contratoId }: { contratoId: number }) {
    const leitura = real.useLeituraHistorico78(idContratoAcao62(contratoId) ?? 0);
    const ficha = states['contratos.obterDetalhes'];
    const fichaPronta = real.consultaPronta78(ficha) && ficha.data !== null &&
      real.fichaPropria78(ficha.data, leitura.ownerId, contratoId);
    const historico = real.useHistoricoConsulta78(contratoId, leitura, true, fichaPronta);
    return ReactTree.createElement(real.HistoricoAba, { contratoId, leitura, ...historico });
  }
  function invoke(fn: any, input: any, key: string, used: Set<string>): any {
    let instance = instances.get(key);
    if (!instance || instance.fn !== fn) { instance?.hooks.unmount(); instance = { hooks: new Hooks(), fn }; instances.set(key, instance); }
    used.add(key); const previous = active; active = instance.hooks;
    try { return expand(instance.hooks.render(fn, input), key, used); } finally { active = previous; }
  }
  function expand(n: any, path: string, used: Set<string>): any {
    if (Array.isArray(n)) return n.map((child, index) => expand(child, path + '/' + (child?.key ?? index), used));
    if (!n || typeof n !== 'object' || !n.props) return n;
    if (typeof n.type === 'function') return invoke(n.type, n.props, path + '/' + n.type.name + ':' + (n.key ?? ''), used);
    return { ...n, props: { ...n.props, children: expand(n.props.children, path + '/children', used) } };
  }
  return {
    states, refetchWork, actions,
    setProps(next: any) { props = next; }, setRoute(next: any) { route = next; },
    render(effects = true): any {
      if (closed) throw new Error('Fixture desmontada');
      let result: any;
      for (let pass = 0; pass < (effects ? 3 : 1); pass++) {
        calls = []; const used = new Set<string>(); result = invoke(root === 'HistoricoAba' ? HistoricoRoot78 : real[root], props, 'root', used);
        if (effects) {
          for (const [key, instance] of instances) if (!used.has(key)) { instance.hooks.unmount(); instances.delete(key); }
          for (const instance of instances.values()) instance.hooks.flush();
        }
      }
      return result;
    },
    call(path: string) { const c = calls.filter(c => c.path === path).at(-1); expect(c, `Corpo real deve chamar ${path}`).toBeDefined(); return c!; },
    enabled(path: string) { return calls.filter(c => c.path === path && c.options.enabled !== false); },
    unmount() { for (const instance of instances.values()) instance.hooks.unmount(); instances.clear(); closed = true; },
    remount() { for (const instance of instances.values()) instance.hooks.unmount(); instances.clear(); closed = false; },
  };
}
function noEmpty(t: any) { expect(text(t)).not.toContain('emprestimos.noHistory'); expect(text(t)).not.toContain('futureActionsWillAppear'); }
function alertRetry(t: any, label = /Tentar novamente/i) {
  expect(treeNodes(t, n => n.props?.role === 'alert').length).toBeGreaterThan(0);
  const buttons = treeNodes(t, n => ['Button', 'button'].includes(n.type) && label.test(text(n)));
  expect(buttons).toHaveLength(1); expect(buttons[0].props.onClick).toBeTypeOf('function'); noEmpty(t);
  return buttons[0].props.onClick;
}
function options78(call: QueryCall) {
  expect(call.options).toMatchObject({ retry: false, staleTime: 0, gcTime: 0, trpc: { abortOnUnmount: true } });
  expect(call.options.initialData).toBeUndefined(); expect(call.options.placeholderData).toBeUndefined();
  expect(call.options.keepPreviousData).not.toBe(true);
  expect(call.options.queryKeyHashFn).toBeTypeOf('function');
  return call.options;
}
function keyFor(c: QueryCall) { return [c.path.split('.'), { ...(c.input === undefined ? {} : { input: c.input }), type: 'query' }]; }
function scopedHash(c: QueryCall) { return options78(c).queryKeyHashFn(keyFor(c)); }

describe('Histórico78: corpo real e estados fechados, não DOM', () => {
  it('RED inequívoco: data undefined + erro exige role alert e retry, nunca vazio', () => {
    const f = ui(); f.states[HISTORY] = snapshot(undefined, { isError: true });
    try { alertRetry(f.render()); } finally { f.unmount(); }
  });
  it('erro prevalece sobre array legado stale: não exibe texto nem valor de A', () => {
    const f = ui(); f.states[HISTORY] = snapshot([row()], { isError: true });
    try { const t = f.render(); alertRetry(t); expect(text(t)).not.toContain(MARK_A); expect(text(t)).not.toContain('LEGADO-123,45'); } finally { f.unmount(); }
  });
  it.each([
    ['undefined sem isLoading', undefined, {}], ['pending/disabled', undefined, { isPending: true }],
    ['paused', undefined, { isPending: true, fetchStatus: 'paused' }], ['loading', undefined, { isLoading: true }],
    ['refetch com dados antigos', [row()], { isFetching: true, fetchStatus: 'fetching' }],
    ['paused com dados antigos', [row()], { fetchStatus: 'paused' }],
  ])('%s não é sucesso vazio nem dado visível', (_name, data, flags) => {
    const f = ui(); f.states[HISTORY] = snapshot(data, flags);
    try { const t = f.render(); noEmpty(t); expect(text(t)).not.toContain(MARK_A); expect(treeNodes(t, n => n.props?.role === 'status').length).toBeGreaterThan(0); } finally { f.unmount(); }
  });
  it('somente envelope próprio success [] produz vazio e mensagem honesta', () => {
    const f = ui(); f.states[HISTORY] = snapshot(envelope());
    try { const t = f.render(); expect(text(t)).toContain('emprestimos.noHistory'); expect(text(t)).toContain(MESSAGE); expect(text(t)).not.toContain('futureActionsWillAppear'); } finally { f.unmount(); }
  });
  it('envelope próprio com itens mantém referência textual, não inventa financeiro e informa limite', () => {
    const f = ui(); f.states[HISTORY] = snapshot(envelope([row('ALTERACAO-LEGADA-PROPRIA')]));
    try { const t = f.render(); noEmpty(t); expect(text(t)).toContain('ALTERACAO-LEGADA-PROPRIA'); expect(text(t)).toContain('LEGADO-123,45'); expect(text(t)).toContain(MESSAGE); } finally { f.unmount(); }
  });
  it.each([
    ['array legado sem echo', []], ['null', null], ['objeto incompleto', {}],
    ['owner divergente', envelope([row()], 28)], ['sessão divergente', envelope([row()], 17, SCOPE_B)],
    ['contrato divergente', envelope([row()], 17, SCOPE_A, 32)],
  ])('success inválido %s não autoriza vazio/dados', (_name, data) => {
    const f = ui(); f.states[HISTORY] = snapshot(data);
    try { const t = f.render(); noEmpty(t); expect(text(t)).not.toContain(MARK_A); expect(treeNodes(t, n => n.props?.role === 'alert').length).toBeGreaterThan(0); } finally { f.unmount(); }
  });
  it.each([
    ['auth ausente', 'auth.me', snapshot(null)], ['auth erro stale', 'auth.me', snapshot({ id: 17 }, { isError: true })],
    ['auth pending', 'auth.me', snapshot({ id: 17 }, { isPending: true })], ['auth refetch', 'auth.me', snapshot({ id: 17 }, { isFetching: true })],
    ['sessão undefined', SESSION, snapshot(undefined)], ['sessão owner alheio', SESSION, snapshot(own(28))],
    ['sessão erro stale', SESSION, snapshot(own(), { isError: true })], ['sessão pending', SESSION, snapshot(own(), { isPending: true })],
    ['sessão refetch', SESSION, snapshot(own(), { isFetching: true })], ['sessão paused', SESSION, snapshot(own(), { fetchStatus: 'paused' })],
  ])('%s fecha histórico mesmo havendo cache antigo', (_name, path, state) => {
    const f = ui(); f.states[path] = state; f.states[HISTORY] = snapshot([row()]);
    try { const t = f.render(); noEmpty(t); expect(text(t)).not.toContain(MARK_A); expect(f.enabled(HISTORY)).toHaveLength(0); } finally { f.unmount(); }
  });
  it('auth local preserva refetchOnMount false; sessão própria é fresca e escopada', () => {
    const f = ui();
    try {
      f.render(); expect(f.call('auth.me').options.refetchOnMount).toBe(false);
      const s = f.call(SESSION); expect(s.input).toBeUndefined(); options78(s);
      expect(s.options.refetchOnMount).toBe('always'); expect(s.options.refetchOnWindowFocus).toBe(true);
      const h = f.call(HISTORY); expect(h.input).toEqual({ contratoId: 31, ownerId: 17, sessionScope: SCOPE_A }); options78(h);
    } finally { f.unmount(); }
  });
  it('epoch estável no mount, distinto em A→B e A→sem sessão→A/ABA e remount', () => {
    const f = ui();
    try {
      f.render(); const a = scopedHash(f.call(SESSION)); const ha = scopedHash(f.call(HISTORY));
      f.render(); expect(scopedHash(f.call(SESSION))).toBe(a); expect(scopedHash(f.call(HISTORY))).toBe(ha);
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B)); f.render();
      const b = scopedHash(f.call(SESSION)); expect(b).not.toBe(a); expect(scopedHash(f.call(HISTORY))).not.toBe(ha);
      f.states['auth.me'] = snapshot(null); f.render(); expect(f.enabled(HISTORY)).toHaveLength(0);
      f.states['auth.me'] = snapshot({ id: 17 }); f.states[SESSION] = snapshot(own()); f.render();
      const aba = scopedHash(f.call(SESSION)); expect(aba).not.toBe(a); expect(aba).not.toBe(b);
      expect(scopedHash(f.call(HISTORY))).not.toBe(ha);
      f.remount(); f.render(); expect(scopedHash(f.call(SESSION))).not.toBe(aba);
    } finally { f.unmount(); }
  });
  it('sessão desaparece e retorna com mesmo owner/escopo: histórico não reutiliza geração A', () => {
    const f = ui();
    try {
      f.states[HISTORY] = snapshot(envelope([row()])); f.render(); const ha = scopedHash(f.call(HISTORY));
      f.states[SESSION] = snapshot(null); const absent = f.render(); noEmpty(absent); expect(text(absent)).not.toContain(MARK_A); expect(f.enabled(HISTORY)).toHaveLength(0);
      f.states[SESSION] = snapshot(own()); f.render(); expect(scopedHash(f.call(HISTORY))).not.toBe(ha);
    } finally { f.unmount(); }
  });
  it('A→B recusa envelope tardio de A; B só mostra o seu envelope', () => {
    const f = ui();
    try {
      f.states[HISTORY] = snapshot(envelope([row()])); expect(text(f.render())).toContain(MARK_A);
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B));
      const t = f.render(); noEmpty(t); expect(text(t)).not.toContain(MARK_A);
      expect(f.call(HISTORY).input).toEqual({ contratoId: 31, ownerId: 28, sessionScope: SCOPE_B });
      f.states[HISTORY] = snapshot(envelope([row('LEGADO-PROPRIO-B')], 28, SCOPE_B)); expect(text(f.render())).toContain('LEGADO-PROPRIO-B');
    } finally { f.unmount(); }
  });
  it('retry atual revalida auth → sessão → histórico, somente query e alvo estrito', async () => {
    const f = ui(); f.states[HISTORY] = snapshot(undefined, { isError: true });
    try {
      const retry = alertRetry(f.render()); await bounded(Promise.resolve(retry())); await microtasks();
      expect(f.actions.map(c => c.path)).toEqual(['auth.me', SESSION, HISTORY]);
      expect(f.actions.at(-1)?.input).toEqual({ contratoId: 31, ownerId: 17, sessionScope: SCOPE_A });
    } finally { f.unmount(); }
  });
  it.each(['auth-erro', 'sessao-erro', 'sessao-owner-alheio'])('retry interrompe em %s sem reconsultar histórico', async mode => {
    const f = ui(); f.states[HISTORY] = snapshot(undefined, { isError: true });
    f.refetchWork['auth.me'] = async () => mode === 'auth-erro' ? snapshot({ id: 17 }, { isError: true }) : snapshot({ id: 17 });
    f.refetchWork[SESSION] = async () => mode === 'sessao-erro' ? snapshot(own(), { isError: true }) : snapshot(own(28));
    try { const retry = alertRetry(f.render()); await bounded(Promise.resolve(retry())); await microtasks(); expect(f.actions.filter(c => c.path === HISTORY)).toHaveLength(0); expect(f.actions.map(c => c.path)).toEqual(mode === 'auth-erro' ? ['auth.me'] : ['auth.me', SESSION]); } finally { f.unmount(); }
  });
  it('dois cliques durante retry pendente não duplicam consultas', async () => {
    const f = ui(), wait = deferred<any>(); f.states[HISTORY] = snapshot(undefined, { isError: true }); f.refetchWork['auth.me'] = () => wait.promise;
    try {
      const retry = alertRetry(f.render()), first = Promise.resolve(retry()), second = Promise.resolve(retry()); await microtasks();
      expect(f.actions.map(c => c.path)).toEqual(['auth.me']); wait.resolve(snapshot({ id: 17 })); await bounded(Promise.all([first, second]));
      expect(f.actions.map(c => c.path)).toEqual(['auth.me', SESSION, HISTORY]);
    } finally { wait.resolve(snapshot(null)); f.unmount(); }
  });
  it('callback antigo é inerte já no render de B, antes do cleanup', async () => {
    const f = ui(); f.states[HISTORY] = snapshot(undefined, { isError: true });
    try {
      const retryA = alertRetry(f.render()); f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B));
      f.render(false); await bounded(Promise.resolve(retryA())); expect(f.actions).toHaveLength(0);
    } finally { f.unmount(); }
  });
  it('retry tardio de A após B→A/ABA não reconsulta a geração nova', async () => {
    const f = ui(), wait = deferred<any>(); f.states[HISTORY] = snapshot(undefined, { isError: true }); f.refetchWork['auth.me'] = () => wait.promise;
    try {
      const retryA = alertRetry(f.render()), work = Promise.resolve(retryA()); await microtasks();
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B)); f.render();
      f.states['auth.me'] = snapshot({ id: 17 }); f.states[SESSION] = snapshot(own()); f.render();
      wait.resolve(snapshot({ id: 17 })); await bounded(work); expect(f.actions.map(c => c.path)).toEqual(['auth.me']);
    } finally { wait.resolve(snapshot(null)); f.unmount(); }
  });
  it('desmontagem durante auth do retry cancela adoção e chamadas seguintes', async () => {
    const f = ui(), wait = deferred<any>(); f.states[HISTORY] = snapshot(undefined, { isError: true }); f.refetchWork['auth.me'] = () => wait.promise;
    try {
      const retry = alertRetry(f.render()), work = Promise.resolve(retry()); await microtasks(); f.unmount();
      wait.resolve(snapshot({ id: 17 })); await bounded(work); expect(f.actions.map(c => c.path)).toEqual(['auth.me']);
      await bounded(Promise.resolve(retry())); expect(f.actions.map(c => c.path)).toEqual(['auth.me']);
    } finally { wait.resolve(snapshot(null)); f.unmount(); }
  });
});

describe('Ficha-pai real: ID canônico e cache não adotado em aba histórico', () => {
  it('parser da ficha reutiliza idContratoAcao62, não parseInt', () => {
    const ast = page();
    const ids = nodes(ast, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'emprestimoId') as ts.VariableDeclaration[];
    expect(ids).toHaveLength(1); expect(ids[0].initializer?.getText(ast)).toContain('idContratoAcao62(');
    expect(ids[0].initializer?.getText(ast)).not.toContain('parseInt');
  });
  it.each(['31x', '01', '31.0', '3e1', '+31', ' 31', '31\n', '2147483648', '31?ownerId=28'])('rota %j não dispara reader nem monta histórico', id => {
    const f = ui('EmprestimoDetalhes'); f.setRoute(id);
    try { const t = f.render(); expect(f.enabled('contratos.obterDetalhes')).toHaveLength(0); expect(f.enabled(HISTORY)).toHaveLength(0); expect(text(t)).not.toContain(MARK_A); } finally { f.unmount(); }
  });
  it('ficha cached de A não aparece ao abrir histórico durante revalidação de B', () => {
    const f = ui('EmprestimoDetalhes');
    try {
      const initial = f.render(); const tab = treeNodes(initial, n => n.type === 'button' && /Histórico/.test(text(n)))[0];
      expect(tab).toBeDefined(); tab.props.onClick();
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B));
      f.states['contratos.obterDetalhes'] = snapshot(f.states['contratos.obterDetalhes'].data, { isFetching: true });
      const t = f.render(); expect(text(t)).not.toContain(MARK_A); expect(f.enabled(HISTORY)).toHaveLength(0);
    } finally { f.unmount(); }
  });
});

/** Uses the APP's real client link configuration, extracted as AST argument.
 * The synthetic router below validates transport only, NOT the APP endpoint/DB.
 */
function memoryTransport() {
  const endpoint = 'https://historico78.memory.invalid/api/trpc';
  const seen: { path: string; method: string; batch: string | null }[] = [];
  const slowStarted = deferred<void>(), release = deferred<void>(), fifoStarted = deferred<void>(), fifoRelease = deferred<void>();
  let errorCode: 'UNAUTHORIZED' | 'CONFLICT' | 'PRECONDITION_FAILED' | 'INTERNAL_SERVER_ERROR' | undefined;
  const t = initTRPC.context<{ owner: number | null }>().create({ transformer: superjson });
  const protectedRead = t.procedure.use(({ ctx, next }) => {
    if (ctx.owner === null) throw new TRPCError({ code: 'UNAUTHORIZED' }); return next({ ctx: { owner: ctx.owner } });
  });
  const fail = () => { if (errorCode) throw new TRPCError({ code: errorCode, message: 'Leitura sintética indisponível' }); };
  const schema = z.object({ contratoId: z.number().int().positive().max(2147483647), ownerId: z.number().int().positive().max(2147483647), sessionScope: z.string().regex(/^[0-9a-f]{64}$/) }).strict();
  const router = t.router({
    auth: t.router({ me: protectedRead.query(({ ctx }) => ({ id: ctx.owner })) }),
    contratos: t.router({
      historicoSessao: protectedRead.input(z.void()).query(({ ctx }) => { fail(); return own(ctx.owner); }),
      historico: protectedRead.input(schema).query(({ input, ctx }) => { fail(); if (input.ownerId !== ctx.owner || input.sessionScope !== SCOPE_A) throw new TRPCError({ code: 'CONFLICT' }); return envelope([], ctx.owner, SCOPE_A, input.contratoId); }),
    }),
    caixa: t.router({ contas: protectedRead.query(async () => { slowStarted.resolve(); await release.promise; return ['LEITURA-SINTETICA']; }) }),
    contasPagar: t.router({ capacidadesCancelamentoPendente: protectedRead.query(async () => { fifoStarted.resolve(); await fifoRelease.promise; return { synthetic: true }; }) }),
  });
  const fetchMemory: typeof fetch = async (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const u = new URL(request ? request.url : String(input)); const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    if (u.origin !== new URL(endpoint).origin || method !== 'GET') return forbidden(u.href, method);
    expect(init?.credentials).toBe('include'); expect(init?.body).toBeUndefined();
    seen.push({ path: u.pathname.slice('/api/trpc/'.length), method, batch: u.searchParams.get('batch') });
    return fetchRequestHandler({ endpoint: '/api/trpc', req: new Request(u, init), router, createContext: () => ({ owner: 17 }) });
  };
  const ast = source('main.tsx');
  const declaration = nodes(ast, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'trpcClient')[0] as ts.VariableDeclaration | undefined;
  expect(declaration?.initializer && ts.isCallExpression(declaration.initializer)).toBe(true);
  const argument = (declaration!.initializer as ts.CallExpression).arguments[0].getText(ast);
  const availabilityFetch = createAvailabilityRead71Fetch(fetchMemory, endpoint);
  const configuration = compile('return (' + argument + ');', {
    httpBatchLink: (o: any) => httpBatchLink({ ...o, url: endpoint }), httpLink: (o: any) => httpLink({ ...o, url: endpoint }),
    splitLink, superjson, shouldIsolateReadOnlyQuery, availabilityFetch, globalThis: { fetch: fetchMemory },
  });
  const client = createTRPCUntypedClient(configuration);
  return { client, seen, slowStarted, release, fifoStarted, fifoRelease, setError(code: typeof errorCode) { errorCode = code; } };
}
describe('Histórico78: allowlist literal e tRPC real, fetch de memória GET somente', () => {
  it.each([HISTORY, SESSION])('RED literal query %s isolada, nunca mutation/subscription', path => {
    expect(shouldIsolateReadOnlyQuery({ type: 'query', path })).toBe(true);
    expect(shouldIsolateReadOnlyQuery({ type: 'mutation', path })).toBe(false);
    expect(shouldIsolateReadOnlyQuery({ type: 'subscription', path })).toBe(false);
    expect(isAvailabilityRead71Path(path)).toBe(false); expect([...availabilityRead71Paths]).not.toContain(path);
  });
  it.each(['contratos.historico.extra', 'contratos.historicoSessao.extra', 'x.contratos.historico', 'contratos.Historico', 'contratos.historicoSessao ', 'contratos.historico,contratos.historicoSessao', 'obrigacoes51.executar'])('near match %s não amplia allowlist', path => {
    expect(shouldIsolateReadOnlyQuery({ type: 'query', path })).toBe(false);
  });
  it('sessão/histórico GET individuais independem de batch pendente e FIFO71 pendente', async () => {
    const f = memoryTransport();
    const slow = f.client.query('caixa.contas'); const fifo = f.client.query(availabilityRead71Paths[0]);
    try {
      await bounded(Promise.all([f.slowStarted.promise, f.fifoStarted.promise]));
      expect(await bounded(f.client.query(SESSION))).toEqual(own());
      expect(await bounded(f.client.query(HISTORY, { contratoId: 31, ...own() }))).toEqual(envelope());
      for (const path of [SESSION, HISTORY]) expect(f.seen.filter(c => c.path === path)).toEqual([{ path, method: 'GET', batch: null }]);
      expect(f.seen.every(c => c.method === 'GET')).toBe(true);
    } finally { f.release.resolve(); f.fifoRelease.resolve(); await bounded(Promise.allSettled([slow, fifo])); }
  });
  it.each([
    ['UNAUTHORIZED', 401], ['CONFLICT', 409], ['PRECONDITION_FAILED', 412], ['INTERNAL_SERVER_ERROR', 500],
  ] as const)('SDK real preserva %s/%i como erro, nunca itens vazios', async (code, status) => {
    const f = memoryTransport(); f.setError(code);
    for (const path of [SESSION, HISTORY]) {
      let error: any; try { await bounded(f.client.query(path, path === HISTORY ? { contratoId: 31, ...own() } : undefined)); } catch (e) { error = e; }
      expect(error).toBeInstanceOf(TRPCClientError); expect(error.data).toMatchObject({ code, httpStatus: status });
      expect(f.seen.filter(c => c.path === path)).toEqual([{ path, method: 'GET', batch: null }]);
    }
    expect(f.seen.every(c => c.method === 'GET')).toBe(true);
  });
});

describe('TanStack real usando opções capturadas do corpo real', () => {
  it('mount fresco não adota cache de sessão A; retirar observer aborta, B e ABA têm hashes novos', async () => {
    const f = ui(), client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const work = deferred<any>(); let signal: AbortSignal | undefined, stop: (() => void) | undefined;
    try {
      f.render(); const a = f.call(SESSION), aHash = scopedHash(a);
      client.setQueryData(keyFor(a), own()); // cache compartilhado não escopado preexistente
      const observer = new QueryObserver(client, { ...options78(a), queryKey: keyFor(a), queryFn: (ctx: any) => { signal = ctx.signal; return work.promise; } });
      stop = observer.subscribe(() => undefined); await microtasks();
      expect(observer.getCurrentResult().data).toBeUndefined(); expect(observer.getCurrentResult().isPending).toBe(true);
      expect(signal).toBeDefined(); stop(); stop = undefined; await microtasks(); expect(signal!.aborted).toBe(true);
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B)); f.render();
      const b = f.call(SESSION); expect(scopedHash(b)).not.toBe(aHash);
      const bObserver = new QueryObserver(client, { ...options78(b), enabled: false, queryKey: keyFor(b), queryFn: async () => own(28, SCOPE_B) });
      expect(bObserver.getCurrentResult().data).toBeUndefined(); bObserver.destroy();
      f.states['auth.me'] = snapshot(null); f.render(); f.states['auth.me'] = snapshot({ id: 17 }); f.states[SESSION] = snapshot(own()); f.render();
      const aba = f.call(SESSION); expect(scopedHash(aba)).not.toBe(aHash); expect(scopedHash(aba)).not.toBe(scopedHash(b));
      work.resolve(own()); await microtasks();
      expect(client.getQueryCache().getAll().find(q => q.queryHash === aHash)?.state.data).toBeUndefined();
    } finally { stop?.(); work.resolve(own()); client.clear(); f.unmount(); }
  });
  it('ficha-pai ganha escopo local: observer de B não recebe ficha A do cache compartilhado', () => {
    const f = ui('EmprestimoDetalhes'), client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    try {
      f.render(); const a = f.call('contratos.obterDetalhes'), aHash = scopedHash(a);
      client.setQueryData(keyFor(a), f.states['contratos.obterDetalhes'].data);
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B)); f.render();
      const b = f.call('contratos.obterDetalhes'); expect(scopedHash(b)).not.toBe(aHash);
      const observer = new QueryObserver(client, { ...options78(b), enabled: false, queryKey: keyFor(b), queryFn: async () => ({ id: 31 }) });
      expect(observer.getCurrentResult().data).toBeUndefined(); observer.destroy();
    } finally { client.clear(); f.unmount(); }
  });
  it('observer + tRPC reais conservam data junto a erro de refetch: UI não pode tratá-la como vazio', async () => {
    const f = ui(), transport = memoryTransport(), client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    let stop: (() => void) | undefined;
    try {
      f.render(); const call = f.call(HISTORY);
      const observer = new QueryObserver(client, {
        ...options78(call), enabled: false, queryKey: keyFor(call),
        queryFn: ({ signal }: any) => transport.client.query(HISTORY, call.input, { signal }),
      });
      stop = observer.subscribe(() => undefined);
      const success = await bounded(observer.refetch()); expect(success.data).toEqual(envelope());
      transport.setError('INTERNAL_SERVER_ERROR'); const error = await bounded(observer.refetch());
      expect(error.isError).toBe(true); expect(error.data).toEqual(envelope());
      f.states[HISTORY] = error; alertRetry(f.render());
      expect(transport.seen.filter(c => c.path === HISTORY)).toEqual([
        { path: HISTORY, method: 'GET', batch: null }, { path: HISTORY, method: 'GET', batch: null },
      ]);
    } finally { stop?.(); client.clear(); f.unmount(); }
  });
});

/** R78-1 somente: composição do pai/filho real no harness Hooks/ReactTree,
 * não DOM. A fixture publica fetching no snapshot compartilhado ANTES do await;
 * nenhum guard, executor, controlador ou componente do APP é substituído.
 */
describe('R78-1 somente: retry do Histórico na composição real de EmprestimoDetalhes', () => {
  const FICHA_STALE = 'R78-1-FICHA-PII-STALE-A';
  const HISTORICO_STALE = 'R78-1-HISTORICO-PII-STALE-A';
  const HISTORICO_FRESH = 'R78-1-HISTORICO-FRESH-A';

  function composicao78() {
    const f = ui('EmprestimoDetalhes');
    const authWait = deferred<any>(), sessionWait = deferred<any>(), historyWait = deferred<any>();
    f.states['contratos.obterDetalhes'] = snapshot({ ...f.states['contratos.obterDetalhes'].data, clienteNome: FICHA_STALE });
    f.states[HISTORY] = snapshot(envelope([row(HISTORICO_STALE)]), {
      isError: true, error: new Error('R78-1: falha sintética da leitura de histórico em memória'),
    });
    f.refetchWork['auth.me'] = async () => {
      // O pai e o filho observam esta MESMA entrada, inclusive durante o await.
      f.states['auth.me'] = snapshot(f.states['auth.me'].data, { isFetching: true, fetchStatus: 'fetching' });
      const fresh = await authWait.promise;
      f.states['auth.me'] = fresh;
      return fresh;
    };
    f.refetchWork[SESSION] = async () => {
      f.states[SESSION] = snapshot(f.states[SESSION].data, { isFetching: true, fetchStatus: 'fetching' });
      const fresh = await sessionWait.promise;
      f.states[SESSION] = fresh;
      return fresh;
    };
    f.refetchWork[HISTORY] = async () => {
      f.states[HISTORY] = snapshot(f.states[HISTORY].data, { isFetching: true, fetchStatus: 'fetching' });
      const fresh = await historyWait.promise;
      // Só o trabalho da refetch publica o envelope fresco, após a resposta.
      f.states[HISTORY] = fresh;
      return fresh;
    };
    try {
      const ficha = f.render();
      expect(text(ficha)).toContain(FICHA_STALE);
      const tabs = treeNodes(ficha, n => ['Button', 'button'].includes(n.type) && /Histórico/.test(text(n)));
      expect(tabs).toHaveLength(1);
      expect(tabs[0].props.onClick).toBeTypeOf('function');
      tabs[0].props.onClick(); // Abre a aba pela UI real, nunca por slots/props artificiais.
      const aberto = f.render(), retry = alertRetry(aberto);
      expect(text(aberto)).not.toContain(HISTORICO_STALE);
      expect(text(aberto)).not.toContain('LEGADO-123,45');
      expect(f.actions).toHaveLength(0);
      return {
        f, retry, authWait, sessionWait, historyWait,
        async dispose(...works: Promise<any>[]) {
          f.unmount();
          authWait.resolve(snapshot(null)); sessionWait.resolve(snapshot(null)); historyWait.resolve(snapshot(null));
          await bounded(Promise.allSettled(works));
        },
      };
    } catch (error) {
      f.unmount();
      authWait.resolve(snapshot(null)); sessionWait.resolve(snapshot(null)); historyWait.resolve(snapshot(null));
      throw error;
    }
  }

  function chamadas78(f: ReturnType<typeof ui>, paths: string[]) {
    expect(f.actions.map(c => c.path)).toEqual(paths);
    expect(f.actions.filter(c => c.path === 'contratos.obterDetalhes')).toHaveLength(0);
    expect(forbidden).not.toHaveBeenCalled(); // Writers/invalidation/rede continuam na barreira antiga.
    for (const call of f.actions) {
      if (call.path === 'auth.me' || call.path === SESSION) expect(call.input).toBeUndefined();
      if (call.path === HISTORY) expect(call.input).toEqual({ contratoId: 31, ownerId: 17, sessionScope: SCOPE_A });
    }
  }

  function ocultoDuranteRetry78(t: any) {
    noEmpty(t);
    expect(treeNodes(t, n => n.props?.role === 'status').length).toBeGreaterThan(0);
    expect(text(t)).not.toContain(FICHA_STALE);
    expect(text(t)).not.toContain(HISTORICO_STALE);
    expect(text(t)).not.toContain(HISTORICO_FRESH);
    expect(text(t)).not.toContain('LEGADO-123,45');
    expect(treeNodes(t, n => ['Button', 'button'].includes(n.type) && /Histórico/.test(text(n)))).toHaveLength(0);
  }

  it('R78-1 RED: fetching compartilhado oculta a ficha/aba sem revogar auth → SESSION → HISTORY do retry clicado', async () => {
    const c = composicao78(), { f } = c;
    const work = Promise.resolve(c.retry());
    try {
      expect(f.states['auth.me']).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      chamadas78(f, ['auth.me']);
      // Na versão R78-1, este render do pai remove a aba e executa seu cleanup.
      ocultoDuranteRetry78(f.render());
      await microtasks(); chamadas78(f, ['auth.me']);
      c.authWait.resolve(snapshot({ id: 17 })); await microtasks();
      chamadas78(f, ['auth.me', SESSION]);
      c.sessionWait.resolve(snapshot(own())); await microtasks();
      chamadas78(f, ['auth.me', SESSION, HISTORY]);
      c.historyWait.resolve(snapshot(envelope())); await bounded(work);
      chamadas78(f, ['auth.me', SESSION, HISTORY]);
      const pronto = f.render();
      expect(text(pronto)).toContain('emprestimos.noHistory');
      expect(text(pronto)).toContain(MESSAGE);
      chamadas78(f, ['auth.me', SESSION, HISTORY]);
    } finally { await c.dispose(work); }
  });

  it('R78-1 RED: single-flight também no pai enquanto cada await está pendente; só refetch de HISTORY publica dados frescos', async () => {
    const c = composicao78(), { f } = c;
    const first = Promise.resolve(c.retry()), second = Promise.resolve(c.retry());
    const extra: Promise<any>[] = [];
    try {
      expect(f.states['auth.me']).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      const authPending = f.render(); ocultoDuranteRetry78(authPending);
      const retryPai = treeNodes(authPending, n => ['Button', 'button'].includes(n.type) && /Reconsultar ficha/i.test(text(n)));
      expect(retryPai).toHaveLength(1);
      expect(retryPai[0].props.onClick).toBeTypeOf('function');
      // Mesmo uma invocação direta do handler visível não pode iniciar retry de ficha.
      extra.push(Promise.resolve(retryPai[0].props.onClick()));
      await microtasks(); chamadas78(f, ['auth.me']);
      c.authWait.resolve(snapshot({ id: 17 })); await microtasks();
      expect(f.states[SESSION]).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      chamadas78(f, ['auth.me', SESSION]); ocultoDuranteRetry78(f.render());
      extra.push(Promise.resolve(c.retry())); await microtasks(); chamadas78(f, ['auth.me', SESSION]);
      c.sessionWait.resolve(snapshot(own())); await microtasks();
      expect(f.states[HISTORY]).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      chamadas78(f, ['auth.me', SESSION, HISTORY]); ocultoDuranteRetry78(f.render());
      extra.push(Promise.resolve(c.retry())); await microtasks(); chamadas78(f, ['auth.me', SESSION, HISTORY]);
      c.historyWait.resolve(snapshot(envelope([row(HISTORICO_FRESH)])));
      await bounded(Promise.all([first, second, ...extra]));
      const pronto = f.render();
      expect(text(pronto)).toContain(HISTORICO_FRESH);
      expect(text(pronto)).not.toContain(HISTORICO_STALE);
      expect(text(pronto)).toContain('LEGADO-123,45');
      expect(text(pronto)).toContain(MESSAGE); noEmpty(pronto);
      chamadas78(f, ['auth.me', SESSION, HISTORY]);
    } finally { await c.dispose(first, second, ...extra); }
  });

  it('R78-1 RED: depois do render compartilhado, auth fresco chega a SESSION; erro de sessão para ali sem HISTORY nem ficha', async () => {
    const c = composicao78(), { f } = c;
    const work = Promise.resolve(c.retry());
    try {
      expect(f.states['auth.me']).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      ocultoDuranteRetry78(f.render()); chamadas78(f, ['auth.me']);
      c.authWait.resolve(snapshot({ id: 17 })); await microtasks();
      chamadas78(f, ['auth.me', SESSION]);
      ocultoDuranteRetry78(f.render());
      c.sessionWait.resolve(snapshot(own(), { isError: true })); await bounded(work);
      chamadas78(f, ['auth.me', SESSION]);
      const erro = f.render(); alertRetry(erro, /Reconsultar ficha/i);
      expect(text(erro)).not.toContain(FICHA_STALE);
      expect(text(erro)).not.toContain(HISTORICO_STALE);
      expect(text(erro)).not.toContain('LEGADO-123,45');
      chamadas78(f, ['auth.me', SESSION]);
    } finally { await c.dispose(work); }
  });

  it('R78-1 guard: owner A → B durante auth compartilhado continua cancelando o executor de A sem próximas consultas', async () => {
    const c = composicao78(), { f } = c;
    const work = Promise.resolve(c.retry());
    try {
      expect(f.states['auth.me']).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      ocultoDuranteRetry78(f.render()); chamadas78(f, ['auth.me']);
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B));
      const b = f.render();
      expect(text(b)).not.toContain(FICHA_STALE); expect(text(b)).not.toContain(HISTORICO_STALE);
      c.authWait.resolve(snapshot({ id: 28 })); await bounded(work);
      chamadas78(f, ['auth.me']);
      await bounded(Promise.resolve(c.retry())); chamadas78(f, ['auth.me']);
    } finally { await c.dispose(work); }
  });

  it('R78-1 guard: owner A → B → A/ABA não ressuscita o retry anterior nem o callback da aba antiga', async () => {
    const c = composicao78(), { f } = c;
    const work = Promise.resolve(c.retry());
    try {
      expect(f.states['auth.me']).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      ocultoDuranteRetry78(f.render()); chamadas78(f, ['auth.me']);
      f.states['auth.me'] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, SCOPE_B)); f.render();
      f.states['auth.me'] = snapshot({ id: 17 }); f.states[SESSION] = snapshot(own());
      const voltou = f.render(); alertRetry(voltou);
      expect(text(voltou)).not.toContain(HISTORICO_STALE);
      c.authWait.resolve(snapshot({ id: 17 })); await bounded(work);
      chamadas78(f, ['auth.me']);
      await bounded(Promise.resolve(c.retry())); chamadas78(f, ['auth.me']);
    } finally { await c.dispose(work); }
  });

  it('R78-1 guard: unmount do pai durante auth compartilhado cancela adoção e todas as chamadas seguintes', async () => {
    const c = composicao78(), { f } = c;
    const work = Promise.resolve(c.retry());
    try {
      expect(f.states['auth.me']).toMatchObject({ isFetching: true, fetchStatus: 'fetching' });
      ocultoDuranteRetry78(f.render()); chamadas78(f, ['auth.me']);
      f.unmount();
      c.authWait.resolve(snapshot({ id: 17 })); await bounded(work);
      chamadas78(f, ['auth.me']);
      await bounded(Promise.resolve(c.retry())); chamadas78(f, ['auth.me']);
    } finally { await c.dispose(work); }
  });
});

/** R78-1 aditivos: controlador persiste no pai, mas a seleção anterior não. */
describe('R78-1 aditivos: revogação por seleção de aba no pai persistente', () => {
  function botaoAba78(t: any, label: RegExp) {
    const tabs = treeNodes(t, n => n.type === 'button' && label.test(text(n)));
    expect(tabs).toHaveLength(1); expect(tabs[0].props.onClick).toBeTypeOf('function');
    return tabs[0].props.onClick;
  }

  it('R78-1 tabguard: Histórico → Detalhes → Histórico revoga callback anterior já no render, antes do cleanup', async () => {
    const f = ui('EmprestimoDetalhes'); f.states[HISTORY] = snapshot(undefined, { isError: true });
    try {
      botaoAba78(f.render(), /Histórico/)();
      const aberto = f.render(), retryAntigo = alertRetry(aberto);
      botaoAba78(aberto, /Detalhes/)();
      const detalhes = f.render(false);
      expect(f.enabled(HISTORY)).toHaveLength(0);
      await bounded(Promise.resolve(retryAntigo())); expect(f.actions).toHaveLength(0);
      botaoAba78(detalhes, /Histórico/)();
      const voltou = f.render(); alertRetry(voltou);
      await bounded(Promise.resolve(retryAntigo())); expect(f.actions).toHaveLength(0);
    } finally { f.unmount(); }
  });

  it('R78-1 tabguard: seleção ABA durante auth compartilhado não ressuscita o executor pendente da aba anterior', async () => {
    const f = ui('EmprestimoDetalhes'), wait = deferred<any>();
    f.states[HISTORY] = snapshot(undefined, { isError: true });
    f.refetchWork['auth.me'] = async () => {
      f.states['auth.me'] = snapshot({ id: 17 }, { isFetching: true, fetchStatus: 'fetching' });
      const fresh = await wait.promise; f.states['auth.me'] = fresh; return fresh;
    };
    let work: Promise<any> = Promise.resolve();
    try {
      botaoAba78(f.render(), /Histórico/)();
      const aberto = f.render(), retryAntigo = alertRetry(aberto);
      const detalhes = botaoAba78(aberto, /Detalhes/), historico = botaoAba78(aberto, /Histórico/);
      work = Promise.resolve(retryAntigo());
      const busy = f.render(); noEmpty(busy); expect(text(busy)).not.toContain(MARK_A);
      detalhes(); f.render(false); expect(f.enabled(HISTORY)).toHaveLength(0);
      historico(); f.render();
      wait.resolve(snapshot({ id: 17 })); await bounded(work);
      expect(f.actions.map(c => c.path)).toEqual(['auth.me']);
      await bounded(Promise.resolve(retryAntigo())); expect(f.actions.map(c => c.path)).toEqual(['auth.me']);
      alertRetry(f.render());
    } finally { f.unmount(); wait.resolve(snapshot(null)); await bounded(Promise.allSettled([work])); }
  });
});
