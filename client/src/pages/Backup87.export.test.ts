// @vitest-environment node
/** APP87 privado — CANDIDATO PREPARADO, NÃO EXECUTADO.
 * Não importa a APP: AST extrai funções reais, compiladas só em VM isolada.
 * Hooks/JSX, tRPC, DOM/downloads e relógio são falsos e em memória; sem PDF,
 * browser, SQL, armazenamento ou rede. Não certifica ReactDOM/E2E/produção.
 * APP87_ORIGINAL_ROOT aponta para o original RO (default abaixo), cujos bytes
 * são fixados por SHA-256 do HEAD APP86 informado; nenhum comando Git é usado.
 * O candidato é relativo a este arquivo: pode ser montado em árvore RAM.
 * RED é caracterização explícita do original, nunca it.fails nem rejeição
 * nativa sem consumidor: o harness captura o timeout, sem contar o seu sink
 * como observador APP. Os testes GREEN exigem a correção, sem relaxar asserts.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { Script, createContext } from 'node:vm';
import { Blob } from 'node:buffer';
import type * as TS from 'typescript';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const APP = new URL('../../../', import.meta.url);
const ORIGINAL = pathToFileURL((process.env.APP87_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro').replace(/\/$/, '') + '/');
const PINNED_HEAD = '1e05ce7530bbc8fcd38a2ee55222197e467667b4';
const PAGE = 'client/src/pages/Backup.tsx';
const ROUTER = 'server/routers/backup.ts';
const LOCALES = ['pt-BR', 'es'] as const;
const BASE_HASH: Record<string, string> = {
  [PAGE]: 'd91a3d5ff2e460a849270cc261d726ea7665c3603668426bb86ec31aef7ef7c7',
  'client/src/i18n/locales/pt-BR.json': '20f33a530f1cc83d5dc8a75064281d1ba667149ac0a08d721a9308e1cb14334d',
  'client/src/i18n/locales/es.json': '2e99ac175002e17fdd3fae61386d82ae1389a91f7c7a03b0b031f06d943c8eb5',
  [ROUTER]: '1ab610f7019a4d817571f5695a05ca35e5213865c65014ba5d4330ccc5bb6754',
};
// Infra local à montagem; fallback somente à dependência do original RO.
const requireHere = createRequire(new URL('package.json', APP));
const requireOriginal = createRequire(new URL('package.json', ORIGINAL));
const ts: typeof import('typescript') = (() => {
  try { return requireHere('typescript'); }
  catch (e: any) { if (e?.code !== 'MODULE_NOT_FOUND') throw e; return requireOriginal('typescript'); }
})();
const TYPES = ['clientes', 'contratos', 'contratos_diarios', 'parcelas', 'vendas', 'transacoes', 'completo'] as const;
type Tipo = typeof TYPES[number];
const READERS = ['exportarClientes', 'exportarContratos', 'exportarVendas', 'exportarTransacoes'] as const;
type Reader = typeof READERS[number] | 'exportarParcelas';
const ALL_READERS: Reader[] = [...READERS, 'exportarParcelas'];
const NOW = '2026-11-30T07:00:00.000Z';
const DAY = '2026-11-30';
const TIMEOUT = 'Erro ao exportar: Exportação expirou após 30 segundos';
const blocked = vi.fn((..._args: any[]): never => { throw Error('APP87 fronteira proibida'); });
let unhandled: unknown[] = [];
const onUnhandled = (reason: unknown) => { unhandled.push(reason); };

function text(path: string, base = APP): string {
  const bytes = readFileSync(new URL(path, base));
  if (base === ORIGINAL) {
    expect(BASE_HASH[path], `Pin necessário para ${path}`).toBeDefined();
    expect(createHash('sha256').update(bytes).digest('hex'), `Original APP86 ${PINNED_HEAD}: ${path}`).toBe(BASE_HASH[path]);
  }
  return bytes.toString('utf8');
}
function ast(base = APP) { return ts.createSourceFile(PAGE, text(PAGE, base), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX); }
function walk(node: TS.Node, predicate: (n: TS.Node) => boolean): TS.Node[] {
  const found: TS.Node[] = [];
  const visit = (n: TS.Node) => { if (predicate(n)) found.push(n); ts.forEachChild(n, visit); };
  visit(node); return found;
}
function declaration(file: TS.SourceFile, name: string): TS.Statement {
  const found = file.statements.filter(s => ts.isFunctionDeclaration(s) && s.name?.text === name ||
    ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && d.name.text === name));
  expect(found, `Binding APP real ${name}`).toHaveLength(1); return found[0];
}
function appSource(file: TS.SourceFile) {
  // Inclui o componente INTEIRO, JSX/callbacks/catch/finally originais sem reescrita.
  return ['protegerCelulaCsv', 'jsonToCsv', 'downloadCsv', 'downloadJson', 'hoje', 'Backup']
    .map(name => declaration(file, name).getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
}
function locale(lang: typeof LOCALES[number], base = APP) {
  return JSON.parse(text(`client/src/i18n/locales/${lang}.json`, base));
}
function translator(lang: typeof LOCALES[number], base = APP) {
  const data = locale(lang, base);
  return (key: string) => {
    const value = key.split('.').reduce((obj, part) => obj?.[part], data);
    if (typeof value !== 'string') throw Error(`Tradução ausente: ${key}`);
    return value;
  };
}
class Hooks {
  cursor = 0; slots: any[] = []; writes: { index: number; value: any }[] = [];
  useState = (initial: any) => {
    const index = this.cursor++;
    if (!(index in this.slots)) this.slots[index] = typeof initial === 'function' ? initial() : initial;
    return [this.slots[index], (next: any) => {
      const value = typeof next === 'function' ? next(this.slots[index]) : next;
      this.slots[index] = value; this.writes.push({ index, value });
    }];
  };
  render<T>(fn: () => T): T { this.cursor = 0; return fn(); }
}
type Element = { type: any; props: Record<string, any>; children: any[] };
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
function deferred<T = any>() {
  let resolve!: (value: T) => void, reject!: (reason: any) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}
async function ticks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }
function responses(): Record<Reader, any> {
  return {
    exportarClientes: { dados: [{ id: 11, nome: '=Ana', extra: { valor: -10 } }], total: 1 },
    exportarContratos: { dados: [{ id: 22, modalidade: 'diario', clientes: { nome: 'Ana' } }], total: 1 },
    exportarParcelas: { dados: [{ id: 33, valor: 12, status: 'paga' }], total: 1 },
    exportarVendas: { produtos: [{ id: 44, modelo: 'Legado' }], veiculos: [{ id: 55, placa: 'MEMORIA' }], totalProdutos: 1, totalVeiculos: 1 },
    exportarTransacoes: { dados: [{ id: 66, valor: 10, contas_caixa: { nome: 'Caixa' } }], total: 1 },
  };
}
/** Captura somente os new Promise do corpo APP (o timeout).
 * Um sink nativo é anexado ANTES de instrumentar then: evita unhandled REAL
 * no RED, mas appObservers=0 e rejected mostram a rejeição desacoplada antiga.
 * all/race seguem NATIVOS; não simulamos a decisão nem o handler da APP.
 */
function capturedPromises() {
  const records: { appObservers: number; rejected: unknown[] }[] = [];
  const Capture = function (this: any, executor: any) {
    const record = { appObservers: 0, rejected: [] as unknown[] }; records.push(record);
    const promise = new Promise((resolve, reject) => executor(resolve, (error: unknown) => {
      record.rejected.push(error); reject(error);
    }));
    Promise.prototype.then.call(promise, undefined, () => undefined);
    const nativeThen = promise.then.bind(promise);
    promise.then = ((...args: any[]) => { record.appObservers++; return (nativeThen as any)(...args); }) as typeof promise.then;
    return promise;
  } as any;
  Capture.all = Promise.all.bind(Promise); Capture.race = Promise.race.bind(Promise);
  return { Capture, records };
}
function fixture(base = APP, lang: typeof LOCALES[number] = 'pt-BR', capture = false) {
  const hooks = new Hooks(), data = responses();
  const jobs: Partial<Record<Reader, () => Promise<any>>> = {};
  const calls: { reader: Reader; args: any[] }[] = [];
  const queries: { reader: Reader; args: any[] }[] = [];
  const notices: { kind: 'success' | 'error'; message: string }[] = [];
  const downloads: { filename: string; blob: Blob }[] = [];
  const blobs = new Map<string, Blob>(), attached = new Set<any>();
  const created: string[] = [], revoked: string[] = [], clearIds: any[] = [];
  const captured = capturedPromises();
  const backup = Object.fromEntries(ALL_READERS.map(reader => [reader, {
    fetch: (...args: any[]) => { calls.push({ reader, args }); return jobs[reader]?.() ?? Promise.resolve(data[reader]); },
  }]));
  const trpcBackup = Object.fromEntries(ALL_READERS.map(reader => [reader, {
    useQuery: (...args: any[]) => { queries.push({ reader, args }); return { data: data[reader] }; },
  }]));
  const url = {
    createObjectURL: (blob: Blob) => { const id = `memory:app87/${created.length}`; blobs.set(id, blob); created.push(id); return id; },
    revokeObjectURL: (id: string) => { revoked.push(id); blobs.delete(id); },
  };
  const document = {
    createElement: (tag: string) => {
      expect(tag).toBe('a');
      const a = { href: '', download: '', click: () => {
        expect(attached.has(a)).toBe(true);
        const blob = blobs.get(a.href); expect(blob).toBeDefined();
        downloads.push({ filename: a.download, blob: blob! });
      } }; return a;
    },
    body: { appendChild: (a: any) => { attached.add(a); }, removeChild: (a: any) => { expect(attached.delete(a)).toBe(true); } },
  };
  const bindings: Record<string, any> = {
    useState: hooks.useState, useTranslation: () => ({ t: translator(lang, base) }),
    React: { createElement: (type: any, props: any, ...children: any[]) => ({ type, props: props ?? {}, children }) },
    trpc: { backup: trpcBackup, useUtils: () => ({ backup }) },
    toast: { success: (message: string) => notices.push({ kind: 'success', message }), error: (message: string) => notices.push({ kind: 'error', message }) },
    Date, Blob, URL: url, document,
    setTimeout: (...args: any[]) => (setTimeout as any)(...args),
    clearTimeout: (id: any) => { clearIds.push(id); clearTimeout(id); },
    fetch: blocked, XMLHttpRequest: blocked, WebSocket: blocked, window: blocked,
    localStorage: blocked, sessionStorage: blocked, navigator: blocked,
    require: blocked, process: undefined, console: { log: blocked, error: blocked, warn: blocked },
  };
  for (const name of ['Card', 'Button', 'Badge', 'Select', 'SelectContent', 'SelectItem', 'SelectTrigger', 'SelectValue',
    'Download', 'Database', 'AlertCircle', 'CheckCircle', 'Users', 'FileText', 'DollarSign', 'Car', 'Loader2', 'Calendar']) bindings[name] = name;
  // GREEN usa Promise nativo, sem sink: unhandled real é contado pelo runner.
  if (capture) bindings.Promise = captured.Capture;
  else bindings.Promise = Promise;
  const compiled = ts.transpileModule(appSource(ast(base)), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React }, reportDiagnostics: true,
  });
  expect(compiled.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) ?? []).toEqual([]);
  const context = createContext(bindings, { codeGeneration: { strings: false, wasm: false } });
  const component = new Script(compiled.outputText + '\nBackup;', { filename: 'APP87-Backup-extracted.js' }).runInContext(context) as () => Element;
  const csv = new Script('jsonToCsv;').runInContext(context) as (rows: any[]) => string;
  function render(): Element { return hooks.render(component); }
  function buttons(tree = render()) {
    const found = elements(tree).filter(e => e.type === 'Button'); expect(found).toHaveLength(7); return found;
  }
  function start(tipo: Tipo): Promise<void> { return buttons()[TYPES.indexOf(tipo)].props.onClick(); }
  function format(value: 'csv' | 'json') {
    const found = elements(render()).filter(e => e.type === 'input' && e.props.name === 'formato' && e.props.value === value);
    expect(found).toHaveLength(1); found[0].props.onChange();
  }
  function filters() {
    const tree = render(), inputs = elements(tree).filter(e => e.type === 'input' && e.props.type === 'date');
    expect(inputs).toHaveLength(2);
    inputs[0].props.onChange({ target: { value: '2026-11-01' } });
    inputs[1].props.onChange({ target: { value: '2026-11-29' } });
    const selects = elements(tree).filter(e => e.type === 'Select'); expect(selects).toHaveLength(1);
    selects[0].props.onValueChange('paga');
  }
  function busy(tipo: Tipo | null) {
    expect(hooks.slots[1]).toBe(tipo);
    expect(buttons().map(b => b.props.disabled)).toEqual(TYPES.map(() => tipo !== null));
  }
  function balanced() {
    expect(created).toEqual(revoked); expect(blobs.size).toBe(0); expect(attached.size).toBe(0);
  }
  return { hooks, data, jobs, calls, queries, notices, downloads, created, revoked, clearIds,
    captured: captured.records, csv, render, buttons, start, format, filters, busy, balanced };
}
type Fixture = ReturnType<typeof fixture>;
async function downloaded(f: Fixture, index = 0) {
  return Buffer.from(await f.downloads[index].blob.arrayBuffer()).toString('utf8');
}
function noSuccess(f: Fixture) { expect(f.downloads).toEqual([]); expect(f.notices.filter(n => n.kind === 'success')).toEqual([]); f.balanced(); }
async function after30(f: Fixture) {
  expect(vi.getTimerCount()).toBe(0); expect(f.clearIds).toHaveLength(1);
  const before = JSON.stringify({ files: f.downloads.map(d => d.filename), notices: f.notices, writes: f.hooks.writes });
  await vi.advanceTimersByTimeAsync(30001); await ticks();
  expect(JSON.stringify({ files: f.downloads.map(d => d.filename), notices: f.notices, writes: f.hooks.writes })).toBe(before);
  expect(vi.getTimerCount()).toBe(0); expect(unhandled).toEqual([]); f.busy(null); f.balanced();
}
beforeEach(() => {
  blocked.mockClear(); unhandled = []; process.on('unhandledRejection', onUnhandled);
  vi.useFakeTimers(); vi.setSystemTime(new Date(NOW));
});
afterEach(() => {
  try { expect(unhandled).toEqual([]); expect(blocked).not.toHaveBeenCalled(); }
  finally { process.off('unhandledRejection', onUnhandled); vi.useRealTimers(); }
});

describe('APP87 RED explícito: original APP86 fixado por SHA, sem unhandled real no harness', () => {
  it('agregado original não expira; timeout rejeita sem observador APP e permite download tardio', async () => {
    const f = fixture(ORIGINAL, 'pt-BR', true), wait = deferred();
    f.jobs.exportarTransacoes = () => wait.promise;
    let finished = false;
    const work = f.start('completo').then(() => { finished = true; }); await ticks();
    expect(f.calls.map(c => c.reader)).toEqual(READERS); f.busy('completo');
    await vi.advanceTimersByTimeAsync(30000); await ticks();
    expect(f.captured).toHaveLength(1); expect(f.captured[0].appObservers).toBe(0);
    expect(f.captured[0].rejected.map((e: any) => e.message)).toEqual(['Exportação expirou após 30 segundos']);
    expect(finished).toBe(false); expect(f.notices).toEqual([]); noSuccess(f); f.busy('completo');
    wait.resolve(f.data.exportarTransacoes); await work;
    expect(finished).toBe(true); expect(f.downloads.map(d => d.filename)).toEqual([`backup_completo_cobrapro_${DAY}.json`]);
    expect(f.notices).toEqual([{ kind: 'success', message: 'Backup completo exportado!' }]);
    expect(f.clearIds).toEqual([]); f.busy(null); f.balanced();
  });
  it.each(['success', 'error'] as const)('original %s antes de30s deixa timeout desacoplado vivo', async mode => {
    const f = fixture(ORIGINAL, 'pt-BR', true);
    if (mode === 'error') f.jobs.exportarClientes = async () => { throw Error('REST memória'); };
    await f.start('completo'); f.busy(null);
    expect(vi.getTimerCount()).toBe(1); expect(f.clearIds).toEqual([]);
    expect(f.captured[0].appObservers).toBe(0); expect(f.captured[0].rejected).toEqual([]);
    if (mode === 'success') expect(f.downloads).toHaveLength(1);
    else { noSuccess(f); expect(f.notices).toEqual([{ kind: 'error', message: 'Erro ao exportar: REST memória' }]); }
    await vi.advanceTimersByTimeAsync(30000); await ticks();
    expect(f.captured[0].rejected).toHaveLength(1); expect(f.captured[0].appObservers).toBe(0);
    expect(unhandled).toEqual([]); f.balanced();
  });
});

describe('APP87 GREEN: agregado parcial, prazo local observado e timer sempre limpo', () => {
  it.each(LOCALES)('%s: sucesso aos29999ms preserva dados, manifesto, filename e toast honestos', async lang => {
    const f = fixture(APP, lang), wait = deferred(); f.jobs.exportarTransacoes = () => wait.promise;
    const work = f.start('completo'); await ticks(); f.busy('completo');
    expect(f.calls).toEqual([
      { reader: 'exportarClientes', args: [] }, { reader: 'exportarContratos', args: [{ modalidade: 'todos' }] },
      { reader: 'exportarVendas', args: [] }, { reader: 'exportarTransacoes', args: [{}] },
    ]);
    await vi.advanceTimersByTimeAsync(29999); noSuccess(f); expect(vi.getTimerCount()).toBe(1);
    wait.resolve(f.data.exportarTransacoes); await work; f.busy(null);
    expect(f.downloads.map(d => d.filename)).toEqual([`exportacao_parcial_cobrapro_${DAY}.json`]);
    expect(f.downloads[0].blob.type).toBe('application/json');
    const body = JSON.parse(await downloaded(f));
    expect(Object.keys(body)).toEqual(['dataExportacao', 'clientes', 'contratos', 'produtos', 'veiculos', 'transacoes', 'manifesto']);
    expect(body.dataExportacao).toBe(new Date(new Date(NOW).getTime() + 29999).toISOString());
    expect(body.clientes).toEqual(f.data.exportarClientes.dados); expect(body.contratos).toEqual(f.data.exportarContratos.dados);
    expect(body.produtos).toEqual(f.data.exportarVendas.produtos); expect(body.veiculos).toEqual(f.data.exportarVendas.veiculos);
    expect(body.transacoes).toEqual(f.data.exportarTransacoes.dados);
    const router = text(ROUTER, ORIGINAL);
    const selects = [...router.matchAll(/\.select\('([^']*)'\)/g)].map(m => m[1]); expect(selects).toHaveLength(6);
    expect(body.manifesto).toEqual({
      versao: 1, tipo: 'exportacao_parcial', restauracaoImplementada: false,
      escopo: 'Projeções legadas selecionadas; não é backup integral nem formato de restauração.',
      inventarioUniversal: false, snapshotGlobalCoerenteGarantido: false,
      incluidas: {
        clientes: { tabela: 'clientes', projecao: selects[0] }, contratos: { tabela: 'contratos', projecao: selects[1] },
        produtos: { tabela: 'vendas_telefone', projecao: selects[3] }, veiculos: { tabela: 'veiculos', projecao: selects[4] },
        transacoes: { tabela: 'transacoes_caixa', projecao: selects[5] },
      },
      aliasesLegados: { produtos: 'vendas_telefone' },
      exclusoesConhecidas: ['parcelas', 'produtos_reais', 'contas_caixa_completas', 'familia_Vendas74', 'familia_Despesas68'],
    });
    expect(f.notices).toEqual([{ kind: 'success', message: lang === 'pt-BR'
      ? 'Exportação parcial (JSON) concluída. Sem restauração integral.'
      : 'Exportación parcial (JSON) finalizada. Sin restauración integral.' }]);
    await after30(f);
  });
  it.each(READERS)('%s falha rapidamente: erro propagado, nenhum arquivo/sucesso e zero timer após30s', async reader => {
    const f = fixture(); f.jobs[reader] = async () => { throw Error(`REST ${reader}`); };
    await f.start('completo');
    expect(f.calls.map(c => c.reader)).toEqual(READERS); noSuccess(f);
    expect(f.notices).toEqual([{ kind: 'error', message: `Erro ao exportar: REST ${reader}` }]);
    await after30(f);
  });
  it.each(READERS)('%s pendente para sempre: exatamente30s encerra espera local, sem download', async reader => {
    const f = fixture(), wait = deferred(); f.jobs[reader] = () => wait.promise;
    let finished = false;
    const work = f.start('completo').then(() => { finished = true; }); await ticks();
    await vi.advanceTimersByTimeAsync(29999); expect(finished).toBe(false); f.busy('completo'); noSuccess(f);
    await vi.advanceTimersByTimeAsync(1); await work;
    expect(finished).toBe(true); expect(f.notices).toEqual([{ kind: 'error', message: TIMEOUT }]); noSuccess(f);
    // A promessa do transporte continua pendente: não se afirma abort do backend.
    await after30(f);
  });
  it.each(['resolve', 'reject'] as const)('quatro leitores deferred: %s tardio após timeout não publica arquivo/sucesso/erro adicional', async mode => {
    const f = fixture(), pending = READERS.map(() => deferred());
    READERS.forEach((reader, i) => { f.jobs[reader] = () => pending[i].promise; });
    const work = f.start('completo'); await ticks();
    expect(f.calls.map(c => c.reader)).toEqual(READERS);
    await vi.advanceTimersByTimeAsync(30000); await work;
    f.busy(null); noSuccess(f); expect(f.notices).toEqual([{ kind: 'error', message: TIMEOUT }]);
    const writes = JSON.stringify(f.hooks.writes);
    READERS.forEach((reader, i) => mode === 'resolve' ? pending[i].resolve(f.data[reader]) : pending[i].reject(Error(`tardio ${reader}`)));
    await ticks();
    expect(JSON.stringify(f.hooks.writes)).toBe(writes); noSuccess(f);
    expect(f.notices).toEqual([{ kind: 'error', message: TIMEOUT }]); await after30(f);
  });
  it('vazio legítimo permanece vazio e sucesso parcial, sem inventar cobertura nem novos leitores', async () => {
    const f = fixture();
    f.data.exportarClientes = { dados: [], total: 0 }; f.data.exportarContratos = { dados: [], total: 0 };
    f.data.exportarVendas = { produtos: [], veiculos: [], totalProdutos: 0, totalVeiculos: 0 };
    f.data.exportarTransacoes = { dados: [], total: 0 };
    await f.start('completo'); expect(f.downloads).toHaveLength(1);
    const body = JSON.parse(await downloaded(f));
    for (const key of ['clientes', 'contratos', 'produtos', 'veiculos', 'transacoes']) expect(body[key]).toEqual([]);
    expect(body.manifesto.restauracaoImplementada).toBe(false);
    expect(f.calls.map(c => c.reader)).toEqual(READERS); expect(f.notices.map(n => n.kind)).toEqual(['success']); await after30(f);
  });
  it('timeout é realmente observado pela APP no agregado (auditoria separada, não substitui testes nativos)', async () => {
    const f = fixture(APP, 'pt-BR', true); await f.start('completo'); await ticks();
    expect(f.captured).toHaveLength(1); expect(f.captured[0].appObservers).toBe(1);
    expect(f.captured[0].rejected).toEqual([]); await after30(f);
  });
});

function individual(tipo: Exclude<Tipo, 'completo'>, f: Fixture) {
  const res = f.data;
  switch (tipo) {
    case 'clientes': return { reader: 'exportarClientes', args: [], name: 'clientes', json: res.exportarClientes.dados, rows: res.exportarClientes.dados, success: '1 clientes exportados!' };
    case 'contratos': return { reader: 'exportarContratos', args: [{ modalidade: 'todos' }], name: 'contratos', json: res.exportarContratos.dados, rows: res.exportarContratos.dados, success: '1 contratos exportados!' };
    case 'contratos_diarios': return { reader: 'exportarContratos', args: [{ modalidade: 'diario' }], name: 'emprestimos_diarios', json: res.exportarContratos.dados, rows: res.exportarContratos.dados, success: '1 empréstimos diários exportados!' };
    case 'parcelas': return { reader: 'exportarParcelas', args: [{ status: 'paga', dataInicio: '2026-11-01', dataFim: '2026-11-29' }], name: 'parcelas', json: res.exportarParcelas.dados, rows: res.exportarParcelas.dados, success: '1 parcelas exportadas!' };
    case 'vendas': return { reader: 'exportarVendas', args: [], name: 'vendas', json: { produtos: res.exportarVendas.produtos, veiculos: res.exportarVendas.veiculos }, rows: [
      ...res.exportarVendas.produtos.map((p: any) => ({ tipo: 'produto', ...p })), ...res.exportarVendas.veiculos.map((v: any) => ({ tipo: 'veiculo', ...v })),
    ], success: '2 vendas exportadas!' };
    case 'transacoes': return { reader: 'exportarTransacoes', args: [{ dataInicio: '2026-11-01', dataFim: '2026-11-29' }], name: 'transacoes', json: res.exportarTransacoes.dados, rows: res.exportarTransacoes.dados, success: '1 transações exportadas!' };
  }
}
const INDIVIDUALS = TYPES.filter((tipo): tipo is Exclude<Tipo, 'completo'> => tipo !== 'completo');
describe('APP87 regressão de TODOS os ramos individuais, formatos, filtros e payload/CSV antigos', () => {
  it.each(INDIVIDUALS)('%s: CSV/JSON iguais ao original, sucesso antes30 e timer limpo', async tipo => {
    for (const format of ['csv', 'json'] as const) {
      const old = fixture(ORIGINAL, 'pt-BR', true), f = fixture();
      for (const each of [old, f]) { each.format(format); each.filters(); await each.start(tipo); }
      const expected = individual(tipo, f);
      expect(f.calls).toEqual([{ reader: expected.reader, args: expected.args }]); expect(f.calls).toEqual(old.calls);
      expect(f.downloads).toHaveLength(1); expect(old.downloads).toHaveLength(1);
      expect(f.downloads[0].filename).toBe(`${expected.name}_${DAY}.${format}`);
      expect(f.downloads[0].filename).toBe(old.downloads[0].filename);
      expect(await downloaded(f)).toBe(await downloaded(old));
      if (format === 'json') {
        expect(JSON.parse(await downloaded(f))).toEqual(expected.json);
        expect(f.downloads[0].blob.type).toBe('application/json');
      } else {
        expect(await downloaded(f)).toBe('\uFEFF' + f.csv(expected.rows));
        expect(f.downloads[0].blob.type).toBe('text/csv;charset=utf-8;');
      }
      expect(f.notices).toEqual([{ kind: 'success', message: expected.success }]); expect(f.notices).toEqual(old.notices);
      // O original individual observa race, mas não limpa; não vaza rejeição real.
      expect(old.captured[0].appObservers).toBe(1); expect(old.clearIds).toEqual([]);
      expect(f.clearIds).toHaveLength(1); expect(vi.getTimerCount()).toBe(1); old.balanced();
      await vi.advanceTimersByTimeAsync(30001); await ticks();
      expect(old.captured[0].rejected).toHaveLength(1);
      await after30(f);
    }
  });
  it.each(INDIVIDUALS)('%s: erro individual não baixa e limpa timer', async tipo => {
    const f = fixture(), expected = individual(tipo, f);
    f.jobs[expected.reader as Reader] = async () => { throw Error(`REST ${tipo}`); };
    await f.start(tipo); noSuccess(f);
    expect(f.notices).toEqual([{ kind: 'error', message: `Erro ao exportar: REST ${tipo}` }]); await after30(f);
  });
  it.each(INDIVIDUALS)('%s:30s com deferred; resolução tardia não baixa nem anuncia sucesso', async tipo => {
    const f = fixture(), expected = individual(tipo, f), wait = deferred();
    f.jobs[expected.reader as Reader] = () => wait.promise;
    const work = f.start(tipo); await ticks(); f.busy(tipo);
    await vi.advanceTimersByTimeAsync(29999); expect(f.notices).toEqual([]); noSuccess(f); f.busy(tipo);
    await vi.advanceTimersByTimeAsync(1); await work;
    expect(f.notices).toEqual([{ kind: 'error', message: TIMEOUT }]); f.busy(null); noSuccess(f);
    wait.resolve(f.data[expected.reader as Reader]); await ticks();
    expect(f.notices).toEqual([{ kind: 'error', message: TIMEOUT }]); noSuccess(f); await after30(f);
  });
  it('CSV real preserva neutralização de fórmulas, flatten, headers, números, arrays e escaping', () => {
    const f = fixture(), old = fixture(ORIGINAL, 'pt-BR', true);
    const rows = [{ nome: '=CMD', valor: -10, nested: { frase: 'a,b"c\nd' }, lista: [1, 2] },
      { nome: '+123', valor: 12, outro: '@comando' }, { nome: '-10', valor: 0 }];
    const expected = 'nome,valor,nested_frase,lista,outro\n\'=CMD,-10,"a,b""c\nd","[1,2]",\n\'+123,12,,,\'@comando\n\'-10,0,,,';
    expect(f.csv(rows)).toBe(expected); expect(f.csv(rows)).toBe(old.csv(rows));
    expect(f.csv([])).toBe(''); expect(vi.getTimerCount()).toBe(0);
  });
});

const LOCALE_KEYS = ['backup.title', 'backup.subtitle', 'backup.sales', 'backup.fullBackup', 'backup.fullBackupSubtitle',
  'backup.fullBackupButton', 'backup.totalProducts', 'backup.exportAll', 'toast_success.backup_completo_exportado'];
function getValue(data: any, key: string) { return key.split('.').reduce((o, p) => o[p], data); }
describe('APP87 fronteira estática: traduções honestas e código não autorizado byte-idêntico', () => {
  it.each(LOCALES)('%s: apenas nove valores autorizados alterados, todos os demais bytes preservados', lang => {
    const path = `client/src/i18n/locales/${lang}.json`, beforeText = text(path, ORIGINAL), afterText = text(path);
    const before = JSON.parse(beforeText), after = JSON.parse(afterText);
    let reconstructed = beforeText;
    for (const key of LOCALE_KEYS) {
      const leaf = key.split('.').at(-1)!;
      const oldValue = getValue(before, key), newValue = getValue(after, key);
      expect(newValue).not.toBe(oldValue);
      const oldLine = `    "${leaf}": ${JSON.stringify(oldValue)}`, newLine = `    "${leaf}": ${JSON.stringify(newValue)}`;
      expect(reconstructed.split(oldLine)).toHaveLength(2); reconstructed = reconstructed.replace(oldLine, newLine);
    }
    expect(afterText).toBe(reconstructed);
    const expectedTitle = lang === 'pt-BR' ? 'Exportação parcial (JSON)' : 'Exportación parcial (JSON)';
    expect(after.backup.fullBackup).toBe(expectedTitle); expect(after.backup.fullBackupButton).toBe(expectedTitle);
    expect(after.backup.totalProducts).toBe(lang === 'pt-BR' ? 'Vendas de telefone (legado)' : 'Ventas de teléfono (legado)');
    expect(after.backup.sales).toBe(after.backup.totalProducts + (lang === 'pt-BR' ? ' + Veículos' : ' + Vehículos'));
    for (const value of [after.backup.subtitle, after.backup.fullBackupSubtitle, after.backup.exportAll]) {
      expect(value).toContain(lang === 'pt-BR' ? 'não permite restauração integral' : 'no permite restauración integral');
    }
    const f = fixture(APP, lang), tree = f.render(), copy = visible(tree);
    expect(copy).toContain(after.backup.title); expect(copy).toContain(after.backup.subtitle);
    expect(copy).toContain(expectedTitle); expect(copy).toContain(after.backup.fullBackupSubtitle);
    expect(copy).toContain(after.backup.totalProducts); expect(copy).toContain(after.backup.sales);
    expect(copy).not.toMatch(/Backup Completo|Respaldo Completo|Produtos Vendidos|Productos Vendidos|todos os dados|todos los datos/i);
    expect(f.buttons(tree).at(-1)!.props.onClick.toString()).toContain('completo');
    expect(f.queries).toEqual([
      { reader: 'exportarClientes', args: [] }, { reader: 'exportarContratos', args: [{ modalidade: 'todos' }] },
      { reader: 'exportarVendas', args: [] }, { reader: 'exportarClientes', args: [undefined, { enabled: false }] },
    ]);
    expect(f.calls).toEqual([]); expect(vi.getTimerCount()).toBe(0);
  });
  it('helpers/writers CSV/JSON e todos os ramos individuais permanecem byte-idênticos; agregado conserva leitores', () => {
    const old = ast(ORIGINAL), next = ast();
    for (const name of ['protegerCelulaCsv', 'jsonToCsv', 'downloadCsv', 'downloadJson', 'hoje']) {
      expect(declaration(next, name).getText(next)).toBe(declaration(old, name).getText(old));
    }
    function branches(file: TS.SourceFile) {
      const component = declaration(file, 'Backup');
      return walk(component, n => ts.isIfStatement(n) && /^tipo === /.test(n.expression.getText(file))) as TS.IfStatement[];
    }
    const oldBranches = branches(old), newBranches = branches(next);
    expect(oldBranches).toHaveLength(7); expect(newBranches).toHaveLength(7);
    for (let i = 0; i < 6; i++) expect(newBranches[i].thenStatement.getText(next)).toBe(oldBranches[i].thenStatement.getText(old));
    for (const file of [old, next]) {
      const fetchCalls = walk(declaration(file, 'Backup'), n => ts.isCallExpression(n) &&
        ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'fetch') as TS.CallExpression[];
      expect(fetchCalls).toHaveLength(10);
      expect(fetchCalls.map(c => c.getText(file))).toEqual(walk(declaration(old, 'Backup'), n => ts.isCallExpression(n) &&
        ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'fetch').map(c => c.getText(old)));
    }
    const finallyBlocks = walk(declaration(next, 'Backup'), n => ts.isTryStatement(n) && !!n.finallyBlock) as TS.TryStatement[];
    expect(finallyBlocks).toHaveLength(1);
    expect(finallyBlocks[0].finallyBlock!.getText(next)).toContain('clearTimeout(timeoutId)');
    const last = newBranches[6].thenStatement.getText(next);
    expect(last).toContain('await Promise.race([Promise.all(['); expect(last).toContain(']), timeoutPromise])');
    expect(last).toContain("t('toast_success.backup_completo_exportado')");
    expect(text(ROUTER, ORIGINAL)).not.toMatch(/\.(insert|update|delete|upsert)\(/);
  });
});
