// @vitest-environment node
/** APP88 / shortcuts — PREPARADO, NÃO EXECUTADO.
 * Extrai declarações APP reais por AST, sem reescrever handlers nem guards.
 * A futura execução transpila SOMENTE em memória/VM: hooks e JSX determinísticos,
 * sem ReactDOM, browser, HTTP, banco, UUID, storage real, mensagens ou writer real.
 * RED caracteriza a causa antiga; GREEN aplica os mesmos requisitos ao candidato.
 * Não é reprodução produtiva, E2E nem prova de integração dos serviços.
 * Candidato: APP88_CANDIDATE_ROOT ou descoberta ascendente (inclusive /tmp/app88
 * e import.meta.dirname relocada/binding AST). Nunca deriva de APP86/87_ORIGINAL_ROOT.
 * Original: APP88_ORIGINAL_ROOT, com pins do HEAD de produção87 informado.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script, createContext } from 'node:vm';
import type * as TS from 'typescript';
import { describe, expect, it, vi } from 'vitest';

const SIM = 'client/src/pages/Simulador.tsx';
const CFG = 'client/src/pages/Configuracoes.tsx';
const APP_FILE = 'client/src/App.tsx';
const NOVO = 'client/src/pages/NovoContrato.tsx';
const REPORT = 'client/src/pages/RelatorioDiario.tsx';
const FINANCE = 'shared/finance.ts';
const MODES = 'shared/emprestimosMultimodalCalculo.ts';
const CONFIRM = 'client/src/components/EmprestimoMultimodalCriar.tsx';
const SERVER_ROUTER = 'server/routers.ts';
const HEAD = '2cbe85210fa2c404a0b0c8b1ebd2054e2fdf0ddd';
const PIN: Record<string, string> = {
  [SIM]: 'a8c2bf8eb6be5cbdbf16b0b56b3d4a0da51bd675fe4d1127f29e14f9d7368452',
  [CFG]: '0134bf138af3c15124fc514a759185fc7f6efba2735c9629adcce15f5e79f17c',
  [APP_FILE]: '8c8d5b2901a3f981d83f9531c5c52e68a71068f5e61896a7ecb8609bf9374d8e',
  [NOVO]: '54ee6c9e47c4234a9774753e34ee9071d3e8194d6e8bd7f5ed06ed933ae10b1f',
  [REPORT]: '8ac386b795c97356d2f0fca66421c1d3e849daefa6fc2fda5df5a8c2a1415b94',
  [FINANCE]: 'fe95a1c3ad1783dc95dcb91b21b92f78417f0ecb359efcd5c8319da9eb016bed',
  [MODES]: '69961a759506cc21e59eb5286d5aad65108c3c5ca7c02a86a5c1f56bffd5a3be',
  [CONFIRM]: 'c79b7263dfcd23a6ab520dca33e2be17d3bf293fb25f9321813eac0cbe2c3dd0',
  [SERVER_ROUTER]: '39470a39e274c7d0c7fca981de3ae1de6b5614cb4813c499e264c7dcf2b45fff',
};
const ORIGINAL = resolve(process.env.APP88_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro');
function candidateRoot() {
  const valid = (dir: string) => dir !== ORIGINAL && dir !== '/home/ubuntu/cobrapro' &&
    [SIM, CFG, APP_FILE, NOVO, REPORT, FINANCE, MODES, CONFIRM].every(p => existsSync(resolve(dir, p)));
  if (process.env.APP88_CANDIDATE_ROOT) {
    const root = resolve(process.env.APP88_CANDIDATE_ROOT);
    if (!valid(root)) throw Error(`APP88_CANDIDATE_ROOT incompleto: ${root}`);
    return root;
  }
  // Não assume '../../../' se o harness relocar import.meta.dirname para a raiz.
  for (const start of [import.meta.dirname, dirname(fileURLToPath(import.meta.url)), process.cwd()]) {
    if (!start) continue;
    for (let dir = resolve(start); ; dir = dirname(dir)) {
      if (valid(dir)) return dir;
      if (dirname(dir) === dir) break;
    }
  }
  throw Error('APP88: monte fontes isoladas e informe APP88_CANDIDATE_ROOT; não usar fallback ao original.');
}
const APP = candidateRoot();
const requireHere = createRequire(resolve(APP, 'package.json'));
const requireOriginal = createRequire(resolve(ORIGINAL, 'package.json'));
const ts: typeof import('typescript') = (() => {
  try { return requireHere('typescript'); }
  catch (e: any) { if (e?.code !== 'MODULE_NOT_FOUND') throw e; return requireOriginal('typescript'); }
})();
function text(path: string, root = APP) {
  const bytes = readFileSync(resolve(root, path));
  if (root === ORIGINAL) {
    expect(PIN[path], `Pin obrigatório: ${path}`).toBeDefined();
    expect(createHash('sha256').update(bytes).digest('hex'), `Original APP88 ${HEAD}: ${path}`).toBe(PIN[path]);
  }
  return bytes.toString('utf8');
}
function ast(path: string, root = APP) {
  return ts.createSourceFile(path, text(path, root), ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}
function walk(node: TS.Node, match: (node: TS.Node) => boolean): TS.Node[] {
  const found: TS.Node[] = [];
  const visit = (n: TS.Node) => { if (match(n)) found.push(n); ts.forEachChild(n, visit); };
  visit(node); return found;
}
function declaration(file: TS.SourceFile, name: string): TS.Statement {
  const nodes = file.statements.filter(s => ts.isFunctionDeclaration(s) && s.name?.text === name ||
    ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && d.name.text === name));
  expect(nodes, `Binding APP real ${name}`).toHaveLength(1); return nodes[0];
}
function source(file: TS.SourceFile, names: string[]) {
  return names.map(name => declaration(file, name).getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
}
function namedNested(file: TS.SourceFile, name: string) {
  const nodes = walk(file, n => ts.isFunctionDeclaration(n) && n.name?.text === name ||
    ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === name);
  expect(nodes, `Handler APP real ${name}`).toHaveLength(1); return nodes[0];
}
function evaluate(code: string, expression: string, bindings: Record<string, any>) {
  const output = ts.transpileModule(code, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React,
  }, reportDiagnostics: true });
  expect(output.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const denied = () => { throw Error('APP88: fronteira externa proibida'); };
  const sandbox = createContext({
    fetch: denied, XMLHttpRequest: denied, WebSocket: denied, require: denied,
    localStorage: { getItem: denied, setItem: denied, removeItem: denied },
    sessionStorage: { getItem: denied, setItem: denied, removeItem: denied },
    crypto: { randomUUID: denied }, navigator: {}, document: { createElement: denied },
    setTimeout: denied, setInterval: denied, process: undefined,
    console: { log: denied, warn: denied, error: denied },
    ...bindings,
  }, { codeGeneration: { strings: false, wasm: false } });
  return new Script(output.outputText + `\n;(${expression});`, { filename: 'APP88-extracted-memory.js' }).runInContext(sandbox);
}
class Hooks {
  cursor = 0; slots: any[] = []; effects: (() => void)[] = [];
  useState = (initial: any) => {
    const i = this.cursor++;
    if (!(i in this.slots)) this.slots[i] = typeof initial === 'function' ? initial() : initial;
    return [this.slots[i], (next: any) => { this.slots[i] = typeof next === 'function' ? next(this.slots[i]) : next; }];
  };
  useRef = (initial: any) => { const i = this.cursor++; return this.slots[i] ??= { current: initial }; };
  useEffect = (fn: () => void, deps: any[]) => {
    const i = this.cursor++, prior = this.slots[i];
    if (!prior || deps.some((d, j) => d !== prior[j])) { this.slots[i] = deps; this.effects.push(fn); }
  };
  render(fn: () => any) { this.cursor = 0; const tree = fn(); this.effects.splice(0).forEach(fn => fn()); return tree; }
}
type Element = { type: any; props: Record<string, any>; children: any[] };
const React = {
  Fragment: 'Fragment',
  createElement: (type: any, props: any, ...children: any[]): Element => ({ type, props: props ?? {}, children }),
};
function elements(tree: any): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!tree || typeof tree !== 'object' || !('type' in tree)) return [];
  return [tree, ...tree.children.flatMap(elements)];
}
function visible(tree: any): string {
  if (Array.isArray(tree)) return tree.map(visible).join(' ');
  if (tree && typeof tree === 'object' && 'children' in tree) return visible(tree.children);
  return typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
}
function button(tree: any, label: string) {
  const found = elements(tree).filter(e => e.type === 'Button' && visible(e).trim() === label);
  expect(found, `Botão APP ${label}`).toHaveLength(1); return found[0];
}
function card(tree: any, title: string) {
  const found = elements(tree).filter(e => e.type === 'Card' && elements(e).some(c => c.type === 'CardTitle' && visible(c).trim() === title));
  expect(found, `Cartão APP ${title}`).toHaveLength(1); return found[0];
}
function importedUI(file: TS.SourceFile) {
  const bindings: Record<string, string> = {};
  for (const node of file.statements) {
    if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) continue;
    const module = node.moduleSpecifier.text;
    if (!module.startsWith('@/components/ui/') && module !== 'lucide-react') continue;
    const names = node.importClause?.namedBindings;
    if (names && ts.isNamedImports(names)) for (const item of names.elements) bindings[item.name.text] = item.name.text;
  }
  return bindings;
}
function basics(file: TS.SourceFile, hooks: Hooks) {
  return { React, ...importedUI(file), useState: hooks.useState, useRef: hooks.useRef,
    useEffect: hooks.useEffect, useCallback: (fn: any) => fn,
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt-BR' } }),
  };
}
function finance(root: string) {
  const file = ast(FINANCE, root);
  return evaluate(source(file, ['calcularParcelaPadrao', 'calcularParcelasPrice', 'formatarMoeda']),
    '{calcularParcelaPadrao,calcularParcelasPrice,formatarMoeda}', {});
}
function simulator(root = APP) {
  const file = ast(SIM, root), hooks = new Hooks(), navigate = vi.fn();
  const forbidden = vi.fn(() => { throw Error('Simulador não pode gerar PDF nem mutar'); });
  const code = source(file, ['getModalidadeLabel', 'mapModalidadeParaContrato', 'getTipoTaxaAuto', 'getTaxaLabel', 'getTaxaLabelCurto', 'Simulador']);
  const component = evaluate(code, 'Simulador', {
    ...basics(file, hooks), ...finance(root), URLSearchParams,
    useLocation: () => ['/simulador', navigate],
    trpc: { configuracoes: { get: { useQuery: () => ({ data: {} }) } } },
    jsPDF: forbidden, autoTable: forbidden,
  }) as () => Element;
  const render = () => hooks.render(component);
  function fill(modalidade = 'tabela_price', tipoTaxa = 'mensal') {
    const tree = render(), all = elements(tree);
    const modality = all.filter(e => e.type === 'Select' && elements(e).some(x => x.type === 'SelectItem' && x.props.value === 'tabela_price'));
    expect(modality).toHaveLength(1); modality[0].props.onValueChange(modalidade);
    const inputs = all.filter(e => e.type === 'Input' && e.props.placeholder === '0,00'); expect(inputs).toHaveLength(2);
    inputs[0].props.onChange({ target: { value: '1000,50' } });
    inputs[1].props.onChange({ target: { value: '2,75' } });
    const number = all.filter(e => e.type === 'Input' && e.props.type === 'number'); expect(number).toHaveLength(1);
    number[0].props.onChange({ target: { value: '4' } });
    const date = all.filter(e => e.type === 'Input' && e.props.type === 'date'); expect(date).toHaveLength(1);
    date[0].props.onChange({ target: { value: '2026-11-30' } });
    const due = all.filter(e => e.type === 'Select' && e.props.value === '5'); expect(due).toHaveLength(1);
    due[0].props.onValueChange('15');
    const periodicity = all.filter(e => e.type === 'Select' && elements(e).some(x => x.type === 'SelectItem' && x.props.value === 'anual'));
    expect(periodicity).toHaveLength(1); periodicity[0].props.onValueChange(tipoTaxa);
  }
  function calculate() { button(render(), 'simulator.calculate').props.onClick(); return render(); }
  function shortcut() { button(render(), 'simulator.createContractWithData').props.onClick(); expect(navigate).toHaveBeenCalledOnce(); return navigate.mock.calls[0][0] as string; }
  return { render, fill, calculate, shortcut, navigate, forbidden, hooks };
}
function settings(root = APP) {
  const file = ast(CFG, root), hooks = new Hooks(), navigate = vi.fn();
  const writes: { path: string; args: any[] }[] = [], registrations: string[] = [], notices: { kind: string; message: string }[] = [];
  const mutation = (path: string) => ({ useMutation: () => {
    registrations.push(path); return { isPending: false, mutate: (...args: any[]) => { writes.push({ path, args }); } };
  } });
  const config = { nomeEmpresa: 'Empresa em memória', diasLembrete: 7, multaPadrao: 2, jurosMoraDiario: 0.033,
    horarioRelatorio: '07:30', telefoneRelatorio: '11999999999', relatorioDiarioAtivo: true };
  const component = evaluate(source(file, ['VARIAVEIS', 'TEMPLATES_PADRAO', 'Configuracoes']), 'Configuracoes', {
    ...basics(file, hooks), useLocation: () => ['/configuracoes', navigate],
    trpc: {
      configuracoes: { get: { useQuery: () => ({ data: config }) }, save: mutation('configuracoes.save') },
      perfil: { uploadLogo: mutation('perfil.uploadLogo') },
      whatsapp: { relatorioDiario: mutation('whatsapp.relatorioDiario') },
      useUtils: () => ({ configuracoes: { get: { invalidate: vi.fn() } }, perfil: { get: { invalidate: vi.fn() } } }),
    },
    toast: Object.fromEntries(['success', 'error'].map(kind => [kind, (message: string) => notices.push({ kind, message })])),
  }) as () => Element;
  const render = () => hooks.render(component);
  return { render, navigate, writes, registrations, notices };
}
function newContract(url: string, options: { user?: boolean; fetching?: boolean; capacity?: boolean } = {}) {
  const file = ast(NOVO), modes = ast(MODES), hooks = new Hooks(), navigate = vi.fn(), reads: string[] = [];
  const auth = { data: options.user === false ? null : { id: 17 }, isError: false, isLoading: false, isFetching: options.fetching ?? false };
  const capacity = { data: { disponivel: options.capacity ?? true }, isError: false, isLoading: false, isFetching: false };
  const constants = source(modes, ['modalidadesMultimodal', 'tipoTaxaMultimodal']);
  const component = evaluate(constants + '\n' + source(file, ['NovoContrato']), 'NovoContrato', {
    ...basics(file, hooks), URLSearchParams, window: { location: { search: new URL(url, 'https://memory.invalid').search } },
    useLocation: () => ['/contratos/novo', navigate],
    trpc: { auth: { me: { useQuery: () => auth } }, emprestimosMultimodal: { disponibilidade: { useQuery: () => capacity } } },
    sessionStorage: { getItem: (key: string) => { reads.push(key); return null; } },
    chaveIntencao: (id: number, action: string) => `memory:mensal:${id}:${action}`,
    chaveMultimodal: (id: number, action: string) => `memory:multimodal:${id}:${action}`,
    EmprestimoSeguroCriar: 'EmprestimoSeguroCriar', EmprestimoMultimodalCriar: 'EmprestimoMultimodalCriar',
  }) as () => Element;
  return { tree: hooks.render(component), navigate, reads };
}
function reportScreen() {
  const file = ast(REPORT), hooks = new Hooks(), writes = vi.fn(), reads: string[] = [];
  const query = (name: string, data: any) => ({ useQuery: (...args: any[]) => { reads.push(name); return { data, isLoading: false, refetch: vi.fn(), args }; } });
  const mutation = () => ({ useMutation: () => ({ isPending: false, mutate: writes }) });
  const component = evaluate(source(file, ['RelatorioDiario']), 'RelatorioDiario', {
    ...basics(file, hooks), trpc: {
      relatorioDiario: { getConfig: query('getConfig', { ativo: false, horario: '08:00', telefone: '' }),
        preview: query('preview', undefined), saveConfig: mutation(), enviarAgora: mutation() },
      whatsappEvolution: { getStatus: query('getStatus', { connected: false }) },
    }, toast: { success: vi.fn(), error: vi.fn() },
  }) as () => Element;
  return { tree: hooks.render(component), writes, reads };
}
function urlParams(url: string) { return Object.fromEntries(new URL(url, 'https://memory.invalid').searchParams); }
function expectedPayload(modalidade = 'tabela_price', tipoTaxa = 'mensal') {
  return { modalidade, valorPrincipal: '1000.5', taxaJuros: '2.75', tipoTaxa, numeroParcelas: '4',
    valorParcela: String(finance(APP).calcularParcelasPrice(1000.5, 2.75, 4)), dataInicio: '2026-11-30', diaVencimento: '15' };
}
function priceViolations(url: string) {
  const actual = urlParams(url), wanted = expectedPayload();
  return Object.keys(wanted).filter(key => actual[key] !== wanted[key as keyof typeof wanted]);
}
function settingsViolations(f: ReturnType<typeof settings>, reportCard: Element) {
  const buttons = elements(reportCard).filter(e => e.type === 'Button');
  return { routes: f.navigate.mock.calls.map(c => c[0]), writes: f.writes.map(w => w.path),
    successes: f.notices.filter(n => n.kind === 'success').map(n => n.message),
    sendButtons: buttons.filter(b => visible(b).includes('Enviar Agora')).length };
}

describe('APP88 RED causal explícito: originais pinados, sem executar serviços', () => {
  it('Price antigo conserva valores mas troca somente modalidade por mensal no handler real', () => {
    const f = simulator(ORIGINAL); f.fill(); f.calculate(); expect(f.navigate).not.toHaveBeenCalled();
    const url = f.shortcut(); expect(new URL(url, 'https://memory.invalid').pathname).toBe('/contratos/novo');
    expect(urlParams(url)).toEqual(expectedPayload('mensal'));
    expect(priceViolations(url)).toEqual(['modalidade']); expect(f.forbidden).not.toHaveBeenCalled();
    const target = newContract(url);
    expect(elements(target.tree).find(e => e.type === 'EmprestimoMultimodalCriar')?.props.modalidadeInicial).toBe('mensal');
  });
  it('Salvar antigo do relatório não escreve configuracoes.salvar inexistente e anuncia sucesso sem navegar', async () => {
    const f = settings(ORIGINAL), report = card(f.render(), 'Relatório Diário via WhatsApp');
    const cfg = ast(CFG, ORIGINAL);
    // Contrato REAL do servidor apenas inspecionado: não importar/criar caller.
    const server = ast(SERVER_ROUTER, ORIGINAL);
    const routerStatement = declaration(server, 'configuracoesRouter') as TS.VariableStatement;
    const initializer = routerStatement.declarationList.declarations[0].initializer!;
    expect(ts.isCallExpression(initializer)).toBe(true);
    const procedures = (initializer as TS.CallExpression).arguments[0] as TS.ObjectLiteralExpression;
    expect(ts.isObjectLiteralExpression(procedures)).toBe(true);
    const keys = procedures.properties.map(p => p.name?.getText(server));
    expect(keys).toContain('save'); expect(keys).not.toContain('salvar');
    const appStatement = declaration(server, 'appRouter');
    const bindings = walk(appStatement, n => ts.isPropertyAssignment(n) && n.name.getText(server) === 'configuracoes') as TS.PropertyAssignment[];
    expect(bindings).toHaveLength(1); expect(bindings[0].initializer.getText(server)).toBe('configuracoesRouter');
    expect(text(CFG, ORIGINAL)).toContain('(trpc as any).configuracoes?.salvar?.mutate?.');
    const calls = walk(cfg, n => ts.isCallExpression(n) && n.expression.getText(cfg).includes('configuracoes?.salvar'));
    expect(calls).toHaveLength(1);
    button(report, 'Salvar').props.onClick(); await Promise.resolve();
    expect(settingsViolations(f, report)).toEqual({ routes: [], writes: [], sendButtons: 1,
      successes: ['toast_success.configurações_do_relatório_diário_salvas'] });
  });
  it('Enviar Agora antigo aciona mutation própria; candidato deve remover esta ação do cartão', () => {
    const f = settings(ORIGINAL), report = card(f.render(), 'Relatório Diário via WhatsApp');
    expect(f.writes).toEqual([]); button(report, 'Enviar Agora').props.onClick();
    expect(f.writes.map(w => w.path)).toEqual(['whatsapp.relatorioDiario']);
    expect(f.writes[0].args[0]).toEqual({ telefone: '11999999999' }); expect(f.navigate).not.toHaveBeenCalled();
  });
  it('BREVO antigo tem campos editáveis e sucesso fictício sem persistência', () => {
    const f = settings(ORIGINAL), brevo = card(f.render(), 'BREVO - Email e Magic Links');
    expect(elements(brevo).filter(e => e.type === 'Input' && !e.props.disabled)).toHaveLength(3);
    button(brevo, 'Salvar').props.onClick(); expect(f.writes).toEqual([]);
    expect(f.notices).toEqual([{ kind: 'success', message: 'toast_success.configurações_do_brevo_salvas' }]);
  });
});

describe('APP88 GREEN: simulador preserva Price, valores e ação explícita', () => {
  it('render e cálculo não navegam; só o clique posterior abre Price com exatamente os mesmos valores', () => {
    const f = simulator();
    expect(elements(f.render()).filter(e => e.type === 'Button' && visible(e).includes('simulator.createContractWithData'))).toEqual([]);
    expect(f.navigate).not.toHaveBeenCalled(); f.fill(); const calculated = f.calculate();
    expect(visible(calculated)).toContain('simulator.simulationResult'); expect(f.navigate).not.toHaveBeenCalled();
    const before = JSON.stringify(f.hooks.slots), url = f.shortcut();
    expect(priceViolations(url)).toEqual([]); expect(urlParams(url)).toEqual(expectedPayload());
    expect(JSON.stringify(f.hooks.slots)).toBe(before); expect(f.forbidden).not.toHaveBeenCalled();
  });
  it.each(['emprestimo_padrao', 'emprestimo_diario', 'emprestimo_semanal', 'emprestimo_quinzenal', 'desconto_cheque'])('%s: atalho não-Price byte-equivalente ao original', mod => {
    const old = simulator(ORIGINAL), next = simulator();
    for (const f of [old, next]) { f.fill(mod); f.calculate(); }
    expect(next.shortcut()).toBe(old.shortcut()); expect(next.forbidden).not.toHaveBeenCalled();
  });
  it('comparação requer Usar e depois Criar: selecionar Price não grava nem navega', () => {
    const f = simulator(); f.fill();
    const toggle = elements(f.render()).filter(e => e.type === 'Switch'); expect(toggle).toHaveLength(1);
    toggle[0].props.onCheckedChange(true); button(f.render(), 'simulator.compareModalities').props.onClick();
    const row = elements(f.render()).filter(e => e.type === 'tr' && visible(e).includes('simulator.fixedInstallment'));
    expect(row).toHaveLength(1); button(row[0], 'simulator.usar').props.onClick();
    expect(f.navigate).not.toHaveBeenCalled(); expect(priceViolations(f.shortcut())).toEqual([]);
  });
  it('atalho Price anual mantém periodicidade solicitada e destino recusa conversão silenciosa', () => {
    const f = simulator(); f.fill('tabela_price', 'anual'); f.calculate(); const url = f.shortcut();
    expect(urlParams(url)).toEqual(expectedPayload('tabela_price', 'anual'));
    const target = newContract(url); expect(visible(target.tree)).toContain('Não será convertido para outra regra.');
    expect(elements(target.tree).filter(e => e.type === 'EmprestimoMultimodalCriar' || e.type === 'EmprestimoSeguroCriar')).toEqual([]);
    expect(target.navigate).not.toHaveBeenCalled();
  });
});

describe('APP88 GREEN: configurações com destino real, sem falso salvar ou envio', () => {
  it('relatório tem um único botão de navegação; não mantém campos/estado nem mutation de envio', () => {
    const f = settings(), report = card(f.render(), 'Relatório Diário');
    expect(f.navigate).not.toHaveBeenCalled(); expect(f.writes).toEqual([]); expect(f.notices).toEqual([]);
    expect(elements(report).filter(e => ['Input', 'input', 'Switch'].includes(e.type))).toEqual([]);
    expect(elements(report).filter(e => e.type === 'Button')).toHaveLength(1);
    expect(visible(report)).toContain('não salva configurações nem envia relatórios');
    expect(f.registrations).not.toContain('whatsapp.relatorioDiario');
    button(report, 'Abrir Relatório Diário').props.onClick();
    expect(settingsViolations(f, report)).toEqual({ routes: ['/relatorio-diario'], writes: [], successes: [], sendButtons: 0 });
    expect(f.notices).toEqual([]);
  });
  it('BREVO informa ausência de salvamento, impede edição enganosa e não possui handler de sucesso', () => {
    const f = settings(), brevo = card(f.render(), 'BREVO - Email e Magic Links');
    expect(visible(brevo)).toContain('Não é possível salvar configurações do BREVO por esta tela.');
    expect(visible(brevo)).toContain('Nenhuma configuração é salva ou enviada por este cartão.');
    const inputs = elements(brevo).filter(e => e.type === 'Input'); expect(inputs).toHaveLength(3);
    for (const input of inputs) { expect(input.props.disabled).toBe(true); expect(input.props.onChange).toBeUndefined(); }
    const save = button(brevo, 'Salvar indisponível nesta tela');
    expect(save.props.disabled).toBe(true); expect(save.props.onClick).toBeUndefined();
    expect(f.writes).toEqual([]); expect(f.notices).toEqual([]); expect(f.navigate).not.toHaveBeenCalled();
  });
  it('mutations reais de empresa/templates continuam explícitas e com seus payloads originais', () => {
    const old = settings(ORIGINAL), next = settings();
    for (const f of [old, next]) {
      const tree = f.render();
      const company = elements(tree).filter(e => e.type === 'Button' && visible(e).includes('settings.saveCompanyData'));
      expect(company).toHaveLength(1); expect(f.writes).toEqual([]); company[0].props.onClick();
      button(tree, 'Salvar Templates').props.onClick(); button(tree, 'Salvar Parâmetros').props.onClick();
    }
    expect(next.writes).toEqual(old.writes); expect(next.writes.map(w => w.path)).toEqual(Array(3).fill('configuracoes.save'));
    expect(next.writes[0].args[0].diasLembrete).toBe(7); expect(next.notices).toEqual([]);
  });
});

function routeBinding(path: string, wrapper: string, page: string, module: string) {
  const file = ast(APP_FILE), router = declaration(file, 'Router');
  const routes = walk(router, n => ts.isJsxSelfClosingElement(n) && n.tagName.getText(file) === 'Route') as TS.JsxSelfClosingElement[];
  const prop = (node: TS.JsxSelfClosingElement, name: string) => node.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.getText(file) === name) as TS.JsxAttribute | undefined;
  const selected = routes.filter(r => { const p = prop(r, 'path'); return p?.initializer && ts.isStringLiteral(p.initializer) && p.initializer.text === path; });
  expect(selected).toHaveLength(1);
  const component = prop(selected[0], 'component'); expect(component?.initializer?.getText(file)).toBe(`{${wrapper}}`);
  const imports = file.statements.filter(n => ts.isImportDeclaration(n) && n.importClause?.name?.text === page) as TS.ImportDeclaration[];
  expect(imports).toHaveLength(1); expect((imports[0].moduleSpecifier as TS.StringLiteral).text).toBe(module);
  const wrappers: Record<string, string> = {};
  for (const route of routes) {
    const value = prop(route, 'component')?.initializer;
    if (value && ts.isJsxExpression(value) && value.expression && ts.isIdentifier(value.expression)) wrappers[value.expression.text] = value.expression.text;
  }
  // Executa apenas Router extraído, NÃO App/registro de SW/provedores/imports.
  const tree = evaluate(source(file, ['Router']), 'Router()', { React, Route: 'Route', Switch: 'Switch', ...wrappers });
  expect(elements(tree).filter(e => e.type === 'Route' && e.props.path === path).map(e => e.props.component)).toEqual([wrapper]);
  const wrapped = evaluate(source(file, [wrapper]), `${wrapper}()`, { React, DashboardLayout: 'DashboardLayout', [page]: page });
  expect(wrapped.type).toBe('DashboardLayout'); expect(elements(wrapped).filter(e => e.type === page)).toHaveLength(1);
}

describe('APP88 roteamento APP real, confirmação e fronteiras preservadas', () => {
  it('rotas existentes ligam os atalhos aos imports reais sob DashboardLayout', () => {
    routeBinding('/simulador', 'SimuladorPage', 'Simulador', './pages/Simulador');
    routeBinding('/configuracoes', 'ConfiguracoesPage', 'Configuracoes', './pages/Configuracoes');
    routeBinding('/contratos/novo', 'NovoContratoPage', 'NovoContrato', './pages/NovoContrato');
    routeBinding('/relatorio-diario', 'RelatorioDiarioPage', 'RelatorioDiario', './pages/RelatorioDiario');
  });
  it('destino de Price usa modalidade correta, avisa conferência e não importa valores do atalho', () => {
    const f = simulator(); f.fill(); f.calculate(); const target = newContract(f.shortcut());
    const child = elements(target.tree).filter(e => e.type === 'EmprestimoMultimodalCriar'); expect(child).toHaveLength(1);
    expect(child[0].props.modalidadeInicial).toBe('tabela_price');
    expect(Object.keys(child[0].props).sort()).toEqual(['key', 'modalidadeInicial', 'onSuccess']);
    expect(visible(target.tree)).toContain('Confira explicitamente cliente, conta, valores e datas; valores financeiros do atalho não foram importados.');
    expect(target.navigate).not.toHaveBeenCalled(); expect(target.reads).toHaveLength(2);
    const confirmation = ast(CONFIRM);
    const controls = walk(confirmation, n => ts.isJsxElement(n) && n.openingElement.tagName.getText(confirmation) === 'Button' && n.getText(confirmation).includes('Confirmar cadastro e desembolso'));
    expect(controls).toHaveLength(1); expect(controls[0].getText(confirmation)).toContain('onClick={() => intent.enviar(novoPayload, payload => multimodalRpc.criar.mutate(payload))}');
    // O botão financeiro e novoPayload NÃO são chamados pelo harness.
  });
  it.each([{ user: false }, { fetching: true }, { capacity: false }])('guard do destino continua recusando criação automática: %j', options => {
    const url = '/contratos/novo?' + new URLSearchParams(expectedPayload()).toString(), f = newContract(url, options);
    expect(elements(f.tree).filter(e => e.type === 'EmprestimoMultimodalCriar' || e.type === 'EmprestimoSeguroCriar')).toEqual([]);
    expect(f.navigate).not.toHaveBeenCalled();
  });
  it('abrir tela de relatório apenas mostra controles existentes, sem chamar seus mutations', () => {
    const f = reportScreen(); expect(visible(f.tree)).toContain('Relatório Diário');
    button(f.tree, 'Salvar Configurações'); button(f.tree, 'Enviar Agora');
    expect(f.reads).toEqual(['getConfig', 'preview', 'getStatus']); expect(f.writes).not.toHaveBeenCalled();
  });
  it('Simulador difere do original exclusivamente no retorno Price; cálculos e handler intactos', () => {
    expect(text(SIM)).toBe(text(SIM, ORIGINAL).replace('case "tabela_price": return "mensal";', 'case "tabela_price": return "tabela_price";'));
    for (const name of ['irParaNovoContrato', 'calcularResultado', 'gerarParcelas']) {
      const before = ast(SIM, ORIGINAL), after = ast(SIM);
      expect(namedNested(after, name).getText(after)).toBe(namedNested(before, name).getText(before));
    }
  });
  it('configuração financeira/empresa/templates e seus handlers permanecem byte-idênticos', () => {
    const before = ast(CFG, ORIGINAL), after = ast(CFG);
    for (const name of ['salvarEmpresa', 'salvarTemplates', 'handleLogoUpload', 'inserirVariavel', 'resetarTemplate', 'resetarTodos']) {
      expect(namedNested(after, name).getText(after)).toBe(namedNested(before, name).getText(before));
    }
    for (const title of ['Dados da Empresa', 'Mensagem de Cobrança - WhatsApp', 'Parâmetros Financeiros Padrão']) {
      const cards = (file: TS.SourceFile) => walk(file, n => ts.isJsxElement(n) && n.openingElement.tagName.getText(file) === 'Card' &&
        walk(n, c => ts.isJsxElement(c) && c.openingElement.tagName.getText(file) === 'CardTitle' && c.getText(file).includes(title)).length > 0);
      const a = cards(before), b = cards(after); expect(a).toHaveLength(1); expect(b).toHaveLength(1);
      expect(b[0].getText(after)).toBe(a[0].getText(before));
    }
    for (const forbidden of ['configuracoes?.salvar', 'relatorioDiarioMutation', 'horarioRelatorio', 'telefoneRelatorio', 'relatorioDiarioAtivo', 'configurações_do_brevo_salvas', 'configurações_do_relatório_diário_salvas']) {
      expect(text(CFG)).not.toContain(forbidden);
    }
  });
  it.each([APP_FILE, NOVO, REPORT, FINANCE, MODES, CONFIRM])('%s continua byte-idêntico ao original, sem mudar writers/guards/sessão', path => {
    expect(text(path)).toBe(text(path, ORIGINAL));
  });
});
