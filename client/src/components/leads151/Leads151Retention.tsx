import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import AuthRetention143 from '@/components/AuthRetention143';
import Leads151 from '@/pages/Leads151';
import { useLeads151 } from './useLeads151';
import { retainNavigation151 } from './navigation151';

/** Só notifica montagem após a liberação REAL143. Não prepara snapshot,
 * não confirma owner/cookie/geração nem libera as ações do controlador151.
 * A preparação inicial131 publica o snapshot sem notificar seus assinantes.
 */
function LeadsReleased151({ onReady, children }: { onReady: () => void; children: ReactNode }) {
  useLayoutEffect(onReady, [onReady]);
  return children;
}

/** Posse RAM acima de DashboardLayout, dos ramos 768px e da máscara auth.
 * A retenção existente só estaciona a árvore inerte; autoridade continua151/131.
 * Cookie/owner/geração novos trocam o token e destroem o workspace anterior.
 */
export default function Leads151Retention() {
  const auth = useAuth();
  const [, renderReleased] = useState(0);
  const onReady = useCallback(() => renderReleased(value => value + 1), []);
  const controller = useLeads151({ confirmed: !auth.loading && auth.error === null && !!auth.user,
    settled: !auth.loading && auth.error === null, owner: auth.user?.id ?? null, generation: auth.user?.dataGeneration131 ?? null });
  const live = useRef(controller); live.current = controller;
  useLayoutEffect(() => retainNavigation151(() => ({
    blocked: live.current.navigationBlocked(),
    notify: () => live.current.report('Há um pedido preservado. Confira o resultado antes de sair desta página.'),
  })), []);
  return <AuthRetention143><LeadsReleased151 onReady={onReady}><Leads151 controller={controller} /></LeadsReleased151></AuthRetention143>;
}
