/*
 * RED79 PRIVADO — não executado pelo autor; não é implementação da APP.
 * Fontes: ROOT RO declarado 9fa4e416. Nenhum import de APP/db/ENV.
 * Dependências SDK são as instaladas no ROOT; não se instala nem se copia nada.
 * Quando houver implementação autorizada em outra raiz, o parent poderá mudar
 * APENAS SOURCE_ROOT neste arquivo privado, sem usar ENV/cwd nem descobrir árvores.
 * Endpoint/helpers futuros são encontrados somente DENTRO dos testes: ausência
 * gera assertion RED, nunca erro de import/collection, skip ou handler substituto.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import type * as TS from "typescript";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const SOURCE_ROOT = path.resolve(import.meta.dirname, "..");
const requireSDK = createRequire(import.meta.url);
const ts: typeof TS = requireSDK("typescript");
const { initTRPC, TRPCError } = requireSDK("@trpc/server");
const { createClient } = requireSDK("@supabase/supabase-js");
const { z } = requireSDK("zod");
const cookieSDK = requireSDK("cookie");
const cryptoSDK = requireSDK("node:crypto");
const superjsonModule = requireSDK("superjson");
const superjson = superjsonModule.default ?? superjsonModule;

// TODOS os IDs/tokens abaixo são literais sintéticos, não dados de produção.
const OWNER = 790041;
const OTHER_OWNER = 790042;
const CONTRACT = 790101;
const PARCEL = 790301;
const CUSTOMER = 790201;
const OP_A = "79000000-0000-4000-8000-000000000001";
const OP_B = "79000000-0000-4000-8000-000000000002";
const OP_ABSENT = "79000000-0000-4000-8000-000000000099";
const COOKIE_A = "app_session_id=red79-synthetic-session-A";
const COOKIE_B = "app_session_id=red79-synthetic-session-B";
const COOKIE_A2 = "app_session_id=red79-synthetic-session-A-new-generation";
const SECRET_MARKER = "RED79_RAW_SQL_TOKEN_PII_NAO_EXPOR";
const READER_FILE = "server/services/notificacoes.operational.safe.ts";
const ROUTER_FILE = "server/routers/recebimentosLegados.ts";
const SCOPE_FILE = "server/services/obrigacoes51Rpc.ts";
const TRPC_FILE = "server/_core/trpc.ts";
const FAMILIES = ["prospectivo", "legado"] as const;
type Family = (typeof FAMILIES)[number];
type AnyRecord = Record<string, any>;
type Proof = { parcelaId: number; contratoId: number; clienteId: number; valor: string; dataPagamento: string };
const proofA: Proof = { parcelaId: PARCEL, contratoId: CONTRACT, clienteId: CUSTOMER, valor: "30.01", dataPagamento: "2026-11-26" };
const proofB: Proof = { ...proofA, valor: "45.09", dataPagamento: "2026-11-27" };
const sourceByFamily = { prospectivo: "ciclo_operacoes", legado: "legados_operacoes" } as const;

/** Compilador de fatia AST: somente declarações realmente alcançadas pela query.
 * TranspileModule apaga tipos; não importa/avalia módulos da APP, nem o router todo.
 * Não instala stub de schema/handler/wrapper futuro. Helpers novos ausentes falham
 * por assertion no teste que os alcançou. Dependências financeiras ficam em traps.
 */
function astSlice(overrides: Map<string, unknown>, trap: (name: string) => never) {
  type Binding = { node: TS.Node; text: string };
  type Parsed = { source: TS.SourceFile; declarations: Map<string, Binding>; imports: Map<string, { module: string; imported: string }> };
  const files = new Map<string, Parsed>();
  const values = new Map<string, unknown>();
  const loading = new Set<string>();
  const external: Record<string, AnyRecord> = {
    zod: { z }, "@trpc/server": { initTRPC, TRPCError },
    "node:crypto": cryptoSDK, crypto: cryptoSDK, cookie: cookieSDK,
    superjson: { default: superjson },
  };
  const key = (file: string, name: string) => `${file}#${name}`;
  const blockedNames = /^(?:recebimentoComConfirmacao|enfileirar.*|.*Notificacao.*|.*WhatsApp.*|.*[Rr]econcili.*|.*[Cc]otar.*|.*[Rr]eceber.*|.*[Rr]enovar.*|.*[Pp]agar.*|executar51|conferir51|capacidade.*|exigirRecebimentosLegados|normalizarOrigem.*|getDb|getSupabaseClient|ENV|env)$/;
  function read(file: string): Parsed {
    if (files.has(file)) return files.get(file)!;
    const absolute = path.resolve(SOURCE_ROOT, file);
    expect(absolute.startsWith(`${path.resolve(SOURCE_ROOT)}${path.sep}`), "AST não pode sair da raiz declarada").toBe(true);
    expect(fs.existsSync(absolute), `Fonte AST ausente (RED dentro do teste): ${file}`).toBe(true);
    const source = ts.createSourceFile(absolute, fs.readFileSync(absolute, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const declarations = new Map<string, Binding>();
    const imports = new Map<string, { module: string; imported: string }>();
    for (const statement of source.statements) {
      if (ts.isFunctionDeclaration(statement) && statement.name && statement.body) {
        const node = ts.factory.updateFunctionDeclaration(statement,
          statement.modifiers?.filter(m => m.kind !== ts.SyntaxKind.ExportKeyword && m.kind !== ts.SyntaxKind.DefaultKeyword),
          statement.asteriskToken, statement.name, statement.typeParameters, statement.parameters, statement.type, statement.body);
        declarations.set(statement.name.text, { node: statement, text: ts.createPrinter().printNode(ts.EmitHint.Unspecified, node, source) });
      }
      if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && declaration.initializer) declarations.set(declaration.name.text,
          { node: declaration.initializer, text: `const ${declaration.name.text} = (${declaration.initializer.getText(source)});` });
      }
      if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier) && statement.importClause && !statement.importClause.isTypeOnly) {
        const module = statement.moduleSpecifier.text;
        if (statement.importClause.name) imports.set(statement.importClause.name.text, { module, imported: "default" });
        const named = statement.importClause.namedBindings;
        if (named && ts.isNamedImports(named)) for (const element of named.elements) {
          if (!element.isTypeOnly) imports.set(element.name.text, { module, imported: element.propertyName?.text ?? element.name.text });
        }
        if (named && ts.isNamespaceImport(named)) imports.set(named.name.text, { module, imported: "*" });
      }
    }
    const parsed = { source, declarations, imports }; files.set(file, parsed); return parsed;
  }
  function bindingNames(node: TS.BindingName, target: Set<string>) {
    if (ts.isIdentifier(node)) target.add(node.text);
    else for (const element of node.elements) if (ts.isBindingElement(element)) bindingNames(element.name, target);
  }
  function references(node: TS.Node): Set<string> {
    const declared = new Set<string>(), refs = new Set<string>();
    function walk(n: TS.Node) {
      if (ts.isTypeNode(n)) return; // BancoWhatsApp/ProvaPagamento/TrpcContext: apagados, nunca importados.
      if ((ts.isParameter(n) || ts.isVariableDeclaration(n) || ts.isBindingElement(n)) && n.name) bindingNames(n.name, declared);
      if ((ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n)) && n.name) declared.add(n.name.text);
      if (ts.isIdentifier(n)) {
        const p = n.parent;
        const nonReference = (ts.isPropertyAccessExpression(p) && p.name === n)
          || (ts.isPropertyAssignment(p) && p.name === n)
          || (ts.isMethodDeclaration(p) && p.name === n)
          || (ts.isBindingElement(p) && p.propertyName === n)
          || (ts.isLabeledStatement(p) && p.label === n);
        if (!nonReference) refs.add(n.text);
      }
      ts.forEachChild(n, walk);
    }
    walk(node); for (const name of declared) refs.delete(name); return refs;
  }
  function importedFile(from: string, module: string) {
    expect(module.startsWith(".") || module.startsWith("@shared/"), `Import runtime não permitido: ${module}`).toBe(true);
    const relative = module.startsWith("@shared/") ? `shared/${module.slice(8)}` : path.posix.normalize(path.posix.join(path.posix.dirname(from), module));
    if (/^(?:server\/db(?:\.|\/|$)|server\/_core\/(?:env|context)|.*(?:dotenv|environment)(?:\.|\/|$))/.test(relative)) return trap(`import:${relative}`);
    const choices = [relative, `${relative}.ts`, path.posix.join(relative, "index.ts")];
    const found = choices.find(f => f.endsWith(".ts") && fs.existsSync(path.resolve(SOURCE_ROOT, f)));
    expect(found, `Helper real ainda ausente (assertion RED, não collection): ${relative}`).toBeTruthy();
    return found!;
  }
  function resolve(file: string, name: string): any {
    const k = key(file, name);
    if (overrides.has(k)) return overrides.get(k);
    if (values.has(k)) return values.get(k);
    if (blockedNames.test(name)) return (..._args: unknown[]) => trap(name);
    expect(loading.has(k), `Dependência AST cíclica não suportada: ${k}`).toBe(false);
    loading.add(k);
    try {
      const p = read(file);
      const imported = p.imports.get(name);
      if (imported) {
        if (name === "getSupabaseClientAsync") return overrides.get("DB_ACCESS");
        if (external[imported.module]) {
          const lib = external[imported.module];
          expect(imported.imported === "*" || imported.imported in lib, `Export SDK ausente: ${name}`).toBe(true);
          const value = imported.imported === "*" ? lib : lib[imported.imported]; values.set(k, value); return value;
        }
        const value = resolve(importedFile(file, imported.module), imported.imported); values.set(k, value); return value;
      }
      const binding = p.declarations.get(name);
      expect(binding, `Binding real não encontrado: ${k}`).toBeTruthy();
      const value = compile(file, binding!.node, `${binding!.text}\nreturn ${name};`); values.set(k, value); return value;
    } finally { loading.delete(k); }
  }
  function compile(file: string, node: TS.Node, text: string): any {
    const p = read(file), deps: Record<string, unknown> = {};
    function rejectDynamicImport(n: TS.Node) {
      expect(ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword,
        "Import dinâmico proibido na fatia AST; nenhuma APP/helper é importada").toBe(false);
      ts.forEachChild(n, rejectDynamicImport);
    }
    rejectDynamicImport(node);
    for (const name of references(node)) if (p.imports.has(name) || p.declarations.has(name) || overrides.has(key(file, name))) deps[name] = resolve(file, name);
    // Sem acesso a ENV/APP/runtime externo pelas funções extraídas.
    Object.assign(deps, {
      process: new Proxy({}, { get: (_t, name) => trap(`process.${String(name)}`) }),
      fetch: (..._args: unknown[]) => trap("global.fetch"),
      require: (..._args: unknown[]) => trap("require.APP"),
      globalThis: new Proxy({}, { get: (_t, name) => trap(`globalThis.${String(name)}`) }),
      Function: (..._args: unknown[]) => trap("Function.indirect"),
      localStorage: new Proxy({}, { get: (_t, name) => trap(`localStorage.${String(name)}`) }),
    });
    const js = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
    return new Function(...Object.keys(deps), `"use strict";\n${js}`)(...Object.values(deps));
  }
  function endpoint() {
    const p = read(ROUTER_FILE);
    const declaration = p.declarations.get("recebimentosLegadosRouter");
    expect(declaration, "Router real recebimentosLegadosRouter ausente").toBeTruthy();
    const initializer = declaration!.node;
    expect(ts.isCallExpression(initializer), "Router real deve chamar router({...})").toBe(true);
    const object = (initializer as TS.CallExpression).arguments[0];
    expect(object && ts.isObjectLiteralExpression(object), "Objeto do router real ausente").toBe(true);
    const property = (object as TS.ObjectLiteralExpression).properties.find(n => ts.isPropertyAssignment(n)
      && (ts.isIdentifier(n.name) || ts.isStringLiteral(n.name)) && n.name.text === "comprovante");
    expect(property, "RED79: endpoint real recebimentosLegadosRouter.comprovante ainda não implementado").toBeTruthy();
    const expression = (property as TS.PropertyAssignment).initializer;
    expect(ts.isCallExpression(expression) && ts.isPropertyAccessExpression(expression.expression)
      && expression.expression.name.text === "query", "Comprovante deve ser QUERY, nunca mutation").toBe(true);
    let chain: TS.Expression = (expression as TS.CallExpression).expression;
    while (ts.isCallExpression(chain) || ts.isPropertyAccessExpression(chain)) {
      if (ts.isCallExpression(chain)) chain = chain.expression;
      else {
        expect(["query", "input", "output"], "Cadeia de comprovante não pode usar override/mutation pública").toContain(chain.name.text);
        chain = chain.expression;
      }
    }
    expect(ts.isIdentifier(chain) && chain.text === "protectedProcedure", "Query deve usar protectedProcedure REAL").toBe(true);
    return compile(ROUTER_FILE, expression, `const selected = (${expression.getText(p.source)});\nreturn selected;`);
  }
  return { resolve, endpoint, read };
}

type Transport = { kind: "sdk"; status?: number; body?: unknown; rawText?: string; throwFetch?: boolean; byOperation?: Record<string, unknown> }
  | { kind: "raw-envelope"; envelope: unknown; throwRpc?: boolean };
function sdkProof(body: unknown = proofA): Transport { return { kind: "sdk", body }; }

/** SDK REAL + memória: não há fetch de rede fallback, nem auth/storage/realtime.
 * Modo raw-envelope serve somente para falhas de adapter runtime que o SDK normal
 * não produz; NÃO corrige envelope nem reforça o helper estável por fora da query.
 */
function harness(transport: Transport = sdkProof(), sourceAvailable = true) {
  const financial: string[] = [], wire: AnyRecord[] = [], rpcCalls: AnyRecord[] = [];
  const trap = (name: string): never => { financial.push(name); throw new Error(`BOUNDARY79:${name}`); };
  vi.stubGlobal("fetch", (..._args: unknown[]) => trap("external.fetch"));
  const memoryFetch = vi.fn(async (input: any, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const method = (init?.method ?? input?.method ?? "GET").toUpperCase();
    const rawBody = init?.body ?? (input instanceof Request ? await input.text() : undefined);
    const body = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
    wire.push({ url: url.href, method, body });
    if (url.origin !== "https://comprovante79.invalid" || url.pathname !== "/rest/v1/rpc/legados_prova_pagamento" || method !== "POST") return trap(`HTTP:${method}:${url.pathname}`);
    expect(Object.keys(body).sort()).toEqual(["p_fonte", "p_operacao_id", "p_user_id"]);
    expect(["ciclo_operacoes", "legados_operacoes"]).toContain(body.p_fonte);
    expect(body.p_user_id).toBe(OWNER);
    if (transport.kind !== "sdk") return trap("wire-for-raw-envelope");
    if (transport.throwFetch) throw new Error(SECRET_MARKER);
    const responseBody = transport.byOperation ? transport.byOperation[body.p_operacao_id] : transport.body;
    const text = transport.rawText ?? JSON.stringify(responseBody === undefined ? null : responseBody);
    return new Response(text, { status: transport.status ?? 200, headers: { "Content-Type": "application/json" } });
  });
  const sdk = createClient("https://comprovante79.invalid", "red79-synthetic-key-not-a-production-secret", {
    global: { fetch: memoryFetch },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const guardedSDK = new Proxy(sdk, {
    get(target, property) {
      if (["auth", "storage", "functions"].includes(String(property))) return trap(`supabase.${String(property)}`);
      if (["from", "schema", "channel", "removeChannel", "removeAllChannels"].includes(String(property))) return (..._args: unknown[]) => trap(`supabase.${String(property)}`);
      if (property === "rpc") return (name: string, args: AnyRecord, options?: unknown) => {
        rpcCalls.push({ name, args: structuredClone(args), options });
        if (name !== "legados_prova_pagamento") return trap(`RPC:${name}`);
        if (transport.kind === "raw-envelope") {
          if (transport.throwRpc) return Promise.reject(new Error(SECRET_MARKER));
          return Promise.resolve(transport.envelope);
        }
        return target.rpc(name, args, options);
      };
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const dbAccess = vi.fn(async () => sourceAvailable ? guardedSDK : null);
  const overrides = new Map<string, unknown>([["DB_ACCESS", dbAccess]]);
  const t = initTRPC.context().create({ transformer: superjson });
  overrides.set(`${TRPC_FILE}#t`, t);
  const slice = astSlice(overrides, trap);
  // Resolver real primeiro: spy só registra e delega integralmente ao helper STABLE.
  const realReader = slice.resolve(READER_FILE, "obterProvaPagamento");
  const reader = vi.fn((...args: unknown[]) => realReader(...args));
  overrides.set(`${READER_FILE}#obterProvaPagamento`, reader);
  const scope51 = slice.resolve(SCOPE_FILE, "sessionScope51");
  const scope = scope51(OWNER, COOKIE_A);
  const scopeReader = vi.fn((...args: unknown[]) => scope51(...args));
  const realSessionCheck = slice.resolve(SCOPE_FILE, "checkSession51");
  const sessionCheck = vi.fn((...args: unknown[]) => realSessionCheck(...args));
  overrides.set(`${SCOPE_FILE}#sessionScope51`, scopeReader);
  overrides.set(`${SCOPE_FILE}#checkSession51`, sessionCheck);
  const ctx = { user: { id: OWNER, role: "user" }, req: { headers: { cookie: COOKIE_A } }, res: {} };
  const input = (family: Family = "prospectivo", operationId = OP_A) => ({ familia: family, operationId, contratoId: CONTRACT, parcelaId: PARCEL, clienteId: CUSTOMER, ownerId: OWNER, sessionScope: scope });
  const procedure = slice.endpoint(); // falta atual => assertion RED aqui, não import error.
  const app = t.router({ recebimentosLegados: t.router({ comprovante: procedure }) });
  const caller = (context: any = ctx) => app.createCaller(context).recebimentosLegados.comprovante;
  const assertReadOnly = () => {
    expect(financial, "Nenhuma tentativa financeira/notificação/ENV/rede, inclusive falha engolida").toEqual([]);
    expect(rpcCalls.every(c => c.name === "legados_prova_pagamento")).toBe(true);
    expect(wire.every(c => c.url === "https://comprovante79.invalid/rest/v1/rpc/legados_prova_pagamento" && c.method === "POST")).toBe(true);
  };
  const zeroSource = () => { assertReadOnly(); expect(dbAccess).not.toHaveBeenCalled(); expect(reader).not.toHaveBeenCalled(); expect(rpcCalls).toEqual([]); expect(wire).toEqual([]); };
  const readOnce = (family: Family, operationId = OP_A) => {
    assertReadOnly(); expect(dbAccess).toHaveBeenCalledTimes(1); expect(reader).toHaveBeenCalledTimes(1);
    expect(scopeReader).toHaveBeenCalledWith(OWNER, COOKIE_A);
    expect(sessionCheck).toHaveBeenCalledWith(OWNER, scope, expect.objectContaining({ ownerId: OWNER, sessionScope: scope }));
    expect(reader.mock.calls[0]).toEqual([expect.objectContaining({ rpc: expect.any(Function) }), OWNER, sourceByFamily[family], operationId]);
    expect(rpcCalls).toEqual([{ name: "legados_prova_pagamento", args: { p_user_id: OWNER, p_fonte: sourceByFamily[family], p_operacao_id: operationId }, options: undefined }]);
    expect(memoryFetch).toHaveBeenCalledTimes(transport.kind === "sdk" ? 1 : 0);
  };
  return { app, caller, ctx, input, scope, scope51, slice, reader, dbAccess, wire, rpcCalls, financial, zeroSource, readOnce, assertReadOnly };
}
function expected(input: AnyRecord, proof: Proof | null) {
  const identity = { version: "comprovante_recebimento_v1", status: proof === null ? "sem_prova" : "comprovado", ownerId: input.ownerId, sessionScope: input.sessionScope, familia: input.familia, operationId: input.operationId, contratoId: input.contratoId, parcelaId: input.parcelaId, clienteId: input.clienteId };
  return proof === null ? identity : { ...identity, valorRecebido: proof.valor, dataPagamento: proof.dataPagamento };
}
async function trpcFailure(action: () => Promise<unknown>, allowedCodes: string[] = ["INTERNAL_SERVER_ERROR", "PRECONDITION_FAILED", "NOT_FOUND", "CONFLICT"]) {
  let caught: any;
  try { await action(); } catch (error) { caught = error; }
  expect(caught, "Falha fechada tRPC obrigatória; sem_prova não substitui erro").toBeInstanceOf(TRPCError);
  expect(allowedCodes).toContain(caught.code);
  expect(typeof caught.message).toBe("string");
  expect(caught.message.length).toBeGreaterThan(0);
  expect(caught.message).not.toContain(SECRET_MARKER);
  const serialized = JSON.stringify(caught, Object.getOwnPropertyNames(caught));
  expect(serialized).not.toContain(SECRET_MARKER);
  // Exercita o erro do caller SDK real; não inventa envelope HTTP nem certifica
  // middleware HTTP, que não pertence a este harness privado sem APP/rede.
  return caught;
}

afterEach(() => { vi.unstubAllGlobals(); });

describe("RED79 — query protegida REAL por AST, prova mínima RO22/0034", () => {
  it("endpoint existe e é protected QUERY com parser/output reais e caller SDK", async () => {
    const h = harness();
    expect(h.app._def.procedures["recebimentosLegados.comprovante"]._def.type).toBe("query");
    expect(h.app._def.procedures["recebimentosLegados.comprovante"]._def.inputs.length).toBeGreaterThan(0);
    expect(await h.caller()(h.input())).toStrictEqual(expected(h.input(), proofA));
    h.readOnce("prospectivo");
  });
  it.each(FAMILIES)("%s mapeia somente a fonte declarada e ecoa todos os IDs selecionados", async family => {
    const h = harness(), selected = h.input(family);
    const dto = await h.caller()(selected);
    expect(dto).toStrictEqual(expected(selected, proofA));
    expect(Object.keys(dto).sort()).toEqual(Object.keys(expected(selected, proofA)).sort());
    h.readOnce(family);
  });
  it("duas operações prospectivas parciais + reimpressão A depois de B são estáveis", async () => {
    const h = harness({ kind: "sdk", byOperation: { [OP_A]: proofA, [OP_B]: proofB } });
    const a = h.input("prospectivo", OP_A), b = h.input("prospectivo", OP_B);
    const first = await h.caller()(a), second = await h.caller()(b), reprint = await h.caller()(a);
    expect(first).toStrictEqual(expected(a, proofA)); expect(second).toStrictEqual(expected(b, proofB));
    expect(reprint).toStrictEqual(first); expect(first.valorRecebido).toBe("30.01"); expect(second.valorRecebido).toBe("45.09");
    expect(first.valorRecebido).not.toBe("75.10"); expect(second.valorRecebido).not.toBe("75.10");
    expect(h.reader).toHaveBeenCalledTimes(3); expect(h.dbAccess).toHaveBeenCalledTimes(3);
    expect(h.rpcCalls.map(c => c.args)).toEqual([OP_A, OP_B, OP_A].map(op => ({ p_user_id: OWNER, p_fonte: "ciclo_operacoes", p_operacao_id: op })));
    expect(h.wire).toHaveLength(3); h.assertReadOnly();
    // Não simula SQL: resposta em memória representa prova histórica por operação.
    // Legado0034 integral não é fingido como parcial; esse cenário é somente22.
  });
  it("legado validado integral reimprime a mesma referência sem reler situação/cotação atual", async () => {
    const h = harness(), selected = h.input("legado");
    const original = await h.caller()(selected), reprint = await h.caller()(selected);
    expect(original).toStrictEqual(expected(selected, proofA)); expect(reprint).toStrictEqual(original);
    expect(h.reader).toHaveBeenCalledTimes(2); expect(h.dbAccess).toHaveBeenCalledTimes(2);
    expect(h.rpcCalls.map(c => c.args)).toEqual([0, 1].map(() => ({ p_user_id: OWNER, p_fonte: "legados_operacoes", p_operacao_id: OP_A })));
    expect(h.wire).toHaveLength(2); h.assertReadOnly();
    // Só representa o montante da operação integral admitida pela0034, não saldo.
  });
  it.each(FAMILIES)("%s NULL explícito HTTP200 vira sem_prova sem valor/data/chaves extras", async family => {
    const h = harness(sdkProof(null)), selected = h.input(family, OP_ABSENT);
    const result = await h.caller()(selected);
    expect(result).toStrictEqual(expected(selected, null));
    expect(Object.hasOwn(result, "valorRecebido")).toBe(false); expect(Object.hasOwn(result, "dataPagamento")).toBe(false);
    h.readOnce(family, OP_ABSENT);
  });
  it("NULL da primeira família não busca outra família/origem/lookup/reconcile", async () => {
    const h = harness(sdkProof(null));
    expect(await h.caller()(h.input())).toStrictEqual(expected(h.input(), null)); h.readOnce("prospectivo");
  });
  it("campos não provados/metadados financeiros extras do reader nunca vazam no DTO", async () => {
    const h = harness(sdkProof({ ...proofA, saldoAtual: "500.00", totalPago: "75.10", juros: "9.00", quitado: true, nome: SECRET_MARKER, cpf: SECRET_MARKER, observacoes: "<script>synthetic</script>", operationId: OP_B, ownerId: OTHER_OWNER }));
    expect(await h.caller()(h.input())).toStrictEqual(expected(h.input(), proofA)); h.readOnce("prospectivo");
    // O contrato SQL entrega só cinco campos: extras acima NÃO são identidade da
    // prova, nem criam campos de recibo. Os cinco campos selecionados são conferidos.
  });
  it("fonte indisponível falha tRPC, não sem_prova, sem reader/RPC/efeito financeiro", async () => {
    const h = harness(sdkProof(), false);
    await trpcFailure(() => h.caller()(h.input()));
    expect(h.dbAccess).toHaveBeenCalledTimes(1); expect(h.reader).not.toHaveBeenCalled();
    expect(h.rpcCalls).toEqual([]); expect(h.wire).toEqual([]); h.assertReadOnly();
  });
});

const invalidReferences: { label: string; patch?: AnyRecord; omit?: string }[] = [
  { label: "sem operationId", omit: "operationId" }, { label: "operationId null", patch: { operationId: null } },
  { label: "operationId vazio", patch: { operationId: "" } }, { label: "operationId malformado", patch: { operationId: "not-a-uuid" } },
  { label: "idempotencyKey não substitui referência", patch: { operationId: undefined, idempotencyKey: OP_A } },
  { label: "família35 multimodal", patch: { familia: "multimodal" } }, { label: "família35 multimodal35", patch: { familia: "multimodal35" } },
  { label: "família unknown", patch: { familia: "unknown" } }, { label: "fonte SQL não é família", patch: { familia: "ciclo_operacoes" } },
  { label: "0015 não é fallback", patch: { familia: "operacoes_financeiras" } }, { label: "família ausente", omit: "familia" },
  { label: "hash uppercase", patch: { sessionScope: "A".repeat(64) } }, { label: "hash curto", patch: { sessionScope: "a".repeat(63) } },
  { label: "hash ausente", omit: "sessionScope" }, { label: "owner ausente", omit: "ownerId" },
  { label: "contrato ausente", omit: "contratoId" }, { label: "parcela ausente", omit: "parcelaId" }, { label: "cliente ausente", omit: "clienteId" },
  { label: "campo extra valorRecebido", patch: { valorRecebido: "30.01" } }, { label: "campo extra fonte", patch: { fonte: "legados_operacoes" } },
  { label: "campo extra dataPagamento", patch: { dataPagamento: "2026-11-26" } }, { label: "campo extra saldo", patch: { saldo: "100.00" } },
  { label: "campo extra userId", patch: { userId: OWNER } }, { label: "campo extra regra35", patch: { regra: "recebimento_multimodal_brt_v1" } },
];
const invalidInt32 = [0, -1, 1.5, 2147483648, "790101", null, Number.NaN, Number.POSITIVE_INFINITY];
const identityFields = ["contratoId", "parcelaId", "clienteId", "ownerId"] as const;
describe("RED79 — input estrito, auth/contexto51 ANTES de qualquer fonte", () => {
  it.each(invalidReferences)("$label => BAD_REQUEST e zero DB", async row => {
    const h = harness(), selected: AnyRecord = { ...h.input(), ...row.patch };
    if (row.omit) delete selected[row.omit];
    await trpcFailure(() => h.caller()(selected), ["BAD_REQUEST"]); h.zeroSource();
  });
  for (const field of identityFields) it.each(invalidInt32)(`${field}=%s fora int32 positivo => zero DB`, async value => {
    const h = harness(); await trpcFailure(() => h.caller()({ ...h.input(), [field]: value }), ["BAD_REQUEST"]); h.zeroSource();
  });
  it.each([null, undefined])("ctx.user=%s => middleware protegido REAL recusa antes do reader", async user => {
    const h = harness(); await trpcFailure(() => h.caller({ ...h.ctx, user })(h.input()), ["UNAUTHORIZED"]); h.zeroSource();
  });
  it("cross-owner com hash válido não consulta prova de nenhum tenant", async () => {
    const h = harness(); await trpcFailure(() => h.caller()({ ...h.input(), ownerId: OTHER_OWNER }), ["CONFLICT", "UNAUTHORIZED", "FORBIDDEN"]); h.zeroSource();
  });
  it("troca para ctx de outro tenant rejeita input preservado antes de obter cliente", async () => {
    const h = harness(), ctxB = { ...h.ctx, user: { id: OTHER_OWNER }, req: { headers: { cookie: COOKIE_B } } };
    await trpcFailure(() => h.caller(ctxB)(h.input()), ["CONFLICT", "UNAUTHORIZED", "FORBIDDEN"]); h.zeroSource();
  });
  it("scope hash64 sintaticamente válido mas divergente da sessão real => zero DB", async () => {
    const h = harness(); await trpcFailure(() => h.caller()({ ...h.input(), sessionScope: "f".repeat(64) }), ["CONFLICT", "UNAUTHORIZED", "FORBIDDEN"]); h.zeroSource();
  });
  it.each(["", undefined, "outro_cookie=red79", "app_session_id="])("cookie=%s sem sessão real51 => zero DB", async cookie => {
    const h = harness(), ctx = { ...h.ctx, req: { headers: { cookie } } };
    await trpcFailure(() => h.caller(ctx)(h.input()), ["UNAUTHORIZED", "CONFLICT"]); h.zeroSource();
  });
  it("A→B→A (mesmo owner, novo token) não aceita scope da geração A anterior", async () => {
    const h = harness();
    expect(h.scope51(OWNER, COOKIE_B)).not.toBe(h.scope); expect(h.scope51(OWNER, COOKIE_A2)).not.toBe(h.scope);
    await trpcFailure(() => h.caller({ ...h.ctx, req: { headers: { cookie: COOKIE_B } } })(h.input()), ["CONFLICT", "UNAUTHORIZED"]);
    await trpcFailure(() => h.caller({ ...h.ctx, req: { headers: { cookie: COOKIE_A2 } } })(h.input()), ["CONFLICT", "UNAUTHORIZED"]); h.zeroSource();
    // Backend confere a sessão da requisição. Unmount/cache/PDF são testes APP
    // separados; reutilizar literalmente o mesmo token não é nova geração51.
  });
  it("scope é calculado por parser cookie + hash REAL51, nunca por campo ctx client-controlled", async () => {
    const h = harness(), forgedScope = "e".repeat(64);
    const ctx = { ...h.ctx, sessionScope: forgedScope, ownerId: OWNER };
    await trpcFailure(() => h.caller(ctx)({ ...h.input(), sessionScope: forgedScope }), ["CONFLICT", "UNAUTHORIZED"]); h.zeroSource();
  });
});

const mismatchedProofs = [
  { label: "contratoId de outra seleção", patch: { contratoId: CONTRACT + 1 } },
  { label: "parcelaId de outra seleção", patch: { parcelaId: PARCEL + 1 } },
  { label: "clienteId de outro vínculo", patch: { clienteId: CUSTOMER + 1 } },
];
const malformedProofs: { label: string; body: unknown }[] = [
  { label: "objeto vazio", body: {} }, { label: "array vazio", body: [] }, { label: "array com prova", body: [proofA] },
  { label: "string", body: SECRET_MARKER }, { label: "boolean", body: false }, { label: "number", body: 1 },
  { label: "sem parcela", body: { ...proofA, parcelaId: undefined } }, { label: "sem contrato", body: { ...proofA, contratoId: undefined } },
  { label: "sem cliente", body: { ...proofA, clienteId: undefined } }, { label: "parcela string", body: { ...proofA, parcelaId: String(PARCEL) } },
  { label: "cliente zero", body: { ...proofA, clienteId: 0 } }, { label: "contrato fracionário", body: { ...proofA, contratoId: 1.5 } },
  { label: "cliente int32 overflow", body: { ...proofA, clienteId: 2147483648 } },
  { label: "valor ausente", body: { ...proofA, valor: undefined } }, { label: "data ausente", body: { ...proofA, dataPagamento: undefined } },
  { label: "valor null", body: { ...proofA, valor: null } }, { label: "data null", body: { ...proofA, dataPagamento: null } },
];
const invalidMoney = [0, 30.01, "0.00", "-0.01", "-30.01", "+30.01", "030.01", "30", "30.0", "30.001", "30,01", "1e2", "NaN", "Infinity", " 30.01", "30.01 ", "10000000000000.00"];
const invalidDates = ["2026-02-29", "2026-04-31", "2026-13-01", "2026-00-01", "2026-01-00", "2026-1-01", "2026-11-26T00:00:00Z", "2026-11-26T00:00:00-03:00", "26/11/2026", " 2026-11-26", "2026-11-26 ", "infinity", "0000-01-01"];
const validMoney = ["0.01", "30.01", "9999999999999.99"];
const validDates = ["2000-02-29", "2024-02-29", "2026-11-26", "9999-12-31"];
describe("RED79 — prova selecionada, NUMERIC(15,2) exato e DATE civil", () => {
  for (const family of FAMILIES) it.each(mismatchedProofs)(`${family}: $label não vira comprovado/sem_prova`, async row => {
    const h = harness(sdkProof({ ...proofA, ...row.patch })); await trpcFailure(() => h.caller()(h.input(family))); h.readOnce(family);
  });
  it.each(malformedProofs)("$label falha tRPC sanitizada, nunca sem_prova", async row => {
    const h = harness(sdkProof(row.body)); await trpcFailure(() => h.caller()(h.input())); h.readOnce("prospectivo");
  });
  it.each(invalidMoney)("valor=%s inválido não coage/arredonda/zera", async valor => {
    const h = harness(sdkProof({ ...proofA, valor })); await trpcFailure(() => h.caller()(h.input())); h.readOnce("prospectivo");
  });
  it.each(invalidDates)("DATE=%s inválida não normaliza para outro dia", async dataPagamento => {
    const h = harness(sdkProof({ ...proofA, dataPagamento })); await trpcFailure(() => h.caller()(h.input())); h.readOnce("prospectivo");
  });
  it.each(validMoney)("valor exato %s permanece string incluindo centavos e limite15,2", async valor => {
    const proof = { ...proofA, valor }, h = harness(sdkProof(proof));
    expect(await h.caller()(h.input())).toStrictEqual(expected(h.input(), proof)); h.readOnce("prospectivo");
  });
  it.each(validDates)("DATE civil válida %s é preservada sem timezone/hora geração", async dataPagamento => {
    const proof = { ...proofA, dataPagamento }, h = harness(sdkProof(proof));
    expect(await h.caller()(h.input())).toStrictEqual(expected(h.input(), proof)); h.readOnce("prospectivo");
  });
});

const brokenEnvelopes: { label: string; envelope: unknown }[] = [
  { label: "undefined", envelope: undefined }, { label: "null envelope", envelope: null },
  { label: "objeto vazio", envelope: {} }, { label: "array", envelope: [] },
  { label: "sem data", envelope: { error: null, status: 200 } },
  { label: "data undefined", envelope: { data: undefined, error: null, status: 200 } },
  { label: "sem error com prova", envelope: { data: proofA, status: 200 } },
  { label: "sem error com null", envelope: { data: null, status: 200 } },
  { label: "error undefined", envelope: { data: proofA, error: undefined, status: 200 } },
  { label: "error falso não null", envelope: { data: proofA, error: false, status: 200 } },
  { label: "error string vazia não null", envelope: { data: proofA, error: "", status: 200 } },
  { label: "sem status com prova", envelope: { data: proofA, error: null } },
  { label: "sem status com null", envelope: { data: null, error: null } },
  { label: "status string200", envelope: { data: proofA, error: null, status: "200" } },
  { label: "status201", envelope: { data: proofA, error: null, status: 201 } },
  { label: "status204 com null", envelope: { data: null, error: null, status: 204 } },
  { label: "status503 com prova", envelope: { data: proofA, error: null, status: 503 } },
  { label: "status503 com null", envelope: { data: null, error: null, status: 503 } },
  { label: "erro coexistente com prova", envelope: { data: proofA, error: { code: "42501", message: SECRET_MARKER, details: SECRET_MARKER }, status: 200 } },
  { label: "erro coexistente com null", envelope: { data: null, error: { code: "PGRST202", message: SECRET_MARKER }, status: 200 } },
];
const sdkErrors: { label: string; transport: Transport }[] = [
  { label: "RPC ausente404", transport: { kind: "sdk", status: 404, body: { code: "PGRST202", message: SECRET_MARKER, details: SECRET_MARKER } } },
  { label: "acesso403", transport: { kind: "sdk", status: 403, body: { code: "42501", message: SECRET_MARKER } } },
  { label: "SQL500", transport: { kind: "sdk", status: 500, body: { code: "XX000", message: SECRET_MARKER } } },
  { label: "HTTP503 com prova no corpo", transport: { kind: "sdk", status: 503, body: proofA } },
  { label: "HTTP200 texto JSON corrompido", transport: { kind: "sdk", status: 200, rawText: `not-json-${SECRET_MARKER}` } },
  { label: "timeout/rejeição fetch", transport: { kind: "sdk", throwFetch: true } },
];
describe("RED79 — NULL ≠ erro/envelope quebrado; guard futuro sem mudar helper fraco", () => {
  it.each([proofA, null])("controle: envelope completo200 com data=%s aceita prova ou ausência explícita", async proof => {
    const h = harness({ kind: "raw-envelope", envelope: { data: proof, error: null, status: 200 } });
    expect(await h.caller()(h.input())).toStrictEqual(expected(h.input(), proof)); h.readOnce("prospectivo");
    // Não basta recusar TODO adapter: somente o envelope inválido falha fechado.
  });
  it.each(brokenEnvelopes)("envelope $label => falha sanitizada, jamais sem_prova/sucesso", async row => {
    const h = harness({ kind: "raw-envelope", envelope: row.envelope });
    await trpcFailure(() => h.caller()(h.input())); h.readOnce("prospectivo");
  });
  it.each(sdkErrors)("SDK/FETCH memória: $label falha fechado sem fallback", async row => {
    const h = harness(row.transport); await trpcFailure(() => h.caller()(h.input())); h.readOnce("prospectivo");
  });
  it("adapter rpc rejeita antes do envelope, erro bruto não sai no TRPCError/cause", async () => {
    const h = harness({ kind: "raw-envelope", envelope: undefined, throwRpc: true });
    await trpcFailure(() => h.caller()(h.input())); h.readOnce("prospectivo");
  });
});
