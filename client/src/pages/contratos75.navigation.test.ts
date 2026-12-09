import { readFileSync } from 'node:fs';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';

const text = readFileSync(new URL('./Contratos.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('Contratos.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function nodes(match: (n: ts.Node) => boolean) {
  const result: ts.Node[] = [];
  function walk(n: ts.Node) { if (match(n)) result.push(n); ts.forEachChild(n, walk); }
  walk(ast); return result;
}
function click(node: ts.JsxElement, bindings: Record<string, unknown>) {
  const attr = node.openingElement.attributes.properties.find(a => ts.isJsxAttribute(a) && a.name.getText(ast) === 'onClick') as ts.JsxAttribute;
  expect(attr).toBeDefined();
  const expression = (attr.initializer as ts.JsxExpression).expression!.getText(ast);
  const js = ts.transpileModule(`(${expression})`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const fn = new Function(...Object.keys(bindings), `return ${js}`)(...Object.values(bindings));
  fn();
}
const row = { id: 31, clienteNome: 'Cliente próprio teste', status: 'ativo', modalidade: 'mensal', numeroParcelas: 2, valorParcela: '5.00', valorPrincipal: '10.00', taxaJuros: '0', tipoTaxa: 'mensal', dataInicio: '2026-11-29' };
function render(query: Record<string, unknown>) {
  const navigate = vi.fn();
  const forbidden = vi.fn(() => { throw Error('Render/navigation must not mutate financial state'); });
  const element = (tag: string) => ({ children, ...props }: any) => React.createElement(tag, props, children);
  const libraries: Record<string, unknown> = {
    react: React, 'react/jsx-runtime': jsxRuntime,
    'react-i18next': { useTranslation: () => ({ t: (key: string) => (({ 'common.newContract': 'Novo Contrato', 'contratos.noContracts': 'Nenhum contrato encontrado' } as Record<string, string>)[key] ?? key) }) },
    wouter: { useLocation: () => ['/contratos', navigate] },
    '@/lib/trpc': { trpc: { useUtils: () => ({}), contratos: { list: { useQuery: () => query }, create: { useMutation: forbidden } } } },
    '@/components/ui/button': { Button: element('button') },
    '@/components/ui/input': { Input: element('input') },
    '@/components/ui/card': { Card: element('article'), CardContent: element('section') },
    '@/components/ui/select': Object.fromEntries(['Select', 'SelectContent', 'SelectItem', 'SelectTrigger', 'SelectValue'].map(k => [k, element('div')])),
    'lucide-react': Object.fromEntries(['Plus', 'Search', 'FileText', 'ChevronRight', 'Download'].map(k => [k, () => null])),
    sonner: { toast: { error: forbidden, success: forbidden } },
    '../../../shared/finance': { formatarMoeda: (v: unknown) => String(v), formatarData: (v: unknown) => String(v), MODALIDADE_LABELS: { mensal: 'Mensal' }, STATUS_CONTRATO_LABELS: { ativo: 'Ativo' } },
    '@/lib/gerarPdfContrato': { gerarPdfContrato: forbidden },
    '@/components/EmprestimoSeguroCriar': { EmprestimoSeguroCriar: forbidden },
    '@/components/BotaoDocumento123': { BotaoDocumento123: () => React.createElement('button', null, 'PDF') },
  };
  const js = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const module = { exports: {} as { default?: React.ComponentType } };
  new Function('require', 'module', 'exports', js)((name: string) => {
    if (!(name in libraries)) throw Error('Unexpected import: ' + name);
    return libraries[name];
  }, module, module.exports);
  const html = renderToStaticMarkup(React.createElement(module.exports.default!));
  expect(forbidden).not.toHaveBeenCalled();
  expect(navigate).not.toHaveBeenCalled();
  return html;
}

describe('Contratos75: entrada atual sem writers antigos ou falso vazio', () => {
  it('Novo Contrato usa o seletor atual de modalidades sem criar ou abrir o escritor mensal antigo', () => {
    const button = nodes(n => ts.isJsxElement(n) && n.openingElement.tagName.getText(ast) === 'Button' && n.getText(ast).includes("t('common.newContract')"))[0] as ts.JsxElement;
    expect(button).toBeDefined();
    const navigate = vi.fn(), old = vi.fn();
    click(button, { setLocation: navigate, setCriarSeguro: old });
    expect(navigate).toHaveBeenCalledOnce(); expect(navigate).toHaveBeenCalledWith('/contratos/novo'); expect(old).not.toHaveBeenCalled();
  });
  it('cada card abre a ficha atual pelo ID, não encaminha à tabela antiga de parcelas', () => {
    const card = nodes(n => ts.isJsxElement(n) && n.openingElement.tagName.getText(ast) === 'Card' && n.openingElement.attributes.properties.some(a => ts.isJsxAttribute(a) && a.name.getText(ast) === 'onClick'))[0] as ts.JsxElement;
    expect(card).toBeDefined(); const navigate = vi.fn();
    click(card, { setLocation: navigate, contrato: row });
    expect(navigate).toHaveBeenCalledOnce(); expect(navigate).toHaveBeenCalledWith('/emprestimos/31');
  });
  it('não declara indisponibilidade geral nem monta o formulário mensal separado', () => {
    expect(text).not.toContain('Outras modalidades e renovação seguem explicitamente indisponíveis');
    expect(text).not.toContain('Consultar formulário anterior');
    expect(text).not.toContain('<EmprestimoSeguroCriar');
    expect(text).not.toMatch(/trpc\.(?:contratos|parcelas)\.[a-zA-Z]+\.useMutation/);
    expect(text).not.toMatch(/sessionStorage|localStorage|randomUUID|\.mutate\(/);
  });
  it('filtros usam os valores reais das modalidades persistidas', () => {
    expect(text).toContain('Object.entries(MODALIDADE_LABELS).map');
    expect(text).not.toMatch(/value="(?:emprestimo_padrao|emprestimo_diario|venda_produto|desconto_cheque)"/);
    expect(text).toContain('value={modalidade}');
  });
  it('carregamento não afirma zero contratos nem vazio', () => {
    const html = render({ isLoading: true, isError: false, data: undefined, refetch: vi.fn() });
    expect(html).toContain('Carregando contratos'); expect(html).not.toContain('0 contratos'); expect(html).not.toContain('Nenhum contrato encontrado');
  });
  it.each([undefined, [], [row]])('erro com cache %j não mostra zero, vazio ou cards antigos', data => {
    const html = render({ isLoading: false, isError: true, data, refetch: vi.fn() });
    expect(html).toContain('Não foi possível carregar os contratos'); expect(html).toContain('Tentar novamente');
    expect(html).not.toContain('Nenhum contrato encontrado'); expect(html).not.toContain(row.clienteNome); expect(html).not.toContain('0 contratos');
  });
  it('vazio confirmado mostra zero e estado vazio', () => {
    const html = render({ isLoading: false, isError: false, data: [], refetch: vi.fn() });
    expect(html).toContain('0 contratos'); expect(html).toContain('Nenhum contrato encontrado'); expect(html).not.toContain('Não foi possível carregar');
  });
  it('lista confirmada preserva os dados e o PDF sem gerar arquivo automaticamente', () => {
    const html = render({ isLoading: false, isError: false, data: [row], refetch: vi.fn() });
    expect(html).toContain('1 contratos'); expect(html).toContain(row.clienteNome); expect(html).toContain('PDF');
  });
  it('Tentar novamente apenas relê a consulta existente', () => {
    const button = nodes(n => ts.isJsxElement(n) && n.openingElement.tagName.getText(ast) === 'Button' && n.children.some(c => c.getText(ast).includes('Tentar novamente')))[0] as ts.JsxElement;
    expect(button).toBeDefined(); const refetch = vi.fn(); click(button, { refetch }); expect(refetch).toHaveBeenCalledOnce();
  });
  it('inversa explícita: rotas antigas são diferentes das rotas confirmadas pelas asserções originais', () => {
    const wrongNew = text.replace("setLocation('/contratos/novo')", "setLocation('/parcelas')");
    const wrongCard = text.replace('setLocation(`/emprestimos/${contrato.id}`)', 'setLocation(`/parcelas/${contrato.id}`)');
    expect(wrongNew).not.toBe(text); expect(wrongNew).not.toContain("setLocation('/contratos/novo')");
    expect(wrongCard).not.toBe(text); expect(wrongCard).not.toContain('setLocation(`/emprestimos/${contrato.id}`)');
  });
});
