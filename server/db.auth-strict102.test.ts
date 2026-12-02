import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_NAME } from "../shared/const";
const m = vi.hoisted(() => ({
  create: vi.fn(), read: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), limit: vi.fn(), fetch: vi.fn(), post: vi.fn(),
  env: { supabaseUrl: "https://auth102.invalid", supabaseServiceRoleKey: "synthetic-offline-key102", appId: "auth102-offline-db", cookieSecret: "synthetic-secret-auth102-db-only", enableSessionRevocation: true, oAuthServerUrl: "https://oauth.invalid" },
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: m.create }));
vi.mock("./_core/env", () => ({ ENV: m.env }));
vi.mock("axios", () => ({ default: { create: () => ({ post: m.post }) } }));
vi.mock("undici", () => ({ fetch: m.fetch, Agent: class {} }));
const row = { id: 102, openId: "local_db102", role: "user", session_version: 2 };
beforeEach(() => {
  vi.resetModules(); vi.resetAllMocks();
  m.env.enableSessionRevocation = true;
  const query = { select: m.select, eq: m.eq, limit: m.limit };
  m.from.mockReturnValue(query); m.select.mockReturnValue(query); m.eq.mockReturnValue(query);
  m.limit.mockImplementation(() => m.read()); m.create.mockReturnValue({ from: m.from });
  m.read.mockResolvedValue({ data: [row], error: null });
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("NETWORK_FORBIDDEN102"); }));
});
afterEach(() => {
  expect(m.fetch).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled(); expect(m.post).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});
async function modules() {
  const db = await import("./db");
  const { sdk } = await import("./_core/sdk");
  const { createContext } = await import("./_core/context");
  const { AuthUnavailableError } = await import("./services/authUnavailable");
  return { db, sdk, createContext, AuthUnavailableError };
}
async function contextForValidToken() {
  const loaded = await modules();
  const value = await loaded.sdk.signSession({ openId: row.openId, appId: m.env.appId, name: "Synthetic DB102", sessionVersion: 2 });
  const opts = { req: { headers: { cookie: `${COOKIE_NAME}=${value}` } }, res: {} } as Parameters<typeof loaded.createContext>[0];
  return { ...loaded, opts };
}
describe("auth102 real db strict opt-in boundary (all I/O replaced)", () => {
  it("returns exact read snapshot; query remains users/openId/limit1 and legacy alias unchanged", async () => {
    const { db } = await modules();
    expect(db.getUserByOpenId).toBe(db.findUserByOpenId);
    expect(await db.getUserByOpenIdForAuth(row.openId)).toBe(row);
    expect(m.from.mock.calls).toEqual([["users"]]); expect(m.select.mock.calls).toEqual([["*"]]);
    expect(m.eq.mock.calls).toEqual([["openId", row.openId]]); expect(m.limit.mock.calls).toEqual([[1]]);
  });
  it("successful empty is null on strict and legacy callers, no operational marker", async () => {
    m.read.mockResolvedValue({ data: [], error: null });
    const { db, createContext, opts } = await contextForValidToken();
    expect(await db.getUserByOpenIdForAuth(row.openId)).toBeNull();
    expect(await db.findUserByOpenId(row.openId)).toBeNull();
    const context = await createContext(opts);
    expect(context.user).toBeNull(); expect(context).not.toHaveProperty("authUnavailable");
  });
  it.each([true, false])("Supabase returned error is operational through real SDK/context with revocation=%s", async enabled => {
    m.env.enableSessionRevocation = enabled;
    m.read.mockResolvedValue({ data: null, error: { message: "SYNTHETIC_SQL_DETAIL102" } });
    const { db, sdk, createContext, opts, AuthUnavailableError } = await contextForValidToken();
    await expect(db.getUserByOpenIdForAuth(row.openId)).rejects.toBeInstanceOf(AuthUnavailableError);
    expect(await db.findUserByOpenId(row.openId)).toBeNull(); // no global contract change
    await expect(sdk.authenticateRequest(opts.req)).rejects.toBeInstanceOf(AuthUnavailableError);
    const context = await createContext(opts);
    expect(context.user).toBeNull(); expect(context.authUnavailable).toBe(true);
    expect(JSON.stringify(context)).not.toContain("SYNTHETIC_SQL_DETAIL102");
  });
  it("transport rejection is sanitized, not interpreted as missing row", async () => {
    m.read.mockRejectedValue(new Error("SYNTHETIC_TRANSPORT_DETAIL102"));
    const { db, createContext, opts, AuthUnavailableError } = await contextForValidToken();
    await expect(db.getUserByOpenIdForAuth(row.openId)).rejects.toBeInstanceOf(AuthUnavailableError);
    const context = await createContext(opts);
    expect(context.user).toBeNull(); expect(context.authUnavailable).toBe(true);
    expect(JSON.stringify(context)).not.toContain("SYNTHETIC_TRANSPORT_DETAIL102");
  });
  it("missing client is unavailable for strict auth but null for legacy callers", async () => {
    m.create.mockReturnValue(null);
    const { db, createContext, opts, AuthUnavailableError } = await contextForValidToken();
    await expect(db.getUserByOpenIdForAuth(row.openId)).rejects.toBeInstanceOf(AuthUnavailableError);
    expect(await db.getUserByOpenId(row.openId)).toBeNull();
    const context = await createContext(opts);
    expect(context.user).toBeNull(); expect(context.authUnavailable).toBe(true); expect(m.read).not.toHaveBeenCalled();
  });
  it("initialization rejection remains operational and does not force REST/OAuth fallback", async () => {
    m.create.mockImplementation(() => { throw new Error("SYNTHETIC_INITIALIZATION_DETAIL102"); });
    const { createContext, opts } = await contextForValidToken();
    const context = await createContext(opts);
    expect(context.user).toBeNull(); expect(context.authUnavailable).toBe(true); expect(m.read).not.toHaveBeenCalled();
  });
  it.each([null, undefined, {}, [null], [false], [[row]], [row, row]].map(data => ({ data })))("unreadable response data=$data is unavailable, not empty success", async ({ data }) => {
    m.read.mockResolvedValue({ data, error: null });
    const { createContext, opts } = await contextForValidToken();
    const context = await createContext(opts);
    expect(context.user).toBeNull(); expect(context.authUnavailable).toBe(true);
  });
});
