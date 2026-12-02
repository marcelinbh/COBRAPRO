import dns from "dns";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';
import { AuthUnavailableError } from './services/authUnavailable';

// Force IPv4 DNS resolution to avoid IPv6 connectivity issues
dns.setDefaultResultOrder("ipv4first");

// ─── Custom fetch using undici with public DNS resolver ───────────────────────
// Some hosting environments (e.g., DigitalOcean App Platform ATL1) block DNS
// resolution for *.supabase.co. We use undici with a custom DNS lookup that
// queries Google/Cloudflare DNS (8.8.8.8, 1.1.1.1) directly.
let _customFetch: typeof fetch | null = null;

async function getCustomFetch(): Promise<typeof fetch> {
  if (_customFetch) return _customFetch;
  
  try {
    const { fetch: undiciFetch, Agent } = await import('undici');
    const dnsResolver = new dns.Resolver();
    dnsResolver.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
    
    // Cache for resolved IPs to avoid repeated DNS lookups
    const dnsCache = new Map<string, { address: string; expires: number }>();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const agent = new Agent({
      connect: {
        lookup: (hostname: string, _options: unknown, callback: (...args: any[]) => void) => {
          const cached = dnsCache.get(hostname);
          if (cached && cached.expires > Date.now()) {
            return callback(null, [{ address: cached.address, family: 4 }]);
          }
          dnsResolver.resolve4(hostname, (err, addresses) => {
            if (err) {
              // Fallback to system DNS
              return callback(err);
            }
            const address = addresses[0];
            dnsCache.set(hostname, { address, expires: Date.now() + 60000 }); // Cache for 1 minute
            callback(null, [{ address, family: 4 }]);
          });
        }
      }
    });
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    _customFetch = (url: any, init?: any): Promise<Response> => {
      return undiciFetch(url, { ...init, dispatcher: agent }) as unknown as Promise<Response>;
    };
    console.log('[Database] Custom fetch with public DNS resolver initialized');
  } catch (e) {
    // Fallback to native fetch if undici is not available
    console.log('[Database] undici not available, using native fetch');
    _customFetch = fetch;
  }
  
  return _customFetch!;
}

let _db: ReturnType<typeof drizzle> | null = null;
let _client: ReturnType<typeof postgres> | null = null;
let _supabase: SupabaseClient | null = null;
let _dbInitialized = false;
let _supabaseInitialization: Promise<SupabaseClient | null> | null = null;
let _supabaseInitialized = false;

// Supabase JS client (connects via HTTPS REST with custom DNS resolver)
export async function getSupabaseClientAsync(): Promise<SupabaseClient | null> {
  if (_supabase) return _supabase;
  if (_supabaseInitialized) return null;
  if (_supabaseInitialization) return _supabaseInitialization;

  // Todos aguardam o mesmo trabalho: 100 ms não eram prova de indisponibilidade.
  _supabaseInitialization = (async () => {
    const url = ENV.supabaseUrl || process.env.SUPABASE_URL;
    const key = ENV.supabaseServiceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && key) {
      const customFetch = await getCustomFetch();
      _supabase = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { fetch: customFetch },
      });
      console.log("[Database] Supabase REST client initialized with custom DNS fetch");
    }
    _supabaseInitialized = true;
    return _supabase;
  })();
  try {
    return await _supabaseInitialization;
  } finally {
    // Exceção transitória permite retry; não mantém um estado initializing preso.
    _supabaseInitialization = null;
  }
}

// Synchronous version for backward compatibility (returns cached client or null)
export function getSupabaseClient(): SupabaseClient | null {
  return _supabase;
}

// Use PostgreSQL direct connection (DATABASE_URL) as primary database.
// Falls back to Supabase REST API if DATABASE_URL is not available or unreachable.
// NOTE: Direct PostgreSQL connection is disabled because Drizzle schema uses camelCase
// column names (e.g., openId) but Supabase PostgreSQL uses snake_case (e.g., open_id).
// All queries use the Supabase REST API via getSupabaseClientAsync() instead.
export async function getDb(): Promise<ReturnType<typeof drizzle> | null> {
  // Direct PostgreSQL connection disabled: Drizzle schema uses camelCase column names
  // (e.g., openId, contaCaixaId) but Supabase PostgreSQL uses snake_case (open_id, conta_caixa_id).
  // All queries use the Supabase REST API via getSupabaseClientAsync() instead.
  return null;
}

// Reset connection state (useful for reconnect after errors)
export function resetDb() {
  _dbInitialized = false;
  _db = null;
  try { _client?.end(); } catch (_) {}
  _client = null;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();

  if (db) {
    try {
      const values: InsertUser = { openId: user.openId };
      const updateSet: Record<string, unknown> = {};
      const textFields = ["name", "email", "loginMethod"] as const;
      type TextField = (typeof textFields)[number];
      const assignNullable = (field: TextField) => {
        const value = user[field];
        if (value === undefined) return;
        values[field] = value;
        updateSet[field] = value;
      };
      textFields.forEach(assignNullable);
      if (user.role !== undefined) {
        values.role = user.role;
        updateSet.role = user.role;
      }
      updateSet.updatedAt = new Date();
      await db.insert(users).values(values).onConflictDoUpdate({
        target: users.openId,
        set: updateSet,
      });
      return;
    } catch (err) {
      console.error('[Database] Drizzle upsertUser failed, trying REST:', (err as Error).message);
    }
  }

  // Fallback to Supabase REST
  const supabase = await getSupabaseClientAsync();
  if (!supabase) throw new Error("No database connection available");

  const { error } = await supabase.from('users').upsert({
    openId: user.openId,
    name: user.name,
    email: user.email,
    loginMethod: user.loginMethod,
    role: user.role,
    updatedAt: new Date().toISOString(),
  }, { onConflict: 'openId' });

  if (error) throw new Error(`Supabase upsertUser failed: ${error.message}`);
}

export async function findUserByEmail(email: string) {
  const db = await getDb();

  if (db) {
    try {
      const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
      return result[0] || null;
    } catch (err) {
      console.error('[Auth] Drizzle findUserByEmail failed, trying REST:', (err as Error).message);
      console.error('[Auth] Full error:', JSON.stringify(err, Object.getOwnPropertyNames(err)));
    }
  }

  // Fallback to Supabase REST
  const supabase = await getSupabaseClientAsync();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .limit(1);

  console.log(`[Auth] Supabase findUserByEmail - data: ${data ? 'found' : 'null'} error: ${error ? error.message || JSON.stringify(error) : 'none'}`);
  if (error) return null;
  return data?.[0] || null;
}

// Alias for backward compatibility with sdk.ts
export const getUserByOpenId = findUserByOpenId;

/** Auth-only opt-in: successful empty lookup is null; any unreadable source rejects. */
export async function getUserByOpenIdForAuth(openId: string) {
  try {
    return await lookupUserByOpenId(openId, true);
  } catch {
    throw new AuthUnavailableError();
  }
}

export async function findUserByOpenId(openId: string) {
  return lookupUserByOpenId(openId, false);
}

async function lookupUserByOpenId(openId: string, strictAuth: boolean) {
  const db = await getDb();

  if (db) {
    try {
      const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
      return result[0] || null;
    } catch (err) {
      if (strictAuth) throw new AuthUnavailableError();
      console.error('[Database] Drizzle findUserByOpenId failed:', (err as Error).message);
    }
  }

  const supabase = await getSupabaseClientAsync();
  if (!supabase) {
    if (strictAuth) throw new AuthUnavailableError();
    return null;
  }

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('openId', openId)
    .limit(1);

  if (strictAuth && (error || !Array.isArray(data) || data.length > 1
    || (data.length === 1 && (!data[0] || typeof data[0] !== 'object' || Array.isArray(data[0]))))) {
    throw new AuthUnavailableError();
  }
  if (error) return null;
  return data?.[0] || null;
}

export async function updateUserLastSignedIn(openId: string): Promise<void> {
  const db = await getDb();

  if (db) {
    try {
      await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.openId, openId));
      return;
    } catch (err) {
      console.error('[Database] Drizzle updateUserLastSignedIn failed:', (err as Error).message);
    }
  }

  const supabase = await getSupabaseClientAsync();
  if (!supabase) return;

  await supabase.from('users').update({ lastSignedIn: new Date().toISOString() }).eq('openId', openId);
}

export async function findUserById(id: number) {
  const db = await getDb();

  if (db) {
    try {
      const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
      return result[0] || null;
    } catch (err) {
      console.error('[Database] Drizzle findUserById failed:', (err as Error).message);
    }
  }

  const supabase = await getSupabaseClientAsync();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .limit(1);

  if (error) return null;
  return data?.[0] || null;
}

export async function getUserCount(): Promise<number> {
  const db = await getDb();

  if (db) {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users);
      return Number(result[0]?.count || 0);
    } catch (err) {
      console.error('[Database] Drizzle getUserCount failed:', (err as Error).message);
    }
  }

  const supabase = await getSupabaseClientAsync();
  if (!supabase) return 0;

  const { count, error } = await supabase.from('users').select('*', { count: 'exact', head: true });
  if (error) return 0;
  return count || 0;
}
