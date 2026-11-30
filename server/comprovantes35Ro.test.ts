import { describe, expect, it, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { initTRPC, TRPCError } from "@trpc/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import superjson from "superjson";
import * as schemas from "../shared/comprovantes35Ro";
import * as service from "./services/comprovantes35Ro";
import { sessionScope51, checkSession51 } from "./services/obrigacoes51Rpc";
import { COOKIE_NAME, UNAUTHED_ERR_MSG, NOT_ADMIN_ERR_MSG } from "../shared/const";
import { assinarCursor35, type ContextoCursor35 } from "./services/comprovantes35Cursor";
import { ENV } from "./_core/env";

vi.mock('./_core/env', () => ({ ENV: { cookieSecret: 'segredo-SINTETICO' } }));

/** NÃO EXECUTADO: overlay isolado futuro, sem fullrouter, sockets, credenciais ou SQL. */
const ROOT = resolve(process.env.COMPROVANTES35_SOURCE_ROOT ?? fileURLToPath(new URL("../", import.meta.url)));
const requireInfra = createRequire(join(ROOT, "package.json"));
const ts = requireInfra("typescript") as typeof import("typescript");
const source = (path: string) => readFileSync(join(ROOT, path), "utf8");
const parseAst = (path: string) => ts.createSourceFile(path, source(path), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
function evaluate(text: string, bindings: Record<string, unknown>) {
  const output = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } });
  return new Function(...Object.keys(bindings), output.outputText)(...Object.values(bindings));
}
function routerProperties() {
  const ast = parseAst("server/routers/emprestimosMultimodal.ts");
  for (const s of ast.statements) {
    if (!ts.isVariableStatement(s)) continue;
    const decl = s.declarationList.declarations.find(d => d.name.getText(ast) === "emprestimosMultimodalRouter");
    if (decl && decl.initializer && ts.isCallExpression(decl.initializer)) {
      const object = decl.initializer.arguments[0];
      if (object && ts.isObjectLiteralExpression(object)) return { ast, properties: object.properties };
    }
  }
  throw Error("Fixture AST35: router nominal ausente");
}
function property(name: string) {
  const { ast, properties } = routerProperties();
  const p = properties.find(p => ts.isPropertyAssignment(p) && p.name.getText(ast) === name);
  if (!p || !ts.isPropertyAssignment(p)) throw Error("Fixture AST35: query nominal ausente");
  return { ast, p };
}
/** Compila o middleware real requireUser, não uma réplica e não importa context/sdk/appRouter. */
function isolatedCaller(client: service.ClienteComprovantes35 | null, failClient = false) {
  const trpc = parseAst("server/_core/trpc.ts");
  const primitives = trpc.statements.filter(s => !ts.isImportDeclaration(s)).map(s => s.getText(trpc).replace(/^export\s+/, "")).join("\n");
  const core = evaluate(primitives + "\nreturn { router, protectedProcedure };", { initTRPC, TRPCError, superjson, UNAUTHED_ERR_MSG, NOT_ADMIN_ERR_MSG });
  const getter = vi.fn(async () => { if (failClient) throw Error("sintetico-nao-publicar"); return client; });
  const bindings = { ...core, TRPCError, ENV, sessionScope51, checkSession51, ...schemas, ...service, getSupabaseClientAsync: getter };
  const declarations = ["comprovante35", "descobrirComprovantes35"].map(name => {
    const { ast, p } = property(name); return p.getText(ast);
  });
  // Só estas duas expressões reais são avaliadas: callbacks/input/output/query preservados.
  const router = evaluate("return router({" + declarations.join(",\n") + "});", bindings);
  const ctx = (uid: number | null = UID, cookie: string | undefined = COOKIE) => ({ user: uid === null ? null : { id: uid, role: "user" }, req: { headers: { cookie } }, res: {} });
  return { getter, caller: (uid: number | null = UID, cookie: string | undefined = COOKIE) => router.createCaller(ctx(uid, cookie)), router };
}
const UID = 17, COOKIE = `${COOKIE_NAME}=token-ficticio35`;
const SCOPE = sessionScope51(UID, COOKIE);
const UUID = "00000000-0000-4000-8000-000000000001";
const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const reference = () => ({ version: "referencia_comprovante35_v1", familia: "multimodal_receber", journalOperationId: UUID, contratoId: 101, parcelaId: 201, clienteId: 301, ownerId: UID, sessionScope: SCOPE });
const discovery = (cursor: unknown = null) => ({ version: "descoberta_comprovante35_v1", familia: "multimodal_receber", contratoId: 101, parcelaId: 201, clienteId: 301, ownerId: UID, sessionScope: SCOPE, pageSize: 20, cursor });
const receipt = () => ({ version: "comprovante_recebimento35_v1", status: "comprovado", familia: "multimodal_receber", journalOperationId: UUID, contratoId: 101, parcelaId: 201, clienteId: 301, transacaoCaixaId: "401", contaCaixaId: 501, modo: "parcial", valorRecebido: "12.34", dataPagamento: "2024-02-29" });
const absent = () => ({ version: "comprovante_recebimento35_v1", status: "sem_prova", familia: "multimodal_receber", journalOperationId: UUID, contratoId: 101, parcelaId: 201, clienteId: 301, reason: "operacao_nao_localizada_no_escopo" });
const stamp = "2024-04-05T06:07:08.000001Z";
const cursorContext: ContextoCursor35 = { ownerReal: UID, scopeReal: SCOPE,
  familia: "multimodal_receber", contratoId: 101, clienteId: 301, parcelaId: 201 };
function signedFixture(cursor: schemas.RawCursor35) {
  const signed = assinarCursor35('segredo-SINTETICO', cursorContext, cursor);
  if (signed === null) throw Error("Fixture35 sintética sem assinatura");
  return signed;
}
function item(i: number) { return { journalOperationId: uuid(i), contratoId: 101, parcelaId: 201, clienteId: 301, transacaoCaixaId: String(400 + i), contaCaixaId: 501, modo: "parcial", valorRecebido: "12.34", dataPagamento: "2024-02-29", createdAt: stamp }; }
function page(n = 20, hasMore = true, number = 1) {
  const items = Array.from({ length: n }, (_, i) => item(i + 1));
  return { version: "descoberta_comprovante35_v1", status: "pagina", familia: "multimodal_receber", contratoId: 101, parcelaId: 201, clienteId: 301, pageSize: 20, page: number,
    items, sentinel: hasMore ? item(21) : null, hasMore,
    nextCursor: hasMore && number < 10 ? { afterCreatedAt: stamp, afterJournalOperationId: items.at(-1)!.journalOperationId, page: number } : null,
    continuation: !hasMore ? "fim" : number === 10 ? "limite" : "proxima" };
}
const envelope = (data: unknown) => ({ data, error: null, status: 200, count: null, statusText: "OK", success: true });
function inert(work: () => unknown | Promise<unknown>) {
  const calls: unknown[][] = [], signals: AbortSignal[] = [];
  const client: service.ClienteComprovantes35 = {
    rpc: (name, args) => {
      calls.push([name, args]);
      const lazy = {
        retry(enabled: false) { expect(enabled).toBe(false); return lazy; },
        abortSignal(signal: AbortSignal) { signals.push(signal); return lazy; },
        then(resolve: any, reject: any) { return Promise.resolve().then(work).then(resolve, reject); },
      };
      return lazy;
    },
  };
  return { client, calls, signals };
}
async function failure(work: Promise<unknown>, code = "INTERNAL_SERVER_ERROR") {
  let error: unknown; try { await work; } catch (e) { error = e; }
  expect(error).toBeInstanceOf(TRPCError);
  expect((error as TRPCError).code).toBe(code);
  return error as TRPCError;
}
function sdkVersion() {
  let dir = dirname(requireInfra.resolve("@supabase/supabase-js"));
  while (dirname(dir) !== dir) {
    const p = join(dir, "package.json");
    if (existsSync(p)) { const value = JSON.parse(readFileSync(p, "utf8")); if (value.name === "@supabase/supabase-js") return value.version; }
    dir = dirname(dir);
  }
  throw Error("Fixture SDK35: versão não localizada");
}

 describe("35 schemas estritos — definidos, não certificados", () => {
  it("exige todos os campos e rejeita aliases/extra/coerção nas duas entradas", () => {
    for (const [schema, valid] of [[schemas.comprovanteEntrada35, reference()], [schemas.descobertaEntrada35, discovery()]] as const) {
      expect(schema.safeParse(valid).success).toBe(true);
      for (const key of Object.keys(valid)) { const v: any = { ...valid }; delete v[key]; expect(schema.safeParse(v).success).toBe(false); }
      for (const key of ["operationId", "idempotencyKey", "chave", "request", "payload", "origem", "userId"])
        expect(schema.safeParse({ ...valid, [key]: UUID }).success).toBe(false);
      for (const contratoId of ["101", 0, -1, 1.5, 2147483648, null, Infinity]) expect(schema.safeParse({ ...valid, contratoId }).success).toBe(false);
      for (const familia of ["multimodal_criar", "multimodal_renovar", "multa36", "origem43", "origem47", "obrigacoes51", "legado", "prospectivo"])
        expect(schema.safeParse({ ...valid, familia }).success).toBe(false);
    }
  });
  it("não normaliza UUID/hash e não executa getters ou admite herdados/symbols/ciclos", () => {
    expect(schemas.comprovanteEntrada35.safeParse({ ...reference(), journalOperationId: "AAAAAAAA-0000-4000-8000-000000000001" }).success).toBe(false);
    expect(schemas.comprovanteEntrada35.safeParse({ ...reference(), sessionScope: SCOPE.toUpperCase() }).success).toBe(false);
    const getter = vi.fn(() => UUID), v = reference(); Object.defineProperty(v, "journalOperationId", { enumerable: true, get: getter });
    expect(schemas.comprovanteEntrada35.safeParse(v).success).toBe(false); expect(getter).not.toHaveBeenCalled();
    expect(schemas.comprovanteEntrada35.safeParse(Object.create(reference())).success).toBe(false);
    expect(schemas.comprovanteEntrada35.safeParse({ ...reference(), [Symbol("extra")]: 1 }).success).toBe(false);
    const cycle: any = { ...reference() }; cycle.extra = cycle; expect(schemas.comprovanteEntrada35.safeParse(cycle).success).toBe(false);
  });
  it("mantém dinheiro textual positivo, int32 textual e calendário civil35", () => {
    for (const v of ["0.01", "9999999999.99"]) expect(schemas.dinheiro35.safeParse(v).success).toBe(true);
    for (const v of ["0.00", "01.00", "1", "1.0", "1.000", "1,00", "1e2", "-1.00", "10000000000.00", 1]) expect(schemas.dinheiro35.safeParse(v).success).toBe(false);
    expect(schemas.transacaoId35.safeParse("2147483647").success).toBe(true);
    for (const v of ["2147483648", "01", "0", "x", "1.0", 1]) expect(schemas.transacaoId35.safeParse(v).success).toBe(false);
    for (const v of ["1900-01-01", "2000-02-29", "2024-02-29", "9999-12-31"]) expect(schemas.dataCivil35.safeParse(v).success).toBe(true);
    for (const v of ["1899-12-31", "1900-02-29", "2023-02-29", "2024-04-31", "2024-13-01", "2024-01-00", "2024-02-29T00:00:00Z"]) expect(schemas.dataCivil35.safeParse(v).success).toBe(false);
  });
  it("cursor exige UTC microssegundos e páginas1..9, página20 fixa e null explícito", () => {
    const cursor = { afterCreatedAt: stamp, afterJournalOperationId: UUID, page: 1 };
    expect(schemas.rawCursor35.safeParse(cursor).success).toBe(true);
    for (const afterCreatedAt of ["2024-04-05T06:07:08.001Z", "2024-04-05T06:07:08.000001+00:00", "2024-04-05 06:07:08.000001Z", "2024-02-30T06:07:08.000001Z", "2024-04-05T24:07:08.000001Z"])
      expect(schemas.rawCursor35.safeParse({ ...cursor, afterCreatedAt }).success).toBe(false);
    for (const page of [0, 10, "1", 1.5]) expect(schemas.rawCursor35.safeParse({ ...cursor, page }).success).toBe(false);
    expect(schemas.rawCursor35.safeParse({ ...cursor, extra: 1 }).success).toBe(false);
    for (const pageSize of [19, 21, "20"]) expect(schemas.descobertaEntrada35.safeParse({ ...discovery(), pageSize }).success).toBe(false);
    expect(schemas.descobertaEntrada35.safeParse({ ...discovery(), parcelaId: null }).success).toBe(true);
  });
  it("valida braços SQL/APP estritos; sem_prova não aceita evidência, falta ou razão alternativa", () => {
    for (const data of [receipt(), absent()]) {
      expect(schemas.comprovanteSql35.safeParse(data).success).toBe(true);
      expect(schemas.comprovanteResultado35.safeParse({ ...data, ownerId: UID, sessionScope: SCOPE }).success).toBe(true);
      expect(schemas.comprovanteSql35.safeParse({ ...data, ownerId: UID }).success).toBe(false);
      for (const key of Object.keys(data)) { const v: any = { ...data }; delete v[key]; expect(schemas.comprovanteSql35.safeParse(v).success).toBe(false); }
    }
    expect(schemas.comprovanteSql35.safeParse({ ...absent(), valorRecebido: "12.34" }).success).toBe(false);
    expect(schemas.comprovanteSql35.safeParse({ ...absent(), reason: "nao_houve_pagamento" }).success).toBe(false);
    expect(schemas.comprovanteSql35.safeParse({ ...receipt(), totalExigido: "12.34" }).success).toBe(false);
  });
  it("valida20+1/ordem/keyset/dup/contexto/fim/proxima/limite sem truncamento", () => {
    for (const data of [page(), page(0, false), page(20, true, 10), page(20, false, 10)]) expect(schemas.descobertaSql35.safeParse(data).success).toBe(true);
    const p = page();
    for (const invalid of [
      { ...p, items: [...p.items, item(22)] }, { ...p, items: p.items.slice(1) }, { ...p, sentinel: null },
      { ...p, continuation: "fim", nextCursor: null }, { ...p, page: 10 }, { ...p, hasMore: false },
      { ...p, nextCursor: { ...p.nextCursor!, page: 2 } }, { ...p, nextCursor: { ...p.nextCursor!, afterCreatedAt: "2024-04-05T06:07:08.000002Z" } },
      { ...p, items: [p.items[1], p.items[0], ...p.items.slice(2)] }, { ...p, items: [p.items[0], p.items[0], ...p.items.slice(2)] },
      { ...p, items: [{ ...p.items[0], clienteId: 302 }, ...p.items.slice(1)] }, { ...p, sentinel: { ...p.sentinel!, valorRecebido: "0.00" } },
      { ...p, sentinel: { ...p.sentinel!, journalOperationId: UUID } }, { ...page(0, false), sentinel: undefined },
    ]) expect(schemas.descobertaSql35.safeParse(invalid).success).toBe(false);
  });
});

 describe("35 serviço RO fail-closed — fixtures fictícias", () => {
  it("somente RPC nominal e argumentos próprios sem contexto/cookie, sem_prova apenas DTO explícito", async () => {
    for (const data of [receipt(), absent()]) {
      const f = inert(() => envelope(data)); const out = await service.lerComprovante35(f.client, UID, SCOPE, reference());
      expect(out).toEqual({ ...data, ownerId: UID, sessionScope: SCOPE }); expect(f.calls).toHaveLength(1);
      expect(f.calls[0]).toEqual(["rpc_comprovantes35_ro", { p_user_id: UID, p_request: { acao: "ler", familia: "multimodal_receber", journalOperationId: UUID, contratoId: 101, parcelaId: 201, clienteId: 301 } }]);
      expect(JSON.stringify(f.calls)).not.toContain(SCOPE); expect(JSON.stringify(f.calls)).not.toContain("token-ficticio35");
    }
  });
  it("rejeita envelope null/missing/extra/herdado/data inválida/error mesmo com data plausível", async () => {
    const good = envelope(receipt()); const getter = vi.fn(() => receipt()); const accessor = { ...good }; Object.defineProperty(accessor, "data", { enumerable: true, get: getter });
    const withoutData: any = { ...good }; delete withoutData.data;
    for (const raw of [null, undefined, [], {}, withoutData, Object.create(good), accessor,
      { ...good, extra: true }, { ...good, status: "200" }, { ...good, status: 201 }, { ...good, success: false },
      { ...good, count: "1" }, { ...good, statusText: null }, { ...good, error: undefined },
      { ...good, error: { code: "23514" } }, { ...good, error: { code: "23514", extra: true }, status: 400, success: false },
      ...[null, undefined, [], {}, { ...receipt(), payload: {} }, { ...receipt(), ownerId: UID }, { ...receipt(), journalOperationId: uuid(2) }, { ...receipt(), clienteId: 302 }, { ...absent(), reason: undefined }].map(data => ({ ...good, data })),
    ]) { const f = inert(() => raw); await failure(service.lerComprovante35(f.client, UID, SCOPE, reference())); expect(f.calls).toHaveLength(1); }
    expect(getter).not.toHaveBeenCalled();
  });
  it("SQLerrors são categorias genéricas, sem causa/logs nem alternativa de família", async () => {
    const codes: Record<string, string> = { "42501": "NOT_FOUND", "22023": "BAD_REQUEST", "22P02": "BAD_REQUEST", "22007": "BAD_REQUEST", "22008": "BAD_REQUEST", "23514": "CONFLICT", "23505": "CONFLICT", "55000": "PRECONDITION_FAILED", "42883": "PRECONDITION_FAILED", "PGRST202": "PRECONDITION_FAILED", "57014": "INTERNAL_SERVER_ERROR", "XX000": "INTERNAL_SERVER_ERROR" };
    const logs = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    try {
      for (const [code, category] of Object.entries(codes)) {
        const f = inert(() => ({ data: receipt(), error: { code, message: "segredo-ficticio", details: "tenant-ficticio", hint: "payload-ficticio" }, status: 400, count: null, statusText: "Bad Request", success: false }));
        const error = await failure(service.lerComprovante35(f.client, UID, SCOPE, reference()), category);
        expect(error.message).not.toMatch(/segredo|tenant|payload|23514|PGRST/); expect(error.cause).toBeUndefined(); expect(f.calls).toHaveLength(1);
      }
      for (const log of logs) expect(log).not.toHaveBeenCalled();
    } finally { logs.forEach(log => log.mockRestore()); }
  });
  it("throw e timeout não viram ausência; abort/retryfalse e late result não produzem DTO", async () => {
    const thrown = inert(() => { throw Error("detalhe-ficticio"); }); await failure(service.lerComprovante35(thrown.client, UID, SCOPE, reference()));
    vi.useFakeTimers();
    try {
      let release!: (data: unknown) => void;
      const f = inert(() => new Promise(r => { release = r; }));
      const pending = service.lerComprovante35(f.client, UID, SCOPE, reference()); const checked = failure(pending);
      await vi.advanceTimersByTimeAsync(service.READ_TIMEOUT35_MS); await checked;
      expect(f.signals[0].aborted).toBe(true); expect(f.calls).toHaveLength(1); release(envelope(receipt())); await Promise.resolve();
    } finally { vi.useRealTimers(); }
  });
  it("descoberta projeta itens explícitos validados sem metadata SQL e chama só uma vez", async () => {
    const f = inert(() => envelope(page())); const out = await service.descobrirComprovantes35(f.client, UID, SCOPE, discovery());
    expect(out.items).toHaveLength(20); expect(out.continuation).toBe("proxima"); expect(f.calls).toHaveLength(1);
    expect(Object.keys(out).sort()).toEqual(["version", "status", "familia", "ownerId", "sessionScope", "contratoId", "clienteId", "parcelaId", "items", "nextCursor", "continuation"].sort());
    expect(Object.keys(out.items[0])).not.toContain("createdAt");
    expect((f.calls[0][1] as any).p_request).toEqual({ acao: "descobrir", familia: "multimodal_receber", contratoId: 101, clienteId: 301, parcelaId: 201, pageSize: 20, cursor: null });
    const empty = inert(() => envelope(page(0, false))); expect((await service.descobrirComprovantes35(empty.client, UID, SCOPE, discovery())).continuation).toBe("fim");
  });
  it("página divergente/âncora repetida/malformed/sentinela inválida fecham; não avançam automaticamente", async () => {
    const cursor = signedFixture({ afterCreatedAt: stamp, afterJournalOperationId: uuid(20), page: 1 });
    for (const raw of [page(20, true, 2), { ...page(), clienteId: 302 }, { ...page(), items: [...page().items, item(22)] }, { ...page(), sentinel: { ...item(21), extra: 1 } }]) {
      const f = inert(() => envelope(raw)); await failure(service.descobrirComprovantes35(f.client, UID, SCOPE, discovery(cursor))); expect(f.calls).toHaveLength(1);
    }
    const f = inert(() => envelope(page(20, true, 10)));
    const last = signedFixture({ afterCreatedAt: "2024-04-05T06:07:07.999999Z", afterJournalOperationId: uuid(999), page: 9 });
    const result = await service.descobrirComprovantes35(f.client, UID, SCOPE, discovery(last));
    expect(result.continuation).toBe("limite"); expect(result.nextCursor).toBeNull(); expect(f.calls).toHaveLength(1);
  });
});

 describe("35 callback real AST + protectedProcedure/caller real isolado", () => {
  it("retirar somente imports/query35 recupera oldrouter byte-a-byte e configuração-base", () => {
    const text = source("server/routers/emprestimosMultimodal.ts"), ast = parseAst("server/routers/emprestimosMultimodal.ts");
    const imports = new Set(["../services/obrigacoes51Rpc", "../../shared/comprovantes35Ro", "../services/comprovantes35Ro"]);
    const ranges: [number, number][] = ast.statements.filter(s => ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier) && imports.has(s.moduleSpecifier.text))
      .map(s => [s.getFullStart(), s.end]);
    expect(ranges).toHaveLength(3);
    for (const name of ["comprovante35", "descobrirComprovantes35"]) {
      const { p } = property(name); expect(text[p.end]).toBe(","); ranges.push([p.getFullStart(), p.end + 1]);
    }
    let inverse = text;
    for (const [start, end] of ranges.sort((a, b) => b[0] - a[0])) inverse = inverse.slice(0, start) + inverse.slice(end);
    const sha = (v: string) => createHash("sha256").update(v).digest("hex");
    expect(sha(inverse)).toBe("9d7d406eeb3594f8b9229c0c567e222ad87e391ad9b31a3ee78d2ef13cc44df5");
    expect(sha(source("vitest.config.ts"))).toBe("a1a8bbc367dc71a92a2d49b7db56a8a0c3d8957dffc16b50959b3099aee51512");
    expect(sha(source("tsconfig.json"))).toBe("d45d3c5a9d90eba9871d4221a3539ce36524f8e84094890389b2e690905bfa91");
  });
  it("AST fixa as duas queries/input/output e ordena sessão real antes de obter Supabase", () => {
    for (const name of ["comprovante35", "descobrirComprovantes35"]) {
      const { ast, p } = property(name); const expression = p.initializer;
      expect(ts.isCallExpression(expression)).toBe(true);
      const text = p.getText(ast);
      expect(text).toContain("protectedProcedure.input("); expect(text).toContain(").output("); expect(text).toContain(").query(");
      expect(text).not.toMatch(/\.mutation\(|\.rpc\(|cliente\(|reconciliar|receberMultimodal|sessionStorage|randomUUID/);
      expect(text.indexOf("ctx.user.id")).toBeLessThan(text.indexOf("sessionScope51(ownerReal, ctx.req.headers.cookie)"));
      expect(text.indexOf("checkSession51(ownerReal, scopeReal, input)")).toBeLessThan(text.indexOf("await getSupabaseClientAsync()"));
    }
    expect(routerProperties().properties).toHaveLength(11);
  });
  it("middleware/contexto reais bloqueiam user null, cookie ausente e owner/scope divergentes antesSB", async () => {
    for (const name of ["comprovante35", "descobrirComprovantes35"]) {
      const input = name === "comprovante35" ? reference() : discovery(); const f = inert(() => envelope(name === "comprovante35" ? receipt() : page()));
      const h = isolatedCaller(f.client);
      await failure(h.caller(null)[name](input), "UNAUTHORIZED");
      await failure(h.caller(UID, "")[name](input), "UNAUTHORIZED");
      await failure(h.caller()[name]({ ...input, ownerId: 18 }), "CONFLICT");
      await failure(h.caller()[name]({ ...input, sessionScope: "0".repeat(64) }), "CONFLICT");
      await failure(h.caller(UID, `${COOKIE_NAME}=outro-token-ficticio`)[name](input), "CONFLICT");
      await failure(h.caller()[name]({ ...input, extra: true }), "BAD_REQUEST");
      expect(h.getter).not.toHaveBeenCalled(); expect(f.calls).toHaveLength(0);
    }
  });
  it("caller executa os dois callbacks reais, missing/throwSB fecham e output parser não retira extras", async () => {
    for (const name of ["comprovante35", "descobrirComprovantes35"]) {
      const input = name === "comprovante35" ? reference() : discovery();
      const f = inert(() => envelope(name === "comprovante35" ? receipt() : page())); const h = isolatedCaller(f.client);
      const result = await h.caller()[name](input); expect(result.ownerId).toBe(UID); expect(result.sessionScope).toBe(SCOPE);
      expect(h.getter).toHaveBeenCalledTimes(1); expect(f.calls).toHaveLength(1);
      await failure(isolatedCaller(null).caller()[name](input), "PRECONDITION_FAILED");
      await failure(isolatedCaller(null, true).caller()[name](input));
    }
    // Saída do callback real é validada pelo parser real; serviço adulterado não passa por strip.
    const { ast, p } = property("comprovante35");
    const t = initTRPC.context<any>().create();
    const object = evaluate("return router({" + p.getText(ast) + "});", { router: t.router, protectedProcedure: t.procedure, TRPCError, ...schemas,
      ENV, sessionScope51, checkSession51, getSupabaseClientAsync: async () => ({}), lerComprovante35: async () => ({ ...receipt(), ownerId: UID, sessionScope: SCOPE, extra: 1 }) });
    await failure(object.createCaller({ user: { id: UID }, req: { headers: { cookie: COOKIE } } }).comprovante35(reference()));
  });
});

 describe("35 SDK supabase-js2.118 real com transporte inteiramente inerte", () => {
  it("pin exato observado; RPC POST jsonb nominal, envelope own success/count/statusText admissível", async () => {
    expect(sdkVersion()).toBe("2.118.0");
    const requests: { url: string; method: string | undefined; body: unknown; signal: AbortSignal | null | undefined }[] = [];
    const sdk = createClient("https://fixture.invalid", "chave-sintetica-sem-privilegio", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: async (input, init) => {
      const url = String(input); expect(url).toBe("https://fixture.invalid/rest/v1/rpc/rpc_comprovantes35_ro");
      requests.push({ url, method: init?.method, body: JSON.parse(String(init?.body)), signal: init?.signal });
      return new Response(JSON.stringify(receipt()), { status: 200, statusText: "OK", headers: { "content-type": "application/json" } });
    } } });
    // Observa o envelope produzido pelo SDK, sem fabricá-lo e sem usar fetch nativo.
    const real = await sdk.rpc("rpc_comprovantes35_ro", { p_user_id: UID, p_request: { acao: "ler" } }).retry(false);
    for (const key of ["data", "error", "status", "count", "statusText", "success"]) expect(Object.hasOwn(real, key)).toBe(true);
    requests.length = 0;
    const result = await service.lerComprovante35(sdk as unknown as service.ClienteComprovantes35, UID, SCOPE, reference());
    expect(result.valorRecebido).toBe("12.34"); expect(requests).toHaveLength(1); expect(requests[0].method).toBe("POST");
    expect(requests[0].body).toEqual({ p_user_id: UID, p_request: { acao: "ler", familia: "multimodal_receber", journalOperationId: UUID, contratoId: 101, parcelaId: 201, clienteId: 301 } });
    expect(requests[0].signal).toBeInstanceOf(AbortSignal);
  });
  it("SDK real fica pendente em fetch inerte, recebe abort no deadline e não confirma ausência", async () => {
    vi.useFakeTimers();
    try {
      let calls = 0, signal: AbortSignal | null | undefined;
      const sdk = createClient("https://fixture.invalid", "chave-sintetica-sem-privilegio", {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: async (input, init) => {
          expect(String(input)).toBe("https://fixture.invalid/rest/v1/rpc/rpc_comprovantes35_ro");
          calls++; signal = init?.signal;
          return new Promise<Response>((_, reject) => {
            if (!signal) { reject(Error("Fixture sem abortSignal")); return; }
            const abort = () => reject(new DOMException("abort-ficticio", "AbortError"));
            if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
          });
        } },
      });
      const pending = service.lerComprovante35(sdk as unknown as service.ClienteComprovantes35, UID, SCOPE, reference());
      const checked = failure(pending);
      await vi.advanceTimersByTimeAsync(service.READ_TIMEOUT35_MS); await checked;
      expect(signal?.aborted).toBe(true); expect(calls).toBe(1);
    } finally { vi.useRealTimers(); }
  });
  it("SDK real null/204/404missing/erroSQL/HTML/rejeição/descoberta malformada não viram sem_prova", async () => {
    for (const test of [
      { status: 200, body: "null", code: "INTERNAL_SERVER_ERROR" }, { status: 204, body: null, code: "INTERNAL_SERVER_ERROR" },
      { status: 404, body: JSON.stringify({ code: "PGRST202", message: "detalhe-sintetico", details: "", hint: "" }), code: "PRECONDITION_FAILED" },
      { status: 400, body: JSON.stringify({ code: "23514", message: "tenant-sintetico", details: "", hint: "" }), code: "CONFLICT" },
      { status: 200, body: "<html>fixture</html>", code: "INTERNAL_SERVER_ERROR" },
      { status: 200, body: "[]", code: "INTERNAL_SERVER_ERROR" }, { status: 200, body: JSON.stringify({ ...receipt(), extra: true }), code: "INTERNAL_SERVER_ERROR" },
      { status: 0, body: "", code: "INTERNAL_SERVER_ERROR" },
    ]) {
      let calls = 0;
      const sdk = createClient("https://fixture.invalid", "chave-sintetica-sem-privilegio", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: async (input) => {
        expect(String(input)).toBe("https://fixture.invalid/rest/v1/rpc/rpc_comprovantes35_ro"); calls++;
        if (test.status === 0) throw Error("fetch-inerte-falhou");
        return new Response(test.body, { status: test.status, headers: { "content-type": "application/json" } });
      } } });
      await failure(service.lerComprovante35(sdk as unknown as service.ClienteComprovantes35, UID, SCOPE, reference()), test.code); expect(calls).toBe(1);
    }
    for (const data of [page(), { ...page(), sentinel: { ...item(21), dataPagamento: "2024-02-30" } }]) {
      let calls = 0;
      const sdk = createClient("https://fixture.invalid", "chave-sintetica-sem-privilegio", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: async (input) => {
        expect(String(input)).toBe("https://fixture.invalid/rest/v1/rpc/rpc_comprovantes35_ro"); calls++; return new Response(JSON.stringify(data), { status: 200 });
      } } });
      const work = service.descobrirComprovantes35(sdk as unknown as service.ClienteComprovantes35, UID, SCOPE, discovery());
      if (data.sentinel!.dataPagamento === "2024-02-30") await failure(work); else expect((await work).items).toHaveLength(20);
      expect(calls).toBe(1);
    }
  });
});
