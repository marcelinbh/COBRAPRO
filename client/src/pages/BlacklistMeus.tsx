import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getQueryKey } from "@trpc/react-query";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft, ShieldAlert, Plus, Trash2, Edit, AlertTriangle,
  CheckCircle, Clock, User, MapPin, DollarSign, Calendar, Building2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ObservacaoDisponibilidade109 } from "@/components/ObservacaoDisponibilidade109";

const TIPO_DIVIDA_LABELS: Record<string, string> = {
  emprestimo: "Empréstimo",
  servico: "Serviço",
  produto: "Produto",
  aluguel: "Aluguel",
  cheque: "Cheque",
  outros: "Outros",
};

const STATUS_CONFIG: Record<string, { label: string; variant: "destructive" | "secondary" | "outline"; icon: React.ElementType; color: string }> = {
  ativo: { label: "Inadimplente", variant: "destructive", icon: AlertTriangle, color: "text-red-500" },
  resolvido: { label: "Resolvido", variant: "secondary", icon: CheckCircle, color: "text-green-500" },
  em_negociacao: { label: "Em Negociação", variant: "outline", icon: Clock, color: "text-orange-500" },
};

function cpfMask(v: string) {
  const d = v.replace(/\D/g, "");
  if (d.length <= 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
}

function formatCurrency(v: string | null) {
  if (!v) return null;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(parseFloat(v));
}

// Estado exclusivo desta remoção, fora do mount da rota e somente neste JS.
// Não é journal financeiro, storage, autenticação ou deduplicação no backend.
type ContextoFoto89 = {
  sessao: string | null;
  pares: Map<string, "pendente" | "incerta">;
  conferindo: boolean;
  exigeLeitura: boolean;
};
type RegistroFoto89 = {
  atual: ContextoFoto89;
  avisar: () => void;
  subscribe: (listener: () => void) => () => void;
  snapshot: () => number;
};
const registrosFoto89 = new WeakMap<QueryClient, RegistroFoto89>();

function sessaoFoto89(client: QueryClient) {
  const estado = client.getQueryState<{ id: number; lastSignedIn?: Date | null }>(
    getQueryKey(trpc.auth.me, undefined, "query"),
  );
  if (estado?.status !== "success" || !estado.data || !Number.isSafeInteger(estado.data.id) || estado.data.id <= 0) return null;
  // Identidade pública observável, nunca cookie/token. Null/erro/clear também muda o contexto.
  return JSON.stringify([estado.data.id, estado.data.lastSignedIn ?? null]);
}

function registroFoto89(client: QueryClient): RegistroFoto89 {
  const existente = registrosFoto89.get(client);
  if (existente) return existente;
  let revisao = 0;
  const ouvintes = new Set<() => void>();
  const paresPorSessao = new Map<string, ContextoFoto89["pares"]>();
  const novo = (sessao: string | null, exigeLeitura: boolean): ContextoFoto89 => {
    const pares = sessao === null ? new Map<string, "pendente" | "incerta">()
      : paresPorSessao.get(sessao) ?? new Map<string, "pendente" | "incerta">();
    if (sessao !== null) paresPorSessao.set(sessao, pares);
    return { sessao, pares, conferindo: false, exigeLeitura };
  };
  const registro: RegistroFoto89 = {
    atual: novo(sessaoFoto89(client), false),
    avisar: () => { revisao++; ouvintes.forEach(listener => listener()); },
    subscribe: listener => { ouvintes.add(listener); return () => { ouvintes.delete(listener); }; },
    snapshot: () => revisao,
  };
  registrosFoto89.set(client, registro);
  // Observa apenas o contexto deste registry inclusive com a rota desmontada.
  // Uma nova época não reaproveita confirmação, seleção ou leitura da anterior.
  client.getQueryCache().subscribe(() => {
    const sessao = sessaoFoto89(client);
    if (sessao === registro.atual.sessao) return;
    registro.atual = novo(sessao, true);
    registro.avisar();
  });
  return registro;
}

export default function BlacklistMeus() {
  const [deletarId, setDeletarId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("todos");
  const [fotoSelecionada, setFotoSelecionada] = useState<{ blacklistId: number; fotoId: number; contexto: ContextoFoto89 } | null>(null);
  const [fotosIndisponiveis109, setFotosIndisponiveis109] = useState<string[]>([]);
  const client = useQueryClient();
  const auth = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnMount: false, refetchOnWindowFocus: false });
  const registroFotos = registroFoto89(client);
  useSyncExternalStore(registroFotos.subscribe, registroFotos.snapshot, registroFotos.snapshot);
  const contexto = registroFotos.atual;
  const montada = useRef(false);
  useEffect(() => {
    montada.current = true;
    return () => { montada.current = false; };
  }, []);
  const fotoPendente = contexto.conferindo || [...contexto.pares.values()].includes("pendente");
  const fotoIncerta = contexto.exigeLeitura || [...contexto.pares.values()].includes("incerta");
  const contextoAtual = () => montada.current && auth.isSuccess && !auth.isLoading && !auth.isError
    && registroFotos.atual === contexto
    && contexto.sessao !== null && sessaoFoto89(client) === contexto.sessao;
  const fotosBloqueadas = () => contexto.conferindo || contexto.exigeLeitura || contexto.pares.size > 0;

  const utils = trpc.useUtils();
  const listagem = trpc.blacklist.listarMeus.useQuery(undefined, { retry: false });
  const { data: registros, isLoading } = listagem;
  const deletar = trpc.blacklist.deletar.useMutation({
    onSuccess: () => {
      toast.success("Registro removido da blacklist");
      utils.blacklist.listarMeus.invalidate();
      utils.blacklist.estatisticas.invalidate();
      setDeletarId(null);
    },
    onError: (err) => {
      toast.error("Erro ao remover", { description: err.message });
      setDeletarId(null);
    },
  });

  const atualizar = trpc.blacklist.atualizar.useMutation({
    onSuccess: () => {
      toast.success("Status atualizado");
      utils.blacklist.listarMeus.invalidate();
    },
    onError: (err) => toast.error("Erro", { description: err.message }),
  });

  // listarMeus fornece somente registros próprios; o backend revalida sessão,
  // entitlement e vínculo pai/foto a cada envio. Consulta compartilhada não é writer.
  const removerFoto = trpc.blacklist.removerFoto.useMutation({ retry: false });
  const podeRemoverFoto = auth.isSuccess && !auth.isLoading && !auth.isError && contexto.sessao !== null
    && listagem.isSuccess && !listagem.isError && !listagem.isFetching
    && !fotoPendente && !fotoIncerta;

  async function confirmarRemocaoFoto() {
    if (!contextoAtual() || fotosBloqueadas() || !podeRemoverFoto || !fotoSelecionada
      || fotoSelecionada.contexto !== contexto) return;
    const alvo = { blacklistId: fotoSelecionada.blacklistId, fotoId: fotoSelecionada.fotoId };
    if (!registros?.some((r) => r.id === alvo.blacklistId && r.fotos.some((foto) => foto.id === alvo.fotoId))) return;
    const par = `${alvo.blacklistId}:${alvo.fotoId}`;
    // Lock síncrono compartilhado por mounts, antes do primeiro await.
    contexto.pares.set(par, "pendente");
    registroFotos.avisar();
    setFotoSelecionada(null);
    let confirmado = false;
    try {
      const resultado = await removerFoto.mutateAsync(alvo);
      if (resultado?.sucesso !== true) throw new Error("Remoção não confirmada");
      // Recibo de outra época/instância não confirma nem libera a tela atual.
      if (!contextoAtual()) return;
      confirmado = true;
      toast.success("Foto removida. O registro foi preservado.");
      // Somente leitura própria; nunca encadear deletar nem remover outras fotos.
      void utils.blacklist.listarMeus.invalidate().catch(() => undefined);
    } catch {
      if (contextoAtual()) toast.error("Remoção da foto não confirmada", {
        description: "Não reenvie sem conferir as fotos. Se a dúvida persistir, contate o responsável.",
      });
    } finally {
      if (confirmado) contexto.pares.delete(par);
      else contexto.pares.set(par, "incerta");
      if (registroFotos.atual.pares === contexto.pares) registroFotos.avisar();
    }
  }

  async function conferirFotos() {
    if (!contextoAtual() || contexto.conferindo || [...contexto.pares.values()].includes("pendente") || listagem.isFetching) return;
    contexto.conferindo = true;
    // Snapshot só de incertezas já concluídas; RO concorrente a writer não libera nada.
    const incertas = new Map(contexto.pares);
    registroFotos.avisar();
    setFotoSelecionada(null);
    try {
      const resultado = await listagem.refetch({ cancelRefetch: true });
      if (!contextoAtual()) return;
      if (!resultado.isSuccess || resultado.isError || resultado.isFetching || !Array.isArray(resultado.data)) {
        throw new Error("Leitura não confirmada");
      }
      incertas.forEach((fase, par) => {
        if (fase === "incerta" && contexto.pares.get(par) === fase) contexto.pares.delete(par);
      });
      contexto.exigeLeitura = false;
      toast.info("Lista de fotos atualizada. Confira o registro antes de uma nova ação.");
    } catch {
      if (contextoAtual()) toast.error("Não foi possível conferir as fotos. Nenhuma remoção foi reenviada.");
    } finally {
      contexto.conferindo = false;
      if (registroFotos.atual === contexto) registroFotos.avisar();
    }
  }

  const filtrados = registros?.filter((r) =>
    statusFilter === "todos" ? true : r.status === statusFilter
  ) ?? [];
  const listaConfirmada109 = listagem.isSuccess && !listagem.isError && Array.isArray(registros);
  const listaAnterior109 = listagem.isError && !!registros?.length;
  const resultadoNaoConfirmado109 = deletar.isError || atualizar.isError;
  const fotoIndisponivel109 = filtrados.some((r) => r.fotos?.some((foto) =>
    fotosIndisponiveis109.includes(`${r.id}:${foto.id}:${foto.url}`)
  ));

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/blacklist">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10">
              <ShieldAlert className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <h1 className="cp-page143-title text-xl font-bold text-foreground">Meus Registros</h1>
              <p className="text-sm text-muted-foreground">
                {listaConfirmada109 ? `${registros.length} registro(s) carregado(s), até 100 por leitura` : "Quantidade de registros não confirmada nesta leitura"}
              </p>
            </div>
          </div>
        </div>
        <Button className="bg-red-600 hover:bg-red-700" asChild>
          <Link href="/blacklist/nova">
            <Plus className="h-4 w-4 mr-2" />
            Nova Inclusão
          </Link>
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filtrar por status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            <SelectItem value="ativo">Inadimplente</SelectItem>
            <SelectItem value="em_negociacao">Em Negociação</SelectItem>
            <SelectItem value="resolvido">Resolvido</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{listaConfirmada109 ? `${filtrados.length} resultado(s) neste lote` : "Resultados não confirmados nesta leitura"}</span>
      </div>

      <p className="text-sm text-muted-foreground">
        Excluir o registro não remove suas fotos automaticamente. Remova cada foto explicitamente antes de excluir o registro.
        {" "}Fotos não exibidas não comprovam ausência; referências não validadas podem não aparecer.
      </p>
      {(fotoIncerta || listagem.isError || resultadoNaoConfirmado109 || fotoIndisponivel109) && (
        <div role="alert" className="rounded-lg border border-yellow-500/30 p-4 space-y-2">
          {fotoIncerta ? <ObservacaoDisponibilidade109 tipo={contexto.exigeLeitura && contexto.pares.size === 0 ? "consulta" : "operacao"} compacta />
            : resultadoNaoConfirmado109 ? <ObservacaoDisponibilidade109 tipo="consulta" compacta />
            : listaAnterior109 ? <ObservacaoDisponibilidade109 tipo="parcial" compacta />
            : !listagem.isError && fotoIndisponivel109 ? <ObservacaoDisponibilidade109 tipo="arquivo" compacta /> : null}
          {listagem.isError && <p>Não foi possível confirmar a lista de registros e fotos; isso não demonstra que foram removidos. {listaAnterior109 ? "Registros exibidos são da última leitura confirmada; a atualização não foi confirmada." : "Não é possível afirmar que a lista esteja vazia."} Não repita inclusões ou exclusões para corrigir este aviso.</p>}
          {fotoIncerta && <p>Fotos não confirmadas. Confira a lista antes de uma nova remoção; não reenvie a remoção sem conferir. Nenhuma tentativa será repetida automaticamente.</p>}
          {resultadoNaoConfirmado109 && <p>Resultado da exclusão ou alteração não confirmado. Não repita o envio. Confira Meus Registros antes de outra ação; se não puder confirmar, consulte o responsável.</p>}
          {fotoIndisponivel109 && <p>Há referência de foto detectada em registro deste lote, mas não foi possível carregar o conteúdo. Isso não comprova perda da foto; preserve a referência e consulte o responsável se persistir.</p>}
          {(fotoIncerta || listagem.isError) && <>
          <Button variant="outline" disabled={fotoPendente || listagem.isFetching || contexto.sessao === null} onClick={conferirFotos}>
            Conferir fotos
          </Button>
          <p className="text-xs text-muted-foreground">Esta conferência apenas consulta a lista; não repete a remoção.</p>
          </>}
        </div>
      )}
      {fotoPendente && <p role="status">Aguardando confirmação das fotos... A operação continua em andamento; não faça outro envio.</p>}
      {(deletar.isPending || atualizar.isPending) && <p role="status">Aguardando resposta da exclusão ou alteração. Não repita o envio enquanto aguarda.</p>}

      {/* Lista */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : !listaConfirmada109 && filtrados.length === 0 ? (
        <p className="text-sm text-muted-foreground">Lista de registros não confirmada. Não é possível afirmar que esteja vazia; confira a lista antes de outra ação e consulte o responsável se a dúvida persistir.</p>
      ) : filtrados.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="py-16 text-center">
            <ShieldAlert className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-lg font-semibold text-foreground">{statusFilter === "todos" ? "Nenhum registro retornado neste lote" : "Nenhum registro deste lote corresponde ao filtro"}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {statusFilter === "todos"
                ? "Esta leitura confirmada retornou uma lista vazia; a listagem é limitada a 100 registros."
                : `Filtro aplicado ao lote carregado: "${statusFilter}"`}
            </p>
            {statusFilter === "todos" && registros?.length === 0 && (
            <Button className="mt-4 bg-red-600 hover:bg-red-700" asChild>
              <Link href="/blacklist/nova">
                <Plus className="h-4 w-4 mr-2" />
                Nova Inclusão
              </Link>
            </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtrados.map((r) => {
            const statusCfg = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.ativo;
            const StatusIcon = statusCfg.icon;

            return (
              <div
                key={r.id}
                className={`rounded-lg border p-4 transition-all ${
                  r.status === "ativo"
                    ? "border-red-500/30 bg-red-500/5"
                    : r.status === "resolvido"
                    ? "border-green-500/30 bg-green-500/5"
                    : "border-orange-500/30 bg-orange-500/5"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-sm ${
                      r.status === "ativo" ? "bg-red-500 text-white" : "bg-muted text-muted-foreground"
                    }`}>
                      {r.nome.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-foreground">{r.nome}</h3>
                        <Badge variant={statusCfg.variant} className="text-xs">
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusCfg.label}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {TIPO_DIVIDA_LABELS[r.tipoDivida] ?? r.tipoDivida}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1 mt-1">
                        <User className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm font-mono text-muted-foreground">{cpfMask(r.cpfCnpj)}</span>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                        {(r.cidade || r.estado) && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {[r.cidade, r.estado].filter(Boolean).join(" - ")}
                          </span>
                        )}
                        {r.valorDivida && (
                          <span className="flex items-center gap-1 text-red-500 font-medium">
                            <DollarSign className="h-3 w-3" />
                            {formatCurrency(r.valorDivida)}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true, locale: ptBR })}
                        </span>
                      </div>

                      <p className="text-sm text-foreground/80 mt-2 line-clamp-1">
                        <span className="font-medium">Motivo:</span> {r.motivo}
                      </p>
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Alterar status */}
                    <Select
                      value={r.status}
                      onValueChange={(v) =>
                        atualizar.mutate({
                          id: r.id,
                          status: v as "ativo" | "resolvido" | "em_negociacao",
                        })
                      }
                    >
                      <SelectTrigger className="h-8 w-36 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ativo">Inadimplente</SelectItem>
                        <SelectItem value="em_negociacao">Em Negociação</SelectItem>
                        <SelectItem value="resolvido">Resolvido</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                      onClick={() => setDeletarId(r.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Fotos em miniatura */}
                {r.fotos && r.fotos.length > 0 && (
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {r.fotos.map((foto, index) => (
                      <div key={foto.id} className="flex flex-col items-start gap-1">
                        <a href={foto.url} target="_blank" rel="noopener noreferrer">
                          <img
                            src={foto.url}
                            alt={`Foto ${index + 1}`}
                            className="w-12 h-12 object-cover rounded-lg border border-border hover:opacity-80 transition-opacity"
                            onError={() => {
                              const referencia = `${r.id}:${foto.id}:${foto.url}`;
                              setFotosIndisponiveis109((atuais) => atuais.includes(referencia) ? atuais : [...atuais, referencia]);
                            }}
                            onLoad={() => {
                              const referencia = `${r.id}:${foto.id}:${foto.url}`;
                              setFotosIndisponiveis109((atuais) => atuais.includes(referencia) ? atuais.filter((item) => item !== referencia) : atuais);
                            }}
                          />
                        </a>
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Remover foto ${index + 1} de ${r.nome}`}
                          disabled={!podeRemoverFoto}
                          onClick={() => {
                            if (podeRemoverFoto && contextoAtual() && !fotosBloqueadas()) setFotoSelecionada({ blacklistId: r.id, fotoId: foto.id, contexto });
                          }}
                        >
                          Remover foto
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog open={fotoSelecionada !== null && fotoSelecionada.contexto === contexto} onOpenChange={(open) => !open && setFotoSelecionada(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover esta foto?</AlertDialogTitle>
            <AlertDialogDescription>
              Apenas a foto selecionada do seu registro será removida. O registro e as outras fotos serão preservados.
              A exclusão do registro exige outra confirmação, depois de remover todas as fotos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={!podeRemoverFoto} onClick={confirmarRemocaoFoto}>
              Confirmar remoção da foto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de confirmação de exclusão */}
      <AlertDialog open={deletarId !== null} onOpenChange={(open) => !open && setDeletarId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover da Blacklist?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação irá remover permanentemente o registro da blacklist CobraPro.
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => deletarId && deletar.mutate({ id: deletarId })}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
