// @vitest-environment node
/** PREPARADO88 — NÃO EXECUTADO. Fixture CONCENTRADA, não fullApp/Suspense/E2E.
 * React19 + ReactDOM19 + TanStack Query5 + hooks tRPC11 são REAIS, já instalados.
 * Host DOM mínimo em memória (não navegador); link tRPC observable em memória,
 * sem HTTP/fetch. Filho53 REAL extraído por AST, sem trocar por tag nem editar corpo.
 * Pai concentrado exercita o auth.me compartilhado e consultaPronta78/emprestimo
 * EXATOS da página, abrindo a expressão JSX real da aba Detalhes. Não instancia
 * outros painéis, journals ou operações financeiras. Stale é cache real prefetched.
 * APP88_ORIGINAL_ROOT preserva original53; candidato é relativo ao teste composto.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import * as React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTRPCReact, getQueryKey } from '@trpc/react-query';
import { createTRPCUntypedClient } from '@trpc/client';
import { observable } from '@trpc/server/observable';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as protocol53 from '../../../shared/sucessores53';
import { canonical51, int32_51 } from '../../../shared/obrigacoes51';
import { memoryDom88 } from '../lib/loan88.memory-dom';

const APP = new URL('../../../', import.meta.url);
const ORIGINAL = pathToFileURL((process.env.APP88_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro').replace(/\/$/, '') + '/');
const FILE = 'client/src/components/ManutencaoSucessor53.tsx';
const PAGE = 'client/src/pages/EmprestimoDetalhes.tsx';
const ORIGINAL_SHA = '944a421acfcc39855e6f5640dce63345d38be6d7f8bb8e65cfb05e4e0fd2c91f';
const blocked = vi.fn((..._args: any[]): never => { throw Error('loan88 fronteira proibida: rede/storage/UUID/writer'); });
const poison = () => new Proxy(blocked, { get: () => blocked });
beforeEach(() => {
  blocked.mockClear();
  for (const key of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage', 'navigator', 'crypto']) vi.stubGlobal(key, poison());
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});
afterEach(() => { try { expect(blocked).not.toHaveBeenCalled(); } finally { vi.unstubAllGlobals(); } });
function source(file: string, root = APP) {
  const bytes = readFileSync(new URL(file, root));
  if (root === ORIGINAL) expect(createHash('sha256').update(bytes).digest('hex')).toBe(ORIGINAL_SHA);
  const ast = ts.createSourceFile(file, bytes.toString('utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  expect((ast as any).parseDiagnostics ?? []).toEqual([]); return ast;
}
function nodes(root: ts.Node, match: (n: ts.Node) => boolean) {
  const out: ts.Node[] = []; const visit = (n: ts.Node) => { if (match(n)) out.push(n); ts.forEachChild(n, visit); }; visit(root); return out;
}
function fn(ast: ts.SourceFile, name: string) {
  const list = ast.statements.filter((n): n is ts.FunctionDeclaration => ts.isFunctionDeclaration(n) && n.name?.text === name);
  expect(list).toHaveLength(1); return list[0];
}
function variable(root: ts.Node, name: string) {
  const out = nodes(root, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === name) as ts.VariableDeclaration[];
  expect(out).toHaveLength(1); expect(out[0].initializer).toBeDefined(); return out[0].initializer!;
}
function compile(code: string, bindings: Record<string, any>) {
  const output = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React }, reportDiagnostics: true });
  expect((output.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error)).toEqual([]);
  return new Function(...Object.keys(bindings), output.outputText)(...Object.values(bindings));
}
function buildChild(root: URL, trpc: any) {
  const ast = source(FILE, root), child = fn(ast, 'ManutencaoSucessor53');
  return compile(child.getText(ast).replace(/^export\s+/, '') + '\nreturn ManutencaoSucessor53;', {
    React, useEffect: React.useEffect, useRef: React.useRef, useState: React.useState,
    trpc, ...protocol53, canonical51,
    Button: () => blocked('Button inesperado: fixture somente consulta sessão'), Input: () => blocked('Input inesperado'),
    read53: blocked, send53: blocked, close53: blocked,
    localStorage: poison(), navigator: poison(), crypto: poison(),
  });
}
/** Não altera os guards: captura AST das expressões reais e executa com React real.
 * A sessão/ficha parentais são snapshots válidas fixas (fora do recorte do mount53).
 * consultaPronta78(auth) contém o !auth.isFetching que revoga o filho na página real.
 */
function buildParent(trpc: any, RealChild: any, trace: any[]) {
  const ast = source(PAGE), hook = fn(ast, 'useLeituraHistorico78'), page = fn(ast, 'EmprestimoDetalhes');
  const consulta = fn(ast, 'consultaPronta78').getText(ast);
  const authCall = variable(hook, 'auth').getText(ast);
  const details = nodes(page, n => ts.isJsxSelfClosingElement(n) && n.tagName.getText(ast) === 'ManutencaoSucessor53') as ts.JsxSelfClosingElement[];
  expect(details).toHaveLength(1);
  let branch: ts.BinaryExpression | undefined;
  for (let n: ts.Node | undefined = details[0]; n && n !== page; n = n.parent) {
    if (ts.isBinaryExpression(n) && n.left.getText(ast) === "aba === 'detalhes'") branch = n;
  }
  expect(branch).toBeDefined();
  expect(authCall).toBe('trpc.auth.me.useQuery(undefined, { retry: false, refetchOnMount: false, refetchOnWindowFocus: true })');
  const declarations = ['parsedOwner', 'ownerId', 'authPronta'].map(name => `const ${name} = ${variable(hook, name).getText(ast)};`).join('\n');
  const dataGuard = variable(page, 'emprestimo').getText(ast);
  // A origem do gating deve ser exatamente a consulta real, não um guard de teste.
  expect(dataGuard).toBe('leitura78.pronta && consultaPronta78(ficha78) && propria78 && !leitura78.busy ? ficha78.data : undefined');
  const ready = { isError: false, error: null, isPending: false, isLoading: false, isFetching: false, isSuccess: true, status: 'success', fetchStatus: 'idle' };
  let openDetails!: () => void;
  function Mounted53(props: any) {
    React.useEffect(() => { trace.push({ event: 'child-mount' }); return () => { trace.push({ event: 'child-unmount' }); }; }, []);
    return React.createElement(RealChild, props);
  }
  const Parent = compile(`${consulta}\nfunction ConcentratedDetalhes88(){
    const [aba,setAba]=useState('etiqueta'); expose(()=>setAba('detalhes'));
    const auth=${authCall}; ${declarations}
    const leitura78={pronta:authPronta,busy:false};
    const ficha78={...ready,data:{id:31,ownerId:17,todasParcelas:[]}}; const propria78=true;
    const emprestimo=${dataGuard};
    useEffect(()=>{trace.push({event:'parent',fetching:auth.isFetching,ready:!!emprestimo,aba});},[auth.isFetching,!!emprestimo,aba]);
    if(!emprestimo)return React.createElement('p',null,'Carregando ficha do empréstimo...');
    return ${branch!.left.getText(ast)} && (${details[0].getText(ast)});
  }\nreturn ConcentratedDetalhes88;`, {
    React, useState: React.useState, useEffect: React.useEffect, trpc, int32_51, ready, trace,
    expose: (f: () => void) => { openDetails = f; }, ManutencaoSucessor53: Mounted53, atualizarFinanceiro: blocked,
  });
  return { Parent, open: () => openDetails() };
}
function memoryClient() {
  const operations: { path: string; type: string }[] = [];
  let releaseAuth: (() => void) | undefined;
  const client = createTRPCUntypedClient({ links: [() => ({ op }: any) => observable<any>(sink => {
    operations.push({ path: op.path, type: op.type });
    if (op.type !== 'query' || !['auth.me', 'sucessores53.sessao'].includes(op.path)) return blocked(op.path, op.type);
    if (op.path === 'auth.me') {
      const emit = () => { sink.next({ result: { data: { id: 17 } } }); sink.complete(); };
      if (operations.filter(x => x.path === 'auth.me').length === 1) emit();
      else releaseAuth = emit;
    }
    // Sessão53 fica pendente: scope undefined impede qualquer read de journal.
    return () => undefined;
  })] });
  return { client, operations, release: () => { expect(releaseAuth).toBeDefined(); releaseAuth!(); } };
}
async function drain() { for (let i = 0; i < 3; i++) { await Promise.resolve(); await new Promise<void>(resolve => setTimeout(resolve, 0)); } }
async function fixture(root: URL, verify: (h: any) => Promise<void>) {
  expect(React.version).toMatch(/^19\./);
  const dom = memoryDom88(); vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document);
  const trpc: any = createTRPCReact<any>();
  const qc = new QueryClient(), transport = memoryClient(), trace: any[] = [];
  const key = getQueryKey(trpc.auth.me, undefined, 'query');
  await qc.fetchQuery({ queryKey: key, queryFn: () => transport.client.query('auth.me') });
  expect(qc.getQueryCache().find({ queryKey: key, exact: true })!.isStaleByTime(0)).toBe(true);
  const Real53 = buildChild(root, trpc), { Parent, open } = buildParent(trpc, Real53, trace);
  const errors: unknown[] = [];
  const renderer = createRoot(dom.container as any, { onUncaughtError: e => { errors.push(e); }, onRecoverableError: e => { errors.push(e); } });
  try {
    await act(async () => { renderer.render(React.createElement(QueryClientProvider, { client: qc },
      React.createElement(trpc.Provider, { client: transport.client, queryClient: qc }, React.createElement(Parent)))); await drain(); });
    expect(transport.operations).toEqual([{ path: 'auth.me', type: 'query' }]);
    expect(trace.some(t => t.event === 'parent' && t.ready && !t.fetching && t.aba === 'etiqueta')).toBe(true);
    expect(trace.some(t => t.event === 'child-mount')).toBe(false);
    await act(async () => { open(); await drain(); });
    await act(async () => { await drain(); });
    await verify({ dom, qc, transport, trace, key });
    expect(errors).toEqual([]);
    expect(transport.operations.every(o => o.type === 'query')).toBe(true);
  } finally {
    await act(async () => { renderer.unmount(); await drain(); }); qc.clear();
  }
}

describe('loan88 — runtime concentrado React19/TanStack real, sem produção', () => {
  it('GREEN candidato: abrir Detalhes monta filho53 REAL sem refetch auth stale nem derrubar pai', async () => {
    await fixture(APP, async ({ dom, transport, trace }: any) => {
      expect(transport.operations.filter((o: any) => o.path === 'auth.me')).toHaveLength(1);
      expect(transport.operations.some((o: any) => o.path === 'sucessores53.sessao')).toBe(true);
      expect(trace.filter((t: any) => t.event === 'child-mount')).toHaveLength(1);
      expect(trace.filter((t: any) => t.event === 'child-unmount')).toHaveLength(0);
      expect(trace.some((t: any) => t.event === 'parent' && t.fetching)).toBe(false);
      expect(dom.container.textContent).toContain('Manutenção53 requer proveniência47 certificada');
    });
  });
  it('RED causal original: abrir Detalhes monta filho53 REAL, auth stale refaz leitura e regra do pai desmonta filho', async () => {
    await fixture(ORIGINAL, async ({ dom, transport, trace, qc, key }: any) => {
      expect(transport.operations.filter((o: any) => o.path === 'auth.me')).toHaveLength(2);
      expect(qc.getQueryCache().find({ queryKey: key, exact: true })!.state.fetchStatus).toBe('fetching');
      expect(trace.some((t: any) => t.event === 'child-mount')).toBe(true);
      expect(trace.some((t: any) => t.event === 'child-unmount')).toBe(true);
      expect(trace.some((t: any) => t.event === 'parent' && t.fetching && !t.ready && t.aba === 'detalhes')).toBe(true);
      expect(dom.container.textContent).toContain('Carregando ficha do empréstimo');
      // Não libera auth aqui: uma nova montagem original pode repetir o ciclo.
    });
  });
});
