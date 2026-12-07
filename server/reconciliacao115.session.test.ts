import React, { act, useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { createTRPCReact } from '@trpc/react-query';
import { initTRPC } from '@trpc/server';
import { observable } from '@trpc/server/observable';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryDom88 } from '../client/src/lib/loan88.memory-dom';

/** Infrastructure only, NOT E2E/browser/SQL or a mounted production form.
 * Adapted from dashboard108.session.test.ts: React19, ReactDOM, TanStack and
 * tRPC providers/hooks/observable are real. All three production wrappers are
 * extracted verbatim by AST, not rewritten. Only Formulario115 is a p/div probe
 * (owner + scope); transport is deliberately deferred and entirely in memory.
 */
const t = initTRPC.create();
const query = t.procedure.query(() => undefined);
const scopedQuery = t.procedure.input((input: unknown) => input).query(() => undefined as unknown);
const router = t.router({
  auth: t.router({ me: query }),
  reconciliacao115: t.router({ sessao: query, listar: scopedQuery, cotar: scopedQuery }),
});
const trpc = createTRPCReact<typeof router>();
const source = fs.readFileSync(new URL('../client/src/pages/ReconciliacaoVinculos115.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('ReconciliacaoVinculos115.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declarations = ['ReconciliacaoVinculos115', 'CachePrivado115', 'Sessao115'].map(name => {
  const node = ast.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name);
  if (!node) throw new Error(`Missing real declaration ${name}`);
  return node.getText(ast);
}).join('\n');
const transpiled = ts.transpileModule(declarations, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
}).outputText;

const scopeA = 'a'.repeat(64);
const scopeB = 'b'.repeat(64);
const paths = ['reconciliacao115.listar', 'reconciliacao115.cotar'];
type Request115 = {
  path: string; input: unknown; owner: number; unsubscribed: boolean;
  signal: AbortSignal | null | undefined; reply: (data: unknown) => void; fail: () => void;
};
let requests: Request115[];
let mounted: Array<{ owner: number; scope: string; client: QueryClient }>;
let transportOwner: number;
let outer: QueryClient;
let root: Root | undefined;
let host: ReturnType<typeof memoryDom88>;
let errors: ReturnType<typeof vi.spyOn>;
let warnings: ReturnType<typeof vi.spyOn>;

// Probe calls are intentionally small and include the actual scope contract.
// This is NOT a copy of the production form or proof of its financial behavior.
function ProbeFormulario115({ owner, scope }: { owner: number; scope: string }) {
  const client = useQueryClient();
  useEffect(() => { mounted.push({ owner, scope, client }); }, [owner, scope, client]);
  const list = trpc.reconciliacao115.listar.useQuery({ sessionScope: scope, offset: 0, limit: 25 });
  const quote = trpc.reconciliacao115.cotar.useQuery({ sessionScope: scope, contratoId: 7, contaId: 9 });
  return React.createElement('div', null, `owner=${owner};scope=${scope};`,
    ...[list, quote].map((q, i) => React.createElement('p', { key: i }, q.data === undefined ? 'pending' : JSON.stringify(q.data))));
}
function realComponents115() {
  const exports = {};
  vm.runInNewContext(transpiled, {
    exports, React, useEffect, useState, QueryClient, QueryClientProvider, trpc,
    Formulario115: ProbeFormulario115,
    Button: ({ children }: { children: React.ReactNode }) => React.createElement('div', null, children),
  }, { filename: 'ReconciliacaoVinculos115.real-session.vm.js' });
  return exports as { default: React.ComponentType };
}
const sleep = () => new Promise(resolve => setTimeout(resolve, 1));
async function flush115() {
  for (let i = 0; i < 5; i++) await act(async () => { await sleep(); });
}
function latest(path: string, owner = transportOwner) {
  const request = requests.filter(r => r.path === path && r.owner === owner).at(-1);
  if (!request) throw new Error(`No request ${path} for ${owner}`);
  return request;
}
async function reply115(request: Request115, data: unknown) {
  await act(async () => { request.reply(data); });
  await flush115();
}
async function mount115(owner: number, scope = scopeA) {
  transportOwner = owner;
  const client = trpc.createClient({ links: [() => ({ op }) => observable(observer => {
    const record: Request115 = {
      path: op.path, input: op.input, owner: transportOwner, unsubscribed: false, signal: op.signal,
      reply: data => { observer.next({ result: { data } }); observer.complete(); },
      fail: () => observer.error(new Error('SESSION115_LOCAL_FAILURE') as any),
    };
    requests.push(record);
    return () => { record.unsubscribed = true; };
  })] });
  const Page = realComponents115().default;
  root = createRoot(host.container as any);
  await act(async () => {
    root!.render(React.createElement(trpc.Provider, { client, queryClient: outer },
      React.createElement(QueryClientProvider, { client: outer }, React.createElement(Page))));
  });
  await flush115();
  expect(mounted).toHaveLength(0);
  expect(requests.map(r => r.path)).toEqual(['auth.me']);
  await reply115(latest('auth.me'), { id: owner, role: 'user' });
  expect(mounted).toHaveLength(0);
  expect(requests.map(r => r.path)).toEqual(['auth.me', 'reconciliacao115.sessao']);
  await reply115(latest('reconciliacao115.sessao'), { ownerId: owner, sessionScope: scope });
  expect(mounted).toHaveLength(1);
  expect(mounted[0].scope).toBe(scope);
  expect(requests.filter(r => paths.includes(r.path)).map(r => r.path).sort()).toEqual([...paths].sort());
}
async function beginAuthRefetch115(owner: number) {
  transportOwner = owner;
  let completion!: Promise<unknown>;
  await act(async () => { completion = outer.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('auth') }); });
  await flush115();
  expect(host.container.textContent).toContain('Confirmando a sessão da sua empresa');
  expect(host.container.textContent).not.toContain('owner=');
  return { completion };
}

beforeEach(() => {
  requests = []; mounted = []; transportOwner = 41;
  host = memoryDom88();
  vi.stubGlobal('window', host.window); vi.stubGlobal('document', host.document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  outer = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false } } });
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
  try {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    await outer.cancelQueries(); outer.clear();
    await flush115();
    expect(errors.mock.calls).toEqual([]);
    expect(warnings.mock.calls).toEqual([]);
  } finally { vi.restoreAllMocks(); vi.unstubAllGlobals(); }
});

describe('reconciliacao115 real wrappers: isolated session lifecycle, local transport only', () => {
  it('A → auth refetch → B destroys A cache, reauthorizes B and rejects late A replies', async () => {
    await mount115(41);
    const a = mounted[0].client;
    const old = requests.filter(r => paths.includes(r.path));
    await reply115(latest(paths[0], 41), { marker: 'A_VISIBLE115' });
    expect(host.container.textContent).toContain('A_VISIBLE115');
    const refetch = await beginAuthRefetch115(82);
    expect(a.getQueryCache().getAll()).toHaveLength(0);
    expect(old.filter(r => r.path === paths[1]).every(r => r.signal?.aborted)).toBe(true);
    await reply115(latest('auth.me', 82), { id: 82, role: 'user' });
    await refetch.completion;
    expect(mounted).toHaveLength(1);
    expect(host.container.textContent).toContain('Confirmando a sessão de reconciliação');
    await reply115(latest('reconciliacao115.sessao', 82), { ownerId: 82, sessionScope: scopeB });
    const b = mounted[1].client;
    expect(b).not.toBe(a); expect(b).not.toBe(outer);
    const fresh = requests.filter(r => r.owner === 82 && paths.includes(r.path));
    expect(fresh.map(r => r.path).sort()).toEqual([...paths].sort());
    expect(fresh.every(r => (r.input as any).sessionScope === scopeB)).toBe(true);
    for (const r of fresh) await reply115(r, { marker: 'B_FRESH115' });
    for (const r of old) await reply115(r, { marker: 'A_LATE115' });
    expect(host.container.textContent).toContain('owner=82');
    expect(host.container.textContent).toContain('B_FRESH115');
    expect(host.container.textContent).not.toMatch(/A_VISIBLE115|A_LATE115/);
    expect(JSON.stringify(b.getQueryCache().getAll().map(q => q.state.data))).not.toMatch(/A_VISIBLE115|A_LATE115/);
    expect(a.getQueryCache().getAll()).toHaveLength(0);
    expect(outer.getQueryCache().getAll().every(q => !JSON.stringify(q.queryKey).includes('reconciliacao115'))).toBe(true);
  });

  it('A → pending auth → A remounts even with the same owner/scope, never reuses ABA promises', async () => {
    await mount115(41);
    const first = mounted[0].client;
    const old = requests.filter(r => paths.includes(r.path));
    const refetch = await beginAuthRefetch115(41);
    expect(first.getQueryCache().getAll()).toHaveLength(0);
    expect(old.every(r => r.signal?.aborted)).toBe(true);
    await reply115(latest('auth.me', 41), { id: 41, role: 'user' });
    await refetch.completion;
    await reply115(latest('reconciliacao115.sessao', 41), { ownerId: 41, sessionScope: scopeA });
    expect(mounted).toHaveLength(2);
    const second = mounted[1].client;
    expect(second).not.toBe(first);
    for (const path of paths) expect(requests.filter(r => r.path === path)).toHaveLength(2);
    for (const r of old) await reply115(r, { marker: 'ABA_OLD115' });
    expect(host.container.textContent).not.toContain('ABA_OLD115');
    expect(second.getQueryCache().getAll().filter(q => paths.some(p => JSON.stringify(q.queryKey).includes(p.split('.')[1]))).every(q => q.state.data === undefined)).toBe(true);
    for (const path of paths) await reply115(latest(path, 41), { marker: 'ABA_NEW115' });
    expect(host.container.textContent).toContain('ABA_NEW115');
    expect(host.container.textContent).not.toContain('ABA_OLD115');
  });

  it('revalidation of sessionScope hides the form, refuses foreign owner/error and remounts only the new authorized scope', async () => {
    await mount115(41);
    const own = mounted[0].client;
    const old = requests.filter(r => paths.includes(r.path));
    const refetchSession = async () => {
      let completion!: Promise<unknown>;
      await act(async () => { completion = own.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('sessao') }); });
      await flush115();
      expect(host.container.textContent).not.toContain('owner=');
      return { completion };
    };
    const foreign = await refetchSession();
    expect(old.every(r => r.signal?.aborted)).toBe(true);
    await reply115(latest('reconciliacao115.sessao'), { ownerId: 82, sessionScope: scopeB });
    await foreign.completion;
    expect(mounted).toHaveLength(1);
    const failed = await refetchSession();
    await act(async () => { latest('reconciliacao115.sessao').fail(); });
    await failed.completion; await flush115();
    expect(host.container.textContent).toContain('Não foi possível confirmar a autorização para esta empresa.');
    expect(mounted).toHaveLength(1);
    const fresh = await refetchSession();
    await reply115(latest('reconciliacao115.sessao'), { ownerId: 41, sessionScope: scopeB });
    await fresh.completion;
    expect(mounted).toHaveLength(2);
    expect(mounted[1]).toEqual({ owner: 41, scope: scopeB, client: own });
    for (const r of old) await reply115(r, { marker: 'OLD_SCOPE115' });
    expect(host.container.textContent).not.toContain('OLD_SCOPE115');
    expect(own.getQueryCache().getAll().every(q => !JSON.stringify(q.queryKey).includes(scopeA))).toBe(true);
    for (const path of paths) await reply115(latest(path), { marker: 'NEW_SCOPE115' });
    expect(host.container.textContent).toContain('NEW_SCOPE115');
  });

  it('root cleanup cancels pending real operations and clears private session/list/quote cache, including late replies', async () => {
    await mount115(41);
    const own = mounted[0].client;
    const pending = requests.filter(r => paths.includes(r.path));
    expect(own.getQueryCache().getAll()).toHaveLength(paths.length + 1);
    await act(async () => { root!.unmount(); }); root = undefined;
    await flush115();
    expect(pending.every(r => r.signal?.aborted)).toBe(true);
    expect(own.getQueryCache().getAll()).toHaveLength(0);
    for (const r of pending) await reply115(r, { marker: 'AFTER_UNMOUNT115' });
    expect(own.getQueryCache().getAll()).toHaveLength(0);
    expect(host.container.textContent).toBe('');
  });
});
