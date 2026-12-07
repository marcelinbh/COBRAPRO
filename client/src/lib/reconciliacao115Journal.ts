import { z } from 'zod';
import { intent115Schema, type Intent115 } from '../../../shared/reconciliacao115';

type Storage115 = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const owner115 = z.number().int().min(1).max(2147483647);
const scope115 = z.string().regex(/^[a-f0-9]{64}$/);
const stored115 = z.object({ version: z.literal(1), ownerId: owner115, sessionScope: scope115, intent: intent115Schema }).strict();
function key115(owner: number, scope: string) {
  owner115.parse(owner); scope115.parse(scope);
  return `cobrapro:reconciliacao115:${owner}:${scope}`;
}
function exact115(a: Intent115, b: Intent115) {
  return JSON.stringify(intent115Schema.parse(a)) === JSON.stringify(intent115Schema.parse(b));
}
export function loadJournal115(storage: Storage115, owner: number, scope: string): Intent115 | null {
  const raw = storage.getItem(key115(owner, scope));
  if (raw === null) return null;
  if (raw.length > 4096) throw new Error('Pedido local inválido. Preserve o registro.');
  const data = stored115.parse(JSON.parse(raw));
  if (data.ownerId !== owner || data.sessionScope !== scope) throw new Error('Pedido local de outra sessão.');
  return data.intent;
}
export function saveJournal115(storage: Storage115, owner: number, scope: string, intent: Intent115): void {
  const parsed = intent115Schema.parse(intent);
  const current = loadJournal115(storage, owner, scope);
  if (current && !exact115(current, parsed)) throw new Error('Há outro pedido sem encerramento.');
  storage.setItem(key115(owner, scope), JSON.stringify(stored115.parse({ version: 1, ownerId: owner, sessionScope: scope, intent: parsed })));
  if (!exact115(loadJournal115(storage, owner, scope)!, parsed)) throw new Error('Pedido local não confirmado.');
}
/** Só chamar após confirmed ou not_executed autoritativo, nunca em timeout/not_found. */
export function clearJournal115(storage: Storage115, owner: number, scope: string, expected: Intent115): void {
  const current = loadJournal115(storage, owner, scope);
  if (!current || !exact115(current, expected)) throw new Error('Pedido local mudou. Preserve o registro.');
  storage.removeItem(key115(owner, scope));
  if (storage.getItem(key115(owner, scope)) !== null) throw new Error('Não foi possível encerrar o pedido local.');
}
