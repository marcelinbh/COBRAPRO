import { describe, expect, it, vi } from 'vitest';
import { retainNavigation151 } from './navigation151';

/** Projeção History/EventTarget em RAM. Não é navegação nativa de navegador. */
function browser151() {
  const windowListeners = new Map<string, Set<(event: any) => void>>();
  const documentListeners = new Map<string, Set<(event: any) => void>>();
  const add = (map: typeof windowListeners) => (name: string, fn: (event: any) => void) => { const set = map.get(name) ?? new Set(); set.add(fn); map.set(name, set); };
  const remove = (map: typeof windowListeners) => (name: string, fn: (event: any) => void) => map.get(name)?.delete(fn);
  const location = { href: 'https://fixture.invalid/leads' };
  const history = { state: null, pushState: vi.fn((_s: unknown, _t: string, url?: string | URL | null) => { location.href = new URL(String(url), location.href).href; }), replaceState: vi.fn((_s: unknown, _t: string, url?: string | URL | null) => { location.href = new URL(String(url), location.href).href; }) };
  const browser = { history, location, addEventListener: add(windowListeners), removeEventListener: remove(windowListeners), document: { addEventListener: add(documentListeners), removeEventListener: remove(documentListeners) } };
  return { browser: browser as unknown as Window, location, history, emit(name: string, event: any, doc = false) { for (const fn of (doc ? documentListeners : windowListeners).get(name) ?? []) fn(event); }, count: () => [...windowListeners.values(), ...documentListeners.values()].reduce((n, set) => n + set.size, 0) };
}
describe('retenção de navegação151', () => {
  it('bloqueia menu global, History e popstate somente enquanto há intenção viva; cleanup restaura exatamente os métodos', () => {
    const h = browser151(), originalPush = h.history.pushState, originalReplace = h.history.replaceState;
    let live = { blocked: false, notify: vi.fn() };
    const cleanup = retainNavigation151(() => live, h.browser);
    h.history.pushState(null, '', '/leads/ficha'); expect(h.location.href).toBe('https://fixture.invalid/leads/ficha');
    const oldNotify = live.notify; live = { blocked: true, notify: vi.fn() };
    h.history.pushState(null, '', '/clientes'); expect(h.location.href).toBe('https://fixture.invalid/leads/ficha');
    const click = { target: { closest: () => ({ hasAttribute: () => false, getAttribute: () => null }) }, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
    h.emit('click', click, true); expect(click.preventDefault).toHaveBeenCalledOnce();
    h.location.href = 'https://fixture.invalid/dashboard';
    const pop = { stopImmediatePropagation: vi.fn() }; h.emit('popstate', pop);
    expect(pop.stopImmediatePropagation).toHaveBeenCalledOnce(); expect(h.location.href).toBe('https://fixture.invalid/leads/ficha');
    expect(oldNotify).not.toHaveBeenCalled(); expect(live.notify).toHaveBeenCalledTimes(3);
    const unload = { preventDefault: vi.fn(), returnValue: undefined }; h.emit('beforeunload', unload); expect(unload.preventDefault).toHaveBeenCalledOnce();
    live = { blocked: false, notify: vi.fn() };
    h.history.pushState(null, '', '/clientes'); expect(h.location.href).toBe('https://fixture.invalid/clientes'); expect(live.notify).not.toHaveBeenCalled();
    cleanup(); expect(h.count()).toBe(0); expect(h.history.pushState).toBe(originalPush); expect(h.history.replaceState).toBe(originalReplace);
  });
});
