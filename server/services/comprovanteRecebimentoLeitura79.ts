import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { obterProvaPagamento } from "./notificacoes.operational.safe";

const id79 = z.number().int().positive().max(2147483647);
const referenciaCampos79 = {
  familia: z.enum(["prospectivo", "legado"]),
  operationId: z.string().uuid(),
  contratoId: id79,
  parcelaId: id79,
  clienteId: id79,
  ownerId: id79,
  sessionScope: z.string().regex(/^[a-f0-9]{64}$/),
};
export const comprovanteEntrada79 = z.object(referenciaCampos79).strict();
type ReferenciaComprovante79 = z.infer<typeof comprovanteEntrada79>;

// DATE civil: sem converter a literal para timestamp ou aplicar fuso horário.
function dataCivil79(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ano = Number(value.slice(0, 4));
  const mes = Number(value.slice(5, 7));
  const dia = Number(value.slice(8, 10));
  if (ano < 1 || ano > 9999 || mes < 1 || mes > 12 || dia < 1) return false;
  const bissexto = ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
  const dias = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return dia <= dias[mes - 1]!;
}
const valor79 = z.string().regex(/^(0|[1-9][0-9]{0,12})\.[0-9]{2}$/).refine(value => value !== "0.00");
const dataPagamento79 = z.string().refine(dataCivil79);
// Campos extras da resposta não participam da identidade nem do recibo.
const prova79 = z.object({
  parcelaId: id79,
  contratoId: id79,
  clienteId: id79,
  valor: valor79,
  dataPagamento: dataPagamento79,
});
export const comprovanteResultado79 = z.discriminatedUnion("status", [
  z.object({
    version: z.literal("comprovante_recebimento_v1"),
    status: z.literal("comprovado"),
    ...referenciaCampos79,
    valorRecebido: valor79,
    dataPagamento: dataPagamento79,
  }).strict(),
  z.object({
    version: z.literal("comprovante_recebimento_v1"),
    status: z.literal("sem_prova"),
    ...referenciaCampos79,
  }).strict(),
]);

type FonteComprovante79 = "ciclo_operacoes" | "legados_operacoes";
type ArgumentosProva79 = {
  readonly p_user_id: number;
  readonly p_fonte: FonteComprovante79;
  readonly p_operacao_id: string;
};
/** Superfície mínima de leitura; nenhum método REST, financeiro ou de storage. */
export interface ClienteComprovante79 {
  readonly rpc: (nome: "legados_prova_pagamento", args: ArgumentosProva79) => PromiseLike<unknown>;
}
function objeto79(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function propria79(value: object, chave: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, chave);
}

export async function lerComprovanteRecebimento79(
  client: ClienteComprovante79,
  ownerReal: number,
  scopeReal: string,
  input: ReferenciaComprovante79
): Promise<z.infer<typeof comprovanteResultado79>> {
  const fonte: FonteComprovante79 = input.familia === "prospectivo" ? "ciclo_operacoes" : "legados_operacoes";
  const identidade = {
    ownerId: ownerReal,
    sessionScope: scopeReal,
    familia: input.familia,
    operationId: input.operationId,
    contratoId: input.contratoId,
    parcelaId: input.parcelaId,
    clienteId: input.clienteId,
  };
  let consultado = false;
  let ausenciaExplicita = false;
  const leitor: ClienteComprovante79 = {
    rpc: async (nome, args) => {
      if (
        consultado || nome !== "legados_prova_pagamento" || !objeto79(args) ||
        Object.keys(args).length !== 3 ||
        !propria79(args, "p_user_id") || !propria79(args, "p_fonte") || !propria79(args, "p_operacao_id") ||
        args.p_user_id !== ownerReal || args.p_fonte !== fonte || args.p_operacao_id !== input.operationId
      ) throw new Error("PROVA_PAGAMENTO_INDISPONIVEL");
      consultado = true;
      // Observa a MESMA chamada feita pelo helper, preservando nome e args.
      const envelope = await client.rpc(nome, args);
      if (
        !objeto79(envelope) ||
        !propria79(envelope, "data") || !propria79(envelope, "error") || !propria79(envelope, "status") ||
        envelope.error !== null || typeof envelope.status !== "number" || envelope.status !== 200
      ) throw new Error("PROVA_PAGAMENTO_INDISPONIVEL");
      if (envelope.data === null) {
        ausenciaExplicita = true;
      } else {
        if (
          !objeto79(envelope.data) ||
          !["parcelaId", "contratoId", "clienteId", "valor", "dataPagamento"].every(chave => propria79(envelope.data as object, chave))
        ) throw new Error("PROVA_PAGAMENTO_INDISPONIVEL");
        prova79.parse(envelope.data);
      }
      // Não completar envelope missing nem reduzir data antes do leitor estável.
      return envelope;
    },
  };
  try {
    // Cast local de compatibilidade: o helper estável usa somente esta RPC.
    const prova = await obterProvaPagamento(
      leitor as unknown as Parameters<typeof obterProvaPagamento>[0],
      ownerReal,
      fonte,
      input.operationId
    );
    if (!consultado) throw new Error("PROVA_PAGAMENTO_INDISPONIVEL");
    if (prova === null) {
      if (!ausenciaExplicita) throw new Error("PROVA_PAGAMENTO_INDISPONIVEL");
      return comprovanteResultado79.parse({
        version: "comprovante_recebimento_v1", status: "sem_prova", ...identidade,
      });
    }
    const validada = prova79.parse(prova);
    if (
      ausenciaExplicita || validada.contratoId !== input.contratoId ||
      validada.parcelaId !== input.parcelaId || validada.clienteId !== input.clienteId
    ) throw new Error("PROVA_PAGAMENTO_INDISPONIVEL");
    return comprovanteResultado79.parse({
      version: "comprovante_recebimento_v1", status: "comprovado", ...identidade,
      valorRecebido: validada.valor, dataPagamento: validada.dataPagamento,
    });
  } catch {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Prova de recebimento indisponível ou inválida; nenhum comprovante foi confirmado." });
  }
}
