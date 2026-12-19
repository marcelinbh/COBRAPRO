import { preparacao153, resultado153, leituraResultado153, historico153, serializarPedido153,
  type PrepararInput153, type Preparacao153, type Resultado153, type Historico153, type Estado153,
} from '@shared/leadsEvolution153';
import type { Scope151 } from '@shared/leads151';
import type { LeadsController151 } from '@/components/leads151/useLeads151';

// These are equality guards over the ONE nominal shared contract, not replacement DTOs.
export function autoridade153(value: Scope151, expected: Scope151) {
  if (value.ownerId !== expected.ownerId || value.generation !== expected.generation || value.sessionScope !== expected.sessionScope) throw Error('Autoridade divergente.');
}
export async function hashPedidoUI153(input: PrepararInput153): Promise<string> {
  const bytes = new TextEncoder().encode(serializarPedido153({ ownerId: input.ownerId, generation: input.generation, sessionScope: input.sessionScope }, input.pedido));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
function referencia153(value: Resultado153 | Preparacao153, input: PrepararInput153, hash: string, scope: Scope151) {
  autoridade153(value, scope);
  if (value.requestId !== input.requestId || value.leadId !== input.pedido.leadId || value.pedidoHash !== hash) throw Error('Referência divergente.');
}
export function validarPreparoUI153(raw: unknown, input: PrepararInput153, hash: string): Preparacao153 {
  const value = preparacao153.parse(raw); referencia153(value, input, hash, input);
  if (value.estado === 'preparado' && value.destinoMascarado === null) throw Error('Destino não conferido.');
  if (value.versaoEsperada !== input.pedido.versaoEsperada) throw Error('Versão divergente.');
  return value;
}
export function validarResultadoUI153(raw: unknown, input: PrepararInput153, hash: string, scope: Scope151, preparoId: string | null = null): Resultado153 {
  const value = resultado153.parse(raw); referencia153(value, input, hash, scope);
  if (preparoId && value.preparoId !== preparoId) throw Error('Preparação divergente.');
  return value;
}
export function validarLeituraUI153(raw: unknown, input: PrepararInput153, hash: string, scope: Scope151) {
  const value = leituraResultado153.parse(raw); autoridade153(value, scope);
  if (value.requestId !== input.requestId || value.leadId !== input.pedido.leadId || value.pedidoHash !== hash) throw Error('Consulta divergente.');
  if ((value.estado === 'presente') !== (value.resultado !== null)) throw Error('Consulta inconsistente.');
  if (value.resultado) validarResultadoUI153(value.resultado, input, hash, scope);
  return value;
}
export function validarHistoricoUI153(raw: unknown, scope: Scope151, leadId: string): Historico153 {
  const value = historico153.parse(raw); autoridade153(value, scope);
  if (value.leadId !== leadId) throw Error('Histórico divergente.');
  const seen = new Set<string>();
  for (const item of value.itens) {
    autoridade153(item, scope);
    if (item.leadId !== leadId || seen.has(item.requestId)) throw Error('Histórico inconsistente.');
    seen.add(item.requestId);
  }
  if (value.proximoCursor && (value.itens.length !== 25 || value.proximoCursor.id !== value.itens.at(-1)?.requestId || value.proximoCursor.instante !== value.itens.at(-1)?.instante)) throw Error('Cursor divergente.');
  return value;
}
export const nomeEstado153: Record<Estado153, string> = {
  preparado: 'Preparação conferida — não enviado', enviando: 'Envio em andamento', nao_solicitado: 'Não solicitado ao provedor',
  desconhecido: 'Resultado desconhecido — não reenvie', aceito_evolution: 'Aceito pela Evolution — entrega não comprovada',
  entregue: 'Entrega confirmada', lido: 'Leitura confirmada', cancelado: 'Cancelado antes do envio', recusado: 'Pedido recusado',
};

export type Gate153 = { blocked: () => boolean; navigationBlocked: () => boolean; fresh?: boolean; revalidate?: () => Promise<void>;
  readDetailLead?: () => string | null; openDetail?: LeadsController151['openDetail']; closeDetail?: LeadsController151['closeDetail'] };
/** Inversible facade: original handlers and RAM151/152 remain owned by controller151.
 * Live guards also protect stale callbacks in the same tick as the mutex153. */
export function delegarController153(controller: LeadsController151, gate: Gate153): LeadsController151 {
  const guarded: LeadsController151 = { ...controller,
    get fresh() { return controller.fresh && gate.fresh !== false; },
    confirmSession: () => gate.revalidate ? gate.revalidate() : controller.confirmSession(),
    get locked() { return controller.locked || gate.fresh === false || gate.blocked(); },
    // Only openDetail below consumes this exception; every other read/mutation
    // keeps its own blocking guard. The original151 read lock is never hidden.
    get readLocked() { return controller.readLocked || gate.fresh === false || gate.blocked() && !gate.readDetailLead?.(); },
    get busy() { return controller.busy || gate.fresh !== false && gate.blocked(); },
    hasPending: () => controller.hasPending() || gate.navigationBlocked(),
    navigationBlocked: () => controller.navigationBlocked() || gate.navigationBlocked(),
    execute: (...args) => gate.blocked() ? Promise.resolve(null) : controller.execute(...args),
    changeFilters: value => { if (!gate.blocked()) controller.changeFilters(value); },
    changeClosed: value => { if (!gate.blocked()) controller.changeClosed(value); },
    refresh: () => gate.blocked() ? Promise.resolve(false) : controller.refresh(),
    more: (...args) => gate.blocked() ? Promise.resolve() : controller.more(...args),
    openDetail: (id, moreHistory = false) => {
      if (controller.fresh === false || gate.fresh === false || gate.blocked() && gate.readDetailLead?.() !== id) return Promise.resolve();
      return (gate.openDetail ?? controller.openDetail)(id, moreHistory);
    },
    closeDetail: () => { if (!gate.navigationBlocked()) (gate.closeDetail ?? controller.closeDetail)(); },
    candidates: (...args) => gate.blocked() ? Promise.resolve() : controller.candidates(...args),
    source: (...args) => gate.blocked() ? Promise.resolve(null) : controller.source(...args),
    check: () => gate.blocked() ? Promise.resolve(null) : controller.check(),
    releaseRefusal: () => gate.blocked() ? Promise.resolve(false) : controller.releaseRefusal(),
    releaseConflict: () => gate.blocked() ? Promise.resolve(false) : controller.releaseConflict(),
  };
  return guarded;
}
