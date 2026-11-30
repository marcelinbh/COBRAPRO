// @vitest-environment node
/** APP92 privado — PREPARADO, NÃO EXECUTADO.
 * Doctor AST/VM do componente INTEIRO e dos seus helpers reais: não importa
 * Cobradores, APP, router, ENV ou traduções. Hooks, JSX e tRPC são em memória.
 * Não é ReactDOM, React Query real, integração de transporte, browser ou E2E.
 * Transições de query são injetadas explicitamente; o harness não promete
 * deduplicação/abort/reconnect do transporte. Retry é observado por seus args.
 * Infra92 fornece vitest/typescript na montagem. Sem fallback para ROOT.
 * Original91 é reconstruído do candidato por DUAS inversas literais e SHA
 * integral; não instalar original91/inverse-fullfile para executar este teste.
 * RED é caracterização explícita do defeito antigo, não it.fails/skip.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { Script, createContext } from 'node:vm';
import type * as TS from 'typescript';
import { describe, it, expect, vi } from 'vitest';

const APP = new URL('../../../', import.meta.url);
const PAGE = 'client/src/pages/Cobradores.tsx';
const FIXTURE = new URL('./Cobradores92.read-state.fixture.json', import.meta.url);
const PINNED_HEAD91 = '4b9bb9fef73b6ed5039802508e26eedb225d1daa'; // informado; não consultado via Git
const ORIGINAL91_SHA256 = 'faddc0facccfbcd0f93b0845fa4f85f22855c3c3ef372dc8ee3a0608b5f933f7';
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
  expect(pin.original.headInformed).toBe(PINNED_HEAD91);
  expect(pin.original.sha256).toBe(ORIGINAL91_SHA256);
  expect(pin.regions.map(region => region.id)).toEqual(['query-list', 'jsx-list-prefix']);
  const bytes = readFileSync(new URL(PAGE, APP));
  expect(bytes.byteLength).toBe(pin.candidate.bytes);
  expect(hash(bytes)).toBe(pin.candidate.sha256);
  const candidate = bytes.toString('utf8');
  expect(Buffer.from(candidate).equals(bytes), 'UTF-8 deve preservar bytes integrais').toBe(true);
  let original = candidate;
  for (const region of pin.regions) original = replaceOnce(original, region.candidate, region.original);
  expect(Buffer.byteLength(original)).toBe(pin.original.bytes);
  expect(hash(original)).toBe(ORIGINAL91_SHA256);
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
    ts.isFunctionDeclaration(statement) && statement.name?.text === 'Cobradores');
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
  // Sem fatias de handlers/JSX: todas as declarações não-import são reais.
  return file.statements.filter(statement => !ts.isImportDeclaration(statement))
    .map(statement => statement.getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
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
type QueryState = {
  data: Cobrador[] | undefined; isPending: boolean; isFetching: boolean; isError: boolean;
  fetchStatus: 'idle' | 'fetching' | 'paused';
};
function readState(overrides: Partial<QueryState> = {}): QueryState {
  return { data: undefined, isPending: false, isFetching: false, isError: false, fetchStatus: 'idle', ...overrides };
}
type MutationName = 'create' | 'update' | 'delete';
type MutationCallbacks = { onSuccess: () => unknown; onError: (error: { message: string }) => unknown };
type QueryCall = { reader: 'list' | 'performance'; args: unknown[] };
type MutationCall = { name: MutationName; args: unknown[] };
function fixture(initial: QueryState, mode: 'candidate' | 'original' = 'candidate') {
  const source = sources()[mode], file = parse(source), hooks = new Hooks();
  let state: QueryState = initial;
  const queries: QueryCall[] = [], mutations: MutationCall[] = [], refetches: unknown[][] = [];
  const notices: { kind: 'success' | 'error'; message: string }[] = [];
  const registrations: { name: MutationName; callbacks: MutationCallbacks }[] = [];
  const forbidden = vi.fn((..._args: unknown[]): never => { throw Error('APP92 fronteira proibida'); });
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
  function mutation(name: MutationName) {
    return { useMutation: (callbacks: MutationCallbacks) => {
      registrations.push({ name, callbacks });
      return { isPending: false, mutate: (...args: unknown[]): void => { mutations.push({ name, args }); } };
    } };
  }
  const bindings: Record<string, unknown> = {
    useState: hooks.useState,
    useTranslation: () => ({ t: (key: string): string => key }), // tradução identificadora, não locale real
    React: { createElement: (type: string, props: Record<string, unknown> | null, ...children: Tree[]): Element =>
      ({ type, props: props ?? {}, children }) },
    trpc: { cobradores: {
      list: { useQuery: (...args: unknown[]) => { queries.push({ reader: 'list', args }); return listResult; } },
      performance: { useQuery: (...args: unknown[]) => { queries.push({ reader: 'performance', args }); return { data: [] }; } },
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
  const compiled = ts.transpileModule(appSource(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React },
    reportDiagnostics: true,
  });
  expect(compiled.diagnostics?.filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const context = createContext(bindings, { codeGeneration: { strings: false, wasm: false } });
  const renderComponent = new Script(compiled.outputText + '\nCobradores;', {
    filename: `APP92-${mode}-Cobradores-entire.js`,
  }).runInContext(context, { timeout: 1000 }) as () => Element;
  function render(): Element { return hooks.render(renderComponent); }
  function setRead(next: QueryState): void { state = next; }
  function quiet(): void {
    expect(mutations).toEqual([]); expect(notices).toEqual([]); expect(forbidden).not.toHaveBeenCalled();
  }
  return { render, setRead, hooks, queries, mutations, refetches, notices, registrations, forbidden, quiet };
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

// 20 casos expandidos: 2 doctors + 2 RED + 16 GREEN (inclui it.each de 3 estados).
describe('APP92 doctors estáticos honestos: pins, duas inversas e escopo de uma tela', () => {
  it('fixa bytes integrais candidato/original91 e prova ida/volta das duas regiões', () => {
    const loaded = sources();
    expect(loaded.original).not.toBe(loaded.candidate);
    expect(loaded.pin.regions).toHaveLength(2);
    const region = loaded.pin.regions[1];
    expect(region.original).toContain('{cobradores.length === 0 && (');
    expect(region.original).toContain('{cobradores.map((k) => (');
    expect(region.candidate).toContain('{!carregandoLista && !erroLista && cobradores.map((k) => (');
  });
  it('extrai componente inteiro e conserva mutations, handlers, modal, performance e corpo dos cards', () => {
    const loaded = sources(), old = parse(loaded.original), next = parse(loaded.candidate);
    for (const file of [old, next]) {
      const whole = component(file);
      expect(appSource(file)).toContain(whole.getText(file).replace(/^export\s+(?:default\s+)?/, ''));
      expect(appSource(file)).not.toMatch(/^import\s/m);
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
    for (const marker of ['      {tab === "performance" && (', '      {/* Modal Criar/Editar */}']) {
      expect(loaded.candidate.slice(loaded.candidate.indexOf(marker))).toBe(loaded.original.slice(loaded.original.indexOf(marker)));
    }
    const cardStart = '            <Card key={k.id}', cardEnd = '          ))}';
    const cards = (source: string): string => {
      const start = source.indexOf(cardStart), end = source.indexOf(cardEnd, start);
      expect(start).toBeGreaterThan(-1); expect(end).toBeGreaterThan(start); return source.slice(start, end + cardEnd.length);
    };
    expect(cards(loaded.candidate)).toBe(cards(loaded.original));
    expect(loaded.pin.regions[0].candidate).toContain('isPending: listaPendente, isFetching: buscandoLista, isError: erroLista');
    expect(loaded.pin.regions[0].candidate).toContain('const carregandoLista = listaPendente || buscandoLista;');
    expect(loaded.pin.regions[0].candidate).not.toContain('isLoading');
    const retry = walk(component(next), node => ts.isJsxElement(node) &&
      node.getText(next).startsWith('<Button ') && node.getText(next).includes('Tentar novamente'));
    expect(retry).toHaveLength(1);
    expect(retry[0].getText(next)).toContain('disabled={buscandoLista}');
    expect(retry[0].getText(next)).toContain('onClick={() => refetch({ cancelRefetch: false })}');
    // Não se alega observar disabled=true: o botão é desmontado durante carga.
  });
});

describe('APP92 RED explícito do original91 reconstruído e fixado por SHA', () => {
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

describe('APP92 GREEN: estado de leitura, cache e retry da lista real', () => {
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
    expect(cards.map(card => snapshot(card))).toEqual(elements(oldTree).filter(node => node.type === 'Card').map(card => snapshot(card)));
    expect(cards.map(card => card.props.key)).toEqual([921, 922]);
    expect(String(cards[0].props.className)).not.toContain('opacity-50');
    expect(String(cards[1].props.className)).toContain('opacity-50');
    expect(visible(cards[0])).toContain('Ana ativa'); expect(visible(cards[0])).toContain('2.8 %');
    expect(visible(cards[0])).toContain('collectors.active'); expect(visible(cards[0])).toContain('MEMORIA-921');
    expect(visible(cards[1])).toContain('Sem e-mail'); expect(visible(cards[1])).toContain('collectors.inactive');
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
    // O hook de performance existente é modelado, não mudado nem chamado via refetch.
    expect(f.queries.filter(query => query.reader === 'performance')).toHaveLength(2);
    expect(f.hooks.writes).toEqual([]); expect(f.refetches).toEqual([]); f.quiet();
  });
});
