import { z } from "zod";

/** Candidato RO35: valida forma/contexto; NÃO certifica journal, perna ou catálogo SQL. */
export const PAGE_SIZE35 = 20 as const;
export const MAX_PAGES35 = 10 as const;
export const int32_35 = z.number().int().positive().max(2147483647);
// UUID PostgreSQL textual canônico; nenhuma geração, alias ou normalização.
export const journalId35 = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
export const sessionScope35 = z.string().regex(/^[0-9a-f]{64}$/);
export const dinheiro35 = z.string().regex(/^(0|[1-9][0-9]{0,9})\.[0-9]{2}$/).refine(v => v !== "0.00");
export const transacaoId35 = z.string().regex(/^[1-9][0-9]{0,9}$/).refine(v => /^[1-9][0-9]{0,9}$/.test(v) && BigInt(v) <= 2147483647n);

/** Calendário gregoriano civil; não converte dinheiro/DATE em float/timestamp. */
export function dataCivilValida35(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const ano = Number(v.slice(0, 4)), mes = Number(v.slice(5, 7)), dia = Number(v.slice(8, 10));
  if (ano < 1900 || ano > 9999 || mes < 1 || mes > 12 || dia < 1) return false;
  const bis = ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
  return dia <= [31, bis ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1]!;
}
export const dataCivil35 = z.string().refine(dataCivilValida35);
/** UTC + seis microssegundos fixos: preserva ordenação exata do timestamptz SQL. */
export const instanteCursor35 = z.string().regex(/^\d{4}-\d{2}-\d{2}T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]\.[0-9]{6}Z$/)
  .refine(v => dataCivilValida35(v.slice(0, 10)));

/** JSON explícito/próprio antes do Zod: rejeita getters sem executá-los e não faz strip/default/coercion. */
export function jsonProprio35(value: unknown): boolean {
  const stack = new Set<object>(); let nodes = 0;
  function visit(v: unknown, depth: number): boolean {
    if (++nodes > 4096 || depth > 12) return false;
    if (v === null || typeof v === "string" || typeof v === "boolean") return true;
    if (typeof v === "number") return Number.isFinite(v);
    if (typeof v !== "object" || stack.has(v)) return false;
    const array = Array.isArray(v), proto = Object.getPrototypeOf(v);
    if (array ? proto !== Array.prototype : proto !== Object.prototype && proto !== null) return false;
    const ds = Object.getOwnPropertyDescriptors(v), keys = Reflect.ownKeys(ds);
    if (keys.some(k => typeof k !== "string")) return false;
    stack.add(v);
    if (array) {
      const length = ds.length?.value;
      if (!Number.isInteger(length) || length < 0 || length > 4096 || keys.length !== length + 1) return false;
      for (let i = 0; i < length; i++) {
        const d = ds[String(i)];
        if (!d || !d.enumerable || !("value" in d) || !visit(d.value, depth + 1)) return false;
      }
    } else {
      for (const key of keys as string[]) {
        const d = ds[key]!;
        if (!d.enumerable || !("value" in d) || !visit(d.value, depth + 1)) return false;
      }
    }
    stack.delete(v); return true;
  }
  try { return visit(value, 0); } catch { return false; }
}
export function proprio35<T extends z.ZodType>(schema: T) {
  return z.preprocess((v, ctx) => {
    if (!jsonProprio35(v)) {
      ctx.addIssue({ code: "custom", message: "Contrato35 exige JSON próprio e explícito." });
      return z.NEVER;
    }
    return v; // Validação de forma apenas; nunca completar ou normalizar.
  }, schema);
}
const familia35 = z.literal("multimodal_receber");
const ficha35 = { familia: familia35, contratoId: int32_35, clienteId: int32_35 };
const contexto35 = { ownerId: int32_35, sessionScope: sessionScope35 };
const referencia35 = { ...ficha35, parcelaId: int32_35, journalOperationId: journalId35 };
const cursorRaw35 = z.object({
  afterCreatedAt: instanteCursor35, afterJournalOperationId: journalId35,
  page: z.number().int().min(1).max(MAX_PAGES35 - 1),
}).strict();
/** SQL somente três campos; APP acrescenta somente assinatura, sem aliases/adapters. */
const cursorSigned35 = cursorRaw35.extend({ assinatura: z.string().regex(/^[0-9a-f]{64}$/) }).strict();
export const rawCursor35 = proprio35(cursorRaw35);
export const signedCursor35 = proprio35(cursorSigned35);
export type RawCursor35 = z.output<typeof rawCursor35>;
export type SignedCursor35 = z.output<typeof signedCursor35>;

export const comprovanteEntrada35 = proprio35(z.object({
  version: z.literal("referencia_comprovante35_v1"), ...referencia35, ...contexto35,
}).strict());
export const descobertaEntrada35 = proprio35(z.object({
  version: z.literal("descoberta_comprovante35_v1"), ...ficha35, ...contexto35,
  parcelaId: int32_35.nullable(), pageSize: z.literal(PAGE_SIZE35), cursor: cursorSigned35.nullable(),
}).strict());
export type ReferenciaComprovante35 = z.output<typeof comprovanteEntrada35>;
export type DescobertaEntrada35 = z.output<typeof descobertaEntrada35>;

export const requestLer35 = proprio35(z.object({ acao: z.literal("ler"), ...referencia35 }).strict());
export const requestDescobrir35 = proprio35(z.object({
  acao: z.literal("descobrir"), ...ficha35, parcelaId: int32_35.nullable(),
  pageSize: z.literal(PAGE_SIZE35), cursor: cursorRaw35.nullable(),
}).strict());
export type Request35 = z.output<typeof requestLer35> | z.output<typeof requestDescobrir35>;
const provaCampos35 = {
  transacaoCaixaId: transacaoId35, contaCaixaId: int32_35, modo: z.enum(["integral", "parcial"]),
  valorRecebido: dinheiro35, dataPagamento: dataCivil35,
};
const itemRaw35 = z.object({
  journalOperationId: journalId35, contratoId: int32_35, parcelaId: int32_35,
  clienteId: int32_35, ...provaCampos35,
}).strict();
const itemSqlRaw35 = itemRaw35.extend({ createdAt: instanteCursor35 }).strict();
export const itemComprovado35 = proprio35(itemRaw35);
export type ItemComprovado35 = z.output<typeof itemComprovado35>;
const versaoProva35 = { version: z.literal("comprovante_recebimento35_v1") };
const sqlProvaRaw35 = z.discriminatedUnion("status", [
  z.object({ ...versaoProva35, status: z.literal("comprovado"), ...referencia35, ...provaCampos35 }).strict(),
  z.object({ ...versaoProva35, status: z.literal("sem_prova"), ...referencia35,
    reason: z.literal("operacao_nao_localizada_no_escopo") }).strict(),
]);
export const comprovanteSql35 = proprio35(sqlProvaRaw35);
export const comprovanteResultado35 = proprio35(z.discriminatedUnion("status", [
  z.object({ ...versaoProva35, status: z.literal("comprovado"), ...referencia35, ...contexto35, ...provaCampos35 }).strict(),
  z.object({ ...versaoProva35, status: z.literal("sem_prova"), ...referencia35, ...contexto35,
    reason: z.literal("operacao_nao_localizada_no_escopo") }).strict(),
]));
export type ComprovanteResultado35 = z.output<typeof comprovanteResultado35>;

const paginaCampos35 = {
  version: z.literal("descoberta_comprovante35_v1"), status: z.literal("pagina"), ...ficha35,
  parcelaId: int32_35.nullable(), nextCursor: cursorRaw35.nullable(),
  continuation: z.enum(["fim", "proxima", "limite"]),
};
/** Comparação lexical é exata somente no formato UTC/microsegundos e UUID lowercase acima. */
export function compararKeyset35(a: { createdAt: string; journalOperationId: string }, b: { createdAt: string; journalOperationId: string }): number {
  return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 :
    a.journalOperationId < b.journalOperationId ? -1 : a.journalOperationId > b.journalOperationId ? 1 : 0;
}
function itemsContexto35(v: { contratoId: number; clienteId: number; parcelaId: number | null; items: ItemComprovado35[] }): boolean {
  return v.items.every(i => i.contratoId === v.contratoId && i.clienteId === v.clienteId && (v.parcelaId === null || i.parcelaId === v.parcelaId)) &&
    new Set(v.items.map(i => i.journalOperationId)).size === v.items.length &&
    new Set(v.items.map(i => i.transacaoCaixaId)).size === v.items.length;
}
/** SQL retorna até20 items + sentinela explícita provada, sem segunda chamada/COUNT/loop de páginas. */
export const descobertaSql35 = proprio35(z.object({
  ...paginaCampos35, pageSize: z.literal(PAGE_SIZE35), page: z.number().int().min(1).max(MAX_PAGES35),
  hasMore: z.boolean(), items: z.array(itemSqlRaw35).max(PAGE_SIZE35), sentinel: itemSqlRaw35.nullable(),
}).strict().superRefine((v, ctx) => {
  const all = v.sentinel === null ? v.items : [...v.items, v.sentinel];
  const last = v.items.at(-1);
  const bad = !itemsContexto35({ ...v, items: all }) ||
    all.some((item, pos) => pos > 0 && compararKeyset35(all[pos - 1]!, item) >= 0) ||
    v.hasMore !== (v.sentinel !== null) ||
    (v.hasMore && v.items.length !== PAGE_SIZE35) ||
    (!v.hasMore && (v.continuation !== "fim" || v.nextCursor !== null)) ||
    (v.hasMore && v.page === MAX_PAGES35 && (v.continuation !== "limite" || v.nextCursor !== null)) ||
    (v.hasMore && v.page < MAX_PAGES35 && (v.continuation !== "proxima" || !last || !v.nextCursor ||
      v.nextCursor.page !== v.page || v.nextCursor.afterCreatedAt !== last.createdAt ||
      v.nextCursor.afterJournalOperationId !== last.journalOperationId));
  if (bad) ctx.addIssue({ code: "custom", message: "Página SQL35 inconsistente." });
}));
export const descobertaResultado35 = proprio35(z.object({
  ...paginaCampos35, nextCursor: cursorSigned35.nullable(), ...contexto35, items: z.array(itemRaw35).max(PAGE_SIZE35),
}).strict().superRefine((v, ctx) => {
  const last = v.items.at(-1);
  if (!itemsContexto35(v) ||
    (v.continuation === "proxima" ? !v.nextCursor || v.items.length !== PAGE_SIZE35 ||
      v.nextCursor.afterJournalOperationId !== last?.journalOperationId : v.nextCursor !== null) ||
    (v.continuation === "limite" && v.items.length !== PAGE_SIZE35)) {
    ctx.addIssue({ code: "custom", message: "Página APP35 inconsistente." });
  }
}));
export type DescobertaResultado35 = z.output<typeof descobertaResultado35>;
