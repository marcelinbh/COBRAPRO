import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  int32_35, sessionScope35, proprio35, comprovanteEntrada35, descobertaEntrada35,
  requestLer35, requestDescobrir35, comprovanteSql35, comprovanteResultado35,
  descobertaSql35, descobertaResultado35, compararKeyset35,
  type Request35, type ComprovanteResultado35, type DescobertaResultado35,
} from "../../shared/comprovantes35Ro";
import { checkSession51 } from "./obrigacoes51Rpc";
import { ENV } from "../_core/env";
import { assinarCursor35, verificarCursor35, type ContextoCursor35 } from "./comprovantes35Cursor";

export const RPC_COMPROVANTES35 = "rpc_comprovantes35_ro" as const;
export const READ_TIMEOUT35_MS = 5000;
/** SDK2.118 lazy builder: abort e retry(false), sem REST/storage/financeiro no contrato. */
export interface ChamadaComprovantes35 extends PromiseLike<unknown> {
  retry(enabled: false): ChamadaComprovantes35;
  abortSignal(signal: AbortSignal): ChamadaComprovantes35;
}
export interface ClienteComprovantes35 {
  rpc(nome: typeof RPC_COMPROVANTES35, args: { p_user_id: number; p_request: Request35 }): ChamadaComprovantes35;
}
const erroSdk35 = z.object({
  code: z.string().optional(), message: z.string().optional(),
  details: z.string().nullable().optional(), hint: z.string().nullable().optional(),
}).strict();
/** Campos own mínimos; opcionais apenas metadata documentada/observada do SDK2.118. */
const envelope35 = proprio35(z.object({
  data: z.unknown(), error: erroSdk35.nullable(), status: z.number().int().min(0).max(599),
  count: z.number().int().nonnegative().nullable().optional(), statusText: z.string().optional(),
  success: z.boolean().optional(), // SDK2.118 real retorna este campo próprio em sucesso/falha.
}).strict());
const PUBLIC_MESSAGE35 = "Leitura35 indisponível ou inválida; nenhum comprovante foi confirmado.";
function falha35(code: ConstructorParameters<typeof TRPCError>[0]["code"] = "INTERNAL_SERVER_ERROR"): never {
  // Não propagar cause/message/details/hint/código SQL, payload, tenant ou credenciais.
  throw new TRPCError({ code, message: PUBLIC_MESSAGE35 });
}
function sqlError35(code: string | undefined): never {
  falha35(code === "42501" ? "NOT_FOUND" :
    ["22023", "22P02", "22007", "22008"].includes(code ?? "") ? "BAD_REQUEST" :
    ["23514", "23505", "40001", "40P01"].includes(code ?? "") ? "CONFLICT" :
    ["55000", "42883", "PGRST202", "0A000"].includes(code ?? "") ? "PRECONDITION_FAILED" :
    "INTERNAL_SERVER_ERROR");
}
function own35(v: unknown, key: string): boolean {
  try { return typeof v === "object" && v !== null && Object.prototype.hasOwnProperty.call(v, key); }
  catch { return false; }
}
async function rpc35(client: ClienteComprovantes35, uid: number, request: Request35): Promise<unknown> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let raw: unknown;
  try {
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => { controller.abort(); reject(new Error("READ35_TIMEOUT")); }, READ_TIMEOUT35_MS);
    });
    // POST é transporte do jsonb; read-only é propriedade SQL a certificar, não inferência de HTTP.
    const call = client.rpc(RPC_COMPROVANTES35, { p_user_id: uid, p_request: request })
      .retry(false).abortSignal(controller.signal);
    raw = await Promise.race([Promise.resolve(call), deadline]);
  } catch { falha35(); }
  finally { if (timer !== undefined) clearTimeout(timer); }
  // z.unknown isolado permite undefined: exigir a chave/data own antes de validar o envelope.
  if (!["data", "error", "status"].every(key => own35(raw, key))) falha35();
  const parsed = envelope35.safeParse(raw);
  if (!parsed.success) falha35();
  const r = parsed.data;
  if (r.success !== undefined && r.success !== (r.error === null)) falha35();
  if (r.error !== null) {
    // Código SQL só classifica envelope de falha HTTP plausível; nunca retornar o erro externo.
    if (r.status < 400) falha35();
    sqlError35(r.error.code);
  }
  if (r.status !== 200 || r.data === null || r.data === undefined) falha35();
  return r.data;
}
function contextoReal35(uid: number, scope: string): void {
  if (!int32_35.safeParse(uid).success || !sessionScope35.safeParse(scope).success) falha35();
}

export async function lerComprovante35(
  client: ClienteComprovantes35, ownerReal: number, scopeReal: string, input: unknown,
): Promise<ComprovanteResultado35> {
  contextoReal35(ownerReal, scopeReal);
  const entrada = comprovanteEntrada35.safeParse(input);
  if (!entrada.success) falha35("BAD_REQUEST");
  const v = entrada.data;
  checkSession51(ownerReal, scopeReal, v);
  const request = requestLer35.parse({ acao: "ler", familia: v.familia,
    journalOperationId: v.journalOperationId, contratoId: v.contratoId, parcelaId: v.parcelaId, clienteId: v.clienteId });
  const sql = comprovanteSql35.safeParse(await rpc35(client, ownerReal, request));
  if (!sql.success) falha35();
  const d = sql.data;
  if (d.familia !== v.familia || d.journalOperationId !== v.journalOperationId ||
    d.contratoId !== v.contratoId || d.parcelaId !== v.parcelaId || d.clienteId !== v.clienteId) falha35();
  // Somente após DTO SQL estrito/contexto exato: DTO APP final, inclusive sem_prova explícito.
  const app = comprovanteResultado35.safeParse({ ...d, ownerId: ownerReal, sessionScope: scopeReal });
  if (!app.success) falha35();
  return app.data;
}

export async function descobrirComprovantes35(
  client: ClienteComprovantes35, ownerReal: number, scopeReal: string, input: unknown,
): Promise<DescobertaResultado35> {
  contextoReal35(ownerReal, scopeReal);
  const entrada = descobertaEntrada35.safeParse(input);
  if (!entrada.success) falha35("BAD_REQUEST");
  const v = entrada.data;
  checkSession51(ownerReal, scopeReal, v);
  const contextoCursor: ContextoCursor35 = { ownerReal, scopeReal, familia: v.familia,
    contratoId: v.contratoId, clienteId: v.clienteId, parcelaId: v.parcelaId };
  // Captura única da chave existente; null inicia nova consulta sem exigir assinatura.
  const secret = ENV.cookieSecret;
  if (v.cursor !== null && !verificarCursor35(secret, contextoCursor, v.cursor)) falha35("BAD_REQUEST");
  const rawCursor = v.cursor === null ? null : { afterCreatedAt: v.cursor.afterCreatedAt,
    afterJournalOperationId: v.cursor.afterJournalOperationId, page: v.cursor.page };
  const request = requestDescobrir35.parse({ acao: "descobrir", familia: v.familia,
    contratoId: v.contratoId, parcelaId: v.parcelaId, clienteId: v.clienteId,
    pageSize: v.pageSize, cursor: rawCursor });
  const sql = descobertaSql35.safeParse(await rpc35(client, ownerReal, request));
  if (!sql.success) falha35();
  const d = sql.data, page = v.cursor === null ? 1 : v.cursor.page + 1;
  if (d.familia !== v.familia || d.contratoId !== v.contratoId || d.parcelaId !== v.parcelaId ||
    d.clienteId !== v.clienteId || d.page !== page) falha35();
  // O SQL deve provar a âncora na ficha/filtro real. Aqui apenas rejeitamos avanço incompatível.
  const anchor = v.cursor === null ? null : { createdAt: v.cursor.afterCreatedAt, journalOperationId: v.cursor.afterJournalOperationId };
  if (anchor && d.items.some(item => compararKeyset35(anchor, item) >= 0)) falha35();
  // Só assina âncora SQL já validada: forma/contexto/ordem/página/prova estrutural da sentinela.
  const nextCursor = d.nextCursor === null ? null : assinarCursor35(secret, contextoCursor, d.nextCursor);
  if (d.nextCursor !== null && nextCursor === null) falha35("PRECONDITION_FAILED");
  // Projeção nominal explícita; nenhuma remoção de campos desconhecidos: DTO SQL já validado.
  const app = descobertaResultado35.safeParse({ version: d.version, status: d.status,
    familia: d.familia, ownerId: ownerReal, sessionScope: scopeReal,
    contratoId: d.contratoId, parcelaId: d.parcelaId, clienteId: d.clienteId,
    items: d.items.map(item => ({ journalOperationId: item.journalOperationId,
      contratoId: item.contratoId, parcelaId: item.parcelaId, clienteId: item.clienteId,
      transacaoCaixaId: item.transacaoCaixaId, contaCaixaId: item.contaCaixaId,
      modo: item.modo, valorRecebido: item.valorRecebido, dataPagamento: item.dataPagamento })),
    nextCursor, continuation: d.continuation });
  if (!app.success) falha35();
  return app.data;
}
