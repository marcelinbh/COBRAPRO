import { createTRPCReact } from "@trpc/react-query";
import { httpLink, splitLink, type Operation } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "../../../server/routers";

// Base88 instala links em main.tsx: interceptar APENAS esta nova query aqui.
// main/readOnlyTransport/FIFO71 e defaults globais de autenticação ficam intactos.
export function isParcelasCobertura90Query(op: Pick<Operation, "type" | "path">): boolean {
  return op.type === "query" && op.path === "parcelas.listCobertura90";
}
const original = createTRPCReact<AppRouter>();
export const trpc: typeof original = new Proxy(original, {
  get(target, property, receiver) {
    if (property !== "createClient") return Reflect.get(target, property, receiver);
    return (options: Parameters<typeof original.createClient>[0]) => original.createClient({
      ...options,
      links: [splitLink({
        condition: isParcelasCobertura90Query,
        true: httpLink({
          url: "/api/trpc", transformer: superjson,
          fetch(input, init) {
            return globalThis.fetch(input, { ...(init ?? {}), credentials: "include" });
          },
        }),
        false: options.links,
      })],
    });
  },
});
