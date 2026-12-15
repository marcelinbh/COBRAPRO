import React from 'react';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ts from 'typescript';

const m = vi.hoisted(() => ({
  language: 'pt', states: {} as Record<string, any>,
  calls: [] as Array<{ name: string; input: unknown; options: any }>,
  mutate: vi.fn(), navigate: vi.fn(), mutationHooks: 0,
}));
vi.mock('../client/src/lib/trpc', () => {
  const query = (name: string) => ({ useQuery: (input: unknown, options: any) => {
    m.calls.push({ name, input, options }); return m.states[name];
  } });
  return { trpc: {
    auth: { me: query('auth') }, useUtils: () => ({ client: {} }),
    Provider: ({ children }: any) => children,
    dashboard: Object.fromEntries(['perfilSegura108', 'carteiraSegura108', 'resumoCaixa', 'fluxoMensal', 'tendenciaJuros', 'scoreNegocio'].map(n => [n, query(n)])),
    whatsapp: { relatorioDiario: { useMutation: () => {
      m.mutationHooks++; return { mutate: m.mutate, isPending: false };
    } } },
  } };
});
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: m.language } }) }));
vi.mock('wouter', () => ({ useLocation: () => ['/dashboard', m.navigate] }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../client/src/components/ObservacaoDisponibilidade109', () => ({
  ObservacaoConsultas109: () => React.createElement('aside', { 'data-observador109': true }),
  ObservacaoDisponibilidade109: ({ tipo }: any) => React.createElement('aside', { 'data-observacao109': tipo }),
}));
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => React.createElement('div', null, children),
  AreaChart: () => React.createElement('span', null, 'FLOW142'),
  BarChart: () => React.createElement('span', null, 'TREND142'),
  Area: () => null, Bar: () => null, XAxis: () => null, YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null,
}));

import Dashboard108 from '../client/src/pages/Dashboard108';
import { LeituraDashboard142 } from '../client/src/components/LeituraDashboard142';
import {
  formatarReferencia142, referenciaValida142, resumirLeituraDashboard142,
  type FontesLeituraDashboard142, type LeituraDashboard142Dados,
} from '../client/src/lib/leituraDashboard142';

/** Teste escrito para os gates do parent, não executado na autoria142.
 * SSR importa Dashboard108 e o apresentador REAIS. Só as fronteiras já existentes
 * são stubs locais; não há HTTP, banco, navegador, Git, recuperação ou escrita.
 * A inversa é comparada ao SHA256 pinned6d7f, sem acessar ROOT nem oracle antigo.
 */
const imports142 = 'import { LeituraDashboard142 } from "@/components/LeituraDashboard142";\n' +
  'import { resumirLeituraDashboard142 } from "@/lib/leituraDashboard142";\n';
const insertion142 = String.raw`      {somenteConfirmados112 && gestor && <LeituraDashboard142
        idioma={/^es(?:[-_]|$)/i.test(i18n.language) ? 'es' : 'pt'}
        leitura={resumirLeituraDashboard142({
          owner,
          carteiraEmConferencia: carteiraLoading,
          carteiraFalhou,
          carteira: carteira ? {
            version: carteira.version,
            userId: carteira.userId,
            dataReferencia: carteira.dataReferencia,
            coverage: { complete: carteira.coverage.complete },
          } : undefined,
          caixaEmConferencia: caixaLoading,
          caixaFalhou,
          caixaConfirmado: !!caixa,
        })}
      />}

`;
const read = (relative: string) => readFileSync(new URL(relative, import.meta.url), 'utf8');
const source = read('../client/src/pages/Dashboard108.tsx');
const presenterSource = read('../client/src/components/LeituraDashboard142.tsx');
const helperSource = read('../client/src/lib/leituraDashboard142.ts');
const state = (data: any) => ({ data, isPending: false, isLoading: false, isFetching: false, isError: false, refetch: vi.fn() });
const metrics = { totalReceber: 100, totalInadimplente: 25, qtdInadimplentes: 1, jurosPendentes: 2, qtdVenceHoje: 1, valorVenceHoje: 75 };
function reset() {
  m.language = 'pt'; m.calls = []; m.mutate.mockReset(); m.navigate.mockReset(); m.mutationHooks = 0;
  m.states = {
    auth: state({ id: 41, role: 'user' }), perfilSegura108: state({ userId: 41, perfil: 'gestor' }),
    carteiraSegura108: state({ version: 'dashboard_carteira108_v1', userId: 41, dataReferencia: '2026-12-03',
      coverage: { scopedContracts: 1, validatedContracts: 1, unavailableContracts: 0, complete: true },
      kpis: { ...metrics }, parcelasHoje: [{ id: 1, contratoId: 1, clienteNome: 'VALIDADO142', numeroParcela: 1, totalParcelas: 1, valorOriginal: '987654.32', valorAtualizado: 75, dataVencimento: '2026-12-03' }],
      parcelasAtrasadas: [], atencao: { venceSemana: { qtd: 1, valor: 75 }, atrasados30: { qtd: 0, valor: 0 } },
    }),
    resumoCaixa: state({ saldoTotal: 4321, capitalCirculacao: 500, recebidoHoje: 20, contratosAtivos: 2 }),
    fluxoMensal: state([]), tendenciaJuros: state([]),
    scoreNegocio: state({ score: 87, taxaRecebimento: 80, inadimplencia: 20, totalRecebido: 222, denominador: 333, dataReferencia: '2026-12-03', base: 'SCORE142' }),
  };
}
const render = () => renderToStaticMarkup(React.createElement(Dashboard108));
const statusLine = (html: string) => html.match(/<div role="status" aria-label="Estado (?:da leitura do|de la lectura del) Dashboard"[^>]*>.*?<\/div>/)?.[0] ?? '';
function baseSources(): FontesLeituraDashboard142 {
  return { owner: 41, carteiraEmConferencia: false, carteiraFalhou: false,
    carteira: { version: 'dashboard_carteira108_v1', userId: 41, dataReferencia: '2026-12-03', coverage: { complete: true } },
    caixaEmConferencia: false, caixaFalhou: false, caixaConfirmado: true };
}
const present = (leitura: LeituraDashboard142Dados, idioma: 'pt' | 'es' = 'pt') =>
  renderToStaticMarkup(React.createElement(LeituraDashboard142, { leitura, idioma }));
const flags = ['isFetching', 'isLoading', 'isPending', 'isError'] as const;
beforeEach(() => { vi.stubGlobal('React', React); reset(); });
afterEach(() => {
  expect(m.mutate).not.toHaveBeenCalled(); expect(m.navigate).not.toHaveBeenCalled();
  for (const s of Object.values(m.states)) expect(s.refetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

describe('142 integridade de apresentação: inversa exacta e ausência de nova operação', () => {
  it('remover somente os dois imports e a inserção restaura todos os 48346 bytes pinned da base6d7f', () => {
    expect(source.split(imports142)).toHaveLength(2); expect(source.split(insertion142)).toHaveLength(2);
    const inverse = source.replace(imports142, '').replace(insertion142, '');
    expect(Buffer.byteLength(inverse)).toBe(48346);
    expect(createHash('sha256').update(inverse).digest('hex')).toBe('367ec66e23cfefebe6ad2f2d06807a6b70e0b05924225cc9aa58bcd813cf2328');
    expect(statSync(new URL('../client/src/pages/Dashboard108.tsx', import.meta.url)).mode & 0o777).toBe(0o644);
    // Isto cobre integralmente auth, cache privado, readers, opções, cálculos,
    // JSX antigo, links, handlers e disabled, não só um subconjunto de asserts.
  });
  it('apresentador/helper não possuem hooks, IO, relógio, ação, auth ou import de fonte financeira', () => {
    const ast = ts.createSourceFile('presenter.tsx', presenterSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const imports = ast.statements.filter(ts.isImportDeclaration).map(n => (n.moduleSpecifier as ts.StringLiteral).text);
    expect(imports).toEqual(['react', '@/lib/leituraDashboard142']);
    const helperAst = ts.createSourceFile('helper.ts', helperSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    expect(helperAst.statements.filter(ts.isImportDeclaration)).toHaveLength(0);
    const forbidden = /\b(?:useEffect|useState|useQuery|useMutation|useTranslation|fetch|XMLHttpRequest|localStorage|sessionStorage|window|document|navigator|setTimeout|setInterval|Date|DateTimeFormat|trpc|supabase|process)\b/;
    for (const text of [presenterSource, helperSource]) expect(text).not.toMatch(forbidden);
    expect(presenterSource).not.toMatch(/onClick|onChange|href=|<button|<a\s|<input/);
    expect(source).toContain('{somenteConfirmados112 && gestor && <LeituraDashboard142');
  });
});

describe('142 helper puro: fonte atual, escopo e data civil ISO registrada', () => {
  it('completa e parcial têm referência; Caixa é sempre independente, sem valores/contagens', () => {
    const fontes = baseSources(), before = JSON.stringify(fontes);
    expect(resumirLeituraDashboard142(fontes)).toEqual({ carteira: { estado: 'completa', dataReferencia: '2026-12-03' }, caixa: 'confirmado' });
    expect(JSON.stringify(fontes)).toBe(before);
    expect(resumirLeituraDashboard142({ ...fontes, carteira: { ...fontes.carteira!, coverage: { complete: false } }, caixaConfirmado: false })).toEqual({ carteira: { estado: 'parcial', dataReferencia: '2026-12-03' }, caixa: 'indisponivel' });
  });
  it.each([undefined, null])('carteira ausente %s não vira vazia nem usa data do Caixa', carteira => {
    expect(resumirLeituraDashboard142({ ...baseSources(), carteira })).toEqual({ carteira: { estado: 'indisponivel' }, caixa: 'confirmado' });
  });
  it('owner errado/versão inválida/cobertura não booleana não publicam referência', () => {
    const fontes = baseSources();
    for (const carteira of [
      { ...fontes.carteira!, userId: 99 }, { ...fontes.carteira!, version: 'outra' },
      { ...fontes.carteira!, coverage: { complete: 'true' } }, { ...fontes.carteira!, coverage: null },
    ]) expect(resumirLeituraDashboard142({ ...fontes, carteira } as any).carteira).toEqual({ estado: 'indisponivel' });
    for (const owner of [0, -1, 2.2, 2147483648, NaN]) expect(resumirLeituraDashboard142({ ...fontes, owner }).carteira).toEqual({ estado: 'indisponivel' });
  });
  it('refetch com resposta antiga e erro de leitura nunca retêm referência cached', () => {
    const fontes = baseSources();
    expect(resumirLeituraDashboard142({ ...fontes, carteiraEmConferencia: true, carteiraFalhou: true, caixaEmConferencia: true, caixaFalhou: true })).toEqual({ carteira: { estado: 'em_conferencia' }, caixa: 'em_conferencia' });
    expect(resumirLeituraDashboard142({ ...fontes, carteiraFalhou: true, caixaFalhou: true })).toEqual({ carteira: { estado: 'indisponivel' }, caixa: 'indisponivel' });
  });
  it.each(['2026-12-03', '2024-02-29', '2000-02-29', '1900-02-28', '0001-01-01'])('ISO válida %s preserva dia, sem conversão de fuso ou relógio', data => {
    expect(referenciaValida142(data)).toBe(true);
    if (!referenciaValida142(data)) throw new Error('Referência do teste inválida');
    expect(formatarReferencia142(data)).toBe(`${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`);
    expect(resumirLeituraDashboard142({ ...baseSources(), carteira: { ...baseSources().carteira!, dataReferencia: data } }).carteira).toEqual({ estado: 'completa', dataReferencia: data });
  });
  it.each(['', '2026-02-29', '1900-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-12-00', '0000-01-01', '2026-2-03', '03/12/2026', '2026-12-03T00:00:00Z', '2026-12-03T12:00:00-03:00', '2026-12-03 ', '2026-12-03\n', null, undefined, 0, new Date('2026-12-03')])('referência inválida %s não é inventada ou normalizada', data => {
    expect(referenciaValida142(data)).toBe(false);
    const result = resumirLeituraDashboard142({ ...baseSources(), carteira: { ...baseSources().carteira!, dataReferencia: data } } as any);
    expect(result.carteira).toEqual({ estado: 'indisponivel' }); expect(result.caixa).toBe('confirmado');
  });
});

describe('142 apresentador real SSR: compacto, acessível, PT/ES, sem totais/links/ações', () => {
  it.each(['pt', 'es'] as const)('renderiza todos os estados de leitura em %s, não saúde da empresa', idioma => {
    for (const estado of ['completa', 'parcial', 'em_conferencia', 'indisponivel'] as const) {
      const result = resumirLeituraDashboard142({ ...baseSources(), carteiraEmConferencia: estado === 'em_conferencia', carteiraFalhou: estado === 'indisponivel', carteira: { ...baseSources().carteira!, coverage: { complete: estado !== 'parcial' } } });
      const html = present(result, idioma);
      expect(html).toContain('role="status"'); expect(html).toContain(idioma === 'pt' ? 'aria-label="Estado da leitura do Dashboard"' : 'aria-label="Estado de la lectura del Dashboard"');
      expect(html).toContain('flex-wrap'); expect(html).toContain('min-w-0'); expect(html).toContain('break-words'); expect(html).toContain('text-xs');
      expect(html).not.toMatch(/nowrap|truncate|text-\[9px\]|min-w-\[/);
      expect(html).not.toMatch(/R\$|100%|score|sistema normal|sistema operativo|totais financeiros|<a\b|<button\b|href=|contratos detectados|empréstimos/);
      if (estado === 'completa' || estado === 'parcial') {
        expect(html).toMatch(/<time (?:dateTime|datetime)="2026-12-03">03\/12\/2026<\/time>/);
        expect(html).toContain(idioma === 'pt' ? '(Brasília)' : '(Brasilia)');
      } else expect(html).not.toContain('<time');
    }
  });
  it.each(['pt', 'es'] as const)('Caixa independente em %s não é confirmado só por carteira completa', idioma => {
    const fontes = baseSources();
    expect(present(resumirLeituraDashboard142(fontes), idioma)).toContain(idioma === 'pt' ? 'Caixa: confirmado' : 'Caja: confirmada');
    expect(present(resumirLeituraDashboard142({ ...fontes, caixaEmConferencia: true }), idioma)).toContain(idioma === 'pt' ? 'Caixa: em conferência' : 'Caja: en revisión');
    expect(present(resumirLeituraDashboard142({ ...fontes, caixaFalhou: true }), idioma)).toContain(idioma === 'pt' ? 'Caixa: indisponível' : 'Caja: no disponible');
  });
});

describe('142 Dashboard108 real SSR: somente gestor confirmado, estados atuais e guards preservados', () => {
  it('linha após cabeçalho e antes dos avisos112; completa não repete contagens existentes', () => {
    const html = render(), line = statusLine(html);
    expect(line).toContain('Carteira: completa'); expect(line).toContain('Caixa: confirmado'); expect(line).toContain('03/12/2026');
    expect(html.indexOf(line)).toBeGreaterThan(html.indexOf('<h1'));
    expect(html.indexOf(line)).toBeLessThan(html.indexOf('Exibindo apenas informações confirmadas'));
    expect(line).not.toMatch(/1 contratos|0 fora|100|4321|SCORE142|VALIDADO142|R\$/);
    expect(html.match(/aria-label="Estado da leitura do Dashboard"/g)).toHaveLength(1);
    expect(html).toContain('SCORE142'); expect(html).toContain('href="/emprestimos"'); expect(html).toContain('common.newContract');
    expect(m.calls.map(c => c.name)).toEqual(['auth', 'perfilSegura108', 'carteiraSegura108', 'resumoCaixa', 'fluxoMensal', 'tendenciaJuros', 'scoreNegocio']);
    expect(m.mutationHooks).toBe(1);
    expect(m.calls.find(c => c.name === 'carteiraSegura108')!.options).toEqual({ retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', refetchOnWindowFocus: false });
  });
  it('vazia confirmada com zeros verdadeiros permanece completa, não erro/ausência', () => {
    Object.assign(m.states.carteiraSegura108.data, { coverage: { scopedContracts: 0, validatedContracts: 0, unavailableContracts: 0, complete: true }, kpis: Object.fromEntries(Object.keys(metrics).map(k => [k, 0])), parcelasHoje: [], atencao: { venceSemana: { qtd: 0, valor: 0 }, atrasados30: { qtd: 0, valor: 0 } } });
    m.states.resumoCaixa.data = { saldoTotal: 0, capitalCirculacao: 0, recebidoHoje: 0, contratosAtivos: 0 };
    const html = render(); expect(statusLine(html)).toContain('Carteira: completa'); expect(statusLine(html)).toContain('Caixa: confirmado');
    expect(html).toContain('0,00'); expect(html).toContain('Sem valores em aberto na carteira.'); expect(html).toContain('0 fora dos valores deste resumo');
  });
  it('parcial mantém avisos, contagens e subtotal; não libera KPI global/score nem relaxa gráficos', () => {
    m.states.carteiraSegura108.data.coverage = { scopedContracts: 184, validatedContracts: 1, unavailableContracts: 183, complete: false };
    const html = render(), line = statusLine(html);
    expect(line).toContain('Carteira: parcial'); expect(line).toContain('03/12/2026'); expect(line).toContain('Caixa: confirmado'); expect(line).not.toMatch(/184|183|contratos/);
    expect(html).toContain('184 detectados'); expect(html).toContain('183 fora dos valores deste resumo'); expect(html).toContain('Subtotais'); expect(html).toContain('VALIDADO142');
    expect(html).not.toContain('dashboard.toReceive2'); expect(html).not.toContain('dashboard.portfolioHealth'); expect(html).not.toContain('SCORE142');
    expect(m.calls.find(c => c.name === 'scoreNegocio')!.options.enabled).toBe(false);
    // Gráficos do Caixa conservam o guard108 já existente, não recebem licença142.
    expect(m.calls.find(c => c.name === 'fluxoMensal')!.options.enabled).toBe(true);
    expect(html).not.toContain('FLOW142'); expect(html).not.toContain('TREND142');
  });
  it.each(flags)('carteira %s oculta data/coverage antiga e preserva Caixa independente', flag => {
    m.states.carteiraSegura108[flag] = true;
    const html = render(), line = statusLine(html);
    expect(line).toContain(flag === 'isError' ? 'Carteira: indisponível' : 'Carteira: em conferência');
    expect(line).not.toContain('03/12/2026'); expect(line).not.toContain('<time'); expect(line).not.toContain('completa'); expect(line).toContain('Caixa: confirmado');
    expect(html).not.toContain('VALIDADO142'); expect(html).not.toContain('SCORE142'); expect(html).not.toContain('dashboard.toReceive2');
  });
  it.each([undefined, null, 'owner-errado'])('carteira %s é indisponível, sem referência/coverage antiga', scenario => {
    if (scenario === 'owner-errado') m.states.carteiraSegura108.data.userId = 99;
    else m.states.carteiraSegura108.data = scenario;
    const html = render(), line = statusLine(html);
    expect(line).toContain('Carteira: indisponível'); expect(line).not.toContain('<time'); expect(line).toContain('Caixa: confirmado');
    expect(html).not.toContain('VALIDADO142'); expect(html).not.toContain('SCORE142');
  });
  it.each(flags)('Caixa %s não contamina referência da carteira nem confirma totais pelo complete', flag => {
    m.states.resumoCaixa[flag] = true;
    const html = render(), line = statusLine(html);
    expect(line).toContain('Carteira: completa'); expect(line).toContain('03/12/2026');
    expect(line).toContain(flag === 'isError' ? 'Caixa: indisponível' : 'Caixa: em conferência');
    expect(html).not.toContain('4.321,00'); expect(html).not.toContain('SCORE142'); expect(html).not.toContain('dashboard.toReceive2');
    for (const name of ['fluxoMensal', 'tendenciaJuros', 'scoreNegocio']) expect(m.calls.find(c => c.name === name)!.options.enabled).toBe(false);
  });
  it.each([null, undefined])('Caixa ausente %s deixa completa/data independente, sem afirmar confirmado', data => {
    m.states.resumoCaixa.data = data;
    const html = render(), line = statusLine(html);
    expect(line).toContain('Carteira: completa'); expect(line).toContain('03/12/2026'); expect(line).toContain('Caixa: indisponível');
    expect(html).not.toContain('dashboard.toReceive2'); expect(html).not.toContain('SCORE142');
  });
  it('complete sem KPI não faz a linha alegar totais financeiros confirmados', () => {
    m.states.carteiraSegura108.data.kpis = null;
    const html = render(); expect(statusLine(html)).toContain('Carteira: completa'); expect(statusLine(html)).not.toContain('totais');
    expect(html).not.toContain('dashboard.toReceive2'); expect(html).not.toContain('dashboard.portfolioHealth');
  });
  it.each(['2026-02-29', '2026-04-31', '', '2026-12-03T00:00:00Z'])('data inválida %s jamais aparece como referência142', data => {
    m.states.carteiraSegura108.data.dataReferencia = data;
    const line = statusLine(render()); expect(line).toContain('Carteira: indisponível'); expect(line).not.toContain('<time'); expect(line).toContain('Caixa: confirmado');
  });
  it.each(['es', 'es-ES', 'es-MX', 'ES', 'es_AR'])('idioma %s da integração entrega linha espanhola', language => {
    m.language = language; const line = statusLine(render());
    expect(line).toContain('Lectura'); expect(line).toContain('Cartera: completa'); expect(line).toContain('Caja: confirmada'); expect(line).toContain('Referencia de la cartera'); expect(line).not.toContain('Carteira:');
  });
  it.each([null, undefined, { userId: 99, perfil: 'gestor' }, { userId: 41, perfil: 'koletor' }, { userId: 41, perfil: 'outro' }])('perfil não gestor/ausente/mismatch %j nunca monta linha nova nem globais', data => {
    m.states.perfilSegura108.data = data;
    const html = render(); expect(statusLine(html)).toBe(''); expect(html).not.toContain('4.321,00');
    for (const name of ['resumoCaixa', 'fluxoMensal', 'tendenciaJuros', 'scoreNegocio']) expect(m.calls.find(c => c.name === name)!.options.enabled).toBe(false);
  });
  it.each(flags)('perfil %s não usa perfil gestor cached para montar linha', flag => {
    m.states.perfilSegura108[flag] = true;
    expect(statusLine(render())).toBe(''); expect(m.calls.find(c => c.name === 'resumoCaixa')!.options.enabled).toBe(false);
  });
  it.each(flags)('auth %s continua fail-closed, sem filho/consulta financeira', flag => {
    m.states.auth[flag] = true;
    expect(statusLine(render())).toBe(''); expect(m.calls.map(c => c.name)).toEqual(['auth']); expect(m.mutationHooks).toBe(0);
  });
  it.each([null, undefined, 0, -1, 2.2, '41', 2147483648])('owner de sessão inválido %s não monta leitura', id => {
    m.states.auth.data.id = id;
    expect(statusLine(render())).toBe(''); expect(m.calls.map(c => c.name)).toEqual(['auth']);
  });
  it.each(['admin', undefined, 'ADMIN', 'unknown'])('ramo legado %s mantém apresentação108/112 anterior, sem inserção142', role => {
    m.states.auth.data.role = role;
    expect(statusLine(render())).toBe('');
  });
});
