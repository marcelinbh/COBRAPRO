import { readFileSync } from "node:fs";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import type { User } from "../drizzle/schema";
const loadHelper84 = async () => (await import("./services/publicAuthUser84")).publicAuthUser84;

type RuntimeUser84 = User & {
  onboarding_completo: boolean;
  nome_empresa: string;
  session_version: number;
  extra_runtime: { enabled: boolean };
};

function fixture84(passwordHash: string | null, role: User["role"] = "user"): RuntimeUser84 {
  return {
    id: 84,
    openId: "synthetic-public-auth84",
    name: "Synthetic User84",
    email: "synthetic84@example.invalid",
    passwordHash,
    loginMethod: "email",
    role,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    lastSignedIn: new Date("2026-01-03T00:00:00.000Z"),
    sessionVersion: 7,
    onboardingCompleto: true,
    nomeEmpresa: "Synthetic Company84",
    idioma: "pt-BR",
    onboarding_completo: true,
    nome_empresa: "Synthetic Physical Company84",
    session_version: 7,
    extra_runtime: { enabled: true },
  };
}

// Locate appRouter.auth.me structurally; do not import routers.ts or any DB/auth runtime.
async function realMeCaller84() {
  const source = ts.createSourceFile("routers.ts", readFileSync(new URL("./routers.ts", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let app: ts.Expression | undefined;
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    if (!statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === "appRouter") app = declaration.initializer;
    }
  }
  function routerObject(expression: ts.Expression | undefined): ts.ObjectLiteralExpression {
    if (!expression || !ts.isCallExpression(expression) || !ts.isIdentifier(expression.expression)
      || expression.expression.text !== "router" || expression.arguments.length !== 1
      || !ts.isObjectLiteralExpression(expression.arguments[0])) throw new Error("Expected real router({...})");
    return expression.arguments[0];
  }
  function property(object: ts.ObjectLiteralExpression, name: string): ts.Expression {
    const matches = object.properties.filter(item => ts.isPropertyAssignment(item)
      && (ts.isIdentifier(item.name) || ts.isStringLiteral(item.name)) && item.name.text === name);
    if (matches.length !== 1 || !ts.isPropertyAssignment(matches[0])) throw new Error(`Expected one real ${name} property`);
    return matches[0].initializer;
  }
  const me = property(routerObject(property(routerObject(app), "auth")), "me");
  if (!ts.isCallExpression(me) || !ts.isPropertyAccessExpression(me.expression)
    || !ts.isIdentifier(me.expression.expression) || me.expression.expression.text !== "publicProcedure"
    || me.expression.name.text !== "query" || me.arguments.length !== 1
    || !ts.isArrowFunction(me.arguments[0])) throw new Error("Expected real publicProcedure.query(callback)");
  const callbackText = me.arguments[0].getText(source);
  let helper: Awaited<ReturnType<typeof loadHelper84>> | undefined;
  if (callbackText.includes("publicAuthUser84")) {
    const hasNominalImport = source.statements.some(statement => ts.isImportDeclaration(statement)
      && ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === "./services/publicAuthUser84"
      && statement.importClause?.namedBindings && ts.isNamedImports(statement.importClause.namedBindings)
      && statement.importClause.namedBindings.elements.some(binding => binding.name.text === "publicAuthUser84"
        && (!binding.propertyName || binding.propertyName.text === "publicAuthUser84")));
    if (!hasNominalImport) throw new Error("Missing real nominal publicAuthUser84 import");
    helper = await loadHelper84();
  }
  const javascript = ts.transpileModule(`const callback84 = (${callbackText});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  const callback = new Function("publicAuthUser84", "TRPCError", `"use strict"; ${javascript}; return callback84;`)(helper, TRPCError) as
    (opts: { ctx: { user: User | null | undefined; authUnavailable?: true } }) => User | Omit<User, "passwordHash"> | null | undefined;
  const t = initTRPC.context<{ user: User | null | undefined; authUnavailable?: true }>().create({ transformer: superjson });
  // Execute the extracted real callback with the real tRPC caller, without HTTP or middleware side effects.
  const extractedRouter = t.router({ auth: t.router({ me: t.procedure.query(callback) }) });
  return (user: User | null | undefined, authUnavailable?: true) => extractedRouter.createCaller({ user, ...(authUnavailable ? { authUnavailable } : {}) }).auth.me();
}

function assertPublic84(result: unknown, user: RuntimeUser84) {
  const { passwordHash: _syntheticOnly, ...expected } = user;
  expect(result).toEqual(expected);
  expect(result).not.toHaveProperty("passwordHash");
  expect(Object.hasOwn(result as object, "passwordHash")).toBe(false);
  const json = JSON.stringify(result);
  expect(json).not.toContain('"passwordHash"');
  if (typeof user.passwordHash === "string") expect(json).not.toContain(user.passwordHash);
  const envelope = JSON.parse(JSON.stringify({ result: { data: superjson.serialize(result) } }));
  expect(envelope.result.data.json).not.toHaveProperty("passwordHash");
  expect(JSON.stringify(envelope)).not.toContain('"passwordHash"');
  if (typeof user.passwordHash === "string") expect(JSON.stringify(envelope)).not.toContain(user.passwordHash);
  expect(superjson.deserialize(envelope.result.data)).toEqual(expected);
}

describe("auth.me84 rota real extraída da AST", () => {
  it("auth102: indisponibilidade é erro genérico, não null nem envelope de usuário", async () => {
    const me = await realMeCaller84();
    for (const user of [null, fixture84("SYNTHETIC_ONLY_NOT_A_REAL_HASH_84")]) {
      await expect(me(user, true)).rejects.toMatchObject({
        code: "INTERNAL_SERVER_ERROR", message: "Autenticação temporariamente indisponível.",
      });
    }
  });
  const callMe = async (user: User | null | undefined) => (await realMeCaller84())(user);
  it.each(["SYNTHETIC_ONLY_NOT_A_REAL_HASH_84", null])("omite credencial em objeto/JSON/superjson, valor=%s", async passwordHash => {
    const user = fixture84(passwordHash);
    assertPublic84(await callMe(user), user);
  });
  it.each(["user", "admin"] as const)("preserva id numérico, role=%s e todos os campos runtime", async role => {
    const user = fixture84("SYNTHETIC_ONLY_NOT_A_REAL_HASH_84", role);
    const result = await callMe(user);
    expect(result).toMatchObject({ id: 84, role, email: user.email, name: user.name, loginMethod: "email",
      sessionVersion: 7, onboarding_completo: true, nome_empresa: user.nome_empresa, session_version: 7,
      extra_runtime: { enabled: true } });
    expect(typeof result?.id).toBe("number");
  });
  it.each([null, undefined])("mantém ausência de usuário conforme retorno original: %s", async user => {
    const result = await callMe(user);
    expect(result).toBe(user);
    expect(superjson.deserialize(superjson.serialize(result))).toBe(user);
  });
  it("não muda ctx.user nem seus campos internos", async () => {
    const user = fixture84("SYNTHETIC_ONLY_NOT_A_REAL_HASH_84");
    const before = superjson.stringify(user);
    Object.freeze(user.extra_runtime);
    Object.freeze(user);
    await callMe(user);
    expect(superjson.stringify(user)).toBe(before);
    expect(user.passwordHash).toBe("SYNTHETIC_ONLY_NOT_A_REAL_HASH_84");
  });
});

describe("publicAuthUser84 helper real", () => {
  it.each(["SYNTHETIC_ONLY_NOT_A_REAL_HASH_84", null])("omite só passwordHash, valor=%s", async passwordHash => {
    const publicAuthUser84 = await loadHelper84();
    const user = fixture84(passwordHash);
    const result = publicAuthUser84(user);
    assertPublic84(result, user);
    expect(result).not.toBe(user);
    expect(result.extra_runtime).toBe(user.extra_runtime);
    expect(result.createdAt).toBe(user.createdAt);
  });
  it.each([null, undefined])("preserva entrada nullable/undefined: %s", async user => {
    const publicAuthUser84 = await loadHelper84();
    expect(publicAuthUser84(user)).toBe(user);
  });
  it.each(["user", "admin"] as const)("preserva tipos/valores e campos físicos, role=%s", async role => {
    const publicAuthUser84 = await loadHelper84();
    const user = fixture84("SYNTHETIC_ONLY_NOT_A_REAL_HASH_84", role);
    const result = publicAuthUser84(user);
    const id: number = result.id;
    const physicalName: string = result.nome_empresa;
    expect({ id, role: result.role, physicalName, version: result.session_version }).toEqual({ id: 84, role, physicalName: user.nome_empresa, version: 7 });
    expect(Object.keys(result).sort()).toEqual(Object.keys(user).filter(key => key !== "passwordHash").sort());
  });
  it("aceita objeto congelado sem deletar ou alterar o hash interno", async () => {
    const publicAuthUser84 = await loadHelper84();
    const user = fixture84("SYNTHETIC_ONLY_NOT_A_REAL_HASH_84");
    const before = superjson.stringify(user);
    Object.freeze(user.extra_runtime);
    Object.freeze(user);
    publicAuthUser84(user);
    expect(superjson.stringify(user)).toBe(before);
    expect(Object.hasOwn(user, "passwordHash")).toBe(true);
  });
});
