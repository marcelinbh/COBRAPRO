// @vitest-environment node
/** Candidato APP86 privado — PREPARADO, NÃO EXECUTADO.
 * Extrai por AST os corpos APP originais/candidatos, sem reescrever guards/catches.
 * ROOT original somente leitura e hash fixo; candidato relativo a import.meta.url
 * (o pai pode montar apenas este overlay em árvore RAM com dependências RO).
 * Hooks determinísticos + transporte em memória; não é ReactDOM/E2E/browser.
 */
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import type * as TS from 'typescript';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const APP = new URL('../../../', import.meta.url);
const ORIGINAL = pathToFileURL((process.env.APP86_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro').replace(/\/$/, '') + '/');
const requireInfra = createRequire(new URL('package.json', APP));
const ts: typeof import('typescript') = requireInfra('typescript');
const { z } = await import(pathToFileURL(requireInfra.resolve('zod')).href);
const { hashKey } = await import(pathToFileURL(requireInfra.resolve('@tanstack/react-query')).href);
const PAGE = 'client/src/pages/EmprestimoDetalhes.tsx';
const HOOK = 'client/src/lib/useComprovantes35Ro.ts';
const AUTH = 'auth.me', SESSION = 'contratos.historicoSessao', FICHA = 'contratos.obterDetalhes';
const DISC = 'emprestimosMultimodal.descobrirComprovantes35', PROOF = 'emprestimosMultimodal.comprovante35';
const OWNER = 17, CID = 31, PID = 42, CLIENT = 53, SCOPE = 'a'.repeat(64);
const OP = '11111111-1111-4111-8111-111111111111';
const RAW = 'PG55000 RO35 origem fora_do_recorte/ambígua line62 RAW-NÃO-EXIBIR';
const GENERIC = 'Leitura da fonte não confirmada';
const LOCAL = 'Leitura35 indisponível ou não confirmada na sessão atual. A falha não significa ausência de pagamento. Nenhuma operação financeira foi executada.';
const BASE_HASH: Record<string, string> = {
  [PAGE]: '9d2e9952887b082383183303d228cf2b7eae0861e768d8b7792acc5941a53f07',
  [HOOK]: '62df13926dbb4476860423f4c6582f2770216f8415022a8c0b4c3366faecf1c5',
};
const blocked = vi.fn((): never => { throw Error('APP86 fronteira proibida'); });
function ast(path: string, base = APP) {
  const url = new URL(path, base);
  expect(existsSync(url), `Fonte real necessária: ${url.pathname}`).toBe(true);
  const text = readFileSync(url, 'utf8');
  if (base === ORIGINAL && path in BASE_HASH) {
    expect(createHash('sha256').update(text).digest('hex'), 'ROOT original HEAD14ab5e1f, não candidato').toBe(BASE_HASH[path]);
  }
  return ts.createSourceFile(url.pathname, text, ts.ScriptTarget.Latest, true,
    path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}
function statement(file: TS.SourceFile, name: string) {
  const node = file.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name ||
    ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && d.name.text === name) ||
    ts.isTypeAliasDeclaration(s) && s.name.text === name);
  expect(node, `Binding APP real: ${name}`).toBeDefined(); return node!;
}
function source(file: TS.SourceFile, names?: string[]) {
  const nodes = names ? names.map(n => statement(file, n)) : file.statements.filter(s =>
    !ts.isImportDeclaration(s) && !ts.isExportDeclaration(s) && !ts.isExportAssignment(s));
  return nodes.map(n => n.getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
}
function walk(node: TS.Node, predicate: (n: TS.Node) => boolean): TS.Node[] {
  const found: TS.Node[] = [];
  const visit = (n: TS.Node) => { if (predicate(n)) found.push(n); ts.forEachChild(n, visit); };
  visit(node); return found;
}
function compile(code: string, bindings: Record<string, any>): any {
  const output = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.None, jsx: ts.JsxEmit.React }, reportDiagnostics: true });
  expect(output.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  return new Function(...Object.keys(bindings), output.outputText)(...Object.values(bindings));
}
function schemas() {
  const shared = compile(source(ast('shared/comprovantes35Ro.ts')) +
    '\nreturn {comprovanteEntrada35,comprovanteResultado35,descobertaEntrada35,descobertaResultado35,int32_35,sessionScope35,PAGE_SIZE35,MAX_PAGES35};', { z });
  const identity = compile(source(ast('shared/obrigacoes51.ts'), ['int32_51', 'hash51']) + '\nreturn {int32_51,hash51};', { z });
  return { ...shared, ...identity, z, hashKey };
}
class Hooks {
  cursor = 0; slots: any[] = []; effects: (() => void)[] = []; writes: any[] = [];
  useRef = (value: any) => { const i = this.cursor++; this.slots[i] ??= { current: value }; return this.slots[i]; };
  useState = (value: any) => {
    const i = this.cursor++;
    if (!(i in this.slots)) this.slots[i] = typeof value === 'function' ? value() : value;
    return [this.slots[i], (next: any) => {
      const resolved = typeof next === 'function' ? next(this.slots[i]) : next;
      this.writes.push({ i, value: resolved }); this.slots[i] = resolved;
    }];
  };
  useEffect = (fn: any, deps: any[]) => {
    const i = this.cursor++, old = this.slots[i];
    if (!old || old.deps.length !== deps.length || deps.some((v, j) => v !== old.deps[j])) {
      this.slots[i] = { deps, cleanup: old?.cleanup };
      this.effects.push(() => { this.slots[i].cleanup?.(); this.slots[i].cleanup = fn(); });
    }
  };
  render(fn: () => any) { this.cursor = 0; return fn(); }
  flush() { this.effects.splice(0).forEach(fn => fn()); }
  unmount() { this.slots.forEach(s => s?.cleanup?.()); this.effects = []; }
}
function ready(data: any, flags: any = {}) {
  return { data, error: null, isError: false, isPending: false, isLoading: false, isFetching: false,
    isSuccess: true, status: 'success', fetchStatus: 'idle', ...flags };
}
function failed(data: any) {
  return ready(data, { error: Object.assign(Error(RAW), { data: { httpStatus: 500 } }),
    isError: true, isSuccess: false, status: 'error' });
}
const owner = () => ({ ownerId: OWNER, sessionScope: SCOPE });
const card = () => ({ id: CID, clienteId: CLIENT, ...owner(), totalReceber: '77.00',
  todasParcelas: [{ id: PID, contratoId: CID, ownerId: OWNER, valor: '77.00' }] });
const item = () => ({ journalOperationId: OP, contratoId: CID, clienteId: CLIENT, parcelaId: PID,
  transacaoCaixaId: '75', contaCaixaId: 64, modo: 'parcial', valorRecebido: '1.23', dataPagamento: '2026-11-29' });
const page = () => ({ version: 'descoberta_comprovante35_v1', status: 'pagina', familia: 'multimodal_receber',
  ...owner(), contratoId: CID, clienteId: CLIENT, parcelaId: null, items: [item()], nextCursor: null, continuation: 'fim' });
const proof = () => ({ version: 'comprovante_recebimento35_v1', status: 'comprovado', familia: 'multimodal_receber',
  ...owner(), ...item() });
function deferred() {
  let resolve!: (v: any) => void, reject!: (e: any) => void;
  const promise = new Promise<any>((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject };
}
async function ticks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }
function fixture(base = APP, controllerEnabled = true) {
  const hooks = new Hooks(), actions: any[] = [], calls: any[] = [], pdfs: any[] = [], notices: any[] = [];
  const states: Record<string, any> = { [AUTH]: ready({ id: OWNER }), [SESSION]: ready(owner()),
    [FICHA]: ready(card()), [DISC]: ready(page()), [PROOF]: ready(proof()) };
  const jobs: Record<string, (() => Promise<any>) | undefined> = {};
  let route = CID, active = true, closed = false, current: any;
  function query(path: string, input: any, options: any) {
    if (!(path in states)) return blocked();
    const call = { path, input, options }; calls.push(call);
    return { ...states[path], refetch: async (refetchOptions: any) => {
      actions.push({ ...call, refetchOptions });
      return jobs[path] ? jobs[path]!() : { ...states[path] };
    } };
  }
  const namespace = (parts: string[] = []): any => new Proxy({}, { get(_target, key: string) {
    if (key === 'then') return undefined;
    if (key === 'useQuery') return (input: any, options: any) => query(parts.join('.'), input, options);
    if (['useMutation', 'mutate', 'mutateAsync', 'query', 'invalidate', 'fetch', 'useUtils', 'setData',
      'setItem', 'removeItem'].includes(key)) return blocked;
    return namespace([...parts, key]);
  } });
  const bindings = { ...schemas(), useRef: hooks.useRef, useState: hooks.useState, useEffect: hooks.useEffect,
    trpc: namespace(), toast: { success: (...a: any[]) => notices.push(a), error: blocked },
    gerarComprovante35: async (data: any, options: any) => { pdfs.push({ data, options }); return true; } };
  const parent = compile(source(ast(PAGE, base), ['epochHistorico78', 'sessaoHistorico78', 'consultaPronta78', 'useLeituraHistorico78']) +
    '\nreturn useLeituraHistorico78;', bindings);
  const controller = controllerEnabled ? compile(source(ast(HOOK, base)) + '\nreturn useComprovantes35Ro;', bindings) : null;
  function render(effects = true): any {
    if (closed) throw Error('Fixture desmontada');
    const run = () => {
      calls.length = 0; current = parent(route);
      if (!controllerEnabled) return current;
      return controller({ contratoId: route, clienteId: CLIENT, leitura: current,
        ficha: query(FICHA, { id: route }, current.options), ativa: active });
    };
    let c = hooks.render(run);
    if (effects) { hooks.flush(); c = hooks.render(run); hooks.flush(); }
    return c;
  }
  return { states, jobs, hooks, actions, calls, pdfs, notices, render, leitura: () => current,
    active: (v: boolean) => { active = v; }, route: (v: number) => { route = v; },
    unmount: () => { hooks.unmount(); closed = true; } };
}
function errorUI(leitura: any, ficha: any, base = APP) {
  const file = ast(PAGE, base), body = statement(file, 'EmprestimoDetalhes');
  const declarations = walk(body, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'isError');
  expect(declarations).toHaveLength(1);
  const expression = (declarations[0] as TS.VariableDeclaration).initializer!.getText(file);
  const branches = walk(body, n => ts.isIfStatement(n) && n.expression.getText(file) === 'isError');
  expect(branches).toHaveLength(1);
  return compile(`const isError = ${expression};\n${branches[0].getText(file)}\nreturn null;`, {
    ficha78: ficha, leitura78: leitura, propria78: true, consultaPronta78: compile(source(file, ['consultaPronta78']) + '\nreturn consultaPronta78;', {}),
    isFetching: false, repetirFicha78: blocked, setLocation: blocked, Button: 'Button',
    React: { createElement: (type: any, props: any, ...children: any[]) => ({ type, props, children }) },
  });
}
async function selected(f: ReturnType<typeof fixture>) {
  await f.render().buscar(); const c = f.render(); c.selecionar(OP); return f.render();
}
function noFinancialEffects(f: ReturnType<typeof fixture>, before: string) {
  expect(JSON.stringify(f.states[FICHA])).toBe(before);
  expect(f.actions.some(a => a.path === FICHA)).toBe(false);
  expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]);
}
beforeEach(() => {
  blocked.mockClear();
  for (const key of ['fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'document', 'window']) vi.stubGlobal(key, blocked);
});
afterEach(() => { try { expect(blocked).not.toHaveBeenCalled(); } finally { vi.unstubAllGlobals(); } });

describe('APP86 RED original / GREEN candidato: erro da fonte35, sem esconder o defeito', () => {
  it.each(['throw', 'observer-error'])('RED original %s reproduz ficha global; GREEN mesma entrada mantém erro local35', async mode => {
    for (const base of [ORIGINAL, APP]) {
      const f = fixture(base), before = JSON.stringify(f.states[FICHA]);
      f.jobs[DISC] = async () => { if (mode === 'throw') throw Error(RAW); return failed(page()); };
      const first = f.render(); expect(first.habilitada).toBe(true);
      await first.buscar(); const c = f.render();
      expect(f.actions.map(a => a.path)).toEqual([AUTH, SESSION, DISC]);
      expect(c.pagina).toBeNull(); expect(c.selecionada).toBeNull(); expect(c.busy).toBe(false);
      const alert = errorUI(f.leitura(), f.states[FICHA], base);
      if (base === ORIGINAL) {
        // Asserção RED de caracterização: a implementação antiga realmente faz isto.
        expect(f.leitura().erro).toBe(true); expect(c.erro).toBeNull(); expect(c.habilitada).toBe(false);
        expect(alert.props.role).toBe('alert');
        expect(JSON.stringify(alert.children)).toContain('Não foi possível carregar a ficha do empréstimo');
        expect(JSON.stringify(alert.children)).toContain('Não cadastre novamente a mesma dívida');
      } else {
        expect(f.leitura().erro).toBe(false); expect(c.erro).toBe(LOCAL); expect(c.habilitada).toBe(true);
        expect(alert).toBeNull(); expect(f.leitura().ownerId).toBe(OWNER); expect(f.leitura().scope).toEqual(owner());
      }
      expect(JSON.stringify([alert, c.erro])).not.toContain(RAW);
      noFinancialEffects(f, before); f.unmount();
    }
  });
  it.each(['throw', 'observer-error'])('fonte da prova35 %s também é local, sem PDF, toast ou mudança financeira', async mode => {
    const f = fixture(), c = await selected(f), before = JSON.stringify(f.states[FICHA]); f.actions.length = 0;
    f.jobs[PROOF] = async () => { if (mode === 'throw') throw Error(RAW); return failed(proof()); };
    await c.gerar(); const next = f.render();
    expect(f.actions.map(a => a.path)).toEqual([AUTH, SESSION, PROOF]);
    expect(next.erro).toBe(LOCAL); expect(f.leitura().erro).toBe(false); expect(next.busy).toBe(false);
    expect(errorUI(f.leitura(), f.states[FICHA])).toBeNull(); noFinancialEffects(f, before); f.unmount();
  });
  it.each([null, {}, { ...page(), ownerId: OWNER + 1 }, { ...page(), sessionScope: 'b'.repeat(64) },
    { ...page(), items: [{ ...item(), parcelaId: PID + 1 }] }])('DTO descoberta inválido/contexto %j continua no catch local35', async data => {
    const f = fixture(), before = JSON.stringify(f.states[FICHA]); f.jobs[DISC] = async () => ready(data);
    await f.render().buscar(); const c = f.render();
    expect(c.pagina).toBeNull(); expect(c.erro).toBe(LOCAL); expect(f.leitura().erro).toBe(false);
    expect(errorUI(f.leitura(), f.states[FICHA])).toBeNull(); noFinancialEffects(f, before); f.unmount();
  });
  it.each([null, {}, { ...proof(), ownerId: OWNER + 1 }, { ...proof(), journalOperationId: '22222222-2222-4222-8222-222222222222' }])(
    'DTO prova inválido/contexto %j é local, sem PDF', async data => {
      const f = fixture(), c = await selected(f), before = JSON.stringify(f.states[FICHA]);
      f.jobs[PROOF] = async () => ready(data); await c.gerar();
      expect(f.render().erro).toBe(LOCAL); expect(f.leitura().erro).toBe(false); noFinancialEffects(f, before); f.unmount();
    });
  it('nova busca manual válida após recusa não fica latched no erro global, nem auto-seleciona', async () => {
    const f = fixture(); f.jobs[DISC] = async () => { throw Error(RAW); };
    await f.render().buscar(); expect(f.render().erro).toBe(LOCAL);
    f.jobs[DISC] = undefined; await f.render().buscar(); const c = f.render();
    expect(c.erro).toBeNull(); expect(c.pagina).toEqual(page()); expect(c.selecionada).toBeNull();
    expect(f.leitura().erro).toBe(false); expect(f.actions.map(a => a.path)).toEqual([AUTH, SESSION, DISC, AUTH, SESSION, DISC]);
    expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]); f.unmount();
  });
});

describe('APP86 identidade, revogação e default global permanecem fail-closed', () => {
  it.each([AUTH, SESSION])('%s HTTP500 rejeitado ou retornado permanece global, nunca chega à fonte35', async path => {
    for (const mode of ['throw', 'observer-error']) {
      const f = fixture(), before = JSON.stringify(f.states[FICHA]);
      f.jobs[path] = async () => { if (mode === 'throw') throw Object.assign(Error(RAW), { data: { httpStatus: 500 } }); return failed(f.states[path].data); };
      await f.render().buscar(); const c = f.render();
      expect(f.leitura().erro).toBe(true); expect(c.erro).toBeNull(); expect(c.habilitada).toBe(false);
      expect(f.actions.map(a => a.path)).toEqual(path === AUTH ? [AUTH] : [AUTH, SESSION]);
      expect(errorUI(f.leitura(), f.states[FICHA]).props.role).toBe('alert'); noFinancialEffects(f, before); f.unmount();
    }
  });
  it.each(['auth-owner', 'session-owner', 'session-scope', 'session-malformed'])('%s fresh mismatch permanece global, fonte0', async mode => {
    const f = fixture(), before = JSON.stringify(f.states[FICHA]);
    if (mode === 'auth-owner') f.jobs[AUTH] = async () => ready({ id: OWNER + 1 });
    else f.jobs[SESSION] = async () => ready(mode === 'session-owner' ? { ...owner(), ownerId: OWNER + 1 } :
      mode === 'session-scope' ? { ...owner(), sessionScope: 'b'.repeat(64) } : { ...owner(), extra: true });
    await f.render().buscar(); const c = f.render();
    expect(f.leitura().erro).toBe(true); expect(c.habilitada).toBe(false); expect(c.erro).toBeNull();
    expect(f.actions.some(a => [DISC, PROOF].includes(a.path))).toBe(false); noFinancialEffects(f, before); f.unmount();
  });
  it.each(['omitida', 'local35', 'truthy-inválida'])('opção %s: só literal exato pode rethrow genérico da fonte confirmada', async option => {
    for (const base of [ORIGINAL, APP]) {
      const f = fixture(base, false), p = f.render(), sourceSpy = vi.fn(async () => { throw Error(RAW); }), localCatch = vi.fn();
      const run = option === 'omitida' ? p.conferirLeitura({ refetch: sourceSpy }) :
        p.conferirLeitura({ refetch: sourceSpy }, () => true, option === 'local35' ? 'local35' : true);
      await run().catch(localCatch); const next = f.render();
      expect(sourceSpy).toHaveBeenCalledTimes(1); expect(next.busy).toBe(false);
      if (base === APP && option === 'local35') {
        expect(localCatch).toHaveBeenCalledTimes(1);
        expect(localCatch.mock.calls[0][0]).toBeInstanceOf(Error);
        expect(localCatch.mock.calls[0][0].message).toBe(GENERIC); expect(localCatch.mock.calls[0][0].message).not.toContain(RAW);
        expect(next.erro).toBe(false);
      } else { expect(localCatch).not.toHaveBeenCalled(); expect(next.erro).toBe(true); }
      f.unmount();
    }
  });
  it.each(['omitida', 'local35'])('source não-pronta retornada com opção %s respeita default/isolação', async option => {
    const f = fixture(APP, false), p = f.render(), localCatch = vi.fn();
    const sourceSpy = vi.fn(async () => failed(page()));
    const run = option === 'omitida' ? p.conferirLeitura({ refetch: sourceSpy }) : p.conferirLeitura({ refetch: sourceSpy }, () => true, 'local35');
    await run().catch(localCatch); const next = f.render();
    expect(sourceSpy).toHaveBeenCalledTimes(1); expect(next.erro).toBe(option === 'omitida');
    expect(localCatch).toHaveBeenCalledTimes(option === 'omitida' ? 0 : 1);
    if (option === 'local35') expect(localCatch.mock.calls[0][0].message).toBe(GENERIC);
    expect(next.busy).toBe(false); f.unmount();
  });
  it('vigente falso antes do gesto: auth0/session0/source0/callback0', async () => {
    const f = fixture(APP, false), p = f.render(), sourceSpy = vi.fn(async () => ready(page())), localCatch = vi.fn();
    await p.conferirLeitura({ refetch: sourceSpy }, () => false, 'local35')().catch(localCatch);
    expect(f.actions).toEqual([]); expect(sourceSpy).not.toHaveBeenCalled(); expect(localCatch).not.toHaveBeenCalled();
    expect(f.render().erro).toBe(false); f.unmount();
  });
  it.each([AUTH, SESSION])('revogada durante %s: fonte0 e catch callback0 mesmo com recusa HTTP500 tardia', async path => {
    const f = fixture(APP, false), p = f.render(), wait = deferred(); let live = true;
    f.jobs[path] = () => wait.promise;
    const sourceSpy = vi.fn(async () => ready(page())), localCatch = vi.fn();
    const work = p.conferirLeitura({ refetch: sourceSpy }, () => live, 'local35')().catch(localCatch);
    await ticks(); expect(f.actions.at(-1).path).toBe(path); live = false; wait.reject(Error(RAW)); await work;
    expect(sourceSpy).not.toHaveBeenCalled(); expect(localCatch).not.toHaveBeenCalled();
    expect(f.render().erro).toBe(false); expect(f.leitura().busy).toBe(false); f.unmount();
  });
  it('fonte já iniciada mas revogada antes do reject: rethrow0/catchcallback0/global0', async () => {
    const f = fixture(APP, false), p = f.render(), wait = deferred(); let live = true;
    const sourceSpy = vi.fn(() => wait.promise), localCatch = vi.fn();
    const work = p.conferirLeitura({ refetch: sourceSpy }, () => live, 'local35')().catch(localCatch);
    await ticks(); expect(sourceSpy).toHaveBeenCalledTimes(1); live = false; wait.reject(Error(RAW)); await work;
    expect(localCatch).not.toHaveBeenCalled(); expect(f.render().erro).toBe(false); f.unmount();
  });
  it('controller35 tab A→B→A durante auth: fonte0/callbackerro0/PDF0/sucesso0', async () => {
    const f = fixture(), wait = deferred(); f.jobs[AUTH] = () => wait.promise;
    const work = f.render().buscar(); await ticks();
    f.active(false); f.render(false); f.active(true); f.render(false);
    const writes = f.hooks.writes.length; wait.resolve(ready({ id: OWNER })); await work;
    expect(f.actions.map(a => a.path)).toEqual([AUTH]);
    expect(f.hooks.writes.slice(writes).filter(w => w.value && typeof w.value === 'object' && 'mensagem' in w.value)).toEqual([]);
    expect(f.render().erro).toBeNull(); expect(f.leitura().erro).toBe(false); expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]); f.unmount();
  });
  it.each(['tabABA', 'routeABA', 'ownerABA', 'scopeABA', 'cardABA', 'unmount'])('%s durante fonte recusada: nenhuma publicação de erro local/global ou PDF', async mode => {
    const f = fixture(), wait = deferred(); f.jobs[DISC] = () => wait.promise;
    const work = f.render().buscar(); await ticks(); expect(f.actions.map(a => a.path)).toEqual([AUTH, SESSION, DISC]);
    if (mode === 'unmount') f.unmount();
    else if (mode === 'tabABA') { f.active(false); f.render(false); f.active(true); f.render(false); }
    else if (mode === 'routeABA') { f.route(CID + 1); f.render(false); f.route(CID); f.render(false); }
    else {
      const path = mode === 'ownerABA' ? AUTH : mode === 'scopeABA' ? SESSION : FICHA;
      const original = f.states[path];
      f.states[path] = ready(mode === 'ownerABA' ? { id: OWNER + 1 } : mode === 'scopeABA' ? { ...owner(), sessionScope: 'b'.repeat(64) } : card());
      f.render(false); f.states[path] = original; f.render(false);
    }
    const writes = f.hooks.writes.length; wait.reject(Error(RAW)); await work;
    expect(f.hooks.writes.slice(writes).filter(w => w.value && typeof w.value === 'object' && 'mensagem' in w.value)).toEqual([]);
    expect(f.pdfs).toEqual([]); expect(f.notices).toEqual([]);
    if (mode !== 'unmount') { expect(f.render().erro).toBeNull(); expect(f.leitura().erro).toBe(false); f.unmount(); }
  });
});

describe('APP86 contrato literal e mudança restrita (AST, asserções antigas intocadas)', () => {
  it('somente35 usa terceiro argumento; calls79/histórico/ficharetry permanecem byte-idênticos', () => {
    const oldPage = ast(PAGE, ORIGINAL), pageFile = ast(PAGE), hookFile = ast(HOOK);
    for (const name of ['useHistoricoConsulta78', 'useComprovante79', 'EmprestimoDetalhes', 'consultaPronta78']) {
      expect(statement(pageFile, name).getText(pageFile)).toBe(statement(oldPage, name).getText(oldPage));
    }
    const calls = walk(hookFile, n => ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'conferirLeitura') as TS.CallExpression[];
    expect(calls).toHaveLength(1); expect(calls[0].arguments).toHaveLength(3);
    expect(calls[0].arguments[2].getText(hookFile)).toBe("'local35'");
    const parent = statement(pageFile, 'useLeituraHistorico78');
    const methods = walk(parent, n => ts.isFunctionDeclaration(n) && n.name?.text === 'conferirLeitura') as TS.FunctionDeclaration[];
    expect(methods).toHaveLength(1); expect(methods[0].parameters).toHaveLength(3);
    expect(methods[0].parameters[2].questionToken).toBeDefined();
    expect(methods[0].parameters[2].type!.getText(pageFile)).toBe("'local35'");
    expect(statement(hookFile, 'LeituraPai35').getText(hookFile)).toContain("falhaFonte?: 'local35'");
  });
});
