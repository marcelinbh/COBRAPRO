import { AXIOS_TIMEOUT_MS, COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { ForbiddenError } from "@shared/_core/errors";
import axios, { type AxiosInstance } from "axios";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { SignJWT, jwtVerify, errors as joseErrors } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";
import { AuthUnavailableError } from "../services/authUnavailable";
import { isSessionVersion, sessionVersionFromUser } from "../services/sessionRevocation";
import type {
  ExchangeTokenRequest,
  ExchangeTokenResponse,
  GetUserInfoResponse,
  GetUserInfoWithJwtRequest,
  GetUserInfoWithJwtResponse,
} from "./types/manusTypes";
// Utility function
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;
const CRON_OPEN_ID_PREFIX = "cron_";

export type AuthenticatedUser = User & {
  taskUid?: string;
  isCron?: boolean;
};

function buildCronUser(userInfo: GetUserInfoWithJwtResponse): AuthenticatedUser {
  const now = new Date();
  return {
    id: -1,
    openId: userInfo.openId,
    name: userInfo.name || "Tarefa agendada",
    email: null,
    loginMethod: null,
    role: "user",
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
    taskUid: userInfo.taskUid ?? undefined,
    isCron: true,
  } as AuthenticatedUser;
}

export type SessionPayload = {
  openId: string;
  appId: string;
  name: string;
  sessionVersion?: number;
};

const EXCHANGE_TOKEN_PATH = `/webdev.v1.WebDevAuthPublicService/ExchangeToken`;
const GET_USER_INFO_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfo`;
const GET_USER_INFO_WITH_JWT_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`;

class OAuthService {
  constructor(private client: ReturnType<typeof axios.create>) {
    console.log("[OAuth] Initialized with baseURL:", ENV.oAuthServerUrl);
    if (!ENV.oAuthServerUrl) {
      console.error(
        "[OAuth] ERROR: OAUTH_SERVER_URL is not configured! Set OAUTH_SERVER_URL environment variable."
      );
    }
  }

  private decodeState(state: string): string {
    const redirectUri = atob(state);
    return redirectUri;
  }

  async getTokenByCode(
    code: string,
    state: string
  ): Promise<ExchangeTokenResponse> {
    const payload: ExchangeTokenRequest = {
      clientId: ENV.appId,
      grantType: "authorization_code",
      code,
      redirectUri: this.decodeState(state),
    };

    const { data } = await this.client.post<ExchangeTokenResponse>(
      EXCHANGE_TOKEN_PATH,
      payload
    );

    return data;
  }

  async getUserInfoByToken(
    token: ExchangeTokenResponse
  ): Promise<GetUserInfoResponse> {
    const { data } = await this.client.post<GetUserInfoResponse>(
      GET_USER_INFO_PATH,
      {
        accessToken: token.accessToken,
      }
    );

    return data;
  }
}

const createOAuthHttpClient = (): AxiosInstance =>
  axios.create({
    baseURL: ENV.oAuthServerUrl,
    timeout: AXIOS_TIMEOUT_MS,
  });

class SDKServer {
  private readonly client: AxiosInstance;
  private readonly oauthService: OAuthService;

  constructor(client: AxiosInstance = createOAuthHttpClient()) {
    this.client = client;
    this.oauthService = new OAuthService(this.client);
  }

  private deriveLoginMethod(
    platforms: unknown,
    fallback: string | null | undefined
  ): string | null {
    if (fallback && fallback.length > 0) return fallback;
    if (!Array.isArray(platforms) || platforms.length === 0) return null;
    const set = new Set<string>(
      platforms.filter((p): p is string => typeof p === "string")
    );
    if (set.has("REGISTERED_PLATFORM_EMAIL")) return "email";
    if (set.has("REGISTERED_PLATFORM_GOOGLE")) return "google";
    if (set.has("REGISTERED_PLATFORM_APPLE")) return "apple";
    if (
      set.has("REGISTERED_PLATFORM_MICROSOFT") ||
      set.has("REGISTERED_PLATFORM_AZURE")
    )
      return "microsoft";
    if (set.has("REGISTERED_PLATFORM_GITHUB")) return "github";
    const first = Array.from(set)[0];
    return first ? first.toLowerCase() : null;
  }

  /**
   * Exchange OAuth authorization code for access token
   * @example
   * const tokenResponse = await sdk.exchangeCodeForToken(code, state);
   */
  async exchangeCodeForToken(
    code: string,
    state: string
  ): Promise<ExchangeTokenResponse> {
    return this.oauthService.getTokenByCode(code, state);
  }

  /**
   * Get user information using access token
   * @example
   * const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
   */
  async getUserInfo(accessToken: string): Promise<GetUserInfoResponse> {
    const data = await this.oauthService.getUserInfoByToken({
      accessToken,
    } as ExchangeTokenResponse);
    const loginMethod = this.deriveLoginMethod(
      (data as any)?.platforms,
      (data as any)?.platform ?? data.platform ?? null
    );
    return {
      ...(data as any),
      platform: loginMethod,
      loginMethod,
    } as GetUserInfoResponse;
  }

  private parseCookies(cookieHeader: string | undefined) {
    if (!cookieHeader) {
      return new Map<string, string>();
    }

    const parsed = parseCookieHeader(cookieHeader);
    return new Map(Object.entries(parsed));
  }

  private getSessionSecret() {
    const secret = ENV.cookieSecret;
    if (!secret) {
      // Nunca assinar/verificar sessões com uma chave vazia: isso permitiria
      // forjar HS256 em qualquer ambiente mal configurado.
      throw new Error("JWT_SECRET não configurado");
    }
    return new TextEncoder().encode(secret);
  }

  /**
   * Create a session token for a Manus user openId
   * @example
   * const sessionToken = await sdk.createSessionToken(userInfo.openId);
   */
  async createSessionToken(
    openId: string,
    options: { expiresInMs?: number; name?: string } = {}
  ): Promise<string> {
    // OAuth autorizado usa exclusivamente uma identidade já persistida.
    const user = ENV.enableSessionRevocation ? await db.getUserByOpenId(openId) : null;
    if (ENV.enableSessionRevocation && (!user || user.openId !== openId)) {
      throw ForbiddenError("User not found");
    }
    return this.signSession(
      {
        openId,
        appId: ENV.appId,
        name: options.name || "",
        ...(ENV.enableSessionRevocation ? { sessionVersion: sessionVersionFromUser(user!) } : {}),
      },
      options
    );
  }

  async signSession(
    payload: SessionPayload,
    options: { expiresInMs?: number } = {}
  ): Promise<string> {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);
    const secretKey = this.getSessionSecret();
    if (ENV.enableSessionRevocation && (
      !isSessionVersion(payload.sessionVersion) || !ENV.appId || payload.appId !== ENV.appId
      || payload.openId.startsWith(CRON_OPEN_ID_PREFIX)
    )) {
      throw new Error("Emissão de sessão versionada inválida.");
    }

    return new SignJWT({
      openId: payload.openId,
      appId: payload.appId,
      name: payload.name,
      ...(ENV.enableSessionRevocation ? { sessionVersion: payload.sessionVersion } : {}),
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuedAt(Math.floor(issuedAt / 1000))
      .setExpirationTime(expirationSeconds)
      .sign(secretKey);
  }

  async verifySession(
    cookieValue: string | undefined | null
  ): Promise<SessionPayload | null> {
    // Legacy callers keep null for missing configuration as well as invalid tokens.
    try {
      return await this.verifySessionForRequest(cookieValue);
    } catch {
      return null;
    }
  }

  private async verifySessionForRequest(
    cookieValue: string | undefined | null,
    scheduled = false
  ): Promise<SessionPayload | null> {
    if (!cookieValue) {
      console.warn("[Auth] Missing session cookie");
      return null;
    }

    let secretKey: Uint8Array;
    try {
      secretKey = this.getSessionSecret();
    } catch {
      throw new AuthUnavailableError();
    }
    try {
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"],
      });
      const { openId, appId, name } = payload as Record<string, unknown>;

      if (
        !isNonEmptyString(openId) ||
        !isNonEmptyString(appId) ||
        !isNonEmptyString(name)
      ) {
        console.warn("[Auth] Session payload missing required fields");
        return null;
      }

      if ((scheduled || ENV.enableSessionRevocation) && !isNonEmptyString(ENV.appId)) {
        throw new AuthUnavailableError();
      }
      if (scheduled) {
        if (appId !== ENV.appId || !openId.startsWith(CRON_OPEN_ID_PREFIX)) return null;
      } else if (ENV.enableSessionRevocation && (
        !isSessionVersion(payload.sessionVersion) || appId !== ENV.appId
        || openId.startsWith(CRON_OPEN_ID_PREFIX)
      )) return null;

      return {
        openId,
        appId,
        name,
        ...(!scheduled && ENV.enableSessionRevocation ? { sessionVersion: payload.sessionVersion as number } : {}),
      };
    } catch (error) {
      // Only explicit token/claim failures establish invalid credentials.
      if (error instanceof joseErrors.JWTExpired
        || error instanceof joseErrors.JWTClaimValidationFailed
        || error instanceof joseErrors.JWSInvalid
        || error instanceof joseErrors.JWTInvalid
        || error instanceof joseErrors.JOSEAlgNotAllowed
        || error instanceof joseErrors.JOSENotSupported
        || error instanceof joseErrors.JWSSignatureVerificationFailed) return null;
      throw new AuthUnavailableError();
    }
  }

  async getUserInfoWithJwt(
    jwtToken: string
  ): Promise<GetUserInfoWithJwtResponse> {
    const payload: GetUserInfoWithJwtRequest = {
      jwtToken,
      projectId: ENV.appId,
    };

    const { data } = await this.client.post<GetUserInfoWithJwtResponse>(
      GET_USER_INFO_WITH_JWT_PATH,
      payload
    );

    const loginMethod = this.deriveLoginMethod(
      (data as any)?.platforms,
      (data as any)?.platform ?? data.platform ?? null
    );
    return {
      ...(data as any),
      platform: loginMethod,
      loginMethod,
    } as GetUserInfoWithJwtResponse;
  }

  /** Capability exclusiva dos callbacks scheduled; nunca usada pelo contexto humano.
   * A assinatura local não escolhe tarefa: identidade/projeto/UID vêm também do provider.
   * O vínculo durável e o escopo da tarefa continuam sendo exigidos pelo callback.
   */
  async authenticateScheduledRequest(req: Request): Promise<AuthenticatedUser> {
    const cookie = this.parseCookies(req.headers.cookie).get(COOKIE_NAME);
    const session = await this.verifySessionForRequest(cookie, true);
    if (!session) throw ForbiddenError("Invalid scheduled session cookie");
    let actor: GetUserInfoWithJwtResponse;
    try {
      actor = await this.getUserInfoWithJwt(cookie!);
    } catch {
      throw new AuthUnavailableError();
    }
    if (!actor || actor.openId !== session.openId || actor.projectId !== ENV.appId
      || typeof actor.taskUid !== "string" || !/^[A-Za-z0-9_-]{1,65}$/.test(actor.taskUid)) {
      throw ForbiddenError("Invalid scheduled identity");
    }
    return buildCronUser(actor);
  }

  async authenticateRequest(req: Request): Promise<AuthenticatedUser> {
    // Regular authentication flow
    const cookies = this.parseCookies(req.headers.cookie);
    const sessionCookie = cookies.get(COOKIE_NAME);
    const session = await this.verifySessionForRequest(sessionCookie);

    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }

    if (session.openId.startsWith(CRON_OPEN_ID_PREFIX)) {
      let userInfo: GetUserInfoWithJwtResponse;
      try {
        userInfo = await this.getUserInfoWithJwt(sessionCookie ?? "");
      } catch {
        throw new AuthUnavailableError();
      }
      if (!userInfo || typeof userInfo !== "object") throw new AuthUnavailableError();
      if (!userInfo.taskUid) throw ForbiddenError("Cron session missing task UID");
      return buildCronUser(userInfo);
    }

    const sessionUserId = session.openId;
    const signedInAt = new Date();
    let user: Awaited<ReturnType<typeof db.getUserByOpenIdForAuth>>;
    try {
      user = await db.getUserByOpenIdForAuth(sessionUserId);
    } catch {
      throw new AuthUnavailableError();
    }
    if (user && user.openId !== sessionUserId) throw ForbiddenError("Invalid session cookie");

    if (ENV.enableSessionRevocation) {
      if (!user) throw ForbiddenError("Invalid session cookie");
      let currentVersion: number;
      try {
        currentVersion = sessionVersionFromUser(user);
      } catch {
        // Nunca sincronizar usuário OAuth nem converter coluna ausente em versão zero.
        throw new AuthUnavailableError();
      }
      if (currentVersion !== session.sessionVersion) throw ForbiddenError("Invalid session cookie");
    }

    // If user not in DB, sync from OAuth server automatically
    if (!user) {
      let userInfo: GetUserInfoWithJwtResponse;
      try {
        userInfo = await this.getUserInfoWithJwt(sessionCookie ?? "");
      } catch {
        // An opaque provider failure is not proof that the local session is absent.
        throw new AuthUnavailableError();
      }
      if (!userInfo || userInfo.openId !== sessionUserId) throw ForbiddenError("Invalid session cookie");
      try {
        await db.upsertUser({
          openId: userInfo.openId,
          name: userInfo.name || null,
          email: userInfo.email ?? null,
          loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
          lastSignedIn: signedInAt,
        });
        user = await db.getUserByOpenIdForAuth(sessionUserId);
      } catch {
        throw new AuthUnavailableError();
      }
    }

    if (!user) {
      throw ForbiddenError("User not found");
    }
    if (user.openId !== sessionUserId) throw ForbiddenError("Invalid session cookie");

    // Telemetria de login é registrada separadamente, fora da resposta de login.

    return user;
  }
}

export const sdk = new SDKServer();
