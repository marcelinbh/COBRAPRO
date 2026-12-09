// @vitest-environment node
// Preparado para gates do pai; não executado pelo implementador.
// React/ReactDOM reais. Host DOM88 mínimo: não é browser, layout ou E2E.
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { memoryDom88 } from '../client/src/lib/loan88.memory-dom';

afterEach(() => vi.unstubAllGlobals());
function compile130(file: string, modules: Record<string, unknown>) {
  const source = readFileSync(new URL('../client/src/' + file, import.meta.url), 'utf8')
    + (file === 'components/Theme130.tsx' ? '\nexport const leaseForTest130 = acquire130;\n' : '');
  const js = ts.transpileModule(source, { fileName: file, compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText;
  const module = { exports: {} as any };
  new Function('require', 'module', 'exports', js)((name: string) => {
    if (!(name in modules)) throw Error('Import130 fora da allowlist: ' + name);
    return modules[name];
  }, module, module.exports);
  return module.exports;
}
function modules130(language = 'pt-BR') {
  const base = { react: React, 'react/jsx-runtime': jsxRuntime };
  const context = compile130('contexts/ThemeContext.tsx', base);
  const theme = compile130('components/Theme130.tsx', {
    ...base, '@/contexts/ThemeContext': context, './theme130.css': {},
    'react-i18next': { useTranslation: () => ({ i18n: { language } }) },
    'lucide-react': { Moon: () => null, Sun: () => null },
  });
  return { ...context, ...theme };
}
function dom130() {
  const dom = memoryDom88();
  const root = dom.document.documentElement;
  const classes = new Set<string>();
  root.classList = {
    contains: (name: string) => classes.has(name),
    toggle(name: string, on: boolean) { if (on) classes.add(name); else classes.delete(name); return on; },
    add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name),
  };
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document);
  const forbidden = vi.fn(() => { throw Error('Theme130 não acessa rede'); });
  vi.stubGlobal('fetch', forbidden);
  return { ...dom, root, forbidden };
}
async function host130(mod: ReturnType<typeof modules130>, options: {
  storage?: unknown; stored?: string | null; defaultTheme?: 'light' | 'dark'; switchable?: boolean;
  strict?: boolean; scopes?: number; before?: (dom: ReturnType<typeof dom130>) => void;
} = {}) {
  const dom = dom130(); options.before?.(dom);
  const writes = vi.fn();
  if (options.storage !== undefined) Object.defineProperty(dom.window, 'localStorage', options.storage as PropertyDescriptor);
  else dom.window.localStorage = { getItem: () => options.stored ?? null, setItem: writes };
  let latest: any; let mounts = 0; let unmounts = 0;
  function Probe130() { latest = mod.useTheme(); return React.createElement('p', null, latest.theme); }
  function Child130() {
    const [value, setValue] = React.useState(0);
    React.useEffect(() => { mounts++; return () => { unmounts++; }; }, []);
    return React.createElement('p', { 'data-child130': value, onClick: () => setValue(n => n + 1) }, String(value));
  }
  const errors: unknown[] = [];
  const renderer = createRoot(dom.container as any, { onUncaughtError: error => errors.push(error), onRecoverableError: error => errors.push(error) });
  let unmounted = false;
  const render = async (scopes = options.scopes ?? 1) => {
    const children = [React.createElement(Probe130, { key: 'probe' }), React.createElement(Child130, { key: 'child' }),
      ...Array.from({ length: scopes }, (_, key) => React.createElement(mod.WorkspaceThemeScope130, { key: 'scope' + key }))];
    let tree: React.ReactElement = React.createElement(mod.ThemeProvider, { defaultTheme: options.defaultTheme ?? 'dark', switchable: options.switchable ?? true }, ...children);
    if (options.strict) tree = React.createElement(React.StrictMode, null, tree);
    await act(async () => { renderer.render(tree); });
  };
  const unmount = async () => { if (!unmounted) { unmounted = true; await act(async () => renderer.unmount()); } };
  await render();
  return { ...dom, render, unmount, writes, errors, current: () => latest, counts: () => ({ mounts, unmounts }),
    toggle: async () => { await act(async () => latest.toggleTheme?.()); } };
}

describe('ThemeContext130 com hooks React reais', () => {
  it.each(['light', 'dark', 'system', 'LIGHT', 'undefined', '', null])('storage %j é validado; inválido usa default dark', async stored => {
    const mod = modules130(); const h = await host130(mod, { stored });
    try {
      expect(React.version).toMatch(/^19\./);
      expect(h.current().theme).toBe(stored === 'light' ? 'light' : 'dark');
      expect(h.root.getAttribute('data-workspace130')).toBe(h.current().theme);
      expect(h.writes).toHaveBeenLastCalledWith('theme', h.current().theme);
      await h.toggle(); expect(h.current().theme).toBe(stored === 'light' ? 'dark' : 'light');
      expect(h.root.classList.contains('dark')).toBe(h.current().theme === 'dark');
      expect(h.errors).toEqual([]); expect(h.forbidden).not.toHaveBeenCalled();
    } finally { await h.unmount(); }
  });
  it.each(['getter', 'getItem', 'setItem', 'missing'])('storage indisponível/exceção em %s não bloqueia toggle', async mode => {
    const storage = mode === 'getter' ? { get() { throw Error('blocked'); } }
      : { value: mode === 'missing' ? undefined : { getItem() { if (mode === 'getItem') throw Error('read'); return null; }, setItem() { if (mode === 'setItem') throw Error('write'); } } };
    const h = await host130(modules130(), { storage });
    try { expect(h.current().theme).toBe('dark'); await h.toggle(); expect(h.current().theme).toBe('light'); expect(h.errors).toEqual([]); }
    finally { await h.unmount(); }
  });
  it('switchable false ignora storage e mantém API sem toggle', async () => {
    const read = vi.fn(() => { throw Error('não ler'); });
    const h = await host130(modules130(), { defaultTheme: 'light', switchable: false, storage: { value: { getItem: read, setItem: read } } });
    try { expect(h.current()).toMatchObject({ theme: 'light', switchable: false }); expect(h.current().toggleTheme).toBeUndefined(); expect(read).not.toHaveBeenCalled(); }
    finally { await h.unmount(); }
  });
  it('SSR sem window/document respeita default e marker não roda fora de efeitos', () => {
    vi.stubGlobal('window', undefined); vi.stubGlobal('document', undefined);
    const mod = modules130();
    const Probe = () => React.createElement('p', null, mod.useTheme().theme);
    expect(renderToStaticMarkup(React.createElement(mod.ThemeProvider, { defaultTheme: 'dark', switchable: true }, React.createElement(Probe), React.createElement(mod.WorkspaceThemeScope130)))).toBe('<p>dark</p>');
    expect(() => renderToStaticMarkup(React.createElement(Probe))).toThrow('useTheme must be used within ThemeProvider');
  });
  it('toggle funcional duplo não usa closure obsoleta e não remonta children nem perde estado', async () => {
    const h = await host130(modules130());
    try {
      const child = h.container.childNodes[1];
      const reactProps = Object.keys(child).find(k => k.startsWith('__reactProps$'))!;
      await act(async () => child[reactProps].onClick());
      expect(child.textContent).toBe('1');
      const counts = h.counts();
      const toggle = h.current().toggleTheme;
      await act(async () => { toggle(); toggle(); });
      expect(h.current().theme).toBe('dark');
      await h.toggle(); expect(h.current().theme).toBe('light');
      expect(h.container.childNodes[1]).toBe(child); expect(child.textContent).toBe('1'); expect(h.counts()).toEqual(counts);
    } finally { await h.unmount(); }
  });
  it('sem workspace montado não altera marker nem classe das páginas públicas', async () => {
    const h = await host130(modules130(), { scopes: 0, before: dom => { dom.root.setAttribute('data-workspace130', 'external'); dom.root.classList.add('dark'); } });
    try { await h.toggle(); expect(h.root.getAttribute('data-workspace130')).toBe('external'); expect(h.root.classList.contains('dark')).toBe(true); }
    finally { await h.unmount(); }
  });
});

describe('WorkspaceThemeScope130: leases, cleanup e StrictMode reais', () => {
  it('release repetido de uma lease não encerra outra e update após cleanup é inerte', () => {
    const mod = modules130(); const dom = dom130();
    const a = mod.leaseForTest130(dom.root, 'dark'), b = mod.leaseForTest130(dom.root, 'light');
    a.release(); a.release(); a.update('dark');
    expect(dom.root.getAttribute('data-workspace130')).toBe('light');
    b.release(); b.release();
    expect(dom.root.hasAttribute('data-workspace130')).toBe(false);
    expect(dom.root.classList.contains('dark')).toBe(false);
  });
  it.each([false, true])('duas instâncias preservam marker até a última saída; strict=%s', async strict => {
    const h = await host130(modules130(), { strict, scopes: 2 });
    try {
      expect(h.root.getAttribute('data-workspace130')).toBe('dark');
      await h.render(1); expect(h.root.getAttribute('data-workspace130')).toBe('dark');
      await h.toggle(); expect(h.root.getAttribute('data-workspace130')).toBe('light');
      await h.render(0); expect(h.root.hasAttribute('data-workspace130')).toBe(false); expect(h.root.classList.contains('dark')).toBe(false);
      await h.render(2); expect(h.root.getAttribute('data-workspace130')).toBe('light');
      await h.unmount(); await h.unmount(); expect(h.root.hasAttribute('data-workspace130')).toBe(false);
      expect(h.errors).toEqual([]);
    } finally { await h.unmount(); }
  });
  it('restaura atributo/classe anteriores e não apaga marker substituído por outro dono', async () => {
    const h = await host130(modules130(), { before: dom => { dom.root.setAttribute('data-workspace130', 'prior'); dom.root.classList.add('dark'); } });
    try {
      await h.toggle(); await h.render(0);
      expect(h.root.getAttribute('data-workspace130')).toBe('prior'); expect(h.root.classList.contains('dark')).toBe(true);
      await h.render(1); h.root.setAttribute('data-workspace130', 'other-instance');
      await h.unmount(); expect(h.root.getAttribute('data-workspace130')).toBe('other-instance');
    } finally { await h.unmount(); }
  });
  it('layouts independentes no mesmo html não removem o marker um do outro', async () => {
    const mod = modules130(); const dom = dom130(); dom.window.localStorage = undefined;
    const second = dom.document.createElement('div'); dom.document.body.appendChild(second);
    const a = createRoot(dom.container as any), b = createRoot(second as any);
    let aDone = false, bDone = false;
    try {
      await act(async () => a.render(React.createElement(mod.ThemeProvider, { defaultTheme: 'dark' }, React.createElement(mod.WorkspaceThemeScope130))));
      await act(async () => b.render(React.createElement(mod.ThemeProvider, { defaultTheme: 'light' }, React.createElement(mod.WorkspaceThemeScope130))));
      expect(dom.root.getAttribute('data-workspace130')).toBe('light');
      await act(async () => { a.unmount(); aDone = true; }); expect(dom.root.getAttribute('data-workspace130')).toBe('light');
      await act(async () => { b.unmount(); bDone = true; }); expect(dom.root.hasAttribute('data-workspace130')).toBe(false);
    } finally { await act(async () => { if (!aDone) a.unmount(); if (!bDone) b.unmount(); }); }
  });
});

describe('ThemeToggle130 / Toaster reais em SSR', () => {
  it.each(['pt-BR', 'es', 'es-AR'])('botão acessível pt/es com estado e alvo independente de formulário: %s', language => {
    vi.stubGlobal('window', undefined);
    const mod = modules130(language);
    for (const theme of ['dark', 'light'] as const) {
      const html = renderToStaticMarkup(React.createElement(mod.ThemeProvider, { defaultTheme: theme, switchable: true }, React.createElement(mod.ThemeToggle130)));
      expect(html).toContain('type="button"'); expect(html).toContain(`aria-pressed="${theme === 'dark'}"`);
      expect(html).toContain('title='); expect(html).toContain('aria-label='); expect(html).toContain(`data-theme130="${theme}"`);
      expect(html).toContain(language.startsWith('es') ? 'Tema ' + (theme === 'dark' ? 'oscuro' : 'claro') + ' activo.' : 'Tema ' + (theme === 'dark' ? 'escuro' : 'claro') + ' ativo.');
      expect(html).not.toContain('disabled');
    }
  });
  it('Toaster usa o mesmo contexto custom e mantém richColors e tokens de portal', () => {
    vi.stubGlobal('window', undefined);
    const base = { react: React, 'react/jsx-runtime': jsxRuntime };
    const context = compile130('contexts/ThemeContext.tsx', base);
    let props: any;
    const { Toaster } = compile130('components/ui/sonner.tsx', { ...base, '@/contexts/ThemeContext': context, sonner: { Toaster: (p: any) => { props = p; return null; } } });
    for (const theme of ['light', 'dark'] as const) {
      renderToStaticMarkup(React.createElement(context.ThemeProvider, { defaultTheme: theme }, React.createElement(Toaster, { richColors: true })));
      expect(props.theme).toBe(theme); expect(props.richColors).toBe(true); expect(props.style['--normal-bg']).toBe('var(--popover)');
    }
  });
});
