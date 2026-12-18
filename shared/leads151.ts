// Etapa151: contrato comercial isolado. Não contém valores ou escritores financeiros.
import { z } from 'zod';
import { documentoClienteValido, somenteDigitos } from './clientesInput';

export const id151 = z.number().int().positive().max(2147483647);
export const generation151 = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const uuid151 = z.string().uuid().transform(v => v.toLowerCase());
const seguro151 = (v: string) => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
export const texto151 = (max: number, min = 0) => z.string().max(max).refine(seguro151, 'Texto contém caracteres inválidos.').transform(v => v.trim()).pipe(z.string().min(min).max(max));
const opcional151 = (max: number) => texto151(max).nullable().transform(v => v === '' ? null : v);
export function dataCivil151(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < '0001-01-01') return false;
  const y = Number(v.slice(0, 4)), m = Number(v.slice(5, 7)), d = Number(v.slice(8, 10));
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  return m >= 1 && m <= 12 && d >= 1 && d <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
}
const data151 = z.string().refine(dataCivil151, 'Data civil inválida.');
export const instante151 = z.string().max(40).datetime({ offset: true }).refine(v => dataCivil151(v.slice(0, 10)) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).getUTCFullYear() >= 1 && new Date(v).getUTCFullYear() <= 9999, 'Instante inválido.');
export const instanteUtc151 = instante151.refine(v => /(?:Z|\+00:00)$/.test(v), 'Instante deve estar em UTC.');
export const etapa151 = z.enum(['novo', 'em_contato', 'documentacao', 'em_analise']);
export const estado151 = z.enum(['aberto', 'convertido', 'perdido', 'duplicado']);
export const motivo151 = z.enum(['desistencia', 'sem_retorno', 'sem_interesse', 'nao_elegivel', 'outro']);
const documento151 = texto151(64).refine(documentoClienteValido, 'Informe CPF/CNPJ válido ou deixe vazio.').transform(v => somenteDigitos(v) || null).nullable();
const telefone151 = texto151(64).refine(v => {
  if (!v) return true;
  const d = somenteDigitos(v);
  return /^[+\d\s().\-]+$/.test(v) && ([10, 11].includes(d.length) || (d.startsWith('55') && [12, 13].includes(d.length)));
}, 'Informe telefone com DDD válido ou deixe vazio.').transform(v => somenteDigitos(v) || null).nullable();
const email151 = texto151(320).refine(v => !v || z.string().email().safeParse(v).success, 'E-mail inválido.').transform(v => v.toLowerCase() || null).nullable();
const camposDados151 = {
  nome: texto151(255, 2), documento: documento151, whatsapp: telefone151, email: email151,
  origem: z.enum(['manual', 'outra']), origemDescricao: opcional151(120), observacao: opcional151(4000),
  proximaDescricao: opcional151(500), proximaEm: instante151.nullable(),
};
export const dados151 = z.object(camposDados151).strict().refine(v => (v.proximaDescricao === null) === (v.proximaEm === null), 'Informe descrição e data da próxima ação juntas.');
// Criação manual não pode fabricar associação122. A edição importada é conferida
// sob lock pela RPC152; ampliar a leitura não transforma origem em autoridade.
const origemEdicao151 = z.enum(['manual', 'outra', 'autocadastro']);
export const dadosEdicao151 = z.object({ ...camposDados151, origem: origemEdicao151 }).strict().refine(v => (v.proximaDescricao === null) === (v.proximaEm === null), 'Informe descrição e data da próxima ação juntas.');
export type DadosEdicao151 = z.infer<typeof dadosEdicao151>;
export const scope151 = z.object({ ownerId: id151, sessionScope: z.string().regex(/^[a-f0-9]{64}$/), generation: generation151 }).strict();
export const filtros151 = z.object({ busca: texto151(255), origem: z.enum(['todas', 'manual', 'outra', 'autocadastro']), inicio: data151.nullable(), fim: data151.nullable(), proxima: z.enum(['todas', 'hoje', 'vencidas', 'sem_agendamento']) }).strict().refine(v => !v.inicio || !v.fim || v.inicio <= v.fim, 'Período invertido.');
export const cursor151 = z.object({ instante: instanteUtc151, id: uuid151 }).strict();
const versaoEsperada151 = z.number().int().min(1).max(2147483646);
const justificativa151 = texto151(1000, 3);
const comandosBase151 = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('criar'), id: uuid151, dados: dados151 }).strict(),
  z.object({ acao: z.literal('editar'), id: uuid151, versaoEsperada: versaoEsperada151, dados: dadosEdicao151 }).strict(),
  z.object({ acao: z.literal('mover'), id: uuid151, versaoEsperada: versaoEsperada151, etapa: etapa151 }).strict(),
  z.object({ acao: z.literal('nota'), id: uuid151, versaoEsperada: versaoEsperada151, texto: texto151(4000, 1) }).strict(),
  z.object({ acao: z.literal('perder'), id: uuid151, versaoEsperada: versaoEsperada151, motivo: motivo151, justificativa: texto151(1000) }).strict(),
  z.object({ acao: z.literal('reabrir'), id: uuid151, versaoEsperada: versaoEsperada151, etapa: etapa151, justificativa: justificativa151 }).strict(),
  z.object({ acao: z.literal('duplicar'), id: uuid151, versaoEsperada: versaoEsperada151, tipoAlvo: z.enum(['lead', 'cliente']), alvoId: z.string().max(36), justificativa: justificativa151 }).strict(),
  z.object({ acao: z.literal('converter'), id: uuid151, versaoEsperada: versaoEsperada151, modo: z.enum(['criar', 'vincular']), clienteId: id151.nullable(), candidatosRevisados: z.literal(true) }).strict(),
]);
const alvoValido151 = (tipo: 'lead' | 'cliente', id: string) => tipo === 'lead'
  ? uuid151.safeParse(id).success && id === id.toLowerCase()
  : /^[1-9]\d{0,9}$/.test(id) && id151.safeParse(Number(id)).success;
export const comando151 = comandosBase151.superRefine((v, ctx) => {
  if (v.acao === 'perder' && v.motivo === 'outro' && v.justificativa.length < 3) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Outro motivo exige justificativa.', path: ['justificativa'] });
  if (v.acao === 'converter' && ((v.modo === 'criar') !== (v.clienteId === null))) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Selecione o cliente somente no vínculo.', path: ['clienteId'] });
  if (v.acao === 'duplicar' && (!alvoValido151(v.tipoAlvo, v.alvoId) || (v.tipoAlvo === 'lead' && v.alvoId === v.id))) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Alvo de duplicidade inválido.', path: ['alvoId'] });
});
export const listarInput151 = scope151.extend({ estado: z.enum(['aberto', 'encerrados']), etapa: etapa151.nullable(), filtros: filtros151, cursor: cursor151.nullable() }).strict();
export const detalheInput151 = scope151.extend({ id: uuid151, cursor: cursor151.nullable() }).strict();
export const candidatosInput151 = scope151.extend({ id: uuid151, busca: texto151(255), offset: z.number().int().min(0).max(2147483622) }).strict();
export const intencao151 = scope151.extend({ requestId: uuid151, request: comando151 }).strict();
export const resultadoInput151 = intencao151;
export type Scope151 = z.infer<typeof scope151>;
export type Comando151 = z.infer<typeof comando151>;
export type Intencao151 = z.infer<typeof intencao151>;

const camposRegistro151 = {
  id: uuid151, userId: id151, ...camposDados151, origem: origemEdicao151, proximaEm: instanteUtc151.nullable(),
  etapa: etapa151, estado: estado151, entradaEtapa: instanteUtc151, createdAt: instanteUtc151, updatedAt: instanteUtc151,
  versao: z.number().int().min(1).max(2147483647), clienteId: id151.nullable(), motivo: motivo151.nullable(),
  justificativa: opcional151(1000), tipoAlvo: z.enum(['lead', 'cliente']).nullable(), alvoId: z.string().max(36).nullable(),
};
export const registro151 = z.object(camposRegistro151).strict().superRefine((r, ctx) => {
  const fail = () => ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Estado do lead inconsistente.' });
  if ((r.proximaDescricao === null) !== (r.proximaEm === null)) fail();
  if ((r.estado === 'convertido') !== (r.clienteId !== null)) fail();
  if ((r.estado === 'perdido') !== (r.motivo !== null)) fail();
  if (r.estado === 'perdido' && r.motivo === 'outro' && (!r.justificativa || r.justificativa.length < 3)) fail();
  if (r.estado === 'duplicado') {
    if (!r.tipoAlvo || !r.alvoId || !r.justificativa || r.justificativa.length < 3 || !alvoValido151(r.tipoAlvo, r.alvoId) || (r.tipoAlvo === 'lead' && r.alvoId === r.id)) fail();
  } else if (r.tipoAlvo !== null || r.alvoId !== null) fail();
  if (Date.parse(r.createdAt) > Date.parse(r.updatedAt) || Date.parse(r.entradaEtapa) < Date.parse(r.createdAt) || Date.parse(r.entradaEtapa) > Date.parse(r.updatedAt)) fail();
});
export type Registro151 = z.infer<typeof registro151>;
export const evento151 = z.object({ id: uuid151, leadId: uuid151, userId: id151,
  tipo: z.enum(['criar', 'editar', 'mover', 'nota', 'perder', 'reabrir', 'duplicar', 'converter']),
  instante: instanteUtc151, versao: z.number().int().min(1).max(2147483647), descricao: texto151(4000, 1),
}).strict();
export type Evento151 = z.infer<typeof evento151>;
const envelope151 = z.object({ versao: z.literal('leads151_v1'), ownerId: id151, generation: generation151 }).strict();
const quantidade151 = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const lista151 = envelope151.extend({ items: z.array(registro151).max(25), counts: z.object({ novo: quantidade151, em_contato: quantidade151, documentacao: quantidade151, em_analise: quantidade151, encerrados: quantidade151 }).strict(), nextCursor: cursor151.nullable() }).strict();
export const detalhe151 = envelope151.extend({ registro: registro151, eventos: z.array(evento151).max(25), nextCursor: cursor151.nullable() }).strict();
// Clientes legados são projeção somente leitura: não aplicar validadores de nova escrita a documentos antigos.
const candidatoTexto151 = (max: number) => z.string().max(max).refine(seguro151).nullable();
export const candidatos151 = envelope151.extend({ items: z.array(z.object({ id: id151, nome: z.string().min(1).max(255).refine(seguro151), documento: candidatoTexto151(64), telefone: candidatoTexto151(64), email: candidatoTexto151(320) }).strict()).max(25), hasMore: z.boolean(), offset: z.number().int().min(0).max(2147483622) }).strict();
export const respostaComando151 = envelope151.extend({ requestId: uuid151, request: comando151, registro: registro151, evento: evento151 }).strict();
export const recuperacao151 = z.discriminatedUnion('status', [
  envelope151.extend({ status: z.literal('confirmado'), resultado: respostaComando151 }).strict(),
  envelope151.extend({ status: z.literal('ausente'), requestId: uuid151, request: comando151 }).strict(),
]);
export type Lista151 = z.infer<typeof lista151>;
export type Detalhe151 = z.infer<typeof detalhe151>;
export type Candidatos151 = z.infer<typeof candidatos151>;
export type RespostaComando151 = z.infer<typeof respostaComando151>;
export type Recuperacao151 = z.infer<typeof recuperacao151>;

/** Igualdade semântica de JSON: ordena apenas chaves; preserva arrays, strings e inteiros exatos. Não é hash JSONB. */
export function canonical151(v: unknown): string {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  if (typeof v === 'number' && Number.isSafeInteger(v)) return String(v);
  if (Array.isArray(v)) return '[' + v.map(canonical151).join(',') + ']';
  if (!v || typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype) throw Error('JSON151 inválido.');
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical151((v as Record<string, unknown>)[k])).join(',') + '}';
}
