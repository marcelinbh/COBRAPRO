import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeJwt, SignJWT } from "jose";
import bcrypt from "bcryptjs";
import { COOKIE_NAME } from "../shared/const";
const h = vi.hoisted(() => {
  process.env.NODE_ENV = "production";
  delete process.env.ENABLE_SESSION_REVOCATION;
  process.env.VITE_APP_ID = "BkqW4WQ4ndZHJQHLtTMfxv";
  process.env.JWT_SECRET = "synthetic-132-test-only-not-a-production-secret";
  process.env.OAUTH_SERVER_URL = "https://auth.example.invalid";
  return { client: vi.fn(), lookup: vi.fn(), upsert: vi.fn(), generate: vi.fn(), source: vi.fn() };
});
vi.mock("./db", () => ({ getDb: async () => null, getSupabaseClientAsync: h.client,
  getUserByOpenId: h.lookup, getUserByOpenIdForAuth: h.lookup, upsertUser: h.upsert }));
vi.mock("./loginLogger", () => ({ registrarLoginLog: vi.fn().mockResolvedValue(undefined) }));
vi.mock("./services/despesasRecorrencia68", () => ({ fonte68: h.source, gerar68: h.generate }));
vi.mock("./services/cronAuth", () => ({ possuiSegredoDeAutomacaoValido: () => false, possuiTokenGithubActionsValido: async () => false }));
import { ENV } from "./_core/env";
import { sdk } from "./_core/sdk";
import { registerAuthRoutes } from "./authRoutes";
import { despesasRecorrenciaScheduled68 } from "./despesasRecorrenciaScheduledRoutes";
import { resolverEscopoAgenda, AGENDA_PROJECT_TASK_UID as UID, AGENDA_PROJECT_REGISTRY_KEY as KEY } from "./notificacoesScheduledRoutes";
import { AuthUnavailableError } from "./services/authUnavailable";
const password = "synthetic-login-132-only";
const hash = bcrypt.hashSync(password, 4);
let user: any;
let writes: any[];
let reads: number;
let handler: any;
function req(token?: string) { return { headers: token ? { cookie: `${COOKIE_NAME}=${token}` } : {}, body: {}, query: {}, get() { return undefined; } } as any; }
function res() { const r: any = { code: 200, status(n: number) { this.code=n; return this; }, json(x: any) { this.body=x; return this; }, set() { return this; }, setHeader() {}, cookie: vi.fn() }; return r; }
async function raw(payload: Record<string, unknown>, options: { secret?: string; expired?: boolean; alg?: string } = {}) {
  return new SignJWT({ openId: "cron_fixture132", appId: ENV.appId, name: "Tarefa sintética", ...payload })
    .setProtectedHeader({ alg: options.alg ?? "HS256" }).setExpirationTime(options.expired ? "-1h" : "1h")
    .sign(new TextEncoder().encode(options.secret ?? ENV.cookieSecret));
}
async function login(attempt=password) {
  const r=res(); await handler({ body: { email: user.email, password: attempt }, protocol: "https", headers: {}, header: () => undefined, socket: { remoteAddress: crypto.randomUUID() } }, r);
  return { r, token: r.cookie.mock.calls[0]?.[1] as string | undefined };
}
function provider(changes: Record<string, unknown> = {}) { return vi.spyOn(sdk,"getUserInfoWithJwt").mockResolvedValue({ openId:"cron_fixture132",projectId:ENV.appId,name:"Fixture",taskUid:UID,...changes } as any); }
beforeEach(() => {
  vi.clearAllMocks(); writes=[]; reads=0;
  vi.stubGlobal("fetch",vi.fn(() => { throw Error("NETWORK_FORBIDDEN132"); }));
  user={ id:901,openId:"local_fixture132",name:"Fixture132",email:"fixture132@example.invalid",passwordHash:hash,role:"user",session_version:1 };
  h.lookup.mockImplementation(async () => ({...user}));
  h.client.mockResolvedValue({ from(table: string) {
    if(table === "configuracoes") return { select(){return this;},in(){return this;},eq(){return this;},limit(){return Promise.resolve({data:[{user_id:null,chave:KEY,valor:UID}],error:null});} };
    if(table !== "users") throw Error("UNEXPECTED_TABLE132");
    const q: any={select(){return q;},eq(){return q;},limit(){return q;},abortSignal(){return q;},maybeSingle:async()=>{reads++;return {data:{...user},error:null};},update(value:any){writes.push(value);return q;},then(resolve:any,reject:any){return Promise.resolve({error:null}).then(resolve,reject);}};
    return q;
  }});
  h.source.mockResolvedValue({ fixture:true });
  h.generate.mockResolvedValue({ geradas:0,falhas:0,backlog:false,selecionada:false });
  const app={post:vi.fn(),get:vi.fn()}; registerAuthRoutes(app as any);
  handler=app.post.mock.calls.find(([path])=>path === "/api/auth/login")!.at(-1);
});
afterEach(() => { expect(fetch).not.toHaveBeenCalled(); vi.restoreAllMocks();vi.unstubAllGlobals(); });
describe("132 — login bcrypt + signer/verifier reais com ENV produtivo sem flag",()=>{
  it("novo login aceita versão corrente; incremento recusa token velho; novo login não muda senha nem versão",async()=>{
    expect(ENV.enableSessionRevocation).toBe(true); expect(process.env.ENABLE_SESSION_REVOCATION).toBeUndefined();
    const first=await login();expect(first.r.code).toBe(200);expect(first.token).toBeTypeOf("string");
    expect(decodeJwt(first.token!).sessionVersion).toBe(1);expect((await sdk.authenticateRequest(req(first.token))).id).toBe(901);
    user.session_version=2;
    await expect(sdk.authenticateRequest(req(first.token))).rejects.toThrow("Invalid session cookie");
    const next=await login();expect(decodeJwt(next.token!).sessionVersion).toBe(2);
    expect((await sdk.authenticateRequest(req(next.token))).id).toBe(901);expect(user.passwordHash).toBe(hash);expect(user.session_version).toBe(2);
    expect(reads).toBe(2);expect(writes).toHaveLength(2);expect(writes.every(x=>Object.keys(x).join() === "lastSignedIn")).toBe(true);expect(h.upsert).not.toHaveBeenCalled();
  });
  it("senha incorreta não emite cookie",async()=>{const {r,token}=await login("wrong-test-only");expect(r.code).toBe(401);expect(token).toBeUndefined();expect(writes).toHaveLength(0);});
  it("sessão legada assinada sem versão é recusada",async()=>{const token=await raw({openId:user.openId});await expect(sdk.authenticateRequest(req(token))).rejects.toThrow();expect(h.lookup).not.toHaveBeenCalled();});
  it("token humano não autentica callback cron",async()=>{const {token}=await login();const p=provider();await expect(sdk.authenticateScheduledRequest(req(token))).rejects.toThrow();expect(p).not.toHaveBeenCalled();});
});
describe("132 — capability scheduled separada, com assinatura e confirmação provider",()=>{
  it("cron legítimo mantém PROJECT e despesas; mesmo JWT não é sessão humana",async()=>{
    const token=await raw({});const p=provider();
    await expect(sdk.authenticateRequest(req(token))).rejects.toThrow();expect(p).not.toHaveBeenCalled();
    expect(await resolverEscopoAgenda(req(token))).toEqual({escopo:"project",origem:"manus_task",projectId:ENV.appId});
    const r=res();await despesasRecorrenciaScheduled68(req(token),r);expect(r.code).toBe(200);expect(h.generate).toHaveBeenCalledTimes(1);
    expect(h.generate).toHaveBeenCalledWith({fixture:true},UID,expect.any(String));expect(p).toHaveBeenCalledTimes(2);expect(h.lookup).not.toHaveBeenCalled();expect(h.upsert).not.toHaveBeenCalled();
  });
  it.each([
    {secret:"wrong-synthetic-signature"},{expired:true},{alg:"HS384"},
  ])("assinatura/expiração/algoritmo inválidos recusam antes do provider %j",async(options)=>{
    const p=provider();await expect(sdk.authenticateScheduledRequest(req(await raw({},options)))).rejects.toThrow();expect(p).not.toHaveBeenCalled();expect(h.client).not.toHaveBeenCalled();
  });
  it.each([{appId:"other-project"},{openId:"local_human"},{name:""}])("claim inválida não atinge provider %j",async(change)=>{
    const p=provider();await expect(sdk.authenticateScheduledRequest(req(await raw(change)))).rejects.toThrow();expect(p).not.toHaveBeenCalled();
  });
  it.each([
    {openId:"cron_other"},{projectId:"other-project"},{projectId:undefined},
    {taskUid:undefined},{taskUid:""},{taskUid:"x".repeat(66)},{taskUid:"in valid"},{taskUid:12},
  ])("resposta provider divergente/inválida recusa sem DB %j",async(change)=>{
    provider(change);const token=await raw({taskUid:UID,userId:901});await expect(sdk.authenticateScheduledRequest(req(token))).rejects.toThrow();expect(h.client).not.toHaveBeenCalled();expect(h.generate).not.toHaveBeenCalled();
  });
  it("provider indisponível falha fechado sem adoção do UID do cookie/header",async()=>{
    vi.spyOn(sdk,"getUserInfoWithJwt").mockRejectedValue(Error("OFFLINE_FIXTURE"));
    const r=req(await raw({taskUid:UID}));r.headers["x-manus-cron-task-uid"]=UID;
    await expect(sdk.authenticateScheduledRequest(r)).rejects.toBeInstanceOf(AuthUnavailableError);expect(h.client).not.toHaveBeenCalled();
  });
});
