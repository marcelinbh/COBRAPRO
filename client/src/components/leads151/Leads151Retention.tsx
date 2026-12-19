import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import AuthRetention143 from '@/components/AuthRetention143';
import Leads151 from '@/pages/Leads151';
import { useLeads151, type LeadsController151 } from './useLeads151';
import { retainNavigation151 } from './navigation151';
import { useLeadsEvolution153, type LeadsEvolutionController153 } from '@/components/leads153/useLeadsEvolution153';
import { LeadWhatsApp153 } from '@/components/leads153/LeadWhatsApp153';
import { delegarController153 } from '@/components/leads153/contracts153';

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
  return <Leads151Owner153 outer={{ confirmed: !auth.loading && auth.error === null && !!auth.user,
    settled: !auth.loading && auth.error === null, owner: auth.user?.id ?? null, generation: auth.user?.dataGeneration131 ?? null }}>
    {(delegated153, evolution153) => <AuthRetention143><LeadsReleased151 onReady={onReady}><Leads151 controller={delegated153} detailRead153={id => !evolution153.blocked() || evolution153.readDetailLead?.() === id} detailEscape153={() => { if (!evolution153.view.expanded) return false; evolution153.dismiss(); return true; }} detailActions153={lead => <LeadWhatsApp153 lead={lead} controller={evolution153} />} /></LeadsReleased151></AuthRetention143>}
  </Leads151Owner153>;
}

/** The same retained parent in the route and DOM lifecycle regressions. Children
 * receive only the controlled facade, never the original controller bypass. */
export function Leads151Owner153({ outer, children }: { outer: Parameters<typeof useLeads151>[0];
  children: (controller: LeadsController151, evolution: LeadsEvolutionController153) => ReactNode }) {
  const controller = useLeads151(outer);
  const evolution153 = useLeadsEvolution153(controller);
  const delegated153 = delegarController153(controller, evolution153);
  const live = useRef(delegated153); live.current = delegated153;
  useLayoutEffect(() => retainNavigation151(() => ({
    blocked: live.current.navigationBlocked(),
    notify: () => live.current.report('Há um pedido preservado. Confira o resultado ou o status da mensagem antes de sair desta página.'),
  })), []);
  return children(delegated153, evolution153);
}
