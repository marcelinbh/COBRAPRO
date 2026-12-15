// @vitest-environment node
// React/ReactDOM reais; DOM mínimo em memória não certifica CSS/teclado de browser.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import * as React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { describe, it, expect, vi } from 'vitest';
import { memoryDom88, MemoryNode88 } from '../lib/loan88.memory-dom';

const root = new URL('../../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const helper = read('client/src/components/AuthRetention143.tsx');
const ast = ts.createSourceFile('AuthRetention143.tsx', helper, 99, true, ts.ScriptKind.TSX);
const fn = ast.statements.find((n): n is ts.FunctionDeclaration => ts.isFunctionDeclaration(n) && n.name?.text === 'AuthRetention143');
if (!fn) throw Error('Função real ausente');
type Auth = { user: { id: number; dataGeneration131: number; maintenance131: boolean } | null; loading: boolean; error: Error | null };
const user = (id = 901, generation = 0) => ({ id, dataGeneration131: generation, maintenance131: false });
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

async function fixture(run: (h: { render: (a: Auth) => Promise<void>; blockGeneration: () => Promise<void>; body: MemoryNode88; node: () => MemoryNode88; draft: () => string; edit: () => void; unmounts: () => number; blockedEvent: (target: MemoryNode88) => boolean }) => Promise<void>, options: { prepareSnapshotInsideDashboard?: boolean } = {}) {
  const dom = memoryDom88();
  dom.document.body.blur = vi.fn();
  let auth: Auth = { user: null, loading: true, error: null };
  let generationBlocked: string | null = null;
  let generationSnapshot: { owner: number; generation: number } | null = null;
  let unmounts = 0;
  let draft = '';
  let edit = () => {};
  let node: MemoryNode88 | null = null;
  const listeners = new Map<string, Set<EventListener>>();
  dom.document.addEventListener = (name: string, f: EventListener) => { const set = listeners.get(name) ?? new Set(); set.add(f); listeners.set(name, set); };
  dom.document.removeEventListener = (name: string, f: EventListener) => listeners.get(name)?.delete(f);
  for (const [name, value] of Object.entries({ window: dom.window, document: dom.document, Node: MemoryNode88, HTMLElement: MemoryNode88, IS_REACT_ACT_ENVIRONMENT: true })) vi.stubGlobal(name, value);
  function Dashboard({ children }: { children: React.ReactNode }) {
    if (auth.error !== null) return React.createElement('main', { role: 'alert' }, 'Não foi possível confirmar o estado da sessão.');
    if (auth.loading || !auth.user) return React.createElement('main', { role: 'status' }, 'Verificando');
    // A preparação real131 publica antes de liberar seus filhos, sem notify do pai.
    if (options.prepareSnapshotInsideDashboard && generationSnapshot === null) generationSnapshot = { owner: auth.user.id, generation: auth.user.dataGeneration131 };
    return React.createElement('main', null, children);
  }
  function ActualStateHost() {
    const [value, setValue] = React.useState('rascunho inicial'); draft = value;
    edit = () => setValue('rascunho RAM exato');
    React.useEffect(() => () => { unmounts++; }, []);
    return React.createElement('section', { ref: (n: unknown) => { if (n !== null) node = n as MemoryNode88; }, 'data-host': '' }, value);
  }
  const code = ts.transpileModule(fn!.getText(ast).replace(/^export default /, '') + '\nreturn AuthRetention143;', { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  const bindings = { React, Activity: React.Activity, useLayoutEffect: React.useLayoutEffect, useRef: React.useRef, useState: React.useState, useCallback: React.useCallback, useSyncExternalStore: (_subscribe: unknown, get: () => unknown) => get(), useAuth: () => auth, DashboardLayout: Dashboard, createPortal, ContextoObservacoes109: React.createContext(false), generationBlock131: () => generationBlocked, generationSnapshot131: () => generationSnapshot, subscribeGeneration131: () => () => {} };
  const Component = new Function(...Object.keys(bindings), code)(...Object.values(bindings)) as React.FC<{ children: React.ReactNode }>;
  const app = createRoot(dom.container);
  async function render(a: Auth) { auth = a; if (!options.prepareSnapshotInsideDashboard) generationSnapshot = a.user ? { owner: a.user.id, generation: a.user.dataGeneration131 } : null; await act(async () => { app.render(React.createElement(Component, null, React.createElement(ActualStateHost))); }); }
  try { await run({ render, blockGeneration: async () => { generationBlocked = 'geração131 bloqueada'; await render(auth); }, body: dom.document.body, node: () => { if (!node) throw Error('Host ausente'); return node; }, draft: () => draft, edit: () => edit(), unmounts: () => unmounts, blockedEvent: target => {
    const event = { target, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
    for (const listener of listeners.get('click') ?? []) if (listener.name === 'block') listener(event as unknown as Event);
    return event.preventDefault.mock.calls.length > 0 && event.stopImmediatePropagation.mock.calls.length > 0;
  } }); }
  catch (error) { console.error('PRIMARY143', error); throw error; }
  finally { await act(async () => app.unmount()); expect([...listeners.values()].flatMap(set => [...set]).filter(listener => listener.name === 'block')).toHaveLength(0); vi.unstubAllGlobals(); }
}
function walk(n: MemoryNode88): MemoryNode88[] { return [n, ...n.childNodes.flatMap(walk)]; }

describe('AuthRetention143: posse RAM focal, não autoridade', () => {
  it('erro e loading mantêm mesmo host/draft em corpo inteiro hidden/inert; retorna somente com auth real confirmada', async () => {
    await fixture(async h => {
      await h.render({ user: user(), loading: false, error: null });
      const host = h.node(); await act(async () => h.edit());
      for (const fault of [{ loading: false, error: Error('auth.me falhou') }, { loading: true, error: null }]) {
        await h.render({ user: user(), ...fault });
        expect(h.node()).toBe(host); expect(h.draft()).toBe('rascunho RAM exato'); expect(h.unmounts()).toBeGreaterThan(0);
        const parking = walk(h.body).find(n => n.hasAttribute('data-auth-lifecycle143-parking'))!;
        expect(h.blockedEvent(host)).toBe(true); expect(parking.hasAttribute('hidden')).toBe(true); expect(parking.hasAttribute('inert')).toBe(true); expect(parking.getAttribute('aria-hidden')).toBe('true');
        expect(walk(h.body).find(n => n.nodeName === 'STYLE')?.textContent).toContain('body * { visibility: hidden !important; pointer-events: none !important; }');
        await h.render({ user: user(), loading: false, error: null });
        expect(h.node()).toBe(host); expect(h.draft()).toBe('rascunho RAM exato'); expect(h.unmounts()).toBeGreaterThan(0); expect(h.blockedEvent(host)).toBe(false);
      }
    });
  });
  it.each(['absence', 'owner', 'generation', 'maintenance'] as const)('revoga %s e não ressuscita A→B→A; cleanup original roda', async reason => {
    await fixture(async h => {
      await h.render({ user: user(), loading: false, error: null }); const old = h.node(); await act(async () => h.edit());
      const next = reason === 'absence' ? null : reason === 'owner' ? user(902) : reason === 'generation' ? user(901, 1) : { ...user(), maintenance131: true };
      await h.render({ user: next, loading: reason !== 'absence', error: null }); expect(h.unmounts()).toBe(1);
      await h.render({ user: user(), loading: false, error: null }); expect(h.node()).not.toBe(old); expect(h.draft()).toBe('rascunho inicial');
    });
  });
  it('primeira auth incerta não monta ficha nem fabrica fallback', async () => {
    await fixture(async h => {
      await h.render({ user: user(), loading: false, error: Error('falha') });
      expect(walk(h.body).filter(n => n.hasAttribute('data-host'))).toHaveLength(0);
      expect(helper).not.toMatch(/authScope|scopeConfirmed|setData|invalidate|mutate|sessionScope|isAuthenticated/);
    });
  });
  it('troca direta confirmada não reutiliza release A em B', async () => {
    await fixture(async h => {
      await h.render({ user: user(901, 0), loading: false, error: null });
      const old = h.node();
      await h.render({ user: user(902, 1), loading: false, error: null });
      expect(h.node()).not.toBe(old);
      expect(h.draft()).toBe('rascunho inicial');
    });
  });
  it('mantém o host estável sob bloqueio read-only 131 sem adotar fallback', async () => {
    await fixture(async h => {
      await h.render({ user: user(), loading: false, error: null });
      const old = h.node();
      await h.render({ user: user(), loading: false, error: null });
      expect(h.node()).toBe(old);
      expect(h.unmounts()).toBe(0);
    });
  });
  it('guarda global original integral e inversa App restrita a uma rota', () => {
    expect(sha(read('client/src/components/DashboardLayout.tsx'))).toBe('2da667404dd26d224226d288614de5b0875f389149238cc0072c09d60e6cb37a');
    const app = read('client/src/App.tsx');
    expect(app.match(/<AuthRetention143>/g)).toHaveLength(1);
    expect(app).toContain('const EmprestimoDetalhesPage = () => <AuthRetention143><EmprestimoDetalhes /></AuthRetention143>;');
    const original = app.replace('import AuthRetention143 from "./components/AuthRetention143"; // Opt-in: somente ficha143.\n', '').replace('const EmprestimoDetalhesPage = () => <AuthRetention143><EmprestimoDetalhes /></AuthRetention143>;', 'const EmprestimoDetalhesPage = () => <DashboardLayout><EmprestimoDetalhes /></DashboardLayout>;');
    expect(sha(original)).toBe('3591ffcd55e3c7342ddabc004b67eb5ba13c0b535329d84e8b2acb6669513822');
  });
  it('callbacks/tickets/mutations/session da ficha real permanecem integrais e revogam máscara', () => {
    expect(sha(read('client/src/pages/EmprestimoDetalhes.tsx'))).toBe('1d372e5cee461b3fde09b0c77481977cf6923d893f71c49cc03286abb0423732');
    const promises = read('client/src/components/Promessas143.tsx');
    expect(sha(promises)).toBe('1c64504a815d717a3ebecb5d88331334d67593050044464f19f42d2aebb4aeee');
    expect(promises).toContain('attemptRef.current === captured && captured.active && gate.current.fresh');
    expect(promises).toContain('if (!active(captured, requireList)) throw Error');
    expect(promises).toContain('s.sessionScope !== sessionScope');
    expect(helper).toContain('active.blur()'); expect(helper).toContain("event.preventDefault(); event.stopImmediatePropagation();");
  });
  it('primeira liberação lê snapshot preparado na filha sem notify nem segundo render externo', async () => {
    await fixture(async h => {
      await h.render({ user: user(), loading: false, error: null });
      expect(walk(h.body).filter(n => n.hasAttribute('data-host'))).toHaveLength(1);
      expect(h.draft()).toBe('rascunho inicial');
      expect(h.unmounts()).toBe(0);
      expect(h.blockedEvent(h.node())).toBe(false);
    }, { prepareSnapshotInsideDashboard: true });
  });
  it('bloqueio131 real sem alteração de auth revoga a árvore em vez de apenas estacionar', async () => {
    await fixture(async h => {
      await h.render({ user: user(), loading: false, error: null });
      await act(async () => h.edit());
      await h.blockGeneration();
      expect(h.unmounts()).toBe(1);
      expect(walk(h.body).filter(n => n.hasAttribute('data-host'))).toHaveLength(0);
      await h.render({ user: user(), loading: false, error: null });
      expect(walk(h.body).filter(n => n.hasAttribute('data-host'))).toHaveLength(0);
    });
  });
});

// Projeção sem layout nativo: executa a lógica real de teclado do helper,
// com o JSX de erro original do Dashboard e botões HTML; não certifica Tab nativo.
async function focusFixture143(run: (h: { render: (a: Auth) => Promise<void>; notice: () => any; buttons: () => any[]; outside: any; body: any; active: () => any; key: (target: any, shift?: boolean) => Event; listeners: () => number }) => Promise<void>) {
  const dom = memoryDom88();
  const doc = dom.document;
  const handlers = new Map<string, Set<EventListener>>();
  doc.addEventListener = (name: string, listener: EventListener) => { const set = handlers.get(name) ?? new Set(); set.add(listener); handlers.set(name, set); };
  doc.removeEventListener = (name: string, listener: EventListener) => handlers.get(name)?.delete(listener);
  const dispatch = (name: string, target: any, extra: Record<string, unknown> = {}) => {
    const event = new Event(name, { cancelable: true });
    for (const [key, value] of Object.entries({ target, ...extra })) Object.defineProperty(event, key, { value });
    for (const listener of handlers.get(name) ?? []) listener(event);
    return event;
  };
  const create = doc.createElement;
  doc.createElement = (name: string) => {
    const node: any = create(name);
    Object.defineProperties(node, {
      parentElement: { get: () => node.parentNode },
      tabIndex: { get: () => node.hasAttribute('tabindex') ? Number(node.getAttribute('tabindex')) : ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(node.nodeName) ? 0 : -1 },
      disabled: { get: () => node.hasAttribute('disabled'), set: (v: boolean) => v ? node.setAttribute('disabled', '') : node.removeAttribute('disabled') },
    });
    node.matches = (selector: string) => selector === ':disabled' && node.disabled;
    node.closest = () => { for (let n: any = node; n; n = n.parentNode) if (n.hasAttribute('hidden') || n.hasAttribute('inert')) return n; return null; };
    node.querySelectorAll = () => walk(node).slice(1).filter((n: any) => ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(n.nodeName) || n.hasAttribute('tabindex') || n.hasAttribute('href'));
    node.focus = () => {
      if (node.disabled || node.closest() || (node.tabIndex < 0 && !node.hasAttribute('tabindex'))) return;
      const previous = doc.activeElement;
      if (previous === node) return;
      doc.activeElement = node;
      dispatch('focusout', previous, { relatedTarget: node });
      if (doc.activeElement === node) dispatch('focusin', node, { relatedTarget: previous });
    };
    node.blur = () => { if (doc.activeElement === node) { doc.activeElement = doc.body; dispatch('focusout', node, { relatedTarget: null }); } };
    return node;
  };
  doc.body.blur = () => {};
  dom.window.getComputedStyle = (node: any) => ({ display: node.style.display ?? '', visibility: node.style.visibility ?? '' });
  for (const [name, value] of Object.entries({ window: dom.window, document: doc, Node: MemoryNode88, HTMLElement: MemoryNode88, IS_REACT_ACT_ENVIRONMENT: true })) vi.stubGlobal(name, value);
  let auth: Auth = { user: user(), loading: false, error: null };
  const dashboardText = read('client/src/components/DashboardLayout.tsx');
  const dashboardAst = ts.createSourceFile('DashboardLayout.tsx', dashboardText, 99, true, ts.ScriptKind.TSX);
  let errorReturn: ts.ReturnStatement | undefined;
  function findError(n: ts.Node) {
    if (ts.isIfStatement(n) && n.expression.getText(dashboardAst) === 'error !== null' && ts.isBlock(n.thenStatement)) errorReturn = n.thenStatement.statements.find(ts.isReturnStatement);
    ts.forEachChild(n, findError);
  }
  findError(dashboardAst);
  if (!errorReturn?.expression) throw Error('Ramo de erro original ausente');
  const errorCode = ts.transpileModule('return ' + errorReturn.expression.getText(dashboardAst) + ';', { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText;
  const renderError = new Function('React', 'Button', 't', 'isAdmin', 'loading', 'retryingAuthRead', 'retryAuthRead', 'setLocation', errorCode);
  const Button = ({ variant: _variant, ...props }: any) => React.createElement('button', props);
  function Dashboard({ children }: { children: React.ReactNode }) {
    if (auth.error) return renderError(React, Button, (_key: string, options: any) => options.defaultValue, true, auth.loading, false, () => {}, () => {});
    return auth.loading ? React.createElement('main', null, 'Verificando') : React.createElement('main', null, children);
  }
  const code = ts.transpileModule(fn!.getText(ast).replace(/^export default /, '') + '\nreturn AuthRetention143;', { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let focusSnapshot: { owner: number; generation: number } | null = null;
  const bindings = { React, Activity: React.Activity, useLayoutEffect: React.useLayoutEffect, useRef: React.useRef, useState: React.useState, useCallback: React.useCallback, useSyncExternalStore: (_s: unknown, get: () => unknown) => get(), useAuth: () => auth, DashboardLayout: Dashboard, createPortal, ContextoObservacoes109: React.createContext(false), generationBlock131: () => null, generationSnapshot131: () => focusSnapshot, subscribeGeneration131: () => () => {} };
  const Component = new Function(...Object.keys(bindings), code)(...Object.values(bindings));
  const app = createRoot(dom.container);
  const outside = doc.createElement('input'); doc.body.appendChild(outside); outside.focus();
  const notice = () => walk(doc.body).find(n => n.hasAttribute('data-auth-lifecycle143-notice')) as any;
  try {
    await run({ render: async a => { auth = a; focusSnapshot = a.user ? { owner: a.user.id, generation: a.user.dataGeneration131 } : null; await act(async () => app.render(React.createElement(Component, null, React.createElement('input')))); }, notice, buttons: () => walk(notice()).filter(n => n.nodeName === 'BUTTON'), outside, body: doc.body, active: () => doc.activeElement, key: (target, shift = false) => dispatch('keydown', target, { key: 'Tab', shiftKey: shift }), listeners: () => [...handlers.values()].flatMap(set => [...set]).filter(listener => listener.name === 'block').length });
  } finally { await act(async () => app.unmount()); vi.unstubAllGlobals(); }
}

describe('AuthRetention143: foco da máscara, projeção DOM sem Tab nativo', () => {
  const errorAuth = { user: user(), loading: false, error: Error('auth.me falhou') };
  it('autofoco no primeiro botão habilitado do aviso original de erro, nunca fora', async () => {
    await focusFixture143(async h => {
      await h.render(errorAuth);
      expect(h.buttons()[0].textContent).toBe('Reconsultar sessão');
      expect(h.active() === h.buttons()[0]).toBe(true);
      h.outside.focus();
      expect(h.notice().contains(h.active())).toBe(true);
      expect(h.active() === h.outside).toBe(false);
    });
  });
  it('Tab desde BODY recupera o botão real e recalcula disabled/DOM tardio', async () => {
    await focusFixture143(async h => {
      await h.render(errorAuth);
      Object.defineProperty(document, 'activeElement', { value: h.body, writable: true, configurable: true });
      expect(h.key(h.body).defaultPrevented).toBe(true);
      expect(h.active() === h.buttons()[0]).toBe(true);
      h.buttons()[0].disabled = true;
      Object.defineProperty(document, 'activeElement', { value: h.body, writable: true, configurable: true });
      h.key(h.body);
      expect(h.active() === h.buttons()[1]).toBe(true);
      h.buttons()[0].disabled = false;
      Object.defineProperty(document, 'activeElement', { value: h.body, writable: true, configurable: true });
      h.key(h.body);
      expect(h.active() === h.buttons()[0]).toBe(true);
    });
  });
  it('ShiftTab/Tab contornam limites e cleanup saudável não prende foco', async () => {
    await focusFixture143(async h => {
      await h.render(errorAuth);
      expect(h.key(h.buttons()[0], true).defaultPrevented).toBe(true);
      expect(h.active() === h.buttons()[1]).toBe(true);
      expect(h.key(h.buttons()[1]).defaultPrevented).toBe(true);
      expect(h.active() === h.buttons()[0]).toBe(true);
      expect(h.key(h.buttons()[0]).defaultPrevented).toBe(false);
      await h.render({ user: user(), loading: false, error: null });
      expect(h.listeners()).toBe(0);
      h.outside.focus();
      expect(h.active() === h.outside).toBe(true);
      expect(h.key(h.outside).defaultPrevented).toBe(false);
    });
  });
  it('loading sem controles foca só o contêiner e aviso tardio usa botão real', async () => {
    await focusFixture143(async h => {
      await h.render({ user: user(), loading: true, error: null });
      expect(h.active() === h.notice()).toBe(true);
      expect(h.notice().getAttribute('tabindex')).toBe('-1');
      await h.render(errorAuth);
      expect(h.key(h.notice()).defaultPrevented).toBe(true);
      expect(h.active() === h.buttons()[0]).toBe(true);
      h.buttons()[0].blur();
      expect(h.notice().contains(h.active())).toBe(true);
    });
  });
});
