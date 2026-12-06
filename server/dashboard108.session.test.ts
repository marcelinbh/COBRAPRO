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

/** Runtime infrastructure test, NOT full Dashboard UI/browser/SQL coverage.
 * Only the child is a p/div probe. Wrapper and session declarations are copied
 * verbatim by AST from production, then TSX-transpiled, never reimplemented.
 * React19, ReactDOM, TanStack5, tRPC11 hooks/providers/observable are real.
 * The transport is deliberately deferred and local; no HTTP, secrets or DB.
 */
const t = initTRPC.create();
const query = t.procedure.query(() => undefined);
const router = t.router({
  auth: t.router({ me: query }),
  dashboard: t.router({
    perfilSegura108: query, carteiraSegura108: query, resumoCaixa: query,
    fluxoMensal: query, tendenciaJuros: query, scoreNegocio: query,
  }),
});
const trpc = createTRPCReact<typeof router>();
const source = fs.readFileSync(new URL('../client/src/pages/Dashboard108.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('Dashboard108.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declarations = ['Dashboard108', 'DashboardSessao108'].map(name => {
  const node = ast.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name);
  if (!node) throw new Error(`Missing real declaration ${name}`);
  return node.getText(ast);
}).join('\n');
const transpiled = ts.transpileModule(declarations, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
}).outputText;

type Request108 = {
  path: string; owner: number; unsubscribed: boolean; signal: AbortSignal | null | undefined;
  reply: (data: unknown) => void; fail: () => void;
};
let requests: Request108[];
let mounted: Array<{ owner: number; client: QueryClient }>;
let transportOwner: number;
let outer: QueryClient;
let root: Root | undefined;
let host: ReturnType<typeof memoryDom88>;
let errors: ReturnType<typeof vi.spyOn>;
let warnings: ReturnType<typeof vi.spyOn>;

// These probes test session infrastructure, not production profile gating.
// They intentionally use owner-independent keys, as the real auxiliary reads do.
function ChildProbe108({ owner }: { owner: number }) {
  const client = useQueryClient();
  useEffect(() => { mounted.push({ owner, client }); }, [owner, client]);
  const profile = trpc.dashboard.perfilSegura108.useQuery();
  const portfolio = trpc.dashboard.carteiraSegura108.useQuery();
  const cash = trpc.dashboard.resumoCaixa.useQuery();
  const flow = trpc.dashboard.fluxoMensal.useQuery();
  const trend = trpc.dashboard.tendenciaJuros.useQuery();
  const score = trpc.dashboard.scoreNegocio.useQuery();
  return React.createElement('div', null, `owner=${owner};`,
    ...[profile, portfolio, cash, flow, trend, score].map((q, i) =>
      React.createElement('p', { key: i }, q.data === undefined ? 'pending' : JSON.stringify(q.data))));
}
function realComponents108() {
  const exports = {};
  vm.runInNewContext(transpiled, {
    exports, React, useEffect, useState, QueryClient, QueryClientProvider, trpc,
    DashboardConteudo108: ChildProbe108,
    ObservacaoDisponibilidade109: () => null,
    ObservacaoConsultas109: () => null,
    Button: ({ children }: { children: React.ReactNode }) => React.createElement('div', null, children),
  }, { filename: 'Dashboard108.real-session.vm.js' });
  return exports as { default: React.ComponentType };
}
const financialPaths = ['perfilSegura108', 'carteiraSegura108', 'resumoCaixa', 'fluxoMensal', 'tendenciaJuros', 'scoreNegocio']
  .map(p => `dashboard.${p}`);
const sleep = () => new Promise(resolve => setTimeout(resolve, 1));
async function flush108() {
  for (let i = 0; i < 5; i++) await act(async () => { await sleep(); });
}
function latest(path: string, owner = transportOwner) {
  const request = requests.filter(r => r.path === path && r.owner === owner).at(-1);
  if (!request) throw new Error(`No request ${path} for ${owner}`);
  return request;
}
async function reply108(request: Request108, data: unknown) {
  await act(async () => { request.reply(data); });
  await flush108();
}
function fixture108(path: string, owner: number, marker: string) {
  if (path.endsWith('perfilSegura108')) return { userId: owner, perfil: 'gestor', marker };
  if (path.endsWith('carteiraSegura108')) return {
    version: 'dashboard_carteira108_v1', userId: owner, dataReferencia: '2026-12-03',
    coverage: { scopedContracts: 0, validatedContracts: 0, unavailableContracts: 0, complete: true },
    kpis: { totalReceber: 0, totalInadimplente: 0, qtdInadimplentes: 0, jurosPendentes: 0, qtdVenceHoje: 0, valorVenceHoje: 0 },
    parcelasHoje: [], parcelasAtrasadas: [], atencao: { venceSemana: { qtd: 0, valor: 0 }, atrasados30: { qtd: 0, valor: 0 } }, marker,
  };
  if (path.endsWith('resumoCaixa')) return { saldoTotal: owner, capitalCirculacao: 0, recebidoHoje: 0, contratosAtivos: 0, marker };
  if (path.endsWith('scoreNegocio')) return { score: 80, taxaRecebimento: 80, inadimplencia: 0, totalRecebido: 0, denominador: 0, dataReferencia: '2026-12-03', base: marker };
  return [{ mes: marker, receitas: owner, despesas: 0 }];
}
async function mount108(owner: number) {
  transportOwner = owner;
  const client = trpc.createClient({ links: [() => ({ op }) => observable(observer => {
    const record: Request108 = {
      path: op.path, owner: transportOwner, unsubscribed: false, signal: op.signal,
      reply: data => { observer.next({ result: { data } }); observer.complete(); },
      fail: () => observer.error(new Error('SESSION108_AUTH_FAILURE') as any),
    };
    requests.push(record);
    return () => { record.unsubscribed = true; };
  })] });
  const Dashboard = realComponents108().default;
  root = createRoot(host.container as any);
  await act(async () => {
    root!.render(React.createElement(trpc.Provider, { client, queryClient: outer },
      React.createElement(QueryClientProvider, { client: outer }, React.createElement(Dashboard))));
  });
  await flush108();
  expect(mounted).toHaveLength(0);
  expect(requests.map(r => r.path)).toEqual(['auth.me']);
  await reply108(latest('auth.me'), { id: owner });
  expect(mounted).toHaveLength(1);
  expect(requests.filter(r => r.owner === owner && r.path !== 'auth.me').map(r => r.path).sort()).toEqual([...financialPaths].sort());
}
async function beginAuthRefetch108(owner: number, expectedStatus = 'Confirmando a sessão') {
  transportOwner = owner;
  let completion!: Promise<unknown>;
  await act(async () => {
    completion = outer.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('auth') });
  });
  await flush108();
  expect(host.container.textContent).toContain(expectedStatus);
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
    await flush108();
    expect(errors.mock.calls).toEqual([]);
    expect(warnings.mock.calls).toEqual([]);
  } finally { vi.restoreAllMocks(); vi.unstubAllGlobals(); }
});

describe('Dashboard108 real session lifecycle: React19 + TanStack5 + tRPC11', () => {
  it('A pending auxiliaries → auth refetch unmount → B makes fresh requests, rejects late A/cache leakage', async () => {
    await mount108(41);
    const a = mounted[0].client;
    const old = requests.filter(r => r.path !== 'auth.me');
    // Keep auxiliary reads pending while one A response is already visible.
    await reply108(latest('dashboard.carteiraSegura108', 41), fixture108('dashboard.carteiraSegura108', 41, 'A_VISIBLE108'));
    expect(host.container.textContent).toContain('A_VISIBLE108');
    const refetch = await beginAuthRefetch108(82);
    expect(a.getQueryCache().getAll()).toHaveLength(0);
    // The hostile local link ignores abort, like an already-in-flight reply.
    // Cancellation is observed at the actual tRPC operation signal, not faked.
    expect(old.filter(r => r.path !== 'dashboard.carteiraSegura108').every(r => r.signal?.aborted)).toBe(true);
    await reply108(latest('auth.me', 82), { id: 82 });
    await refetch.completion;
    const b = mounted[1].client;
    expect(b).not.toBe(a); expect(b).not.toBe(outer);
    const fresh = requests.filter(r => r.owner === 82 && r.path !== 'auth.me');
    expect(fresh.map(r => r.path).sort()).toEqual([...financialPaths].sort());
    expect(b.getQueryCache().getAll().every(q => q.state.data === undefined)).toBe(true);
    for (const r of fresh) await reply108(r, fixture108(r.path, 82, 'B_FRESH108'));
    for (const r of old) await reply108(r, fixture108(r.path, 41, 'A_LATE108'));
    expect(host.container.textContent).toContain('owner=82');
    expect(host.container.textContent).toContain('B_FRESH108');
    expect(host.container.textContent).not.toMatch(/A_VISIBLE108|A_LATE108/);
    expect(JSON.stringify(b.getQueryCache().getAll().map(q => q.state.data))).not.toMatch(/A_VISIBLE108|A_LATE108/);
    expect(a.getQueryCache().getAll()).toHaveLength(0);
    expect(outer.getQueryCache().getAll().every(q => !JSON.stringify(q.queryKey).includes('dashboard'))).toBe(true);
  });

  it('A → pending auth → A is a new mount/client, never an ABA reuse of the old promise', async () => {
    await mount108(41);
    const first = mounted[0].client;
    const old = requests.filter(r => r.path !== 'auth.me');
    const refetch = await beginAuthRefetch108(41);
    expect(first.getQueryCache().getAll()).toHaveLength(0);
    await reply108(latest('auth.me', 41), { id: 41 });
    await refetch.completion;
    expect(mounted).toHaveLength(2);
    const second = mounted[1].client;
    expect(second).not.toBe(first);
    for (const path of financialPaths) expect(requests.filter(r => r.path === path)).toHaveLength(2);
    for (const r of old) await reply108(r, fixture108(r.path, 41, 'ABA_OLD108'));
    expect(host.container.textContent).not.toContain('ABA_OLD108');
    expect(second.getQueryCache().getAll().every(q => q.state.data === undefined)).toBe(true);
    for (const path of financialPaths) await reply108(latest(path, 41), fixture108(path, 41, 'ABA_NEW108'));
    expect(host.container.textContent).toContain('ABA_NEW108');
    expect(host.container.textContent).not.toContain('ABA_OLD108');
  });

  it('final root unmount cancels all pending observers and clears its private cache', async () => {
    await mount108(41);
    const own = mounted[0].client;
    const pending = requests.filter(r => r.path !== 'auth.me');
    expect(own.getQueryCache().getAll()).toHaveLength(financialPaths.length);
    await act(async () => { root!.unmount(); }); root = undefined;
    await flush108();
    expect(pending.every(r => r.signal?.aborted)).toBe(true);
    expect(own.getQueryCache().getAll()).toHaveLength(0);
    for (const r of pending) await reply108(r, fixture108(r.path, 41, 'AFTER_UNMOUNT108'));
    expect(own.getQueryCache().getAll()).toHaveLength(0);
    expect(host.container.textContent).toBe('');
  });

  it('auth error with cached A revokes the child; later invalid owner never remounts finance', async () => {
    await mount108(41);
    const own = mounted[0].client;
    const refetch = await beginAuthRefetch108(41);
    await act(async () => { latest('auth.me').fail(); });
    await refetch.completion; await flush108();
    expect(host.container.textContent).toContain('Não foi possível confirmar a sessão; dados financeiros permanecem ocultos. Reconsulte a sessão.');
    expect(host.container.textContent).not.toContain('owner=');
    expect(own.getQueryCache().getAll()).toHaveLength(0);
    const count = requests.filter(r => r.path !== 'auth.me').length;
    const retry = await beginAuthRefetch108(41, 'Não foi possível confirmar a sessão; dados financeiros permanecem ocultos. Reconsulte a sessão.');
    await reply108(latest('auth.me'), { id: 0 }); await retry.completion;
    expect(mounted).toHaveLength(1);
    expect(requests.filter(r => r.path !== 'auth.me')).toHaveLength(count);
  });
});
