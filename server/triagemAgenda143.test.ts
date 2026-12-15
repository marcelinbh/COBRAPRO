// Ownership143: agenda — ensaios somente RAM, sem RPC, banco, browser ou envio.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { hashKey } from '@tanstack/react-query';
import * as finance from '../shared/finance';
import { int32_51 } from '../shared/obrigacoes51';
import { AVISO_COBERTURA90, MENSAGEM_INDISPONIVEL90 } from '../shared/parcelas90Leitura';
import { statusCalendarioParcela } from '../shared/parcelasCalendar';
import * as apresentacao from '../client/src/lib/obrigacoes51Apresentacao';
import * as validacao from '../client/src/lib/calendarioCobertura90';
import { resumirTriagemAgenda143, rotulosTriagemAgenda143 } from '../client/src/lib/triagemAgenda143';
import { TriagemAgenda143 } from '../client/src/components/TriagemAgenda143';

const contexto = { pronta: true, carregando: false, erro: false, filtroBloqueado: false, parcial: false, hoje: '2026-12-15' };
const linha = (id: number, dataVencimento: string, extras: Record<string, unknown> = {}) => Object.freeze({
  id, contratoId: 31, ownerId: 1, numeroParcela: id, totalParcelas: 12,
  dataVencimento, status: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '100.00', componenteAdicional: '0.00',
  ...extras,
});

describe('triagem143 — resumo local puro', () => {
  it('conta estados reais sem transformar pagamento parcial/transferência/arquivo em ação aberta', () => {
    const rows = Object.freeze([
      linha(1, '2026-12-15'), linha(2, '2026-12-10'), linha(3, '2026-12-16'),
      linha(4, '2026-12-10', { status: 'paga', statusFinanceiroOriginal: 'paga', statusObrigacao: 'paga', obrigacaoAtual: '0.00' }),
      linha(5, '2026-12-10', { status: 'parcial' }),
      linha(6, '2026-12-10', { statusObrigacao: 'cancelada', obrigacaoAtual: '0.00' }),
      linha(7, '2026-12-10', { statusObrigacao: 'transferida', obrigacaoAtual: '0.00' }),
      linha(8, '2026-12-10', { arquivada: true }),
      linha(9, '2026-12-10', { status: 'desconhecido' }),
    ]);
    expect(resumirTriagemAgenda143(rows, contexto)).toEqual({
      estado: 'pronto', parcial: false,
      contagens: { total: 9, hoje: 1, atrasadas: 1, proximas: 1, pagas: 1, parciais: 1, canceladas: 1, transferidas: 1, outras: 2, arquivadas: 1 },
      dias: { hoje: '2026-12-15', atrasadas: '2026-12-10', proximas: '2026-12-16' },
    });
    expect(rows[1].status).toBe('pendente');
  });
  it('atalho aponta ao primeiro dia civil do estado, sem inventar data inválida', () => {
    const resumo = resumirTriagemAgenda143([
      linha(1, '2026-12-14'), linha(2, '2026-12-02'), linha(3, '2026-02-29'),
      linha(4, '2026-12-15', { obrigacaoAtual: '0.00' }),
    ], contexto);
    expect(resumo.estado).toBe('pronto');
    if (resumo.estado !== 'pronto') throw Error('Resumo não pronto');
    expect(resumo.dias).toEqual({ hoje: null, atrasadas: '2026-12-02', proximas: null });
    expect(resumo.contagens).toMatchObject({ total: 4, atrasadas: 2, outras: 2 });
  });
  it.each([
    [{ pronta: false }, 'aguardando'], [{ carregando: true }, 'aguardando'],
    [{ erro: true }, 'erro'], [{ filtroBloqueado: true }, 'bloqueado'],
  ])('não expõe números cached com máscara %j', (mascara, estado) => {
    expect(resumirTriagemAgenda143([linha(1, '2026-12-15')], { ...contexto, ...mascara })).toEqual({ estado });
  });
  it('zero B parcial não confirma ausência nem total global', () => {
    const resumo = resumirTriagemAgenda143([], { ...contexto, parcial: true });
    const html = renderToStaticMarkup(React.createElement(TriagemAgenda143, { resumo, recorte: 'Mês 12/2026', busy: false, onConferirDia: vi.fn() }));
    expect(html).toContain('zero B não confirma ausência');
    expect(html).toContain('não é total global');
    expect(html).not.toContain('vazio confirmado');
  });
});

function elementos(tree: any, predicate: (node: any) => boolean): any[] {
  if (tree == null || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(n => elementos(n, predicate));
  return [...(predicate(tree) ? [tree] : []), ...elementos(tree.props?.children, predicate)];
}

describe('triagem143 — apresentação e intenção', () => {
  it('atalho só entrega dia à seleção atual; não abre WhatsApp nem confirma envio', () => {
    const selecionar = vi.fn();
    const resumo = resumirTriagemAgenda143([linha(1, '2026-12-15')], contexto);
    const tree = TriagemAgenda143({ resumo, recorte: 'Mês 12/2026', busy: false, onConferirDia: selecionar });
    const buttons = elementos(tree, n => typeof n.props?.onClick === 'function');
    expect(buttons).toHaveLength(3);
    buttons[0].props.onClick(); buttons[1].props.onClick();
    expect(selecionar.mock.calls).toEqual([['2026-12-15']]);
    expect(buttons[1].props.disabled).toBe(true);
    const html = renderToStaticMarkup(tree);
    expect(html).toContain('Mostra todas as parcelas do dia');
    expect(html).toContain('não confirma envio nem entrega');
    expect(html).toContain('lista de empréstimos');
    expect(html).not.toContain('Confirmar envio');
  });
  it('busy oculta números mesmo recebendo resumo pronto', () => {
    const resumo = resumirTriagemAgenda143([linha(1, '2026-12-15')], contexto);
    const html = renderToStaticMarkup(React.createElement(TriagemAgenda143, { resumo, recorte: 'Mês', busy: true, onConferirDia: vi.fn() }));
    expect(html).toContain('contagens e atalhos ocultos');
    expect(html).not.toContain('tabular-nums');
    expect(html).not.toContain('1 B');
  });
  it.each(['erro', 'aguardando', 'bloqueado'] as const)('estado %s não expõe dados anteriores', estado => {
    const html = renderToStaticMarkup(React.createElement(TriagemAgenda143, { resumo: { estado }, recorte: 'Mês', busy: false, onConferirDia: vi.fn() }));
    expect(html).not.toContain('tabular-nums');
    expect(html).not.toContain('0 B');
  });
  it('textos novos PT/ES descrevem a ação real', () => {
    const es = rotulosTriagemAgenda143('es-AR');
    expect(es.abrirWhatsApp).toBe('Abrir WhatsApp para revisar');
    const html = renderToStaticMarkup(React.createElement(TriagemAgenda143, {
      resumo: resumirTriagemAgenda143([], contexto), recorte: 'Mes 12/2026', idioma: 'es', busy: false, onConferirDia: vi.fn(),
    }));
    expect(html).toContain('Triaje de la agenda');
    expect(html).toContain('no confirma envío ni entrega');
    expect(rotulosTriagemAgenda143('pt-BR').titulo).toBe('Triagem da agenda');
  });
});

const source = readFileSync(new URL('../client/src/pages/Calendario.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('Calendario.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const semImports = ast.statements.filter(s => !ts.isImportDeclaration(s)).map(s => s.getText(ast)).join('\n');
const js = ts.transpileModule(semImports, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;

function agenda(opcoes: {
  rows?: any[]; modo?: string; mes?: number; ano?: number; semana?: number; dia?: number | null; cobrador?: string;
  arquivo?: string; parcial?: boolean; query?: Record<string, unknown>; session?: Record<string, unknown>; auth?: Record<string, unknown>;
  cobradores?: Record<string, unknown>; route?: string;
} = {}) {
  const ready = (data: unknown) => ({ data, isSuccess: true, status: 'success', fetchStatus: 'idle', refetch: vi.fn() });
  const rows = opcoes.rows ?? [linha(1, '2026-12-15')];
  const contracts = new Set(rows.map(r => r.contratoId)).size;
  const envelope = {
    version: 'parcelas_read_coverage90_v1', userId: 1, dataReferencia: '2026-12-15', rows,
    validatedContractCollectors: [...new Set(rows.map(r => r.contratoId))].map(contratoId => ({ contratoId, koletorId: contratoId === 31 ? 7 : 8 })),
    unavailableContracts: opcoes.parcial ? [{ contratoId: 99, reason: 'residual_parcial_ambiguo51', message: MENSAGEM_INDISPONIVEL90 }] : [],
    coverage: { scopedContracts: contracts + (opcoes.parcial ? 1 : 0), validatedContracts: contracts, unavailableContracts: opcoes.parcial ? 1 : 0,
      scopedParcelas: rows.length, validatedParcelas: rows.length, returnedParcelas: rows.length,
      complete: !opcoes.parcial, filterMembership: opcoes.parcial ? 'unknown' : 'known' },
    totals: { scope: 'carteira_autorizada', state: opcoes.parcial ? 'unknown' : 'not_calculated', global: null }, warning: opcoes.parcial ? AVISO_COBERTURA90 : null,
  };
  const setters: any[] = [], refs: any[] = [], calls: any[] = [];
  let stateIndex = 0;
  const blocos = ({ children }: any) => React.createElement('div', null, children);
  const nav = vi.fn();
  const context: Record<string, unknown> = {
    ...finance, ...apresentacao, ...validacao, hashKey, int32_51, AVISO_COBERTURA90, statusCalendarioParcela,
    dataHojeBrasilia: () => '2026-12-15', resumirTriagemAgenda143, rotulosTriagemAgenda143, TriagemAgenda143,
    useMemo: (fn: () => unknown) => fn(), useRef: (initial: any) => { const ref = { current: initial }; refs.push(ref); return ref; },
    useEffect: vi.fn(), useState: (initial: any) => {
      const index = stateIndex++, resolved = typeof initial === 'function' ? initial() : initial;
      const valores: Record<number, unknown> = { 0: opcoes.mes, 1: opcoes.ano, 2: opcoes.modo, 3: opcoes.semana, 4: opcoes.arquivo, 5: opcoes.cobrador, 6: opcoes.dia };
      const setter = vi.fn(); setters[index] = setter;
      return [valores[index] === undefined ? resolved : valores[index], setter];
    },
    useTranslation: () => ({ t: (s: string) => s, i18n: { resolvedLanguage: 'pt-BR' } }),
    useLocation: () => [opcoes.route ?? '/calendario', nav], useSearch: () => '',
    trpc: {
      auth: { me: { useQuery: () => ({ ...ready({ id: 1 }), ...opcoes.auth }) } },
      contratos: { historicoSessao: { useQuery: () => ({ ...ready({ ownerId: 1, sessionScope: 'a'.repeat(64) }), ...opcoes.session }) } },
      parcelas: { listCobertura90: { useQuery: (input: any, options: any) => { calls.push({ input, options }); return { ...ready(envelope), ...opcoes.query }; } } },
      cobradores: { list: { useQuery: () => ({ ...ready([]), ...opcoes.cobradores }) } },
    },
    ObservacaoDisponibilidade109: () => null, RecebimentoValidado: () => null,
    ...Object.fromEntries(['Card', 'CardContent', 'CardHeader', 'CardTitle', 'Badge', 'Select', 'SelectContent', 'SelectItem', 'SelectTrigger', 'SelectValue', 'ChevronLeft', 'ChevronRight', 'Calendar', 'List', 'LayoutGrid', 'X', 'MessageCircle', 'CheckCircle'].map(name => [name, blocos])),
    Button: ({ children, ...props }: any) => React.createElement('button', props, children),
  };
  const exports: any = {};
  new Function('exports', 'require', ...Object.keys(context), js)(exports, (name: string) => {
    if (name === 'react/jsx-runtime') return jsxRuntime;
    throw Error(`Import fora do harness: ${name}`);
  }, ...Object.values(context));
  const tree = exports.default();
  const triagem = elementos(tree, n => n.type === TriagemAgenda143)[0];
  return { tree, triagem, setters, refs, calls, nav };
}

describe('triagem143 — Calendário real isolado', () => {
  it.each(['America/Sao_Paulo', 'UTC', 'America/Los_Angeles', 'Asia/Tokyo'])('renderiza mês, lista e semana preservando agrupamento e valores em %s', fuso => {
    const anterior = process.env.TZ;
    process.env.TZ = fuso;
    try {
      for (const modo of ['mensal', 'lista', 'semanal']) {
        const result = agenda({ modo, rows: [linha(1, '2026-12-15'), linha(2, '2027-01-01'), linha(3, '2026-11-30')] });
        const html = renderToStaticMarkup(result.tree);
        expect(html).toContain('Triagem da agenda');
        expect(result.triagem.props.resumo.contagens).toMatchObject({ total: 1, hoje: 1, atrasadas: 0, proximas: 0 });
        expect(html).toContain('100,00');
        if (modo !== 'semanal') expect(html).toContain('Dezembro 2026');
        else expect(html).toContain('13/12 — 19/12/2026');
      }
    } finally {
      if (anterior === undefined) delete process.env.TZ;
      else process.env.TZ = anterior;
    }
  });
  it('mantém AND de cobrador e mês e aponta seleção de dia existente', () => {
    const result = agenda({ cobrador: '7', rows: [linha(1, '2026-12-15'), linha(2, '2026-11-30'), linha(3, '2026-12-15', { contratoId: 32 })] });
    expect(result.triagem.props.resumo.contagens.total).toBe(1);
    expect(result.triagem.props.recorte).toContain('Mês 12/2026');
    expect(result.triagem.props.recorte).toContain('#7');
    result.triagem.props.onConferirDia('2026-12-15');
    expect(result.setters[6]).toHaveBeenCalledWith(15);
    expect(result.refs[3].current).toBeNull();
    expect(result.nav).not.toHaveBeenCalled();
  });
  it('dia selecionado restringe período em vez de substituir o AND', () => {
    const rows = [linha(1, '2026-12-15'), linha(2, '2026-12-16'), linha(3, '2026-11-15')];
    const result = agenda({ rows, dia: 15 });
    expect(result.triagem.props.resumo.contagens.total).toBe(1);
    expect(result.triagem.props.recorte).toContain('AND Dia 15/12/2026');
    const foraSemana = agenda({ rows, modo: 'semanal', dia: 1 });
    expect(foraSemana.triagem.props.resumo.contagens.total).toBe(0);
  });
  it('semana cruza ano sem incluir todo mês e usa o mesmo clique semanal', () => {
    const result = agenda({ modo: 'semanal', semana: 2, rows: [linha(1, '2027-01-01'), linha(2, '2026-12-01')] });
    expect(result.triagem.props.recorte).toContain('Semana 27/12/2026 — 02/01/2027');
    expect(result.triagem.props.resumo.contagens).toMatchObject({ total: 1, proximas: 1 });
    result.triagem.props.onConferirDia('2027-01-01');
    expect(result.setters[0]).toHaveBeenCalledWith(0);
    expect(result.setters[1]).toHaveBeenCalledWith(2027);
    expect(result.setters[6]).toHaveBeenCalledWith(1);
    expect(result.refs[3].current).toBeNull();
  });
  it('não altera arquivo ou seleção por estado nem adiciona payload à query', () => {
    const result = agenda({ arquivo: 'historico', rows: [linha(1, '2026-12-15', { arquivada: true })] });
    expect(result.triagem.props.resumo.contagens).toMatchObject({ total: 1, hoje: 0, arquivadas: 1 });
    expect(result.triagem.props.recorte).toContain('Histórico');
    expect(result.calls[0].input).toEqual({ arquivo: 'historico', sessionScope: 'a'.repeat(64) });
    expect(result.setters.every(s => s.mock.calls.length === 0)).toBe(true);
  });
  it('callback antigo revogado e dia estranho não alteram seleção', () => {
    const result = agenda();
    result.triagem.props.onConferirDia('2026-12-16');
    expect(result.setters[6]).not.toHaveBeenCalled();
    result.refs[3].current = null;
    result.triagem.props.onConferirDia('2026-12-15');
    expect(result.setters[6]).not.toHaveBeenCalled();
  });
  it.each([
    { query: { isFetching: true } }, { query: { error: Error('memória') } },
    { session: { data: { ownerId: 2, sessionScope: 'b'.repeat(64) } } },
    { auth: { data: { id: 2 } } }, { route: '/emprestimos' },
  ])('máscara de identidade/leitura oculta triagem e valores anteriores %j', opcoes => {
    const result = agenda(opcoes);
    expect(result.triagem).toBeUndefined();
    const html = renderToStaticMarkup(result.tree);
    expect(html).not.toContain('100,00');
    expect(html).not.toContain('Triagem da agenda');
  });
  it('filtro não comprovável não produz zero ou ação; parcial conserva ressalva', () => {
    expect(agenda({ cobrador: 'inválido' }).triagem.props.resumo).toEqual({ estado: 'bloqueado' });
    const parcial = agenda({ parcial: true, rows: [] });
    expect(parcial.triagem.props.resumo).toMatchObject({ estado: 'pronto', parcial: true });
    expect(renderToStaticMarkup(parcial.tree)).toContain('zero B não confirma ausência');
  });
  it.each([
    [{ isFetching: true }, 'aguardando'], [{ isLoading: true }, 'aguardando'],
    [{ isPending: true }, 'aguardando'], [{ error: Error('memória') }, 'erro'],
  ])('query auxiliar também mascara somente o resumo, sem remover guardas existentes %j', (cobradores, estado) => {
    const result = agenda({ cobradores });
    expect(result.triagem.props.resumo).toEqual({ estado });
    const html = renderToStaticMarkup(result.tree);
    expect(html).toContain('Lista de cobradores não confirmada');
    expect(html).not.toContain('tabular-nums');
    result.triagem.props.onConferirDia('2026-12-15');
    expect(result.setters[6]).not.toHaveBeenCalled();
  });
  it('mantém queries/options/cache privado e handler individual literalmente iguais à base236f0303', () => {
    const base = execFileSync('git', ['show', '236f0303024fc37a4e4351cade31f876d7458513:client/src/pages/Calendario.tsx'], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
    function declaration(text: string, name: string) {
      const parsed = ts.createSourceFile('agenda.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      let found = '';
      function visit(node: ts.Node) {
        if (ts.isVariableDeclaration(node) && node.name.getText(parsed) === name) found = node.getText(parsed);
        ts.forEachChild(node, visit);
      }
      visit(parsed); return found;
    }
    for (const name of ['auth', 'parsedOwner', 'ownerId', 'authPronta', 'criterio', 'authKey', 'session', 'scope', 'identidadePronta', 'dadosKey', 'inputCobertura', 'query', 'cobertura', 'atual', 'trocarArquivo', 'trocarKoletor', 'trocarModo', 'selecionarDia', 'coletoresQuery', 'abrirWhatsApp']) {
      expect(declaration(source, name), name).toBe(declaration(base, name));
    }
    expect(source.match(/\.useQuery\(/g)?.length).toBe(base.match(/\.useQuery\(/g)?.length);
    expect(source.match(/\.useMutation\(/g)?.length ?? 0).toBe(base.match(/\.useMutation\(/g)?.length ?? 0);
    const massa = (s: string) => s.slice(s.indexOf('const pendentes = parcelasDiaSelecionado.filter'), s.indexOf('}, idx * 500);') + '}, idx * 500);'.length);
    expect(massa(source)).toBe(massa(base));
    expect(source).not.toContain('Enviar WhatsApp para todos');
  });
});
