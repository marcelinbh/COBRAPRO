// @vitest-environment node
/** APP95 — PREPARADO, NÃO EXECUTADO.
 * Transpila o TSX INTEIRO, imports originais preservados, para VM CommonJS.
 * Doctor de /clientes lê App REAL do futuro tree, somente AST, nunca E2E.
 * Hooks/JSX/tRPC são modelos em memória; não ReactDOM/React Query/HTTP.
 * Modal NovoCliente fica opaco (não montado). Score/Status executam helpers reais.
 * Busca e segurança de planilha são stubs explícitos, não testados neste escopo.
 * Caracterizações do original são assertions comuns, nunca it.fails/skip.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { Script, createContext } from 'node:vm';
import type * as TS from 'typescript';
import { describe, it, expect, vi } from 'vitest';

const APP = new URL('../../../', import.meta.url);
const PAGE = 'client/src/pages/Clientes.tsx';
const FIXTURE = new URL('./Clientes95.read-state.fixture.json', import.meta.url);
const HEAD94 = '4dd4218ab08efcdab30bd1cf9aa78e44b5b3d1fd'; // informado, não Git
const ORIGINAL_SHA = 'b606d7359cf12082e233d963c073d45a88248a1f0c6b9934ae2c919ae65f96aa';
const ts: typeof import('typescript') = createRequire(new URL('package.json', APP))('typescript');
type Region = { id: string; original: string; candidate: string };
type Pin = { version: number; page: string; original: { headInformed: string; sha256: string; bytes: number }; candidate: { sha256: string; bytes: number }; regions: Region[] };
function hash(value: string | Buffer): string { return createHash('sha256').update(value).digest('hex'); }
function replaceOnce(source: string, from: string, to: string): string {
  expect(from.length).toBeGreaterThan(0);
  expect(source.split(from).length - 1, 'par literal único').toBe(1);
  return source.replace(from, () => to);
}
function sources(): { candidate: string; original: string; pin: Pin } {
  const pin = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Pin;
  expect(pin.version).toBe(1); expect(pin.page).toBe(PAGE);
  expect(pin.original.headInformed).toBe(HEAD94); expect(pin.original.sha256).toBe(ORIGINAL_SHA);
  expect(pin.regions.map(r => r.id)).toEqual(['query-list', 'export-read-state', 'count-read-state', 'table-read-prefix']);
  const bytes = readFileSync(new URL(PAGE, APP));
  expect(bytes.byteLength).toBe(pin.candidate.bytes); expect(hash(bytes)).toBe(pin.candidate.sha256);
  const candidate = bytes.toString('utf8'); expect(Buffer.from(candidate).equals(bytes)).toBe(true);
  let original = candidate;
  for (const r of pin.regions) original = replaceOnce(original, r.candidate, r.original);
  expect(Buffer.byteLength(original)).toBe(pin.original.bytes); expect(hash(original)).toBe(ORIGINAL_SHA);
  let forward = original;
  for (const r of pin.regions) forward = replaceOnce(forward, r.original, r.candidate);
  expect(forward).toBe(candidate);
  return { candidate, original, pin };
}
function parse(source: string, name = PAGE): TS.SourceFile {
  return ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function walk(node: TS.Node, predicate: (node: TS.Node) => boolean): TS.Node[] {
  const found: TS.Node[] = [];
  function visit(current: TS.Node): void { if (predicate(current)) found.push(current); ts.forEachChild(current, visit); }
  visit(node); return found;
}
function component(file: TS.SourceFile): TS.FunctionDeclaration {
  const found = file.statements.filter((node): node is TS.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === 'Clientes');
  expect(found).toHaveLength(1); expect(found[0].body).toBeDefined(); return found[0];
}
type Tree = Element | Tree[] | string | number | boolean | null | undefined;
type Element = { type: string; props: Record<string, unknown>; children: Tree[] };
function isElement(tree: Tree): tree is Element { return tree !== null && typeof tree === 'object' && !Array.isArray(tree); }
function elements(tree: Tree): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!isElement(tree)) return [];
  if (tree.type === 'Dialog' && tree.props.open !== true) return [tree];
  return [tree, ...tree.children.flatMap(elements)];
}
function visible(tree: Tree): string {
  if (Array.isArray(tree)) return tree.map(visible).join(' ');
  if (isElement(tree)) return tree.type === 'Dialog' && tree.props.open !== true ? '' : visible(tree.children);
  return typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
}
function snapshot(tree: Tree): unknown {
  if (Array.isArray(tree)) return tree.map(snapshot);
  if (!isElement(tree)) return tree;
  return { type: tree.type, props: Object.fromEntries(Object.entries(tree.props).map(([k, v]) => [k, typeof v === 'function' ? '[real handler]' : v])), children: tree.children.map(snapshot) };
}
function snapshotBytes(tree: Tree): Buffer {
  const serialized = JSON.stringify(snapshot(tree));
  if (serialized === undefined) throw Error('snapshot ausente');
  return Buffer.from(serialized, 'utf8');
}
function dataRows(tree: Tree): Element[] { return elements(tree).filter(node => node.type === 'tr' && typeof node.props.key === 'number'); }
function onlyButton(tree: Tree, label: string): Element {
  const found = elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === label);
  expect(found, label).toHaveLength(1); return found[0];
}
function click(button: Element): unknown {
  expect(button.props.disabled === true).toBe(false);
  if (typeof button.props.onClick !== 'function') throw Error('handler JSX real ausente');
  return (button.props.onClick as () => unknown)();
}
class Hooks {
  cursor = 0; slots: unknown[] = []; writes: unknown[] = [];
  useState = <T,>(initial: T | (() => T)): [T, (next: T | ((previous: T) => T)) => void] => {
    const i = this.cursor++;
    if (!(i in this.slots)) this.slots[i] = typeof initial === 'function' ? (initial as () => T)() : initial;
    return [this.slots[i] as T, (next: T | ((previous: T) => T)): void => {
      this.slots[i] = typeof next === 'function' ? (next as (previous: T) => T)(this.slots[i] as T) : next;
      this.writes.push({ index: i, value: this.slots[i] });
    }];
  };
  useRef = <T,>(initial: T): { current: T } => {
    const i = this.cursor++; if (!(i in this.slots)) this.slots[i] = { current: initial };
    return this.slots[i] as { current: T };
  };
  render(fn: () => Element): Element { this.cursor = 0; return fn(); }
}
type Cliente = { id: number; nome: string; telefone: string | null; tipoCliente: string; ativo: boolean; score: number; isReferral: boolean; cpfCnpj?: string; createdAt?: string; fotoUrl?: string };
const ROWS: Cliente[] = [
  { id: 951, nome: 'Ana memória', telefone: 'MEMORIA-951', tipoCliente: 'emprestimo', ativo: true, score: 720, isReferral: true, cpfCnpj: 'DOC-MEMORIA', createdAt: '2026-01-15T12:00:00Z' },
  { id: 952, nome: 'Beto memória', telefone: null, tipoCliente: 'ambos', ativo: false, score: 200, isReferral: false },
];
type Data = Cliente[] | { clientes: Cliente[] } | undefined;
type State = { data: Data; isPending: boolean; isFetching: boolean; isError: boolean; fetchStatus: 'idle' | 'paused' | 'fetching' };
function state(overrides: Partial<State> = {}): State { return { data: undefined, isPending: false, isFetching: false, isError: false, fetchStatus: 'idle', ...overrides }; }
const ICONS = ['Plus', 'Search', 'User', 'Star', 'Trash2', 'Eye', 'Camera', 'MapPin', 'FileText', 'AlertCircle', 'Upload', 'Download', 'X', 'File', 'Image', 'Pencil'];
const UI: [string, string[]][] = [
  ['button', ['Button']], ['input', ['Input']], ['dialog', ['Dialog', 'DialogContent', 'DialogHeader', 'DialogTitle']],
  ['label', ['Label']], ['select', ['Select', 'SelectContent', 'SelectItem', 'SelectTrigger', 'SelectValue']],
  ['textarea', ['Textarea']], ['switch', ['Switch']],
];
const IMPORTS = ['react-i18next', '@/lib/spreadsheetSafety', 'react', '@shared/clientesInput', '@/lib/trpc', 'wouter', ...UI.map(([path]) => `@/components/ui/${path}`), 'sonner', 'lucide-react'];
function fixture(initial: State, mode: 'candidate' | 'original' = 'candidate') {
  const source = sources()[mode], file = parse(source), hooks = new Hooks();
  let read = initial;
  const queries: unknown[][] = [], refetches: unknown[][] = [], mutations: unknown[] = [], notices: unknown[] = [], locations: unknown[] = [];
  const forbidden = vi.fn((..._args: unknown[]): never => { throw Error('APP95 fronteira proibida'); });
  const queryResult = {
    get data(): Data { return read.data; }, get isPending(): boolean { return read.isPending; },
    get isFetching(): boolean { return read.isFetching; }, get isError(): boolean { return read.isError; },
    get fetchStatus(): State['fetchStatus'] { return read.fetchStatus; },
    get isLoading(): boolean { return read.isPending && read.isFetching; }, // v5, pausa inicial não é isLoading
    refetch: (...args: unknown[]): Promise<undefined> => { refetches.push(args); return Promise.resolve(undefined); },
  };
  const mutation = (name: string) => ({ useMutation: (..._callbacks: unknown[]) => ({ isPending: false,
    mutate: (...args: unknown[]): void => { mutations.push({ name, args }); },
    mutateAsync: forbidden,
  }) });
  type Component = (props: Record<string, unknown>) => Element;
  const React = { createElement: (type: string | Component, props: Record<string, unknown> | null, ...children: Tree[]): Element => {
    if (typeof type === 'function' && (type.name === 'ScoreBadge' || type.name === 'StatusBadge')) return type(props ?? {});
    return { type: typeof type === 'function' ? type.name : type, props: props ?? {}, children };
  } };
  const modules: Record<string, unknown> = {
    react: { __esModule: true, default: React, useState: hooks.useState, useRef: hooks.useRef, useCallback: forbidden, useEffect: forbidden },
    'react-i18next': { __esModule: true, useTranslation: () => ({ t: (key: string): string => key, i18n: { language: 'pt' } }) },
    '@/lib/spreadsheetSafety': { __esModule: true, textoSeguroParaPlanilha: forbidden },
    '@shared/clientesInput': { __esModule: true, clienteCreateInput: { safeParse: forbidden }, clienteUpdateInput: { safeParse: forbidden }, clienteTextoOpcional: forbidden,
      clienteCorrespondeBusca: (_row: unknown, busca: string): boolean => { if (busca !== '') return forbidden(busca); return true; } },
    '@/lib/trpc': { __esModule: true, trpc: { clientes: { list: { useQuery: (...args: unknown[]) => { queries.push(args); return queryResult; } }, create: mutation('create'), update: mutation('update'), deletar: mutation('deletar') }, useUtils: () => ({ clientes: { list: { invalidate: forbidden } } }) } },
    wouter: { __esModule: true, useLocation: () => ['', (...args: unknown[]): void => { locations.push(args); }] },
    sonner: { __esModule: true, toast: { success: (...args: unknown[]): void => { notices.push(args); }, error: (...args: unknown[]): void => { notices.push(args); } } },
    'lucide-react': { __esModule: true, ...Object.fromEntries(ICONS.map(name => [name, name])) },
  };
  for (const [path, names] of UI) modules[`@/components/ui/${path}`] = { __esModule: true, ...Object.fromEntries(names.map(name => [name, name])) };
  const exportsObject: Record<string, unknown> = {};
  const bindings = { React, exports: exportsObject, module: { exports: exportsObject }, Date, Intl, Promise,
    require: (path: string): unknown => { if (!Object.prototype.hasOwnProperty.call(modules, path)) return forbidden(path); return modules[path]; },
    fetch: forbidden, XMLHttpRequest: forbidden, WebSocket: forbidden, FileReader: forbidden,
    document: undefined, window: undefined, navigator: undefined, process: undefined,
    localStorage: undefined, sessionStorage: undefined, setTimeout: forbidden, setInterval: forbidden,
    console: { log: forbidden, error: forbidden, warn: forbidden },
  };
  const compiled = ts.transpileModule(file.getFullText(), { fileName: PAGE, reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true } });
  expect(compiled.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const context = createContext(bindings, { codeGeneration: { strings: false, wasm: false } });
  const renderComponent = new Script(compiled.outputText + '\nmodule.exports.default;', { filename: `APP95-${mode}-Clientes-entire.js` }).runInContext(context, { timeout: 1000 }) as () => Element;
  return { render: (): Element => hooks.render(renderComponent), setRead: (next: State): void => { read = next; }, hooks, queries, refetches, mutations, notices, locations,
    quiet: (): void => { expect(mutations).toEqual([]); expect(notices).toEqual([]); expect(locations).toEqual([]); expect(forbidden).not.toHaveBeenCalled(); } };
}
const LOAD = 'clients.loadingClients', EMPTY = 'clients.noClientsFound', ERROR = 'Não foi possível carregar os clientes. Tente novamente.';
function expectRead(tree: Element, kind: 'loading' | 'error' | 'empty' | 'rows'): void {
  const copy = visible(tree);
  expect(copy.includes(LOAD)).toBe(kind === 'loading'); expect(copy.includes(ERROR)).toBe(kind === 'error'); expect(copy.includes(EMPTY)).toBe(kind === 'empty');
  expect(elements(tree).filter(node => node.props.role === 'status')).toHaveLength(kind === 'loading' ? 1 : 0);
  expect(elements(tree).filter(node => node.props.role === 'alert')).toHaveLength(kind === 'error' ? 1 : 0);
  expect(dataRows(tree)).toHaveLength(kind === 'rows' ? ROWS.length : 0);
  expect(elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === 'Tentar novamente')).toHaveLength(kind === 'error' ? 1 : 0);
  expect(elements(tree).filter(node => node.type === 'Button' && visible(node).trim() === 'clients.registerFirstClient')).toHaveLength(kind === 'empty' ? 1 : 0);
  if (kind !== 'rows') for (const row of ROWS) expect(copy).not.toContain(row.nome);
  expect(onlyButton(tree, 'clients.exportCSV').props.disabled).toBe(kind === 'loading' || kind === 'error');
  expect(copy.includes('Consulta indisponível')).toBe(kind === 'error');
  expect(copy.includes('0 clientes')).toBe(kind === 'empty'); expect(copy.includes('2 clientes')).toBe(kind === 'rows');
  expect(onlyButton(tree, 'clients.newClient').props.disabled).toBeUndefined();
}

describe('APP95 doctors preparados: inversa integral, fronteiras e App real', () => {
  it('fixa wholeSHA, quatro intervalos, imports/handlers/dialogs e corpo integral das linhas', () => {
    const { original, candidate, pin } = sources();
    const outside = (text: string, key: 'original' | 'candidate'): string[] => {
      const segments: string[] = [];
      for (const r of pin.regions) { const i = text.indexOf(r[key]); expect(i).toBeGreaterThanOrEqual(0); segments.push(text.slice(0, i)); text = text.slice(i + r[key].length); }
      return [...segments, text];
    };
    expect(outside(candidate, 'candidate')).toEqual(outside(original, 'original'));
    const old = parse(original), next = parse(candidate);
    for (const file of [old, next]) {
      expect(file.getFullText()).toContain(component(file).getText(file));
      expect(file.statements.filter(ts.isImportDeclaration).map(node => (node.moduleSpecifier as TS.StringLiteral).text)).toEqual(IMPORTS);
    }
    const select = (file: TS.SourceFile, predicate: (node: TS.Node) => boolean): string[] => walk(file, predicate).map(node => node.getText(file));
    const handlers = (node: TS.Node): boolean => ts.isJsxAttribute(node) && /^on[A-Z]/.test(node.name.getText()) && node.name.getText() !== 'onClick';
    expect(select(next, handlers)).toEqual(select(old, handlers));
    const mutations = (node: TS.Node): boolean => ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'useMutation';
    expect(select(next, mutations)).toEqual(select(old, mutations));
    const dialogs = (text: string): string => text.slice(text.indexOf('      {/* Modal Novo/Editar Cliente */}'));
    expect(dialogs(candidate)).toBe(dialogs(original));
    const rowBody = (text: string): string => text.slice(text.indexOf('                <tr\n', text.indexOf('filteredClientes.map((cliente: any) => (')),
      text.indexOf('              ))}', text.indexOf('filteredClientes.map((cliente: any) => (')));
    expect(rowBody(candidate)).toBe(rowBody(original)); expect(rowBody(candidate)).toContain('key={cliente.id}');
    expect(pin.regions[0].candidate).toContain('isPending || isFetching');
    const queryCalls = walk(component(next), node => ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'useQuery') as TS.CallExpression[];
    expect(queryCalls).toHaveLength(1); expect(queryCalls[0].expression.getText(next)).toBe('trpc.clientes.list.useQuery'); expect(queryCalls[0].arguments).toHaveLength(0);
    expect(pin.regions[3].candidate).toContain('onClick={() => void refetch({ cancelRefetch: false })} disabled={isFetching}');
    expect(pin.regions[3].candidate).toContain('{!carregandoClientes && !isError && filteredClientes.map');
    // Retry não está montado durante fetch; disabled=true é contrato estrutural, não observação de DOM.
  });
  it('segue /clientes → ClientesPage → DashboardLayout/Clientes default no App REAL futuro, somente AST', () => {
    const file = parse(readFileSync(new URL('client/src/App.tsx', APP), 'utf8'), 'client/src/App.tsx');
    const imports = file.statements.filter(ts.isImportDeclaration);
    const from = (path: string): TS.ImportDeclaration[] => imports.filter(n => ts.isStringLiteral(n.moduleSpecifier) && n.moduleSpecifier.text === path);
    expect(from('./pages/Clientes')).toHaveLength(1); const pageName = from('./pages/Clientes')[0].importClause?.name?.text; expect(pageName).toBe('Clientes');
    expect(from('wouter')).toHaveLength(1); const named = from('wouter')[0].importClause?.namedBindings;
    if (!named || !ts.isNamedImports(named)) throw Error('Route wouter ausente');
    const routeBindings = named.elements.filter(n => (n.propertyName?.text ?? n.name.text) === 'Route'); expect(routeBindings).toHaveLength(1);
    const routers = file.statements.filter((n): n is TS.FunctionDeclaration => ts.isFunctionDeclaration(n) && n.name?.text === 'Router'); expect(routers).toHaveLength(1);
    const routes = walk(routers[0], n => ts.isJsxSelfClosingElement(n) && n.tagName.getText(file) === routeBindings[0].name.text) as TS.JsxSelfClosingElement[];
    const attribute = (node: TS.JsxSelfClosingElement, name: string): TS.JsxAttribute | undefined => node.attributes.properties.find((n): n is TS.JsxAttribute => ts.isJsxAttribute(n) && n.name.getText(file) === name);
    const matches = routes.filter(n => { const v = attribute(n, 'path')?.initializer; return v !== undefined && ts.isStringLiteral(v) && v.text === '/clientes'; }); expect(matches).toHaveLength(1);
    const target = attribute(matches[0], 'component')?.initializer;
    if (!target || !ts.isJsxExpression(target) || !target.expression || !ts.isIdentifier(target.expression)) throw Error('Route component binding ausente');
    expect(target.expression.text).toBe('ClientesPage');
    const wrapperName = target.expression.text;
    const wrappers = walk(file, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === wrapperName) as TS.VariableDeclaration[];
    expect(wrappers).toHaveLength(1); const init = wrappers[0].initializer;
    if (!init || !ts.isArrowFunction(init) || !ts.isJsxElement(init.body)) throw Error('wrapper JSX ausente');
    expect(from('./components/DashboardLayout')).toHaveLength(1); const layoutName = from('./components/DashboardLayout')[0].importClause?.name?.text;
    expect(init.body.openingElement.tagName.getText(file)).toBe(layoutName); expect(init.body.closingElement.tagName.getText(file)).toBe(layoutName);
    const children = init.body.children.filter(ts.isJsxSelfClosingElement); expect(children).toHaveLength(1); expect(children[0].tagName.getText(file)).toBe(pageName);
    const defaults = parse(sources().candidate).statements.filter((n): n is TS.FunctionDeclaration => ts.isFunctionDeclaration(n) && n.name?.text === pageName && n.modifiers?.some(m => m.kind === ts.SyntaxKind.DefaultKeyword) === true); expect(defaults).toHaveLength(1);
  });
});

describe('APP95 caracterização honesta do original integral', () => {
  it('pending pausado isLoading=false afirma vazio e zero, sem status', () => {
    const f = fixture(state({ isPending: true, fetchStatus: 'paused' }), 'original'), tree = f.render();
    expect(visible(tree)).toContain(EMPTY); expect(visible(tree)).toContain('0 clientes'); expect(visible(tree)).not.toContain(LOAD);
    expect(onlyButton(tree, 'clients.exportCSV').props.disabled).toBe(false); f.quiet();
  });
  it('fetch em cache vazio/populado mantém vazio ou linhas/contagem stale e export habilitado', () => {
    for (const data of [[], ROWS]) {
      const f = fixture(state({ data, isFetching: true, fetchStatus: 'fetching' }), 'original'), tree = f.render();
      expect(visible(tree)).not.toContain(LOAD); expect(visible(tree).includes(EMPTY)).toBe(data.length === 0);
      expect(dataRows(tree)).toHaveLength(data.length); expect(visible(tree)).toContain(`${data.length} clientes`);
      expect(onlyButton(tree, 'clients.exportCSV').props.disabled).toBe(false); f.quiet();
    }
  });
  it('erro residual com fetch mantém alerta e usa refetch sem cancelRefetch false', async () => {
    const f = fixture(state({ isError: true }), 'original'); await click(onlyButton(f.render(), 'Tentar novamente'));
    expect(f.refetches).toEqual([[]]); f.setRead(state({ isError: true, isFetching: true, fetchStatus: 'fetching' }));
    const tree = f.render(); expect(visible(tree)).toContain(ERROR); expect(visible(tree)).not.toContain(LOAD);
    expect(onlyButton(tree, 'Tentando novamente...').props.disabled).toBe(true); f.quiet();
  });
});

describe('APP95 candidato: somente leitura usual de Clientes, casos preparados', () => {
  it('pending inicial e pausado priorizam status, nunca vazio/contagem ou ações stale', () => {
    for (const next of [state({ isPending: true, isFetching: true, fetchStatus: 'fetching' }), state({ isPending: true, fetchStatus: 'paused' })]) {
      const f = fixture(next); expectRead(f.render(), 'loading'); expect(f.refetches).toEqual([]); f.quiet();
    }
  });
  it('fetch com [] ou cache populado retira vazio/linhas/contagem e bloqueia export', () => {
    for (const data of [[], ROWS]) { const f = fixture(state({ data, isFetching: true, fetchStatus: 'fetching' })); expectRead(f.render(), 'loading'); f.quiet(); }
  });
  it('erro com nenhum cache, [] ou cache populado mostra apenas alerta/retry', () => {
    for (const data of [undefined, [], ROWS]) { const f = fixture(state({ data, isError: true })); expectRead(f.render(), 'error'); expect(f.refetches).toEqual([]); f.quiet(); }
  });
  it('erro residual com fetch prioriza status e desmonta alerta/retry', () => {
    const f = fixture(state({ data: ROWS, isError: true, isFetching: true, fetchStatus: 'fetching' })); expectRead(f.render(), 'loading'); f.quiet();
  });
  it('sucesso [] conserva convite e NovoClienteModal opaco abre sem mutation', () => {
    const f = fixture(state({ data: [] })); expectRead(f.render(), 'empty'); click(onlyButton(f.render(), 'clients.registerFirstClient'));
    const modals = elements(f.render()).filter(n => n.type === 'NovoClienteModal'); expect(modals).toHaveLength(1); expect(modals[0].props.open).toBe(true); expect(modals[0].props.clienteEditar).toBeNull(); f.quiet();
  });
  it('sucesso array/envelope preserva snapshots integrais de linhas e ações originais', () => {
    for (const data of [ROWS, { clientes: ROWS }]) {
      const f = fixture(state({ data })), old = fixture(state({ data }), 'original'); const tree = f.render(); expectRead(tree, 'rows');
      const rows = dataRows(tree), originalRows = dataRows(old.render()); expect(snapshot(rows)).toEqual(snapshot(originalRows));
      expect(snapshotBytes(rows).equals(snapshotBytes(originalRows))).toBe(true);
      expect(rows.map(r => r.props.key)).toEqual([951, 952]); expect(visible(rows[0])).toContain('MEMORIA-951'); expect(visible(rows[0])).toContain('720');
      expect(visible(rows[1])).toContain('common.inactiveStatus'); expect(visible(rows[1])).toContain('200');
      expect(elements(rows).filter(n => n.type === 'Button')).toHaveLength(6); f.quiet(); old.quiet();
    }
  });
  it('Novo Cliente permanece habilitado em pending/fetch/error e só abre modal opaco', () => {
    for (const next of [state({ isPending: true, fetchStatus: 'paused' }), state({ data: ROWS, isFetching: true, fetchStatus: 'fetching' }), state({ isError: true })]) {
      const f = fixture(next), button = onlyButton(f.render(), 'clients.newClient'); expect(button.props.disabled).toBeUndefined(); click(button);
      const modal = elements(f.render()).find(n => n.type === 'NovoClienteModal'); expect(modal?.props.open).toBe(true); expect(modal?.props.clienteEditar).toBeNull(); expect(f.refetches).toEqual([]); f.quiet();
    }
  });
  it('retry usa somente list.refetch({cancelRefetch:false}) e transição injetada não altera mutations', async () => {
    const f = fixture(state({ data: ROWS, isError: true })), tree = f.render(); expectRead(tree, 'error'); const retry = onlyButton(tree, 'Tentar novamente'); expect(retry.props.disabled).toBe(false);
    const beforeQueries = [...f.queries], beforeWrites = [...f.hooks.writes]; await click(retry);
    expect(f.refetches).toEqual([[{ cancelRefetch: false }]]); expect(f.queries).toEqual(beforeQueries); expect(f.hooks.writes).toEqual(beforeWrites);
    f.setRead(state({ data: ROWS, isError: true, isFetching: true, fetchStatus: 'fetching' })); expectRead(f.render(), 'loading');
    f.setRead(state({ data: ROWS })); expectRead(f.render(), 'rows'); expect(f.queries.every(args => args.length === 0)).toBe(true); f.quiet();
  });
  it('leitura repetida de erro não dispara mutation, toast, escrita de hook ou refetch', () => {
    const f = fixture(state({ isError: true })); expectRead(f.render(), 'error'); expectRead(f.render(), 'error');
    expect(f.queries).toEqual([[], []]); expect(f.hooks.writes).toEqual([]); expect(f.refetches).toEqual([]); f.quiet();
  });
});
