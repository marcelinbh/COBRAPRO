// @vitest-environment node
// Prepared130: deltas literais restauram arquivos INTEIROS da BASE7f38.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { code, compile, Hooks, nodes, source, treeNodes, text } from '../client/src/lib/r1BoundaryHarness';
import { inverses130, restoreText130 } from './inverses130';

const BASE130 = '7f38bf1caab36cc56e308f64dfe40fe56481b7db';
const sha = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const original = (file: string) => execFileSync('git', ['show', `${BASE130}:${file}`], { cwd: new URL('../', import.meta.url), encoding: 'utf8' });
function restore130(file: keyof typeof inverses130) {
  const current = restoreText130(file, read(file));
  const inverse = inverses130[file];
  expect(sha(current)).toBe(inverse.baseSha256);
  expect(current).toBe(original(file));
  return current;
}
function layoutFixture130(mobile: boolean) {
  const ast = source('components/DashboardLayout.tsx'); const hooks = new Hooks();
  let auth: any = { user: null, loading: false, error: null };
  const refresh = vi.fn(async () => undefined), navigate = vi.fn(), timers: any[] = [];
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
    setTimeout: (fn: any, delay: number) => { timers.push({ fn, delay }); return timers.length; }, clearTimeout: vi.fn(),
    conteudoAjuda121: () => ({ textos: { menu: 'Ajuda' } }),
    ObservacaoDisponibilidade109: 'ObservacaoDisponibilidade109', DashboardLayoutSkeleton: 'DashboardLayoutSkeleton',
    MobileHeader: 'MobileHeader', BottomNav: 'BottomNav', SidebarProvider: 'SidebarProvider', DashboardLayoutContent: 'DashboardLayoutContent',
    WorkspaceThemeScope130: 'WorkspaceThemeScope130',
    ContextoObservacoes109: { Provider: 'Provider109' }, ObservacaoConsultas109: 'ObservacaoConsultas109', Button: 'Button',
  });
  return { render: () => hooks.render(component, { children: React.createElement('p', { 'data-protected130': true }, 'protected') }),
    hooks, refresh, navigate, timers, setAuth: (next: any) => { auth = next; } };
}

describe('Theme130 preservação inteira da BASE7f38', () => {
  it.each(Object.keys(inverses130) as (keyof typeof inverses130)[])('inversa literal única restaura bytes e SHA integral: %s', file => { restore130(file); });
  it('guardas, retry30s, menu/filtro, provider109, drag/logout e App rotas permanecem iguais', () => {
    const ast = source('components/DashboardLayout.tsx');
    const oldText = restore130('client/src/components/DashboardLayout.tsx');
    const old = ts.createSourceFile('layout.tsx', oldText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const guard = (a: ts.SourceFile) => {
      const fn = nodes(a, n => ts.isFunctionDeclaration(n) && n.name?.text === 'DashboardLayout')[0] as ts.FunctionDeclaration;
      const statements = [...fn.body!.statements], end = statements.findIndex(n => ts.isIfStatement(n) && n.expression.getText(a) === 'isMobile');
      return statements.slice(0, end).map(n => n.getText(a));
    };
    expect(guard(ast)).toEqual(guard(old));
    expect(code(ast, 'DashboardLayoutContent')).toBe(code(old, 'DashboardLayoutContent'));
    expect(code(source('App.tsx'), 'Router')).toBe(code(ts.createSourceFile('app.tsx', original('client/src/App.tsx'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), 'Router'));
    for (const file of ['client/src/components/BottomNav.tsx', 'client/src/index.css', 'client/src/pages/Dashboard108.tsx']) expect(read(file)).toBe(original(file));
  });
  it('marca/listas/recursos129 não mudam; nenhum novo key/theme/provider inline/query', () => {
    const now = source('components/Workspace129.tsx');
    const old = ts.createSourceFile('workspace.tsx', original('client/src/components/Workspace129.tsx'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    for (const fn of ['MarcaCobraPro129', 'ListaRecursos129', 'Recursos129']) expect(code(now, fn)).toBe(code(old, fn));
    const theme = read('client/src/components/Theme130.tsx');
    expect(theme).not.toMatch(/useQuery|useMutation|trpc|fetch\(|addEventListener|refetch|setLocation/);
    expect(theme).toContain('return null;');
    for (const file of Object.keys(inverses130)) expect(read(file)).not.toMatch(/key=\{theme\}|key=\{.*theme.*\}|component=\{\(.*=>/);
    expect(read('client/src/App.tsx')).toContain('<ThemeProvider defaultTheme="dark" switchable>');
    expect(read('client/src/App.tsx')).not.toContain('<Toaster richColors theme="dark"');
  });
});

describe('Theme130 guardas reais do layout com binding aditivo', () => {
  for (const mobile of [true, false]) {
    it.each([null, { id: 41, role: 'user' }, { id: 41, role: 'admin' }])(`erro não monta scope/children; mobile=${mobile}, user=%j`, user => {
      const f = layoutFixture130(mobile); f.setAuth({ user, loading: false, error: Error('failure') });
      const tree = f.render(); expect(treeNodes(tree, n => n.type === 'WorkspaceThemeScope130')).toHaveLength(0);
      expect(treeNodes(tree, n => n.props?.['data-protected130'])).toHaveLength(0); expect(f.navigate).not.toHaveBeenCalled();
    });
    it(`loading/30s/ausência não montam scope, sessão válida monta uma vez; mobile=${mobile}`, () => {
      const f = layoutFixture130(mobile); f.setAuth({ user: { id: 41 }, loading: true, error: null });
      expect(treeNodes(f.render(), n => n.type === 'WorkspaceThemeScope130')).toHaveLength(0); f.hooks.flush();
      expect(f.timers[0].delay).toBe(30_000); f.timers[0].fn();
      expect(treeNodes(f.render(), n => n.props?.role === 'status')).toHaveLength(1);
      expect(treeNodes(f.render(), n => n.type === 'WorkspaceThemeScope130')).toHaveLength(0);
      f.setAuth({ user: null, loading: false, error: null }); expect(treeNodes(f.render(), n => n.type === 'WorkspaceThemeScope130')).toHaveLength(0);
      f.hooks.flush(); expect(f.navigate).toHaveBeenCalledWith('/');
      for (const role of ['user', 'admin']) {
        f.setAuth({ user: { id: 41, role }, loading: false, error: null }); const tree = f.render();
        expect(treeNodes(tree, n => n.type === 'WorkspaceThemeScope130')).toHaveLength(1);
        expect(treeNodes(tree, n => n.type === 'Provider109')[0].props.value).toBe(role !== 'admin');
        expect(treeNodes(tree, n => n.type === 'ObservacaoConsultas109')[0].props.key).toBe('41:/dashboard');
      }
    });
    it(`retry mutex original permanece somente manual; mobile=${mobile}`, async () => {
      const f = layoutFixture130(mobile); f.setAuth({ user: null, loading: false, error: Error('failure') });
      const button = treeNodes(f.render(), n => n.type === 'Button' && text(n) === 'Reconsultar sessão')[0];
      await Promise.all([button.props.onClick(), button.props.onClick()]); expect(f.refresh).toHaveBeenCalledTimes(1);
    });
  }
  it('MobileHeader real conserva logo e help e insere um toggle simples sem novos hooks/query', () => {
    const ast = source('components/DashboardLayout.tsx');
    for (const label of ['Ajuda', 'Ayuda']) {
      const Header = compile(`${code(ast, 'MobileHeader')}\nreturn MobileHeader;`, {
        React, useLocation: () => ['/ajuda', vi.fn()],
        MarcaCobraPro129: () => React.createElement('span', { 'data-logo130': true }, 'CobraPro'),
        ThemeToggle130: () => React.createElement('button', { type: 'button', 'aria-label': 'tema130' }),
        CircleHelp: () => React.createElement('svg', { 'aria-hidden': true }),
      });
      const html = renderToStaticMarkup(React.createElement(Header, { menuItems: [{ path: '/ajuda', label }] }));
      expect(html).toContain('data-logo130'); expect(html).toContain('href="/ajuda"'); expect(html).toContain('aria-current="page"');
      expect(html).toContain(label); expect(html).toContain('min-h-11'); expect(html.match(/aria-label="tema130"/g)).toHaveLength(1);
    }
  });
});

describe('Theme130 CSS: escopo, portais, contraste e geometria129', () => {
  const css = read('client/src/components/theme130.css'), workspace = read('client/src/components/workspace129.css');
  it('tokens claros/escuros no html autenticado alcançam todos os portais sem :root público', () => {
    expect(css).toContain('html[data-workspace130="light"]'); expect(css).toContain('html[data-workspace130="dark"]');
    for (const color of ['#f4f6f3', '#ffffff', '#21372e', '#14231d', '#1c2f26', '#ecf4ee']) expect(css).toContain(color);
    for (const token of ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'muted', 'muted-foreground', 'border', 'input']) expect(css).toContain('--' + token + ':');
    expect(css).not.toMatch(/:root\s*\{|\.dark\s*\{|body\s*\{/);
    expect(css).not.toMatch(/--(?:primary|destructive|success|warning|chart-\d)(?:-foreground)?:/);
    expect(workspace).not.toMatch(/--(?:primary|destructive|success|warning|chart-\d)(?:-foreground)?:/);
    expect(css).toContain('color-scheme: light'); expect(css).toContain('color-scheme: dark');
  });
  it('CSS129 só converte tokens/cores: desfazer var fallback restaura todo arquivo original', () => {
    const restored = workspace.replace(/var\(--[\w-]+, (#[\da-fA-F]+)\)/g, '$1');
    expect(restored).toBe(original('client/src/components/workspace129.css'));
    expect(workspace).toContain('width: 129.9492385787%'); expect(workspace).toContain('left: -14.9746192893%'); expect(workspace).toContain('top: -42.1461897356%');
  });
  it('bottom inativo claro, foco/44px e faixa de wordmark mantêm contraste seletivo', () => {
    expect(css).toContain('.cp-mobile-bottom129 button:not([aria-current="page"]) { color: var(--muted-foreground); }');
    expect(css).toContain('.cp-resources129 .cp-brand129'); expect(css).toContain('background: #183b2e;');
    expect(css).toContain('width: 44px;'); expect(css).toContain('min-width: 44px;'); expect(css).toContain('height: 44px;');
    expect(css).toContain(':focus-visible'); expect(css).toContain('flex-shrink: 0;');
    const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    const luminance = (hex: string) => rgb(hex).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    const contrast = (a: string, b: string) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    for (const [fg, bg] of [['#21372e', '#ffffff'], ['#586b60', '#ffffff'], ['#586b60', '#f4f6f3'], ['#ecf4ee', '#1c2f26'], ['#b0c2b6', '#1c2f26'], ['#d9e8df', '#183b2e']]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
