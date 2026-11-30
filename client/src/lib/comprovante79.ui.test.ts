// @vitest-environment node
/** RED79 privado. NÃO executado na preparação.
 * Destino privado: exec79/ui. APP: ../tree, sempre relativo a import.meta.url.
 * Não importa página/routers/db/ENV nem módulo futuro na coleta. Cada binding79
 * ausente falha por expect dentro de it. Corpos APP reais extraídos por AST.
 * Hooks determinísticos, não React DOM; SDKs reais com transporte em memória.
 * API proposta e limitações: ../RED-UI-PDF79.md. Nenhum skip/fallback GREEN.
 */
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import type * as TS from 'typescript';

const APP = new URL('../../../', import.meta.url);
const requireInfra79 = createRequire(new URL('package.json', APP));
// Infra instalada no candidato; não depende de node_modules junto ao output privado.
// Apenas bibliotecas reais, nenhum require/import runtime de módulos APP ou futuros.
const infra79 = (name: string) => import(pathToFileURL(requireInfra79.resolve(name)).href);
const ts: typeof import('typescript') = requireInfra79('typescript');
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const { z } = await infra79('zod');
const { TRPCError, initTRPC } = await infra79('@trpc/server');
const { fetchRequestHandler } = await infra79('@trpc/server/adapters/fetch');
const { createTRPCUntypedClient, httpLink, TRPCClientError } = await infra79('@trpc/client');
const { QueryClient, QueryObserver, hashKey } = await infra79('@tanstack/react-query');
const { createClient } = await infra79('@supabase/supabase-js');
const { jsPDF: NativeJsPDF79 } = await infra79('jspdf');
// jsPDF retorna uma API própria. Identidade da fixture por factory nativo, sem mudar API/prototype/output.
const nativePDFs79 = new WeakSet<object>();
const jsPDF = new Proxy(NativeJsPDF79, {
  construct(target, args) { const api = Reflect.construct(target, args); nativePDFs79.add(api); return api; },
  get(target, key, receiver) { return key === Symbol.hasInstance ? (value: unknown) => typeof value === 'object' && value !== null && nativePDFs79.has(value) : Reflect.get(target, key, receiver); },
});
const { default: superjson } = await infra79('superjson');
type jsPDF = import('jspdf').jsPDF;
const PAGE = 'client/src/pages/EmprestimoDetalhes.tsx';
const PDF = 'client/src/lib/gerarComprovante.ts';
const SERVICE = 'server/services/comprovanteRecebimentoLeitura79.ts';
const AUTH = 'auth.me', SESSION = 'contratos.historicoSessao';
const FICHA = 'contratos.obterDetalhes', RECEIPT = 'recebimentosLegados.comprovante';
const OWNER = 17, CID = 31, PID = 42, CLIENT = 53;
const SCOPE = 'a'.repeat(64), OTHER_SCOPE = 'b'.repeat(64);
const OP = '11111111-1111-4111-8111-111111111111';
const OP2 = '22222222-2222-4222-8222-222222222222';
const KEY = '33333333-3333-4333-8333-333333333333';
const RAW = 'RAW79 segredo-fixture SQL private_table token=NAO_EXIBIR';
const LEAK = 'METADADO79-NAO-PROVADO';
const forbidden = vi.fn((..._args: any[]): never => { throw Error('Fronteira79 proibida'); });
const blocked = () => new Proxy(forbidden, { get: () => forbidden });
const writes = vi.fn((..._args: any[]): never => { throw Error('Writer/storage79 proibido'); });

function ast(relative: string) {
  const url = new URL(relative, APP);
  expect(existsSync(url), `RED79: fonte real ausente ${relative}; nunca import futuro na coleta`).toBe(true);
  return ts.createSourceFile(url.pathname, readFileSync(url, 'utf8'), ts.ScriptTarget.Latest, true,
    relative.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}
function nodes(root: TS.Node, predicate: (n: TS.Node) => boolean): TS.Node[] {
  const result: TS.Node[] = [];
  const visit = (n: TS.Node) => { if (predicate(n)) result.push(n); ts.forEachChild(n, visit); };
  visit(root); return result;
}
function local(file: TS.SourceFile, name: string): TS.Statement | undefined {
  return file.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name ||
    ts.isVariableStatement(s) && s.declarationList.declarations.some(d => ts.isIdentifier(d.name) && d.name.text === name));
}
function requireLocal(file: TS.SourceFile, name: string) {
  const n = local(file, name);
  expect(n, `RED79 binding APP real ausente: ${name}; implementar, não mockar`).toBeDefined();
  return n!;
}
function body(file: TS.SourceFile) {
  return file.statements.filter(s => !ts.isImportDeclaration(s) && !ts.isExportDeclaration(s) && !ts.isExportAssignment(s))
    .map(s => s.getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
}
function compile(code: string, bindings: Record<string, any>) {
  const result = ts.transpileModule(code, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React,
  }, reportDiagnostics: true });
  expect((result.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error), 'Extração AST sintaticamente válida').toEqual([]);
  return new Function(...Object.keys(bindings), result.outputText)(...Object.values(bindings));
}
function moduleReal(relative: string, names: string[], bindings: Record<string, any> = {}) {
  const file = ast(relative); names.forEach(name => requireLocal(file, name));
  return compile(body(file) + '\nreturn {' + names.join(',') + '};', bindings);
}
function onlyReal(relative: string, names: string[], bindings: Record<string, any> = {}) {
  const file = ast(relative);
  return compile(names.map(name => requireLocal(file, name).getText(file).replace(/^export\s+(?:default\s+)?/, '')).join('\n') +
    '\nreturn {' + names.join(',') + '};', bindings);
}
function deferred<T = any>() {
  let resolve!: (v: T) => void, reject!: (e: any) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject };
}
async function ticks() { for (let i = 0; i < 24; i++) await Promise.resolve(); }
async function bounded<T>(promise: Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([promise, new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(Error('Deadline fixture memória79')), 1500);
  })]); } finally { clearTimeout(timer); }
}
const equalDeps = (a: any[], b: any[]) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
/** Portado de r1BoundaryHarness/UI78. Sem scheduler, DOM ou substituição de guard APP. */
class Hooks {
  cursor = 0; slots: any[] = []; queued: (() => void)[] = [];
  useState = (initial: any) => {
    const i = this.cursor++;
    if (!(i in this.slots)) this.slots[i] = typeof initial === 'function' ? initial() : initial;
    return [this.slots[i], (v: any) => { this.slots[i] = typeof v === 'function' ? v(this.slots[i]) : v; }];
  };
  useRef = (v: any) => { const i = this.cursor++; if (!(i in this.slots)) this.slots[i] = { current: v }; return this.slots[i]; };
  useMemo = (fn: () => any, deps: any[]) => {
    const i = this.cursor++, old = this.slots[i];
    if (!old || !equalDeps(old.deps, deps)) this.slots[i] = { deps, value: fn() }; return this.slots[i].value;
  };
  useEffect = (fn: () => any, deps: any[]) => {
    const i = this.cursor++, old = this.slots[i];
    if (!old || !equalDeps(old.deps, deps)) {
      this.slots[i] = { deps, cleanup: old?.cleanup };
      this.queued.push(() => { this.slots[i].cleanup?.(); this.slots[i].cleanup = fn(); });
    }
  };
  render(fn: (...args: any[]) => any, ...args: any[]) { this.cursor = 0; return fn(...args); }
  flush() { this.queued.splice(0).forEach(fn => fn()); }
  unmount() { this.slots.forEach(s => s?.cleanup?.()); this.queued = []; }
}
const ReactTree = { createElement: (type: any, props: any, ...children: any[]) => ({ type, key: props?.key, props: { ...props, children } }), Fragment: 'Fragment' };
function treeNodes(tree: any, match: (n: any) => boolean): any[] {
  if (Array.isArray(tree)) return tree.flatMap(n => treeNodes(n, match));
  if (!tree || typeof tree !== 'object') return [];
  return [...(match(tree) ? [tree] : []), ...treeNodes(tree.props?.children, match)];
}
function text(tree: any): string {
  if (Array.isArray(tree)) return tree.map(text).join(' ').replace(/\s+/g, ' ').trim();
  if (tree == null || typeof tree === 'boolean') return '';
  return typeof tree === 'object' ? text(tree.props?.children) : String(tree);
}
function snapshot(data: any, flags: Record<string, any> = {}) {
  const s: any = { data, error: null, isPending: false, isLoading: false, isError: false, isFetching: false,
    fetchStatus: 'idle', status: 'success', isSuccess: true, ...flags };
  if (s.isError) { s.status = 'error'; s.isSuccess = false; s.error ??= Error(RAW); }
  if (s.isPending) { s.status = 'pending'; s.isSuccess = false; }
  return s;
}
const own = (ownerId = OWNER, sessionScope = SCOPE) => ({ ownerId, sessionScope });
const reference = (extra: Record<string, any> = {}) => ({ familia: 'prospectivo', operationId: OP,
  contratoId: CID, parcelaId: PID, clienteId: CLIENT, ...own(), ...extra });
const proof = (extra: Record<string, any> = {}) => ({ version: 'comprovante_recebimento_v1', status: 'comprovado',
  ...reference(), valorRecebido: '0.01', dataPagamento: '2026-01-01', ...extra });
const ficha = (extra: Record<string, any> = {}) => ({ id: CID, clienteId: CLIENT, ...own(), userId: OWNER, user_id: OWNER,
  clienteNome: LEAK, modalidade: LEAK, todasParcelas: [
    { id: PID, numero_parcela: 999, valor_pago: '999999.99', status: 'paga', contrato_id: CID },
    { id: PID + 1, numero_parcela: 1, valor_pago: '100.00', status: 'parcial', contrato_id: CID },
  ], parcelasComAtraso: [], status: 'ativo', statusObrigacao: 'ativo', totalPago: '888888.88',
  totalReceber: '777777.77', valorPrincipal: '666666.66', ...extra });
const journalKey = (familia = 'prospectivo', owner = OWNER, contrato = CID, parcela = PID) =>
  familia === 'prospectivo' ? `cobrapro:ciclo:v1:${owner}:receber:${parcela}` : `cobrapro:legado:v1:${owner}:${contrato}:${parcela}`;
function intent(familia = 'prospectivo', extra: Record<string, any> = {}) {
  const legado = familia === 'legado';
  const payload = { idempotencyKey: KEY, contratoId: CID, parcelaId: PID, estadoHash: SCOPE,
    valorRecebido: legado ? '10.00' : '0.01', totalExigido: '10.00', dataPagamento: '2026-01-01',
    ...(legado ? { contaCaixaId: 64, regra: 'recebimento_legado_sem_recalculo_v1' } : { modo: 'parcial' }) };
  return { versao: 1, payload, confirmacao: { success: true, repetida: false, operationId: OP,
    contratoId: CID, parcelaId: PID, contaCaixaId: 64, transacaoCaixaId: '75',
    valorRecebido: payload.valorRecebido, totalExigido: '10.00', valorPagoAcumulado: legado ? '10.00' : '5.00',
    saldoResidual: legado ? '0.00' : '9.99', status: legado ? 'paga' : 'parcial', contratoStatus: 'ativo',
    dataPagamento: '2026-01-01', regra: legado ? 'recebimento_legado_sem_recalculo_v1' : 'recebimento_defaults_brt_v1' }, ...extra };
}
/** Dependências puras REAIS, nunca um parser/schema escrito na fixture para79. */
function pureBindings() {
  const parsers = moduleReal('shared/obrigacoes51.ts', ['int32_51', 'hash51'], { z });
  const date = onlyReal('server/services/emprestimosRpc.ts', ['dataEmprestimoValida'], { TRPCError, z });
  const prospective = moduleReal('server/services/cicloEmprestimosRpc.ts', ['entradaRecebimentoProspectivoSchema', 'normalizarRecebimentoProspectivo'], { z, TRPCError, ...date });
  const legacy = moduleReal('server/services/recebimentosLegadosRpc.ts', ['entradaRecebimentoLegadoSchema', 'normalizarRecebimentoLegado'], { z, TRPCError });
  const journals = onlyReal('client/src/components/EmprestimoSeguroRpc.tsx', ['chaveIntencao', 'lerIntencao']);
  const oldJournal = onlyReal('client/src/components/ParcelaLegadaReceber.tsx', ['lerIntencaoLegada'], legacy);
  const ids = onlyReal('client/src/lib/acoesListaEmprestimo62.ts', ['idContratoAcao62']);
  const presentation = moduleReal('client/src/lib/obrigacoes51Apresentacao.ts', ['contagensParcelas51', 'statusContrato51', 'statusParcela51', 'referenciaMonetaria51', 'arquivada51', 'REFERENCIA51']);
  const helper = onlyReal('server/services/notificacoes.operational.safe.ts', ['obterProvaPagamento']);
  const backend = moduleReal(SERVICE, ['comprovanteEntrada79', 'comprovanteResultado79', 'lerComprovanteRecebimento79'], { z, TRPCError, ...helper });
  return { z, TRPCError, ...parsers, ...date, ...prospective, ...legacy, ...journals, ...oldJournal, ...ids, ...presentation, ...backend };
}
function referenceReader() {
  const p = ast(PAGE); requireLocal(p, 'lerReferenciaPreservada79');
  return compile(body(p) + '\nreturn lerReferenciaPreservada79;', pureBindings());
}
function readReference(familia = 'prospectivo', value: any = intent(familia), extra: Record<string, any> = {}) {
  return referenceReader()({ familia, chave: journalKey(familia), texto: value == null ? null : JSON.stringify(value),
    ownerId: OWNER, sessionScope: SCOPE, contratoId: CID, parcelaId: PID, clienteId: CLIENT, ...extra });
}
async function noReference(run: () => any) {
  // Ausência do binding deve ser RED; nunca capturá-la como recusa bem-sucedida.
  requireLocal(ast(PAGE), 'lerReferenciaPreservada79');
  let r: any;
  try { r = await run(); } catch (error) {
    if (error instanceof ReferenceError || error instanceof SyntaxError ||
      error instanceof Error && error.name === 'AssertionError') throw error;
    r = null;
  }
  expect(r == null, 'Referência inválida/ausente não pode virar referência emitível').toBe(true);
}

beforeEach(() => {
  forbidden.mockClear(); writes.mockClear();
  for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'window', 'document']) vi.stubGlobal(k, blocked());
});
afterEach(() => {
  try { expect(forbidden).not.toHaveBeenCalled(); expect(writes).not.toHaveBeenCalled(); }
  finally { vi.unstubAllGlobals(); }
});

describe('79 referência já existente: confirmação é pista, não prova de pagamento', () => {
  it.each(['prospectivo', 'legado'])('%s: extrai só operationId validado, sem inventar UUID nem usar acumulado', familia => {
    expect(readReference(familia)).toEqual(reference({ familia }));
    expect(readReference(familia)?.operationId).not.toBe(KEY);
  });
  it.each([
    ['sem storage', null], ['só UUID/payload', intent('prospectivo', { confirmacao: undefined })],
    ['versão2', intent('prospectivo', { versao: 2 })], ['confirmação null', intent('prospectivo', { confirmacao: null })],
    ['objeto vazio', {}], ['array', []],
  ])('%s não inicia lookup, pagamento, reconciliação ou referência', async (_name, value) => {
    await noReference(() => readReference('prospectivo', value));
  });
  it.each([
    ['owner/chave', { chave: journalKey('prospectivo', 28) }], ['ação criar', { chave: `cobrapro:ciclo:v1:${OWNER}:criar:nova` }],
    ['parcela/chave', { chave: journalKey('prospectivo', OWNER, CID, PID + 1) }],
    ['família falsa', { familia: 'legado' }], ['multimodal35', { familia: 'multimodal' }],
    ['owner inválido', { ownerId: 0 }], ['scope inválido', { sessionScope: 'a' }],
    ['contrato diferente', { contratoId: CID + 1 }], ['parcela diferente', { parcelaId: PID + 1 }],
    ['cliente inválido', { clienteId: 0 }], ['JSON truncado', { texto: '{' }],
  ])('contexto %s recusa pista adulterada antes de fonte', async (_name, extra) => {
    await noReference(() => readReference('prospectivo', intent(), extra));
  });
  it.each(['operationId', 'regra', 'contratoId', 'parcelaId', 'valorRecebido', 'dataPagamento', 'success'])('confirmação adulterada em %s não é selecionável', async field => {
    const i = intent(); (i.confirmacao as any)[field] = field === 'success' ? false : field.endsWith('Id') && field !== 'operationId' ? 999 : 'invalido';
    await noReference(() => readReference('prospectivo', i));
  });
  it('legado exige contrato da chave e regra0034, sem conversão de família', async () => {
    await noReference(() => readReference('legado', intent('legado'), { chave: journalKey('legado', OWNER, CID + 1) }));
    await noReference(() => readReference('legado', intent('prospectivo')));
  });
  it('helper real permanece síncrono e não consulta rede, journal writer, limpeza ou financeiro', () => {
    const n = requireLocal(ast(PAGE), 'lerReferenciaPreservada79');
    const forbiddenNodes = nodes(n, x => x.kind === ts.SyntaxKind.AwaitExpression ||
      ts.isPropertyAccessExpression(x) && ['query', 'mutate', 'mutateAsync', 'setItem', 'removeItem', 'clear', 'randomUUID', 'invalidate'].includes(x.name.text));
    expect(forbiddenNodes.map(x => x.getText())).toEqual([]);
  });
});

type Call79 = { path: string; input: any; options: any };
/** Wrapper de montagem apenas. leitura78, consulta/ficha guards, controlador79 e
 * handlers são APP reais. Não introduz validação79 no wrapper nem em snapshots. */
function ui(mode: 'controller' | 'page' = 'controller', selected?: any) {
  if (arguments.length < 2) selected = reference(); // undefined explícito continua sem referência.
  const file = ast(PAGE);
  for (const name of ['useLeituraHistorico78', 'consultaPronta78', 'fichaPropria78', 'useHistoricoConsulta78',
    'HistoricoAba', 'EmprestimoDetalhes', 'lerReferenciaPreservada79', 'useComprovante79']) requireLocal(file, name);
  let active!: Hooks, route: any = String(CID), props: any = { ativa: true, referencia: selected };
  const states: Record<string, any> = { [AUTH]: snapshot({ id: OWNER }), [SESSION]: snapshot(own()),
    [FICHA]: snapshot(ficha()), [RECEIPT]: snapshot(proof()),
    'contratos.historico': snapshot({ ...own(), contratoId: CID, itens: [] }), 'configuracoes.get': snapshot({ nomeEmpresa: LEAK }) };
  const jobs: Record<string, () => Promise<any>> = {}, actions: Call79[] = [], pdfCalls: any[] = [], notifications: any[] = [];
  let calls: Call79[] = [], instances = new Map<string, { hooks: Hooks; fn: any }>(), closed = false;
  const storageData = new Map<string, string>([[journalKey(), JSON.stringify(intent())], [journalKey('legado'), JSON.stringify(intent('legado'))]]);
  const storage = { getItem: vi.fn((key: string) => storageData.get(key) ?? null), setItem: writes, removeItem: writes, clear: writes,
    key: forbidden, get length() { return forbidden(); } };
  let pdfJob: ((data: any, options: any) => Promise<any>) | undefined;
  function query(path: string, input: any, options: any) {
    if (!(path in states)) return forbidden(path);
    const call = { path, input, options: options ?? {} }; calls.push(call);
    return { ...states[path], refetch: () => { actions.push(call); return jobs[path]?.() ?? Promise.resolve({ ...states[path] }); } };
  }
  function namespace(parts: string[] = []): any {
    return new Proxy({}, { get(_target, key: string) {
      if (key === 'then') return undefined;
      if (key === 'useQuery') return (input: any, options: any) => query(parts.join('.'), input, options);
      if (key === 'query') return async (input: any) => {
        const path = parts.join('.'); if (![AUTH, SESSION, RECEIPT].includes(path)) return forbidden(path);
        actions.push({ path, input, options: {} }); const s = await (jobs[path]?.() ?? Promise.resolve(states[path]));
        if (s.isError || s.error) throw s.error; return s.data;
      };
      if (key === 'useUtils') return () => namespace(); if (key === 'client') return namespace();
      if (['useMutation', 'mutation', 'mutate', 'mutateAsync', 'invalidate', 'setData', 'fetch'].includes(key)) return writes;
      return namespace([...parts, key]);
    } });
  }
  const useState = (v: any) => active.useState(v), useRef = (v: any) => active.useRef(v);
  const useMemo = (fn: any, deps: any[]) => active.useMemo(fn, deps), useEffect = (fn: any, deps: any[]) => active.useEffect(fn, deps);
  const useCallback = (fn: any, deps: any[]) => useMemo(() => fn, deps);
  const sdkBoundary = async (data: any, options: any) => {
    pdfCalls.push({ data, options }); return pdfJob ? pdfJob(data, options) : true;
  };
  const tags = ['Button', 'Badge', 'Input', 'Label', 'Select', 'SelectTrigger', 'SelectContent', 'SelectItem', 'SelectValue',
    'MessageCircle', 'AlertTriangle', 'Trash2', 'FileText', 'Send', 'ArrowLeft', 'Download', 'Loader2', 'History', 'Clock',
    'DeleteEmprestimoDialog', 'OperacoesObrigacao51', 'Comprovantes35Ro', 'ManutencaoSucessor53', 'RecebimentoValidado', 'ManutencaoJuros48',
    'ManutencaoCalendario', 'MultaManualAplicar'];
  const nav62 = vi.fn();
  const bindings: Record<string, any> = { ...pureBindings(), React: { ...ReactTree, useState, useRef, useMemo, useEffect, useCallback },
    useState, useRef, useMemo, useEffect, useCallback, hashKey, trpc: namespace(),
    useTranslation: () => ({ t: (k: string) => k }), useParams: () => ({ id: route }), useLocation: () => ['', forbidden],
    toast: Object.fromEntries(['success', 'error', 'info', 'warning'].map(k => [k, (...args: any[]) => notifications.push([k, ...args])])),
    gerarComprovanteRecebimentoPDF79: sdkBoundary, gerarComprovantePDF: forbidden,
    sessionStorage: storage, localStorage: forbidden, crypto: { randomUUID: writes },
    useAcoesListaEmprestimo62: nav62,
    useComprovantes35Ro: () => ({ parcelas: [], parcelaId: null, pagina: null, ordinal: 1, selecionada: null, busy: false, habilitada: false, erro: null, buscar: forbidden, gerar: forbidden, selecionar: forbidden, filtrar: forbidden, prepararProxima: forbidden }),
    badgeContrato: () => ({ variant: 'outline', label: 'Ativo' }),
    badgeParcela: () => ({ variant: 'outline', label: 'Paga' }), formatarMoeda: (s: any) => String(s ?? ''),
    formatarData: (s: any) => String(s ?? ''), rotaReparcelamentoAtual: forbidden,
    ...Object.fromEntries(tags.map(tag => [tag, tag])) };
  const real = compile(body(file) + '\nreturn {EmprestimoDetalhes,useLeituraHistorico78,useComprovante79,consultaPronta78,fichaPropria78};', bindings);
  function ControllerRoot79() {
    const contratoId = bindings.idContratoAcao62(route) ?? 0;
    const leitura = real.useLeituraHistorico78(contratoId);
    const fichaQuery = query(FICHA, { id: contratoId }, leitura.options);
    return real.useComprovante79({ contratoId, clienteId: fichaQuery.data?.clienteId ?? CLIENT,
      leitura, ficha: fichaQuery, ativa: props.ativa, referencia: props.referencia });
  }
  function invoke(fn: any, input: any, key: string, used: Set<string>): any {
    let entry = instances.get(key);
    if (!entry || entry.fn !== fn) { entry?.hooks.unmount(); entry = { hooks: new Hooks(), fn }; instances.set(key, entry); }
    used.add(key); const previous = active; active = entry.hooks;
    try { return expand(entry.hooks.render(fn, input), key, used); } finally { active = previous; }
  }
  function expand(n: any, path: string, used: Set<string>): any {
    if (Array.isArray(n)) return n.map((v, i) => expand(v, path + '/' + (v?.key ?? i), used));
    if (!n || typeof n !== 'object' || !n.props) return n;
    if (typeof n.type === 'function') return invoke(n.type, n.props, path + '/' + n.type.name + ':' + (n.key ?? ''), used);
    return { ...n, props: { ...n.props, children: expand(n.props.children, path + '/children', used) } };
  }
  return { states, jobs, actions, pdfCalls, notifications, storage, storageData, nav62,
    setProps(next: any) { props = { ...props, ...next }; }, setRoute(next: any) { route = next; },
    setPDF(fn: typeof pdfJob) { pdfJob = fn; },
    render(effects = true): any {
      if (closed) throw Error('Fixture desmontada'); let result: any;
      for (let i = 0; i < (effects ? 3 : 1); i++) {
        calls = []; const used = new Set<string>(); result = invoke(mode === 'page' ? real.EmprestimoDetalhes : ControllerRoot79, {}, 'root', used);
        if (effects) {
          for (const [key, entry] of instances) if (!used.has(key)) { entry.hooks.unmount(); instances.delete(key); }
          for (const entry of instances.values()) entry.hooks.flush();
        }
      }
      return result;
    },
    call(path: string) { const c = calls.filter(c => c.path === path).at(-1); expect(c, `APP deve montar observer ${path}`).toBeDefined(); return c!; },
    unmount() { for (const entry of instances.values()) entry.hooks.unmount(); instances.clear(); closed = true; },
    remount() { for (const entry of instances.values()) entry.hooks.unmount(); instances.clear(); closed = false; },
  };
}
function action(controller: any) {
  expect(controller?.gerar, 'useComprovante79 retorna gerar() real, não toast placeholder').toBeTypeOf('function'); return controller.gerar;
}
function noPDF(f: ReturnType<typeof ui>, oldToast = 0) {
  expect(f.pdfCalls).toHaveLength(0); expect(f.notifications.slice(oldToast).filter(n => n[0] === 'success')).toEqual([]);
}
function options79(c: Call79) {
  expect(c.options).toMatchObject({ retry: false, staleTime: 0, gcTime: 0, trpc: { abortOnUnmount: true } });
  expect(c.options.initialData).toBeUndefined(); expect(c.options.placeholderData).toBeUndefined();
  expect(c.options.keepPreviousData).not.toBe(true); expect(c.options.queryKeyHashFn).toBeTypeOf('function'); return c.options;
}
const queryKey = (c: Call79) => [c.path.split('.'), { ...(c.input === undefined ? {} : { input: c.input }), type: 'query' }];
const keyHash = (c: Call79) => options79(c).queryKeyHashFn(queryKey(c));

const malformed: [string, any][] = [
  ['NULL', null], ['undefined', undefined], ['vazio', {}], ['array', []], ['status success genérico', { success: true }],
  ['sem_prova', { version: 'comprovante_recebimento_v1', status: 'sem_prova', ...reference() }],
  ['owner cruzado', proof({ ownerId: 28 })], ['scope cruzado', proof({ sessionScope: OTHER_SCOPE })],
  ['operação diferente', proof({ operationId: OP2 })], ['contrato diferente', proof({ contratoId: CID + 1 })],
  ['parcela diferente', proof({ parcelaId: PID + 1 })], ['cliente diferente', proof({ clienteId: CLIENT + 1 })],
  ['família diferente', proof({ familia: 'legado' })], ['multimodal35', proof({ familia: 'multimodal' })],
  ['versão diferente', proof({ version: 'v2' })], ['valor zero', proof({ valorRecebido: '0.00' })],
  ['valor number', proof({ valorRecebido: 0.01 })], ['valor arredondável', proof({ valorRecebido: '1.001' })],
  ['valor vírgula', proof({ valorRecebido: '1,00' })], ['DATE impossível', proof({ dataPagamento: '2026-02-29' })],
  ['DATE timestamp', proof({ dataPagamento: '2026-01-01T00:00:00Z' })], ['extra saldo', proof({ saldoResidual: '0.00' })],
  ['operationId ausente', proof({ operationId: undefined })], ['UUID arbitrário', proof({ operationId: '<script>BAD79</script>' })],
  ['ID int32 overflow', proof({ parcelaId: 2147483648 })], ['cliente string', proof({ clienteId: '53' })],
  ['scope uppercase', proof({ sessionScope: 'A'.repeat(64) })], ['decimal leading zero', proof({ valorRecebido: '01.00' })],
  ['decimal negativo', proof({ valorRecebido: '-1.00' })], ['decimal não finito', proof({ valorRecebido: 'NaN' })],
  ['decimal overflow', proof({ valorRecebido: '12345678901234.56' })], ['regra extra não provada', proof({ regra: 'recebimento_defaults_brt_v1' })],
];
// ID/família/owner/escopo válidos porém de outra seleção são recusados pela UI.
// O gerador isolado não conhece contexto: exige DTO estrito e guard de seu caller.
const malformedPDF = malformed.filter(([name]) => ![
  'owner cruzado', 'scope cruzado', 'operação diferente', 'contrato diferente',
  'parcela diferente', 'cliente diferente', 'família diferente',
].includes(name));
describe('79 controlador APP: prova fresca própria, nunca status/parcela inicial/acumulado', () => {
  it.each(['prospectivo', 'legado'])('%s: auth→scope→prova, ficha já fresca e PDF mínimo da operação selecionada', async familia => {
    const f = ui('controller', reference({ familia })); f.states[RECEIPT] = snapshot(proof({ familia }));
    try {
      await bounded(Promise.resolve(action(f.render())()));
      expect(f.actions.map(c => c.path)).toEqual([AUTH, SESSION, RECEIPT]);
      expect(f.actions.at(-1)?.input).toEqual(reference({ familia }));
      expect(f.pdfCalls).toHaveLength(1); expect(f.pdfCalls[0].data).toEqual(proof({ familia }));
      expect(f.pdfCalls[0].options.vigente).toBeTypeOf('function'); expect(f.pdfCalls[0].options.vigente()).toBe(true);
      expect(JSON.stringify(f.pdfCalls[0].data)).not.toMatch(/888888|999999|METADADO79|saldo|juros|modalidade|parcelaNumero/);
      expect(f.notifications.filter(n => n[0] === 'success')).toHaveLength(1);
      expect(f.storage.setItem).not.toHaveBeenCalled(); expect(f.storage.removeItem).not.toHaveBeenCalled();
    } finally { f.unmount(); }
  });
  it('duas referências explícitas na mesma parcela não viram primeiro pagamento ou acumulado; reimpressão estável', async () => {
    const f = ui();
    try {
      await bounded(Promise.resolve(action(f.render())()));
      f.setProps({ referencia: reference({ operationId: OP2 }) }); f.states[RECEIPT] = snapshot(proof({ operationId: OP2, valorRecebido: '1.23' }));
      await bounded(Promise.resolve(action(f.render())()));
      f.setProps({ referencia: reference() }); f.states[RECEIPT] = snapshot(proof());
      await bounded(Promise.resolve(action(f.render())()));
      expect(f.pdfCalls.map(c => [c.data.operationId, c.data.valorRecebido])).toEqual([[OP, '0.01'], [OP2, '1.23'], [OP, '0.01']]);
      expect(f.pdfCalls[2].data).toEqual(f.pdfCalls[0].data);
    } finally { f.unmount(); }
  });
  it.each([null, undefined, { ...reference(), operationId: KEY, familia: 'multimodal' }, { ...reference(), contratoId: 999 }, { ...reference(), parcelaId: 999 }, { ...reference(), clienteId: 999 }])('referência ausente/35/fora do contexto %j: nenhuma fonte e nenhum PDF', async selected => {
    const f = ui('controller', selected);
    try { await bounded(Promise.resolve(action(f.render())())); expect(f.actions).toEqual([]); noPDF(f); }
    finally { f.unmount(); }
  });
  it.each(malformed)('resposta %s nunca é sucesso/PDF', async (_name, value) => {
    const f = ui(); f.jobs[RECEIPT] = async () => snapshot(value);
    try {
      await bounded(Promise.resolve(action(f.render())())); noPDF(f);
      expect(JSON.stringify(f.notifications)).not.toContain(RAW);
    } finally { f.unmount(); }
  });
  it.each([AUTH, SESSION, RECEIPT])('erro/reject em %s não adota cache de sucesso anterior', async path => {
    const f = ui(); f.jobs[path] = async () => { throw Error(RAW); };
    try { await bounded(Promise.resolve(action(f.render())())); noPDF(f); expect(JSON.stringify(f.notifications)).not.toContain(RAW); }
    finally { f.unmount(); }
  });
  it.each([
    ['auth refetch', AUTH, snapshot({ id: OWNER }, { isFetching: true })],
    ['auth stale error', AUTH, snapshot({ id: OWNER }, { isError: true })],
    ['auth null', AUTH, snapshot(null)], ['auth paused', AUTH, snapshot({ id: OWNER }, { fetchStatus: 'paused' })],
    ['scope refetch', SESSION, snapshot(own(), { isFetching: true })],
    ['scope stale error', SESSION, snapshot(own(), { isError: true })],
    ['scope null', SESSION, snapshot(null)], ['scope foreign', SESSION, snapshot(own(28))],
    ['ficha refetch', FICHA, snapshot(ficha(), { isFetching: true })],
    ['ficha stale error', FICHA, snapshot(ficha(), { isError: true })],
    ['ficha null', FICHA, snapshot(null)], ['ficha foreign', FICHA, snapshot(ficha({ userId: 28 }))],
    ['ficha foreign client', FICHA, snapshot(ficha({ clienteId: 99 }))],
  ])('%s já no clique fecha a leitura e a geração', async (_name, path, value) => {
    const f = ui(); f.states[path] = value;
    try { await bounded(Promise.resolve(action(f.render())())); expect(f.actions).toEqual([]); noPDF(f); }
    finally { f.unmount(); }
  });
  it.each([
    [AUTH, snapshot({ id: 28 })], [AUTH, snapshot({ id: OWNER }, { isFetching: true })],
    [SESSION, snapshot(own(OWNER, OTHER_SCOPE))], [SESSION, snapshot(own(), { isError: true })],
    [RECEIPT, snapshot(proof(), { isFetching: true })],
    [RECEIPT, snapshot(proof(), { isError: true })],
  ])('resultado fresco de %s contraditório/intermediário impede próxima fonte/PDF', async (path, value) => {
    const f = ui(); f.jobs[path] = async () => value;
    try {
      await bounded(Promise.resolve(action(f.render())())); noPDF(f);
      const order = [AUTH, SESSION, RECEIPT]; expect(f.actions.map(c => c.path)).toEqual(order.slice(0, order.indexOf(path) + 1));
    } finally { f.unmount(); }
  });
  it('cache de prova durante fetch/error não substitui resposta fresca NULL/error', async () => {
    const f = ui();
    try {
      f.states[RECEIPT] = snapshot(proof(), { isFetching: true }); f.jobs[RECEIPT] = async () => snapshot(null);
      await bounded(Promise.resolve(action(f.render())())); noPDF(f);
      f.states[RECEIPT] = snapshot(proof(), { isError: true }); f.jobs[RECEIPT] = async () => snapshot(proof(), { isError: true });
      await bounded(Promise.resolve(action(f.render())())); noPDF(f);
    } finally { f.unmount(); }
  });
  it.each([false, undefined, null, 'true', { success: true }, Error(RAW)])('retorno PDF %j não produz toast success', async value => {
    const f = ui(); f.setPDF(async () => { if (value instanceof Error) throw value; return value; });
    try { await bounded(Promise.resolve(action(f.render())())); expect(f.notifications.filter(n => n[0] === 'success')).toEqual([]); }
    finally { f.unmount(); }
  });
  it('single-flight ref síncrono: dois cliques antes de novo render só uma sequência', async () => {
    const f = ui(), wait = deferred<any>(); f.jobs[AUTH] = () => wait.promise;
    try {
      const click = action(f.render()), a = Promise.resolve(click()), b = Promise.resolve(click()); await ticks();
      expect(f.actions.map(c => c.path)).toEqual([AUTH]); wait.resolve(snapshot({ id: OWNER })); await bounded(Promise.all([a, b]));
      expect(f.actions.map(c => c.path)).toEqual([AUTH, SESSION, RECEIPT]); expect(f.pdfCalls).toHaveLength(1);
    } finally { wait.resolve(snapshot(null)); f.unmount(); }
  });
  it('conferência própria publica fetching no observer compartilhado: não adota cache e não cancela seu próprio flight', async () => {
    const f = ui(), authWait = deferred<any>(), sessionWait = deferred<any>(), receiptWait = deferred<any>();
    for (const [path, wait] of [[AUTH, authWait], [SESSION, sessionWait], [RECEIPT, receiptWait]] as const) {
      f.jobs[path] = async () => {
        f.states[path] = snapshot(f.states[path].data, { isFetching: true, fetchStatus: 'fetching' });
        const fresh = await wait.promise; f.states[path] = fresh; return fresh;
      };
    }
    let work: Promise<any> | undefined;
    try {
      work = Promise.resolve(action(f.render())()); await ticks();
      f.render(); expect(f.pdfCalls).toEqual([]); expect(f.actions.map(c => c.path)).toEqual([AUTH]);
      authWait.resolve(snapshot({ id: OWNER })); await ticks(); f.render();
      expect(f.pdfCalls).toEqual([]); expect(f.actions.map(c => c.path)).toEqual([AUTH, SESSION]);
      sessionWait.resolve(snapshot(own())); await ticks(); f.render();
      expect(f.pdfCalls).toEqual([]); expect(f.actions.map(c => c.path)).toEqual([AUTH, SESSION, RECEIPT]);
      receiptWait.resolve(snapshot(proof())); await bounded(work);
      expect(f.pdfCalls).toHaveLength(1); expect(f.notifications.filter(n => n[0] === 'success')).toHaveLength(1);
    } finally {
      f.unmount(); authWait.resolve(snapshot(null)); sessionWait.resolve(snapshot(null)); receiptWait.resolve(snapshot(null));
      if (work) await bounded(Promise.allSettled([work]));
    }
  });
});

function revoke(f: ReturnType<typeof ui>, mode: string, effects = true) {
  if (mode === 'unmount') { f.unmount(); return; }
  if (mode === 'ownerABA') {
    f.states[AUTH] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, OTHER_SCOPE)); f.render(effects);
    f.states[AUTH] = snapshot({ id: OWNER }); f.states[SESSION] = snapshot(own()); f.render(effects);
  } else if (mode === 'sessionABA') {
    f.states[SESSION] = snapshot(own(OWNER, OTHER_SCOPE)); f.render(effects); f.states[SESSION] = snapshot(own()); f.render(effects);
  } else if (mode === 'authABA') {
    f.states[AUTH] = snapshot(null); f.render(effects); f.states[AUTH] = snapshot({ id: OWNER }); f.render(effects);
  } else if (mode === 'tabABA') {
    f.setProps({ ativa: false }); f.render(effects); f.setProps({ ativa: true }); f.render(effects);
  } else if (mode === 'selectionABA') {
    f.setProps({ referencia: reference({ operationId: OP2 }) }); f.render(effects); f.setProps({ referencia: reference() }); f.render(effects);
  } else if (mode === 'routeABA') {
    f.setRoute(String(CID + 1)); f.render(effects); f.setRoute(String(CID)); f.render(effects);
  } else if (mode === 'remount') { f.remount(); f.render(effects); }
  else if (mode === 'freshficha') { f.states[FICHA] = snapshot(ficha(), { isFetching: true }); f.render(effects); }
  else if (mode === 'authfresh') { f.states[AUTH] = snapshot({ id: OWNER }, { isFetching: true }); f.render(effects); }
  else { f.states[AUTH] = snapshot({ id: 28 }); f.states[SESSION] = snapshot(own(28, OTHER_SCOPE)); f.render(effects); }
}
describe('79 revogação no render/cleanup e após TODOS os awaits', () => {
  it.each(['ownerABA', 'sessionABA', 'authABA', 'tabABA', 'selectionABA', 'routeABA', 'unmount', 'remount', 'freshficha', 'authfresh', 'ownerB'])('%s revoga callback antigo antes até de ler auth (render-before-effect)', async mode => {
    const f = ui();
    try {
      const old = action(f.render()); revoke(f, mode, false); await bounded(Promise.resolve(old()));
      expect(f.actions).toEqual([]); noPDF(f); expect(f.notifications).toEqual([]);
    } finally { f.unmount(); }
  });
  it.each([AUTH, SESSION, RECEIPT])('A→B→A durante await %s: zero próximas leituras/PDF/toasts antigos', async path => {
    const f = ui(), wait = deferred<any>(); f.jobs[path] = () => wait.promise;
    try {
      const work = Promise.resolve(action(f.render())()); await ticks(); const before = f.actions.map(c => c.path);
      expect(before.at(-1)).toBe(path); revoke(f, 'ownerABA'); wait.resolve(f.states[path]); await bounded(work);
      expect(f.actions.map(c => c.path)).toEqual(before); noPDF(f); expect(f.notifications).toEqual([]);
    } finally { wait.resolve(snapshot(null)); f.unmount(); }
  });
  it.each(['sessionABA', 'authABA', 'tabABA', 'selectionABA', 'routeABA', 'unmount', 'remount', 'freshficha', 'authfresh'])('%s durante lateawait da prova: nenhuma adoção/alerta/download antigo', async mode => {
    const f = ui(), wait = deferred<any>(); f.jobs[RECEIPT] = () => wait.promise;
    try {
      const work = Promise.resolve(action(f.render())()); await ticks(); expect(f.actions.at(-1)?.path).toBe(RECEIPT);
      revoke(f, mode, false); wait.resolve(snapshot(proof())); await bounded(work); noPDF(f); expect(f.notifications).toEqual([]);
    } finally { wait.resolve(snapshot(null)); f.unmount(); }
  });
  it.each(['ownerABA', 'sessionABA', 'tabABA', 'selectionABA', 'unmount'])('%s após entrar no gerador: guard capturado falso e zero toast tardio', async mode => {
    const f = ui(), wait = deferred<any>(); let guard: (() => boolean) | undefined;
    f.setPDF(async (_data, options) => { guard = options?.vigente; await wait.promise; return true; });
    try {
      const work = Promise.resolve(action(f.render())()); await ticks(); expect(guard).toBeTypeOf('function');
      revoke(f, mode, false); expect(guard!()).toBe(false); wait.resolve(true); await bounded(work);
      expect(f.notifications).toEqual([]);
    } finally { wait.resolve(false); f.unmount(); }
  });
  it('erro tardio da geração antiga não mostra erro nem sucesso na geração nova', async () => {
    const f = ui(), wait = deferred<any>(); f.jobs[RECEIPT] = () => wait.promise;
    try {
      const work = Promise.resolve(action(f.render())()); await ticks(); revoke(f, 'ownerABA');
      wait.reject(Error(RAW)); await bounded(work); noPDF(f); expect(f.notifications).toEqual([]);
    } finally { wait.resolve(snapshot(null)); f.unmount(); }
  });
});

describe('79 composição da página real e isolamento histórico78/hook62', () => {
  it('controladores78/79 e hook62 permanecem antes de todos os early returns; histórico não vira descoberta de pagamentos', () => {
    const file = ast(PAGE), page = requireLocal(file, 'EmprestimoDetalhes') as TS.FunctionDeclaration;
    const firstReturn = nodes(page.body!, ts.isReturnStatement).reduce((m, n) => Math.min(m, n.pos), Infinity);
    for (const name of ['useLeituraHistorico78', 'useHistoricoConsulta78', 'useComprovante79', 'useAcoesListaEmprestimo62']) {
      const call = nodes(page.body!, n => ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === name)[0];
      expect(call, `Composição real precisa de ${name}`).toBeDefined(); expect(call!.pos).toBeLessThan(firstReturn);
    }
    const h = requireLocal(file, 'HistoricoAba').getText(file);
    expect(h).toContain('avisoHistorico78'); expect(h).not.toMatch(/operationId|lerReferenciaPreservada79|comprovante|receber\.mutate/);
    const hook = nodes(page, n => ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'useAcoesListaEmprestimo62')[0] as TS.CallExpression;
    expect(hook.arguments[0].getText(file)).toBe('{ id, emprestimo, isPending, isLoading, isError, isFetching }');
  });
  it('comprovante79 não substitui cache handlers nem props financeiras já existentes na página', () => {
    const file = ast(PAGE), page = requireLocal(file, 'EmprestimoDetalhes');
    const updater = nodes(page, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'atualizarFinanceiro')[0];
    expect(updater).toBeDefined();
    for (const fragment of ['void refetch()', 'utils.contratos.listComParcelas.invalidate()', 'utils.dashboard.invalidate()',
      'utils.caixa.invalidate()', 'utils.parcelas.invalidate()']) expect(updater!.getText(file)).toContain(fragment);
    const receivers = nodes(page, n => ts.isJsxSelfClosingElement(n) && n.tagName.getText(file) === 'RecebimentoValidado');
    expect(receivers).toHaveLength(2);
    for (const n of receivers) {
      expect(n.getText(file)).toContain('contratoId={emprestimo.id}');
      expect(n.getText(file)).toContain('permitirRenovacao'); expect(n.getText(file)).toContain('onSuccess={atualizarFinanceiro}');
    }
    expect(receivers.some(n => n.getText(file).includes('parcelaId={p.id}'))).toBe(true);
    expect(receivers.some(n => n.getText(file).includes('parcelaId={parcela.id}'))).toBe(true);
    for (const tag of ['ManutencaoJuros48', 'ManutencaoCalendario', 'ManutencaoSucessor53', 'MultaManualAplicar']) {
      expect(nodes(page, n => ts.isJsxSelfClosingElement(n) && n.tagName.getText(file) === tag &&
        n.getText(file).includes('onSuccess={atualizarFinanceiro}')).length).toBeGreaterThan(0);
    }
  });
  it('aba sem referência explicitamente selecionada não promete PDF nem usa primeira paga/status/totalPago/histórico', async () => {
    const f = ui('page');
    try {
      const t = f.render(); const tab = treeNodes(t, n => n.type === 'button' && /Comprovante/.test(text(n)))[0];
      expect(tab).toBeDefined(); tab.props.onClick(); const opened = f.render();
      expect(text(opened)).not.toContain('Gera o comprovante de pagamento com os dados da empresa');
      const select = treeNodes(opened, n => n.type === 'select' && n.props?.['aria-label'] === 'Referência preservada do recebimento');
      expect(select).toHaveLength(1); expect(select[0].props.value).toBe('');
      const emit = treeNodes(opened, n => ['Button', 'button'].includes(n.type) && /Gerar Comprovante em PDF/.test(text(n)))[0];
      expect(emit).toBeDefined(); expect(emit.props.disabled).toBe(true);
      await bounded(Promise.resolve(emit.props.onClick())); expect(f.actions).toEqual([]); noPDF(f);
      expect(f.nav62).toHaveBeenCalled();
    } finally { f.unmount(); }
  });
  it('seleção da referência pela UI real exige família/parcela explícitas; clique não limpa/substitui intenção', async () => {
    const f = ui('page');
    function select(t: any, label: string, value: string) {
      const n = treeNodes(t, x => x.type === 'select' && x.props?.['aria-label'] === label)[0];
      expect(n, `Seletor real ${label} ausente`).toBeDefined(); n.props.onChange({ target: { value } });
    }
    try {
      const t = f.render(); treeNodes(t, n => n.type === 'button' && /Comprovante/.test(text(n)))[0].props.onClick();
      select(f.render(), 'Família do recebimento preservado', 'prospectivo');
      select(f.render(), 'Parcela do recebimento preservado', String(PID));
      const available = f.render();
      const option = treeNodes(available, n => n.type === 'option' && n.props.value === OP)[0];
      expect(option, 'operationId já existente na confirmação deve ser opção explícita').toBeDefined();
      select(available, 'Referência preservada do recebimento', OP);
      const emit = treeNodes(f.render(), n => ['Button', 'button'].includes(n.type) && /Gerar Comprovante em PDF/.test(text(n)))[0];
      expect(emit.props.disabled).toBe(false); const before = [...f.storageData.entries()];
      await bounded(Promise.resolve(emit.props.onClick())); expect(f.pdfCalls).toHaveLength(1);
      expect(f.pdfCalls[0].data).toEqual(proof()); expect([...f.storageData.entries()]).toEqual(before);
      expect(f.storage.getItem.mock.calls.every(([key]) => key === journalKey())).toBe(true);
    } finally { f.unmount(); }
  });
  it.each(['31x', '01', '31.0', '+31', ' 31', '2147483648'])('rota inválida %j não lê pista nem prova e conserva hook62', async route => {
    const f = ui('page'); f.setRoute(route);
    try { f.render(); expect(f.nav62).toHaveBeenCalled(); expect(f.actions).toEqual([]); expect(f.storage.getItem).not.toHaveBeenCalled(); noPDF(f); }
    finally { f.unmount(); }
  });
  it('fonte do controlador79 não inclui UUID/financeiro/notificação/cache writers/cleanup', () => {
    const file = ast(PAGE), n = requireLocal(file, 'useComprovante79');
    const denied = nodes(n, x => ts.isPropertyAccessExpression(x) &&
      ['mutate', 'mutateAsync', 'useMutation', 'invalidate', 'setData', 'setItem', 'removeItem', 'clear', 'randomUUID'].includes(x.name.text));
    expect(denied.map(x => x.getText())).toEqual([]);
    expect(n.getText(file)).not.toMatch(/(?:cotar|receber|renovar|reconciliar)\.(?:query|mutate)|enfileirarConfirmacao|concluirOuCorrigir|prepararNovoParcial|atualizarFinanceiro|whatsapp|caixa\.contas/);
    expect(requireLocal(file, 'lerReferenciaPreservada79').getText(file)).not.toContain('guardarIntencao');
  });
});

/** Gerador APP real; jsPDF instalado instanciado em memória, save/addImage
 * interceptados na fronteira para NÃO criar download/encoder/DOM. html2canvas
 * é fronteira de rasterização determinística, não sua implementação real. */
function generator() {
  const file = ast(PDF); for (const name of ['gerarComprovanteRecebimentoHTML79', 'gerarComprovanteRecebimentoPDF79',
    'gerarComprovanteHTML', 'gerarComprovantePDF', 'escapeHtml']) requireLocal(file, name);
  const saves: any[] = [], images: any[] = [], documents: jsPDF[] = [], containers: any[] = [];
  const rasterWait = deferred<any>(); let rasterDelayed = false, rasterFails = false, saveFails = false, imageSideEffect: (() => void) | undefined;
  const raster = { width: 1, height: 1, toDataURL: vi.fn(() => 'data:image/png;base64,fixture-inerte79') };
  const html2canvas = vi.fn(async () => { if (rasterFails) throw Error(RAW); return rasterDelayed ? rasterWait.promise : raster; });
  const document = { createElement: (tag: string) => {
    expect(tag).toBe('div'); const n: any = { innerHTML: '', style: {}, parentNode: null,
      remove() { document.body.removeChild(n); } }; return n;
  }, body: { appendChild: (n: any) => { containers.push(n); n.parentNode = document.body; return n; },
    removeChild: (n: any) => { const i = containers.indexOf(n); if (i >= 0) containers.splice(i, 1); n.parentNode = null; return n; } } };
  function PDFInMemory(this: any, opts: any) {
    const real = new jsPDF(opts); documents.push(real);
    real.addImage = ((...args: any[]) => { images.push(args); imageSideEffect?.(); return real; }) as any;
    real.save = ((name: string) => { if (saveFails) throw Error(RAW); saves.push(name); return real; }) as any;
    return real;
  }
  const real = compile(body(file) + '\nreturn {gerarComprovanteRecebimentoHTML79,gerarComprovanteRecebimentoPDF79,gerarComprovanteHTML,gerarComprovantePDF,escapeHtml};', {
    ...pureBindings(), jsPDF: PDFInMemory, html2canvas, document, window: forbidden,
    console: { error: vi.fn(), warn: vi.fn(), log: vi.fn() },
  });
  return { ...real, saves, images, documents, containers, html2canvas, rasterWait, raster,
    delay() { rasterDelayed = true; }, failRaster() { rasterFails = true; }, failSave() { saveFails = true; },
    onImage(fn: () => void) { imageSideEffect = fn; } };
}
const pdfOptions = (vigente: () => boolean = () => true) => ({ vigente, nomeArquivo: `recebimento_${OP}.pdf` });
function plainHTML(html: string) { return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
describe('79 PDF aditivo: DTO comprovado estrito e valores/DATE textuais exatos', () => {
  it.each(['prospectivo', 'legado'])('%s usa IDs, referência e só valor desta operação; omite campos sem prova', async familia => {
    const g = generator(); const html = await g.gerarComprovanteRecebimentoHTML79(proof({ familia }));
    const visible = plainHTML(html);
    for (const value of [OP, String(CID), String(PID), String(CLIENT), '0,01', '01/01/2026']) expect(visible).toContain(value);
    expect(visible).toContain(familia); expect(visible).toMatch(/recebimento|operação/i);
    expect(visible).not.toMatch(/Valor Original|Juros:|Modalidade:|Nome:|CPF:|Credor:|Saldo:|Próximo Vencimento|Parcela nº|quitado|quitação integral/i);
    expect(visible).not.toContain('N/A'); expect(visible).not.toContain('R$ 0,00');
    expect(html).not.toMatch(/<img|https?:\/\//i);
    expect(visible).toMatch(/(?:hora|data e hora|em).*gera(?:ç|c)[aã]o|gerado em/i);
    expect(visible).not.toMatch(/(?:hora|data e hora) (?:do|de) pagamento/i);
    // CobraPro pode ser marca do sistema no rodapé, não identidade legal do credor.
    expect(html).not.toMatch(/<h1[^>]*>\s*CobraPro\s*<\/h1>/i);
  });
  it.each(['0.01', '1.10', '1234567890123.45'])('decimal %s não passa por float/toFixed/arredondamento', async value => {
    const g = generator(), html = await g.gerarComprovanteRecebimentoHTML79(proof({ valorRecebido: value }));
    expect(plainHTML(html).replace(/\./g, '')).toContain(value.replace('.', ','));
  });
  it.each(['2026-01-01', '2024-02-29', '2026-12-31'])('DATE civil %s mantém literal de dia, sem parse local/UTC', async date => {
    const g = generator(), html = await g.gerarComprovanteRecebimentoHTML79(proof({ dataPagamento: date }));
    const [y, m, d] = date.split('-'); expect(plainHTML(html)).toContain(`${d}/${m}/${y}`);
  });
  it.each(malformedPDF)('DTO %s recusa HTML e PDF sem raster/save', async (_name, value) => {
    const g = generator(); let html: unknown;
    try { html = await g.gerarComprovanteRecebimentoHTML79(value); } catch { html = undefined; }
    expect(typeof html === 'string' && /COMPROVANTE/i.test(html)).toBe(false);
    let result: any; try { result = await g.gerarComprovanteRecebimentoPDF79(value, pdfOptions()); } catch { result = false; }
    expect(result).not.toBe(true); expect(g.saves).toEqual([]); expect(g.html2canvas).not.toHaveBeenCalled();
  });
  it('campos opcionais não provados/injetados não viram HTML, nem entrada legada adaptada com zeros', async () => {
    const g = generator(); const injected = { ...proof(), clienteNome: '<img src=x onerror=alert(1)>',
      parcelaNumero: 1, juros: 0, valorOriginal: 0, modalidade: LEAK, nomeEmpresa: LEAK, proximoVencimento: '2026-02-01' };
    let html: any; try { html = await g.gerarComprovanteRecebimentoHTML79(injected); } catch { html = ''; }
    expect(html ?? '').not.toContain('onerror='); expect(html ?? '').not.toContain(LEAK);
    expect(html ?? '').not.toContain('Valor Original'); expect(html ?? '').not.toContain('Próximo Vencimento');
  });
  it('escapeHtml APP real continua codificando &, tags, aspas e apóstrofo', () => {
    expect(generator().escapeHtml('&<>"\'')).toBe('&amp;&lt;&gt;&quot;&#39;');
  });
  it('compatibilidade: antigos exports e assinatura DadosComprovante continuam disponíveis e escapados', async () => {
    const g = generator(); const old = { clienteNome: '<script>BAD79</script>', contratoId: CID, parcelaNumero: 2,
      valorOriginal: 10, juros: 1, valorPago: 11, dataPagamento: '2026-01-01', modalidade: 'mensal', nomeEmpresa: 'Empresa & antiga' };
    const html = await g.gerarComprovanteHTML(old);
    expect(html).toContain('&lt;script&gt;BAD79&lt;/script&gt;'); expect(html).toContain('Empresa &amp; antiga');
    expect(g.gerarComprovantePDF).toBeTypeOf('function');
    expect(ast(PDF).statements.some(s => ts.isInterfaceDeclaration(s) && s.name.text === 'DadosComprovante')).toBe(true);
    expect(await g.gerarComprovantePDF(old, 'antigo.pdf')).toBe(true); expect(g.saves).toEqual(['antigo.pdf']);
  });
});

describe('79 PDF: guard obrigatório antes/depois awaits e imediatamente antes save', () => {
  it('prova atual gera um único save em jsPDF real inerte e remove container', async () => {
    const g = generator(); expect(await g.gerarComprovanteRecebimentoPDF79(proof(), pdfOptions())).toBe(true);
    expect(g.saves).toEqual([`recebimento_${OP}.pdf`]); expect(g.documents).toHaveLength(1);
    expect(g.documents[0]).toBeInstanceOf(jsPDF); expect(g.documents[0].output('arraybuffer').byteLength).toBeGreaterThan(0);
    expect(g.containers).toEqual([]);
  });
  it.each([undefined, {}, { vigente: false }, { vigente: () => false }, { vigente: () => { throw Error(RAW); } }])('guard ausente/falso/falha %j fecha antes da rasterização', async options => {
    const g = generator(); let r: any; try { r = await g.gerarComprovanteRecebimentoPDF79(proof(), options); } catch { r = false; }
    expect(r).not.toBe(true); expect(g.saves).toEqual([]); expect(g.html2canvas).not.toHaveBeenCalled(); expect(g.containers).toEqual([]);
  });
  it('revogação na microtask do HTML impede rasterização e save', async () => {
    const g = generator(); let current = true;
    const work = g.gerarComprovanteRecebimentoPDF79(proof(), pdfOptions(() => current)); current = false;
    expect(await bounded(work)).not.toBe(true); expect(g.saves).toEqual([]); expect(g.html2canvas).not.toHaveBeenCalled(); expect(g.containers).toEqual([]);
  });
  it('revogação durante await html2canvas impede addImage/save; cleanup de DOM não limpa intenção', async () => {
    const g = generator(); g.delay(); let current = true;
    const work = g.gerarComprovanteRecebimentoPDF79(proof(), pdfOptions(() => current)); await ticks();
    expect(g.html2canvas).toHaveBeenCalledOnce(); current = false; g.rasterWait.resolve(g.raster);
    expect(await bounded(work)).not.toBe(true); expect(g.images).toEqual([]); expect(g.saves).toEqual([]); expect(g.containers).toEqual([]);
  });
  it('guard é relido IMEDIATAMENTE antes save, não só antes addImage', async () => {
    const g = generator(); let current = true; g.onImage(() => { current = false; });
    expect(await g.gerarComprovanteRecebimentoPDF79(proof(), pdfOptions(() => current))).not.toBe(true);
    expect(g.images).toHaveLength(1); expect(g.saves).toEqual([]); expect(g.containers).toEqual([]);
  });
  it('DTO mutável adulterado durante rasterização não é adotado após await', async () => {
    const g = generator(); g.delay(); const data = proof();
    const work = g.gerarComprovanteRecebimentoPDF79(data, pdfOptions()); await ticks();
    data.operationId = OP2; g.rasterWait.resolve(g.raster);
    // É permitido snapshot imutável defensivo do DTO original; nunca identidade nova.
    const r = await bounded(work);
    if (r === true) expect(g.saves.every((s: string) => !s.includes(OP2))).toBe(true);
    else expect(g.saves).toEqual([]);
    expect(g.containers).toEqual([]);
  });
  it.each(['raster', 'save'])('erro %s não retorna true e sempre remove container', async phase => {
    const g = generator(); if (phase === 'raster') g.failRaster(); else g.failSave();
    let r: any; try { r = await g.gerarComprovanteRecebimentoPDF79(proof(), pdfOptions()); } catch { r = false; }
    expect(r).not.toBe(true); expect(g.saves).toEqual([]); expect(g.containers).toEqual([]);
  });
});

/** Integração SDK em memória: não é teste de SQL/RLS/instalação produtiva. */
function transport() {
  const p = pureBindings(), seen: any[] = []; let value: any = proof(), code: any;
  const t = initTRPC.create({ transformer: superjson });
  const router = t.router({ recebimentosLegados: t.router({ comprovante: t.procedure.input(p.comprovanteEntrada79)
    .output(p.comprovanteResultado79).query(({ input }) => { if (code) throw new TRPCError({ code, message: 'Leitura sintética indisponível79' });
      expect(input).toEqual(reference()); return value; }) }) });
  const endpoint = 'https://comprovante79.memory.invalid/api/trpc';
  const fetchMemory: typeof fetch = async (address, init) => {
    const url = new URL(address instanceof Request ? address.url : String(address));
    const method = init?.method ?? (address instanceof Request ? address.method : 'GET');
    expect(url.origin).toBe(new URL(endpoint).origin); expect(method).toBe('GET'); expect(init?.body).toBeUndefined();
    expect(init?.credentials).toBe('include'); seen.push({ path: url.pathname, method, batch: url.searchParams.get('batch') });
    return fetchRequestHandler({ endpoint: '/api/trpc', req: new Request(url, init), router, createContext: () => ({}) });
  };
  const client = createTRPCUntypedClient({ links: [httpLink({ url: endpoint, transformer: superjson,
    fetch: (address, init) => fetchMemory(address, { ...init, credentials: 'include' }) })] });
  return { client, seen, setValue(v: any) { value = v; }, setError(c: any) { code = c; } };
}
describe('79 SDKs tRPC/TanStack/Supabase reais, toda E/S interceptada em memória', () => {
  it('tRPC query GET individual preserva DTO discriminado textual, sem batch/mutation', async () => {
    const t = transport(); expect(await t.client.query(RECEIPT, reference())).toEqual(proof());
    expect(t.seen).toEqual([{ path: '/api/trpc/' + RECEIPT, method: 'GET', batch: null }]);
  });
  it.each(['UNAUTHORIZED', 'CONFLICT', 'PRECONDITION_FAILED', 'INTERNAL_SERVER_ERROR'] as const)('tRPC %s fica erro, nunca sem_prova/success', async code => {
    const t = transport(); t.setError(code); let error: any;
    try { await t.client.query(RECEIPT, reference()); } catch (e) { error = e; }
    expect(error).toBeInstanceOf(TRPCClientError); expect(error.data.code).toBe(code);
  });
  it('TanStack mantém stale success durante refetch/error: controlador real não emite cache antigo', async () => {
    const f = ui(), t = transport(), client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    let stop: (() => void) | undefined;
    try {
      f.render(); const c = f.call(RECEIPT);
      const observer = new QueryObserver(client, { ...options79(c), enabled: false, queryKey: queryKey(c),
        queryFn: ({ signal }: any) => t.client.query(RECEIPT, reference(), { signal }) });
      stop = observer.subscribe(() => undefined); const first = await observer.refetch(); expect(first.data).toEqual(proof());
      t.setError('INTERNAL_SERVER_ERROR'); const failed = await observer.refetch(); expect(failed.isError).toBe(true); expect(failed.data).toEqual(proof());
      f.states[RECEIPT] = failed; f.jobs[RECEIPT] = async () => failed;
      await bounded(Promise.resolve(action(f.render())())); noPDF(f);
    } finally { stop?.(); client.clear(); f.unmount(); }
  });
  it('hash79 não adota cache compartilhado; owner/scope/op/ABA/mount têm gerações distintas; observer aborta', async () => {
    const f = ui(), client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } }), wait = deferred<any>();
    let stop: (() => void) | undefined, signal: AbortSignal | undefined;
    try {
      f.render(); const c = f.call(RECEIPT), a = keyHash(c); client.setQueryData(queryKey(c), proof());
      const observer = new QueryObserver(client, { ...options79(c), queryKey: queryKey(c), enabled: true,
        queryFn: (ctx: any) => { signal = ctx.signal; return wait.promise; } });
      stop = observer.subscribe(() => undefined); await ticks(); expect(observer.getCurrentResult().data).toBeUndefined();
      stop(); stop = undefined; expect(signal?.aborted).toBe(true);
      revoke(f, 'selectionABA'); const aba = keyHash(f.call(RECEIPT)); expect(aba).not.toBe(a);
      revoke(f, 'sessionABA'); const scopeABA = keyHash(f.call(RECEIPT)); expect(scopeABA).not.toBe(aba);
      revoke(f, 'ownerABA'); const ownerABA = keyHash(f.call(RECEIPT)); expect(ownerABA).not.toBe(scopeABA);
      f.remount(); f.render(); expect(keyHash(f.call(RECEIPT))).not.toBe(ownerABA);
      observer.destroy();
    } finally { stop?.(); wait.resolve(proof()); client.clear(); f.unmount(); }
  });
  it.each(['prospectivo', 'legado'])('backend79 real + Supabase inerte %s: UMA RPC sem SELECT/journal/notificação', async familia => {
    const p = pureBindings(), calls: any[] = [];
    const fetchMemory: typeof fetch = async (address, init) => {
      const url = new URL(address instanceof Request ? address.url : String(address));
      expect(url.origin).toBe('https://prova79.invalid'); expect(url.pathname).toBe('/rest/v1/rpc/legados_prova_pagamento');
      expect(init?.method).toBe('POST'); const payload = JSON.parse(String(init?.body)); calls.push(payload);
      expect(payload).toEqual({ p_user_id: OWNER, p_fonte: familia === 'prospectivo' ? 'ciclo_operacoes' : 'legados_operacoes', p_operacao_id: OP });
      return new Response(JSON.stringify({ parcelaId: PID, contratoId: CID, clienteId: CLIENT, valor: '0.01', dataPagamento: '2026-01-01' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    const sdk = createClient('https://prova79.invalid', 'fixture-key79-not-secret', {
      db: { retry: false }, accessToken: async () => 'fixture-token79-not-session',
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: fetchMemory },
    });
    const restricted = { rpc: sdk.rpc.bind(sdk) };
    expect(await p.lerComprovanteRecebimento79(restricted, OWNER, SCOPE, p.comprovanteEntrada79.parse(reference({ familia })))).toEqual(proof({ familia }));
    expect(calls).toHaveLength(1);
  });
  it('schema backend real recusa35 antes de fonte; serviço79 não é entrypoint sem input parser', () => {
    const p = pureBindings(), acquire = vi.fn();
    const parsed = p.comprovanteEntrada79.safeParse(reference({ familia: 'multimodal' }));
    if (parsed.success) acquire(); expect(parsed.success).toBe(false); expect(acquire).not.toHaveBeenCalled();
    const file = ast('server/routers/recebimentosLegados.ts');
    const n = nodes(file, x => ts.isPropertyAssignment(x) && x.name.getText(file) === 'comprovante')[0];
    expect(n).toBeDefined(); expect(n!.getText(file)).toContain('.input(comprovanteEntrada79)');
    expect(n!.getText(file)).toContain('.query('); expect(n!.getText(file)).not.toContain('cliente()');
    expect(n!.getText(file).indexOf('checkSession51(')).toBeLessThan(n!.getText(file).indexOf('getSupabaseClientAsync('));
  });
});
