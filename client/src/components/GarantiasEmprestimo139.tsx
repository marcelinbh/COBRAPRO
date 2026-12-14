import { useEffect, useId, useRef, useState } from "react";
import { hashKey } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  MAX_GARANTIAS139,
  consultaGarantias139Schema,
  estadoGarantias139Schema,
  moedaGarantia139,
  salvarGarantias139Schema,
  type EstadoGarantias139,
} from "../../../shared/garantias139";
import {
  GarantiasCampos139,
  garantiasParaRascunhos139,
  novoRascunhoGarantia139,
  rascunhosParaGarantias139,
  type RascunhoGarantia139,
} from "./GarantiasCampos139";

export type GarantiasEmprestimo139Props = { ownerId: number; sessionScope: string; contratoId: number };
type Pedido139 = ReturnType<typeof salvarGarantias139Schema.parse>;
type Vida139 = { ativa: boolean };
type Token139 = { identidade: string; nonce: number; vida: Vida139 };
type Pendente139 = { pedido: Pedido139; conflito: boolean };
type Tela139 = {
  token: Token139;
  estado: EstadoGarantias139 | null;
  rascunho: RascunhoGarantia139[] | null;
  versaoBase: number | null;
  pendente: Pendente139 | null;
  ocupada: boolean;
  erros: boolean;
  mensagem: string;
  alerta: boolean;
};
let nonce139 = 0;
const NAO_CONFIRMADO139 = "O salvamento não foi confirmado. Isso não comprova falha definitiva nem desfaz o pedido. Seu rascunho e o mesmo pedido foram mantidos; tente novamente manualmente. Não feche este painel se precisar repetir: o pedido fica apenas na memória desta montagem.";
const CONFLITO139 = "As garantias foram alteradas em outra edição. Releia explicitamente antes de salvar. Seu rascunho foi mantido; confira a versão atual, sem sobrescrita automática.";

/** Também valida o conteúdo exato e a versão da confirmação de um pedido. */
export function validarEstadoGarantias139(
  value: unknown,
  identidade: Pick<GarantiasEmprestimo139Props, "ownerId" | "contratoId">,
  confirmado?: Pick<EstadoGarantias139, "versao" | "garantias">,
): EstadoGarantias139 {
  const estado = estadoGarantias139Schema.parse(value);
  if (estado.ownerId !== identidade.ownerId || estado.contratoId !== identidade.contratoId) {
    throw new Error("A resposta não pertence a esta empresa e empréstimo.");
  }
  if (confirmado && (estado.versao !== confirmado.versao || hashKey(estado.garantias) !== hashKey(confirmado.garantias))) {
    throw new Error("A resposta não confirma a versão e as garantias deste pedido.");
  }
  return estado;
}

function telaInicial139(token: Token139): Tela139 {
  return { token, estado: null, rascunho: null, versaoBase: null, pendente: null, ocupada: false, erros: false, mensagem: "", alerta: false };
}

/** Limita a espera da interface, não cancela a execução nem prova rollback. */
async function aguardar139<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([promise, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Resultado ainda não confirmado.")), 30_000);
    })]);
  } finally { if (timer !== undefined) clearTimeout(timer); }
}

function conflito139(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const rpc = error as { data?: { code?: unknown }; code?: unknown };
  return rpc.data?.code === "CONFLICT" || rpc.code === "CONFLICT";
}

export function GarantiasEmprestimo139(props: GarantiasEmprestimo139Props) {
  const { ownerId, sessionScope, contratoId } = props;
  const id = useId();
  const identidade = hashKey([ownerId, sessionScope, contratoId]);
  // Revoga durante o render, não somente após o efeito: A→B→A cria três objetos distintos.
  const atual = useRef<Token139 | null>(null);
  if (!atual.current || atual.current.identidade !== identidade) {
    if (atual.current) atual.current.vida.ativa = false;
    atual.current = { identidade, nonce: ++nonce139, vida: { ativa: true } };
  }
  const token = atual.current;
  const [guardada, setTela] = useState<Tela139>(() => telaInicial139(token));
  const tela = guardada.token === token ? guardada : telaInicial139(token);
  const live = useRef(tela); live.current = tela;
  const mutex = useRef<{ token: Token139; ocupada: boolean }>({ token, ocupada: false });
  if (mutex.current.token !== token) mutex.current = { token, ocupada: false };
  const input = { ownerId, sessionScope, contratoId };
  const identidadeValida = consultaGarantias139Schema.safeParse(input).success;
  const options = {
    enabled: identidadeValida,
    retry: false as const,
    staleTime: 0,
    gcTime: 0,
    initialData: undefined,
    placeholderData: undefined,
    refetchOnMount: "always" as const,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryKeyHashFn: (key: readonly unknown[]) => hashKey(["garantias139-privado", token.nonce, ownerId, sessionScope, contratoId, key]),
    trpc: { abortOnUnmount: true },
  };
  const query = trpc.garantias139.estado.useQuery(input, options);
  const mutation = trpc.garantias139.salvar.useMutation({ retry: false, gcTime: 0 });
  const utils = trpc.useUtils();

  const corrente = (vida = token.vida) => atual.current === token && token.vida === vida && vida.ativa;
  function atualizar(patch: Partial<Tela139>, vida = token.vida) {
    if (!corrente(vida)) return;
    const next = { ...live.current, ...patch, token };
    live.current = next; setTela(next);
  }
  function lerEstado(raw: unknown) {
    const estado = validarEstadoGarantias139(raw, input);
    const anterior = live.current.estado;
    if (anterior && (estado.versao < anterior.versao ||
      (estado.versao === anterior.versao && hashKey(estado.garantias) !== hashKey(anterior.garantias)))) {
      throw new Error("A leitura retornou uma versão inconsistente.");
    }
    return estado;
  }
  useEffect(() => {
    // Cada setup tem vida própria, inclusive no replay de efeitos do StrictMode.
    const vida = { ativa: true }; token.vida = vida;
    return () => { vida.ativa = false; };
  }, [token]);
  useEffect(() => {
    if (!identidadeValida || query.isError || query.data === undefined || !corrente()) return;
    try { atualizar({ estado: lerEstado(query.data) }); }
    catch { atualizar({ mensagem: "Não foi possível validar a leitura das garantias. Releia para conferir; não há confirmação de lista vazia.", alerta: true }); }
    // Leitura nunca altera rascunho, pedido retido ou versão base de uma edição.
  }, [token, identidadeValida, query.data, query.isError]);

  function editar(adicionar = false) {
    if (!identidadeValida || !corrente() || mutex.current.ocupada || !live.current.estado || live.current.pendente) return;
    const estado = live.current.estado;
    const draft = garantiasParaRascunhos139(estado.garantias);
    if (adicionar && draft.length < MAX_GARANTIAS139) draft.push(novoRascunhoGarantia139());
    atualizar({ rascunho: draft, versaoBase: estado.versao, erros: false, mensagem: "", alerta: false });
  }
  function cancelar() {
    if (!corrente() || mutex.current.ocupada || live.current.pendente) return;
    atualizar({ rascunho: null, versaoBase: null, erros: false, mensagem: "Edição cancelada, sem enviar alterações.", alerta: false });
  }
  async function reler() {
    if (!identidadeValida || !corrente() || mutex.current.ocupada) return;
    const lock = mutex.current; lock.ocupada = true;
    const vida = token.vida;
    atualizar({ ocupada: true, mensagem: "", alerta: false }, vida);
    try {
      const resposta = await aguardar139(query.refetch());
      if (!corrente(vida)) return;
      if (resposta.isError || resposta.data === undefined) throw new Error("Leitura indisponível.");
      const estado = lerEstado(resposta.data);
      const teveConflito = live.current.pendente?.conflito === true;
      atualizar({ estado, ...(teveConflito ? { pendente: null, versaoBase: estado.versao } : {}),
        mensagem: teveConflito ? "Versão atual relida. Confira seu rascunho mantido e só então salve novamente." : "Garantias relidas. Esta leitura não confirma nem cancela um pedido de salvamento pendente.", alerta: false }, vida);
    } catch {
      atualizar({ mensagem: "Não foi possível confirmar a releitura. Rascunho e pedido foram mantidos; tente reler novamente.", alerta: true }, vida);
    } finally {
      lock.ocupada = false;
      atualizar({ ocupada: false }, vida);
    }
  }
  async function salvar() {
    if (!identidadeValida || !corrente() || mutex.current.ocupada || live.current.rascunho === null ||
      live.current.versaoBase === null || live.current.pendente?.conflito) return;
    // Mutex adquirido antes de preparar UUID e antes do primeiro await (duplo clique).
    const lock = mutex.current; lock.ocupada = true;
    const vida = token.vida;
    atualizar({ ocupada: true, mensagem: "", alerta: false }, vida);
    let enviado = false;
    try {
      let pendente = live.current.pendente;
      if (!pendente) {
        const garantias = rascunhosParaGarantias139(live.current.rascunho!);
        // UUID nasce somente neste clique, uma vez por pedido válido, sem persistência de PII.
        const pedido = salvarGarantias139Schema.parse({ ...input, chave: crypto.randomUUID(),
          versaoEsperada: live.current.versaoBase, garantias });
        pendente = { pedido, conflito: false };
        atualizar({ pendente }, vida);
      }
      // Autenticação/sessão frescas, sem depender de cache compartilhado ou login fabricado.
      const auth = await aguardar139(utils.client.auth.me.query());
      if (!corrente(vida)) return;
      if (!auth || auth.id !== ownerId) throw new Error("Sessão mudou.");
      const sessao = await aguardar139(utils.client.contratos.historicoSessao.query());
      if (!corrente(vida)) return;
      if (!sessao || sessao.ownerId !== ownerId || sessao.sessionScope !== sessionScope) throw new Error("Sessão mudou.");
      enviado = true;
      const result = await aguardar139(mutation.mutateAsync(pendente.pedido));
      if (!corrente(vida)) return;
      const estado = validarEstadoGarantias139(result, input, {
        versao: pendente.pedido.versaoEsperada + 1, garantias: pendente.pedido.garantias,
      });
      atualizar({ estado, rascunho: null, versaoBase: null, pendente: null, erros: false,
        mensagem: "Garantias salvas e confirmadas. O valor combinado não altera a dívida.", alerta: false }, vida);
      // Refetch somente após confirmação; não há setData no cache canônico de outra montagem.
      void query.refetch().catch(() => { /* A confirmação validada permanece na tela. */ });
    } catch (error) {
      if (!corrente(vida)) return;
      if (enviado && conflito139(error)) {
        atualizar({ pendente: live.current.pendente ? { ...live.current.pendente, conflito: true } : null,
          mensagem: CONFLITO139, alerta: true }, vida);
      } else if (!live.current.pendente) {
        atualizar({ erros: true, mensagem: error instanceof Error ? error.message : "Confira os campos antes de salvar.", alerta: true }, vida);
      } else {
        atualizar({ mensagem: enviado ? NAO_CONFIRMADO139 : "A sessão atual não pôde ser confirmada; nenhum salvamento foi enviado nesta tentativa. O mesmo pedido foi mantido para tentar novamente após confirmar sua sessão.", alerta: true }, vida);
      }
    } finally {
      lock.ocupada = false;
      atualizar({ ocupada: false }, vida);
    }
  }

  const estado = tela.estado;
  const bloqueada = tela.ocupada || !identidadeValida;
  return <section aria-labelledby={`${id}-titulo`} aria-describedby={`${id}-ajuda`} aria-busy={tela.ocupada}
    className="min-w-0 space-y-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
    <h2 id={`${id}-titulo`} className="flex items-center gap-2 text-lg font-semibold">
      <ShieldCheck aria-hidden="true" className="size-5" /> Garantias do empréstimo
    </h2>
    <p id={`${id}-ajuda`} className="text-sm text-muted-foreground">Cadastro opcional e informativo de bens. Não altera a dívida e não comprova validade jurídica de uma garantia. Sem fotos ou documentos.</p>
    {!identidadeValida && <p role="alert">Empresa, sessão ou empréstimo ainda não estão prontos. Nenhum dado será consultado ou salvo.</p>}
    {identidadeValida && !estado && <p role={query.isError ? "alert" : "status"}>
      {query.isError ? "Não foi possível consultar as garantias. Releia para tentar novamente; não há confirmação de lista vazia." : "Aguardando leitura validada das garantias."}
    </p>}
    {estado && <div className="space-y-3">
      <p className="text-xs text-muted-foreground">Última versão validada: {estado.versao}. {query.isFetching ? "Atualizando leitura…" : ""}</p>
      {query.isError && <p role="alert" className="text-sm">A atualização da leitura não foi confirmada. A última versão validada permanece abaixo.</p>}
      {estado.garantias.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma garantia cadastrada nesta versão.</p> :
        <ul className="space-y-3">{estado.garantias.map((item, index) => <li key={index} className="space-y-1 rounded-md border border-border p-3 text-sm">
          <h3 className="break-words font-medium">{index + 1}. {item.descricao}</h3>
          <p>Valor combinado: {moedaGarantia139(item.valorCombinado)}</p>
          {item.observacoes && <p className="whitespace-pre-wrap break-words"><span className="font-medium">Observações: </span>{item.observacoes}</p>}
        </li>)}</ul>}
    </div>}
    {tela.rascunho === null ? estado && <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" className="min-h-11" disabled={bloqueada} onClick={() => editar()}>Editar garantias</Button>
      <Button type="button" variant="outline" className="min-h-11" disabled={bloqueada || estado.garantias.length >= MAX_GARANTIAS139} onClick={() => editar(true)}>Adicionar garantia</Button>
    </div> : <div className="space-y-4">
      <GarantiasCampos139 value={tela.rascunho} mostrarErros={tela.erros} disabled={bloqueada || !!tela.pendente}
        onChange={value => { if (corrente() && !mutex.current.ocupada && !live.current.pendente) atualizar({ rascunho: value, erros: false, mensagem: "", alerta: false }); }} />
      {tela.pendente && <p className="text-sm text-muted-foreground">{tela.pendente.conflito ? "Pedido em conflito: releia antes de continuar." : "Pedido retido: a edição fica bloqueada até sua confirmação. Tentar novamente usa a mesma chave e conteúdo."}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="min-h-11" disabled={bloqueada || tela.pendente?.conflito === true} onClick={() => void salvar()}>
          {tela.pendente ? "Tentar novamente o mesmo pedido" : "Salvar garantias"}
        </Button>
        <Button type="button" variant="outline" className="min-h-11" disabled={bloqueada || !!tela.pendente} onClick={cancelar}>Cancelar edição</Button>
      </div>
    </div>}
    <Button type="button" variant="outline" className="min-h-11" disabled={bloqueada || query.isFetching} onClick={() => void reler()}>Reler garantias</Button>
    {tela.ocupada && <p role="status" className="text-sm">Ação em andamento. Aguarde; a demora não confirma falha ou cancelamento.</p>}
    {tela.mensagem && <p role={tela.alerta ? "alert" : "status"} aria-live="polite" className="break-words text-sm">{tela.mensagem}</p>}
  </section>;
}
