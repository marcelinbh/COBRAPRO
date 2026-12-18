export type NavigationState151 = { blocked: boolean; notify: () => void };

const earlyBrowser151 = typeof window === 'undefined' ? undefined : window;
// Wouter pode já envolver a instância History; restaurar não deve emitir replaceState.
const earlyReplace151 = earlyBrowser151?.History?.prototype.replaceState ?? earlyBrowser151?.history?.replaceState;
const activePop151 = new Map<symbol, { read: () => NavigationState151; pop: (event: PopStateEvent) => boolean }>();
// Avaliação do módulo precede os hooks do router. No próprio Window, capture
// não antecipa assinantes já registrados. Sem posse, este dispatcher é NOOP.
earlyBrowser151?.addEventListener('popstate', event => {
  const owners = [...activePop151.values()];
  // Só confirmar destino livre depois do veredito de TODAS as posses.
  const verdicts = owners.map(owner => ({ owner, state: owner.read() }));
  const blocked = verdicts.find(verdict => verdict.state.blocked);
  if (blocked) blocked.owner.pop(event);
  else for (const owner of owners) owner.pop(event);
}, true);

/** Só protege a posse RAM da página. Não autoriza sessão, não persiste intenção.
 * Intercepta History antes de Wouter notificar a troca de Route; o dispatcher
 * precoce restaura a URL antes dos assinantes. A consulta é sempre ao ref vivo.
 */
export function retainNavigation151(read: () => NavigationState151, browser: Window = window) {
  const history = browser.history;
  if (!history || !browser.location) return () => {};
  let pinned = browser.location.href;
  const push = history.pushState, replace = history.replaceState;
  let active = true;
  const stop = () => { if (!active) return false; const state = read(); if (!state.blocked) return false; state.notify(); return true; };
  const guardedPush: History['pushState'] = function (...args) { if (!stop()) { push.apply(history, args); pinned = browser.location.href; } };
  const guardedReplace: History['replaceState'] = function (...args) { if (!stop()) { replace.apply(history, args); pinned = browser.location.href; } };
  history.pushState = guardedPush; history.replaceState = guardedReplace;
  const owner = Symbol();
  const popReplace = browser === earlyBrowser151 ? earlyReplace151 ?? replace : replace;
  const click = (event: MouseEvent) => {
    const target = event.target as Element | null;
    const anchor = target?.closest?.('a[href]');
    if (!anchor || anchor.hasAttribute('download') || anchor.getAttribute('target') === '_blank') return;
    if (stop()) { event.preventDefault(); event.stopImmediatePropagation(); }
  };
  const pop = (event: PopStateEvent) => {
    if (!stop()) { pinned = browser.location.href; return false; }
    event.stopImmediatePropagation();
    // A operação nativa de voltar já ocorreu. Restaurar antes do render evita
    // desmontar a Route e perder o controlador. Nunca reproduz o comando.
    popReplace.call(history, history.state, '', pinned);
    return true;
  };
  const unload = (event: BeforeUnloadEvent) => {
    if (!read().blocked) return;
    event.preventDefault(); event.returnValue = '';
  };
  browser.document.addEventListener('click', click, true);
  if (browser === earlyBrowser151) activePop151.set(owner, { read, pop });
  else browser.addEventListener('popstate', pop, true);
  browser.addEventListener('beforeunload', unload);
  return () => {
    active = false;
    activePop151.delete(owner);
    browser.document.removeEventListener('click', click, true);
    if (browser !== earlyBrowser151) browser.removeEventListener('popstate', pop, true);
    browser.removeEventListener('beforeunload', unload);
    if (history.pushState === guardedPush) history.pushState = push;
    if (history.replaceState === guardedReplace) history.replaceState = replace;
  };
}
