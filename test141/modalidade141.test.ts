// @vitest-environment node
/** Etapa141 — preparado, NOTRUN pelo autor. Harness externo deve incluir test141.
 * Lê fontes ATUAIS141. Strip só em provas de integridade/histórico140, nunca UI141.
 * VM executa função NovoContrato inteira e chooser/helper reais; React elements e
 * ReactDOM SSR reais. Hooks fixture em memória; RPC/storage/filhos são bordas mockadas.
 * Não prova effects reais, layout, browser ou integração DB. Não importa testes140.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { hashes141, inversasNovoContrato141, sha256141, stripNovoContrato141 } from './visual141.baseline';

const root141 = new URL('../', import.meta.url);
const read141 = (path: string) => readFileSync(new URL(path, root141), 'utf8');
const novo141 = () => read141(hashes141.novo.path);
const chooser141 = () => read141(hashes141.chooser.path);
const modes141 = ['diario', 'semanal', 'quinzenal', 'mensal', 'tabela_price'] as const;
type Mode141 = typeof modes141[number];
const ast141 = (source: string, kind = ts.ScriptKind.TSX) => ts.createSourceFile('actual141.tsx', source, ts.ScriptTarget.Latest, true, kind);
function fn141(source: string, name: string): ts.FunctionDeclaration {
  const fn = ast141(source).statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === name);
  if (!fn?.body) throw new Error(`Função real ausente: ${name}`);
  return fn;
}
function walk141(node: ts.Node, action: (node: ts.Node) => void): void { action(node); ts.forEachChild(node, child => walk141(child, action)); }
function compile141(source: string): string {
  const result = ts.transpileModule(source, { fileName: 'actual141.tsx', reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } });
  expect((result.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error)).toEqual([]);
  return result.outputText;
}
type Query141 = { data: any; isError: boolean; isLoading: boolean; isFetching: boolean; isStale: boolean; refetch: () => undefined };
const query141 = (data: any, patch: Partial<Query141> = {}): Query141 => ({ data, isError: false, isLoading: false, isFetching: false, isStale: false, refetch: () => undefined, ...patch });
const cap141 = (patch: Partial<Query141> = {}) => query141({ disponivel: true, modalidades: [...modes141] }, patch);
type Props141 = Record<string, any> & { children?: React.ReactNode };
type Ref141 = { current: any };
function harness141() {
  let auth = query141({ id: 7 }), cap = cap141(), search = '', storageError = false, cursor = 0;
  let force = 0, uuid = 0, business = 0, writes = 0;
  const refs: Ref141[] = [], entries = new Map<string, string>(), mounts: Props141[] = [], monthly: Props141[] = [], authOptions: Props141[] = [], capOptions: Props141[] = [];
  const forbidden = () => { business++; throw new Error('Borda financeira/rede proibida'); };
  const exports141: Record<string, any> = {};
  const moduleChooser = ast141(chooser141()).statements.filter(node => !ts.isImportDeclaration(node)).map(node => node.getText()).join('\n');
  const moduleNovo = fn141(novo141(), 'NovoContrato').getText().replace('export default function', 'function');
  const context = {
    React, exports: exports141, URLSearchParams,
    window: { location: { get search() { return search; } } }, document: undefined,
    crypto: { randomUUID: () => { uuid++; throw new Error('Novo UUID proibido'); } }, fetch: forbidden, require: forbidden,
    modalidadesMultimodal: ['mensal', 'semanal', 'quinzenal', 'diario', 'tabela_price'],
    tipoTaxaMultimodal: { mensal: 'mensal', semanal: 'semanal', quinzenal: 'quinzenal', diario: 'diaria', tabela_price: 'mensal' },
    chaveIntencao: (id: number, action: string) => `mensal:${id}:${action}`,
    chaveMultimodal: (id: number, action: string) => `multimodal:${id}:${action}`,
    sessionStorage: { getItem: (key: string) => { if (storageError) throw new Error('Storage indisponível'); return entries.get(key) ?? null; },
      setItem: () => { writes++; throw new Error('Escrita storage proibida'); }, removeItem: () => { writes++; throw new Error('Limpeza storage proibida'); } },
    useLocation: () => ['', () => undefined],
    useRef: (initial: any) => { const index = cursor++; return refs[index] ?? (refs[index] = { current: initial }); },
    useState: (_initial: any) => { cursor++; return [0, (update: any) => { force = typeof update === 'function' ? update(force) : update; }]; },
    trpc: { auth: { me: { useQuery: (_: any, options: Props141) => { authOptions.push(options); return auth; } } },
      emprestimosMultimodal: { disponibilidade: { useQuery: (_: any, options: Props141) => { capOptions.push(options); return cap; } }, criar: { mutate: forbidden } },
      clientes: { list: { useQuery: forbidden } }, caixa: { contas: { useQuery: forbidden } }, contratos: { create: { useMutation: forbidden } } },
    Button: ({ children, variant: _variant, ...props }: Props141) => React.createElement('button', props, children),
    EmprestimoMultimodalCriar: (props: Props141) => { mounts.push(props); return React.createElement('section', { 'data-form141': props.modalidadeInicial }); },
    EmprestimoSeguroCriar: (props: Props141) => { monthly.push(props); return React.createElement('section', { 'data-monthly141': true }); },
  };
  vm.runInNewContext(compile141(`${moduleChooser}\n${moduleNovo}\nexports.NovoContrato = NovoContrato;`), context, { timeout: 1000 });
  const render = (): React.ReactElement<Props141> => { cursor = 0; return exports141.NovoContrato(); };
  const ssr = (element = render()) => renderToStaticMarkup(element);
  const choose = (mode: Mode141): void => {
    const element = render();
    expect(element.type).toBe(exports141.ModalidadeAntes141);
    element.props.onEscolher(mode);
  };
  return { render, ssr, choose, exports: exports141, entries, refs, mounts, monthly, authOptions, capOptions,
    setAuth: (next: Query141) => { auth = next; }, setCap: (next: Query141) => { cap = next; }, setSearch: (next: string) => { search = next; },
    failStorage: () => { storageError = true; },
    get counters() { return { force, uuid, business, writes }; },
    helper: (a = auth, c = cap, owner = 7): Mode141[] => [...exports141.modalidadesDisponiveis141(a, c, owner)],
  };
}
function elements141(root: React.ReactNode): React.ReactElement<Props141>[] {
  const list: React.ReactElement<Props141>[] = [];
  function visit(node: React.ReactNode): void {
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (!React.isValidElement<Props141>(node)) return;
    list.push(node); visit(node.props.children);
  }
  visit(root); return list;
}
const formSeeds141 = (tree: React.ReactNode) => elements141(tree).filter(node => node.props.modalidadeInicial !== undefined);
const cardButtons141 = (h: ReturnType<typeof harness141>, element = h.render()) => elements141(h.exports.ModalidadeAntes141(element.props)).filter(node => node.type === 'button' && node.props.className === 'cp-mode141-card');


describe('141: integridade AST e reversão portátil sobre fonte real', () => {
  it('SHA141 e inversas únicas restauram SHA140 exato, sem importar testes140', () => {
    const source = novo141(); expect(sha256141(source)).toBe(hashes141.novo.final);
    const restored = stripNovoContrato141(source);
    expect(sha256141(restored)).toBe('5f2f4933db0fd2eb80431fdb7e8865ab2ab62bd372269bdb33ab3ec95464ae11');
    expect(inversasNovoContrato141).toHaveLength(4);
    for (const inverse of inversasNovoContrato141) expect(inverse.occurrences).toBe(1);
    for (const corrupt of [source + '\n', source + source, '', source.replace(/\n/g, '\r\n'), restored]) expect(() => stripNovoContrato141(corrupt)).toThrow(/SHA-256/);
  });
  it('parsing TSX real válido; legado, main e guards140 ficam byte-exatos', () => {
    const current = novo141(), previous = stripNovoContrato141(current);
    for (const source of [current, chooser141()]) {
      expect((ast141(source) as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] }).parseDiagnostics).toEqual([]);
    }
    expect(current.slice(fn141(current, 'NovoContrato').end)).toBe(previous.slice(fn141(previous, 'NovoContrato').end));
    const main = '  return <div className="cp-loan140-page">';
    expect(current.slice(current.lastIndexOf(main))).toBe(previous.slice(previous.lastIndexOf(main)));
    const start = '  if (!user) return', end = '  if (params.get(\'modalidade\') === null';
    expect(current.slice(current.indexOf(start), current.indexOf(end))).toBe(previous.slice(previous.indexOf(start), previous.indexOf(main)));
    const keySeeds: string[] = [];
    walk141(fn141(current, 'NovoContrato'), node => {
      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText() === 'EmprestimoMultimodalCriar') keySeeds.push(node.getText());
    });
    expect(keySeeds).toEqual(['<EmprestimoMultimodalCriar key={user.id} modalidadeInicial={modalidade} onSuccess={id => setLocation(`/emprestimos/${id}`)} />']);
  });
  it('helper portátil só importa assert/crypto e não usa ambiente ou JSON externo', () => {
    const source = read141('test141/visual141.baseline.ts');
    const imports = ast141(source).statements.filter(ts.isImportDeclaration).map(node => (node.moduleSpecifier as ts.StringLiteral).text).sort();
    expect(imports).toEqual(['node:assert/strict', 'node:crypto']);
    expect(source).not.toMatch(/readFileSync|process\.cwd|\/home\/ubuntu\/|require\(|\bfetch\(/);
    expect(fn141(source, 'stripNovoContrato141').parameters).toHaveLength(1);
  });
});

describe('141: NovoContrato e chooser reais em VM/SSR sem gesto financeiro', () => {
  it('chooser antes do gesto: cinco cards, zero formulários montados e zero chamadas financeiras/storage/UUID', () => {
    const h = harness141(), html = h.ssr();
    expect(html).toContain('Como serão os pagamentos?');
    expect(cardButtons141(h)).toHaveLength(5);
    expect(formSeeds141(h.render())).toHaveLength(0);
    expect(h.mounts).toHaveLength(0); expect(h.monthly).toHaveLength(0);
    expect(h.counters).toEqual({ force: 0, uuid: 0, business: 0, writes: 0 });
    expect(html).not.toMatch(/<form\b|<input\b|<select\b|data-form141|data-monthly141/);
    expect(h.authOptions[0].staleTime).toBeUndefined(); expect(h.capOptions[0].staleTime).toBeUndefined();
    expect(h.capOptions[0].enabled).toBe(true); expect(h.capOptions[0].refetchOnMount).toBe(false);
    for (const button of cardButtons141(h)) {
      expect(button.props.type).toBe('button'); expect(button.props.disabled).toBe(false);
      expect(button.props['aria-labelledby']).toBeTruthy(); expect(button.props['aria-describedby']).toBeTruthy();
    }
  });
  it.each(modes141)('%s só abre após clique real no card e propseed correto; key owner intacta', mode => {
    const h = harness141(), card = cardButtons141(h).find(node => node.key === mode)!;
    card.props.onClick();
    const seeds = formSeeds141(h.render()); expect(seeds).toHaveLength(1);
    expect(seeds[0].props.modalidadeInicial).toBe(mode); expect(seeds[0].key).toBe('7');
    h.ssr(); expect(h.mounts).toHaveLength(1); expect(h.monthly).toHaveLength(0);
    expect(h.counters).toEqual({ force: 1, uuid: 0, business: 0, writes: 0 });
  });
  it('isStale padrão não bloqueia escolha em memória nem modifica política original de consultas', () => {
    const h = harness141(); h.setAuth(query141({ id: 7 }, { isStale: true })); h.setCap(cap141({ isStale: true }));
    expect(h.helper()).toEqual(modes141); expect(cardButtons141(h).every(node => !node.props.disabled)).toBe(true);
    h.choose('diario'); expect(formSeeds141(h.render())[0].props.modalidadeInicial).toBe('diario');
    expect(h.authOptions[0]).toEqual({refetchOnWindowFocus:false});
    expect(h.capOptions[0]).toEqual({enabled:true,refetchOnMount:false});
    expect(h.counters).toEqual({force:1,uuid:0,business:0,writes:0});
  });
  it('cap false: somente Mensal habilitado e fallback140 só abre após gesto', () => {
    const h = harness141(); h.setCap(query141({ disponivel: false, modalidades: [] }));
    const cards = cardButtons141(h); expect(cards.filter(node => !node.props.disabled).map(node => node.key)).toEqual(['mensal']);
    h.ssr(); expect(h.monthly).toHaveLength(0);
    cards.find(node => node.key === 'diario')!.props.onClick(); expect(h.counters.force).toBe(0);
    cards.find(node => node.key === 'mensal')!.props.onClick();
    expect(h.counters.force).toBe(0); // h.ssr fez outro render: callback anterior deve ser vetado.
    cardButtons141(h).find(node => node.key === 'mensal')!.props.onClick();
    expect(h.ssr()).toContain('data-monthly141'); expect(h.monthly).toHaveLength(1);
    expect(h.mounts).toHaveLength(0);
  });
  it.each(['isError', 'isLoading', 'isFetching'] as const)('cap %s bloqueia cards e callback sintético', flag => {
    const h = harness141(); h.setCap(cap141({ [flag]: true }));
    const element = h.render(), cards = cardButtons141(h, element);
    expect(cards.every(node => node.props.disabled)).toBe(true);
    element.props.onEscolher('diario'); cards[0].props.onClick();
    expect(h.counters.force).toBe(0); expect(h.mounts).toHaveLength(0);
  });
  it.each(['isError', 'isLoading', 'isFetching'] as const)('auth %s bloqueia gesto e capacidades; sessão fetching preserva user', flag => {
    const h = harness141(), old = h.render(); h.setAuth(query141({ id: 7 }, { [flag]: true }));
    const tree = h.render(); old.props.onEscolher('diario');
    expect(h.counters.force).toBe(0); expect(h.helper()).toEqual([]);
    if (flag === 'isError' || flag === 'isLoading') expect(h.ssr(tree)).toContain('Conferindo a sessão');
    else expect(cardButtons141(h, tree).every(node => node.props.disabled)).toBe(true);
    if (flag === 'isFetching') expect(h.capOptions.at(-1)?.enabled).toBe(false);
  });
  it('contratos de capacidade inválidos/ausentes nunca liberam modos por presunção', () => {
    const h = harness141();
    for (const data of [undefined, { disponivel: true }, { disponivel: true, modalidades: ['mensal'] },
      { disponivel: true, modalidades: ['mensal', 'mensal', 'diario', 'semanal', 'quinzenal'] },
      { disponivel: true, modalidades: ['mensal', 'diario', 'semanal', 'quinzenal', 'venda'] },
      { disponivel: false, modalidades: ['mensal'] }]) expect(h.helper(query141({ id: 7 }), query141(data))).toEqual([]);
    expect(h.helper(query141({ id: 8 }), cap141(), 7)).toEqual([]);
  });
  it('callbacks antigos não furam refetch, mudança A→B nem volta A→B→A', () => {
    const h = harness141(), oldA = h.render();
    h.setAuth(query141({ id: 7 }, { isFetching: true })); h.render(); oldA.props.onEscolher('diario'); expect(h.counters.force).toBe(0);
    h.setAuth(query141({ id: 8 })); const b = h.render(); oldA.props.onEscolher('semanal'); expect(h.counters.force).toBe(0);
    h.setAuth(query141({ id: 7 })); h.render(); oldA.props.onEscolher('quinzenal'); b.props.onEscolher('mensal'); expect(h.counters.force).toBe(0);
    h.choose('tabela_price'); expect(formSeeds141(h.render())[0].props.modalidadeInicial).toBe('tabela_price');
  });
  it('callback de antes do refetch não revive após refetch concluir no mesmo owner', () => {
    const h = harness141(), beforeRefetch = h.render();
    h.setCap(cap141({ isFetching: true })); h.render();
    h.setCap(cap141()); h.render();
    beforeRefetch.props.onEscolher('diario'); expect(h.counters.force).toBe(0);
    h.choose('semanal'); expect(formSeeds141(h.render())[0].props.modalidadeInicial).toBe('semanal');
  });
  it('choice A perde validade em B e não ressuscita ao voltar A; refetch mesmo owner não limpa seed/form', () => {
    const h = harness141(); h.choose('quinzenal');
    expect(formSeeds141(h.render())[0].props.modalidadeInicial).toBe('quinzenal');
    h.setAuth(query141({ id: 7 }, { isFetching: true }));
    expect(formSeeds141(h.render())[0].props.modalidadeInicial).toBe('quinzenal');
    h.setAuth(query141({ id: 7 })); expect(formSeeds141(h.render())[0].key).toBe('7');
    h.setAuth(query141({ id: 8 })); expect(h.render().type).toBe(h.exports.ModalidadeAntes141);
    h.setAuth(query141({ id: 7 })); expect(h.render().type).toBe(h.exports.ModalidadeAntes141);
    expect(h.counters.force).toBe(1);
  });
  it('contexto atual bloqueia old closure quando nova consulta falha ou reconfere mesmo com antigo snapshot pronto', () => {
    for (const flag of ['isError', 'isLoading', 'isFetching'] as const) {
      const h = harness141(), old = h.render(); h.setCap(cap141({ [flag]: true })); h.render(); old.props.onEscolher('diario');
      expect(h.counters.force).toBe(0);
    }
  });
});

describe('141: prioridade de intenções, recovery e atalhos explícitos', () => {
  it.each(['mensal', 'multimodal'])('journal %s bypass chooser mesmo cap indisponível e preserva bytes/UUID', cycle => {
    const h = harness141(), key = `${cycle}:7:criar`, journal = '{"payload":{"idempotencyKey":"uuid-pendente141"},"recovery":{"status":"not_executed"}}';
    h.entries.set(key, journal); h.setCap(cap141({ isError: true }));
    const tree = h.render(); expect(tree.type).not.toBe(h.exports.ModalidadeAntes141);
    const html = h.ssr(tree); expect(html).toContain(cycle === 'mensal' ? 'data-monthly141' : 'data-form141');
    expect(h.entries.get(key)).toBe(journal); expect(h.counters).toEqual({ force: 0, uuid: 0, business: 0, writes: 0 });
  });
  it.each(['mensal', 'multimodal', 'dois'])('pendência %s já observada não vira chooser durante auth.fetching', cycle => {
    const h = harness141();
    if (cycle !== 'multimodal') h.entries.set('mensal:7:criar', 'uuid-mensal-preservado');
    if (cycle !== 'mensal') h.entries.set('multimodal:7:criar', 'uuid-multimodal-preservado');
    const before = [...h.entries.entries()]; h.render();
    h.setAuth(query141({ id: 7 }, { isFetching: true }));
    expect(h.render().type).not.toBe(h.exports.ModalidadeAntes141);
    expect([...h.entries.entries()]).toEqual(before);
    expect(h.counters).toEqual({ force: 0, uuid: 0, business: 0, writes: 0 });
    h.setAuth(query141({ id: 7 })); expect(h.render().type).not.toBe(h.exports.ModalidadeAntes141);
  });
  it('dois intents priorizam guard140; conferir ciclo não pede modalidade ou limpa intenção', () => {
    const h = harness141(); h.entries.set('mensal:7:criar', 'mensal-uuid'); h.entries.set('multimodal:7:criar', 'multimodal-uuid');
    const tree = h.render(); expect(h.ssr(tree)).toContain('Há intenções em dois ciclos'); expect(h.mounts).toHaveLength(0);
    const buttons = elements141(tree).filter(node => typeof node.props.onClick === 'function'); expect(buttons).toHaveLength(2);
    buttons[1].props.onClick(); expect(h.ssr()).toContain('data-form141');
    expect([...h.entries.values()]).toEqual(['mensal-uuid', 'multimodal-uuid']); expect(h.counters.writes).toBe(0); expect(h.counters.uuid).toBe(0);
  });
  it('storage indisponível é guard anterior; intent surgida entre render/clique veta choice', () => {
    const h = harness141(); h.failStorage(); expect(h.ssr()).toContain('Não foi possível conferir a intenção'); expect(h.mounts).toHaveLength(0);
    const late = harness141(), tree = late.render(); late.entries.set('multimodal:7:criar', 'uuid-late'); tree.props.onEscolher('diario');
    expect(late.counters.force).toBe(0); expect(late.entries.get('multimodal:7:criar')).toBe('uuid-late');
  });
  it.each([...modes141, 'emprestimo_diario', 'emprestimo_padrao'])('URI válida %s vai direto ao form sem importar valores financeiros', requested => {
    const h = harness141(); h.setSearch(`?modalidade=${requested}&valorPrincipal=9999&clienteId=44&contaCaixaId=88&taxaJuros=77`);
    const seed = formSeeds141(h.render())[0]; expect(seed).toBeDefined();
    expect(seed.props.modalidadeInicial).toBe(requested === 'emprestimo_diario' ? 'diario' : requested === 'emprestimo_padrao' ? 'mensal' : requested);
    expect(Object.keys(seed.props).sort()).toEqual(['modalidadeInicial', 'onSuccess']); expect(h.counters.force).toBe(0);
  });
  it.each(['?modalidade=venda', '?modalidade=cheque', '?modalidade=', '?modalidade=mensal&tipoTaxa=diaria', '?tipoTaxa=anual'])('URI inválida %s não é convertida nem substituída por chooser', search => {
    const h = harness141(); h.setSearch(search); const tree = h.render();
    expect(tree.type).not.toBe(h.exports.ModalidadeAntes141); expect(h.ssr(tree)).toContain('Não será convertido');
    expect(h.mounts).toHaveLength(0); expect(h.monthly).toHaveLength(0); expect(h.counters.force).toBe(0);
  });
  it('URI alterada após render rejeita callback antigo, sem sobrescrever atalho', () => {
    const h = harness141(), tree = h.render(); h.setSearch('?modalidade=venda'); tree.props.onEscolher('mensal'); expect(h.counters.force).toBe(0);
  });
});

describe('141: CSS local, alvos44px e foco declarado', () => {
  it('hash real e todos seletores cp-mode141; só tokens existentes, sem URL/global', () => {
    const source = read141(hashes141.css.path); expect(sha256141(source)).toBe(hashes141.css.final);
    const root = postcss.parse(source); root.walkRules(rule => {
      for (const selector of rule.selector.split(',')) expect(selector.trim()).toMatch(/^\.cp-mode141(?:-[a-z-]+)?(?=\s|[.:#\[]|$)/);
    });
    expect(source).toContain('min-height: 44px'); expect(source).toContain(':focus-visible'); expect(source).toContain('outline: 2px');
    expect(source).toContain('minmax(0, 1fr)'); expect(source).not.toMatch(/:root|@import|@font-face|url\(/);
    const tokens = new Set(['foreground', 'muted-foreground', 'border', 'card', 'card-foreground', 'primary', 'muted', 'background', 'cp-focus130', 'ring']);
    for (const match of source.matchAll(/var\(--([a-z0-9-]+)/g)) expect(tokens.has(match[1])).toBe(true);
    expect(sha256141(chooser141())).toBe(hashes141.chooser.final);
  });
});
