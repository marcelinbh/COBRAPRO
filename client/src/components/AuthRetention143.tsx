import { Activity, useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/_core/hooks/useAuth';
import DashboardLayout from './DashboardLayout';
import { ContextoObservacoes109 } from './ObservacaoDisponibilidade109';
import { generationBlock131, generationSnapshot131, subscribeGeneration131 } from '@/lib/dataGeneration131';

type Release143 = Readonly<{ node: HTMLDivElement; owner: number; generation: number }>;

/** Só retém posse RAM; nunca confirma sessão nem substitui os guardas da ficha. */
export default function AuthRetention143({ children }: { children: ReactNode }) {
  const { user, loading, error } = useAuth();
  const identity = user && Number.isSafeInteger(user.id) && user.id > 0 &&
    Number.isSafeInteger(user.dataGeneration131) && user.dataGeneration131 >= 0 && user.maintenance131 === false
    ? `${user.id}:${user.dataGeneration131}` : null;
  const owner = identity === null ? null : user!.id;
  const generation = identity === null ? null : user!.dataGeneration131;
  const blocked = useSyncExternalStore(subscribeGeneration131, generationBlock131, generationBlock131);
  const snapshot = useSyncExternalStore(subscribeGeneration131, generationSnapshot131, generationSnapshot131);
  const confirmed = !loading && error === null && identity !== null && blocked === null &&
    snapshot?.owner === owner && snapshot?.generation === generation;
  const mounted = useRef<string | null>(null);
  const [release, setRelease] = useState<Release143 | null>(null);
  // A ref callback is the only release authority: a stale non-null slot can never release B.
  const releaseRef = useCallback((node: HTMLDivElement | null) => {
    if (node === null) {
      setRelease(null);
      return;
    }
    // A barreira pode publicar o snapshot sem notificar o render do pai.
    // Validar o testemunho real no instante da anexação, nunca a closure antiga.
    const releasedSnapshot = generationSnapshot131();
    const releasedBlock = generationBlock131();
    if (identity === null || loading || error !== null || releasedBlock !== null ||
        releasedSnapshot?.owner !== owner || releasedSnapshot?.generation !== generation) {
      setRelease(null);
      return;
    }
    setRelease({ node, owner: owner!, generation: generation! });
  }, [identity, owner, generation, loading, error, blocked, snapshot]);
  if (identity !== mounted.current) mounted.current = null;
  const releasedForIdentity = release !== null && release.owner === owner && release.generation === generation;
  if (confirmed && releasedForIdentity) mounted.current = identity;
  const retain = identity !== null && blocked === null && mounted.current === identity;
  const eligible = confirmed && releasedForIdentity && retain;
  const [host] = useState(() => document.createElement('div'));
  const parking = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLDivElement>(null);
  const masked = !eligible;
  useLayoutEffect(() => {
    const destination = eligible && release ? release.node : parking.current;
    destination?.appendChild(host);
  }, [eligible, release, host]);
  useLayoutEffect(() => {
    if (!masked) return;
    const controls = () => Array.from(notice.current?.querySelectorAll?.<HTMLElement>('button, input, select, textarea, a[href], area[href], [tabindex], [contenteditable="true"]') ?? []).filter(node => {
      if (node.tabIndex < 0 || node.matches(':disabled') || node.closest('[hidden], [inert]')) return false;
      const visibility = node.ownerDocument.defaultView?.getComputedStyle(node).visibility;
      if (visibility === 'hidden' || visibility === 'collapse') return false;
      for (let parent: HTMLElement | null = node; parent; parent = parent.parentElement) {
        const style = parent.ownerDocument.defaultView?.getComputedStyle(parent);
        if (style?.display === 'none') return false;
      }
      return true;
    }).sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity));
    let redirecting = false;
    const focusNotice = (last = false) => {
      if (redirecting) return;
      redirecting = true;
      try {
        const nodes = controls();
        ((last ? nodes.at(-1) : nodes[0]) ?? notice.current)?.focus?.({ preventScroll: true });
        if (!notice.current?.contains(document.activeElement)) notice.current?.focus?.({ preventScroll: true });
      } finally { redirecting = false; }
    };
    const block = (event: Event) => {
      if (event.type === 'keydown' && (event as KeyboardEvent).key === 'Tab') {
        const nodes = controls();
        const active = document.activeElement;
        const backward = (event as KeyboardEvent).shiftKey;
        if (!nodes.includes(active as HTMLElement) || active === (backward ? nodes[0] : nodes.at(-1))) {
          event.preventDefault(); event.stopImmediatePropagation();
          focusNotice(backward);
        }
        return;
      }
      if (event.type === 'focusout') {
        const next = (event as FocusEvent).relatedTarget;
        if (!(next instanceof Node) || !notice.current?.contains(next)) focusNotice();
        return;
      }
      if (event.target instanceof Node && notice.current?.contains(event.target)) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (event.type === 'focusin') focusNotice();
    };
    const events = ['click', 'pointerdown', 'mousedown', 'keydown', 'input', 'change', 'submit', 'focusin', 'focusout'];
    for (const name of events) document.addEventListener(name, block, true);
    const active = document.activeElement;
    if (active instanceof HTMLElement && !notice.current?.contains(active)) active.blur();
    focusNotice();
    return () => { for (const name of events) document.removeEventListener(name, block, true); };
  }, [masked]);
  return <>
    <div ref={notice} tabIndex={masked ? -1 : undefined} data-auth-lifecycle143-notice={masked ? '' : undefined}>
      {masked && <style>{'body * { visibility: hidden !important; pointer-events: none !important; } body [data-auth-lifecycle143-notice], body [data-auth-lifecycle143-notice] * { visibility: visible !important; pointer-events: auto !important; }'}</style>}
      <DashboardLayout><div ref={releaseRef} /></DashboardLayout>
    </div>
    <div ref={parking} hidden inert aria-hidden="true" style={{ display: 'none' }} data-auth-lifecycle143-parking="" />
    {retain ? <Activity mode={eligible ? 'visible' : 'hidden'}>{createPortal(<ContextoObservacoes109.Provider value={user?.role !== 'admin'}>{children}</ContextoObservacoes109.Provider>, host, identity!)}</Activity> : null}
  </>;
}
