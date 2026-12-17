export type NavigationState151 = { blocked: boolean; notify: () => void };

/** Só protege a posse RAM da página. Não autoriza sessão, não persiste intenção.
 * Intercepta History antes de Wouter notificar a troca de Route; popstate em captura
 * restaura a URL antes dos assinantes do router. A consulta é sempre ao ref vivo.
 */
export function retainNavigation151(read: () => NavigationState151, browser: Window = window) {
  const history = browser.history;
  if (!history || !browser.location) return () => {};
  let pinned = browser.location.href;
  const push = history.pushState, replace = history.replaceState;
  const stop = () => { const state = read(); if (!state.blocked) return false; state.notify(); return true; };
  const guardedPush: History['pushState'] = function (...args) { if (!stop()) { push.apply(history, args); pinned = browser.location.href; } };
  const guardedReplace: History['replaceState'] = function (...args) { if (!stop()) { replace.apply(history, args); pinned = browser.location.href; } };
  history.pushState = guardedPush; history.replaceState = guardedReplace;
  const click = (event: MouseEvent) => {
    const target = event.target as Element | null;
    const anchor = target?.closest?.('a[href]');
    if (!anchor || anchor.hasAttribute('download') || anchor.getAttribute('target') === '_blank') return;
    if (stop()) { event.preventDefault(); event.stopImmediatePropagation(); }
  };
  const pop = (event: PopStateEvent) => {
    if (!stop()) { pinned = browser.location.href; return; }
    event.stopImmediatePropagation();
    // A operação nativa de voltar já ocorreu. Restaurar antes do render evita
    // desmontar a Route e perder o controlador. Nunca reproduz o comando.
    replace.call(history, history.state, '', pinned);
  };
  const unload = (event: BeforeUnloadEvent) => {
    if (!read().blocked) return;
    event.preventDefault(); event.returnValue = '';
  };
  browser.document.addEventListener('click', click, true);
  browser.addEventListener('popstate', pop, true);
  browser.addEventListener('beforeunload', unload);
  return () => {
    browser.document.removeEventListener('click', click, true);
    browser.removeEventListener('popstate', pop, true);
    browser.removeEventListener('beforeunload', unload);
    if (history.pushState === guardedPush) history.pushState = push;
    if (history.replaceState === guardedReplace) history.replaceState = replace;
  };
}
