import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import type { NavigationState151, retainNavigation151 } from './navigation151';

const sourcePath = new URL('./navigation151.ts', import.meta.url);
const origin = 'https://fixture.invalid';

function eventTarget152() {
  const target = new EventTarget();
  const remove = target.removeEventListener;
  // Node 22 não normaliza o booleano no remove; só corrigimos a forma das opções.
  // addEventListener/dispatchEvent continuam nativos, sem reordenar listeners.
  target.removeEventListener = function (type, callback, options) {
    remove.call(this, type, callback, typeof options === 'boolean' ? { capture: options } : options);
  };
  return target;
}

/** Window/document são EventTarget reais; apenas History/URL são sintéticos em RAM. */
function browser152() {
  const browser = eventTarget152();
  const document = eventTarget152();
  const location = { href: `${origin}/leads` };
  let backPath = '/clientes';
  let lastPop: Event | undefined;
  const update = (state: unknown, _title: string, url?: string | URL | null) => {
    history.state = state;
    if (url != null) location.href = new URL(String(url), location.href).href;
  };
  const history = {
    state: null as unknown,
    pushState: vi.fn(update),
    replaceState: vi.fn(update),
    back: vi.fn(() => {
      location.href = new URL(backPath, location.href).href;
      lastPop = new Event('popstate');
      browser.dispatchEvent(lastPop);
    }),
  };
  Object.assign(browser, { document, location, history });
  return {
    browser: browser as unknown as Window,
    target: browser,
    document,
    location,
    history,
    backTo(path: string) { backPath = path; history.back(); return lastPop!; },
    pageListeners() {
      return getEventListeners(document, 'click').length + getEventListeners(browser, 'beforeunload').length;
    },
  };
}

/** Avalia somente o TS real, sem transformar App/Router nem alterar globals do Vitest. */
function load152(h: ReturnType<typeof browser152>) {
  const exports = {} as { retainNavigation151: typeof retainNavigation151 };
  const context = createContext({
    exports, window: h.browser, document: h.document,
    location: h.location, history: h.history, Event, EventTarget, URL,
  });
  const compiled = transpileModule(readFileSync(sourcePath, 'utf8'), {
    fileName: sourcePath.pathname,
    compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
  }).outputText;
  runInContext(compiled, context, { filename: sourcePath.pathname });
  return exports.retainNavigation151;
}

function state152(blocked = true): NavigationState151 {
  return { blocked, notify: vi.fn() };
}

function anchorClick152() {
  const event = new Event('click', { cancelable: true });
  const target = { closest: () => ({ hasAttribute: () => false, getAttribute: () => null }) };
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

describe('navigation152: dispatcher precoce e posses vivas', () => {
  it('EventTarget real respeita registro, não prioridade capture, e remove guard tardio antes da invocação', () => {
    const target = new EventTarget();
    const order: string[] = [];
    const lateGuard = () => { order.push('late-guard'); };
    target.addEventListener('popstate', () => {
      order.push('router-sync-unmount');
      target.removeEventListener('popstate', lateGuard, { capture: true });
    });
    target.addEventListener('popstate', lateGuard, true);
    target.addEventListener('popstate', () => { order.push('observer'); }, true);
    target.dispatchEvent(new Event('popstate'));
    expect(order).toEqual(['router-sync-unmount', 'observer']);
  });

  it('bloqueia Back antes de Wouter síncrono desmontar a posse, restaurando URL com replace capturado', () => {
    const h = browser152(), retain = load152(h), live = state152();
    const nativeReplace = h.history.replaceState;
    let cleanup = () => {};
    const router = vi.fn(() => cleanup());
    // A assinatura do router precede a montagem da página, mas não a avaliação do módulo.
    h.target.addEventListener('popstate', router);
    cleanup = retain(() => live);
    const guardedReplace = h.history.replaceState;
    const pop = h.backTo('/clientes');
    expect(router).not.toHaveBeenCalled();
    expect(live.notify).toHaveBeenCalledOnce();
    expect(h.location.href).toBe(`${origin}/leads`);
    expect(nativeReplace).toHaveBeenCalledWith(null, '', `${origin}/leads`);
    expect(h.history.replaceState).toBe(guardedReplace);
    expect(h.pageListeners()).toBe(2);
    expect(pop).toBeInstanceOf(Event);
    cleanup();
  });

  it('restauração usa protótipo nativo mesmo se Wouter já envolveu replaceState na avaliação', () => {
    const h = browser152(), live = state152();
    const nativeReplace = h.history.replaceState;
    Object.assign(h.target, { History: { prototype: { replaceState: nativeReplace } } });
    const wouterReplace = vi.fn((...args: Parameters<typeof nativeReplace>) => {
      nativeReplace(...args);
      h.target.dispatchEvent(new Event('replaceState'));
    });
    h.history.replaceState = wouterReplace;
    const retain = load152(h);
    let cleanup = () => {};
    const router = vi.fn(() => cleanup());
    h.target.addEventListener('popstate', router);
    h.target.addEventListener('replaceState', router);
    cleanup = retain(() => live);
    h.backTo('/clientes');
    expect(router).not.toHaveBeenCalled();
    expect(wouterReplace).not.toHaveBeenCalled();
    expect(nativeReplace).toHaveBeenCalledWith(null, '', `${origin}/leads`);
    expect(live.notify).toHaveBeenCalledOnce();
    expect(h.pageListeners()).toBe(2);
    cleanup();
    expect(h.history.replaceState).toBe(wouterReplace);
  });

  it('startup sem posse passa; página posterior protege mesmo com assinatura persistente do router', () => {
    const h = browser152(), retain = load152(h), live = state152();
    let cleanup = () => {};
    const router = vi.fn(() => cleanup());
    h.target.addEventListener('popstate', router);
    h.backTo('/dashboard');
    expect(router).toHaveBeenCalledOnce();
    expect(h.location.href).toBe(`${origin}/dashboard`);
    cleanup = retain(() => live);
    h.backTo('/clientes');
    expect(router).toHaveBeenCalledOnce();
    expect(live.notify).toHaveBeenCalledOnce();
    expect(h.location.href).toBe(`${origin}/dashboard`);
    cleanup();
  });

  it('cleanup entre rotas deixa passagem livre e remount não perde prioridade nem ressuscita owner antigo', () => {
    const h = browser152(), retain = load152(h), old = state152(), fresh = state152();
    let cleanup = () => {};
    const router = vi.fn(() => cleanup());
    h.target.addEventListener('popstate', router);
    cleanup = retain(() => old);
    cleanup();
    h.backTo('/dashboard');
    expect(router).toHaveBeenCalledOnce();
    expect(old.notify).not.toHaveBeenCalled();
    cleanup = retain(() => fresh);
    h.backTo('/clientes');
    expect(router).toHaveBeenCalledOnce();
    expect(fresh.notify).toHaveBeenCalledOnce();
    expect(old.notify).not.toHaveBeenCalled();
    expect(h.location.href).toBe(`${origin}/dashboard`);
    cleanup();
    h.backTo('/livre');
    expect(router).toHaveBeenCalledTimes(2);
    expect(fresh.notify).toHaveBeenCalledOnce();
    expect(h.location.href).toBe(`${origin}/livre`);
  });

  it('consulta ref LIVE e usa notify atual, não estado ou callback retido', () => {
    const h = browser152(), retain = load152(h);
    let live = state152(false);
    const old = live;
    const router = vi.fn();
    h.target.addEventListener('popstate', router);
    const cleanup = retain(() => live);
    live = state152(true);
    h.backTo('/clientes');
    expect(live.notify).toHaveBeenCalledOnce();
    expect(old.notify).not.toHaveBeenCalled();
    expect(router).not.toHaveBeenCalled();
    expect(h.location.href).toBe(`${origin}/leads`);
    cleanup();
  });

  it('desbloqueado passa para router que faz cleanup síncrono, sem bloqueio fantasma', () => {
    const h = browser152(), retain = load152(h);
    let live = state152();
    const old = live;
    let cleanup = () => {};
    const router = vi.fn(() => cleanup());
    h.target.addEventListener('popstate', router);
    cleanup = retain(() => live);
    live = state152(false);
    h.backTo('/clientes');
    expect(router).toHaveBeenCalledOnce();
    expect(old.notify).not.toHaveBeenCalled();
    expect(live.notify).not.toHaveBeenCalled();
    expect(h.location.href).toBe(`${origin}/clientes`);
    expect(h.pageListeners()).toBe(0);
    h.backTo('/dashboard');
    expect(router).toHaveBeenCalledTimes(2);
    expect(h.location.href).toBe(`${origin}/dashboard`);
  });

  it('sem owners mantém apenas dispatcher NOOP e restaura os métodos exatos da página', () => {
    const h = browser152(), retain = load152(h), live = state152();
    const push = h.history.pushState, replace = h.history.replaceState;
    expect(getEventListeners(h.target, 'popstate')).toHaveLength(1);
    const cleanup = retain(() => live);
    expect(getEventListeners(h.target, 'popstate')).toHaveLength(1);
    cleanup();
    cleanup();
    expect(h.pageListeners()).toBe(0);
    expect(getEventListeners(h.target, 'popstate')).toHaveLength(1);
    expect(h.history.pushState).toBe(push);
    expect(h.history.replaceState).toBe(replace);
    h.backTo('/livre');
    expect(h.location.href).toBe(`${origin}/livre`);
    expect(live.notify).not.toHaveBeenCalled();
  });

  it('Window injetada preserva fallback original e cleanup com zero listeners', () => {
    const app = browser152(), h = browser152(), retain = load152(app), live = state152();
    const push = h.history.pushState, replace = h.history.replaceState;
    const cleanup = retain(() => live, h.browser);
    h.backTo('/clientes');
    expect(h.location.href).toBe(`${origin}/leads`);
    expect(live.notify).toHaveBeenCalledOnce();
    cleanup();
    expect(h.pageListeners()).toBe(0);
    expect(getEventListeners(h.target, 'popstate')).toHaveLength(0);
    expect(h.history.pushState).toBe(push);
    expect(h.history.replaceState).toBe(replace);
    h.backTo('/livre');
    expect(h.location.href).toBe(`${origin}/livre`);
    expect(live.notify).toHaveBeenCalledOnce();
  });

  it('múltiplas posses não duplicam dispatcher e owner fechado não é chamado após cleanup/remount', () => {
    const h = browser152(), retain = load152(h), a = state152(), b = state152(false), c = state152();
    const closeA = retain(() => a), closeB = retain(() => b);
    closeA();
    h.backTo('/dashboard');
    expect(a.notify).not.toHaveBeenCalled();
    expect(b.notify).not.toHaveBeenCalled();
    const closeC = retain(() => c);
    h.backTo('/clientes');
    expect(a.notify).not.toHaveBeenCalled();
    expect(b.notify).not.toHaveBeenCalled();
    expect(c.notify).toHaveBeenCalledOnce();
    expect(h.location.href).toBe(`${origin}/dashboard`);
    expect(getEventListeners(h.target, 'popstate')).toHaveLength(1);
    closeC();
    closeB();
    h.backTo('/livre');
    expect(c.notify).toHaveBeenCalledOnce();
    expect(h.location.href).toBe(`${origin}/livre`);
  });

  it('preserva push/replace, click, beforeunload e callback customizado novo e ativo', () => {
    const h = browser152(), retain = load152(h);
    const push = h.history.pushState, replace = h.history.replaceState;
    let live = state152(false);
    const old = live;
    const cleanup = retain(() => live);
    h.history.pushState(null, '', '/leads/ficha');
    live = state152(true);
    h.history.pushState(null, '', '/clientes');
    h.history.replaceState(null, '', '/dashboard');
    expect(h.location.href).toBe(`${origin}/leads/ficha`);
    const click = anchorClick152();
    h.document.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    const unload = new Event('beforeunload', { cancelable: true });
    h.target.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    expect(live.notify).toHaveBeenCalledTimes(3);
    expect(old.notify).not.toHaveBeenCalled();
    live = state152(false);
    const freeUnload = new Event('beforeunload', { cancelable: true });
    h.target.dispatchEvent(freeUnload);
    expect(freeUnload.defaultPrevented).toBe(false);
    h.history.replaceState(null, '', '/livre');
    expect(h.location.href).toBe(`${origin}/livre`);
    expect(live.notify).not.toHaveBeenCalled();
    cleanup();
    expect(h.history.pushState).toBe(push);
    expect(h.history.replaceState).toBe(replace);
    expect(h.pageListeners()).toBe(0);
  });

  it('cleanup não sobrescreve métodos que outro proprietário substituiu', () => {
    const h = browser152(), retain = load152(h);
    const cleanup = retain(() => state152(false));
    const customPush = vi.fn(), customReplace = vi.fn();
    h.history.pushState = customPush;
    h.history.replaceState = customReplace;
    cleanup();
    expect(h.history.pushState).toBe(customPush);
    expect(h.history.replaceState).toBe(customReplace);
    expect(h.pageListeners()).toBe(0);
  });

  it('contexto VM não injeta Window ou document no global de teste', () => {
    const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
    const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
    const h = browser152(), retain = load152(h);
    const cleanup = retain(() => state152(false));
    cleanup();
    expect(Object.getOwnPropertyDescriptor(globalThis, 'window')).toEqual(windowDescriptor);
    expect(Object.getOwnPropertyDescriptor(globalThis, 'document')).toEqual(documentDescriptor);
  });

  it('posse livre não confirma destino recusado por outra posse antes de assumir o bloqueio', () => {
    const h = browser152(), retain = load152(h), a = state152(false), b = state152();
    const closeA = retain(() => a), closeB = retain(() => b);
    h.backTo('/clientes');
    expect(h.location.href).toBe(`${origin}/leads`);
    expect(a.notify).not.toHaveBeenCalled();
    expect(b.notify).toHaveBeenCalledOnce();
    closeB(); a.blocked = true;
    h.backTo('/dashboard');
    expect(h.location.href).toBe(`${origin}/leads`);
    expect(a.notify).toHaveBeenCalledOnce();
    closeA();
  });

  it('wrapper encerrado fora de ordem não consulta nem bloqueia uma posse já descartada', () => {
    const h = browser152(), retain = load152(h), a = state152(), b = state152(false);
    const readA = vi.fn(() => a), readB = vi.fn(() => b);
    const closeA = retain(readA), closeB = retain(readB);
    closeA(); closeB();
    h.history.pushState(null, '', '/clientes');
    h.history.replaceState(null, '', '/dashboard');
    expect(h.location.href).toBe(`${origin}/dashboard`);
    expect(readA).not.toHaveBeenCalled();
    expect(readB).not.toHaveBeenCalled();
    expect(a.notify).not.toHaveBeenCalled();
    expect(b.notify).not.toHaveBeenCalled();
    expect(h.pageListeners()).toBe(0);
  });
});
