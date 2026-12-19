import { timingSafeEqual } from "node:crypto";
import { Router, Request, Response } from "express";
import { getSupabaseClientAsync } from "./db";
import { ENV } from "./_core/env";
import { persistirHistoricoWhatsApp } from "./services/notificacoes.operational.safe";
import { readDataGeneration131 } from "./services/dataGeneration131";
import { readRetiredEvolution131, retiredEvolutionHash131 } from "./services/retiredEvolution131";
import { reciboEnvioTexto153, RpcAusente153, type Client153 } from "./services/leadsEvolution153";

type StatusHistoricoEvolution = "aceito_evolution" | "entregue" | "lido";
type RegistroDesconhecido = Record<string, unknown>;

const NOMES_EVENTOS_CANONICOS = new Map([
  ["MESSAGES_UPDATE", "MESSAGES_UPDATE"],
  ["messages.update", "MESSAGES_UPDATE"],
  ["CONNECTION_UPDATE", "CONNECTION_UPDATE"],
  ["connection.update", "CONNECTION_UPDATE"],
]);
const EVENTOS_ACEITOS = new Set(["MESSAGES_UPDATE", "CONNECTION_UPDATE"]);
const MAX_ATUALIZACOES_POR_EVENTO = 50;
const MAX_ID_MENSAGEM = 256;
const MAX_ESTADO_CONEXAO = 64;

/** Eventos recebidos da Evolution API. A instância user-{id} é a fronteira de
 * isolamento: nunca aceitamos um evento sem conseguir associá-lo ao assinante. */
function userIdDaInstancia(instancia: unknown): number | null {
  const match =
    typeof instancia === "string" ? /^user-([1-9]\d*)$/.exec(instancia) : null;
  const userId = match ? Number(match[1]) : NaN;
  return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}

function ehRegistro(valor: unknown): valor is RegistroDesconhecido {
  return Boolean(valor) && typeof valor === "object" && !Array.isArray(valor);
}

export function statusHistoricoEvolution(
  valor: unknown
): StatusHistoricoEvolution | null {
  if (typeof valor !== "string" && typeof valor !== "number") return null;
  const status = String(valor ?? "")
    .trim()
    .toUpperCase();
  if (["READ", "READ_ACK", "PLAYED", "PLAYED_ACK", "4", "5"].includes(status))
    return "lido";
  if (["DELIVERY_ACK", "DELIVERED", "3"].includes(status)) return "entregue";
  if (["SERVER_ACK", "SENT", "2"].includes(status)) return "aceito_evolution";
  return null;
}

const ORDEM_STATUS: Record<StatusHistoricoEvolution, number> = {
  aceito_evolution: 1,
  entregue: 2,
  lido: 3,
};

// "enviado" é o status histórico já gravado pelo worker após a Evolution
// aceitar a requisição. Para recibos, ele tem a mesma posição de aceite.
const ORDEM_STATUS_EXISTENTE: Record<string, number> = {
  ...ORDEM_STATUS,
  enviado: ORDEM_STATUS.aceito_evolution,
};

/** Um callback atrasado nunca pode reduzir o status já exibido ao usuário. */
export function deveAvancarStatusHistorico(
  atual: unknown,
  proximo: StatusHistoricoEvolution
): boolean {
  const ordemAtual =
    typeof atual === "string" ? (ORDEM_STATUS_EXISTENTE[atual] ?? 0) : 0;
  return ORDEM_STATUS[proximo] > ordemAtual;
}

function extrairAtualizacoes(
  data: RegistroDesconhecido
): RegistroDesconhecido[] {
  const candidatas = Array.isArray(data.updates)
    ? data.updates
    : (data.key || data.keyId) && (data.update || data.status !== undefined)
      ? [data]
      : [];
  return candidatas.filter(ehRegistro).slice(0, MAX_ATUALIZACOES_POR_EVENTO);
}

function atualizacaoRastreavel(
  update: RegistroDesconhecido
): { messageId: string; status: StatusHistoricoEvolution } | null {
  const key = ehRegistro(update.key) ? update.key : null;
  const updateData = ehRegistro(update.update) ? update.update : update;
  // Evolution 1.8.6 envia { keyId, status } plano. Não inventar key/fromMe
  // nem permitir dois IDs diferentes no mesmo recibo autenticado.
  const nestedId = typeof key?.id === "string" ? key.id.trim() : "";
  const flatId = typeof update.keyId === "string" ? update.keyId.trim() : "";
  if (key?.id !== undefined && !nestedId) return null;
  if (update.keyId !== undefined && !flatId) return null;
  if (nestedId && flatId && nestedId !== flatId) return null;
  const messageId = nestedId || flatId;
  const status = statusHistoricoEvolution(updateData.status ?? update.status);
  if (updateData !== update && update.status !== undefined &&
      statusHistoricoEvolution(update.status) !== status) return null;
  // A Evolution pode omitir fromMe em algumas versões. Se vier explicitamente
  // como false, o evento é de uma mensagem recebida e não pertence à nossa outbox.
  if (
    key?.fromMe === false ||
    update.fromMe === false ||
    !messageId ||
    messageId.length > MAX_ID_MENSAGEM ||
    !status
  )
    return null;
  return { messageId, status };
}

/** Minimiza retenção: não grava corpo de mensagem, telefone/JID, mídia ou metadados do provedor. */
export function resumirEventoWebhook(
  event: string,
  instancia: string,
  userId: number,
  data: RegistroDesconhecido
): Record<string, unknown> {
  if (event === "MESSAGES_UPDATE") {
    return {
      event,
      instance: instancia,
      userId,
      updates: extrairAtualizacoes(data)
        .map(atualizacaoRastreavel)
        .filter(Boolean),
    };
  }
  const instanceData = ehRegistro(data.instance) ? data.instance : {};
  const state =
    String(instanceData.state ?? data.state ?? "unknown")
      .trim()
      .slice(0, MAX_ESTADO_CONEXAO) || "unknown";
  return { event, instance: instancia, userId, state };
}

export function validarTokenWebhook(
  configuredToken: string,
  receivedToken: unknown
): "ok" | "ausente" | "invalido" {
  if (!configuredToken) return "ausente";
  if (typeof receivedToken !== "string") return "invalido";
  const esperado = Buffer.from(configuredToken);
  const recebido = Buffer.from(receivedToken);
  if (esperado.length !== recebido.length) return "invalido";
  return timingSafeEqual(esperado, recebido) ? "ok" : "invalido";
}

/**
 * Novas instâncias Evolution recebem o segredo no header customizado.
 * A query string é aceita apenas enquanto instâncias antigas são
 * reconfiguradas; o header sempre vence para impedir ambiguidade.
 */
export function tokenDoWebhookEvolution(
  headerToken: unknown,
  queryToken: unknown,
  allowLegacyQuery = false
): string | undefined {
  if (headerToken !== undefined)
    return typeof headerToken === "string" && headerToken.trim() ? headerToken : undefined;
  return allowLegacyQuery && typeof queryToken === "string" && queryToken.trim()
    ? queryToken
    : undefined;
}

export function registerWebhookRoutes(app: Router) {
  app.post("/api/webhook/evolution", async (req: Request, res: Response) => {
    const configuredToken = ENV.evolutionWebhookToken;
    const headerToken = req.header("x-cobrapro-webhook-token");
    const receivedToken = tokenDoWebhookEvolution(
      headerToken,
      req.query.token,
      ENV.evolutionWebhookAllowLegacyQuery
    );
    const tokenStatus = validarTokenWebhook(configuredToken, receivedToken);
    // A chave de serviço do Supabase não pode receber eventos sem um segredo
    // configurado. Falhar fechado previne alteração de estado de outra empresa.
    if (tokenStatus === "ausente") {
      console.error(
        "[Webhook Evolution] Token de autenticação não configurado; evento recusado."
      );
      return res
        .status(503)
        .json({
          received: false,
          error: "Webhook temporariamente indisponível",
        });
    }
    if (tokenStatus === "invalido") {
      return res
        .status(401)
        .json({ received: false, error: "Webhook não autorizado" });
    }

    try {
      const processado = await processWebhookEvent(req.body);
      // Eventos fora da allowlist são reconhecidos para não gerar retry infinito,
      // porém nunca são persistidos ou autorizados a alterar estado.
      return res.status(processado ? 200 : 202).json({ received: processado });
    } catch (err) {
      // Não confirmar ao provedor um evento que não foi persistido/processado.
      // O retry da Evolution é seguro porque a atualização de status é monotônica.
      console.error(
        "[Webhook Evolution] PERSISTENCIA_EVENTO_FALHOU; solicitar retry seguro."
      );
      return res
        .status(503)
        .json({
          received: false,
          error: "Webhook temporariamente indisponível",
        });
    }
  });

  app.get("/api/webhook/evolution", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      service: "CobraPro Evolution Webhook",
      timestamp: new Date().toISOString(),
    });
  });
}

async function atualizarStatusMensagem(
  sb: NonNullable<Awaited<ReturnType<typeof getSupabaseClientAsync>>>,
  userId: number,
  providerMessageId: string,
  status: StatusHistoricoEvolution,
  generation: number
) {
  const agora = new Date().toISOString();
  const { data: outbox, error } = await sb
    .from("whatsapp_outbox")
    .select("id, user_id, tipo, parcela_id, cliente_id")
    .eq("user_id", userId)
    .eq("provider_message_id", providerMessageId);
  if (error)
    throw new Error(`Não foi possível localizar a outbox: ${error.message}`);
  if (outbox?.some(item => item.user_id !== userId || typeof item.id !== "string"))
    throw new Error("OUTBOX_RECIBO_PROPRIEDADE_DIVERGENTE");
  // Lookup legado vem ANTES da RPC153. A RPC reconfere ambas as famílias sob lock:
  // se houver colisão, deve abortar sem atualizar nenhuma delas (23505).
  // Em base anterior à migration87, manter todos os ramos legados existentes.
  let receipt153: { tratado: boolean; associado: boolean } | null = null;
  try {
    receipt153 = await reciboEnvioTexto153(sb as unknown as Client153, userId, generation, providerMessageId, status);
  } catch (cause) {
    // Falta nominal da migration é a única compatibilidade permitida para legado
    // já associado. Erro operacional/colisão jamais vira confirmação do webhook.
    if (!(outbox?.length && cause instanceof RpcAusente153)) throw cause;
  }
  if (receipt153?.associado) {
    if (outbox?.length) throw new Error("RECIBO153_COLISAO_DE_FAMILIAS");
    return;
  }
  // tratado:true/associado:false é órfão privado, NÃO consumo do recibo legado.
  // Se o recibo chegou antes de o worker persistir o provider_message_id,
  // devolvemos 5xx ao provedor para que ele o reenvie após o vínculo existir.
  if (!outbox?.length)
    throw new Error(
      "Outbox ainda não vinculada ao recibo; solicitar retry seguro"
    );
  if (outbox.some(item => item.user_id !== userId || typeof item.id !== "string"))
    throw new Error("OUTBOX_RECIBO_PROPRIEDADE_DIVERGENTE");

  for (const item of outbox ?? []) {
    const outboxId = String(item.id);
    await persistirHistoricoWhatsApp(sb, item, status);

    const { error: outboxError } = await sb
      .from("whatsapp_outbox")
      .update({ updated_at: agora })
      .eq("id", outboxId)
      .eq("user_id", userId);
    if (outboxError)
      throw new Error(
        `Não foi possível atualizar a outbox: ${outboxError.message}`
      );
  }
}

export async function processWebhookEvent(payload: unknown): Promise<boolean> {
  if (!ehRegistro(payload)) return false;
  const event =
    typeof payload.event === "string"
      ? (NOMES_EVENTOS_CANONICOS.get(payload.event.trim()) ?? "")
      : "";
  const instancia =
    typeof payload.instance === "string" ? payload.instance.trim() : "";
  const data = Array.isArray(payload.data)
    ? { updates: payload.data }
    : ehRegistro(payload.data)
      ? payload.data
      : {};
  const userId = userIdDaInstancia(instancia);
  if (!EVENTOS_ACEITOS.has(event) || !userId) {
    console.warn(
      "[Webhook Evolution] Evento ignorado: tipo ou instância não reconhecidos"
    );
    return false;
  }

  const sb = await getSupabaseClientAsync();
  if (!sb) throw new Error("Supabase indisponível");
  // Re-read after acquiring this client: the ingress read is not a writer lease.
  const generationState = await readDataGeneration131(async () => sb);
  if (generationState.maintenance) throw new Error("EVOLUTION131_EM_MANUTENCAO");
  let currentUpdates: { messageId: string; status: StatusHistoricoEvolution }[] | undefined;
  if (generationState.generation > 0) {
    // Capture only validated scalar receipts before awaiting the marker. Neither
    // caller mutation nor payload owner fields can change the authenticated owner.
    const traceable = event === "MESSAGES_UPDATE"
      ? extrairAtualizacoes(data).map(atualizacaoRastreavel)
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      : [];
    const retired = await readRetiredEvolution131(sb);
    if (event === "MESSAGES_UPDATE") {
      currentUpdates = traceable.filter(entry =>
        !retired.has(retiredEvolutionHash131(userId, entry.messageId)));
      if (traceable.length > 0 && currentUpdates.length === 0) return true;
    }
  }
  const agora = new Date().toISOString();
  const { error: eventoError } = await sb.from("whatsapp_eventos").insert({
    evento: event,
    instancia,
    // O payload completo pode carregar PII e mídia. Mantemos somente a evidência necessária.
    payload: JSON.stringify(
      currentUpdates !== undefined
        ? { event, instance: instancia, userId, updates: currentUpdates }
        : resumirEventoWebhook(event, instancia, userId, data)
    ),
    criado_em: agora,
  });
  if (eventoError)
    throw new Error(
      `Não foi possível persistir evento: ${eventoError.message}`
    );

  if (currentUpdates !== undefined) {
    for (const update of currentUpdates)
      await atualizarStatusMensagem(sb, userId, update.messageId, update.status, generationState.generation);
    return true;
  }
  if (event === "MESSAGES_UPDATE") {
    for (const update of extrairAtualizacoes(data)) {
      const rastreavel = atualizacaoRastreavel(update);
      if (rastreavel)
        await atualizarStatusMensagem(
          sb,
          userId,
          rastreavel.messageId,
          rastreavel.status,
          generationState.generation
        );
    }
    return true;
  }

  const instanceData = ehRegistro(data.instance) ? data.instance : {};
  const state =
    String(instanceData.state ?? data.state ?? "unknown")
      .trim()
      .slice(0, MAX_ESTADO_CONEXAO) || "unknown";
  const { error } = await sb
    .from("configuracoes")
    .upsert(
      { chave: "evolution_connection_state", valor: state, user_id: userId },
      { onConflict: "chave,user_id" }
    );
  if (error)
    throw new Error(`Não foi possível salvar conexão: ${error.message}`);
  return true;
}
