import { availabilityRead71Paths } from "./availabilityRead71";
import type { Operation } from "@trpc/client";

// Isolar somente estas leituras; mutations e demais queries mantêm batching.
const isolatedReadOnlyPaths = new Set([
  "auth.me",
  "dashboard.carteiraSegura108",
  "dashboard.perfilSegura108",
  "contratos.listComParcelas",
  "contratos.listLeituraSegura",
  "contratos.obterDetalhes",
  "contratos.historico",
  "contratos.historicoSessao",
  "contratos.documento123",
  "recebimentosLegados.comprovante",
  "emprestimosMultimodal.comprovante35",
  "emprestimosMultimodal.descobrirComprovantes35",
  ...availabilityRead71Paths,
]);

export function shouldIsolateReadOnlyQuery(
  op: Pick<Operation, "type" | "path">,
): boolean {
  return op.type === "query" && isolatedReadOnlyPaths.has(op.path);
}
