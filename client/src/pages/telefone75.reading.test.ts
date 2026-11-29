import { readFileSync } from 'node:fs';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import * as journal from '../lib/telefone41Journal';
import * as finance from '../../../shared/finance';

const text = readFileSync(new URL('./VendasTelefone.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('phone.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function nodes(match: (n: ts.Node) => boolean) {
  const results: ts.Node[] = []; function walk(n: ts.Node) { if (match(n)) results.push(n); ts.forEachChild(n, walk); } walk(ast); return results;
}
const sale = { id: 12, comprador_nome: 'Comprador próprio teste', marca: 'Teste', modelo: 'Aparelho', status: 'ativo', preco_venda: '10.00', custo: '5.00', entrada_valor: '0.00', entrada_percentual: '0.00', total_a_receber: '10.00', valor_parcela: '5.00', num_parcelas: 2, roi: null, payback_meses: 1, lucro_bruto: '5.00', data_venda: '2026-11-29' };
function render(query: Record<string, unknown>) {
  const forbidden = vi.fn(() => { throw Error('Mount must not mutate or download'); });
  const element = (tag: string) => ({ children, ...props }: any) => React.createElement(tag, props, children);
  const mutation = () => ({ isPending: false, mutateAsync: forbidden });
  const libraries: Record<string, any> = {
    react: React, 'react/jsx-runtime': jsxRuntime,
    'react-i18next': { useTranslation: () => ({ t: (key: string) => ({ 'vendaTelefone.noSales': 'Nenhuma venda encontrada' } as Record<string, string>)[key] ?? key }) },
    '../i18n/i18n': { default: { language: 'pt-BR', t: (v: string) => v } },
    wouter: { useLocation: () => ['/vendas-telefone', forbidden] },
    '../../../shared/finance': finance,
    jspdf: { default: forbidden },
    '@/lib/trpc': { trpc: { auth: { me: { useQuery: () => ({ data: { id: 71 } }) } }, useUtils: () => ({}), caixa: { contasParaOperacao37: { useQuery: () => ({ data: { contas: [] } }) } }, vendasTelefone: { listar: { useQuery: () => query }, kpis: { useQuery: () => ({ data: {} }) }, parcelas: { useQuery: () => ({ data: [] }) }, ...Object.fromEntries(['criar', 'deletar', 'pagarParcela', 'reconciliar', 'abandonar'].map(k => [k, { useMutation: mutation }])) } } },
    '../../../shared/telefone41': { decimalTelefone41: forbidden },
    '../lib/telefone41Journal': journal,
    '@/components/ui/button': { Button: element('button') }, '@/components/ui/input': { Input: element('input') }, '@/components/ui/label': { Label: element('label') }, '@/components/ui/badge': { Badge: element('span') },
    '@/components/ui/card': Object.fromEntries(['Card','CardContent','CardHeader','CardTitle'].map(k => [k, element('div')])),
    '@/components/ui/select': Object.fromEntries(['Select','SelectContent','SelectItem','SelectTrigger','SelectValue'].map(k => [k, element('div')])),
    '@/components/ui/dialog': { Dialog: ({ open, children }: any) => open ? children : null, ...Object.fromEntries(['DialogContent','DialogHeader','DialogTitle','DialogFooter'].map(k => [k, element('div')])) },
    '@/components/ui/slider': { Slider: element('div') },
    sonner: { toast: { success: forbidden, error: forbidden, info: forbidden } },
    'lucide-react': new Proxy({}, { get: () => () => null }), recharts: new Proxy({}, { get: () => element('div') }),
  };
  const js = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const module = { exports: {} as { default?: React.ComponentType } };
  new Function('require','module','exports',js)((name: string) => { if (!(name in libraries)) throw Error('Unexpected import '+name); return libraries[name]; },module,module.exports);
  const html = renderToStaticMarkup(React.createElement(module.exports.default!)); expect(forbidden).not.toHaveBeenCalled(); return html;
}
function pdf(bindings: Record<string, unknown>) {
  const fn = nodes(n => ts.isFunctionDeclaration(n) && n.name?.text === 'baixarPDFTelefone')[0]; expect(fn).toBeDefined();
  const js = ts.transpileModule(`(${fn.getText(ast)})`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(...Object.keys(bindings),`return ${js}`)(...Object.values(bindings));
}
function setup() {
  const scope = journal.criarEscopo41(71), ref = { current: scope }, active = { current: null as object | null };
  const rows = [{ id: 21, numero: 1, valor: '5.00' },{ id: 22, numero: 2, valor: '5.00' }];
  const detail = vi.fn().mockResolvedValue(sale), installments = vi.fn().mockResolvedValue(rows), save = vi.fn(), success = vi.fn(), error = vi.fn();
  const fn = pdf({ escopo41: ref, escopoAtual41: journal.escopoAtual41, pdfAtivo41: active, utils41: { vendasTelefone: { buscarPorId: { fetch: detail }, parcelas: { fetch: installments } } }, gerarPDFContrato: save, toast: { success, error }, t: (v: string) => v });
  return { scope, ref, active, rows, detail, installments, save, success, error, fn };
}

describe('Telefone75: consulta não vira carteira vazia e PDF não omite parcelas', () => {
  it('carregando não sugere criar primeira venda', () => {
    const html = render({ data: undefined, isLoading: true, isError: false, refetch: vi.fn() });
    expect(html).toContain('Carregando vendas de telefone'); expect(html).not.toContain('Criar primeira venda'); expect(html).not.toContain('Nenhuma venda encontrada');
  });
  it.each([undefined, [], [sale]])('erro com cache %j não sugere carteira vazia nem mostra cards antigos', data => {
    const html = render({ data, isLoading: false, isError: true, refetch: vi.fn() });
    expect(html).toContain('Não foi possível carregar as vendas'); expect(html).toContain('Tentar novamente'); expect(html).not.toContain('Criar primeira venda'); expect(html).not.toContain(sale.comprador_nome);
  });
  it('vazio confirmado permite primeira venda', () => { expect(render({ data: [], isLoading: false, isError: false, refetch: vi.fn() })).toContain('Criar primeira venda'); });
  it('lista confirmada exibe venda sem gerar PDF ao montar', () => { expect(render({ data: [sale], isLoading: false, isError: false, refetch: vi.fn() })).toContain(sale.comprador_nome); });
  it('PDF consulta venda e parcelas antes de baixar, sem mutações', async () => {
    const s=setup(); await s.fn(sale); expect(s.detail).toHaveBeenCalledWith({ id: 12 }); expect(s.installments).toHaveBeenCalledWith({ vendaId: 12 }); expect(s.save).toHaveBeenCalledOnce(); expect(s.save).toHaveBeenCalledWith(sale,s.rows); expect(s.success).toHaveBeenCalledOnce(); expect(s.active.current).toBeNull();
  });
  it.each(['detail','installments'] as const)('falha em %s não baixa PDF nem confirma sucesso', async which => {
    const s=setup();s[which].mockRejectedValueOnce(Error('fixture'));await s.fn(sale);expect(s.save).not.toHaveBeenCalled();expect(s.success).not.toHaveBeenCalled();expect(s.error).toHaveBeenCalledOnce();expect(s.active.current).toBeNull();
  });
  it('venda ausente não fabrica documento', async () => { const s=setup();s.detail.mockResolvedValueOnce(null);await s.fn(sale);expect(s.installments).not.toHaveBeenCalled();expect(s.save).not.toHaveBeenCalled(); });
  it('troca de sessão após consulta não baixa nem consulta parcelas de outra empresa', async () => {
    const s=setup();s.detail.mockImplementationOnce(async () => { s.ref.current=journal.criarEscopo41(72);return sale; });await s.fn(sale);expect(s.installments).not.toHaveBeenCalled();expect(s.save).not.toHaveBeenCalled();expect(s.error).not.toHaveBeenCalled();
  });
  it('desmontagem após consulta de parcelas não baixa resposta tardia', async () => {
    const s=setup();s.installments.mockImplementationOnce(async () => {s.scope.ativo=false;return s.rows;});await s.fn(sale);expect(s.save).not.toHaveBeenCalled();expect(s.error).not.toHaveBeenCalled();
  });
  it('cliques simultâneos não iniciam downloads duplicados', async () => { const s=setup();await Promise.all([s.fn(sale),s.fn(sale)]);expect(s.detail).toHaveBeenCalledOnce();expect(s.installments).toHaveBeenCalledOnce();expect(s.save).toHaveBeenCalledOnce(); });
  it('parcela indisponível tem aviso e releitura sem repetir pagamento', () => {
    expect(text).toContain('parcelasFalhou ? <div role="alert"');expect(text).toContain('refetchParcelas()');expect(text).not.toContain('const parcelasDoCard');
  });
  it.each(['2026-12-29', '2027-01-01'])('DATE %s mantém o dia registrado na tela e no PDF', date => {
    const calls = nodes(n => ts.isCallExpression(n) && n.expression.getText(ast) === 'formatarData' && n.arguments[0]?.getText(ast) === 'p.vencimento');
    expect(calls).toHaveLength(2);
    for (const call of calls) {
      const value = new Function('p', 'formatarData', `return ${call.getText(ast)}`)({ vencimento: date }, finance.formatarData);
      expect(value).toBe(date.split('-').reverse().join('/'));
    }
    expect(text).not.toContain('new Date(p.vencimento)');
  });
});
