import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  int32_35, sessionScope35, proprio35, rawCursor35, signedCursor35,
  type RawCursor35, type SignedCursor35,
} from "../../shared/comprovantes35Ro";

/** Puro: não importa ENV, sessão, rede ou persistência; segredo sempre explícito. */
export const CURSOR_DOMAIN35 = "comprovantes35-cursor-v1" as const;
const contextoCursor35 = proprio35(z.object({
  ownerReal: int32_35, scopeReal: sessionScope35, familia: z.literal("multimodal_receber"),
  contratoId: int32_35, clienteId: int32_35, parcelaId: int32_35.nullable(),
}).strict());
export type ContextoCursor35 = z.output<typeof contextoCursor35>;

/** Ordem de array versionada; nenhum stringify de objeto/sort/coercion/default. */
export function canonicalCursor35(contexto: unknown, cursor: unknown): string {
  const c = contextoCursor35.parse(contexto), r = rawCursor35.parse(cursor);
  return JSON.stringify([
    CURSOR_DOMAIN35, c.ownerReal, c.scopeReal, c.familia, c.contratoId, c.clienteId,
    c.parcelaId, r.afterCreatedAt, r.afterJournalOperationId, r.page,
  ]);
}

/** Chave ausente nunca produz assinatura alternativa; nenhum valor público é chave. */
export function assinarCursor35(secret: string, contexto: ContextoCursor35, cursor: RawCursor35): SignedCursor35 | null {
  if (typeof secret !== "string" || secret.length === 0) return null;
  const r = rawCursor35.parse(cursor);
  const assinatura = createHmac("sha256", secret).update(canonicalCursor35(contexto, r), "utf8").digest("hex");
  return signedCursor35.parse({ afterCreatedAt: r.afterCreatedAt,
    afterJournalOperationId: r.afterJournalOperationId, page: r.page, assinatura });
}

/** Forma estrita antes do decode; comparação somente entre buffers de 32 bytes. */
export function verificarCursor35(secret: string, contexto: unknown, cursor: unknown): boolean {
  if (typeof secret !== "string" || secret.length === 0) return false;
  const c = contextoCursor35.safeParse(contexto), parsed = signedCursor35.safeParse(cursor);
  if (!c.success || !parsed.success) return false;
  const r = parsed.data;
  const raw = { afterCreatedAt: r.afterCreatedAt, afterJournalOperationId: r.afterJournalOperationId, page: r.page };
  const expected = createHmac("sha256", secret).update(canonicalCursor35(c.data, raw), "utf8").digest();
  const received = Buffer.from(r.assinatura, "hex");
  if (expected.length !== 32 || received.length !== 32) return false;
  return timingSafeEqual(expected, received);
}
