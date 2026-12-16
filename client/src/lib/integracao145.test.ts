import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ts from 'typescript';
import { filtrarMenuKoletor129, grupoDoCaminho129, itemAtivo129 } from './navegacao129';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../components/DashboardLayout.tsx', import.meta.url), 'utf8');
const tree = ts.createSourceFile('App.tsx', app, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const routes: Array<{ path: string; component: string }> = [];
const wrappers = new Map<string, string>();
function walk(node: ts.Node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isArrowFunction(node.initializer)) {
    wrappers.set(node.name.text, node.initializer.body.getText(tree));
  }
  if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(tree) === 'Route') {
    let path: string | undefined;
    let component: string | undefined;
    for (const attribute of node.attributes.properties) {
      if (!ts.isJsxAttribute(attribute) || !ts.isIdentifier(attribute.name)) continue;
      if (attribute.name.text === 'path' && attribute.initializer && ts.isStringLiteral(attribute.initializer)) path = attribute.initializer.text;
      if (attribute.name.text === 'component' && attribute.initializer && ts.isJsxExpression(attribute.initializer)) component = attribute.initializer.expression?.getText(tree);
    }
    if (path && component) routes.push({ path, component });
  }
  ts.forEachChild(node, walk);
}
walk(tree);

describe('integração145/146: rotas reais e navegação autenticada', () => {
  for (const [path, page] of [
    ['/emprestimos/excluidos', 'EmprestimosExcluidos145'],
    ['/emprestimos/excluidos/:exclusaoId', 'EmprestimosExcluidos145'],
    ['/caixa/fechamento', 'Fechamento146'],
  ] as const) {
    it(`${path} possui uma única rota dentro do DashboardLayout existente`, () => {
      const matches = routes.filter(r => r.path === path);
      expect(matches).toHaveLength(1);
      expect(wrappers.get(matches[0].component)).toBe(`<DashboardLayout><${page} /></DashboardLayout>`);
      expect(app).toContain(`"${path}"`);
    });
  }
  it('mantém a central e o detalhe de excluídos antes do parâmetro genérico de empréstimo', () => {
    const generic = routes.findIndex(r => r.path === '/emprestimos/:id');
    expect(generic).toBeGreaterThan(0);
    for (const path of ['/emprestimos/excluidos', '/emprestimos/excluidos/:exclusaoId']) {
      expect(routes.findIndex(r => r.path === path)).toBeLessThan(generic);
    }
  });
  it('resolve o fechamento antes da rota de Caixa sem substituir a página original', () => {
    expect(routes.findIndex(r => r.path === '/caixa/fechamento')).toBeLessThan(routes.findIndex(r => r.path === '/caixa'));
    expect(wrappers.get('CaixaPage')).toBe('<DashboardLayout><Caixa /></DashboardLayout>');
  });
  it('inclui as duas centrais nos grupos próprios', () => {
    expect(grupoDoCaminho129('/emprestimos/excluidos').id).toBe('emprestimos');
    expect(grupoDoCaminho129('/caixa/fechamento').id).toBe('financeiro');
    expect(layout).toContain('path: "/emprestimos/excluidos"');
    expect(layout).toContain('path: "/caixa/fechamento"');
  });
  it('preserva o filtro existente de koletor e mantém as centrais disponíveis para gestores', () => {
    const items = ['/dashboard', '/emprestimos', '/emprestimos/excluidos', '/caixa', '/caixa/fechamento'].map(path => ({ path, label: path }));
    expect(filtrarMenuKoletor129(items, 'koletor').map(r => r.path)).toEqual(['/dashboard', '/emprestimos']);
    for (const perfil of ['admin', 'gerente', undefined]) expect(filtrarMenuKoletor129(items, perfil)).toEqual(items);
  });
  it('destaca o item mais específico no detalhe, sem marcar só a área genérica', () => {
    const items = ['/emprestimos', '/emprestimos/excluidos', '/caixa', '/caixa/fechamento'].map(path => ({ path, label: path }));
    expect(itemAtivo129(items, '/emprestimos/excluidos/123?pagina=2')?.path).toBe('/emprestimos/excluidos');
    expect(itemAtivo129(items, '/caixa/fechamento?data=2026-12-15')?.path).toBe('/caixa/fechamento');
  });
});

describe('relatórios145 → conferência diária146', () => {
  it('oferece somente na visão fechamento um atalho para a rota real, sem executar comando financeiro', () => {
    const source = readFileSync(new URL('../pages/Relatorios.tsx', import.meta.url), 'utf8');
    const page = ts.createSourceFile('Relatorios.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const callbacks: ts.ArrowFunction[] = [];
    const guarded: ts.BinaryExpression[] = [];
    function visit(node: ts.Node) {
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && node.left.getText(page).replace(/\s/g, '') === "visao==='fechamento'" && node.right.getText(page).includes('Conferência diária')) guarded.push(node);
      if (ts.isJsxAttribute(node) && node.name.getText(page) === 'onClick' && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression && ts.isArrowFunction(node.initializer.expression) && node.initializer.expression.body.getText(page) === "navigate('/caixa/fechamento')") callbacks.push(node.initializer.expression);
      ts.forEachChild(node, visit);
    }
    visit(page);
    expect(guarded).toHaveLength(1);
    expect(callbacks).toHaveLength(1);
    expect(guarded[0].getText(page)).toContain(callbacks[0].getText(page));
    expect(callbacks[0].body.getText(page)).not.toMatch(/executar|mutate|conferir/);
    expect(routes.filter(r => r.path === '/caixa/fechamento')).toHaveLength(1);
  });
});
