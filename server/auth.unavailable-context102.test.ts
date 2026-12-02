import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";
import { COOKIE_NAME, UNAUTHED_ERR_MSG } from "../shared/const";

const m = vi.hoisted(() => ({
  lookup: vi.fn(), upsert: vi.fn(), post: vi.fn(),
  env: { appId: "auth102-offline", cookieSecret: "synthetic-auth102-secret-only-offline", oAuthServerUrl: "https://oauth.invalid", enableSessionRevocation: true },
}));
vi.mock("./db", () => ({ getUserByOpenIdForAuth: m.lookup, getUserByOpenId: m.lookup, upsertUser: m.upsert }));
vi.mock("./_core/env", () => ({ ENV: m.env }));
vi.mock("axios", () => ({ default: { create: vi.fn(() => ({ post: m.post })) } }));
import { sdk } from "./_core/sdk";
import { createContext } from "./_core/context";
import { AuthUnavailableError } from "./services/authUnavailable";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";

const secret = "synthetic-auth102-secret-only-offline";
const claims = { openId: "local_auth102", appId: "auth102-offline", name: "Synthetic102", sessionVersion: 3 };
const row = () => Object.freeze({ id: 102, openId: claims.openId, name: claims.name, role: "user", session_version: 3 });
const req = (token?: string) => ({ headers: token ? { cookie: `${COOKIE_NAME}=${token}` } : {} }) as Parameters<typeof sdk.authenticateRequest>[0];
const opts = (token?: string) => ({ req: req(token), res: {} }) as Parameters<typeof createContext>[0];
async function token(changes: Record<string, unknown> = {}, algorithm = "HS256", expiry = "1h", key = secret) {
  return new SignJWT({ ...claims, ...changes }).setProtectedHeader({ alg: algorithm }).setExpirationTime(expiry).sign(new TextEncoder().encode(key));
}
async function unavailable(value: string) {
  await expect(sdk.authenticateRequest(req(value))).rejects.toBeInstanceOf(AuthUnavailableError);
  const context = await createContext(opts(value));
  expect(context.user).toBeNull();
  expect(context.authUnavailable).toBe(true);
  expect(Object.keys(context).sort()).toEqual(["authUnavailable", "req", "res", "user"]);
  return context;
}
const noWrite = () => { expect(m.upsert).not.toHaveBeenCalled(); expect(m.post).not.toHaveBeenCalled(); };
beforeEach(() => {
  vi.resetAllMocks();
  m.env.cookieSecret = secret; m.env.appId = claims.appId; m.env.enableSessionRevocation = true;
  m.lookup.mockResolvedValue(row()); m.upsert.mockResolvedValue(undefined);
  m.post.mockImplementation(async () => { throw new Error("synthetic opaque provider failure"); });
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("NETWORK_FORBIDDEN102"); }));
});
afterEach(() => { expect(fetch).not.toHaveBeenCalled(); vi.unstubAllGlobals(); });

describe("auth102 SDK/context — absence is not operational failure", () => {
  it("retains exact valid snapshot and req/res, never promoting owner or writing telemetry", async () => {
    const snapshot = row(); m.lookup.mockResolvedValue(snapshot);
    const input = opts(await token()); const context = await createContext(input);
    expect(context.user).toBe(snapshot); expect(context).not.toHaveProperty("authUnavailable");
    expect(context.req).toBe(input.req); expect(context.res).toBe(input.res);
    expect(snapshot.role).toBe("user"); noWrite();
  });
  it("missing cookie stays absent even with missing secret and never calls lookup", async () => {
    m.env.cookieSecret = "";
    const context = await createContext(opts());
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
    expect(m.lookup).not.toHaveBeenCalled(); noWrite();
  });
  it("preserves legacy verifySession null but context marks missing configuration", async () => {
    const value = await token(); m.env.cookieSecret = "";
    await expect(sdk.verifySession(value)).resolves.toBeNull();
    await unavailable(value); expect(m.lookup).not.toHaveBeenCalled(); noWrite();
  });
  it("missing configured appId keeps legacy null but marks a signed request unavailable", async () => {
    const value = await token(); m.env.appId = "";
    await expect(sdk.verifySession(value)).resolves.toBeNull();
    await unavailable(value); expect(m.lookup).not.toHaveBeenCalled(); noWrite();
  });
  it("missing cookie stays absent even with missing configured appId", async () => {
    m.env.appId = "";
    const context = await createContext(opts());
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
    expect(m.lookup).not.toHaveBeenCalled(); noWrite();
  });
  it("malformed JWT is invalid rather than unavailable", async () => {
    const context = await createContext(opts("not-a-jwt102"));
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
    expect(m.lookup).not.toHaveBeenCalled(); noWrite();
  });
  it.each([
    { name: "bad signature", key: "different-synthetic-key102" },
    { name: "HS384 forbidden", algorithm: "HS384" },
    { name: "expired", expiry: "-1s" },
    { name: "foreign app", changes: { appId: "foreign" } },
    { name: "missing name", changes: { name: undefined } },
    { name: "missing identity", changes: { openId: undefined } },
    { name: "missing version", changes: { sessionVersion: undefined } },
    { name: "invalid version", changes: { sessionVersion: "3" } },
    { name: "cron while revocation enabled", changes: { openId: "cron_fixture102" } },
  ])("$name never authenticates or marks operational failure", async entry => {
    const value = await token(entry.changes, entry.algorithm, entry.expiry, entry.key);
    const context = await createContext(opts(value));
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
    expect(m.lookup).not.toHaveBeenCalled(); noWrite();
  });
  it.each([
    { name: "missing", snapshot: null },
    { name: "revoked", snapshot: { ...row(), session_version: 4 } },
    { name: "foreign identity", snapshot: { ...row(), openId: "local_other102" } },
  ])("$name is proven invalid/absent, not unavailable", async ({ snapshot }) => {
    m.lookup.mockResolvedValue(snapshot);
    const context = await createContext(opts(await token()));
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable"); noWrite();
  });
  it.each([
    { ...row(), session_version: undefined },
    { ...row(), session_version: "3" },
    { ...row(), sessionVersion: 4 },
  ])("unreadable version snapshot is unavailable, never zero or valid", async snapshot => {
    m.lookup.mockResolvedValue(snapshot); await unavailable(await token()); noWrite();
  });
  it.each([true, false])("lookup rejection with revocation=%s is unavailable without OAuth fallback", async enabled => {
    m.env.enableSessionRevocation = enabled;
    m.lookup.mockRejectedValue(new Error("synthetic SQL/provider detail must not escape"));
    const context = await unavailable(await token());
    expect(JSON.stringify(context)).not.toContain("synthetic SQL"); noWrite();
  });
});

describe("auth102 flag-off sync and cron stay fail-closed", () => {
  beforeEach(() => { m.env.enableSessionRevocation = false; });
  it("flag-off preserves the original conditional appId guard for an existing identity", async () => {
    const value = await token(); m.env.appId = "";
    const snapshot = row(); m.lookup.mockResolvedValue(snapshot);
    const context = await createContext(opts(value));
    expect(context.user).toBe(snapshot); expect(context).not.toHaveProperty("authUnavailable"); noWrite();
  });
  it("opaque OAuth rejection cannot prove local session absence", async () => {
    m.lookup.mockResolvedValue(null); await unavailable(await token());
    expect(m.upsert).not.toHaveBeenCalled();
  });
  it("upsert failure remains unavailable, with no reread or identity fallback", async () => {
    m.lookup.mockResolvedValue(null); m.post.mockResolvedValue({ data: { ...claims } });
    m.upsert.mockRejectedValue(new Error("synthetic write unavailable"));
    const context = await createContext(opts(await token()));
    expect(context.user).toBeNull(); expect(context.authUnavailable).toBe(true);
    expect(m.lookup).toHaveBeenCalledTimes(1);
  });
  it("strict reread failure is unavailable after required creation", async () => {
    m.lookup.mockResolvedValueOnce(null).mockRejectedValue(new Error("synthetic reread unavailable"));
    m.post.mockResolvedValue({ data: { ...claims } });
    const context = await createContext(opts(await token()));
    expect(context.user).toBeNull(); expect(context.authUnavailable).toBe(true);
    expect(m.lookup.mock.calls).toEqual([[claims.openId], [claims.openId]]);
  });
  it("resolved empty reread remains missing rather than inventing a user", async () => {
    m.lookup.mockResolvedValue(null); m.post.mockResolvedValue({ data: { ...claims } });
    const context = await createContext(opts(await token()));
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
  });
  it("foreign OAuth identity is rejected before creation", async () => {
    m.lookup.mockResolvedValue(null); m.post.mockResolvedValue({ data: { ...claims, openId: "foreign102" } });
    const context = await createContext(opts(await token()));
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
    expect(m.upsert).not.toHaveBeenCalled();
  });
  it("foreign reread is rejected without returning another identity", async () => {
    m.lookup.mockResolvedValueOnce(null).mockResolvedValue({ ...row(), openId: "foreign102" });
    m.post.mockResolvedValue({ data: { ...claims } });
    const context = await createContext(opts(await token()));
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
  });
  it("cron platform failure is unavailable with no human lookup", async () => {
    await unavailable(await token({ openId: "cron_fixture102" }));
    expect(m.lookup).not.toHaveBeenCalled(); expect(m.upsert).not.toHaveBeenCalled();
  });
  it("cron without taskUid remains rejected, not a surrogate human", async () => {
    m.post.mockResolvedValue({ data: { ...claims, openId: "cron_fixture102" } });
    const context = await createContext(opts(await token({ openId: "cron_fixture102" })));
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
    expect(m.lookup).not.toHaveBeenCalled(); expect(m.upsert).not.toHaveBeenCalled();
  });
});

it("auth102 marker never authorizes guards and does not block an unrelated public procedure", async () => {
  m.lookup.mockRejectedValue(new Error("synthetic offline lookup failure"));
  const context = await createContext(opts(await token()));
  const probe = router({ public: publicProcedure.query(() => "public-ok102"), private: protectedProcedure.query(() => "forbidden"), admin: adminProcedure.query(() => "forbidden") }).createCaller(context);
  expect(await probe.public()).toBe("public-ok102");
  await expect(probe.private()).rejects.toMatchObject({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  await expect(probe.admin()).rejects.toMatchObject({ code: "FORBIDDEN" });
});

it("auth102 real tRPC formatter removes stack only for unavailable auth.me", async () => {
  m.lookup.mockRejectedValue(new Error("SYNTHETIC_SQL102"));
  const context = await createContext(opts(await token()));
  const probe = router({ ping: publicProcedure.query(() => "ok") });
  const { TRPCError } = await import("@trpc/server");
  const error = new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Autenticação temporariamente indisponível." });
  const shape = { message: error.message, code: -32603 as const, data: { code: "INTERNAL_SERVER_ERROR" as const, httpStatus: 500, path: "auth.me", stack: "SYNTHETIC_STACK102" } };
  const formatter = probe._def._config.errorFormatter;
  const formatted = formatter({ shape, error, type: "query", path: "auth.me", input: undefined, ctx: context });
  expect(formatted.message).toBe("Autenticação temporariamente indisponível.");
  expect(formatted.data).not.toHaveProperty("stack");
  expect(JSON.stringify(formatted)).not.toMatch(/SYNTHETIC|Please login|SQL|passwordHash/);
  expect(formatter({ shape, error, type: "query", path: "other", input: undefined, ctx: context })).toBe(shape);
  expect(formatter({ shape, error, type: "query", path: "auth.me", input: undefined, ctx: { ...context, authUnavailable: undefined } })).toBe(shape);
});

it("auth102 generic 403/status/message is never a trusted unavailable discriminator", async () => {
  vi.spyOn(sdk, "authenticateRequest").mockRejectedValueOnce(Object.assign(new Error("Autenticação temporariamente indisponível."), { statusCode: 403 }));
  try {
    const context = await createContext(opts());
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
  } finally { vi.restoreAllMocks(); }
});
