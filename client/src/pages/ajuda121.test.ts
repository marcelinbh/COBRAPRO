// @vitest-environment node
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoriasAjuda121, conteudoAjuda121, filtrarGuiasAjuda121 } from '../lib/conteudoAjuda121';
import { code, compile, Hooks, nodes, source, text, treeNodes } from '../lib/r1BoundaryHarness';

const idioma = vi.hoisted(() => ({ atual: 'pt-BR' }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: idioma.atual } }) }));
import Ajuda121 from './Ajuda121';

const atributo = (elemento: ts.JsxSelfClosingElement, nome: string) =>
  elemento.attributes.properties.find((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText() === nome)?.initializer;
const routes = () => {
  const ast = source('App.tsx');
  return nodes(ast, n => ts.isJsxSelfClosingElement(n) && n.tagName.getText(ast) === 'Route') as ts.JsxSelfClosingElement[];
};
const caminhosReais = () => routes().flatMap(route => {
  const path = atributo(route, 'path');
  return path && ts.isStringLiteral(path) ? [path.text] : [];
});
const boundary = () => {
  const hooks = new Hooks();
  const component = compile(`${code(source('pages/Ajuda121.tsx'), 'Ajuda121')}\nreturn Ajuda121;`, {
    ...hooks.bindings(), categoriasAjuda121, conteudoAjuda121, filtrarGuiasAjuda121,
    useTranslation: () => ({ i18n: { language: idioma.atual } }),
  });
  const render = () => hooks.render(component);
  return { render };
};
const button = (tree: any, label: string) => {
  const found = treeNodes(tree, n => n.type === 'button' && text(n) === label);
  expect(found).toHaveLength(1);
  return found[0];
};

beforeEach(() => { idioma.atual = 'pt-BR'; });

describe('Ajuda121: conteúdo local bilíngue e busca real', () => {
  it.each(['pt-BR', 'es', 'es-AR'])('mantém pelo menos oito guias originais e seis categorias em %s', language => {
    const { guias, textos } = conteudoAjuda121(language);
    expect(guias.length).toBeGreaterThanOrEqual(8);
    expect(new Set(guias.map(g => g.id)).size).toBe(guias.length);
    expect([...new Set(guias.map(g => g.categoria))].sort()).toEqual([...categoriasAjuda121].sort());
    for (const g of guias) {
      expect(g.titulo.trim().length).toBeGreaterThan(10);
      expect(g.corpo.length).toBeGreaterThanOrEqual(2);
      expect(g.links.length).toBeGreaterThan(0);
      expect(textos.categoriasNomes[g.categoria]).toBeTruthy();
    }
    expect(JSON.stringify(guias)).not.toMatch(/CobraFácil|youtube|youtu\.be|<iframe|https?:|suporte@/i);
  });

  it('busca título e corpo sem acentos, combina palavras e categoria sem modificar os guias', () => {
    const { guias } = conteudoAjuda121('pt-BR');
    const before = JSON.stringify(guias);
    expect(filtrarGuiasAjuda121(guias, '   ')).toEqual(guias);
    expect(filtrarGuiasAjuda121(guias, 'DIARIO UNICA').map(g => g.id)).toEqual(['diario']);
    expect(filtrarGuiasAjuda121(guias, 'cronograma').map(g => g.id)).toEqual(['diario']);
    expect(filtrarGuiasAjuda121(guias, '', 'acesso').map(g => g.id)).toEqual(['sessao']);
    expect(filtrarGuiasAjuda121(guias, 'taxa', 'documentos')).toEqual([]);
    expect(filtrarGuiasAjuda121(guias, 'zzzz_inexistente')).toEqual([]);
    expect(filtrarGuiasAjuda121([], '', 'todas')).toEqual([]);
    expect(JSON.stringify(guias)).toBe(before);
    expect(conteudoAjuda121('idioma-desconhecido').textos.menu).toBe('Ajuda');
    expect(conteudoAjuda121('es-MX').textos.menu).toBe('Ayuda');
  });

  it('preserva instruções práticas e limitações sem prometer credor PDF já integrado', () => {
    const { guias } = conteudoAjuda121('pt-BR');
    const corpo = (id: string) => guias.find(g => g.id === id)!.corpo.join(' ');
    expect(corpo('novo')).toContain('centavos são opcionais');
    expect(corpo('diario')).toMatch(/taxa única[\s\S]*uma vez[\s\S]*referência[\s\S]*última parcela/);
    expect(corpo('receber')).toContain('conta do recebimento');
    expect(corpo('simulador')).toContain('não importa os valores financeiros');
    expect(corpo('pdf')).toContain('melhoria pendente');
    expect(corpo('filtros')).toMatch(/Indisponível não significa saldo zero[\s\S]*não recadastre/);
    expect(corpo('whatsapp')).toMatch(/até 20 contratos[\s\S]*não conecta aparelhos nem envia mensagens/);
    expect(corpo('timeout')).toMatch(/não repita o pagamento[\s\S]*pedido original/);
    expect(corpo('vinculos')).toMatch(/opcional[\s\S]*Contas ADM[\s\S]*não registra correção/);
    expect(corpo('sessao')).toMatch(/30 segundos[\s\S]*Reconsultar sessão[\s\S]*manual/);
    expect(corpo('sessao')).not.toMatch(/restart|reinici/i);
    const reconciliation = source('pages/ReconciliacaoVinculos115.tsx').getFullText();
    expect(reconciliation).toContain("auth.data?.role !== 'user'");
    expect(reconciliation).toContain('Documento ou registro original (opcional)');
    expect(reconciliation).toContain('<TutorialVerificacao117');
  });

  it('todos os links dos dois idiomas apontam para Route e APP_ROUTES reais', () => {
    const ast = source('App.tsx');
    const registro = nodes(ast, n => ts.isVariableDeclaration(n) && n.name.getText(ast) === 'APP_ROUTES')[0] as ts.VariableDeclaration;
    expect(registro).toBeDefined();
    expect(ts.isArrayLiteralExpression(registro.initializer!)).toBe(true);
    const paths = (registro.initializer as ts.ArrayLiteralExpression).elements.map(n => (n as ts.StringLiteral).text);
    for (const lang of ['pt-BR', 'es']) {
      const { guias, textos } = conteudoAjuda121(lang);
      for (const link of [...guias.flatMap(g => g.links), ...textos.atalhos]) {
        expect(link.href).toMatch(/^\/[a-z/-]+$/);
        expect(caminhosReais()).toContain(link.href);
        expect(paths).toContain(link.href);
      }
    }
  });
});

describe('Ajuda121: render e handlers da página real', () => {
  it.each(['pt-BR', 'es'])('SSR apresenta guias, busca rotulada e categorias acessíveis em %s', language => {
    idioma.atual = language;
    const { guias, textos } = conteudoAjuda121(language);
    const html = renderToStaticMarkup(React.createElement(Ajuda121));
    expect(html).toContain(textos.titulo);
    expect(html).toContain('type="search"');
    expect(html).toContain('htmlFor="ajuda121-busca"'.replace('htmlFor', 'for'));
    expect(html.match(/<article\b/g)).toHaveLength(guias.length);
    expect(html.match(/aria-pressed=/g)).toHaveLength(7);
    expect(html).toContain('href="/reconciliacao-vinculos"');
    expect(html).not.toMatch(/<form|<iframe|<video|dangerouslySetInnerHTML/);
  });

  it('executa os handlers originais de categoria, busca sem resultado e limpar', () => {
    const app = boundary();
    let tree = app.render();
    button(tree, 'Recebimentos').props.onClick();
    tree = app.render();
    expect(button(tree, 'Recebimentos').props['aria-pressed']).toBe(true);
    expect(treeNodes(tree, n => n.type === 'article')).toHaveLength(2);
    treeNodes(tree, n => n.type === 'input')[0].props.onChange({ target: { value: 'zzzz_inexistente' } });
    tree = app.render();
    expect(treeNodes(tree, n => n.type === 'article')).toHaveLength(0);
    expect(text(tree)).toContain('Nenhum guia encontrado.');
    button(tree, 'Limpar busca e categoria').props.onClick();
    tree = app.render();
    expect(treeNodes(tree, n => n.type === 'input')[0].props.value).toBe('');
    expect(button(tree, 'Todas as categorias').props['aria-pressed']).toBe(true);
    expect(treeNodes(tree, n => n.type === 'article')).toHaveLength(conteudoAjuda121().guias.length);
  });

  it('APP usa import real, Route e wrapper estável dentro do mesmo DashboardLayout', () => {
    const ast = source('App.tsx');
    const realImport = ast.statements.find(n => ts.isImportDeclaration(n) && (n.moduleSpecifier as ts.StringLiteral).text === './pages/Ajuda121') as ts.ImportDeclaration;
    expect(realImport.importClause?.name?.text).toBe('Ajuda121');
    const route = routes().filter(r => { const p = atributo(r, 'path'); return p && ts.isStringLiteral(p) && p.text === '/ajuda'; });
    expect(route).toHaveLength(1);
    const component = atributo(route[0], 'component') as ts.JsxExpression;
    expect(ts.isIdentifier(component.expression!)).toBe(true);
    expect(component.expression!.getText()).toBe('AjudaPage');
    const wrapper = nodes(ast, n => ts.isVariableDeclaration(n) && n.name.getText(ast) === 'AjudaPage')[0] as ts.VariableDeclaration;
    expect(ts.isArrowFunction(wrapper.initializer!)).toBe(true);
    const realWrapper = compile(`const AjudaPage = ${wrapper.initializer!.getText(ast)}; return AjudaPage;`, {
      React, Ajuda121, DashboardLayout: ({ children }: { children: React.ReactNode }) => React.createElement('main', { 'data-dashboard-protegido': true }, children),
    });
    const html = renderToStaticMarkup(React.createElement(realWrapper));
    expect(html).toContain('data-dashboard-protegido="true"');
    expect(html).toContain('Central de ajuda');
  });

  it('página e conteúdo não introduzem consultas, storage, writers ou HTML bruto', () => {
    for (const relative of ['pages/Ajuda121.tsx', 'lib/conteudoAjuda121.ts']) {
      const ast = source(relative);
      const imports = ast.statements.filter(ts.isImportDeclaration).map(n => (n.moduleSpecifier as ts.StringLiteral).text);
      expect(imports.join(' ')).not.toMatch(/trpc|server|query|mutation/);
      const forbidden = nodes(ast, n => ts.isIdentifier(n) && /^(fetch|XMLHttpRequest|useQuery|useMutation|mutate|mutateAsync|localStorage|sessionStorage|randomUUID|dangerouslySetInnerHTML)$/.test(n.text));
      expect(forbidden).toHaveLength(0);
    }
  });
});
