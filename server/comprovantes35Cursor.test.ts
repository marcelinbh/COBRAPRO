import { describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { TRPCError } from "@trpc/server";
import * as schemas from "../shared/comprovantes35Ro";
import {
  CURSOR_DOMAIN35, canonicalCursor35, assinarCursor35, verificarCursor35,
  type ContextoCursor35,
} from "./services/comprovantes35Cursor";
import { descobrirComprovantes35, type ClienteComprovantes35, type ChamadaComprovantes35 } from "./services/comprovantes35Ro";
import { sessionScope51 } from "./services/obrigacoes51Rpc";
import { COOKIE_NAME } from "../shared/const";
import { ENV } from "./_core/env";

// Resolve o mesmo módulo que services/comprovantes35Ro importa como ../_core/env.
// Nunca carrega ENV real, fullrouter ou transporte de rede.
vi.mock('./_core/env', () => ({ ENV: { cookieSecret: 'segredo-SINTETICO' } }));

const SECRET = "segredo-SINTETICO";
const OWNER = 17;
const SCOPE_A = sessionScope51(OWNER, `${COOKIE_NAME}=sessao-A-FICTICIA`);
const SCOPE_B = sessionScope51(OWNER, `${COOKIE_NAME}=sessao-B-FICTICIA`);
const SCOPE_A2 = sessionScope51(OWNER, `${COOKIE_NAME}=sessao-A-retorno-FICTICIA`);
const STAMP = "2024-04-05T06:07:08.000001Z";
const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const context = (scopeReal = SCOPE_A): ContextoCursor35 => ({
  ownerReal: OWNER, scopeReal, familia: "multimodal_receber", contratoId: 101, clienteId: 301, parcelaId: 201,
});
const raw = (page = 1): schemas.RawCursor35 => ({ afterCreatedAt: STAMP, afterJournalOperationId: uuid(page * 20), page });
function sign(cursor = raw(), c = context()): schemas.SignedCursor35 {
  const result = assinarCursor35(SECRET, c, cursor);
  if (result === null) throw Error("Fixture35 fictícia sem assinatura");
  return result;
}
const input = (cursor: unknown = null, c = context()) => ({
  version: "descoberta_comprovante35_v1", familia: c.familia, ownerId: c.ownerReal, sessionScope: c.scopeReal,
  contratoId: c.contratoId, clienteId: c.clienteId, parcelaId: c.parcelaId, pageSize: 20, cursor,
});
function sqlItem(i: number) {
  return { journalOperationId: uuid(i), contratoId: 101, clienteId: 301, parcelaId: 201,
    transacaoCaixaId: String(400 + i), contaCaixaId: 501, modo: "parcial", valorRecebido: "12.34",
    dataPagamento: "2024-02-29", createdAt: STAMP };
}
function sqlPage(page = 1, hasMore = true, length = 20) {
  const items = Array.from({ length }, (_, i) => sqlItem((page - 1) * 20 + i + 1));
  return { version: "descoberta_comprovante35_v1", status: "pagina", familia: "multimodal_receber",
    contratoId: 101, clienteId: 301, parcelaId: 201, pageSize: 20, page, hasMore, items,
    sentinel: hasMore ? sqlItem(page * 20 + 1) : null,
    nextCursor: hasMore && page < 10 ? raw(page) : null,
    continuation: !hasMore ? "fim" : page === 10 ? "limite" : "proxima" };
}
function inert(data: unknown) {
  const rpc = vi.fn((_name: "rpc_comprovantes35_ro", _args: { p_user_id: number; p_request: schemas.Request35 }): ChamadaComprovantes35 => {
    const result = { data, error: null, status: 200, count: null, statusText: "OK", success: true };
    const lazy: ChamadaComprovantes35 = {
      retry(enabled) { expect(enabled).toBe(false); return lazy; },
      abortSignal(signal) { expect(signal).toBeInstanceOf(AbortSignal); return lazy; },
      then(onfulfilled, onrejected) { return Promise.resolve(result).then(onfulfilled, onrejected); },
    };
    return lazy;
  });
  const client: ClienteComprovantes35 = { rpc };
  return { client, rpc };
}
async function failure(work: Promise<unknown>, code = "BAD_REQUEST") {
  let error: unknown;
  try { await work; } catch (e) { error = e; }
  expect(error).toBeInstanceOf(TRPCError);
  if (!(error instanceof TRPCError)) throw Error("Fixture35 esperava erro tRPC");
  expect(error.code).toBe(code);
  return error;
}

// Preparado, não executado. Helper é puro: todos os segredos são literais FICTÍCIOS.
describe("35 cursor HMAC puro — contrato canônico estrito", () => {
  it("fixa ordem de array/domain e HMAC-SHA256 independente da ordem das propriedades", () => {
    const expected = JSON.stringify(["comprovantes35-cursor-v1", OWNER, SCOPE_A, "multimodal_receber",
      101, 301, 201, STAMP, uuid(20), 1]);
    expect(CURSOR_DOMAIN35).toBe("comprovantes35-cursor-v1");
    expect(canonicalCursor35(context(), raw())).toBe(expected);
    const signed = sign();
    expect(signed.assinatura).toBe(createHmac("sha256", SECRET).update(expected, "utf8").digest("hex"));
    expect(signed.assinatura).toMatch(/^[0-9a-f]{64}$/);
    const reordered: ContextoCursor35 = { parcelaId: 201, clienteId: 301, contratoId: 101,
      familia: "multimodal_receber", scopeReal: SCOPE_A, ownerReal: OWNER };
    const reorderedRaw: schemas.RawCursor35 = { page: 1, afterJournalOperationId: uuid(20), afterCreatedAt: STAMP };
    expect(assinarCursor35(SECRET, reordered, reorderedRaw)).toEqual(signed);
    expect(verificarCursor35(SECRET, reordered, signed)).toBe(true);
  });
  it("inclui null de parcela sem default nem equivalência com filtro por parcela", () => {
    const c = { ...context(), parcelaId: null };
    expect(canonicalCursor35(c, raw())).toBe(JSON.stringify([CURSOR_DOMAIN35, OWNER, SCOPE_A,
      "multimodal_receber", 101, 301, null, STAMP, uuid(20), 1]));
    const signed = sign(raw(), c);
    expect(verificarCursor35(SECRET, c, signed)).toBe(true);
    expect(verificarCursor35(SECRET, context(), signed)).toBe(false);
    expect(() => canonicalCursor35({ ...c, extra: 1 }, raw())).toThrow();
  });
  it("separa domínios e não aceita HMAC obtido usando owner/scope públicos como chave", () => {
    const payload = JSON.parse(canonicalCursor35(context(), raw()));
    for (const domain of ["comprovantes35-cursor-v2", "obrigacoes51", "comprovantes35"] ) {
      const alien = [domain, ...payload.slice(1)];
      const assinatura = createHmac("sha256", SECRET).update(JSON.stringify(alien)).digest("hex");
      expect(verificarCursor35(SECRET, context(), { ...raw(), assinatura })).toBe(false);
    }
    for (const secret of [String(OWNER), SCOPE_A, "outra-chave-FICTICIA"]) {
      const assinatura = createHmac("sha256", secret).update(canonicalCursor35(context(), raw())).digest("hex");
      expect(verificarCursor35(SECRET, context(), { ...raw(), assinatura })).toBe(false);
    }
  });
  it("rejeita tamper de página e das duas âncoras mesmo com forma válida", () => {
    const signed = sign();
    for (const changed of [{ ...signed, page: 2 }, { ...signed, afterJournalOperationId: uuid(19) },
      { ...signed, afterCreatedAt: "2024-04-05T06:07:08.000002Z" },
      { ...signed, assinatura: `${signed.assinatura[0] === "a" ? "b" : "a"}${signed.assinatura.slice(1)}` }]) {
      expect(schemas.signedCursor35.safeParse(changed).success).toBe(true);
      expect(verificarCursor35(SECRET, context(), changed)).toBe(false);
    }
  });
  it("vincula owner real, scope real, ficha e filtro; não aceita contexto extra/família alheia", () => {
    const signed = sign();
    for (const changed of [{ ...context(), ownerReal: 18 }, { ...context(), scopeReal: SCOPE_B },
      { ...context(), contratoId: 102 }, { ...context(), clienteId: 302 },
      { ...context(), parcelaId: 202 }, { ...context(), parcelaId: null }]) {
      expect(verificarCursor35(SECRET, changed, signed)).toBe(false);
    }
    expect(verificarCursor35(SECRET, { ...context(), extra: true }, signed)).toBe(false);
    expect(verificarCursor35(SECRET, { ...context(), familia: "multa36" }, signed)).toBe(false);
  });
  it("não faz strip/default/coercion e rejeita assinatura ausente/curta/longa/uppercase/não hex", () => {
    const signed = sign();
    const { assinatura: _signature, ...without } = signed;
    for (const malformed of [null, undefined, [], without, { ...signed, extra: 1 },
      { ...signed, page: "1" }, { ...signed, page: 0 }, { ...signed, page: 10 },
      ...[undefined, null, "", "a".repeat(63), "a".repeat(65), "G".repeat(64), "A".repeat(64), 1].map(assinatura => ({ ...signed, assinatura }))]) {
      expect(verificarCursor35(SECRET, context(), malformed)).toBe(false);
      expect(schemas.signedCursor35.safeParse(malformed).success).toBe(false);
    }
    const getter = vi.fn(() => signed.assinatura);
    const accessor = { ...signed };
    Object.defineProperty(accessor, "assinatura", { enumerable: true, get: getter });
    expect(verificarCursor35(SECRET, context(), accessor)).toBe(false);
    expect(getter).not.toHaveBeenCalled();
    expect(verificarCursor35(SECRET, context(), Object.create(signed))).toBe(false);
    expect(schemas.rawCursor35.safeParse(signed).success).toBe(false);
    expect(schemas.signedCursor35.safeParse(raw()).success).toBe(false);
    expect(schemas.requestDescobrir35.safeParse({ acao: "descobrir", familia: "multimodal_receber",
      contratoId: 101, clienteId: 301, parcelaId: 201, pageSize: 20, cursor: signed }).success).toBe(false);
  });
  it("sem chave não assina nem verifica; canonical não altera microssegundos originais", () => {
    expect(assinarCursor35("", context(), raw())).toBeNull();
    expect(verificarCursor35("", context(), sign())).toBe(false);
    const r = { ...raw(), afterCreatedAt: "2024-04-05T06:07:08.123456Z" };
    expect(sign(r).afterCreatedAt).toBe(r.afterCreatedAt);
    expect(() => canonicalCursor35(context(), { ...r, afterCreatedAt: "2024-04-05T06:07:08.123Z" })).toThrow();
  });
});

describe("35 cursor APP assinado — serviço com RPC exclusivamente inerte", () => {
  it("first page retorna só campo adicional assinatura; second envia cursor SQL somente raw", async () => {
    const first = inert(sqlPage());
    const out1 = await descobrirComprovantes35(first.client, OWNER, SCOPE_A, input());
    expect(first.rpc).toHaveBeenCalledTimes(1);
    expect(first.rpc.mock.calls[0][1].p_request).toEqual({ acao: "descobrir", familia: "multimodal_receber",
      contratoId: 101, clienteId: 301, parcelaId: 201, pageSize: 20, cursor: null });
    expect(out1.nextCursor).toEqual(sign());
    expect(Object.keys(out1.nextCursor!).sort()).toEqual(["afterCreatedAt", "afterJournalOperationId", "page", "assinatura"].sort());
    const second = inert(sqlPage(2));
    const out2 = await descobrirComprovantes35(second.client, OWNER, SCOPE_A, input(out1.nextCursor));
    expect(second.rpc).toHaveBeenCalledTimes(1);
    expect(second.rpc.mock.calls[0][1]).toEqual({ p_user_id: OWNER, p_request: { acao: "descobrir", familia: "multimodal_receber",
      contratoId: 101, clienteId: 301, parcelaId: 201, pageSize: 20, cursor: raw() } });
    expect(out2.nextCursor).toEqual(sign(raw(2)));
    expect(out2.items[0].journalOperationId).toBe(uuid(21));
    expect(Object.keys(out2.items[0])).not.toContain("createdAt");
    expect(JSON.stringify(second.rpc.mock.calls)).not.toMatch(/assinatura|sessionScope|ownerId|segredo-SINTETICO/);
  });
  it("percorre encadeamento admitido de dez páginas/200 items e não emite cursor na décima", async () => {
    let cursor: schemas.SignedCursor35 | null = null;
    let delivered = 0;
    for (let page = 1; page <= 10; page++) {
      const f = inert(sqlPage(page));
      const out = await descobrirComprovantes35(f.client, OWNER, SCOPE_A, input(cursor));
      delivered += out.items.length;
      expect(f.rpc).toHaveBeenCalledTimes(1);
      if (page < 10) {
        expect(out.continuation).toBe("proxima");
        expect(out.nextCursor).toEqual(sign(raw(page)));
      } else {
        expect(out.continuation).toBe("limite");
        expect(out.nextCursor).toBeNull();
      }
      cursor = out.nextCursor;
    }
    expect(delivered).toBe(200);
    const fabricated = { ...sign(raw(9)), page: 10 };
    const blocked = inert(sqlPage(10));
    await failure(descobrirComprovantes35(blocked.client, OWNER, SCOPE_A, input(fabricated)));
    expect(blocked.rpc).not.toHaveBeenCalled();
    // Limite por cadeia, não global: nova consulta explicitamente pode reiniciar.
    const restarted = inert(sqlPage());
    expect((await descobrirComprovantes35(restarted.client, OWNER, SCOPE_A, input(null))).nextCursor).toEqual(sign());
    expect(restarted.rpc).toHaveBeenCalledTimes(1);
  });
  it("tamper APP de page/anchor/signature/owner/session/ficha/filtro nunca chega à RPC", async () => {
    const signed = sign();
    const cases = [
      { value: input({ ...signed, page: 2 }), code: "BAD_REQUEST" },
      { value: input({ ...signed, afterCreatedAt: "2024-04-05T06:07:08.000002Z" }), code: "BAD_REQUEST" },
      { value: input({ ...signed, afterJournalOperationId: uuid(19) }), code: "BAD_REQUEST" },
      { value: input({ ...signed, assinatura: "0".repeat(64) }), code: "BAD_REQUEST" },
      { value: input(raw()), code: "BAD_REQUEST" },
      { value: input({ ...signed, extra: true }), code: "BAD_REQUEST" },
      { value: { ...input(signed), ownerId: 18 }, code: "CONFLICT" },
      { value: { ...input(signed), sessionScope: SCOPE_B }, code: "CONFLICT" },
      { value: { ...input(signed), contratoId: 102 }, code: "BAD_REQUEST" },
      { value: { ...input(signed), clienteId: 302 }, code: "BAD_REQUEST" },
      { value: { ...input(signed), parcelaId: 202 }, code: "BAD_REQUEST" },
      { value: { ...input(signed), parcelaId: null }, code: "BAD_REQUEST" },
      { value: { ...input(signed), familia: "multa36" }, code: "BAD_REQUEST" },
    ];
    for (const c of cases) {
      const f = inert(sqlPage(2));
      const error = await failure(descobrirComprovantes35(f.client, OWNER, SCOPE_A, c.value), c.code);
      expect(f.rpc).not.toHaveBeenCalled();
      expect(error.message).not.toMatch(/assinatura|segredo|00000000|2024-04-05/);
      expect(error.cause).toBeUndefined();
    }
    // Trocar contexto público para owner/scope atuais não transfere o HMAC antigo.
    for (const c of [{ ...context(), ownerReal: 18 }, context(SCOPE_B)]) {
      const f = inert(sqlPage(2));
      await failure(descobrirComprovantes35(f.client, c.ownerReal, c.scopeReal, input(signed, c)));
      expect(f.rpc).not.toHaveBeenCalled();
    }
  });
  it("scope ABA com sessão de retorno nova rejeita A antigo tanto no checkSession como no HMAC", async () => {
    const signedA = sign();
    const inB = inert(sqlPage(2));
    await failure(descobrirComprovantes35(inB.client, OWNER, SCOPE_B, input(signedA)), "CONFLICT");
    await failure(descobrirComprovantes35(inB.client, OWNER, SCOPE_B, input(signedA, context(SCOPE_B))));
    expect(inB.rpc).not.toHaveBeenCalled();
    const restoredFicha = inert(sqlPage(2));
    await failure(descobrirComprovantes35(restoredFicha.client, OWNER, SCOPE_A2, input(signedA)), "CONFLICT");
    await failure(descobrirComprovantes35(restoredFicha.client, OWNER, SCOPE_A2, input(signedA, context(SCOPE_A2))));
    expect(restoredFicha.rpc).not.toHaveBeenCalled();
    expect(SCOPE_A2).not.toBe(SCOPE_A);
  });
  it("sem chave rejeita cursor antes RPC, permite first terminal e nunca inventa fallback signed", async () => {
    const signed = sign();
    const previous = ENV.cookieSecret;
    ENV.cookieSecret = "";
    try {
      const next = inert(sqlPage(2));
      await failure(descobrirComprovantes35(next.client, OWNER, SCOPE_A, input(signed)));
      expect(next.rpc).not.toHaveBeenCalled();
      const empty = inert(sqlPage(1, false, 0));
      const out = await descobrirComprovantes35(empty.client, OWNER, SCOPE_A, input(null));
      expect(out.continuation).toBe("fim"); expect(out.nextCursor).toBeNull();
      expect(empty.rpc).toHaveBeenCalledTimes(1);
      const terminal = inert(sqlPage(1, false));
      expect((await descobrirComprovantes35(terminal.client, OWNER, SCOPE_A, input(null))).items).toHaveLength(20);
      expect(terminal.rpc).toHaveBeenCalledTimes(1);
      const more = inert(sqlPage());
      await failure(descobrirComprovantes35(more.client, OWNER, SCOPE_A, input(null)), "PRECONDITION_FAILED");
      expect(more.rpc).toHaveBeenCalledTimes(1);
    } finally { ENV.cookieSecret = previous; }
  });
  it("nunca assina SQL com contexto/página/ordem/nextCursor/sentinela inválidos ou metadata faltante", async () => {
    const p = sqlPage();
    const { pageSize: _pageSize, ...missingPageSize } = p;
    const { page: _page, ...missingPage } = p;
    const { hasMore: _hasMore, ...missingHasMore } = p;
    const { sentinel: _sentinel, ...missingSentinel } = p;
    const { createdAt: _createdAt, ...missingStamp } = p.items[0];
    for (const malformed of [
      missingPageSize, missingPage, missingHasMore, missingSentinel,
      { ...p, items: [missingStamp, ...p.items.slice(1)] },
      { ...p, clienteId: 302 }, sqlPage(2),
      { ...p, items: [p.items[1], p.items[0], ...p.items.slice(2)] },
      { ...p, nextCursor: { ...raw(), afterJournalOperationId: uuid(19) } },
      { ...p, nextCursor: sign() },
      { ...p, sentinel: { ...p.sentinel!, valorRecebido: "0.00" } },
      { ...p, sentinel: { ...p.sentinel!, contratoId: 102 } },
      { ...p, sentinel: { ...p.sentinel!, extra: true } },
    ]) {
      const f = inert(malformed);
      await failure(descobrirComprovantes35(f.client, OWNER, SCOPE_A, input()), "INTERNAL_SERVER_ERROR");
      expect(f.rpc).toHaveBeenCalledTimes(1);
    }
    const repeatedAnchor = inert(sqlPage(2));
    const signedAnchor = sign({ ...raw(), afterJournalOperationId: uuid(21) });
    await failure(descobrirComprovantes35(repeatedAnchor.client, OWNER, SCOPE_A, input(signedAnchor)), "INTERNAL_SERVER_ERROR");
    expect(repeatedAnchor.rpc).toHaveBeenCalledTimes(1);
  });
});
