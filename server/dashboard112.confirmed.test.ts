import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';
import ts from 'typescript';
import * as icons from 'lucide-react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  states: {} as Record<string, any>,
  calls: [] as Array<{ name: string; input: unknown; options: unknown }>,
  mutate: vi.fn(), navigate: vi.fn(), observations: vi.fn(),
}));
vi.mock('../client/src/lib/trpc', () => {
  const query = (name: string) => ({ useQuery: (input: unknown, options: unknown) => {
    m.calls.push({ name, input, options }); return m.states[name];
  } });
  return { trpc: {
    auth: { me: query('auth') }, useUtils: () => ({ client: {} }),
    Provider: ({ children }: any) => children,
    dashboard: Object.fromEntries(['perfilSegura108', 'carteiraSegura108', 'resumoCaixa', 'fluxoMensal', 'tendenciaJuros', 'scoreNegocio'].map(n => [n, query(n)])),
    whatsapp: { relatorioDiario: { useMutation: () => ({ mutate: m.mutate, isPending: false }) } },
  } };
});
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt' } }) }));
vi.mock('wouter', () => ({ useLocation: () => ['/dashboard', m.navigate] }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../client/src/components/ObservacaoDisponibilidade109', () => ({
  ObservacaoConsultas109: () => { m.observations(); return React.createElement('aside', { 'data-observador109': true }); },
  ObservacaoDisponibilidade109: ({ tipo }: any) => React.createElement('aside', { 'data-observacao109': tipo }),
}));
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => React.createElement('div', null, children),
  AreaChart: () => React.createElement('span', null, 'FLOW112'),
  BarChart: () => React.createElement('span', null, 'TREND112'),
  Area: () => null, Bar: () => null, XAxis: () => null, YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null,
}));

import Dashboard108, { DashboardConteudo108 } from '../client/src/pages/Dashboard108';
import { trpc } from '../client/src/lib/trpc';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '../client/src/components/ui/card';
import { Button } from '../client/src/components/ui/button';
import { ObservacaoConsultas109, ObservacaoDisponibilidade109 } from '../client/src/components/ObservacaoDisponibilidade109';
import * as charts from 'recharts';
import { formatarMoeda } from '../shared/finance';
import { saudeCarteiraDashboard } from '../shared/dashboardPortfolio';

/** No HTTP/SQL/browser. SSR uses the ACTUAL production import, not copied rules.
 * Legacy oracle is read from the immutable local Git object, never from ROOT.
 * AST also compares the exact query calls, guards and event handlers to that object.
 * Observation UI is a bound stub on BOTH sides; layout-parent observer is out of scope.
 * These tests are authored for the parent runner; no claim of execution in patch112.
 */
const BASE = 'c76a898b43c5ab9e4b58aa466a14e64a5dccf53b';
const file = 'client/src/pages/Dashboard108.tsx';
const source = readFileSync(new URL('../client/src/pages/Dashboard108.tsx', import.meta.url), 'utf8');
const baseline = execFileSync('git', ['show', `${BASE}:${file}`], { cwd: new URL('..', import.meta.url), encoding: 'utf8', maxBuffer: 1024 * 1024 });
const parse = (text: string) => ts.createSourceFile('Dashboard108.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const ast = parse(source), old = parse(baseline);
function nodes(root: ts.Node, matches: (n: ts.Node) => boolean): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (n: ts.Node) => { if (matches(n)) found.push(n); ts.forEachChild(n, visit); };
  visit(root); return found;
}
const textNodes = (a: ts.SourceFile, match: (n: ts.Node) => boolean) => nodes(a, match).map(n => n.getText(a));
const declaration = (a: ts.SourceFile, name: string) => {
  const found = nodes(a, n => ts.isVariableDeclaration(n) && n.name.getText(a) === name);
  if (found.length !== 1) throw new Error(`Expected exactly one real declaration: ${name}`);
  return found[0].getText(a);
};
function baselineComponent(): React.ComponentType {
  const realDeclarations = old.statements.filter(ts.isFunctionDeclaration).map(n => n.getText(old)).join('\n');
  const compiled = ts.transpileModule(realDeclarations, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React,
  } }).outputText;
  const exports: Record<string, any> = {};
  // Every lexical dependency of the real declarations is bound explicitly.
  // In particular, the old observation harness's provider binding is not assumed.
  const context = createContext({
    exports, React, useEffect, useState, QueryClient, QueryClientProvider,
    trpc, useTranslation, useLocation, toast, formatarMoeda, saudeCarteiraDashboard,
    Card, CardContent, CardHeader, CardTitle, Button,
    ObservacaoConsultas109, ObservacaoDisponibilidade109, ...icons, ...charts,
  });
  new Script(compiled, { filename: 'dashboard112.immutable-baseline.js' }).runInContext(context);
  if (typeof exports.default !== 'function') throw new Error('Missing actual baseline component');
  return exports.default;
}
const Legacy = baselineComponent();
const metrics = { totalReceber: 100, totalInadimplente: 25, qtdInadimplentes: 1, jurosPendentes: 2, qtdVenceHoje: 1, valorVenceHoje: 75 };
const state = (data: any) => ({ data, isPending: false, isLoading: false, isFetching: false, isError: false, refetch: vi.fn() });
function reset(role: unknown) {
  m.calls = []; m.mutate.mockReset(); m.navigate.mockReset(); m.observations.mockReset();
  m.states = {
    auth: state({ id: 41, role }), perfilSegura108: state({ userId: 41, perfil: 'gestor' }),
    carteiraSegura108: state({ version: 'dashboard_carteira108_v1', userId: 41, dataReferencia: '2026-12-03',
      coverage: { scopedContracts: 184, validatedContracts: 1, unavailableContracts: 183, complete: false },
      kpis: { ...metrics },
      parcelasHoje: [{ id: 1, contratoId: 1, clienteNome: 'VALIDADO112', numeroParcela: 1, totalParcelas: 1, valorOriginal: '987654.32', valorAtualizado: 75, dataVencimento: '2026-12-03' }],
      parcelasAtrasadas: [], atencao: { venceSemana: { qtd: 1, valor: 75 }, atrasados30: { qtd: 0, valor: 0 } },
    }),
    resumoCaixa: state({ saldoTotal: 4321, capitalCirculacao: 500, recebidoHoje: 20, contratosAtivos: 2 }),
    fluxoMensal: state([{ dia: 'Qui', valor: 0 }]), tendenciaJuros: state([{ mes: 'Dez', valor: 0 }]),
    scoreNegocio: state({ score: 87, taxaRecebimento: 80, inadimplencia: 20, totalRecebido: 222, denominador: 333, dataReferencia: '2026-12-03', base: 'SCORE112' }),
  };
}
const render = (component: React.ComponentType = Dashboard108) => renderToStaticMarkup(React.createElement(component));
const complete = () => { m.states.carteiraSegura108.data.coverage = { scopedContracts: 1, validatedContracts: 1, unavailableContracts: 0, complete: true }; };
const flagNames = ['isFetching', 'isPending', 'isLoading', 'isError'] as const;
const noUnconfirmed = (html: string) => {
  for (const label of ['Indisponível', 'Não confirmado', 'Caixa validado necessário', 'Score não confirmado', 'Carregando score', '100% validado', 'Tudo reconsultado']) expect(html).not.toContain(label);
};
beforeEach(() => { vi.stubGlobal('React', React); reset('user'); });
afterEach(() => vi.unstubAllGlobals());

describe('112 AST: production contracts unchanged', () => {
  it('queries/mutations, inputs and options are byte-identical and in the same order', () => {
    const calls = (a: ts.SourceFile) => textNodes(a, n => ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ['useQuery', 'useMutation'].includes(n.expression.name.text));
    expect(calls(ast)).toEqual(calls(old));
    expect(calls(ast)).toHaveLength(8);
  });
  it('all financial/readiness declarations before JSX remain byte-identical', () => {
    const content = old.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'DashboardConteudo108') as ts.FunctionDeclaration;
    const names = nodes(content.body!, ts.isVariableDeclaration).filter(n => n.pos < content.body!.statements.find(ts.isReturnStatement)!.pos)
      .map(n => (n as ts.VariableDeclaration).name.getText(old));
    for (const name of names) expect(declaration(ast, name), name).toBe(declaration(old, name));
  });
  it('every original click handler/disabled expression is preserved, including readiness guards', () => {
    const attr = (a: ts.SourceFile, name: string) => textNodes(a, n => ts.isJsxAttribute(n) && n.name.getText(a) === name);
    for (const name of ['onClick', 'disabled']) {
      const before = attr(old, name), after = attr(ast, name);
      for (const expression of new Set(before)) expect(after.filter(v => v === expression).length).toBeGreaterThanOrEqual(before.filter(v => v === expression).length);
    }
  });
  it('session hooks/private-cache teardown and JSX provider settings are unchanged', () => {
    const lifecycle = (a: ts.SourceFile) => textNodes(a, n => ts.isCallExpression(n) && ['useState', 'useEffect'].includes(n.expression.getText(a)));
    expect(lifecycle(ast)).toEqual(lifecycle(old));
    expect(source).toContain('key={owner} owner={owner} somenteConfirmados112={auth.data?.role === \'user\'}');
    expect(source).toContain('somenteConfirmados112 = false');
    expect(source).toContain('<trpc.Provider client={client} queryClient={queryClient} abortOnUnmount>');
  });
});

describe('112 actual production SSR: role-scoped, independent confirmed sources', () => {
  it('user/gestor sees short truthful coverage including 183 existing pending records, partial subtotal and validated list', () => {
    const html = render(); noUnconfirmed(html);
    expect(html).toContain('Exibindo apenas informações confirmadas');
    expect(html).toContain('1 contratos com valores incluídos neste resumo'); expect(html).toContain('183 fora dos valores deste resumo'); expect(html).toContain('184 detectados');
    expect(html).toContain('href="/emprestimos"'); expect(html).toContain('Subtotais — contratos validados somente');
    expect(html).toContain('Não representam toda a carteira'); expect(html).toContain('VALIDADO112');
    expect(html).toContain('4.321,00'); expect(html).toContain('500,00');
    expect(html).not.toContain('dashboard.toReceive2'); expect(html).not.toContain('dashboard.portfolioHealth'); expect(html).not.toContain('SCORE112');
    expect(html).not.toContain('Consulta parcial:'); expect(m.observations).not.toHaveBeenCalled(); expect(m.mutate).not.toHaveBeenCalled();
  });
  it('complete portfolio and valid Caixa retain original global health, KPIs and score guards', () => {
    complete(); const html = render(); noUnconfirmed(html);
    for (const v of ['dashboard.toReceive2', 'dashboard.portfolioHealth', '25.0%', 'SCORE112', 'FLOW112', 'TREND112']) expect(html).toContain(v);
    expect(html).not.toContain('Subtotais');
  });
  it.each(flagNames)('portfolio %s hides stale portfolio only, keeping independent Caixa and cash charts', flag => {
    m.states.carteiraSegura108[flag] = true; const html = render(); noUnconfirmed(html);
    for (const v of ['VALIDADO112', 'Subtotais', 'SCORE112', 'dashboard.toReceive2', 'dashboard.portfolioHealth']) expect(html).not.toContain(v);
    for (const v of ['4.321,00', '500,00', 'FLOW112', 'TREND112']) expect(html).toContain(v);
    expect(html).toContain('Contagens de contratos ainda não confirmadas');
  });
  it.each(flagNames)('Caixa %s hides all its cache and dependent globals, not validated portfolio/subtotals', flag => {
    m.states.resumoCaixa[flag] = true; const html = render(); noUnconfirmed(html);
    for (const v of ['4.321,00', '500,00', 'dashboard.balance', 'dashboard.dailySummary', 'FLOW112', 'TREND112', 'SCORE112']) expect(html).not.toContain(v);
    expect(html).toContain('VALIDADO112'); expect(html).toContain('Subtotais');
    for (const name of ['fluxoMensal', 'tendenciaJuros', 'scoreNegocio']) expect((m.calls.find(c => c.name === name)!.options as any).enabled).toBe(false);
  });
  it.each(flagNames)('complete portfolio + Caixa %s still cannot publish global portfolio totals', flag => {
    complete(); m.states.resumoCaixa[flag] = true; const html = render(); noUnconfirmed(html);
    for (const v of ['dashboard.toReceive2', 'dashboard.portfolioHealth', 'SCORE112']) expect(html).not.toContain(v);
    expect(html).toContain('VALIDADO112');
  });
  it.each(flagNames)('auth %s never mounts a financial query, including with cached user role', flag => {
    m.states.auth[flag] = true; const html = render();
    expect(m.calls.map(c => c.name)).toEqual(['auth']); expect(html).not.toContain('VALIDADO112'); expect(html).not.toContain('4.321,00');
  });
  it.each(flagNames)('unconfirmed profile %s never gains gestor rights through the user presentation flag', flag => {
    m.states.perfilSegura108[flag] = true; const html = render(); noUnconfirmed(html);
    expect(html).toContain('VALIDADO112'); expect(html).not.toContain('4.321,00'); expect(html).toContain('Reconsultar perfil');
    for (const name of ['resumoCaixa', 'fluxoMensal', 'tendenciaJuros', 'scoreNegocio']) expect((m.calls.find(c => c.name === name)!.options as any).enabled).toBe(false);
  });
  it('koletor remains koletor even with actual role user and complete portfolio', () => {
    complete(); m.states.perfilSegura108.data.perfil = 'koletor'; const html = render();
    for (const v of ['4.321,00', 'Subtotais', 'SCORE112', 'FLOW112']) expect(html).not.toContain(v);
    expect(html).toContain('dashboard.koletorBanner'); expect(html).toContain('VALIDADO112');
  });
  it('foreign owner cannot leak a name, subtotal or cached coverage', () => {
    m.states.carteiraSegura108.data.userId = 99; const html = render(); noUnconfirmed(html);
    expect(html).not.toContain('VALIDADO112'); expect(html).not.toContain('184 detectados'); expect(html).not.toContain('Subtotais'); expect(html).toContain('4.321,00');
  });
  it('genuine numeric zeros remain visible, while missing/null/nonfinite Caixa fields do not become zero', () => {
    m.states.resumoCaixa.data = { saldoTotal: 0, capitalCirculacao: 0, recebidoHoje: 0, contratosAtivos: 0 };
    const zero = render(); noUnconfirmed(zero);
    for (const v of ['dashboard.balance', 'dashboard.capital', 'dashboard.activeContracts2', '0,00']) expect(zero).toContain(v);
    for (const absent of [undefined, null, NaN, Infinity]) {
      m.states.resumoCaixa.data = { saldoTotal: absent, capitalCirculacao: absent, recebidoHoje: absent, contratosAtivos: absent };
      const html = render(); noUnconfirmed(html);
      for (const v of ['dashboard.balance', 'dashboard.capital', 'dashboard.activeContracts2', 'dashboard.dailySummary']) expect(html).not.toContain(v);
    }
  });
  it('capital and active-count fields have independent availability without inventing a subtitle', () => {
    delete m.states.resumoCaixa.data.contratosAtivos;
    let html = render(); expect(html).toContain('dashboard.capital'); expect(html).not.toContain('dashboard.activeContracts'); noUnconfirmed(html);
    m.states.resumoCaixa.data = { contratosAtivos: 0 }; html = render();
    expect(html).toContain('dashboard.activeContracts2'); expect(html).not.toContain('dashboard.capital'); noUnconfirmed(html);
  });
  it('missing individual global KPI or subtotal fields are omitted, not formatted as zero', () => {
    for (const value of [undefined, null, NaN]) {
      reset('user'); m.states.carteiraSegura108.data.kpis.totalReceber = value;
      expect(render()).not.toContain('A receber (validados somente):');
      complete(); m.states.carteiraSegura108.data.kpis = { ...metrics, jurosPendentes: value, qtdVenceHoje: value, valorVenceHoje: value, qtdInadimplentes: value };
      const html = render(); noUnconfirmed(html); expect(html).not.toContain('dashboard.interest'); expect(html).not.toContain('dashboard.dueToday</div>');
    }
  });
  it('zero validated among 183 detected is not presented as an empty or fully validated portfolio', () => {
    Object.assign(m.states.carteiraSegura108.data, { coverage: { scopedContracts: 183, validatedContracts: 0, unavailableContracts: 183, complete: false }, kpis: null, atencao: null, parcelasHoje: [], parcelasAtrasadas: [] });
    const html = render(); noUnconfirmed(html); expect(html).toContain('0 contratos com valores incluídos neste resumo'); expect(html).toContain('183 fora dos valores deste resumo');
    expect(html).toContain('pode haver pendências nos registros indisponíveis'); expect(html).not.toContain('Sem valores em aberto'); expect(html).not.toContain('dashboard.dueThisWeek'); expect(html).toContain('4.321,00');
  });
  it('confirmed empty account retains genuine zero and empty-list semantics', () => {
    Object.assign(m.states.carteiraSegura108.data, { coverage: { scopedContracts: 0, validatedContracts: 0, unavailableContracts: 0, complete: true }, kpis: Object.fromEntries(Object.keys(metrics).map(k => [k, 0])), parcelasHoje: [], parcelasAtrasadas: [], atencao: { venceSemana: { qtd: 0, valor: 0 }, atrasados30: { qtd: 0, valor: 0 } } });
    m.states.resumoCaixa.data = { saldoTotal: 0, capitalCirculacao: 0, recebidoHoje: 0, contratosAtivos: 0 };
    const html = render(); noUnconfirmed(html); expect(html).toContain('0 fora dos valores deste resumo'); expect(html).toContain('Sem valores em aberto na carteira.'); expect(html).toContain('Nenhuma parcela vencendo nesta data na seleção validada.'); expect(html).toContain('0,00');
  });
  it.each(flagNames)('failed/pending flow %s is hidden independently of successful trend and cash', flag => {
    m.states.fluxoMensal[flag] = true; if (flag === 'isPending') m.states.fluxoMensal.data = undefined; const html = render(); noUnconfirmed(html);
    expect(html).not.toContain('FLOW112'); expect(html).not.toContain('dashboard.cashFlowWeek'); expect(html).toContain('TREND112'); expect(html).toContain('4.321,00');
  });
  it.each(flagNames)('failed/pending trend %s is hidden independently of successful flow and cash', flag => {
    m.states.tendenciaJuros[flag] = true; if (flag === 'isPending') m.states.tendenciaJuros.data = undefined; const html = render(); noUnconfirmed(html);
    expect(html).not.toContain('TREND112'); expect(html).not.toContain('dashboard.receivingTrend'); expect(html).toContain('FLOW112'); expect(html).toContain('4.321,00');
  });
  it.each([null, undefined])('missing whole Caixa/portfolio responses %s never publish zero or stale coverage', data => {
    m.states.resumoCaixa.data = data; m.states.carteiraSegura108.data = data;
    const html = render(); noUnconfirmed(html);
    for (const v of ['4.321,00', 'VALIDADO112', '184 detectados', 'dashboard.balance', 'dashboard.toReceive2', 'Subtotais', 'FLOW112', 'TREND112', 'SCORE112', 'Sem valores em aberto']) expect(html).not.toContain(v);
    expect(html).toContain('Contagens de contratos ainda não confirmadas'); expect(html).toContain('href="/emprestimos"'); expect(html).toContain('common.newContract');
  });
  it('empty/missing/invalid series are hidden, but actual zero-valued points draw normally', () => {
    for (const data of [undefined, [], [{ dia: 'X', mes: 'X', valor: null }], [{ dia: 'X', mes: 'X', valor: NaN }]]) {
      m.states.fluxoMensal.data = data; m.states.tendenciaJuros.data = data; const html = render();
      expect(html).not.toContain('FLOW112'); expect(html).not.toContain('TREND112'); noUnconfirmed(html);
    }
    m.states.fluxoMensal.data = [{ dia: 'X', valor: 0 }]; expect(render()).toContain('FLOW112');
  });
  it.each(flagNames)('score %s hides only unconfirmed score card', flag => {
    complete(); m.states.scoreNegocio[flag] = true; if (flag === 'isPending') m.states.scoreNegocio.data = undefined; const html = render(); noUnconfirmed(html);
    expect(html).not.toContain('dashboard.businessScore'); expect(html).not.toContain('SCORE112'); expect(html).toContain('dashboard.portfolioHealth'); expect(html).toContain('FLOW112');
  });
  it('score zero and confirmed null-base remain honest, while missing score fields omit the card', () => {
    complete(); m.states.scoreNegocio.data.score = 0; expect(render()).toContain('SCORE112');
    m.states.scoreNegocio.data.score = null; expect(render()).toContain('leitura vazia confirmada');
    delete m.states.scoreNegocio.data.score; const html = render(); expect(html).not.toContain('dashboard.businessScore'); noUnconfirmed(html);
  });
  it('normal navigation/cadastros and bounded validated lists remain present', () => {
    const html = render();
    for (const v of ['common.newContract', 'dashboard.clients2', 'dashboard.loans', 'dashboard.cashbox', 'dashboard.viewAll', 'Até 5 parcelas exibidas por lista', '75,00']) expect(html).toContain(v);
    expect(html).not.toContain('987.654,32'); expect(m.mutate).not.toHaveBeenCalled();
  });
});

describe('112 legacy ADM/default branch: byte-equivalent SSR to immutable production baseline', () => {
  for (const role of ['admin', undefined, 'ADMIN', 'unknown']) {
    it.each(['partial', 'full', 'portfolio-error', 'cash-error', 'cash-pending', 'profile-error', 'empty'])(`role=${String(role)} %s has identical HTML and query inputs/options`, scenario => {
      reset(role);
      if (scenario === 'full') complete();
      if (scenario === 'portfolio-error') m.states.carteiraSegura108.isError = true;
      if (scenario === 'cash-error') m.states.resumoCaixa.isError = true;
      if (scenario === 'cash-pending') m.states.resumoCaixa.isFetching = true;
      if (scenario === 'profile-error') m.states.perfilSegura108.isError = true;
      if (scenario === 'empty') {
        complete(); Object.assign(m.states.carteiraSegura108.data, { parcelasHoje: [], parcelasAtrasadas: [], kpis: Object.fromEntries(Object.keys(metrics).map(k => [k, 0])) });
      }
      const currentHtml = render(); const currentCalls = [...m.calls]; m.calls = [];
      const baselineHtml = render(Legacy);
      expect(currentHtml).toBe(baselineHtml); expect(m.calls).toEqual(currentCalls);
      expect(currentHtml).not.toContain('Exibindo apenas informações confirmadas');
    });
  }
  it('legacy content export defaults to the original presentation instead of inferring role from gestor', () => {
    const html = renderToStaticMarkup(React.createElement(DashboardConteudo108, { owner: 41 }));
    expect(html).toContain('Indisponível'); expect(html).toContain('Consulta parcial:'); expect(html).not.toContain('Exibindo apenas informações confirmadas');
  });
});
