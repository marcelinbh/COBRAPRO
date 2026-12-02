import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { AuthUnavailableError } from "../services/authUnavailable";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  authUnavailable?: true;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;
  let authUnavailable: true | undefined;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
    if (error instanceof AuthUnavailableError) authUnavailable = true;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    ...(authUnavailable ? { authUnavailable } : {}),
  };
}
