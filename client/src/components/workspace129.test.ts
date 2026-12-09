// @vitest-environment node
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { execFileSync } from 'node:child_process';
import { restoreText130 } from '../../../test130/inverses130';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { code, compile, Hooks, nodes, source, text, treeNodes } from '../lib/r1BoundaryHarness';
import { GRUPOS129, CAMINHOS_KOLETOR129, caminhoAtivo129, filtrarMenuKoletor129, filtrarRecursos129, grupoDoCaminho129, itemAtivo129, organizarMenu129, textosNavegacao129, tituloGrupo129 } from '../lib/navegacao129';

const state = vi.hoisted(() => ({ idioma: 'pt-BR', location: '/emprestimos/42' }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: state.idioma }, t: (key: string) => key }) }));
vi.mock('wouter', () => ({ useLocation: () => [state.location, vi.fn()], Link: (props: any) => React.createElement('a', props) }));
import { ListaRecursos129, MarcaCobraPro129, LOGO_OFICIAL129 } from './Workspace129';
const BASE = 'ae23f42bb1cc5f3f7f769dffac5acb565f50e0c8';
const before = (file: string) => ts.createSourceFile(file, execFileSync('git', ['show', `${BASE}:client/src/${file}`], { encoding: 'utf8' }), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const variable = (ast: ts.SourceFile, name: string) => {
  const found = nodes(ast, n => ts.isVariableDeclaration(n) && n.name.getText(ast) === name) as ts.VariableDeclaration[];
  expect(found, name).toHaveLength(1); return found[0];
};
const entries = GRUPOS129.flatMap(g => g.paths.map(path => ({ path, label: path === '/emprestimos' ? 'Empréstimos' : path.slice(1), icon: (props: any) => React.createElement('svg', props) })));

function layoutFixture(mobile = false) {
  const ast = source('components/DashboardLayout.tsx');
  const hooks = new Hooks();
  let auth: any = { user: null, loading: false, error: null };
  const navigate = vi.fn(); const refresh = vi.fn(async () => undefined);
  const timers: { fn: () => void; delay: number }[] = [];
  const icons: Record<string, string> = {};
  for (const imp of ast.statements) if (ts.isImportDeclaration(imp) && (imp.moduleSpecifier as ts.StringLiteral).text === 'lucide-react') {
    const names = imp.importClause?.namedBindings;
    if (names && ts.isNamedImports(names)) for (const item of names.elements) icons[item.name.text] = item.name.text;
  }
  const component = compile(`${code(ast, 'DashboardLayout')}\nreturn DashboardLayout;`, {
    ...hooks.bindings(), ...icons,
    useTranslation: () => ({ t: (key: string, options?: any) => options?.defaultValue ?? key, i18n: { language: 'pt-BR' } }),
    useAuth: () => ({ ...auth, refresh }), useIsMobile: () => mobile, useLocation: () => ['/dashboard', navigate],
    SIDEBAR_WIDTH_KEY: 'sidebar-width', DEFAULT_WIDTH: 280, MIN_WIDTH: 200, MAX_WIDTH: 480,
    localStorage: { getItem: () => null, setItem: vi.fn() },
    setTimeout: (fn: () => void, delay: number) => { timers.push({ fn, delay }); return timers.length; }, clearTimeout: vi.fn(),
    conteudoAjuda121: () => ({ textos: { menu: 'Ajuda' } }),
    ObservacaoDisponibilidade109: 'ObservacaoDisponibilidade109', DashboardLayoutSkeleton: 'DashboardLayoutSkeleton',
    WorkspaceThemeScope130: 'WorkspaceThemeScope130', MobileHeader: 'MobileHeader', BottomNav: 'BottomNav', SidebarProvider: 'SidebarProvider', DashboardLayoutContent: 'DashboardLayoutContent',
    ContextoObservacoes109: { Provider: 'Provider109' }, ObservacaoConsultas109: 'ObservacaoConsultas109', Button: 'Button',
  });
  const render = () => hooks.render(component, { children: React.createElement('article', { 'data-protected': true }, 'Conteúdo protegido') });
  return { render, hooks, timers, refresh, navigate, setAuth: (next: any) => { auth = next; } };
}

function mobileFixture(perfil: unknown = null) {
  const ast = source('components/BottomNav.tsx'); const hooks = new Hooks();
  const navigate = vi.fn(); const logout = vi.fn(); const query = vi.fn(() => ({ data: perfil }));
  const component = compile(`${code(ast, 'BottomNav')}\nreturn BottomNav;`, {
    ...hooks.bindings(), useLocation: () => ['/emprestimos/42', navigate], useAuth: () => ({ user: { id: 41, name: 'Titular' }, logout }),
    useTranslation: () => ({ i18n: { language: 'pt-BR' } }), trpc: { cobradores: { me: { useQuery: query } } },
    PRIMARY_PATHS129: ['/dashboard', '/emprestimos', '/parcelas', '/clientes'], filtrarMenuKoletor129, itemAtivo129, textosNavegacao129,
    MoreHorizontal: 'MoreHorizontal', LogOut: 'LogOut', Search: 'Search', Sheet: 'Sheet', SheetContent: 'SheetContent', SheetDescription: 'SheetDescription',
    SheetHeader: 'SheetHeader', SheetTitle: 'SheetTitle', DropdownMenu: 'DropdownMenu', DropdownMenuTrigger: 'DropdownMenuTrigger', DropdownMenuContent: 'DropdownMenuContent', DropdownMenuItem: 'DropdownMenuItem',
    Avatar: 'Avatar', AvatarFallback: 'AvatarFallback', MarcaCobraPro129: 'MarcaCobraPro129', ListaRecursos129: 'ListaRecursos129',
  });
  return { render: () => hooks.render(component, { menuItems: entries }), navigate, logout, query };
}

describe('Workspace129: preservação de rotas e grupos', () => {
  it('organiza as oito áreas sem remover, criar, duplicar ou reconstruir itens', () => {
    const input = Object.freeze([...entries].reverse()); const out = organizarMenu129(input);
    expect(GRUPOS129).toHaveLength(8); expect(out).toHaveLength(input.length); expect(new Set(out)).toEqual(new Set(input));
    expect(out.map(x => x.path)).toEqual(GRUPOS129.flatMap(g => input.filter(i => grupoDoCaminho129(i.path).id === g.id).map(i => i.path))); expect(input[0]).toBe(entries.at(-1));
  });
  it('todas as rotas do menu original continuam representadas nos grupos e no App real', () => {
    const ast = source('components/DashboardLayout.tsx'); const old = before('components/DashboardLayout.tsx');
    expect(variable(ast, 'menuItems').getText(ast)).toBe(variable(old, 'menuItems').getText(old));
    const paths = nodes(variable(ast, 'menuItems'), n => ts.isPropertyAssignment(n) && n.name.getText(ast) === 'path').map(n => ((n as ts.PropertyAssignment).initializer as ts.StringLiteral).text);
    const app = source('App.tsx').getFullText();
    expect(new Set(entries.map(i => i.path))).toEqual(new Set(paths));
    for (const path of paths) expect(app).toContain(`path="${path}"`);
    expect(variable(ast, 'filteredMenuItems').getText(ast)).toBe(variable(old, 'filteredMenuItems').getText(old));
  });
  it.each(['pt-BR', 'es', 'es-AR'])('busca real sem acentos e rótulos por grupo em %s', idioma => {
    expect(filtrarRecursos129(entries, 'emprestimos').map(i => i.path)).toContain('/emprestimos');
    expect(filtrarRecursos129(entries, 'cobranca parcelas').map(i => i.path)).toEqual(['/parcelas']);
    expect(filtrarRecursos129(entries, 'zz__ausente')).toEqual([]);
    expect(filtrarRecursos129(entries, '  ')).toEqual(entries);
    expect(textosNavegacao129(idioma).recursos).toBe(idioma.startsWith('es') ? 'Todos los recursos' : 'Todos os recursos');
    expect(tituloGrupo129(grupoDoCaminho129('/caixa'), idioma)).toBe(idioma.startsWith('es') ? 'Finanzas' : 'Financeiro');
  });
  it('caminhos futuros ficam no grupo de administração sem se perder e filtro não expande acessos', () => {
    const custom = [{ path: '/futuro', label: 'Nova função' }]; expect(organizarMenu129(custom)).toEqual(custom);
    expect(filtrarMenuKoletor129(entries, 'koletor').map(i => i.path).sort()).toEqual([...CAMINHOS_KOLETOR129].sort());
    expect(filtrarMenuKoletor129(entries, 'gestor')).toEqual(entries); expect(filtrarMenuKoletor129([], null)).toEqual([]);
  });
  it.each(['/emprestimos', '/emprestimos/novo', '/emprestimos/42?tab=x', '/emprestimos/42#manutencao'])('marca ativo empréstimos em %s', path => expect(caminhoAtivo129(path, '/emprestimos')).toBe(true));
  it('não confunde prefixos e escolhe a rota mais específica sem mudar input', () => {
    expect(caminhoAtivo129('/emprestimos-outro', '/emprestimos')).toBe(false);
    const items = [{ path: '/clientes', label: 'Clientes' }, { path: '/clientes/42', label: 'Ficha' }];
    expect(itemAtivo129(items, '/clientes/42')).toBe(items[1]); expect(items.map(i => i.label)).toEqual(['Clientes', 'Ficha']);
  });
});

describe('Workspace129: marca oficial, catálogo real e mobile', () => {
  it('SSR usa exclusivamente a imagem oficial e preserva sua proporção', () => {
    const html = renderToStaticMarkup(React.createElement(MarcaCobraPro129)); expect(html).toContain(LOGO_OFICIAL129); expect(html).toContain('alt="CobraPro"');
    expect(html).toContain('width="2048"'); expect(html).toContain('height="1143"'); expect(html).toContain('2.0');
  });
  it('SSR do catálogo recebe apenas itens permitidos, com hrefs reais e ativo de ficha', () => {
    const permitted = filtrarMenuKoletor129(entries, 'koletor');
    const html = renderToStaticMarkup(React.createElement(ListaRecursos129, { menuItems: permitted }));
    expect([...html.matchAll(/href="([^"]+)"/g)].map(m => m[1])).toEqual(permitted.map(i => i.path));
    expect(html).toContain('href="/emprestimos" aria-current="page"'); expect(html).not.toContain('href="/caixa"');
    expect(html).not.toContain('href="/admin/login-logs"');
  });
  it('sem resultado apresenta estado explícito em vez de rota fictícia', () => {
    const html = renderToStaticMarkup(React.createElement(ListaRecursos129, { menuItems: entries, busca: 'zz__ausente' }));
    expect(html).toContain('Nenhum recurso encontrado.'); expect(html).not.toContain('href=');
  });
  it('mobile reutiliza o menu recebido e filtra perfil koletor do mesmo proprietário', () => {
    const f = mobileFixture({ user_id: 41, perfil: 'koletor' }); const tree = f.render();
    expect(treeNodes(tree, n => n.type === 'ListaRecursos129')[0].props.menuItems.map((i: any) => i.path).sort()).toEqual([...CAMINHOS_KOLETOR129].sort());
    expect(f.query).toHaveBeenCalledWith(undefined, { enabled: true, retry: false, refetchOnWindowFocus: false });
    expect(f.logout).not.toHaveBeenCalled(); expect(f.navigate).not.toHaveBeenCalled();
  });
  it('mobile não usa perfil de owner diferente e não inventa itens fora do menu recebido', () => {
    const f = mobileFixture({ user_id: 99, perfil: 'koletor' });
    expect(treeNodes(f.render(), n => n.type === 'ListaRecursos129')[0].props.menuItems).toEqual(entries);
    const src = source('components/BottomNav.tsx').getFullText(); expect(src).not.toContain('allMenuItems'); expect(src).not.toContain('primaryNavItems');
  });
  it('handlers reais mobile abrem/fecham menu, limpam busca e navegam sem chamar financeiro', () => {
    const f = mobileFixture(); let tree = f.render();
    const more = treeNodes(tree, n => n.type === 'button' && text(n) === 'Mais')[0]; more.props.onClick();
    tree = f.render(); expect(treeNodes(tree, n => n.type === 'Sheet')[0].props.open).toBe(true);
    treeNodes(tree, n => n.type === 'input')[0].props.onChange({ target: { value: 'caixa' } });
    tree = f.render(); expect(treeNodes(tree, n => n.type === 'ListaRecursos129')[0].props.busca).toBe('caixa');
    treeNodes(tree, n => n.type === 'ListaRecursos129')[0].props.onNavigate();
    tree = f.render(); expect(treeNodes(tree, n => n.type === 'Sheet')[0].props.open).toBe(false); expect(treeNodes(tree, n => n.type === 'input')[0].props.value).toBe('');
    const primary = treeNodes(tree, n => n.type === 'button' && text(n) === 'Empréstimos')[0]; primary.props.onClick(); expect(f.navigate).toHaveBeenCalledWith('/emprestimos'); expect(f.logout).not.toHaveBeenCalled();
  });
  it('logout real continua disponível e fecha o drawer sem reutilizar cadastro ou pagamento', () => {
    const f = mobileFixture(); const button = treeNodes(f.render(), n => n.type === 'button' && text(n).includes('Sair da conta'))[0]; button.props.onClick();
    expect(f.logout).toHaveBeenCalledTimes(1); expect(f.navigate).not.toHaveBeenCalled();
  });
});

describe('Workspace129: guardas da função real de layout', () => {
  it('todas as instruções de auth, erro, espera, retry e ausência permanecem byte exatas à base129', () => {
    const segment = (ast: ts.SourceFile) => {
      const fn = nodes(ast, n => ts.isFunctionDeclaration(n) && n.name?.text === 'DashboardLayout')[0] as ts.FunctionDeclaration;
      const statements = [...fn.body!.statements]; const end = statements.findIndex(n => ts.isIfStatement(n) && n.expression.getText(ast) === 'isMobile');
      return statements.slice(0, end).map(n => n.getText(ast));
    };
    expect(segment(source('components/DashboardLayout.tsx'))).toEqual(segment(before('components/DashboardLayout.tsx')));
  });
  for (const mobile of [false, true]) {
    it.each([null, { id: 41, role: 'user' }, { id: 41, role: 'admin' }])(`erro não monta children ou menus; mobile=${mobile}, user=%j`, user => {
      const f = layoutFixture(mobile); f.setAuth({ user, loading: false, error: new Error('falha') }); const tree = f.render();
      expect(treeNodes(tree, n => n.props?.['data-protected'])).toHaveLength(0); expect(treeNodes(tree, n => n.props?.role === 'alert')).toHaveLength(1);
      expect(f.navigate).not.toHaveBeenCalled(); expect(f.refresh).not.toHaveBeenCalled();
    });
    it(`loading e espera de30s não promovem cache; mobile=${mobile}`, () => {
      const f = layoutFixture(mobile); f.setAuth({ user: { id: 41, role: 'user' }, loading: true, error: null });
      expect(treeNodes(f.render(), n => n.type === 'DashboardLayoutSkeleton')).toHaveLength(1); f.hooks.flush();
      expect(f.timers).toHaveLength(1); expect(f.timers[0].delay).toBe(30_000); f.timers[0].fn();
      expect(treeNodes(f.render(), n => n.props?.role === 'status')).toHaveLength(1); expect(f.navigate).not.toHaveBeenCalled();
    });
    it(`sessão válida mantém observações por owner/location e exceção ADM; mobile=${mobile}`, () => {
      const f = layoutFixture(mobile);
      for (const role of ['user', 'admin']) { f.setAuth({ user: { id: 41, role }, loading: false, error: null }); const tree = f.render();
        expect(treeNodes(tree, n => n.props?.['data-protected'])).toHaveLength(1);
        expect(treeNodes(tree, n => n.type === 'Provider109')[0].props.value).toBe(role !== 'admin');
        expect(treeNodes(tree, n => n.type === 'ObservacaoConsultas109')[0].props.key).toBe('41:/dashboard');
      }
    });
  }
  it('somente ausência genuína redireciona à raiz e mantém conteúdo oculto', () => {
    const f = layoutFixture(); const tree = f.render(); f.hooks.flush(); expect(f.navigate).toHaveBeenCalledWith('/'); expect(treeNodes(tree, n => n.props?.['data-protected'])).toHaveLength(0);
  });
  it('retry executa o handler original com mutex de duplo gesto', async () => {
    const f = layoutFixture(); f.setAuth({ user: null, loading: false, error: new Error('falha') });
    const button = treeNodes(f.render(), n => n.type === 'Button' && text(n) === 'Reconsultar sessão')[0];
    await Promise.all([button.props.onClick(), button.props.onClick()]); expect(f.refresh).toHaveBeenCalledTimes(1);
  });
  it('não altera App/tema/servidor e não importa nenhum modelo fictício', () => {
    for (const file of ['client/src/App.tsx', 'client/src/contexts/ThemeContext.tsx', 'client/src/index.css', 'server/routers.ts', 'shared/emprestimosMultimodalCalculo.ts']) {
      const candidate130 = readFileSync(file);
      const restored130 = file === 'client/src/App.tsx' || file === 'client/src/contexts/ThemeContext.tsx'
        ? Buffer.from(restoreText130(file, candidate130.toString('utf8'))) : candidate130;
      expect(restored130).toEqual(execFileSync('git', ['show', `${BASE}:${file}`]));
    }
    for (const file of ['components/DashboardLayout.tsx', 'components/BottomNav.tsx', 'components/Workspace129.tsx']) expect(source(file).getFullText()).not.toMatch(/previa-2|model\.ts|fict[ií]ci|\bdemo\b/i);
  });
});
