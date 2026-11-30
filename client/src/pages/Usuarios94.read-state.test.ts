// @vitest-environment node
/** APP94 privado — PREPARADO, NÃO EXECUTADO.
 * Componente Usuarios INTEIRO, imports reais transpiled em CommonJS e helpers
 * reais em VM: módulos whitelisted, hooks, JSX e tRPC somente em memória.
 * O default i18n é um stub __esModule com language='pt'; useTranslation também
 * fornece {t: key => key, i18n: {language: 'pt'}}. Não certifica i18n real.
 * Original92 Usuarios é reconstruído por QUATRO inversas literais e SHA integral.
 * Doctor de rota lê client/src/App.tsx REAL do futuro tree e examina somente AST;
 * não importa/executa App, router, owner/session, ENV ou financeiro.
 * Infra futura fornece vitest/typescript; nenhuma dependência do ROOT.
 * Não é ReactDOM/E2E/React Query real/transport; transições são injetadas.
 * Retry observado por argumentos, sem alegar abort/dedup/reconnect nativos.
 * Caracterização do defeito original é um teste comum, não it.fails/skip.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { Script, createContext } from 'node:vm';
import type * as TS from 'typescript';
import { describe, it, expect, vi } from 'vitest';

const APP = new URL('../../../', import.meta.url);
const PAGE = 'client/src/pages/Usuarios.tsx';
const FIXTURE = new URL('./Usuarios94.read-state.fixture.json', import.meta.url);
const PINNED_HEAD92 = '3a9be8cbf1f6dcc50a99a7d94aeed2f66a187cad'; // informado; não consultado via Git
const ORIGINAL92_SHA256 = '5c15fea4ce1a898c126b9fa1d101ac5c26e70f3a2a35517a91a7b786be1fa20f';
const requireHere = createRequire(new URL('package.json', APP));
const ts: typeof import('typescript') = requireHere('typescript');

type Region = { id: string; original: string; candidate: string };
type ReadFixture = {
  version: number;
  page: string;
  original: { headInformed: string; sha256: string; bytes: number };
  candidate: { sha256: string; bytes: number };
  regions: Region[];
};
function hash(bytes: string | Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}
function literals(source: string, needle: string): number {
  if (!needle) throw Error('Inversa vazia é proibida');
  return source.split(needle).length - 1;
}
function replaceOnce(source: string, from: string, to: string): string {
  expect(literals(source, from), 'Região literal deve ocorrer uma única vez').toBe(1);
  return source.replace(from, () => to); // função evita interpretação de $ nos bytes
}
function sources(): { candidate: string; original: string; pin: ReadFixture } {
  const pin = JSON.parse(readFileSync(FIXTURE, 'utf8')) as ReadFixture;
  expect(pin.version).toBe(1); expect(pin.page).toBe(PAGE);
  expect(pin.original.headInformed).toBe(PINNED_HEAD92);
  expect(pin.original.sha256).toBe(ORIGINAL92_SHA256);
  expect(pin.regions.map(region => region.id)).toEqual(['query-list', 'query-performance', 'jsx-list-prefix', 'jsx-performance-prefix']);
  const bytes = readFileSync(new URL(PAGE, APP));
  expect(bytes.byteLength).toBe(pin.candidate.bytes);
  expect(hash(bytes)).toBe(pin.candidate.sha256);
  const candidate = bytes.toString('utf8');
  expect(Buffer.from(candidate).equals(bytes), 'UTF-8 deve preservar bytes integrais').toBe(true);
  let original = candidate;
  for (const region of pin.regions) original = replaceOnce(original, region.candidate, region.original);
  expect(Buffer.byteLength(original)).toBe(pin.original.bytes);
  expect(hash(original)).toBe(ORIGINAL92_SHA256);
  let forward = original;
  for (const region of pin.regions) forward = replaceOnce(forward, region.original, region.candidate);
  expect(forward).toBe(candidate);
  return { candidate, original, pin };
}
function parse(source: string): TS.SourceFile {
  return ts.createSourceFile(PAGE, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function component(file: TS.SourceFile): TS.FunctionDeclaration {
  const found = file.statements.filter((statement): statement is TS.FunctionDeclaration =>
    ts.isFunctionDeclaration(statement) && statement.name?.text === 'Usuarios');
  expect(found).toHaveLength(1); expect(found[0].body).toBeDefined();
  return found[0];
}
function walk(node: TS.Node, predicate: (node: TS.Node) => boolean): TS.Node[] {
  const found: TS.Node[] = [];
  function visit(current: TS.Node): void {
    if (predicate(current)) found.push(current);
    ts.forEachChild(current, visit);
  }
  visit(node); return found;
}
function appSource(file: TS.SourceFile): string {
  // Sem fatias, cópias de lógica ou remoção de imports: fonte TSX inteira real.
  return file.getFullText();
}

// Sem any recursivo ou getters inferidos: fronteiras desconhecidas são unknown.
type Tree = Element | Tree[] | string | number | boolean | null | undefined;
type Element = { type: string; props: Record<string, unknown>; children: Tree[] };
function isElement(value: Tree): value is Element {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function elements(tree: Tree): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(child => elements(child));
  if (!isElement(tree)) return [];
  // Um Dialog falso fechado conserva sua árvore JSX, mas não a torna visível.
  if (tree.type === 'Dialog' && tree.props.open !== true) return [tree];
  return [tree, ...tree.children.flatMap(child => elements(child))];
}
function visible(tree: Tree): string {
  if (Array.isArray(tree)) return tree.map(child => visible(child)).join(' ');
  if (isElement(tree)) {
    if (tree.type === 'Dialog' && tree.props.open !== true) return '';
    return visible(tree.children);
  }
  return typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
}
function snapshot(tree: Tree): unknown {
  if (Array.isArray(tree)) return tree.map(child => snapshot(child));
  if (!isElement(tree)) return tree;
  return {
    type: tree.type,
    props: Object.fromEntries(Object.entries(tree.props).map(([key, value]) =>
      [key, typeof value === 'function' ? '[handler real]' : value])),
    children: tree.children.map(child => snapshot(child)),
  };
}
function snapshotBytes(tree: Tree): Buffer {
  const serialized = JSON.stringify(snapshot(tree));
  if (serialized === undefined) throw Error('Snapshot serializado ausente');
  return Buffer.from(serialized, 'utf8');
}
function onlyButton(tree: Tree, label: string): Element {
  const found = elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === label);
  expect(found, label).toHaveLength(1); return found[0];
}
function click(button: Element): unknown {
  expect(button.props.disabled === true, 'Botão observado deve estar habilitado').toBe(false);
  const handler = button.props.onClick;
  if (typeof handler !== 'function') throw Error('Handler JSX real ausente');
  return (handler as () => unknown)();
}
class Hooks {
  cursor = 0;
  slots: unknown[] = [];
  writes: { index: number; value: unknown }[] = [];
  useState = <T,>(initial: T | (() => T)): [T, (next: T | ((previous: T) => T)) => void] => {
    const index = this.cursor++;
    if (!(index in this.slots)) this.slots[index] = typeof initial === 'function'
      ? (initial as () => T)() : initial;
    return [this.slots[index] as T, (next: T | ((previous: T) => T)): void => {
      const value = typeof next === 'function' ? (next as (previous: T) => T)(this.slots[index] as T) : next;
      this.slots[index] = value; this.writes.push({ index, value });
    }];
  };
  render(fn: () => Element): Element { this.cursor = 0; return fn(); }
}
type Cobrador = {
  id: number; nome: string; email: string | null; telefone: string | null;
  whatsapp: string | null; perfil: 'admin' | 'gerente' | 'koletor' | 'cobrador';
  ativo: boolean; limiteEmprestimo: string | null; comissaoPercentual: string | null;
  observacoes: string | null;
};
const ROWS: Cobrador[] = [
  { id: 921, nome: 'Ana ativa', email: 'ana@memoria.invalid', telefone: null, whatsapp: 'MEMORIA-921',
    perfil: 'koletor', ativo: true, limiteEmprestimo: '1200.50', comissaoPercentual: '2.75', observacoes: 'memória' },
  { id: 922, nome: 'Beto inativo', email: null, telefone: null, whatsapp: null,
    perfil: 'gerente', ativo: false, limiteEmprestimo: null, comissaoPercentual: null, observacoes: null },
];
type Performance = {
  koletor: Cobrador; comissao: number; totalEmprestado: number; qtdContratos: number;
  totalRecebido: number; totalInadimplente: number; qtdInadimplentes: number; taxaInadimplencia: number;
};
const PERF_ROWS: Performance[] = [
  { koletor: ROWS[0], comissao: 87.25, totalEmprestado: 1200.50, qtdContratos: 3,
    totalRecebido: 950, totalInadimplente: 150, qtdInadimplentes: 1, taxaInadimplencia: 2.75 },
  { koletor: ROWS[1], comissao: 0, totalEmprestado: 2000, qtdContratos: 4,
    totalRecebido: 300, totalInadimplente: 1700, qtdInadimplentes: 2, taxaInadimplencia: 120 },
];
type QueryState<T = Cobrador> = {
  data: T[] | undefined; isPending: boolean; isFetching: boolean; isError: boolean;
  fetchStatus: 'idle' | 'fetching' | 'paused';
};
function readState(overrides: Partial<QueryState> = {}): QueryState {
  return { data: undefined, isPending: false, isFetching: false, isError: false, fetchStatus: 'idle', ...overrides };
}
function performanceState(overrides: Partial<QueryState<Performance>> = {}): QueryState<Performance> {
  return { data: undefined, isPending: false, isFetching: false, isError: false, fetchStatus: 'idle', ...overrides };
}
type MutationName = 'create' | 'update' | 'delete';
type MutationCallbacks = { onSuccess: () => unknown; onError: (error: { message: string }) => unknown };
type QueryCall = { reader: 'list' | 'performance'; args: unknown[] };
type MutationCall = { name: MutationName; args: unknown[] };
function fixture(initial: QueryState, mode: 'candidate' | 'original' = 'candidate', initialPerformance: QueryState<Performance> = performanceState({ data: [] })) {
  const source = sources()[mode], file = parse(source), hooks = new Hooks();
  let state: QueryState = initial;
  let perfState: QueryState<Performance> = initialPerformance;
  const queries: QueryCall[] = [], mutations: MutationCall[] = [], refetches: unknown[][] = [], performanceRefetches: unknown[][] = [];
  const notices: { kind: 'success' | 'error'; message: string }[] = [];
  const registrations: { name: MutationName; callbacks: MutationCallbacks }[] = [];
  const forbidden = vi.fn((..._args: unknown[]): never => { throw Error('APP94 fronteira proibida'); });
  const refetch = (...args: unknown[]): Promise<undefined> => { refetches.push(args); return Promise.resolve(undefined); };
  const listResult = {
    get data(): Cobrador[] | undefined { return state.data; },
    get isPending(): boolean { return state.isPending; },
    get isFetching(): boolean { return state.isFetching; },
    get isError(): boolean { return state.isError; },
    get fetchStatus(): QueryState['fetchStatus'] { return state.fetchStatus; },
    // Realista: em pausa inicial isLoading=false, mas isPending=true.
    get isLoading(): boolean { return state.isPending && state.isFetching; },
    refetch,
  };
  const refetchPerformance = (...args: unknown[]): Promise<undefined> => {
    performanceRefetches.push(args); return Promise.resolve(undefined);
  };
  const performanceResult = {
    get data(): Performance[] | undefined { return perfState.data; },
    get isPending(): boolean { return perfState.isPending; },
    get isFetching(): boolean { return perfState.isFetching; },
    get isError(): boolean { return perfState.isError; },
    get fetchStatus(): QueryState<Performance>['fetchStatus'] { return perfState.fetchStatus; },
    get isLoading(): boolean { return perfState.isPending && perfState.isFetching; },
    refetch: refetchPerformance,
  };
  function mutation(name: MutationName) {
    return { useMutation: (callbacks: MutationCallbacks) => {
      registrations.push({ name, callbacks });
      return { isPending: false, mutate: (...args: unknown[]): void => { mutations.push({ name, args }); } };
    } };
  }
  const bindings: Record<string, unknown> = {
    useState: hooks.useState,
    useTranslation: () => ({ t: (key: string): string => key, i18n: { language: 'pt' } }),
    React: { createElement: (type: string, props: Record<string, unknown> | null, ...children: Tree[]): Element =>
      ({ type, props: props ?? {}, children }) },
    trpc: { cobradores: {
      list: { useQuery: (...args: unknown[]) => { queries.push({ reader: 'list', args }); return listResult; } },
      performance: { useQuery: (...args: unknown[]) => { queries.push({ reader: 'performance', args }); return performanceResult; } },
      create: mutation('create'), update: mutation('update'), delete: mutation('delete'),
    } },
    toast: {
      success: (message: string): void => { notices.push({ kind: 'success', message }); },
      error: (message: string): void => { notices.push({ kind: 'error', message }); },
    },
    Date, Intl, Promise,
    fetch: forbidden, XMLHttpRequest: forbidden, WebSocket: forbidden,
    document: undefined, window: undefined, navigator: undefined,
    localStorage: undefined, sessionStorage: undefined, process: undefined,
    require: forbidden, setTimeout: forbidden, setInterval: forbidden,
    console: { log: forbidden, error: forbidden, warn: forbidden },
  };
  for (const name of ['Card', 'CardContent', 'CardHeader', 'CardTitle', 'Button', 'Input', 'Label', 'Badge',
    'Dialog', 'DialogContent', 'DialogHeader', 'DialogTitle', 'DialogTrigger', 'Select', 'SelectContent',
    'SelectItem', 'SelectTrigger', 'SelectValue', 'Textarea', 'Users', 'Plus', 'Edit', 'TrendingUp',
    'DollarSign', 'AlertTriangle', 'Award']) bindings[name] = name;
  // Os caminhos são resolvidos SOMENTE neste whitelist; nenhum módulo do app é importado.
  const modules: Record<string, unknown> = {
    react: { __esModule: true, useState: hooks.useState, default: bindings.React },
    'react-i18next': { __esModule: true, useTranslation: bindings.useTranslation },
    '../i18n/i18n': { __esModule: true, default: { language: 'pt' } },
    '@/lib/trpc': { __esModule: true, trpc: bindings.trpc },
    sonner: { __esModule: true, toast: bindings.toast },
    'lucide-react': { __esModule: true, ...Object.fromEntries(
      ['Users', 'Plus', 'Edit', 'TrendingUp', 'DollarSign', 'AlertTriangle', 'Award'].map(name => [name, name])) },
  };
  for (const [path, names] of [
    ['card', ['Card', 'CardContent', 'CardHeader', 'CardTitle']],
    ['button', ['Button']], ['input', ['Input']], ['label', ['Label']], ['badge', ['Badge']],
    ['dialog', ['Dialog', 'DialogContent', 'DialogHeader', 'DialogTitle', 'DialogTrigger']],
    ['select', ['Select', 'SelectContent', 'SelectItem', 'SelectTrigger', 'SelectValue']],
    ['textarea', ['Textarea']],
  ] as [string, string[]][]) modules[`@/components/ui/${path}`] = {
    __esModule: true, ...Object.fromEntries(names.map(name => [name, name])),
  };
  const exportsObject: Record<string, unknown> = {};
  bindings.exports = exportsObject; bindings.module = { exports: exportsObject };
  bindings.require = (path: string): unknown => {
    if (!Object.prototype.hasOwnProperty.call(modules, path)) return forbidden(path);
    return modules[path];
  };
  const compiled = ts.transpileModule(appSource(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
    fileName: PAGE, reportDiagnostics: true,
  });
  expect(compiled.diagnostics?.filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const context = createContext(bindings, { codeGeneration: { strings: false, wasm: false } });
  const renderComponent = new Script(compiled.outputText + '\nmodule.exports.default;', {
    filename: `APP94-${mode}-Usuarios-entire.js`,
  }).runInContext(context, { timeout: 1000 }) as () => Element;
  function render(): Element { return hooks.render(renderComponent); }
  function setRead(next: QueryState): void { state = next; }
  function setPerformance(next: QueryState<Performance>): void { perfState = next; }
  function quiet(): void {
    expect(mutations).toEqual([]); expect(notices).toEqual([]); expect(forbidden).not.toHaveBeenCalled();
  }
  return { render, setRead, setPerformance, hooks, queries, mutations, refetches, performanceRefetches, notices, registrations, forbidden, quiet };
}
const EMPTY = 'Nenhum cobrador cadastrado ainda.';
const LOAD = 'Carregando cobradores...';
const ERROR = 'Não foi possível carregar os cobradores.';
function expectRead(tree: Element, kind: 'loading' | 'error' | 'empty' | 'rows'): void {
  const copy = visible(tree);
  expect(copy.includes(LOAD)).toBe(kind === 'loading');
  expect(copy.includes(ERROR)).toBe(kind === 'error');
  expect(copy.includes(EMPTY)).toBe(kind === 'empty');
  expect(elements(tree).filter(node => node.props.role === 'status')).toHaveLength(kind === 'loading' ? 1 : 0);
  expect(elements(tree).filter(node => node.props.role === 'alert')).toHaveLength(kind === 'error' ? 1 : 0);
  expect(elements(tree).filter(node => node.type === 'Card')).toHaveLength(kind === 'rows' ? ROWS.length : 0);
  expect(elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === 'Tentar novamente'))
    .toHaveLength(kind === 'error' ? 1 : 0);
  expect(elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === 'Adicionar primeiro cobrador'))
    .toHaveLength(kind === 'empty' ? 1 : 0);
  if (kind !== 'rows') for (const row of ROWS) expect(copy).not.toContain(row.nome);
}

// Base B adaptada: 20 casos expandidos (2 doctors + 2 caracterizações + 16 candidatos).
// Grupos adicionais abaixo são contados pelo preparador; não são resultados executados.
describe('APP94 doctors estáticos honestos: pins, quatro inversas e escopo de uma tela', () => {
  it('fixa bytes integrais candidato/original92 e prova ida/volta das quatro regiões', () => {
    const loaded = sources();
    expect(loaded.original).not.toBe(loaded.candidate);
    expect(loaded.pin.regions).toHaveLength(4);
    const region = loaded.pin.regions[2];
    expect(region.original).toContain('{cobradores.length === 0 && (');
    expect(region.original).toContain('{cobradores.map((k) => (');
    expect(region.candidate).toContain('{!carregandoLista && !erroLista && cobradores.map((k) => (');
  });
  it('extrai componente inteiro e conserva imports, mutations, handlers, header, modal e corpos dos dois cards', () => {
    const loaded = sources(), old = parse(loaded.original), next = parse(loaded.candidate);
    for (const file of [old, next]) {
      const whole = component(file);
      expect(appSource(file)).toContain(whole.getText(file));
      expect(appSource(file)).toBe(file.getFullText());
      expect(file.statements.filter(ts.isImportDeclaration)).toHaveLength(14);
      expect(file.statements.filter(statement => !ts.isImportDeclaration(statement))).toHaveLength(4);
    }
    for (const name of ['abrirNovo', 'abrirEditar', 'salvar']) {
      const select = (file: TS.SourceFile): string[] => walk(component(file), node =>
        ts.isFunctionDeclaration(node) && node.name?.text === name).map(node => node.getText(file));
      expect(select(next)).toEqual(select(old)); expect(select(next)).toHaveLength(1);
    }
    const mutationText = (file: TS.SourceFile): string[] => walk(component(file), node =>
      ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'useMutation').map(node => node.getText(file));
    expect(mutationText(next)).toHaveLength(3); expect(mutationText(next)).toEqual(mutationText(old));
    const imports = (file: TS.SourceFile): string[] => file.statements.filter(ts.isImportDeclaration).map(node => node.getText(file));
    expect(imports(next)).toEqual(imports(old));
    const modalMarker = '      {/* Modal Criar/Editar */}';
    expect(loaded.candidate.slice(loaded.candidate.indexOf(modalMarker))).toBe(loaded.original.slice(loaded.original.indexOf(modalMarker)));
    const headerStart = '      {/* Header */}', headerEnd = '      {tab === "lista" && (';
    const header = (source: string): string => source.slice(source.indexOf(headerStart), source.indexOf(headerEnd));
    expect(header(loaded.candidate)).toBe(header(loaded.original));
    const format = (file: TS.SourceFile): string[] => file.statements.filter(statement =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === 'formatMoeda').map(node => node.getText(file));
    expect(format(next)).toEqual(format(old)); expect(format(next)).toHaveLength(1);
    const cardStart = '            <Card key={k.id}', cardEnd = '          ))}';
    const cards = (source: string): string => {
      const start = source.indexOf(cardStart), end = source.indexOf(cardEnd, start);
      expect(start).toBeGreaterThan(-1); expect(end).toBeGreaterThan(start); return source.slice(start, end + cardEnd.length);
    };
    expect(cards(loaded.candidate)).toBe(cards(loaded.original));
    const performanceCards = (source: string): string => {
      const start = source.indexOf('            <Card key={p.koletor.id}'), end = source.indexOf(cardEnd, start);
      expect(start).toBeGreaterThan(-1); expect(end).toBeGreaterThan(start); return source.slice(start, end + cardEnd.length);
    };
    expect(performanceCards(loaded.candidate)).toBe(performanceCards(loaded.original));
    expect(loaded.pin.regions[0].candidate).toContain('isPending: listaPendente, isFetching: buscandoLista, isError: erroLista');
    expect(loaded.pin.regions[0].candidate).toContain('const carregandoLista = listaPendente || buscandoLista;');
    expect(loaded.pin.regions[0].candidate).not.toContain('isLoading');
    const retry = walk(component(next), node => ts.isJsxElement(node) &&
      node.getText(next).startsWith('<Button ') && node.getText(next).includes('Tentar novamente'));
    expect(retry).toHaveLength(2);
    expect(retry[0].getText(next)).toContain('disabled={buscandoLista}');
    expect(retry[0].getText(next)).toContain('onClick={() => refetch({ cancelRefetch: false })}');
    expect(retry[1].getText(next)).toContain('disabled={buscandoPerformance}');
    expect(retry[1].getText(next)).toContain('onClick={() => refetchPerformance({ cancelRefetch: false })}');
    expect(loaded.pin.regions[1].candidate).toContain('const carregandoPerformance = performancePendente || buscandoPerformance;');
    expect(loaded.pin.regions[1].candidate).not.toContain('isLoading');
    // Não se alega observar disabled=true: o botão é desmontado durante carga.
  });
});

describe('APP94 RED explícito do original92 reconstruído e fixado por SHA', () => {
  it('erro sem cache renderiza falso vazio em vez de alerta no original', () => {
    const f = fixture(readState({ isError: true }), 'original'), tree = f.render();
    expect(visible(tree)).toContain(EMPTY); expect(visible(tree)).not.toContain(ERROR);
    onlyButton(tree, 'Adicionar primeiro cobrador');
    expect(elements(tree).filter(node => node.props.role === 'alert')).toHaveLength(0);
    f.quiet(); expect(f.refetches).toEqual([]);
  });
  it('carga inicial sem cache renderiza falso vazio em vez de status no original', () => {
    const f = fixture(readState({ isPending: true, isFetching: true, fetchStatus: 'fetching' }), 'original');
    const tree = f.render(); expect(visible(tree)).toContain(EMPTY); expect(visible(tree)).not.toContain(LOAD);
    onlyButton(tree, 'Adicionar primeiro cobrador');
    expect(elements(tree).filter(node => node.props.role === 'status')).toHaveLength(0);
    f.quiet(); expect(f.refetches).toEqual([]);
  });
});

describe('APP94 GREEN: estado de leitura, cache e retry da lista real', () => {
  it('pending em carga inicial mostra status, sem falso vazio, alerta ou cards', () => {
    const f = fixture(readState({ isPending: true, isFetching: true, fetchStatus: 'fetching' }));
    expectRead(f.render(), 'loading'); f.quiet(); expect(f.refetches).toEqual([]);
  });
  it('pending pausado com isLoading=false continua em carga, nunca vazio', () => {
    const f = fixture(readState({ isPending: true, isFetching: false, fetchStatus: 'paused' }));
    expectRead(f.render(), 'loading'); f.quiet(); expect(f.refetches).toEqual([]);
  });
  it('isFetching com cache vazio oculta vazio durante atualização', () => {
    const f = fixture(readState({ data: [], isFetching: true, fetchStatus: 'fetching' }));
    expectRead(f.render(), 'loading'); f.quiet();
  });
  it('isFetching com cache populado oculta todos os cards stale', () => {
    const f = fixture(readState({ data: ROWS, isFetching: true, fetchStatus: 'fetching' }));
    expectRead(f.render(), 'loading'); f.quiet();
  });
  it('erro sem cache mostra somente alerta/retry, não ausência de cadastro', () => {
    const f = fixture(readState({ isError: true })); expectRead(f.render(), 'error'); f.quiet();
  });
  it('erro com cache vazio não apresenta vazio nem convite de primeiro cadastro', () => {
    const f = fixture(readState({ data: [], isError: true })); expectRead(f.render(), 'error'); f.quiet();
  });
  it('erro com cache populado oculta cards stale e ações por cobrador', () => {
    const f = fixture(readState({ data: ROWS, isError: true })), tree = f.render();
    expectRead(tree, 'error');
    expect(elements(tree).filter(node => node.type === 'Button' && /Editar|Desativar/.test(visible(node)))).toHaveLength(0);
    f.quiet();
  });
  it('erro residual durante fetch prioriza carga e remove alerta/retry e dados stale', () => {
    const f = fixture(readState({ data: ROWS, isError: true, isFetching: true, fetchStatus: 'fetching' }));
    expectRead(f.render(), 'loading'); f.quiet();
  });
  it('sucesso real [] preserva vazio e botão de adicionar primeiro cobrador', () => {
    const f = fixture(readState({ data: [] })), tree = f.render(); expectRead(tree, 'empty');
    click(onlyButton(tree, 'Adicionar primeiro cobrador'));
    expect(f.hooks.slots[1]).toBe(true); expect(f.hooks.slots[2]).toBeNull();
    f.quiet(); expect(f.refetches).toEqual([]);
  });
  it('sucesso populado preserva cards ativos/inativos e todos os seus campos/props originais', () => {
    const f = fixture(readState({ data: ROWS })), old = fixture(readState({ data: ROWS }), 'original');
    const tree = f.render(), oldTree = old.render(); expectRead(tree, 'rows');
    const cards = elements(tree).filter(node => node.type === 'Card');
    const oldCards = elements(oldTree).filter(node => node.type === 'Card');
    expect(cards.map(card => snapshot(card))).toEqual(oldCards.map(card => snapshot(card)));
    expect(snapshotBytes(cards).equals(snapshotBytes(oldCards))).toBe(true);
    expect(cards.map(card => card.props.key)).toEqual([921, 922]);
    expect(String(cards[0].props.className)).not.toContain('opacity-50');
    expect(String(cards[1].props.className)).toContain('opacity-50');
    expect(visible(cards[0])).toContain('Ana ativa'); expect(visible(cards[0])).toContain('2.8 %');
    expect(visible(cards[0])).toContain('users.active'); expect(visible(cards[0])).toContain('MEMORIA-921');
    expect(visible(cards[1])).toContain('Sem e-mail'); expect(visible(cards[1])).toContain('users.inactive');
    expect(elements(cards[0]).filter(node => node.type === 'Button' && visible(node).trim() === 'Desativar')).toHaveLength(1);
    expect(elements(cards[1]).filter(node => node.type === 'Button' && visible(node).trim() === 'Desativar')).toHaveLength(0);
    f.quiet(); old.quiet();
  });
  it.each([
    { label: 'pending', state: readState({ isPending: true, isFetching: true, fetchStatus: 'fetching' }) },
    { label: 'paused', state: readState({ isPending: true, fetchStatus: 'paused' }) },
    { label: 'error', state: readState({ isError: true, data: ROWS }) },
  ])('Novo Cobrador continua habilitado em $label e abre modal sem mutation', ({ state }) => {
    const f = fixture(state), button = onlyButton(f.render(), 'Novo Cobrador');
    expect(button.props.disabled).toBeUndefined(); click(button);
    expect(f.hooks.slots[1]).toBe(true); expect(f.hooks.slots[2]).toBeNull();
    expect(elements(f.render()).find(node => node.type === 'Dialog')?.props.open).toBe(true);
    f.quiet(); expect(f.refetches).toEqual([]);
  });
  it('retry chama somente list.refetch com exatamente { cancelRefetch: false } por clique', async () => {
    const f = fixture(readState({ isError: true })), tree = f.render(), retry = onlyButton(tree, 'Tentar novamente');
    expect(retry.props.disabled).toBe(false); expect(f.refetches).toEqual([]);
    const beforeQueries = [...f.queries], beforeWrites = [...f.hooks.writes];
    await click(retry);
    expect(f.refetches).toEqual([[{ cancelRefetch: false }]]);
    expect(f.performanceRefetches).toEqual([]);
    expect(f.queries).toEqual(beforeQueries); expect(f.hooks.writes).toEqual(beforeWrites);
    await click(retry); expect(f.refetches).toEqual([[{ cancelRefetch: false }], [{ cancelRefetch: false }]]);
    f.setRead(readState({ isError: true, isFetching: true, fetchStatus: 'fetching' }));
    expectRead(f.render(), 'loading'); // sem botão clicável durante fetch; sem alegar dedup nativo
    expect(f.refetches).toHaveLength(2); f.quiet();
  });
  it('transição injetada erro → carga → sucesso remove alerta, vazio e cards stale no momento correto', async () => {
    const f = fixture(readState({ isError: true, data: ROWS }));
    const errorTree = f.render(); expectRead(errorTree, 'error');
    await click(onlyButton(errorTree, 'Tentar novamente'));
    f.setRead(readState({ isError: true, isFetching: true, data: ROWS, fetchStatus: 'fetching' }));
    expectRead(f.render(), 'loading');
    f.setRead(readState({ data: ROWS })); expectRead(f.render(), 'rows');
    expect(f.refetches).toEqual([[{ cancelRefetch: false }]]); f.quiet();
  });
  it('erro repetido de leitura não dispara create/update/delete, callbacks de mutation ou qualquer toast', () => {
    const f = fixture(readState({ isError: true }));
    expectRead(f.render(), 'error'); expectRead(f.render(), 'error');
    expect(f.registrations.map(registration => registration.name)).toEqual(['create', 'update', 'delete', 'create', 'update', 'delete']);
    expect(f.queries.filter(query => query.reader === 'list')).toEqual([{ reader: 'list', args: [] }, { reader: 'list', args: [] }]);
    // O hook de performance é modelado independentemente e não chamado via refetch da lista.
    expect(f.queries.filter(query => query.reader === 'performance')).toHaveLength(2);
    expect(f.hooks.writes).toEqual([]); expect(f.refetches).toEqual([]); f.quiet();
  });
});

const PERF_EMPTY = 'users.noPerformanceData';
const PERF_LOAD = 'Carregando performance...';
const PERF_ERROR = 'Não foi possível carregar a performance.';
function showTab(f: ReturnType<typeof fixture>, tab: 'lista' | 'performance'): Element {
  const label = tab === 'lista' ? 'Lista de Cobradores' : 'Performance do Mês';
  const found = elements(f.render()).filter(node => node.type === 'button' && visible(node).trim() === label);
  expect(found).toHaveLength(1); click(found[0]); return f.render();
}
function expectPerformance(tree: Element, kind: 'loading' | 'error' | 'empty' | 'rows'): void {
  const copy = visible(tree);
  expect(copy.includes(PERF_LOAD)).toBe(kind === 'loading');
  expect(copy.includes(PERF_ERROR)).toBe(kind === 'error');
  expect(copy.includes(PERF_EMPTY)).toBe(kind === 'empty');
  expect(copy).not.toContain(LOAD); expect(copy).not.toContain(ERROR); expect(copy).not.toContain(EMPTY);
  expect(elements(tree).filter(node => node.props.role === 'status')).toHaveLength(kind === 'loading' ? 1 : 0);
  expect(elements(tree).filter(node => node.props.role === 'alert')).toHaveLength(kind === 'error' ? 1 : 0);
  expect(elements(tree).filter(node => node.type === 'Card')).toHaveLength(kind === 'rows' ? PERF_ROWS.length : 0);
  expect(elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === 'Tentar novamente'))
    .toHaveLength(kind === 'error' ? 1 : 0);
  expect(elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === 'Adicionar primeiro cobrador')).toHaveLength(0);
  if (kind !== 'rows') for (const row of PERF_ROWS) expect(copy).not.toContain(row.koletor.nome);
}

// ADDITIONAL-PERFORMANCE-BEGIN
// 16 casos expandidos preparados: 2 original + 14 candidato (inclui 3 linhas Novo).
describe('APP94 performance independente: original fixado e candidato em memória', () => {
  it('original92 com erro de performance sem cache apresenta falso vazio, sem alerta', () => {
    const f = fixture(readState({ data: ROWS }), 'original', performanceState({ isError: true }));
    const tree = showTab(f, 'performance');
    expect(visible(tree)).toContain(PERF_EMPTY); expect(visible(tree)).not.toContain(PERF_ERROR);
    expect(elements(tree).filter(node => node.props.role === 'alert')).toHaveLength(0);
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]); f.quiet();
  });
  it('original92 em carga inicial de performance apresenta falso vazio, sem status', () => {
    const f = fixture(readState({ data: ROWS }), 'original', performanceState({ isPending: true, isFetching: true, fetchStatus: 'fetching' }));
    const tree = showTab(f, 'performance');
    expect(visible(tree)).toContain(PERF_EMPTY); expect(visible(tree)).not.toContain(PERF_LOAD);
    expect(elements(tree).filter(node => node.props.role === 'status')).toHaveLength(0);
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]); f.quiet();
  });
  it('pending inicial de performance mostra status sem falso vazio nem cards', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ isPending: true, isFetching: true, fetchStatus: 'fetching' }));
    expectPerformance(showTab(f, 'performance'), 'loading'); f.quiet();
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]);
  });
  it('pending pausado de performance, isLoading=false, continua carga sem falso vazio', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ isPending: true, fetchStatus: 'paused' }));
    expectPerformance(showTab(f, 'performance'), 'loading'); f.quiet();
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]);
  });
  it('fetch de performance com cache vazio suprime o vazio durante atualização', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ data: [], isFetching: true, fetchStatus: 'fetching' }));
    expectPerformance(showTab(f, 'performance'), 'loading'); f.quiet();
  });
  it('fetch de performance com cache populado suprime todos os cards stale', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ data: PERF_ROWS, isFetching: true, fetchStatus: 'fetching' }));
    expectPerformance(showTab(f, 'performance'), 'loading'); f.quiet();
  });
  it('erro de performance sem cache mostra apenas alerta e retry', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ isError: true }));
    expectPerformance(showTab(f, 'performance'), 'error'); f.quiet();
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]);
  });
  it('erro de performance com cache vazio não afirma ausência de dados', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ data: [], isError: true }));
    expectPerformance(showTab(f, 'performance'), 'error'); f.quiet();
  });
  it('erro de performance com cache populado suprime cards stale sem afetar lista', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ data: PERF_ROWS, isError: true }));
    expectPerformance(showTab(f, 'performance'), 'error');
    const list = showTab(f, 'lista'); expectRead(list, 'rows');
    expect(visible(list)).not.toContain(PERF_ERROR); expect(visible(list)).not.toContain(PERF_LOAD);
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]); f.quiet();
  });
  it('erro residual com fetch de performance prioriza carga e oculta alerta e cache', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ data: PERF_ROWS, isError: true, isFetching: true, fetchStatus: 'fetching' }));
    expectPerformance(showTab(f, 'performance'), 'loading'); f.quiet();
  });
  it('sucesso real [] de performance conserva vazio original, sem novo convite de cadastro', () => {
    const f = fixture(readState({ data: ROWS }), 'candidate', performanceState({ data: [] }));
    expectPerformance(showTab(f, 'performance'), 'empty'); f.quiet();
  });
  it('performance populada mantém snapshot integral dos dois cards mesmo com erro da lista', () => {
    const state = performanceState({ data: PERF_ROWS });
    const f = fixture(readState({ isError: true }), 'candidate', state);
    const old = fixture(readState({ isError: true }), 'original', state);
    const tree = showTab(f, 'performance'), oldTree = showTab(old, 'performance');
    expectPerformance(tree, 'rows');
    const cards = elements(tree).filter(node => node.type === 'Card');
    const oldCards = elements(oldTree).filter(node => node.type === 'Card');
    expect(cards.map(card => snapshot(card))).toEqual(oldCards.map(card => snapshot(card)));
    expect(snapshotBytes(cards).equals(snapshotBytes(oldCards))).toBe(true);
    expect(cards.map(card => card.props.key)).toEqual([921, 922]);
    expect(visible(cards[0])).toContain('2.8 %'); expect(visible(cards[0])).toContain('users.estimatedCommission');
    expect(visible(cards[0])).toContain('users.delinquencyRate'); expect(elements(cards[0]).filter(node => node.type === 'p' && node.children[0] === 3 && node.children[1] === ' contratos')).toHaveLength(1);
    expect(visible(cards[1])).toContain('120.0 %'); expect(elements(cards[1]).filter(node => node.type === 'p' && node.children[0] === 2 && node.children[1] === ' clientes')).toHaveLength(1);
    const fills = (card: Element): Element[] => elements(card).filter(node => typeof node.props.style === 'object' && node.props.style !== null);
    expect(fills(cards[0])).toHaveLength(1); expect(fills(cards[1])).toHaveLength(1);
    expect(fills(cards[0])[0].props.style).toEqual({ width: '2.75%' });
    expect(fills(cards[1])[0].props.style).toEqual({ width: '100%' });
    const list = showTab(f, 'lista'); expectRead(list, 'error');
    expect(visible(list)).not.toContain(PERF_ERROR); expect(visible(list)).not.toContain(PERF_LOAD);
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]); f.quiet(); old.quiet();
  });
  it.each([
    { label: 'pending', state: performanceState({ isPending: true, isFetching: true, fetchStatus: 'fetching' }) },
    { label: 'paused', state: performanceState({ isPending: true, fetchStatus: 'paused' }) },
    { label: 'error', state: performanceState({ isError: true, data: PERF_ROWS }) },
  ])('Novo permanece habilitado na aba performance em $label, sem mutation ou refetch', ({ state }) => {
    const f = fixture(readState({ isError: true }), 'candidate', state);
    const tree = showTab(f, 'performance'), button = onlyButton(tree, 'Novo Cobrador');
    expect(button.props.disabled).toBeUndefined(); click(button);
    expect(f.hooks.slots[1]).toBe(true); expect(f.hooks.slots[2]).toBeNull();
    expect(elements(f.render()).find(node => node.type === 'Dialog')?.props.open).toBe(true);
    expect(f.refetches).toEqual([]); expect(f.performanceRefetches).toEqual([]); f.quiet();
  });
  it('retry performance usa apenas seu refetch e transição injetada erro → carga → sucesso não altera lista', async () => {
    const f = fixture(readState({ data: ROWS, isError: true }), 'candidate', performanceState({ data: PERF_ROWS, isError: true }));
    const errorTree = showTab(f, 'performance'); expectPerformance(errorTree, 'error');
    const retry = onlyButton(errorTree, 'Tentar novamente'); expect(retry.props.disabled).toBe(false);
    const queriesBefore = [...f.queries], writesBefore = [...f.hooks.writes];
    await click(retry); expect(f.performanceRefetches).toEqual([[{ cancelRefetch: false }]]);
    expect(f.refetches).toEqual([]); expect(f.queries).toEqual(queriesBefore); expect(f.hooks.writes).toEqual(writesBefore);
    await click(retry); expect(f.performanceRefetches).toEqual([[{ cancelRefetch: false }], [{ cancelRefetch: false }]]);
    f.setPerformance(performanceState({ data: PERF_ROWS, isError: true, isFetching: true, fetchStatus: 'fetching' }));
    expectPerformance(f.render(), 'loading');
    f.setPerformance(performanceState({ data: PERF_ROWS })); expectPerformance(f.render(), 'rows');
    const listTree = showTab(f, 'lista'); expectRead(listTree, 'error');
    const performanceCallsBeforeListRetry = [...f.performanceRefetches];
    await click(onlyButton(listTree, 'Tentar novamente'));
    expect(f.refetches).toEqual([[{ cancelRefetch: false }]]);
    expect(f.performanceRefetches).toEqual(performanceCallsBeforeListRetry);
    expectPerformance(showTab(f, 'performance'), 'rows');
    const performanceQueries = f.queries.filter(call => call.reader === 'performance');
    expect(performanceQueries.length).toBeGreaterThan(0);
    for (const call of performanceQueries) {
      expect(call.args).toHaveLength(1); expect(call.args[0]).toEqual({ mes: f.hooks.slots[3], ano: f.hooks.slots[4] });
    }
    expect(f.queries.every(call => call.reader === 'list' || call.reader === 'performance')).toBe(true);
    f.quiet();
  });
});
// ADDITIONAL-PERFORMANCE-END

// ADDITIONAL-DOCTORS-BEGIN
// Dois doctors preparados, sem import/execution do App ou router.
describe('APP94 doctors extras: rota atual real e quatro regiões integrais', () => {
  it('App real do futuro tree liga /cobradores e /usuarios ao default Usuarios via UsuariosPage — somente AST', () => {
    const appText = readFileSync(new URL('client/src/App.tsx', APP), 'utf8');
    const file = ts.createSourceFile('client/src/App.tsx', appText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const imports = file.statements.filter(ts.isImportDeclaration);
    const usuariosImports = imports.filter(statement => ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === './pages/Usuarios');
    expect(usuariosImports).toHaveLength(1);
    const usuariosName = usuariosImports[0].importClause?.name?.text;
    expect(usuariosName).toBe('Usuarios');
    const routeImport = imports.filter(statement => ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === 'wouter');
    expect(routeImport).toHaveLength(1);
    const namedBindings = routeImport[0].importClause?.namedBindings;
    if (!namedBindings || !ts.isNamedImports(namedBindings)) throw Error('Import Route wouter ausente');
    const routeNames = namedBindings.elements.filter(specifier => (specifier.propertyName?.text ?? specifier.name.text) === 'Route');
    expect(routeNames).toHaveLength(1); const routeName = routeNames[0].name.text;
    const routers = file.statements.filter((statement): statement is TS.FunctionDeclaration => ts.isFunctionDeclaration(statement) && statement.name?.text === 'Router');
    expect(routers).toHaveLength(1); expect(routers[0].body).toBeDefined();
    const routeNodes = walk(routers[0], node => ts.isJsxSelfClosingElement(node) && ts.isIdentifier(node.tagName) && node.tagName.text === routeName)
      .filter((node): node is TS.JsxSelfClosingElement => ts.isJsxSelfClosingElement(node));
    const attribute = (node: TS.JsxSelfClosingElement, name: string): TS.JsxAttribute | undefined =>
      node.attributes.properties.find((property): property is TS.JsxAttribute => ts.isJsxAttribute(property) && property.name.getText(file) === name);
    for (const path of ['/cobradores', '/usuarios']) {
      const matches = routeNodes.filter(node => {
        const initializer = attribute(node, 'path')?.initializer;
        return initializer !== undefined && ts.isStringLiteral(initializer) && initializer.text === path;
      });
      expect(matches, path).toHaveLength(1);
      const target = attribute(matches[0], 'component')?.initializer;
      if (!target || !ts.isJsxExpression(target) || !target.expression || !ts.isIdentifier(target.expression)) throw Error('component Route não é binding identificador');
      expect(target.expression.text).toBe('UsuariosPage');
    }
    const wrappers = walk(file, node => ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === 'UsuariosPage')
      .filter((node): node is TS.VariableDeclaration => ts.isVariableDeclaration(node));
    expect(wrappers).toHaveLength(1);
    const initializer = wrappers[0].initializer;
    if (!initializer || !ts.isArrowFunction(initializer) || !ts.isJsxElement(initializer.body)) throw Error('UsuariosPage não é wrapper JSX atual');
    const layout = initializer.body;
    expect(layout.openingElement.tagName.getText(file)).toBe('DashboardLayout');
    expect(layout.closingElement.tagName.getText(file)).toBe('DashboardLayout');
    const layoutImports = imports.filter(statement => ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === './components/DashboardLayout');
    expect(layoutImports).toHaveLength(1); expect(layoutImports[0].importClause?.name?.text).toBe('DashboardLayout');
    const children = layout.children.filter((child): child is TS.JsxSelfClosingElement => ts.isJsxSelfClosingElement(child));
    expect(children).toHaveLength(1); expect(children[0].tagName.getText(file)).toBe(usuariosName);
    const defaultFunctions = parse(sources().candidate).statements.filter((statement): statement is TS.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === usuariosName &&
      statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword) === true);
    expect(defaultFunctions).toHaveLength(1);
    expect(imports.some(statement => ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === './pages/Cobradores')).toBe(false);
  });
  it('quatro inversas literais únicas restauram wholeSHA e cada intervalo fora do escopo sem enfraquecer asserts', () => {
    const { original, candidate, pin } = sources();
    expect(pin.regions).toHaveLength(4);
    const outside = (source: string, key: 'original' | 'candidate'): string[] => {
      const segments: string[] = []; let remaining = source;
      for (const region of pin.regions) {
        expect(literals(remaining, region[key])).toBe(1);
        const index = remaining.indexOf(region[key]); segments.push(remaining.slice(0, index));
        remaining = remaining.slice(index + region[key].length);
      }
      segments.push(remaining); return segments;
    };
    expect(outside(candidate, 'candidate')).toEqual(outside(original, 'original'));
    expect(hash(original)).toBe(ORIGINAL92_SHA256);
    for (const [index, field] of [[0, 'list'], [1, 'performance']] as const) {
      const next = parse(pin.regions[index].candidate);
      const queryCalls = walk(next, node => ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'useQuery')
        .filter((node): node is TS.CallExpression => ts.isCallExpression(node));
      expect(queryCalls).toHaveLength(1);
      expect(queryCalls[0].expression.getText(next)).toBe(`trpc.cobradores.${field}.useQuery`);
      expect(queryCalls[0].arguments).toHaveLength(field === 'list' ? 0 : 1);
    }
    expect(pin.regions[2].candidate).toContain('{!carregandoLista && !erroLista && cobradores.length === 0 && (');
    expect(pin.regions[2].candidate).toContain('{!carregandoLista && !erroLista && cobradores.map((k) => (');
    expect(pin.regions[3].candidate).toContain('{!carregandoPerformance && !erroPerformance && performance.length === 0 && (');
    expect(pin.regions[3].candidate).toContain('{!carregandoPerformance && !erroPerformance && performance.map((p) => (');
  });
});
