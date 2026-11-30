// @vitest-environment node
/** APP88/recovery: PREPARADO, NÃO EXECUTADO.
 * AST extrai componentes APP INTEIROS e helpers reais; VM não importa a APP.
 * Só hooks/JSX e fronteiras de transporte/storage são controlados em memória.
 * Não simula decisões, guards, totais, exportabilidade ou handlers APP.
 * RED caracteriza causalmente o original com SHA fixo; GREEN exige a mudança.
 * Não é ReactDOM/E2E, não prova runtime/produção. Nenhuma rede/SQL/PDF/writer.
 * Candidato: relativo a este arquivo ou APP88_CANDIDATE_ROOT para composição.
 * Original: APP88_ORIGINAL_ROOT, independente de APP86/87_ORIGINAL_ROOT.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { Script, createContext } from 'node:vm';
import type * as TS from 'typescript';
import { describe, it, expect, vi } from 'vitest';

const asRoot = (value: string) => pathToFileURL(value.replace(/\/$/, '') + '/');
const APP = process.env.APP88_CANDIDATE_ROOT ? asRoot(process.env.APP88_CANDIDATE_ROOT) : new URL('../', import.meta.url);
const ORIGINAL = asRoot(process.env.APP88_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro');
const infraHere = createRequire(new URL('package.json', APP));
const infraOriginal = createRequire(new URL('package.json', ORIGINAL));
function dependency(name: string): any {
  try { return infraHere(name); }
  catch (e: any) { if (e?.code !== 'MODULE_NOT_FOUND') throw e; return infraOriginal(name); }
}
const ts: typeof import('typescript') = dependency('typescript');
const { z } = dependency('zod');
const { hashKey } = dependency('@tanstack/react-query');
const HEAD = '2cbe85210fa2c404a0b0c8b1ebd2054e2fdf0ddd';
const PAGES = ['ContasPagar', 'Dashboard', 'Relatorios'] as const;
type Page = typeof PAGES[number];
const HASH: Record<Page, string> = {
  ContasPagar: '3dbd97f5a61e4fa12b8e17200e1b34d45e0caf45a671c3f7dc87370b06c27890',
  Dashboard: '90360fd7eeb183ee2e401804dc421af32d5387847bc4febee5bc08e25a013f59',
  Relatorios: '212e2d73802b662797db31f029d85ed074d44631bafbf001328fc4e0c230288f',
};
const NOW = '2026-11-30T12:00:00.000Z', DAY = '2026-11-30', OWNER = 17;
const AUTH = 'auth.me', CAPS = 'contasPagar.capacidades', LIST = 'contasPagar.listar';
const SUMMARY = 'contasPagar.resumo', ACCOUNTS = 'caixa.contasParaOperacao37';
const KPI = 'dashboard.kpis', CASH = 'dashboard.resumoCaixa', REPORT = 'dashboard.relatorioFinanceiro';
const READERS = [KPI, CASH, 'dashboard.fluxoMensal', 'dashboard.tendenciaJuros', 'dashboard.scoreNegocio', 'dashboard.parcelasHoje', 'dashboard.parcelasAtrasadas', 'dashboard.precisaAtencao'];
const LOCAL = [
  ['dashboard.parcelasHoje', 'Tentar parcelas de hoje'],
  ['dashboard.parcelasAtrasadas', 'Tentar parcelas atrasadas'],
  ['dashboard.precisaAtencao', 'Tentar alertas'],
  ['dashboard.fluxoMensal', 'Tentar fluxo'],
  ['dashboard.tendenciaJuros', 'Tentar tendência'],
  ['dashboard.scoreNegocio', 'Tentar score'],
] as const;
function pageAst(page: Page, base = APP) {
  const path = `client/src/pages/${page}.tsx`, text = readFileSync(new URL(path, base), 'utf8');
  if (base === ORIGINAL) expect(createHash('sha256').update(text).digest('hex'), `${HEAD}:${path}`).toBe(HASH[page]);
  return ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function pureAst(path: string, base: URL) {
  return ts.createSourceFile(path, readFileSync(new URL(path, base), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}
function body(file: TS.SourceFile) {
  // Somente imports/exports externos são retirados; os corpos reais ficam intactos.
  return file.statements.filter(s => !ts.isImportDeclaration(s) && !ts.isExportDeclaration(s) && !ts.isExportAssignment(s))
    .map(s => s.getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
}
function nodeText(file: TS.SourceFile, name: string): string {
  const found = file.statements.filter(s => ts.isFunctionDeclaration(s) && s.name?.text === name ||
    ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && d.name.text === name));
  expect(found, `Binding APP único ${name}`).toHaveLength(1);
  return found[0].getText(file);
}
function nestedFunction(file: TS.SourceFile, name: string): string {
  const found: TS.FunctionDeclaration[] = [];
  function visit(n: TS.Node) { if (ts.isFunctionDeclaration(n) && n.name?.text === name) found.push(n); ts.forEachChild(n, visit); }
  visit(file); expect(found, `Corpo real ${name}`).toHaveLength(1); return found[0].getText(file);
}
function deferred() {
  let resolve!: (v: any) => void, reject!: (e: any) => void;
  const promise = new Promise<any>((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject };
}
async function ticks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }
class Hooks {
  cursor = 0; slots: any[] = []; effects: (() => void)[] = []; dirty = false;
  useRef = (value: any) => { const i = this.cursor++; return this.slots[i] ??= { current: value }; };
  useState = (initial: any) => {
    const i = this.cursor++;
    if (!(i in this.slots)) this.slots[i] = typeof initial === 'function' ? initial() : initial;
    return [this.slots[i], (next: any) => { this.slots[i] = typeof next === 'function' ? next(this.slots[i]) : next; this.dirty = true; }];
  };
  useMemo = (fn: any, deps: any[]) => {
    const i = this.cursor++, old = this.slots[i];
    if (!old || deps.length !== old.deps.length || deps.some((v, n) => v !== old.deps[n])) this.slots[i] = { value: fn(), deps };
    return this.slots[i].value;
  };
  useEffect = (fn: any, deps: any[]) => {
    const i = this.cursor++, old = this.slots[i];
    if (!old || deps.length !== old.deps.length || deps.some((v, n) => v !== old.deps[n])) {
      this.slots[i] = { deps, cleanup: old?.cleanup };
      this.effects.push(() => { this.slots[i].cleanup?.(); this.slots[i].cleanup = fn(); });
    }
  };
}
type Element = { type: any; props: Record<string, any> };
function nodes(tree: any): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object' || !('type' in tree)) return [];
  // Radix é fronteira visual: conteúdo de modal fechado não é visível.
  if (tree.type === 'Dialog' && !tree.props.open) return [];
  return [tree, ...nodes(tree.props.children)];
}
function text(tree: any): string {
  if (Array.isArray(tree)) return tree.map(text).join(' ');
  if (tree && typeof tree === 'object' && 'type' in tree) {
    if (tree.type === 'Dialog' && !tree.props.open) return '';
    return text(tree.props.children);
  }
  return typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
}
const ready = (data: any, flags: any = {}) => ({ data, isLoading: false, isFetching: false, isError: false, error: null, ...flags });
const failed = (data?: any) => ready(data, { isError: true, error: new Error('Falha sintética de leitura88') });
const valid = (dados: any) => ({ status: 'validado', completo: true, dados });
function fullReport() {
  return { inicio: '2026-11-01', fim: DAY, hoje: DAY, completo: true, base: 'BASE_LEITURA88',
    ledger: valid({ entradas: 41.25, saidas: 10, saldo: 31.25, recebido: 41.25, quantidade: 1 }),
    fluxo: valid({ movimentos: [] }),
    dividas: valid({ aberto: 200, emAtraso: 40, abertoCentavos: 20000, atrasoCentavos: 4000, quantidade: 0, quantidadeAtrasadas: 0, parcelas: [] }),
    projecao: valid({ aberto: 100, quantidade: 0, parcelas: [] }),
    vinculos: valid({ contratos: [], clientes: [] }), extrato: null };
}
function fixture(page: Page, base = APP) {
  const hooks = new Hooks(), calls: { path: string; input: any; options: any }[] = [];
  const queries: { path: string; input: any; options: any }[] = [], notices: any[] = [];
  const forbidden = vi.fn((..._args: any[]): never => { throw Error('Fronteira proibida APP88: writer/rede/PDF/UUID'); });
  const getItem = vi.fn(() => null), storage = { getItem, setItem: forbidden, removeItem: forbidden };
  const jobs: Record<string, (() => Promise<any>) | undefined> = {};
  const kpis = { saldoTotal: 1234.56, capitalCirculacao: 100, recebidoHoje: 41.25, contratosAtivos: 1,
    totalReceber: 200, totalInadimplente: 40, qtdInadimplentes: 1, jurosPendentes: 10, qtdVenceHoje: 0, valorVenceHoje: 0 };
  const states: Record<string, any> = {
    [AUTH]: ready({ id: OWNER }), [CAPS]: ready({ prospectivasHabilitadas: true }),
    [LIST]: ready([{ id: 88, descricao: 'DESPESA_RECUPERADA_88', valor: '41.25', categoria: 'outros', dataVencimento: DAY, status: 'pendente', podePagar: true }]),
    [SUMMARY]: ready({ totalPendente: '41.25', qtdPendente: 1, totalAtrasado: '0.00', qtdAtrasado: 0, totalPago: '0.00', qtdPago: 0 }),
    [ACCOUNTS]: ready({ empresaId: OWNER, contas: [{ id: 1, nome: 'CONTA_RECUPERADA_88', tipo: 'caixa' }] }),
    [KPI]: ready(kpis), [CASH]: ready(kpis), [REPORT]: ready(fullReport()),
    'cobradores.me': ready({ perfil: 'gestor' }),
    'dashboard.parcelasHoje': ready([]), 'dashboard.parcelasAtrasadas': ready([]),
    'dashboard.fluxoMensal': ready([]), 'dashboard.tendenciaJuros': ready([]),
    'dashboard.precisaAtencao': ready({ venceSemana: { qtd: 0, valor: 0 }, atrasados30: { qtd: 0, valor: 0 } }),
    'dashboard.scoreNegocio': ready({ score: 75, taxaRecebimento: 75, inadimplencia: 20, totalRecebido: 41.25, denominador: 200, dataReferencia: DAY, base: 'BASE_SCORE88' }),
  };
  const methods = new Map<string, (...args: any[]) => any>();
  function query(path: string, input: any, options: any) {
    if (!(path in states)) return forbidden();
    queries.push({ path, input, options });
    if (!methods.has(path)) methods.set(path, async () => {
      calls.push({ path, input, options });
      states[path].isFetching = true;
      try { if (jobs[path]) await jobs[path]!(); }
      catch (error) { Object.assign(states[path], { isError: true, error }); }
      finally { states[path].isFetching = false; }
      return states[path];
    });
    return { ...states[path], refetch: methods.get(path) };
  }
  const rpc = (parts: string[] = []): any => new Proxy({}, { get(_target, key: string) {
    if (key === 'then') return undefined;
    if (key === 'useQuery') return (input: any, options: any) => query(parts.join('.'), input, options);
    if (key === 'useUtils') return () => rpc(['utils']);
    if (key === 'useMutation') return () => ({ mutate: forbidden, mutateAsync: forbidden, isPending: false });
    if (['invalidate', 'setData', 'fetch', 'query', 'mutate', 'mutateAsync'].includes(key)) return forbidden;
    return rpc([...parts, key]);
  } });
  class FixedDate extends Date {
    constructor(value?: string | number) { super(value === undefined ? NOW : value); }
    static now() { return new Date(NOW).getTime(); }
    static UTC = Date.UTC; static parse = Date.parse;
  }
  const context = createContext({ Date: FixedDate, console, fetch: forbidden, XMLHttpRequest: forbidden,
    WebSocket: forbidden, setTimeout: forbidden, setInterval: forbidden, crypto: { randomUUID: forbidden },
    window: { sessionStorage: storage, open: forbidden }, document: new Proxy({}, { get: forbidden }) });
  function compile(code: string, bindings: Record<string, any>) {
    const result = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.None, jsx: ts.JsxEmit.React }, reportDiagnostics: true });
    expect(result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
    const fn = new Script(`(function(${Object.keys(bindings).join(',')}) { ${result.outputText}\n})`)
      .runInContext(context, { timeout: 5000 });
    return fn(...Object.values(bindings));
  }
  // Domínios puros reais, extraídos do mesmo root da página (sem import de servidor).
  const pure = (path: string, names: string[], bindings: Record<string, any> = {}) =>
    compile(body(pureAst(`shared/${path}.ts`, base)) + `\nreturn {${names.join(',')}};`, bindings);
  const finance = pure('finance', ['formatarMoeda', 'calcularValorAbertoParcela']);
  const caixa = pure('caixa', ['calcularSaldoAtual']);
  const portfolio = pure('dashboardPortfolio', ['saudeCarteiraDashboard', 'valorAbertoDashboard'], { ...finance, ...caixa });
  const reporting = pure('reporting', ['abertoCentavosRelatorio', 'adicionarDiasRelatorio', 'atrasadaRelatorio', 'dataRelatorio', 'formatarDataRelatorio', 'hojeRelatorio', 'leituraValidada', 'resumirLedgerRelatorio'], portfolio);
  const recovery = pure('financialIntentRecovery', ['assertRecoveryEvidence', 'canCloseRejectedIntent'], { z });
  const intent = pure('despesasIntent', ['DespesasIntentStore', 'criarDespesaPayload', 'pagarDespesaPayload', 'estornarDespesaPayload', 'diaCivilBrt', 'dinheiroDespesa', 'moedaDespesa'], { z, ...recovery });
  const React = { Fragment: 'Fragment', createElement(type: any, props: any, ...children: any[]) {
    const p = { ...props, children };
    return typeof type === 'function' ? type(p) : { type, props: p };
  } };
  const hooksAPI = { useRef: hooks.useRef, useState: hooks.useState, useEffect: hooks.useEffect, useMemo: hooks.useMemo };
  const bindings: Record<string, any> = { React };
  const file = pageAst(page, base);
  for (const entry of file.statements) {
    if (!ts.isImportDeclaration(entry) || !ts.isStringLiteral(entry.moduleSpecifier)) continue;
    const spec = entry.moduleSpecifier.text, clause = entry.importClause;
    if (!clause || clause.isTypeOnly) continue;
    let values: Record<string, any> | undefined;
    if (spec === 'react') values = hooksAPI;
    else if (spec === '@tanstack/react-query') values = { hashKey };
    else if (spec === '@/lib/trpc') values = { trpc: rpc() };
    else if (spec === 'react-i18next') values = { useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt' } }) };
    else if (spec === 'wouter') values = { useLocation: () => ['/', forbidden] };
    else if (spec === 'sonner') values = { toast: { success: (...a: any[]) => notices.push(['success', ...a]), error: (...a: any[]) => notices.push(['error', ...a]) } };
    else if (spec.endsWith('/finance')) values = finance;
    else if (spec.endsWith('/dashboardPortfolio')) values = portfolio;
    else if (spec.endsWith('/reporting')) values = reporting;
    else if (spec.endsWith('/financialIntentRecovery')) values = recovery;
    else if (spec.endsWith('/despesasIntent')) values = intent;
    else if (spec === 'jspdf' || spec === 'jspdf-autotable') values = { default: forbidden };
    else if (!spec.startsWith('@/components/') && spec !== 'lucide-react' && spec !== 'recharts') throw Error(`Import não autorizado no harness: ${spec}`);
    if (clause.name) bindings[clause.name.text] = values ? values.default : clause.name.text;
    if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) for (const item of clause.namedBindings.elements) {
      if (item.isTypeOnly) continue;
      const name = item.propertyName?.text ?? item.name.text;
      if (values && !(name in values)) throw Error(`Binding real ausente: ${spec}:${name}`);
      bindings[item.name.text] = values ? values[name] : name;
    }
  }
  const component = compile(body(file) + `\nreturn ${page};`, bindings);
  let tree: any;
  function render(effects = true): any {
    let frames = 0;
    do {
      hooks.dirty = false; hooks.cursor = 0; tree = component();
      if (effects) hooks.effects.splice(0).forEach(fn => fn());
      if (++frames > 20) throw Error('Loop de render no harness88');
    } while (effects && hooks.dirty);
    return tree;
  }
  const buttons = () => nodes(tree).filter(n => n.type === 'Button');
  const button = (label: string) => {
    const matches = buttons().filter(n => text(n).trim() === label);
    expect(matches, `Botão real: ${label}`).toHaveLength(1); return matches[0];
  };
  function click(label: string) { const n = button(label); expect(!!n.props.disabled, label).toBe(false); n.props.onClick(); render(); }
  return { states, jobs, calls, queries, forbidden, notices, storage, hooks, render, button, buttons, click,
    text: () => text(tree), nodes: () => nodes(tree), paths: () => calls.map(c => c.path),
    noSideEffects() { expect(forbidden).not.toHaveBeenCalled(); expect(notices.filter(n => n[0] === 'success')).toEqual([]); },
  };
}

// Caracterização RED: o original é carregado do root original, com hash fixo,
// não do candidato, sem it.fails e sem alterar/relaxar qualquer assert antigo.
describe('APP88 RED causal — corpos originais exatos do HEAD', () => {
  it('despesas: alertas originais não oferecem refetch de capacidades nem Caixa', () => {
    const f = fixture('ContasPagar', ORIGINAL);
    f.states[CAPS] = failed({ prospectivasHabilitadas: true }); f.states[ACCOUNTS] = failed(f.states[ACCOUNTS].data);
    f.render(); expect(f.text()).toContain('Escritas bloqueadas.');
    expect(f.buttons().some(n => text(n).trim() === 'Tentar disponibilidade')).toBe(false);
    // Capacidade stale não libera pagamento; modal é aberto somente pelo handler de UI para inspecionar o erro.
    const open = f.buttons().find(n => text(n).includes('Registrar pagamento atômico'))!;
    expect(open.props.disabled).toBe(true); open.props.onClick(); f.render();
    expect(f.text()).toContain('Não é lista vazia.');
    expect(f.buttons().some(n => text(n).trim() === 'Tentar contas de Caixa')).toBe(false);
    expect(f.calls).toEqual([]); f.noSideEffects();
  });
  it('Dashboard: gesto antigo alcança cinco fontes, não Hoje/Atrasadas/Atenção', async () => {
    const f = fixture('Dashboard', ORIGINAL); f.states[KPI] = failed(f.states[KPI].data); f.render();
    f.click('Tentar novamente'); await ticks();
    expect(f.paths()).toEqual(READERS.slice(0, 5));
    for (const path of READERS.slice(5)) expect(f.paths()).not.toContain(path);
    f.noSideEffects();
  });
  it('Dashboard: KPI recuperado remove banner e não há retries nos seis blocos em erro', () => {
    const f = fixture('Dashboard', ORIGINAL); for (const [path] of LOCAL) f.states[path] = failed(f.states[path].data);
    f.render(); expect(f.buttons().some(n => text(n).trim() === 'Tentar novamente')).toBe(false);
    for (const [, label] of LOCAL) expect(f.buttons().some(n => text(n).trim() === label)).toBe(false);
    expect(f.calls).toEqual([]); f.noSideEffects();
  });
  it('Relatórios: erro original bloqueia PDF mas não possui recuperação explícita de leitura', () => {
    const f = fixture('Relatorios', ORIGINAL); f.states[REPORT] = failed(fullReport()); f.render();
    expect(f.text()).toContain('Nenhum zero é presumido.');
    expect(f.button('Exportar Relatório PDF').props.disabled).toBe(true);
    expect(f.buttons().some(n => text(n).trim() === 'Tentar leituras indisponíveis')).toBe(false);
    expect(f.calls).toEqual([]); f.noSideEffects();
  });
});

describe('APP88 GREEN exigido — despesas', () => {
  it('capacidades: gesto local consulta só capacidades, não escreve, e não faz refetch no mount', async () => {
    const f = fixture('ContasPagar'); f.states[CAPS] = failed({ prospectivasHabilitadas: true }); f.render();
    expect(f.calls).toEqual([]); expect(f.button('Nova despesa').props.disabled).toBe(true);
    const wait = deferred(); f.jobs[CAPS] = () => wait.promise;
    f.click('Tentar disponibilidade'); expect(f.paths()).toEqual([CAPS]);
    const busy = f.button('Tentar disponibilidade'); expect(busy.props.disabled).toBe(true);
    busy.props.onClick(); expect(f.paths()).toEqual([CAPS]);
    expect(f.button('Nova despesa').props.disabled).toBe(true);
    // Uma rejeição de refetch continua como erro local, sem falso vazio nem writer.
    wait.reject(new Error('Falha de capacidade88')); await ticks(); f.render();
    expect(f.button('Tentar disponibilidade').props.disabled).toBe(false);
    f.jobs[CAPS] = async () => { Object.assign(f.states[CAPS], ready({ prospectivasHabilitadas: true })); };
    f.click('Tentar disponibilidade'); await ticks(); f.render();
    expect(f.button('Nova despesa').props.disabled).toBe(false); expect(f.paths()).toEqual([CAPS, CAPS]);
    expect(f.paths()).not.toContain(AUTH); f.noSideEffects();
  });
  it('Caixa: erro no modal tem retry local, bloqueia baixa e preserva seleção/intenção sem nova ação financeira', async () => {
    const f = fixture('ContasPagar'); const good = f.states[ACCOUNTS].data;
    f.states[ACCOUNTS] = failed(good); f.render(); f.click('Registrar pagamento atômico');
    expect(f.text()).toContain('Não é lista vazia.'); expect(f.text()).not.toContain('CONTA_RECUPERADA_88');
    expect(f.button('Confirmar baixa integral').props.disabled).toBe(true);
    const wait = deferred(); f.jobs[ACCOUNTS] = () => wait.promise; f.click('Tentar contas de Caixa');
    expect(f.paths()).toEqual([ACCOUNTS]); const busy = f.button('Tentar contas de Caixa');
    expect(busy.props.disabled).toBe(true); busy.props.onClick(); expect(f.paths()).toEqual([ACCOUNTS]);
    wait.resolve(undefined); await ticks(); Object.assign(f.states[ACCOUNTS], ready(good)); f.render();
    expect(f.text()).toContain('CONTA_RECUPERADA_88'); expect(f.button('Confirmar baixa integral').props.disabled).toBe(true);
    // Mais de uma conta não seria autoescolhida; mesmo aqui nenhuma confirmação é disparada pela recuperação.
    expect(f.storage.setItem).not.toHaveBeenCalled(); expect(f.storage.removeItem).not.toHaveBeenCalled(); f.noSideEffects();
  });
  it.each([[SUMMARY, 'Resumo de despesas'], [LIST, 'Lista de despesas']] as const)('retry existente %s também usa isFetching local', async (path, aria) => {
    const f = fixture('ContasPagar'); f.states[path] = failed(f.states[path].data); f.render();
    const wait = deferred(); f.jobs[path] = () => wait.promise;
    const section = f.nodes().find(n => n.props['aria-label'] === aria)!;
    const retry = nodes(section).find(n => n.type === 'Button' && text(n).trim() === 'Tentar consulta')!;
    expect(retry.props.disabled).toBe(false); retry.props.onClick(); f.render();
    const sectionBusy = f.nodes().find(n => n.props['aria-label'] === aria)!;
    const busy = nodes(sectionBusy).find(n => n.type === 'Button' && text(n).trim() === 'Tentar consulta')!;
    expect(busy.props.disabled).toBe(true); busy.props.onClick(); expect(f.paths()).toEqual([path]);
    wait.resolve(undefined); await ticks(); f.noSideEffects();
  });
  it('fetch e erro escondem resumo/lista/contas stale, inclusive descrição dos modais', () => {
    const f = fixture('ContasPagar'); f.render(); f.click('Registrar pagamento atômico');
    for (const path of [LIST, SUMMARY, ACCOUNTS]) f.states[path].isFetching = true;
    f.render(); expect(f.text()).not.toContain('DESPESA_RECUPERADA_88'); expect(f.text()).not.toContain('CONTA_RECUPERADA_88');
    expect(f.text()).not.toContain('R$ 41,25'); expect(f.button('Confirmar baixa integral').props.disabled).toBe(true);
    for (const path of [LIST, SUMMARY, ACCOUNTS]) f.states[path] = failed(f.states[path].data);
    f.render(); expect(f.text()).not.toContain('DESPESA_RECUPERADA_88'); expect(f.text()).not.toContain('R$ 41,25'); f.noSideEffects();
  });
  it('sem sessão e A→B→A: retry capturado de A antigo não consulta nem injeta efeitos', () => {
    const f = fixture('ContasPagar'); f.states[CAPS] = failed(); f.render();
    const stale = f.button('Tentar disponibilidade').props.onClick;
    f.states[AUTH] = ready({ id: OWNER + 1 }); f.render(); f.states[AUTH] = ready({ id: OWNER }); f.render();
    stale(); expect(f.calls).toEqual([]);
    f.states[AUTH] = failed({ id: OWNER }); f.render();
    expect(f.buttons().some(n => text(n).trim() === 'Tentar disponibilidade')).toBe(false);
    expect(f.queries.filter(q => q.path === CAPS).at(-1)?.options.enabled).toBe(false);
    expect(f.paths()).not.toContain(AUTH); f.noSideEffects();
  });
  it('fetch de resumo independente não bloqueia retry de capacidades e não força auth no mount', () => {
    const f = fixture('ContasPagar'); f.states[CAPS] = failed(); f.states[SUMMARY].isFetching = true;
    f.render(); expect(f.button('Tentar disponibilidade').props.disabled).toBe(false);
    expect(f.calls).toEqual([]);
    const authQueries = f.queries.filter(q => q.path === AUTH);
    expect(authQueries.length).toBeGreaterThan(0);
    expect(authQueries.every(q => q.options.retry === false)).toBe(true); f.noSideEffects();
  });
});

describe('APP88 GREEN exigido — Dashboard', () => {
  it('gesto existente alcança as oito leituras, isFetching de qualquer uma bloqueia repetição, sem relatório WhatsApp', async () => {
    const f = fixture('Dashboard'); f.states[KPI] = failed(f.states[KPI].data); f.render(); expect(f.calls).toEqual([]);
    const wait = deferred(); for (const path of READERS) f.jobs[path] = () => wait.promise;
    f.click('Tentar novamente'); expect(f.paths()).toEqual(READERS);
    const busy = f.button('Tentar novamente'); expect(busy.props.disabled).toBe(true); busy.props.onClick(); expect(f.paths()).toEqual(READERS);
    wait.resolve(undefined); await ticks(); f.render(); expect(f.button('Tentar novamente').props.disabled).toBe(false); f.noSideEffects();
  });
  it.each(READERS)('banner global usa isFetching de %s antes do clique, sem iniciar outra leitura', path => {
    const f = fixture('Dashboard'); f.states[KPI] = failed(f.states[KPI].data); f.states[path].isFetching = true;
    f.render(); const busy = f.button('Tentar novamente'); expect(busy.props.disabled).toBe(true);
    busy.props.onClick(); expect(f.calls).toEqual([]); f.noSideEffects();
  });
  it.each(LOCAL)('KPI recuperado: retry de %s permanece local e não depende do banner', async (path, label) => {
    const f = fixture('Dashboard'); f.states[KPI] = failed(f.states[KPI].data); f.states[path] = failed(f.states[path].data); f.render();
    Object.assign(f.states[KPI], ready(f.states[KPI].data)); f.render();
    expect(f.buttons().some(n => text(n).trim() === 'Tentar novamente')).toBe(false);
    const wait = deferred(); f.jobs[path] = () => wait.promise; f.click(label); expect(f.paths()).toEqual([path]);
    const busy = f.button(label); expect(busy.props.disabled).toBe(true); busy.props.onClick(); expect(f.paths()).toEqual([path]);
    wait.reject(new Error('Erro local persistente88')); await ticks(); f.render(); expect(f.button(label).props.disabled).toBe(false);
    f.jobs[path] = async () => { Object.assign(f.states[path], ready(f.states[path].data)); };
    f.click(label); await ticks(); f.render(); expect(f.buttons().some(n => text(n).trim() === label)).toBe(false); f.noSideEffects();
  });
  it('fallback Caixa possui retry local e não dispara KPI/WhatsApp', async () => {
    const f = fixture('Dashboard'); f.states[KPI] = failed(f.states[KPI].data); f.states[CASH] = failed(f.states[CASH].data); f.render();
    const wait = deferred(); f.jobs[CASH] = () => wait.promise; f.click('Tentar Caixa'); expect(f.paths()).toEqual([CASH]);
    const busy = f.button('Tentar Caixa'); expect(busy.props.disabled).toBe(true); busy.props.onClick(); expect(f.paths()).toEqual([CASH]);
    wait.resolve(undefined); await ticks(); f.noSideEffects();
  });
  it.each(['error', 'fetch'] as const)('%s não mostra listas/gráficos/score/valores stale nem falsos vazios', mode => {
    const f = fixture('Dashboard');
    f.states['dashboard.parcelasHoje'].data = [{ id: 1, clienteNome: 'STALE_HOJE88', numeroParcela: 1, totalParcelas: 2, valorOriginal: 999 }];
    f.states['dashboard.parcelasAtrasadas'].data = [{ id: 2, clienteNome: 'STALE_ATRASADAS88', diasAtraso: 9, valorAtualizado: 999 }];
    f.states['dashboard.precisaAtencao'].data = { venceSemana: { qtd: 999, valor: 9876.54 }, atrasados30: { qtd: 999, valor: 9876.54 } };
    for (const path of READERS) Object.assign(f.states[path], mode === 'error' ? failed(f.states[path].data) : { isFetching: true });
    f.render(); const shown = f.text();
    expect(shown).not.toContain('STALE_HOJE88'); expect(shown).not.toContain('STALE_ATRASADAS88');
    expect(shown).not.toContain('9.876,54'); expect(shown).not.toContain('1.234,56'); expect(shown).not.toContain('BASE_SCORE88');
    expect(shown).not.toContain('common.noData');
    expect(f.nodes().some(n => n.type === 'AreaChart' || n.type === 'BarChart')).toBe(false); f.noSideEffects();
  });
  it('retries dos blocos não são travados por fetch de outra consulta; koletor mantém guards visuais', () => {
    const f = fixture('Dashboard'); f.states['dashboard.parcelasHoje'] = failed(); f.states['dashboard.scoreNegocio'].isFetching = true;
    f.render(); expect(f.button('Tentar parcelas de hoje').props.disabled).toBe(false);
    f.states['cobradores.me'].data = { perfil: 'koletor' }; f.states[KPI] = failed(); f.states['dashboard.precisaAtencao'] = failed(); f.render();
    expect(f.buttons().some(n => ['Tentar novamente', 'Tentar alertas', 'Tentar score'].includes(text(n).trim()))).toBe(false); f.noSideEffects();
  });
});

describe('APP88 GREEN exigido — Relatórios somente leitura', () => {
  it('recupera só consultas em erro, sem PDF, invalidação, alteração de filtros ou novos totais', async () => {
    const f = fixture('Relatorios'); f.states[REPORT] = failed(fullReport()); f.states[KPI] = failed(f.states[KPI].data); f.states[CASH] = failed(f.states[CASH].data);
    f.render(); expect(f.calls).toEqual([]); expect(f.button('Exportar Relatório PDF').props.disabled).toBe(true);
    const wait = deferred(); for (const path of [REPORT, KPI, CASH]) f.jobs[path] = () => wait.promise;
    const before = f.queries.find(q => q.path === REPORT)!.input;
    f.click('Tentar leituras indisponíveis'); expect(f.paths()).toEqual([REPORT, KPI, CASH]);
    const busy = f.button('Tentar leituras indisponíveis'); expect(busy.props.disabled).toBe(true); busy.props.onClick(); expect(f.paths()).toEqual([REPORT, KPI, CASH]);
    expect(f.queries.filter(q => q.path === REPORT).at(-1)!.input).toEqual(before);
    expect(f.button('Exportar Relatório PDF').props.disabled).toBe(true);
    wait.resolve(undefined); await ticks(); Object.assign(f.states[REPORT], ready(fullReport())); Object.assign(f.states[KPI], ready(f.states[KPI].data)); f.render();
    expect(f.button('Exportar Relatório PDF').props.disabled).toBe(false);
    expect(f.text()).toContain('31,25'); expect(f.buttons().some(n => text(n).trim() === 'Tentar leituras indisponíveis')).toBe(false); f.noSideEffects();
  });
  it.each([{ paths: [REPORT] }, { paths: [KPI] }, { paths: [KPI, CASH] }])('não refaz fontes saudáveis: $paths', async ({ paths: failedPaths }) => {
    const f = fixture('Relatorios'); for (const path of failedPaths) f.states[path] = failed(f.states[path].data);
    f.render(); f.click('Tentar leituras indisponíveis'); await ticks();
    expect(f.paths()).toEqual(failedPaths); f.noSideEffects();
  });
  it('seção semanticamente indisponível pode ser relida, PDF continua bloqueado e dados stale somem no fetch', async () => {
    const f = fixture('Relatorios'), partial = fullReport();
    (partial as any).dividas = { status: 'indisponivel', completo: false, motivo: 'Conferência de dívida88' }; partial.completo = false;
    f.states[REPORT] = ready(partial); f.render(); expect(f.button('Exportar Relatório PDF').props.disabled).toBe(true);
    expect(f.text()).toContain('41,25'); const wait = deferred(); f.jobs[REPORT] = () => wait.promise;
    f.click('Tentar leituras indisponíveis'); expect(f.paths()).toEqual([REPORT]);
    expect(f.button('Tentar leituras indisponíveis').props.disabled).toBe(true); expect(f.button('Exportar Relatório PDF').props.disabled).toBe(true);
    // O KPI independente pode continuar com recebidoHoje, mas o ledger do período não aparece.
    expect(f.text()).not.toContain('31,25'); expect(f.text()).not.toContain('BASE_LEITURA88');
    wait.resolve(undefined); await ticks(); f.noSideEffects();
  });
  it('período inválido não faz refetch manual da consulta desabilitada; recuperação KPI permanece independente', async () => {
    const f = fixture('Relatorios'); f.states[REPORT] = failed(fullReport()); f.states[KPI] = failed(f.states[KPI].data); f.render();
    const input = f.nodes().find(n => n.type === 'Input' && n.props.value === '2026-11-01')!;
    input.props.onChange({ target: { value: '2026-13-99' } }); f.render();
    expect(f.queries.filter(q => q.path === REPORT).at(-1)!.options.enabled).toBe(false);
    expect(f.button('Exportar Relatório PDF').props.disabled).toBe(true);
    f.click('Tentar leituras indisponíveis'); await ticks(); expect(f.paths()).toEqual([KPI]); f.noSideEffects();
  });
  it('fetch de fonte saudável não bloqueia retry local de outra em erro', async () => {
    const f = fixture('Relatorios'); f.states[REPORT] = failed(fullReport()); f.states[KPI].isFetching = true; f.render();
    expect(f.button('Tentar leituras indisponíveis').props.disabled).toBe(false);
    f.click('Tentar leituras indisponíveis'); await ticks(); expect(f.paths()).toEqual([REPORT]); f.noSideEffects();
  });
});

describe('APP88 preservação estrutural — não substitui prova runtime', () => {
  it('corpos financeiros/owner/sessão/journal e options de despesas não mudam', () => {
    const before = pageAst('ContasPagar', ORIGINAL), after = pageAst('ContasPagar');
    for (const name of ['enviar', 'reconciliar', 'encerrarRejeitada', 'iniciar', 'novaDespesa', 'baixa', 'devolucao', 'originaisEncerrados', 'selecionarEdicao', 'sync']) {
      expect(nestedFunction(after, name), name).toBe(nestedFunction(before, name));
    }
    // O componente69 e seu timeout são explicitamente fora desta unidade.
    const jsx69 = (file: TS.SourceFile) => {
      const found: TS.Node[] = []; function visit(n: TS.Node) {
        if (ts.isJsxSelfClosingElement(n) && n.tagName.getText(file) === 'EdicaoDespesa69') found.push(n); ts.forEachChild(n, visit);
      } visit(file); expect(found).toHaveLength(1); return found[0].getText(file);
    };
    expect(jsx69(after)).toBe(jsx69(before));
  });
  it('PDF, guards de exportabilidade e fórmulas/totais de relatórios permanecem byte-a-byte', () => {
    const before = pageAst('Relatorios', ORIGINAL), after = pageAst('Relatorios');
    for (const name of ['exportarRelatorioPDF', 'exportarExtratoPDF']) expect(nestedFunction(after, name)).toBe(nestedFunction(before, name));
    for (const name of ['exportavel', 'relatorio', 'ledger', 'fluxo', 'dividas', 'projecao', 'vinculos', 'extrato', 'fluxoData']) {
      const find = (file: TS.SourceFile) => {
        const found: TS.VariableDeclaration[] = []; function visit(n: TS.Node) {
          if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === name) found.push(n); ts.forEachChild(n, visit);
        } visit(file); expect(found, name).toHaveLength(1); return found[0].getText(file);
      };
      expect(find(after), name).toBe(find(before));
    }
  });
  it('helpers de apresentação Dashboard mantêm fórmulas reais', () => {
    const before = pageAst('Dashboard', ORIGINAL), after = pageAst('Dashboard');
    for (const name of ['KPICard', 'ScoreCircle', 'StatusBadge']) expect(nodeText(after, name)).toBe(nodeText(before, name));
  });
});
