import { canonical145, exclusao145, type Exclusao145, type Intencao145 } from '../../../shared/emprestimosExcluidos145';
import { projection51 } from '../../../shared/obrigacoes51';

export function moedaExcl145(value: unknown): string {
  if (typeof value !== 'string' || !/^-?(0|[1-9]\d*)\.\d{2}$/.test(value)) return 'Não registrado';
  const negative = value.startsWith('-');
  const [whole, cents] = value.replace(/^-/, '').split('.');
  return `${negative ? '- ' : ''}R$ ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents}`;
}
export function textoExcl145(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value : typeof value === 'number' && Number.isFinite(value) ? String(value) : 'Não registrado';
}
export function dataExcl145(value: unknown): string {
  if (typeof value !== 'string') return 'Não registrado';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split('-').reverse().join('/');
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : 'Não registrado';
}
export async function shaExcl145(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
}
/** O saldo_residual físico pode ser zero numa parcela integral aberta. A cópia
 * usa a obrigação efetiva capturada, nunca infere dívida a partir desse campo. */
export function saldoParcelaExcl145(copia: Exclusao145, parcelaId: unknown): string | null {
  const parsed = projection51.safeParse(copia.snapshot.estadoObrigacoes);
  if (!parsed.success || parsed.data.userId !== copia.ownerId || parsed.data.contratoId !== copia.contratoId ||
      typeof parcelaId !== 'number' || !Number.isSafeInteger(parcelaId) || parcelaId <= 0 ||
      !copia.snapshot.parcelas.some(p => p.id === parcelaId)) return null;
  const ids = parsed.data.parcelas.map(p => p.parcelaId);
  if (new Set(ids).size !== ids.length || ids.some(id => !copia.snapshot.parcelas.some(p => p.id === id))) return null;
  return parsed.data.parcelas.find(p => p.parcelaId === parcelaId)?.obrigacaoAtual ?? null;
}
export async function validarCopia145(raw: unknown, ownerId: number, generation: number, exclusaoId?: string): Promise<Exclusao145> {
  const copia = exclusao145.parse(raw);
  if (copia.ownerId !== ownerId || copia.generation !== generation || (exclusaoId && copia.id !== exclusaoId)) throw Error('A cópia não pertence a esta consulta.');
  if (copia.autorId !== ownerId || copia.snapshot.autor.id !== ownerId || copia.snapshot.contrato.id !== copia.contratoId ||
      copia.snapshot.contrato.user_id !== ownerId || copia.snapshot.cliente.id !== copia.clienteId) throw Error('Os vínculos da cópia não foram confirmados.');
  const parcelas = new Set(copia.snapshot.parcelas.map(p => p.id));
  if (copia.snapshot.parcelas.some(p => p.contrato_id !== copia.contratoId || p.user_id !== ownerId || p.cliente_id !== copia.clienteId) ||
      copia.snapshot.movimentos.some(m => m.user_id !== ownerId || (m.contrato_id !== copia.contratoId && !parcelas.has(m.parcela_id)))) throw Error('Os vínculos financeiros da cópia não foram confirmados.');
  const parsed: unknown = JSON.parse(copia.snapshotCanonical);
  if (canonical145(parsed) !== canonical145(copia.snapshot) || await shaExcl145(copia.snapshotCanonical) !== copia.snapshotHash) throw Error('A integridade da cópia não foi confirmada.');
  return copia;
}
export async function validarConfirmacao145(raw: { ownerId: number; generation: number; requestId: string; request: unknown; payloadHash: string; exclusao: unknown }, pending: Intencao145) {
  if (raw.ownerId !== pending.ownerId || raw.generation !== pending.generation || raw.requestId !== pending.requestId ||
      canonical145(raw.request) !== canonical145(pending.request) || await shaExcl145(canonical145(pending.request)) !== raw.payloadHash) throw Error('A confirmação não corresponde ao pedido.');
  const copia = await validarCopia145(raw.exclusao, pending.ownerId, pending.generation);
  if (copia.contratoId !== pending.request.contratoId || copia.motivo !== pending.request.motivo || copia.dataEfetiva !== pending.request.referencia) throw Error('A cópia não corresponde à intenção confirmada.');
  return copia;
}
