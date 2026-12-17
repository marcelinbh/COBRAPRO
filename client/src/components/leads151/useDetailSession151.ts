import { useEffect } from 'react';
import type { LeadsController151 } from './useLeads151';

/** Ticket novo (incluindo auth refetch) invalida detalhe de rota E de menu.
 * O workspace mantém o modal/draft em RAM, mas nunca reaproveita a leitura antiga.
 * Não depende do detalhe retornado para não criar loop de releitura/reabertura.
 */
export function useDetailSession151(c: LeadsController151, routeId: string | null, modalId: string | null, openRoute: (id: string) => void) {
  useEffect(() => {
    if (!c.fresh) return;
    if (routeId) { openRoute(routeId); void c.openDetail(routeId); }
    else if (modalId) void c.openDetail(modalId);
  }, [routeId, c.fresh, c.epoch]);
}
