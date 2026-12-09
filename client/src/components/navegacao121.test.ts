// @vitest-environment node
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { code, compile, Hooks, nodes, source, text, treeNodes } from '../lib/r1BoundaryHarness';
import * as controles67 from '../lib/emprestimosListaControles67';
import * as obrigacoes51 from '../lib/obrigacoes51Apresentacao';
import { badgeContrato } from '../lib/statusEmprestimoBadge';
import { rotaAcaoListaEmprestimo62 } from '../lib/acoesListaEmprestimo62';
import { conteudoAjuda121, rotuloModalidade121 } from '../lib/conteudoAjuda121';
import { AVISO_LISTA_INCOMPLETA, type ListaSeguraEmprestimos, type EmprestimoValidadoLista } from '../../../shared/emprestimosListaSegura';

vi.mock('react-i18next', () => ({ useTranslation: () => ({
  i18n: { language: 'pt-BR' }, t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
}) }));
import { EmprestimosListaSegura, candidatoCobranca64 } from './EmprestimosListaSegura';
import { ExportarLista66 } from './ExportarLista66';
import { MarcaCobraPro129 } from './Workspace129';

const BASE121 = 'e0212c55bc60475bf7b0e7b1a0219ca80f7602f8';
const validado = (id: number, modalidade = 'mensal', patch: Partial<EmprestimoValidadoLista> = {}): EmprestimoValidadoLista => ({
  kind: 'validated', id, clienteId: id + 100, clienteNome: `Cliente ${id}`,
  modalidade, status: 'ativo', statusFinanceiroOriginal: 'ativo', statusObrigacao: 'ativo', arquivado: false,
  obrigacaoAtual: '789.01', obrigacaoAdicional: '0.00', capital: 1234.56, totalReceber: 789.01, totalPago: 456.78,
  resumoParcelas: { total: 2, abertas: 2, pagas: 0, canceladas: 0, transferidas: 0, arquivadas: 0, proximoVencimento: '2026-12-07', dataReferencia: '2026-12-08' },
  ...patch,
});
const lista = (): ListaSeguraEmprestimos => {
  const items: ListaSeguraEmprestimos['items'] = [
    ...['mensal', 'diario', 'semanal', 'quinzenal', 'tabela_price', 'emprestimo_diario', 'acordo livre'].map((m, i) => validado(i + 1, m)),
    validado(8, 'modalidade histórica', { arquivado: true }),
    { kind: 'unavailable', id: 42, message: 'Empréstimo indisponível: não foi possível confirmar seus vínculos.' },
  ];
  return {
    version: 'loan_list_read_v1', userId: 41, items,
    coverage: { scopedContracts: 9, validatedContracts: 8, unavailableContracts: 1, complete: false, label: 'validados somente' },
    totals: { label: 'validados somente', values: { capital: 9101.23, totalReceber: 8202.34, totalPago: 7303.45 } },
    warning: AVISO_LISTA_INCOMPLETA,
    organizacao67: { state: 'confirmed', scope: 'ALLscope', catalogo: [], cobradores: [], contratos: items.filter(i => i.kind === 'validated').map(i => ({
      id: i.id, cobrador: { state: 'confirmed', id: null }, etiquetas: { state: 'confirmed', nomes: [], revisao: '0', estadoHash: 'a'.repeat(64) },
    })) },
  };
};
const freeze = <T,>(value: T): T => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const button = (tree: any, label: string) => {
  const found = treeNodes(tree, n => n.type === 'button' && text(n) === label);
  expect(found, `botão ${label}`).toHaveLength(1);
  return found[0];
};
const grupoModalidade = (tree: any) => treeNodes(tree, n => n.props?.['aria-label'] === 'Filtrar por modalidade')[0];
const tab = (tree: any, value: string) => {
  const found = treeNodes(grupoModalidade(tree), n => n.type === 'button' && n.props.value === value);
  expect(found, `modalidade ${value}`).toHaveLength(1);
  return found[0];
};
const ids = (tree: any) => treeNodes(tree, n => n.type === 'article').map(n => Number(text(n).match(/Empréstimo\s*#\s*(\d+)/)?.[1]));

// Compila o módulo real, sem recriar handlers nem helpers financeiros.
// ReactTree é usado apenas para inspecionar os eventos; SSR abaixo usa React real.
const mount = (extra: Partial<Parameters<typeof EmprestimosListaSegura>[0]> = {}) => {
  const ast = source('components/EmprestimosListaSegura.tsx');
  const body = ast.statements.filter(n => !ts.isImportDeclaration(n)).map(n => n.getText(ast).replace(/^export\s+(?:default\s+)?/, '')).join('\n');
  const hooks = new Hooks();
  const component = compile(`${body}\nreturn EmprestimosListaSegura;`, {
    ...hooks.bindings(), ...controles67, ...obrigacoes51, badgeContrato, rotaAcaoListaEmprestimo62,
    conteudoAjuda121, rotuloModalidade121, ExportarLista66, ObservacaoDisponibilidade109: () => null,
    useTranslation: () => ({ i18n: { language: 'pt-BR' } }),
  });
  const props = { data: freeze(lista()), onRefresh: vi.fn(), ...extra };
  const render = () => hooks.render(component, props);
  return { render, props };
};
const exportProps = (tree: any) => treeNodes(tree, n => n.type === ExportarLista66)[0].props;
const textoTotais = (tree: any) => text(treeNodes(tree, n => n.props?.['aria-label'] === 'Totais validados somente')[0]);
const textoCoverage = (tree: any) => text(treeNodes(tree, n => n.type === 'h2')[0]);

function oldAst(relative: string) {
  // Leitura local de objeto Git imutável, sem rede e sem pins legados alterados.
  const bytes = execFileSync('git', ['show', `${BASE121}:client/src/${relative}`], { cwd: new URL('../../../', import.meta.url), encoding: 'utf8' });
  return ts.createSourceFile(relative, bytes, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
const variable = (ast: ts.SourceFile, name: string) => {
  const found = nodes(ast, n => ts.isVariableDeclaration(n) && n.name.getText(ast) === name);
  expect(found, name).toHaveLength(1);
  return found[0] as ts.VariableDeclaration;
};
const jsxTag = (n: ts.Node, tag: string) =>
  (ts.isJsxElement(n) && n.openingElement.tagName.getText() === tag) || (ts.isJsxSelfClosingElement(n) && n.tagName.getText() === tag);

describe('Navegação121: âncoras, modalidade e filtros da lista ativa', () => {
  it('SSR apresenta cinco âncoras reais no início e rótulos legíveis sem converter aliases', () => {
    const data = freeze(lista());
    const html = renderToStaticMarkup(React.createElement(EmprestimosListaSegura, { data, onRefresh: vi.fn() }));
    const nav = html.match(/<nav aria-label="Atalhos de empréstimos"[\s\S]*?<\/nav>/)?.[0];
    expect(nav).toBeDefined();
    expect([...nav!.matchAll(/href="([^"]+)"/g)].map(m => m[1])).toEqual(['/emprestimos/novo', '/simulador', '/parcelas', '/calendario', '/ajuda']);
    for (const label of ['Novo empréstimo', 'Simular', 'Parcelas e recebimentos', 'Calendário', 'Ajuda']) expect(nav).toContain(label);
    expect(html.indexOf(nav!)).toBeLessThan(html.indexOf('Modo de leitura segura'));
    const app = mount();
    const tree = app.render();
    const group = grupoModalidade(tree);
    expect(group.props.className).toContain('flex-wrap');
    expect(treeNodes(group, n => n.type === 'button').map(n => [n.props.value, text(n)])).toEqual([
      ['todos', 'Todas as modalidades'], ['acordo livre', 'acordo livre'], ['diario', 'Diário'], ['emprestimo_diario', 'emprestimo_diario'],
      ['mensal', 'Mensal'], ['modalidade histórica', 'modalidade histórica'], ['quinzenal', 'Quinzenal'], ['semanal', 'Semanal'], ['tabela_price', 'Price'],
    ]);
    expect(tab(tree, 'todos').props['aria-pressed']).toBe(true);
    expect(treeNodes(tree, n => n.type === 'select' && n.props.value === 'todos')).toHaveLength(4);
    expect(text(tree)).toContain('Os filtros afetam apenas os empréstimos validados.');
    expect(rotuloModalidade121('emprestimo_diario')).toBe('emprestimo_diario');
    expect(rotuloModalidade121('diario', 'es')).toBe('Diario');
    expect(rotuloModalidade121('__proto__')).toBe('__proto__');
  });

  it('details nativo mantém filtros no DOM sem onToggle, unmount ou mudança automática', () => {
    const app = mount();
    const tree = app.render();
    const details = treeNodes(tree, n => n.type === 'details' && treeNodes(n, child => child.type === 'summary' && text(child) === 'Filtros avançados e organização').length > 0);
    expect(details).toHaveLength(1);
    expect(details[0].props.open).toBeUndefined();
    expect(details[0].props.onToggle).toBeUndefined();
    expect(treeNodes(details[0], n => n.type === 'select')).toHaveLength(4);
    const search = treeNodes(tree, n => n.type === 'input' && n.props.type === 'search')[0];
    expect(treeNodes(details[0], n => n === search)).toHaveLength(0);
    const original = exportProps(tree).filtros;
    expect(exportProps(app.render()).filtros).toEqual(original);
  });

  it('handlers usam helper real; indisponível, coverage, totais e dados da exportação não são recalculados', () => {
    const app = mount();
    const initial = app.render();
    const before = JSON.stringify(app.props.data);
    const check = (tree: any, filtros: Partial<controles67.Filtros67>) => {
      const f: controles67.Filtros67 = { arquivo: 'operacional', busca: '', modalidade: 'todos', statusObrigacao: 'todos', vencimento: 'todos', cobrador: 'todos', etiqueta: 'todos', ...filtros };
      const expected = controles67.filtrarLista67(app.props.data, f);
      expect(ids(tree)).toEqual(expected.map(i => i.id));
      expect(ids(tree)).toContain(42);
      expect(textoCoverage(tree)).toBe(textoCoverage(initial));
      expect(textoTotais(tree)).toBe(textoTotais(initial));
      expect(exportProps(tree).data).toBe(app.props.data);
      expect(exportProps(tree).items).toEqual(expected);
      expect(exportProps(tree).filtros.modalidade).toBe(f.modalidade);
      expect(JSON.stringify(app.props.data)).toBe(before);
    };
    check(initial, {});
    tab(initial, 'diario').props.onClick();
    let tree = app.render();
    check(tree, { modalidade: 'diario' });
    expect(ids(tree)).toEqual([2, 42]);
    expect(tab(tree, 'diario').props['aria-pressed']).toBe(true);
    tab(tree, 'emprestimo_diario').props.onClick();
    tree = app.render();
    check(tree, { modalidade: 'emprestimo_diario' });
    expect(ids(tree)).toEqual([6, 42]);
    treeNodes(tree, n => n.type === 'input' && n.props.type === 'search')[0].props.onChange({ target: { value: 'sem cliente' } });
    tree = app.render();
    check(tree, { modalidade: 'emprestimo_diario', busca: 'sem cliente' });
    expect(ids(tree)).toEqual([42]);
    button(tree, 'Limpar filtros').props.onClick();
    tree = app.render();
    button(tree, 'Histórico').props.onClick();
    check(app.render(), { arquivo: 'historico' });
    button(app.render(), 'Todos').props.onClick();
    check(app.render(), { arquivo: 'todos' });
    expect(candidatoCobranca64(app.props.data.items.find(i => i.id === 42)!)).toBe(false);
    expect(candidatoCobranca64(app.props.data.items.find(i => i.id === 8)!)).toBe(false);
    expect(candidatoCobranca64(app.props.data.items[0])).toBe(true);
    expect(app.props.onRefresh).not.toHaveBeenCalled();
  });

  it('trocar modalidade limpa a seleção e fecha editor usando os handlers reais', () => {
    let editorProps: any;
    const renderCobranca = vi.fn(() => null);
    const app = mount({ renderCobranca, renderEtiquetas: props => { editorProps = props; return null; } });
    button(app.render(), 'Selecionar para cobrar').props.onClick();
    button(app.render(), 'Selecionar visíveis').props.onClick();
    let tree = app.render();
    expect(renderCobranca.mock.lastCall?.[0].contratoIds).toEqual([1, 2, 3, 4, 5, 6, 7]);
    tab(tree, 'diario').props.onClick();
    tree = app.render();
    expect(text(tree)).toContain('0 de 20 selecionados');
    button(tree, 'Editar etiquetas # 2').props.onClick();
    tree = app.render();
    expect(editorProps.editor.contratoId).toBe(2);
    const oldEditorProps = editorProps;
    tab(tree, 'mensal').props.onClick();
    editorProps = undefined;
    tree = app.render();
    expect(editorProps).toBeUndefined();
    expect(ids(tree)).toEqual([1, 42]);
    button(tree, 'Gerenciar catálogo próprio').props.onClick();
    app.render();
    expect(editorProps.editor).toBeNull();
    expect(oldEditorProps.editor.contratoId).toBe(2);
  });

  it('recusa a troca durante lote e etiquetas mesmo chamando o handler de um botão disabled', () => {
    let lote: any;
    let editor: any;
    const app = mount({ renderCobranca: props => { lote = props; return null; }, renderEtiquetas: props => { editor = props; return null; } });
    button(app.render(), 'Selecionar para cobrar').props.onClick();
    button(app.render(), 'Selecionar visíveis').props.onClick();
    app.render();
    lote.onBusy(true);
    let tree = app.render();
    expect(tab(tree, 'diario').props.disabled).toBe(true);
    tab(tree, 'diario').props.onClick();
    tree = app.render();
    expect(tab(tree, 'todos').props['aria-pressed']).toBe(true);
    expect(lote.contratoIds).toHaveLength(7);
    lote.onBusy(false);
    button(app.render(), 'Gerenciar catálogo próprio').props.onClick();
    app.render();
    editor.onBusy(true);
    tree = app.render();
    expect(tab(tree, 'diario').props.disabled).toBe(true);
    tab(tree, 'diario').props.onClick();
    tree = app.render();
    expect(tab(tree, 'todos').props['aria-pressed']).toBe(true);
    expect(ids(tree)).toEqual([1, 2, 3, 4, 5, 6, 7, 42]);
    editor.onBusy(false);
    tab(app.render(), 'diario').props.onClick();
    expect(ids(app.render())).toEqual([2, 42]);
  });

  it('AST preserva exatamente candidato, mudarFiltro, cobertura/totais e props de exportação da base', () => {
    const old = oldAst('components/EmprestimosListaSegura.tsx');
    const now = source('components/EmprestimosListaSegura.tsx');
    expect(code(now, 'candidatoCobranca64')).toBe(code(old, 'candidatoCobranca64'));
    for (const name of ['mudarFiltro', 'items', 'totals', 'modalidades']) {
      expect(variable(now, name).getText(now)).toBe(variable(old, name).getText(old));
    }
    for (const tag of ['ExportarLista66']) {
      expect(nodes(now, n => jsxTag(n, tag)).map(n => n.getText(now))).toEqual(nodes(old, n => jsxTag(n, tag)).map(n => n.getText(old)));
    }
    const coverageReads = (ast: ts.SourceFile) => nodes(ast, n => ts.isPropertyAccessExpression(n) && n.expression.getText(ast) === 'data.coverage').map(n => n.getText(ast));
    expect(coverageReads(now)).toEqual(coverageReads(old));
  });
});

describe('Navegação121: desktop, mobile e koletor sem alteração de guardas', () => {
  it('executa o callback real de filtro koletor e permite somente ajuda além das rotas anteriores', () => {
    const ast = source('components/DashboardLayout.tsx');
    const current = variable(ast, 'filteredMenuItems');
    const previousAst = oldAst('components/DashboardLayout.tsx');
    const previous = variable(previousAst, 'filteredMenuItems');
    const paths = ['/dashboard', '/clientes', '/emprestimos', '/parcelas', '/calendario', '/whatsapp', '/configuracoes', '/ajuda', '/perfil', '/admin/login-logs', '/caixa'];
    const menus = paths.map(path => ({ path }));
    const filter = (node: ts.VariableDeclaration, owner: ts.SourceFile, perfil: string) => compile(`return (${node.initializer!.getText(owner)});`, { menuItems: menus, myPerfil: perfil });
    expect(filter(current, ast, 'koletor').map((i: any) => i.path)).toEqual([...filter(previous, previousAst, 'koletor').map((i: any) => i.path), '/ajuda']);
    expect(filter(current, ast, 'user')).toEqual(filter(previous, previousAst, 'user'));
    const menu = variable(ast, 'menuItems');
    const entries = nodes(menu, n => ts.isObjectLiteralExpression(n) && n.properties.some(p => ts.isPropertyAssignment(p) && p.name.getText(ast) === 'path' && ts.isStringLiteral(p.initializer) && p.initializer.text === '/ajuda'));
    expect(entries).toHaveLength(1);
    const renderMenu = code(ast, 'DashboardLayoutContent');
    expect(renderMenu).toContain('displayMenuItems.map');
    expect(renderMenu).toContain('onClick={() => setLocation(item.path)}');
  });

  it('executa MobileHeader real em SSR com Ajuda focável para ambos os idiomas', () => {
    const ast = source('components/DashboardLayout.tsx');
    for (const language of ['pt-BR', 'es']) {
      const textos = conteudoAjuda121(language).textos;
      const header = compile(`${code(ast, 'MobileHeader')}\nreturn MobileHeader;`, {
        React, MarcaCobraPro129, ThemeToggle130: () => React.createElement('button', { type: 'button', 'aria-label': 'tema130' }), CircleHelp: () => React.createElement('svg', { 'aria-hidden': true }), useLocation: () => ['/ajuda', vi.fn()],
      });
      const html = renderToStaticMarkup(React.createElement(header, { menuItems: [{ path: '/ajuda', label: textos.menu }] }));
      expect(html).toContain('href="/ajuda"');
      expect(html).toContain('aria-current="page"');
      expect(html).toContain(textos.menu);
      expect(html).toContain('min-h-11');
    }
    const layout = code(ast, 'DashboardLayout');
    expect(layout).toContain('<MobileHeader menuItems={menuItems} />');
  });

  it('guarda, reconsulta manual e espera de sessão permanecem idênticas à base', () => {
    const before = oldAst('components/DashboardLayout.tsx');
    const after = source('components/DashboardLayout.tsx');
    const trecho = (ast: ts.SourceFile) => {
      const fn = nodes(ast, n => ts.isFunctionDeclaration(n) && n.name?.text === 'DashboardLayout')[0] as ts.FunctionDeclaration;
      // Comparação estrutural das instruções entre o primeiro useEffect e o ramo mobile.
      const statements = [...fn.body!.statements];
      const start = statements.findIndex(n => ts.isExpressionStatement(n) && ts.isCallExpression(n.expression) && n.expression.expression.getText(ast) === 'useEffect');
      const end = statements.findIndex(n => ts.isIfStatement(n) && n.expression.getText(ast) === 'isMobile');
      expect(start).toBeGreaterThanOrEqual(0);
      expect(end).toBeGreaterThan(start);
      return statements.slice(start, end).map(n => n.getText(ast));
    };
    expect(trecho(after)).toEqual(trecho(before));
  });
});
