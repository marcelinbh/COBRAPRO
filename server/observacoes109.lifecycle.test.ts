import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider, QueryObserver, onlineManager } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryDom88 } from '../client/src/lib/loan88.memory-dom';
import { PRAZO_OBSERVACAO109_MS, textosObservacao109 } from '../client/src/lib/observacoesDisponibilidade109';
import { ContextoObservacoes109, ObservacaoConsultas109, ObservacaoDisponibilidade109 } from '../client/src/components/ObservacaoDisponibilidade109';

// PREPARADO, NÃO EXECUTADO. Componente inteiro, React19/ReactDOM/TanStack reais.
// Host88: elementos/texto/atributos somente; não prova navegador, CSS, Layout ou auth.
// Único module mock: tradução defaultValue. Transporte deferred local, sem rede.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, options: { defaultValue: string }) => options.defaultValue }),
}));
let root: Root | undefined;
let host: ReturnType<typeof memoryDom88>;
let clients: QueryClient[];
let stops: Array<() => void>;
let priorOnline: boolean;
let errors: ReturnType<typeof vi.spyOn>, warnings: ReturnType<typeof vi.spyOn>;
function client109() {
  const c = new QueryClient({ defaultOptions: { queries: {
    retry: false, gcTime: Infinity, staleTime: Infinity, refetchOnWindowFocus: false,
  } } });
  clients.push(c); return c;
}
function observed109(c: QueryClient, path: string, enabled = true) {
  const requests: Array<{ signal: AbortSignal; resolve: (data: unknown) => void; reject: (error: Error) => void }> = [];
  const queryFn = vi.fn(({ signal }: { signal: AbortSignal }) => new Promise<unknown>((resolve, reject) => {
    requests.push({ signal, resolve, reject });
  }));
  const observer = new QueryObserver(c, { queryKey: [[path], { type: 'query' }], queryFn, enabled });
  const stop = observer.subscribe(() => {}); stops.push(stop);
  return { query: observer.getCurrentQuery(), observer, stop, requests, queryFn };
}
async function render109(c: QueryClient, key = '41:/caixa', enabled = true, manual = false) {
  root ??= createRoot(host.container as any);
  await act(async () => { root!.render(React.createElement(QueryClientProvider, { client: c },
    React.createElement(ContextoObservacoes109.Provider, { value: enabled },
      React.createElement(React.Fragment, null,
        React.createElement(ObservacaoConsultas109, { key }),
        manual ? React.createElement(ObservacaoDisponibilidade109, { tipo: 'consulta' }) : null)))); });
}
async function tick109(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}
function note109(tipo: 'consulta' | 'espera') {
  const aside = host.container.firstChild;
  expect(aside?.nodeName).toBe('ASIDE');
  expect(aside?.getAttribute('role')).toBe('note');
  expect(aside?.getAttribute('data-observacao109')).toBe(tipo);
  expect(aside?.getAttribute('aria-label')).toBe(textosObservacao109[tipo].titulo);
  expect(aside?.childNodes.map(n => n.nodeName)).toEqual(['P', 'P', 'P']);
  for (const text of Object.values(textosObservacao109[tipo])) expect(host.container.textContent).toContain(text);
  expect(host.container.textContent).not.toMatch(/PRIVATE109|BACKEND109/);
}
function empty109() { expect(host.container.childNodes).toHaveLength(0); expect(host.container.textContent).toBe(''); }
const privateError109 = () => new Error('BACKEND109 owner=41 token=PRIVATE109');
beforeEach(() => {
  clients = []; stops = []; root = undefined; priorOnline = onlineManager.isOnline();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  host = memoryDom88();
  vi.stubGlobal('window', host.window); vi.stubGlobal('document', host.document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  errors = vi.spyOn(console, 'error'); warnings = vi.spyOn(console, 'warn');
});
afterEach(async () => {
  try {
    await act(async () => {
      root?.unmount(); root = undefined; stops.forEach(stop => stop());
      await Promise.all(clients.map(c => c.cancelQueries())); clients.forEach(c => c.clear());
      onlineManager.setOnline(priorOnline);
    });
    await tick109(0);
    expect(errors.mock.calls).toEqual([]); expect(warnings.mock.calls).toEqual([]);
  } finally { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); }
});

describe('observacoes109 — lifecycle real, cache passivo e escopo de apresentação', () => {
  it('cache vazio → erro ativo → reconsulta existente → recovery, sem criar query/fetch adicional ou expor erro privado', async () => {
    const c = client109(); await render109(c); empty109();
    expect(c.getQueryCache().getAll()).toHaveLength(0);
    let q!: ReturnType<typeof observed109>;
    await act(async () => { q = observed109(c, 'caixa'); });
    expect(q.query.isActive()).toBe(true); expect(q.query.getObserversCount()).toBe(1);
    await act(async () => { q.requests[0].reject(privateError109()); });
    note109('consulta'); expect(q.query.state.fetchStatus).toBe('idle');
    await render109(c); expect(q.queryFn).toHaveBeenCalledTimes(1);
    let recovery!: ReturnType<typeof q.observer.refetch>;
    await act(async () => { recovery = q.observer.refetch(); }); empty109();
    await act(async () => { q.requests[1].resolve({ secret: 'PRIVATE109', saldo: 7 }); await recovery; });
    empty109(); await tick109(PRAZO_OBSERVACAO109_MS);
    expect(q.query.state.status).toBe('success'); expect(q.queryFn).toHaveBeenCalledTimes(2);
    expect(c.getQueryCache().getAll()).toEqual([q.query]); expect(q.query.getObserversCount()).toBe(1);
  });

  it('revoga erro ao ficar inativa e ignora observada desabilitada e auth, inclusive após 30s', async () => {
    const c = client109(), inactive = observed109(c, 'caixa'); await render109(c);
    await act(async () => { inactive.requests[0].reject(privateError109()); }); note109('consulta');
    await act(async () => { inactive.stop(); }); empty109();
    let disabled!: ReturnType<typeof observed109>, auth!: ReturnType<typeof observed109>;
    await act(async () => {
      disabled = observed109(c, 'relatorios'); disabled.requests[0].reject(privateError109());
    }); note109('consulta');
    await act(async () => {
      disabled.observer.setOptions({ ...disabled.observer.options, enabled: false });
      auth = observed109(c, 'auth'); auth.requests[0].reject(privateError109());
    });
    expect(inactive.query.getObserversCount()).toBe(0); expect(inactive.query.state.status).toBe('error');
    expect(disabled.query.getObserversCount()).toBe(1); expect(disabled.query.isActive()).toBe(false);
    expect(auth.query.isActive()).toBe(true); expect(auth.query.state.status).toBe('error');
    await tick109(PRAZO_OBSERVACAO109_MS + 1); empty109();
    expect(disabled.queryFn).toHaveBeenCalledTimes(1); expect(inactive.queryFn).toHaveBeenCalledTimes(1);
    expect(auth.queryFn).toHaveBeenCalledTimes(1); expect(c.getQueryCache().getAll()).toHaveLength(3);
  });

  it('pending fetching: limite de 30s, recovery limpa espera e unmount cancela só timer/subscrição', async () => {
    const c = client109(), q = observed109(c, 'clientes');
    const baseline = vi.getTimerCount(); await render109(c); empty109();
    expect(q.query.state.fetchStatus).toBe('fetching'); expect(vi.getTimerCount()).toBe(baseline + 1);
    await tick109(PRAZO_OBSERVACAO109_MS - 1); empty109(); await tick109(1); note109('espera');
    await act(async () => { q.requests[0].resolve({ secret: 'PRIVATE109' }); }); empty109();
    expect(vi.getTimerCount()).toBe(baseline);
    let pending!: ReturnType<typeof observed109>;
    await act(async () => { pending = observed109(c, 'parcelas'); });
    expect(vi.getTimerCount()).toBe(baseline + 1);
    await act(async () => { root!.unmount(); root = undefined; });
    expect(vi.getTimerCount()).toBe(baseline); expect(c.getQueryCache().hasListeners()).toBe(false);
    expect(pending.requests[0].signal.aborted).toBe(false); expect(pending.query.getObserversCount()).toBe(1);
    await tick109(PRAZO_OBSERVACAO109_MS + 1); empty109();
    expect(pending.queryFn).toHaveBeenCalledTimes(1); expect(c.getQueryCache().getAll()).toEqual([q.query, pending.query]);
  });

  it('pending paused real também espera; retomar online não gera fetch extra e recovery remove aviso', async () => {
    onlineManager.setOnline(false);
    const c = client109(), q = observed109(c, 'parcelas'); await render109(c);
    expect(q.query.state.fetchStatus).toBe('paused'); expect(q.queryFn).not.toHaveBeenCalled();
    await tick109(PRAZO_OBSERVACAO109_MS - 1); empty109(); await tick109(1); note109('espera');
    await act(async () => { onlineManager.setOnline(true); });
    expect(q.query.state.fetchStatus).toBe('fetching'); expect(q.queryFn).toHaveBeenCalledTimes(1);
    await act(async () => { q.requests[0].resolve({ secret: 'PRIVATE109' }); }); empty109();
    expect(vi.getTimerCount()).toBe(0); expect(c.getQueryCache().getAll()).toEqual([q.query]);
  });

  it('cache A → B revoga assinatura/erro A; troca de key owner/rota reinicia 30s sem vazamento tardio', async () => {
    const a = client109(), qa = observed109(a, 'caixa');
    await act(async () => { qa.requests[0].reject(privateError109()); }); await render109(a); note109('consulta');
    const b = client109(), qb = observed109(b, 'caixa');
    await render109(b); empty109();
    expect(a.getQueryCache().hasListeners()).toBe(false); expect(b.getQueryCache().hasListeners()).toBe(true);
    await tick109(PRAZO_OBSERVACAO109_MS - 1); empty109();
    await render109(b, '82:/relatorios'); await tick109(1); empty109();
    await act(async () => { void qa.observer.refetch(); });
    await act(async () => { qa.requests[1].reject(privateError109()); }); empty109();
    await tick109(PRAZO_OBSERVACAO109_MS - 1); note109('espera');
    await act(async () => { qb.requests[0].resolve({ secret: 'PRIVATE109', owner: 82 }); }); empty109();
    expect(b.getQueryCache().getAll()).toEqual([qb.query]); expect(qb.query.state.data).toEqual({ secret: 'PRIVATE109', owner: 82 });
    expect(qa.query.state.status).toBe('error'); expect(qa.queryFn).toHaveBeenCalledTimes(2);
    expect(qb.queryFn).toHaveBeenCalledTimes(1); expect(qb.query.getObserversCount()).toBe(1);
  });

  it('ContextoObservacoes109=false omite ambos avisos sem assinatura, observer, timer ou fetch adicional', async () => {
    const c = client109(), failed = observed109(c, 'caixa'), pending = observed109(c, 'clientes');
    await act(async () => { failed.requests[0].reject(privateError109()); });
    const subscribe = vi.spyOn(c.getQueryCache(), 'subscribe'); const baseline = vi.getTimerCount();
    await render109(c, '41:/admin', false, true); empty109();
    expect(failed.query.isActive()).toBe(true); expect(failed.query.state.status).toBe('error');
    expect(subscribe).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(baseline);
    await tick109(PRAZO_OBSERVACAO109_MS + 1); empty109();
    await render109(c, '41:/admin', true); note109('consulta');
    expect(subscribe).toHaveBeenCalledTimes(1); expect(vi.getTimerCount()).toBe(baseline + 1);
    await render109(c, '41:/admin', false, true); empty109();
    expect(c.getQueryCache().hasListeners()).toBe(false); expect(vi.getTimerCount()).toBe(baseline);
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(c.getQueryCache().getAll()).toEqual([failed.query, pending.query]);
    for (const q of [failed, pending]) { expect(q.query.getObserversCount()).toBe(1); expect(q.queryFn).toHaveBeenCalledTimes(1); }
  });
});
