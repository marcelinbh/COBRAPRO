import { z } from 'zod';

export const uid122 = z.number().int().positive().max(2147483647);
export const uuid122 = z.string().uuid();
export const hash122 = z.string().regex(/^[a-f0-9]{64}$/);
export const token122 = z.string().regex(/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/);
const clean = (max: number) => z.string().refine(v => !/[\u0000-\u001f\u007f-\u009f]/u.test(v)).transform(v => v.trim()).pipe(z.string().max(max));
export const payload122 = z.object({
  nome: clean(255).pipe(z.string().min(2)),
  telefone: clean(20).refine(v => v === '' || /^\+?[0-9 ()-]{3,20}$/.test(v)).optional(),
  email: clean(320).refine(v => v === '' || /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(v)).optional(),
}).strict();
export const publicContext122 = z.object({ token: token122 }).strict();
export const publicSubmit122 = publicContext122.extend({ chave: uuid122, payload: payload122 }).strict();
export const decisionIntent122 = z.object({ chave: uuid122, solicitacaoId: uuid122, acao: z.enum(['aprovar', 'rejeitar']) }).strict();
export const privateRequest122 = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('emitir'), chave: uuid122 }).strict(),
  z.object({ acao: z.literal('listar') }).strict(),
  z.object({ acao: z.literal('revogar'), linkId: uuid122 }).strict(),
  z.object({ acao: z.literal('pendentes'), offset: z.number().int().min(0).max(500) }).strict(),
  z.object({ acao: z.literal('decidir'), intent: decisionIntent122 }).strict(),
  z.object({ acao: z.literal('recuperar'), chave: uuid122, tipo: z.enum(['emissao', 'decisao']) }).strict(),
]);
export const scopedRequest122 = z.object({ sessionScope: hash122, pedido: privateRequest122 }).strict();
const instant = z.string().max(64).refine(v => Number.isFinite(Date.parse(v)));
export const link122 = z.object({ id: uuid122, emissaoChave: uuid122, expiraEm: instant, revogadoEm: instant.nullable() }).strict();
export const pending122 = z.object({ id: uuid122, linkId: uuid122, nome: z.string().min(2).max(255), telefone: z.string().max(20).nullable(), email: z.string().max(320).nullable(), expiraEm: instant }).strict();
export const result122 = z.object({ solicitacaoId: uuid122, estado: z.enum(['aprovado', 'rejeitado']), clienteId: uid122.nullable() }).strict().refine(v => (v.estado === 'aprovado') === (v.clienteId !== null));
export const privateResponse122 = z.discriminatedUnion('status', [
  z.object({ ownerId: uid122, status: z.literal('issued'), link: link122 }).strict(),
  z.object({ ownerId: uid122, status: z.literal('links'), links: z.array(link122).max(10) }).strict(),
  z.object({ ownerId: uid122, status: z.literal('revoked'), linkId: uuid122 }).strict(),
  z.object({ ownerId: uid122, status: z.literal('pending'), offset: z.number().int().min(0).max(500), total: z.number().int().min(0).max(500), solicitacoes: z.array(pending122).max(25) }).strict(),
  z.object({ ownerId: uid122, status: z.literal('confirmed'), result: result122 }).strict(),
  z.object({ ownerId: uid122, status: z.literal('not_found') }).strict(),
]);
export const publicResponse122 = z.object({ status: z.enum(['ready', 'received', 'unavailable', 'limited', 'invalid', 'conflict']) }).strict();
export type PrivateRequest122 = z.infer<typeof privateRequest122>;
export type PrivateResponse122 = z.infer<typeof privateResponse122>;
export type DecisionIntent122 = z.infer<typeof decisionIntent122>;
export const fixedMessage122 = 'Autocadastro sem confirmação. Preserve o pedido original e consulte o resultado; não crie outra chave para a mesma intenção.';
