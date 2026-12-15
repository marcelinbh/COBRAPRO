import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';

const root = resolve(process.cwd());
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('public scope 143', () => {
  it('separa Home e Portal quando todos os CSS públicos entram no mesmo grafo', () => {
    const home = read('client/src/pages/publicHome143.css');
    const portal = read('client/src/pages/portalCliente143.css');
    expect(home).toContain('.cp-public143.cp-home143');
    expect(home).not.toMatch(/(^|\s)\.cp-public143(?!\.cp-home143)/);
    expect(portal).toContain('.cp-public143[data-portal143-theme]');
    expect(portal).not.toMatch(/(^|\s)\.cp-public143(?![\w-]|\[data-portal143-theme\])/);
    expect(home).not.toContain('[data-portal143-theme]');
    expect(portal).not.toContain('.cp-home143');
  });

  it('mantém auxiliares e Install sob escopos próprios, sem seletores globais', () => {
    for (const path of ['client/src/pages/installVisual143.css', 'client/src/pages/auxiliarVisual143.css']) {
      const css = read(path);
      expect(css).toMatch(/\.cp-public143\.cp-(install|auxiliar)143/);
      expect(css).not.toMatch(/(^|[,{\s])(:root|html|body|\.dark)(?=[\s,{.#:])/);
      expect(css).not.toContain('!important');
    }
    expect(read('client/src/pages/Install.tsx')).toContain('cp-install143');
    expect(read('client/src/pages/Onboarding.tsx')).toContain('cp-onboarding143');
    expect(read('client/src/pages/NotFound.tsx')).toContain('cp-notfound143');
  });

  it('Portal usa uma só raiz atribuída e todos os alvos públicos existem no TSX real', () => {
    const css = postcss.parse(read('client/src/pages/portalCliente143.css'));
    const page = read('client/src/pages/PortalCliente.tsx');
    css.walkRules(rule => {
      for (const selector of rule.selectors) {
        expect(selector.trim()).toMatch(/^\.cp-public143\[data-portal143-theme\]/);
        expect(selector.match(/\.cp-public143(?![\w-])/g)).toHaveLength(1);
        for (const match of selector.matchAll(/\.cp-public143-([\w-]+)/g)) expect(page).toContain(`cp-public143-${match[1]}`);
      }
    });
    expect(css.toString()).toContain('.cp-public143[data-portal143-theme].cp-public143-state {');
    expect(css.toString()).not.toContain('.cp-public143[data-portal143-theme] .cp-public143-state {');
    expect(page.match(/data-portal143-theme=\{theme\}/g)).toHaveLength(4);
  });

  it.each([
    ['client/src/pages/auxiliarVisual143.css', '.cp-public143.cp-auxiliar143', 'aux'],
    ['client/src/pages/installVisual143.css', '.cp-public143.cp-install143', 'install'],
  ])('tokens neutros claros são locais e completos em %s', (path, scope, prefix) => {
    const css = postcss.parse(read(path));
    const palette = css.nodes.find(node => node.type === 'rule' && node.selector === scope) as postcss.Rule;
    expect(palette).toBeDefined();
    const declarations: Record<string, string> = {};
    palette.walkDecls(decl => { declarations[decl.prop] = decl.value; });
    expect(declarations[`--${prefix}-bg143`]).toBe('#f4f6f3');
    expect(declarations[`--${prefix}-text143`]).toBe('#21372e');
    expect(declarations[`--${prefix}-card143`]).toBe('#fff');
    expect(declarations[`--${prefix}-muted143`]).toBe('#586b60');
    expect(declarations[`--${prefix}-border143`]).toBe('#d2ddd3');
    expect(declarations['--background']).toBe(`var(--${prefix}-bg143)`);
    expect(declarations['--foreground']).toBe(`var(--${prefix}-text143)`);
    expect(declarations['--card']).toBe(`var(--${prefix}-card143)`);
    expect(declarations['--card-foreground']).toBe(`var(--${prefix}-text143)`);
    expect(declarations['--muted']).toBe('#e8eee6');
    expect(declarations['--muted-foreground']).toBe(`var(--${prefix}-muted143)`);
    expect(declarations['--border']).toBe(`var(--${prefix}-border143)`);
    expect(declarations['--input']).toBe('#7b8f80');
    for (const token of ['secondary', 'accent']) {
      expect(declarations[`--${token}`]).toBe('#e8eee6');
      expect(declarations[`--${token}-foreground`]).toBe(`var(--${prefix}-text143)`);
    }
    expect(declarations['--popover']).toBe(`var(--${prefix}-card143)`);
    expect(declarations['--popover-foreground']).toBe(`var(--${prefix}-text143)`);
    expect(declarations['color-scheme']).toBe('light');
    css.walkRules(rule => { for (const selector of rule.selectors) expect(selector.trim().startsWith(scope)).toBe(true); });
    css.walkDecls(decl => {
      expect(decl.prop).not.toMatch(/^--(?:primary|destructive|success|warning|ring)(?:-|$)/);
      if (['--background', '--foreground', '--card', '--card-foreground', '--muted', '--muted-foreground', '--border', '--input', '--secondary', '--secondary-foreground', '--accent', '--accent-foreground', '--popover', '--popover-foreground'].includes(decl.prop)) expect((decl.parent as postcss.Rule).selector).toBe(scope);
    });
    expect(read(path)).toContain(`${scope} button { min-width: 44px; min-height: 44px; }`);
    expect(read(path)).toContain(`${scope} [class~="text-[10px]"] { font-size: 12px; }`);
    expect(read(path)).toContain('outline: 2px solid #365b40; outline-offset: 3px;');
  });

  it('utilities de títulos, labels e formulário usam foreground e superfícies locais claros', () => {
    const css = read('client/src/pages/auxiliarVisual143.css');
    const page = read('client/src/pages/Onboarding.tsx');
    expect(page).toContain('text-[10px] text-muted-foreground');
    expect(page).toContain('text-foreground');
    expect(page).toContain('<Label');
    expect(page).toContain('<Input');
    expect(css).toContain('.cp-public143.cp-auxiliar143 :is(h1,h2,label), .cp-public143.cp-auxiliar143 .text-foreground { color: var(--foreground); }');
    expect(css).toContain('.cp-public143.cp-auxiliar143 :is(input,select,textarea) { background: var(--background); color: var(--foreground); border-color: var(--input); min-height: 44px; }');
    expect(css).toContain('.cp-public143.cp-auxiliar143 :is(input,textarea)::placeholder { color: var(--muted-foreground); opacity: 1; }');
    expect(css).toContain('.cp-public143.cp-auxiliar143 :is(button,a,input,select,textarea):focus-visible');
  });

  it('abas inativas e outline de Install mantêm foreground escuro e superfícies claras', () => {
    const page = read('client/src/pages/Install.tsx');
    const css = read('client/src/pages/installVisual143.css');
    expect(page).toContain('aria-pressed={activeTab === tab.id}');
    expect(page).toContain('border-border bg-background text-foreground hover:bg-muted/50');
    expect(page).toContain('variant="outline"');
    expect(read('client/src/components/ui/button.tsx')).toContain('data-slot="button"');
    expect(read('client/src/components/ui/button.tsx')).toContain('border bg-transparent');
    expect(css).toContain('.cp-public143.cp-install143 button[aria-pressed="false"], .cp-public143.cp-install143 button[data-slot="button"].bg-transparent { background: var(--background); color: var(--foreground); border-color: var(--input); }');
    expect(css).toContain('.cp-public143.cp-install143 button[aria-pressed="false"]:hover, .cp-public143.cp-install143 button[data-slot="button"].bg-transparent:hover { background: var(--muted); }');
    expect(css).toContain('.cp-public143.cp-install143 button.bg-emerald-700, .cp-public143.cp-install143 button[aria-pressed="true"] { background: #047857; color: #fff; }');
    expect(css).toContain('.cp-public143.cp-install143 .cp-public143-header a { color: #ecf4ee; }');
    expect(css).toContain('.cp-public143.cp-install143 .cp-public143-header :is(button,a):focus-visible { outline-color: #b7d6ba; }');
  });

  it('404 tem cópia PT/ES local e mantém o handler de navegação literal', () => {
    const page = read('client/src/pages/NotFound.tsx');
    expect(page).toContain('import { useTranslation } from "react-i18next";');
    expect(page).toContain('const { i18n } = useTranslation();');
    expect(page).toContain('const es143 = i18n.language.toLowerCase().startsWith("es");');
    for (const copy of [
      '{es143 ? "Página no encontrada" : "Página não encontrada"}',
      '{es143 ? "La página que busca no existe." : "A página que você procura não existe."}',
      '{es143 ? "Puede haber sido movida o eliminada." : "Ela pode ter sido movida ou removida."}',
      '{es143 ? "Ir al inicio" : "Ir para o início"}',
    ]) expect(page).toContain(copy);
    expect(page).toContain('const [, setLocation] = useLocation();\n\n  const handleGoHome = () => {\n    setLocation("/");\n  };');
    expect(page).toContain('onClick={handleGoHome}');
    expect(page.match(/setLocation\(/g)).toHaveLength(1);
  });
});
