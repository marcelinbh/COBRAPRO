import type { User } from "../../drizzle/schema";

type PublicAuthUser84<T extends User | null | undefined> =
  T extends User ? Omit<T, "passwordHash"> : T;

/** Omit only the known credential at the public response boundary, not in ctx.user. */
export function publicAuthUser84<T extends User | null | undefined>(
  user: T,
): PublicAuthUser84<T> {
  if (user == null) return user as PublicAuthUser84<T>;
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser as PublicAuthUser84<T>;
}
