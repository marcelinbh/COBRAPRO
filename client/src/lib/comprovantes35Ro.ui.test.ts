// @vitest-environment node
/** Preparação NOT_TESTED. AST da fonte APP real + hooks VM determinísticos.
 * Sem ReactDOM/E2E, browser, rede, SQL ou imports runtime da página/router.
 * Relocável com patch no APP: base relativa a import.meta.url.
 */
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import type * as TS from 'typescript';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
const APP = new URL('../../../', import.meta.url);
const requireInfra = createRequire(new URL('package.json', APP));
const ts: typeof import('typescript') = requireInfra('typescript');
const { z } = await import(pathToFileURL(requireInfra.resolve('zod')).href);
const { hashKey } = await import(pathToFileURL(requireInfra.resolve('@tanstack/react-query')).href);
const PAGE = 'client/src/pages/EmprestimoDetalhes.tsx';
const HOOK = 'client/src/lib/useComprovantes35Ro.ts';
const VIEW = 'client/src/components/Comprovantes35Ro.tsx';
const PDF = 'client/src/lib/gerarComprovante35.ts';
const AUTH = 'auth.me', SESSION = 'contratos.historicoSessao', FICHA = 'contratos.obterDetalhes';
const DISC = 'emprestimosMultimodal.descobrirComprovantes35', PROOF = 'emprestimosMultimodal.comprovante35';
const OWNER = 17, CID = 31, PID = 42, CLIENT = 53, SCOPE = 'a'.repeat(64);
const OP = '11111111-1111-4111-8111-111111111111', OP2 = '22222222-2222-4222-8222-222222222222';
const blocked = vi.fn((): never => { throw Error('Fronteira proibida35'); });
function ast(path: string) {
  const url = new URL(path, APP); expect(existsSync(url), `Fonte APP exigida: ${path}`).toBe(true);
  return ts.createSourceFile(url.pathname, readFileSync(url, 'utf8'), ts.ScriptTarget.Latest, true,
    path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}
function statement(file: TS.SourceFile, name: string) {
  const n = file.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name ||
    ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && d.name.text === name));
  expect(n, `Binding APP real ausente: ${name}`).toBeDefined(); return n!;
}
function source(file: TS.SourceFile, names?: string[]) {
  return (names ? names.map(n => statement(file, n)) : file.statements.filter(s => !ts.isImportDeclaration(s) && !ts.isExportDeclaration(s) && !ts.isExportAssignment(s)))
    .map(s => s.getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
}
function compile(code: string, bindings: Record<string, any>) {
  const out = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.None, jsx: ts.JsxEmit.React }, reportDiagnostics: true });
  expect(out.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  return new Function(...Object.keys(bindings), out.outputText)(...Object.values(bindings));
}
function shared() {
  return compile(source(ast('shared/comprovantes35Ro.ts')) + '\nreturn {comprovanteEntrada35,comprovanteResultado35,descobertaEntrada35,descobertaResultado35,int32_35,sessionScope35,PAGE_SIZE35,MAX_PAGES35};', { z });
}
function walk(node: TS.Node, match: (n: TS.Node) => boolean): TS.Node[] {
  return [...(match(node) ? [node] : []), ...node.getChildren().flatMap(n => walk(n, match))];
}
function alertaErroPai78(leitura: any) {
  const file = ast(PAGE), parent = statement(file, 'EmprestimoDetalhes');
  const branches = walk(parent, n => ts.isIfStatement(n) && n.expression.getText(file) === 'isError');
  expect(branches).toHaveLength(1);
  const branch = branches[0] as TS.IfStatement;
  return compile(branch.getText(file) + '\nreturn null;', {
    isError: leitura.erro, leitura78: leitura, isFetching: false,
    repetirFicha78: blocked, setLocation: blocked, Button: 'Button',
    React: { createElement: (type: any, props: any, ...children: any[]) => ({ type, props, children }) },
  });
}
class Hooks {
  cursor = 0; slots: any[] = []; queued: (() => void)[] = [];
  useRef = (v: any) => { const i = this.cursor++; this.slots[i] ??= { current: v }; return this.slots[i]; };
  useState = (v: any) => { const i = this.cursor++; if (!(i in this.slots)) this.slots[i] = typeof v === 'function' ? v() : v;
    return [this.slots[i], (next: any) => { this.slots[i] = typeof next === 'function' ? next(this.slots[i]) : next; }]; };
  useEffect = (fn: any, deps: any[]) => { const i = this.cursor++, old = this.slots[i];
    if (!old || old.deps.length !== deps.length || deps.some((v, j) => v !== old.deps[j])) {
      this.slots[i] = { deps, cleanup: old?.cleanup };
      this.queued.push(() => { this.slots[i].cleanup?.(); this.slots[i].cleanup = fn(); });
    } };
  render(fn: any) { this.cursor = 0; return fn(); }
  flush() { this.queued.splice(0).forEach(fn => fn()); }
  unmount() { this.slots.forEach(s => s?.cleanup?.()); this.queued = []; }
}
function snapshot(data: any, flags: any = {}) {
  return { data, error: null, isPending: false, isLoading: false, isError: false, isFetching: false,
    fetchStatus: 'idle', status: 'success', isSuccess: true, ...flags };
}
const owner = () => ({ ownerId: OWNER, sessionScope: SCOPE });
const ficha = () => ({ id: CID, clienteId: CLIENT, ...owner(), todasParcelas: [{ id: PID, contratoId: CID }, { id: PID + 1, contratoId: CID }] });
const item = (extra: any = {}) => ({ journalOperationId: OP, contratoId: CID, clienteId: CLIENT, parcelaId: PID,
  transacaoCaixaId: '75', contaCaixaId: 64, modo: 'parcial', valorRecebido: '1.23', dataPagamento: '2026-11-29', ...extra });
const reference = (extra: any = {}) => ({ version: 'referencia_comprovante35_v1', familia: 'multimodal_receber',
  ...owner(), contratoId: CID, clienteId: CLIENT, parcelaId: PID, journalOperationId: OP, ...extra });
const proof = (extra: any = {}) => ({ ...reference(), ...item(), version: 'comprovante_recebimento35_v1', status: 'comprovado', ...extra });
const page = (extra: any = {}) => ({ version: 'descoberta_comprovante35_v1', status: 'pagina', familia: 'multimodal_receber',
  ...owner(), contratoId: CID, clienteId: CLIENT, parcelaId: null, items: [item()], nextCursor: null, continuation: 'fim', ...extra });
function deferred() { let resolve!: (v: any) => void, reject!: (e: any) => void;
  const promise = new Promise<any>((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
async function ticks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }
function fixture() {
  const hooks = new Hooks(), actions: any[] = [], calls: any[] = [], pdfs: any[] = [], notices: any[] = [];
  const states: any = { [AUTH]: snapshot({ id: OWNER }), [SESSION]: snapshot(owner()), [FICHA]: snapshot(ficha()),
    [DISC]: snapshot(page()), [PROOF]: snapshot(proof()) };
  const jobs: Record<string, (() => Promise<any>) | undefined> = {};
  let route = CID, active = true, closed = false, pdfJob: any, leituraAtual: any;
  function query(path: string, input: any, options: any) {
    if (!(path in states)) return blocked();
    const call = { path, input, options }; calls.push(call);
    return { ...states[path], refetch: async (refetchOptions: any) => {
      actions.push({ ...call, refetchOptions }); return jobs[path] ? jobs[path]!() : { ...states[path] };
    } };
  }
  const namespace = (parts: string[] = []): any => new Proxy({}, { get(_target, key: string) {
    if (key === 'then') return undefined;
    if (key === 'useQuery') return (input: any, options: any) => query(parts.join('.'), input, options);
    if (['useMutation', 'query', 'mutate', 'mutateAsync', 'invalidate', 'fetch', 'useUtils', 'setData', 'setItem', 'removeItem'].includes(key)) return blocked;
    return namespace([...parts, key]);
  } });
  const bindings = { ...shared(), z, int32_51: z.number().int().positive().max(2147483647), hash51: z.string().regex(/^[a-f0-9]{64}$/),
    useState: hooks.useState, useRef: hooks.useRef, useEffect: hooks.useEffect, hashKey, trpc: namespace(),
    toast: { success: (...a: any[]) => notices.push(a) },
    gerarComprovante35: async (data: any, options: any) => { pdfs.push({ data, options }); return pdfJob ? pdfJob(data, options) : true; } };
  const parent = compile(source(ast(PAGE), ['epochHistorico78', 'sessaoHistorico78', 'consultaPronta78', 'useLeituraHistorico78']) + '\nreturn useLeituraHistorico78;', bindings);
  const controller = compile(source(ast(HOOK)) + '\nreturn useComprovantes35Ro;', bindings);
  function render(effects = true): any {
    if (closed) throw Error('Fixture desmontada'); calls.length = 0;
    const run = () => { calls.length = 0; const leitura = parent(route); const fichaQuery = query(FICHA, { id: route }, leitura.options);
      leituraAtual = leitura;
      return controller({ contratoId: route, clienteId: CLIENT, leitura, ficha: fichaQuery, ativa: active }); };
    let c = hooks.render(run);
    if (effects) { hooks.flush(); c = hooks.render(run); hooks.flush(); }
    return c;
  }
  return { states, jobs, calls, actions, pdfs, notices, render, leitura: () => leituraAtual,
    route: (v: number) => { route = v; }, active: (v: boolean) => { active = v; }, pdf: (fn: any) => { pdfJob = fn; },
    unmount: () => { hooks.unmount(); closed = true; } };
}
async function select(f: ReturnType<typeof fixture>, journal = OP) {
  await f.render().buscar(); const c = f.render(); expect(c.selecionada).toBeNull(); c.selecionar(journal); return f.render();
}
function revoke(f: ReturnType<typeof fixture>, mode: string) {
  if (mode === 'unmount') { f.unmount(); return; }
  if (mode === 'selectionABA') { const c = f.render(); c.selecionar(''); f.render(false); return; }
  if (mode === 'tabABA') { f.active(false); f.render(false); f.active(true); f.render(false); return; }
  if (mode === 'routeABA') { f.route(CID + 1); f.render(false); f.route(CID); f.render(false); return; }
  if (mode === 'fichaABA') { const a = f.states[FICHA]; f.states[FICHA] = snapshot(ficha()); f.render(false); f.states[FICHA] = a; f.render(false); return; }
  const path = mode === 'ownerABA' ? AUTH : SESSION, a = f.states[path];
  f.states[path] = snapshot(mode === 'ownerABA' ? { id: OWNER + 1 } : { ...owner(), sessionScope: 'b'.repeat(64) });
  f.render(false); f.states[path] = a; f.render(false);
}
beforeEach(() => { blocked.mockClear(); for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage']) vi.stubGlobal(k, blocked); });
afterEach(() => { try { expect(blocked).not.toHaveBeenCalled(); } finally { vi.unstubAllGlobals(); } });

describe('UI35 readonly nominal AST e VM', () => {
  it('pai monta hook35 depois79 antes dos early returns; filho não possui hooks; zero writers novos', () => {
    const p = statement(ast(PAGE), 'EmprestimoDetalhes').getText();
    expect(p.indexOf('useComprovantes35Ro(')).toBeGreaterThan(p.indexOf('useComprovante79('));
    expect(p.indexOf('useComprovantes35Ro(')).toBeLessThan(p.indexOf('if (leituraEmAndamento)'));
    expect(source(ast(VIEW))).not.toMatch(/use(?:Query|State|Effect|Ref)|auth\.me|historicoSessao/);
    for (const path of [HOOK, VIEW, PDF]) {
      const bad = walk(ast(path), n => ts.isPropertyAccessExpression(n) &&
        ['useMutation', 'mutation', 'mutate', 'mutateAsync', 'invalidate', 'setData', 'setItem', 'removeItem', 'randomUUID', 'clear'].includes(n.name.text));
      expect(bad.map(n => n.getText())).toEqual([]);
    }
  });
  it('queries35 são GET-only por useQuery disabled sem cache/retry; não há observer auth35', () => {
    const f = fixture(); f.render();
    const qs = f.calls.filter(c => [DISC, PROOF].includes(c.path)); expect(qs).toHaveLength(2);
    for (const q of qs) expect(q.options).toMatchObject({ enabled: false, retry: false, staleTime: 0, gcTime: 0, trpc: { abortOnUnmount: true } });
    expect(f.calls.filter(c => c.path === AUTH)).toHaveLength(1); expect(f.calls.filter(c => c.path === SESSION)).toHaveLength(1);
    expect(f.actions).toEqual([]); f.unmount();
  });
  it('gate de integração futura: queries35 isoladas pelo transporte65 existente, nunca mutations', () => {
    const real = compile(source(ast('client/src/lib/readOnlyTransport.ts')) + '\nreturn shouldIsolateReadOnlyQuery;', { availabilityRead71Paths: [] });
    for (const path of [DISC, PROOF]) {
      expect(real({ type: 'query', path }), 'Pai deve registrar nomes35 no seletor65 antes de publicar').toBe(true);
      expect(real({ type: 'mutation', path })).toBe(false);
    }
  });
  it('descoberta vazia é restrita ao escopo; 1 item não seleciona automaticamente', async () => {
    const f = fixture(); f.states[DISC] = snapshot(page({ items: [] }));
    await f.render().buscar(); expect(f.render().pagina.items).toEqual([]); expect(f.render().selecionada).toBeNull();
    f.states[DISC] = snapshot(page()); await f.render().buscar(); expect(f.render().selecionada).toBeNull();
    const actions = f.actions.length; await f.render().gerar(); expect(f.actions).toHaveLength(actions); expect(f.pdfs).toEqual([]); f.unmount();
  });
  it('seleção é gesto separado; callback antigo não consulta input anterior antes de commit', async () => {
    const f = fixture(); await f.render().buscar(); const old = f.render(); old.selecionar(OP);
    await old.gerar(); expect(f.pdfs).toEqual([]);
    const staged = f.render(false); await staged.gerar(); expect(f.pdfs).toEqual([]);
    await f.render().gerar(); expect(f.pdfs).toHaveLength(1);
    expect(f.actions.at(-1).input).toEqual(reference()); expect(f.actions.at(-1).refetchOptions).toEqual({ cancelRefetch: false }); f.unmount();
  });
  it('auth→sessão→prova fresh, com mesma parcela e valor/data da operação', async () => {
    const f = fixture(), c = await select(f); f.actions.length = 0; await c.gerar();
    expect(f.actions.map(a => a.path)).toEqual([AUTH, SESSION, PROOF]); expect(f.pdfs[0].data).toEqual(proof());
    expect(f.pdfs[0].options.vigente()).toBe(true); expect(f.notices).toHaveLength(1); f.unmount();
  });
  it('duplo clique no mesmo turno inicia apenas 1 fonte e 1 PDF', async () => {
    const f = fixture(), c = await select(f), wait = deferred(); f.actions.length = 0; f.jobs[AUTH] = () => wait.promise;
    const a = c.gerar(), b = c.gerar(); await ticks(); expect(f.actions.map(a => a.path)).toEqual([AUTH]);
    wait.resolve(snapshot({ id: OWNER })); await Promise.all([a, b]); expect(f.pdfs).toHaveLength(1);
    expect(f.actions.filter(a => a.path === PROOF)).toHaveLength(1); f.unmount();
  });
  it('flight próprio tolera fetching78 sem remontar controller ou adotar cache', async () => {
    const f = fixture(), c = await select(f), waits = [deferred(), deferred(), deferred()]; f.actions.length = 0;
    [AUTH, SESSION, PROOF].forEach((path, i) => { f.jobs[path] = async () => {
      f.states[path] = snapshot(f.states[path].data, { isFetching: true, fetchStatus: 'fetching' });
      const fresh = await waits[i].promise; f.states[path] = fresh; return fresh; }; });
    const work = c.gerar(); await ticks(); f.render(); expect(f.pdfs).toEqual([]);
    waits[0].resolve(snapshot({ id: OWNER })); await ticks(); f.render();
    waits[1].resolve(snapshot(owner())); await ticks(); f.render(); waits[2].resolve(snapshot(proof()));
    await work; expect(f.pdfs).toHaveLength(1); f.unmount();
  });
  it.each([AUTH, SESSION, DISC])('erro de descoberta em %s não vira página vazia/cache antigo', async path => {
    const f = fixture(); f.jobs[path] = async () => { throw Error('RAW não exibir'); };
    await f.render().buscar(); const c = f.render(); expect(c.pagina).toBeNull();
    if (path === DISC) {
      // APP86: somente a fonte35 confirmada/vigente falha localmente.
      expect(f.leitura().erro).toBe(false);
      expect(c.erro).toBe('Leitura35 indisponível ou não confirmada na sessão atual. A falha não significa ausência de pagamento. Nenhuma operação financeira foi executada.');
      expect(c.erro).not.toContain('RAW'); expect(alertaErroPai78(f.leitura())).toBeNull();
      expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]); f.unmount();
    } else {
    // O executor78 captura o erro, exibe o alerta da ficha e revoga o binding35.
    // A mensagem local antiga deve sumir; não se compara null com uma string.
    expect(c.erro).toBeNull(); expect(f.leitura().erro).toBe(true);
    const alert = alertaErroPai78(f.leitura()); expect(alert.props.role).toBe('alert');
    const text = JSON.stringify(alert.children);
    expect(text).toContain('Não foi possível carregar a ficha do empréstimo');
    expect(text).toContain('Não cadastre novamente a mesma dívida');
    expect(text).not.toContain('RAW'); expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]); f.unmount();
    }
  });
  it.each([null, {}, page({ ownerId: OWNER + 1 }), page({ sessionScope: 'b'.repeat(64) }), page({ contratoId: CID + 1 }),
    page({ items: [item({ parcelaId: 999 })] }), page({ items: [item({ valorRecebido: 1.23 })] }),
    page({ nextCursor: { page: 1 }, continuation: 'proxima' })])('DTO descoberta malformado/contexto %j falha fechado', async value => {
    const f = fixture(); f.states[DISC] = snapshot(value); await f.render().buscar();
    expect(f.render().pagina).toBeNull(); expect(f.render().erro).toBeTruthy(); expect(f.pdfs).toEqual([]); f.unmount();
  });
  it.each([null, {}, proof({ journalOperationId: OP2 }), proof({ ownerId: OWNER + 1 }), proof({ parcelaId: PID + 1 }),
    proof({ sessionScope: 'b'.repeat(64) }), proof({ dataPagamento: '2026-02-29' }), proof({ valorRecebido: '0.00' }),
    { ...reference(), version: 'comprovante_recebimento35_v1', status: 'sem_prova', reason: 'operacao_nao_localizada_no_escopo' }])('prova %j não gera PDF nem substitui cache', async value => {
    const f = fixture(), c = await select(f); f.jobs[PROOF] = async () => snapshot(value); await c.gerar();
    expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]); f.unmount();
  });
  it('próxima é preparação manual; cursor APP assinado preservado e limite 200 honesto', async () => {
    const f = fixture(), cursors: any[] = [];
    for (let ordinal = 1; ordinal <= 10; ordinal++) {
      const items = Array.from({ length: 20 }, (_, i) => item({ journalOperationId: `${String(i + 1).padStart(8, '0')}-1111-4111-8111-111111111111`, transacaoCaixaId: String(i + 1) }));
      const cursor = ordinal < 10 ? { afterCreatedAt: '2026-11-29T00:00:00.000001Z', afterJournalOperationId: items[19].journalOperationId, page: ordinal, assinatura: 'c'.repeat(64) } : null;
      f.states[DISC] = snapshot(page({ items, nextCursor: cursor, continuation: ordinal < 10 ? 'proxima' : 'limite' }));
      await f.render().buscar(); const c = f.render(); expect(c.ordinal).toBe(ordinal); expect(c.selecionada).toBeNull();
      if (cursor) { const actual = c.pagina.nextCursor; cursors.push(actual); const before = f.actions.length;
        c.prepararProxima(); await c.buscar(); expect(f.actions).toHaveLength(before);
        f.render(); const request = f.calls.find(a => a.path === DISC).input;
        expect(request.cursor).toBe(actual); expect(request.cursor).toEqual(cursor); }
      else { c.prepararProxima(); expect(f.render().ordinal).toBe(10); expect(f.render().pagina.continuation).toBe('limite'); }
    }
    expect(cursors).toHaveLength(9); expect(f.actions.filter(a => a.path === DISC)).toHaveLength(10); f.unmount();
  });
  it.each(['assinatura ausente', 'page cruzada', 'anchor cruzada', 'assinatura malformada'])('cursor DTO %s é recusado antes da adoção', async mode => {
    const f = fixture();
    const items = Array.from({ length: 20 }, (_, i) => item({ journalOperationId: `${String(i + 1).padStart(8, '0')}-1111-4111-8111-111111111111`, transacaoCaixaId: String(i + 1) }));
    const cursor: any = { page: 1, afterCreatedAt: '2026-11-29T00:00:00.000001Z', afterJournalOperationId: items[19].journalOperationId, assinatura: 'c'.repeat(64) };
    if (mode === 'assinatura ausente') delete cursor.assinatura;
    if (mode === 'page cruzada') cursor.page = 2;
    if (mode === 'anchor cruzada') cursor.afterJournalOperationId = OP2;
    if (mode === 'assinatura malformada') cursor.assinatura = 'x';
    f.states[DISC] = snapshot(page({ items, continuation: 'proxima', nextCursor: cursor }));
    await f.render().buscar(); expect(f.render().pagina).toBeNull(); expect(f.render().erro).toBeTruthy(); f.unmount();
  });
  it.each(['ownerABA', 'sessionABA', 'routeABA', 'tabABA', 'fichaABA', 'unmount'])('%s revoga antes de effects e após await da prova', async mode => {
    const f = fixture(), c = await select(f), wait = deferred(); f.jobs[PROOF] = () => wait.promise;
    const work = c.gerar(); await ticks(); revoke(f, mode); wait.resolve(snapshot(proof())); await work;
    expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]); if (mode !== 'unmount') f.unmount();
  });
  it('selectionABA antes do clique revoga callback antigo no mesmo turno', async () => {
    const f = fixture(), c = await select(f); c.selecionar(''); const next = f.render(); next.selecionar(OP); f.render(false);
    const before = f.actions.length; await c.gerar(); expect(f.actions).toHaveLength(before); expect(f.pdfs).toEqual([]); f.unmount();
  });
  it('seleção A→vazia→A durante prova tardia revoga before-effects mesmo com input igual', async () => {
    const f = fixture(), c = await select(f), wait = deferred(); f.jobs[PROOF] = () => wait.promise;
    const work = c.gerar(); await ticks(); c.selecionar(''); f.render(); f.render().selecionar(OP); f.render(false);
    wait.resolve(snapshot(proof())); await work; expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]); f.unmount();
  });
  it('PDF tardio/throw não libera outro flight nem publica sucesso depois de ABA', async () => {
    const f = fixture(), c = await select(f), wait = deferred(); f.pdf(() => wait.promise);
    const work = c.gerar(); await ticks(); revoke(f, 'tabABA'); wait.resolve(true); await work; expect(f.notices).toEqual([]);
    f.unmount();
    const g = fixture(), d = await select(g); g.pdf(async () => { throw Error('RAW'); }); await d.gerar(); expect(g.notices).toEqual([]); g.unmount();
  });
});

/** Raster e jsPDF inertes: só testa fronteiras do helper real, não layout/browser. */
function pdfFixture() {
  let valid = true, trigger = '', imports = 0; const events: string[] = [], wait = deferred();
  const container: any = { style: {}, innerHTML: '', parentNode: null };
  const body: any = { appendChild: (c: any) => { events.push('append'); c.parentNode = body; },
    removeChild: (c: any) => { events.push('cleanup'); c.parentNode = null; } };
  class InertPDF {
    addImage() { events.push('addImage'); if (trigger === 'addImage') valid = false; if (trigger === 'throw') throw Error('inert'); }
    save(name: string) { events.push('save:' + name); if (trigger === 'save') valid = false; }
  }
  const raster = async () => { events.push('raster'); if (trigger === 'rasterLate') await wait.promise;
    if (trigger === 'raster') valid = false; return { width: 600, height: 800, toDataURL: () => 'inert-png' }; };
  // Somente import() AST é substituído pelo loader inerte; corpo/guards reais intactos.
  const file = ast(PDF);
  const transformer: TS.TransformerFactory<TS.SourceFile> = context => root => {
    const visit = (n: TS.Node): TS.VisitResult<TS.Node> => ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword
      ? context.factory.createCallExpression(context.factory.createIdentifier('loadInert'), undefined, n.arguments)
      : ts.visitEachChild(n, visit, context);
    return ts.visitNode(root, visit) as TS.SourceFile;
  };
  const transformed = ts.transform(file, [transformer]); const printed = ts.createPrinter().printFile(transformed.transformed[0]); transformed.dispose();
  const noImports = ast(PDF); const transformedFile = ts.createSourceFile(noImports.fileName, printed, ts.ScriptTarget.Latest, true);
  const loadInert = async (name: string) => { imports++; if (trigger === 'import') valid = false; return { default: name === 'jspdf' ? InertPDF : raster }; };
  const helper = compile(source(transformedFile) + '\nreturn {gerarComprovante35,htmlComprovante35};', {
    ...shared(), loadInert, document: { createElement: () => { events.push('DOM'); return container; }, body },
  });
  return { helper, events, wait, container, trigger: (s: string) => { trigger = s; }, revoke: () => { valid = false; },
    guard: () => valid, imports: () => imports };
}
describe('PDF35 AST real + import/raster/jsPDF inertes NOT_TESTED', () => {
  it('mínimo sem PII/scope/juros inventados; dinheiro string e data civil', () => {
    const f = pdfFixture(), html = f.helper.htmlComprovante35(proof());
    expect(html).toContain('R$ 1,23'); expect(html).toContain('29/11/2026'); expect(html).toContain(OP);
    expect(html).not.toContain(SCOPE); expect(html).not.toContain('clienteNome');
  });
  it('guard falso evita imports e DOM', async () => {
    const f = pdfFixture(); f.revoke(); expect(await f.helper.gerarComprovante35(proof(), { vigente: f.guard })).toBe(false);
    expect(f.events).toEqual([]); expect(f.imports()).toBe(0);
  });
  it.each(['import', 'raster', 'addImage', 'save', 'throw'])('%s revoga/throw sem sucesso, always cleanup próprio', async mode => {
    const f = pdfFixture(); f.trigger(mode); expect(await f.helper.gerarComprovante35(proof(), { vigente: f.guard })).toBe(false);
    if (mode !== 'save') expect(f.events.some(e => e.startsWith('save:'))).toBe(false);
    expect(f.container.parentNode).toBeNull();
  });
  it('raster tardio revogado impede addImage/save', async () => {
    const f = pdfFixture(); f.trigger('rasterLate'); const work = f.helper.gerarComprovante35(proof(), { vigente: f.guard });
    await ticks(); f.revoke(); f.wait.resolve(true); expect(await work).toBe(false); expect(f.events).not.toContain('addImage');
    expect(f.events.at(-1)).toBe('cleanup');
  });
  it('nominal uma imagem/um save e cleanup; malformed não chega ao DOM', async () => {
    const f = pdfFixture(); expect(await f.helper.gerarComprovante35(proof(), { vigente: f.guard })).toBe(true);
    expect(f.events.filter(e => e === 'addImage')).toHaveLength(1); expect(f.events.filter(e => e.startsWith('save:'))).toHaveLength(1);
    expect(f.events.at(-1)).toBe('cleanup');
    const g = pdfFixture(); expect(await g.helper.gerarComprovante35(proof({ saldo: '0.00' }), { vigente: g.guard })).toBe(false);
    expect(g.events).toEqual([]);
  });
});
