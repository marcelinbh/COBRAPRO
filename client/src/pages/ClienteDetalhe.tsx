import { useTranslation } from 'react-i18next';
import { useState, useMemo, useRef, useEffect, useSyncExternalStore } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { ObservacaoDisponibilidade109 } from "@/components/ObservacaoDisponibilidade109";
import { ResumoDocumentos143 } from "@/components/ResumoDocumentos143";
import { interpretarDocumentos143 } from "@/lib/resumoDocumentos143";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft, Phone, MessageCircle, CreditCard, MapPin, FileText, Plus,
  Edit, Star, AlertTriangle, CheckCircle, Clock, User,
  Instagram, Facebook, Briefcase, Mail, Calendar, Download,
  ExternalLink, Eye, Hash, Heart, Upload, Trash2, Loader2
} from "lucide-react";
import { formatarMoeda, formatarData, MODALIDADE_LABELS, STATUS_CONTRATO_LABELS } from "../../../shared/finance";
import { toast } from "sonner";
import { abortar143, consultaFresca143, criarLifecycleDocumentos143, criarMutexDocumentos143, documentoOwner143, generation143, mascaraConsulta143, nonceDocumentos143, ownerId143, sessaoReal143, ticketAtual143, urlDocumento143, type IdentidadeDocumentos143, type TicketDocumentos143 } from "@/lib/documentosTicket143";
import { generationBlock131, generationSnapshot131, subscribeGeneration131 } from "@/lib/dataGeneration131";

// ─── helpers ─────────────────────────────────────────────────────────────────
function getInitials(nome: string) {
  return nome.split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase();
}

function getScoreBadge(score: number, t: (k: string) => string) {
  if (score >= 150) return { label: t('common.excellent'), color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
  if (score >= 100) return { label: t('common.good'), color: "bg-blue-500/15 text-blue-400 border-blue-500/30" };
  if (score >= 60)  return { label: t('common.regular'), color: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30" };
  return { label: t('common.poor'), color: "bg-red-500/15 text-red-400 border-red-500/30" };
}

function getStatusColor(status: string) {
  const map: Record<string, string> = {
    ativo: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    quitado: "bg-muted text-muted-foreground border-border",
    inadimplente: "bg-red-500/15 text-red-400 border-red-500/30",
    cancelado: "bg-muted text-muted-foreground border-border",
    paga: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    pendente: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    atrasada: "bg-red-500/15 text-red-400 border-red-500/30",
    vencendo_hoje: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  };
  return map[status] ?? "bg-muted text-muted-foreground border-border";
}

// STATUS_PARCELA_LABELS is now generated via t() inside the component

// ─── component ───────────────────────────────────────────────────────────────
export default function ClienteDetalhe() {
  const { t, i18n } = useTranslation();
  const nonceRef = useRef<string | null>(null);
  if (nonceRef.current === null) nonceRef.current = nonceDocumentos143();
  const auth = trpc.auth.me.useQuery(undefined, {
    retry: false, staleTime: 0, refetchOnMount: "always", refetchOnWindowFocus: false,
    queryKeyHashFn: key => JSON.stringify([nonceRef.current, "auth", key]),
  });
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const clienteId = parseInt(params.id ?? "0");
  const [abaAtiva, setAbaAtiva] = useState("resumo");
  const owner = ownerId143(auth.data);
  const generation = generation143(auth.data);
  // Public auth has no cookie scope. Its real principal group also participates in the private key.
  const authGroup = JSON.stringify([auth.data?.openId, auth.data?.sessionVersion, auth.data?.role]);
  const blocked = useSyncExternalStore(subscribeGeneration131, generationBlock131, generationBlock131);
  const snapshot = generationSnapshot131();
  const globalReady = !blocked && snapshot !== null && snapshot.owner === owner && snapshot.generation === generation;
  const authReady = consultaFresca143(auth, true) && owner !== null && generation !== null &&
    auth.data?.maintenance131 === false && globalReady;
  const session = trpc.contratos.historicoSessao.useQuery(undefined, {
    enabled: authReady, retry: false, staleTime: 0, refetchOnMount: "always", refetchOnWindowFocus: false,
    queryKeyHashFn: key => JSON.stringify([nonceRef.current, "session", owner, generation, authGroup, key]),
  });
  const sessionScope = sessaoReal143(session.data, owner);
  const sessionReady = authReady && consultaFresca143(session, true) && sessionScope !== "";
  const mountedRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const mutexRef = useRef(criarMutexDocumentos143());
  const busy = useSyncExternalStore(mutexRef.current.subscribe, mutexRef.current.snapshot, mutexRef.current.snapshot);
  const lifecycleRef = useRef(criarLifecycleDocumentos143());
  const identityRef = useRef<IdentidadeDocumentos143>({ ownerId: null, sessionScope: "", generation: null, clienteId, epoch: 0, confirmed: false });
  // Only real scope transitions rotate the query key; status changes rotate tickets, not the key (no fetch loop).
  const scopeRef = useRef({ signature: "", epoch: 0 });
  const scopeSignature = JSON.stringify([owner, generation, authGroup, sessionScope, clienteId]);
  if (scopeRef.current.signature !== scopeSignature) {
    scopeRef.current = { signature: scopeSignature, epoch: scopeRef.current.epoch + 1 };
    abortar143(abortRef.current);
  }
  const contextKey = JSON.stringify([nonceRef.current, scopeRef.current.epoch, scopeSignature]);
  const queryKeyPrivate = [nonceRef.current, "clientes.byId.documentos143", scopeRef.current.epoch, owner, sessionScope, generation, authGroup, clienteId];
  const query = trpc.clientes.byId.useQuery({ id: clienteId }, {
    enabled: sessionReady && Number.isSafeInteger(clienteId) && clienteId > 0,
    retry: false, staleTime: 0, refetchOnMount: "always", refetchOnWindowFocus: false,
    queryKeyHashFn: key => JSON.stringify([queryKeyPrivate, key]),
  });
  const { data: cliente, isLoading, isError, isFetching, isSuccess, refetch } = query;
  const fonteDocumentosConfirmada143 = sessionReady && consultaFresca143(query, true) &&
    cliente?.id === clienteId && documentoOwner143(cliente) === owner;
  const nextIdentity = lifecycleRef.current.observe({ ownerId: owner, sessionScope, generation, clienteId, confirmed: fonteDocumentosConfirmada143 },
    [authGroup, mascaraConsulta143(auth), mascaraConsulta143(session), mascaraConsulta143(query),
      auth.data?.maintenance131, blocked, snapshot?.owner, snapshot?.generation, documentoOwner143(cliente), cliente?.id]);
  if (identityRef.current.epoch !== nextIdentity.epoch) abortar143(abortRef.current);
  identityRef.current = nextIdentity;
  const { data: contratos, isSuccess: contratosSuccess, isFetching: contratosFetching } = trpc.clientes.contratosByCliente.useQuery({ clienteId });
  const { data: parcelas, isSuccess: parcelasSuccess, isFetching: parcelasFetching } = trpc.parcelas.list.useQuery({ clienteId });
  const contratosConsultados = fonteDocumentosConfirmada143 && contratosSuccess && !contratosFetching && Array.isArray(contratos);
  const parcelasConsultadas = fonteDocumentosConfirmada143 && parcelasSuccess && !parcelasFetching && Array.isArray(parcelas);

  const docInputRef = useRef<HTMLInputElement>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [observacaoUpload, setObservacaoUpload] = useState<"parcial" | "operacao" | null>(null);
  const readMutexRef = useRef(criarMutexDocumentos143());
  const rereading = useSyncExternalStore(readMutexRef.current.subscribe, readMutexRef.current.snapshot, readMutexRef.current.snapshot);
  const [readRevision, setReadRevision] = useState(0);
  // Survives scope A-B-A and errors. Only this scope's post-attempt explicit fresh read clears it.
  const rereadRef = useRef(new Map<string, number>());
  const attemptRef = useRef(0);
  const readRef = useRef<object | null>(null);
  const readConfirmationRef = useRef<{ contextKey: string; signature: string; attempt: number | undefined; data: unknown } | null>(null);
  const workContextRef = useRef<string | null>(null);
  const updateDocumentosMutation = trpc.clientes.updateDocumentos.useMutation();
  const currentRef = useRef({ auth, session, query, contextKey, scopeSignature, fonteDocumentosConfirmada143 });
  currentRef.current = { auth, session, query, contextKey, scopeSignature, fonteDocumentosConfirmada143 };
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false; lifecycleRef.current.revoke(); abortar143(abortRef.current);
    };
  }, []);
  const capturaTicket = (): TicketDocumentos143 => ({ ...identityRef.current, ticket: identityRef.current.epoch });
  useEffect(() => {
    const confirmed = readConfirmationRef.current;
    const current = currentRef.current;
    if (!confirmed || !mountedRef.current || current.contextKey !== confirmed.contextKey ||
      generationBlock131() || !current.fonteDocumentosConfirmada143 || mutexRef.current.locked ||
      current.query.data !== confirmed.data || rereadRef.current.get(confirmed.signature) !== confirmed.attempt) return;
    readConfirmationRef.current = null;
    rereadRef.current.delete(confirmed.signature);
    updateDocumentosMutation.reset();
    setObservacaoUpload(null);
    setReadRevision(value => value + 1);
  }, [readRevision, nextIdentity.epoch, query.data, contextKey]);
  const ticketAtual = (ticket: TicketDocumentos143) => {
    const current = currentRef.current;
    const global = generationSnapshot131();
    return ticketAtual143(ticket, identityRef.current, mountedRef.current) && !generationBlock131() &&
      global?.owner === ticket.ownerId && global?.generation === ticket.generation &&
      consultaFresca143(current.auth, true) && current.auth.data?.maintenance131 === false &&
      consultaFresca143(current.session, true) && sessaoReal143(current.session.data, ticket.ownerId) === ticket.sessionScope &&
      consultaFresca143(current.query, true) && current.query.data?.id === ticket.clienteId && documentoOwner143(current.query.data) === ticket.ownerId;
  };
  const podeAlterar = () => {
    const current = currentRef.current;
    return current.fonteDocumentosConfirmada143 && !rereadRef.current.has(current.scopeSignature) &&
      interpretarDocumentos143(current.query.data?.documentosUrls) !== null && !mutexRef.current.locked && readRef.current === null;
  };
  function exigirReleitura() {
    const current = currentRef.current;
    const attempt = ++attemptRef.current;
    rereadRef.current.set(current.scopeSignature, attempt);
    setReadRevision(value => value + 1);
  }
  // Explicit read only: never retries a mutation or interprets a timeout as rollback.
  async function reconsultarDocumentos143() {
    if (mutexRef.current.locked || readRef.current !== null) return;
    const captured = { ...identityRef.current };
    const key = currentRef.current.contextKey;
    const signature = currentRef.current.scopeSignature;
    const attempt = rereadRef.current.get(signature);
    const read = readMutexRef.current.tryAcquire(); if (!read) return;
    readRef.current = read;
    const same = () => mountedRef.current && readRef.current === read && currentRef.current.contextKey === key &&
      !generationBlock131() && generationSnapshot131()?.owner === captured.ownerId && generationSnapshot131()?.generation === captured.generation;
    try {
      if (!same() || captured.ownerId === null || captured.generation === null || !captured.sessionScope) return;
      const freshAuth = await currentRef.current.auth.refetch();
      if (!same() || !consultaFresca143(freshAuth) || ownerId143(freshAuth.data) !== captured.ownerId ||
        generation143(freshAuth.data) !== captured.generation || freshAuth.data?.maintenance131 !== false ||
        JSON.stringify([freshAuth.data?.openId, freshAuth.data?.sessionVersion, freshAuth.data?.role]) !== authGroup) return;
      const freshSession = await currentRef.current.session.refetch();
      if (!same() || !consultaFresca143(freshSession) || sessaoReal143(freshSession.data, captured.ownerId) !== captured.sessionScope) return;
      const freshCliente = await currentRef.current.query.refetch();
      if (!same() || !consultaFresca143(freshCliente) || freshCliente.data?.id !== captured.clienteId ||
        documentoOwner143(freshCliente.data) !== captured.ownerId || interpretarDocumentos143(freshCliente.data?.documentosUrls) === null ||
        rereadRef.current.get(signature) !== attempt) return;
      // Promise settlement may precede the observer render. Never clear on the old cached DTO.
      readConfirmationRef.current = { contextKey: key, signature, attempt, data: freshCliente.data };
      setReadRevision(value => value + 1);
    } catch {
      if (same()) setObservacaoUpload("operacao");
    } finally {
      if (readRef.current === read) readRef.current = null;
      readMutexRef.current.release(read);
    }
  }

  async function uploadDocFile(file: File, ticket: TicketDocumentos143, controller: AbortController): Promise<{ url: string; nome: string; tamanho: number; data: string } | null> {
    if (!ticketAtual(ticket) || controller.signal.aborted) return null;
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      const abort = () => { try { reader.abort(); } catch {} cleanup(); reject(new DOMException("Aborted", "AbortError")); };
      const cleanup = () => { reader.onload = null; reader.onerror = null; reader.onabort = null; controller.signal.removeEventListener("abort", abort); };
      reader.onload = () => { cleanup(); if (!ticketAtual(ticket) || controller.signal.aborted) return reject(new DOMException("Aborted", "AbortError")); const result = typeof reader.result === "string" ? reader.result.split(",")[1] : ""; result ? resolve(result) : reject(new Error("Arquivo inválido")); };
      reader.onerror = () => { cleanup(); reject(reader.error ?? new Error("Leitura falhou")); };
      reader.onabort = () => { cleanup(); reject(new DOMException("Aborted", "AbortError")); };
      controller.signal.addEventListener("abort", abort, { once: true });
      if (!ticketAtual(ticket) || controller.signal.aborted) { abort(); return; }
      try { reader.readAsDataURL(file); } catch (error) { cleanup(); reject(error); }
    });
    if (!ticketAtual(ticket) || controller.signal.aborted) return null;
    const res = await fetch("/api/upload", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base64, contentType: file.type, filename: file.name, folder: "clientes/documentos" }), signal: controller.signal,
    });
    if (!ticketAtual(ticket) || controller.signal.aborted || !res.ok) return null;
    const { url } = await res.json();
    if (!ticketAtual(ticket) || controller.signal.aborted || !urlDocumento143(url)) return null;
    return { url, nome: file.name, tamanho: file.size, data: new Date().toISOString() };
  }

  async function handleAddDocumentos(files: FileList | null) {
    const ticket = capturaTicket();
    if (!files || files.length === 0 || !ticketAtual(ticket) || !podeAlterar()) return;
    const lock = mutexRef.current.tryAcquire(); if (!lock) return;
    const context = currentRef.current.contextKey;
    workContextRef.current = context;
    const controller = new AbortController(); abortRef.current = controller;
    setUploadingDoc(true); setObservacaoUpload(null);
    try {
      const novos: { url: string; nome: string; tamanho: number; data: string }[] = [];
      for (const file of Array.from(files)) {
        if (!ticketAtual(ticket) || controller.signal.aborted) return;
        const doc = await uploadDocFile(file, ticket, controller);
        if (!ticketAtual(ticket) || controller.signal.aborted) return;
        if (doc) novos.push(doc);
      }
      if (!ticketAtual(ticket) || controller.signal.aborted) return;
      if (novos.length === 0) { setObservacaoUpload("operacao"); toast.error("Falha no upload dos arquivos"); return; }
      // Always merge the CURRENT confirmed DTO, never a closure captured before FileReader.
      const atuais = interpretarDocumentos143(currentRef.current.query.data?.documentosUrls);
      if (atuais === null || rereadRef.current.has(currentRef.current.scopeSignature)) return;
      const merged = [...atuais, ...novos];
      if (!ticketAtual(ticket) || controller.signal.aborted) return;
      exigirReleitura(); // Must precede dispatch, including uncertain errors/timeouts.
      await updateDocumentosMutation.mutateAsync({ id: ticket.clienteId, documentosUrls: JSON.stringify(merged) });
      if (!ticketAtual(ticket) || controller.signal.aborted) return;
      toast.success(`${novos.length} documento(s) enviado(s); reconsulte o vínculo ao cadastro.`);
      if (novos.length < files.length) setObservacaoUpload("parcial");
    } catch {
      if (ticketAtual(ticket)) { setObservacaoUpload("operacao"); toast.error("Erro ao fazer upload dos documentos; resultado não confirmado"); }
    } finally {
      if (ticketAtual(ticket) && currentRef.current.contextKey === context) { setUploadingDoc(false); if (docInputRef.current) docInputRef.current.value = ""; }
      // Only release this exact acquisition, and only at settlement (never on scope switch).
      mutexRef.current.release(lock);
      if (abortRef.current === controller) abortRef.current = null;
      if (workContextRef.current === context) workContextRef.current = null;
    }
  }

  async function handleRemoveDocumento(idx: number) {
    const ticket = capturaTicket();
    if (!ticketAtual(ticket) || !podeAlterar()) return;
    const atuais = interpretarDocumentos143(currentRef.current.query.data?.documentosUrls);
    if (atuais === null || !Number.isInteger(idx) || idx < 0 || idx >= atuais.length) return;
    const lock = mutexRef.current.tryAcquire(); if (!lock) return;
    const context = currentRef.current.contextKey; workContextRef.current = context;
    const remaining = [...atuais]; remaining.splice(idx, 1);
    try {
      if (!ticketAtual(ticket)) return;
      exigirReleitura();
      await updateDocumentosMutation.mutateAsync({ id: ticket.clienteId, documentosUrls: JSON.stringify(remaining) });
      if (!ticketAtual(ticket)) return;
      toast.success("Alteração enviada; reconsulte os documentos.");
    } catch (error) {
      if (ticketAtual(ticket)) { setObservacaoUpload("operacao"); toast.error("Erro ao salvar documentos; resultado não confirmado: " + (error instanceof Error ? error.message : "falha desconhecida")); }
    } finally {
      mutexRef.current.release(lock);
      if (workContextRef.current === context) workContextRef.current = null;
    }
  }

  // Métricas calculadas
  const metricas = useMemo(() => {
    if (!parcelas) return { totalPago: 0, totalPendente: 0, totalAtrasado: 0, qtdPagas: 0, qtdAtrasadas: 0, qtdPendentes: 0, taxaAdimplencia: 0 };
    const pagas = parcelas.filter(p => p.status === "paga");
    const atrasadas = parcelas.filter(p => p.status === "atrasada");
    const pendentes = parcelas.filter(p => ["pendente", "vencendo_hoje", "parcial"].includes(p.status));
    const totalPago = pagas.reduce((s, p) => s + parseFloat(String(p.valorOriginal ?? 0)), 0);
    const totalPendente = pendentes.reduce((s, p) => s + parseFloat(String(p.valorOriginal ?? 0)), 0);
    const totalAtrasado = atrasadas.reduce((s, p) => s + parseFloat(String(p.valorOriginal ?? 0)), 0);
    const total = parcelas.length;
    const taxaAdimplencia = total > 0 ? Math.round((pagas.length / total) * 100) : 0;
    return { totalPago, totalPendente, totalAtrasado, qtdPagas: pagas.length, qtdAtrasadas: atrasadas.length, qtdPendentes: pendentes.length, taxaAdimplencia };
  }, [parcelas]);

  // Documentos: unknown/malformed is never promoted to an empty authoritative list.
  const releituraObrigatoria143 = rereadRef.current.has(scopeSignature);
  const documentosVisiveis143 = fonteDocumentosConfirmada143 && !releituraObrigatoria143;
  const documentosInterpretados143 = useMemo(() => documentosVisiveis143 ? interpretarDocumentos143(cliente?.documentosUrls) : null, [cliente, documentosVisiveis143]);
  const documentos = documentosInterpretados143 ?? [];
  const documentosInterpretaveis = documentosInterpretados143 !== null;
  const bloqueioDocumentos143 = !documentosVisiveis143 || !documentosInterpretaveis || busy || rereading;
  const uploadVisivel143 = uploadingDoc && busy && workContextRef.current === contextKey;
  const leituraButton143 = <Button type="button" variant="outline" onClick={() => reconsultarDocumentos143()} disabled={busy || rereading || !globalReady || owner === null || !sessionScope}>
    {rereading ? "Reconsultando..." : "Reconsultar cadastro e documentos"}
  </Button>;
  const renderTicket143 = capturaTicket();
  const renderDocumentos143 = cliente?.documentosUrls;
  const callbackDocumentosAtual143 = () => ticketAtual(renderTicket143) && currentRef.current.query.data?.documentosUrls === renderDocumentos143;

  // Score
  const score = (cliente as any)?.score ?? 0;
  const scoreConfirmado = typeof (cliente as any)?.score === "number" && Number.isFinite((cliente as any).score);
  const STATUS_PARCELA_LABELS: Record<string, string> = {
    pendente: t('parcelas.status.pendente'),
    paga: t('parcelas.status.paga'),
    atrasada: t('parcelas.status.atrasada'),
    vencendo_hoje: t('parcelas.status.vencendo_hoje'),
    parcial: t('parcelas.status.parcial'),
  };
  const scoreBadge = getScoreBadge(score, t);

  // Mask the WHOLE body, including the customer's name, all financial rows, previews and links.
  if (!fonteDocumentosConfirmada143) {
    return <div className="space-y-4 py-10" role={isError || auth.isError || session.isError ? "alert" : "status"}>
      <p>Cadastro e documentos não confirmados na sessão atual. Não presuma ausência ou exclusão; reconsulte por leitura.</p>
      <ResumoDocumentos143 documentos={null} fonteConfirmada={false} onAbrir={() => {}} />
      <Tabs value={abaAtiva}><TabsList><TabsTrigger value="documentos" disabled>Docs (não confirmado)</TabsTrigger></TabsList></Tabs>
      {leituraButton143}
      <Button variant="ghost" onClick={() => setLocation("/clientes")}>Voltar para Clientes</Button>
    </div>;
  }
  if (!cliente) return null;

  const whatsappNum = (cliente.whatsapp ?? cliente.telefone ?? "").replace(/\D/g, "");

  // ─── render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/clientes")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-2xl text-foreground tracking-wide truncate">{cliente.nome.toUpperCase()}</h1>
          <p className="text-xs text-muted-foreground">{(cliente as any).cpfCnpj ?? "CPF não informado"}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {whatsappNum && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
              onClick={() => window.open(`https://wa.me/55${whatsappNum}`, "_blank")}
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => setLocation("/clientes")}
          >
            <Edit className="h-4 w-4" /> Voltar à lista para editar
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-emerald-700 hover:bg-emerald-800 text-white"
            onClick={() => setLocation("/contratos/novo")}
          >
            <Plus className="h-4 w-4" /> Novo Contrato
          </Button>
        </div>
      </div>

      {(!contratosConsultados || !parcelasConsultadas) ? (
        <div>
          <ObservacaoDisponibilidade109 tipo="parcial" />
          <p className="text-sm text-muted-foreground">Cadastro carregado; a consulta de { !contratosConsultados && !parcelasConsultadas ? "contratos e parcelas" : !contratosConsultados ? "contratos" : "parcelas" } ainda não foi confirmada. Contagens e totais dependentes não estão confirmados. Não presuma saldo zero, ausência de dívida ou vínculos inválidos; confira por leitura, sem recadastrar.</p>
        </div>
      ) : abaAtiva === "contratos" && contratos && contratos.length > 0 ? (
        <ObservacaoDisponibilidade109 tipo="registro" />
      ) : null}

      {/* Hero Card */}
      <Card className="border-border overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-primary via-primary/60 to-transparent" />
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Avatar */}
            <div className="flex-shrink-0">
              {(cliente as any).fotoUrl ? (
                <img
                  src={(cliente as any).fotoUrl}
                  alt={cliente.nome}
                  className="w-20 h-20 rounded-full object-cover border-2 border-border"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-primary/20 border-2 border-primary/30 flex items-center justify-center">
                  <span className="font-display text-2xl text-primary">{getInitials(cliente.nome)}</span>
                </div>
              )}
            </div>

            {/* Info principal */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="outline" className={scoreConfirmado ? scoreBadge.color : "border-border text-muted-foreground"}>
                  <Star className="h-3 w-3 mr-1" /> {scoreConfirmado ? `Score ${score} — ${scoreBadge.label}` : "Score não confirmado"}
                </Badge>
                {(cliente as any).tipoCliente && (
                  <Badge variant="outline" className="border-border text-muted-foreground capitalize">
                    {(cliente as any).tipoCliente}
                  </Badge>
                )}
                {(cliente as any).isReferral && (
                  <Badge variant="outline" className="border-pink-500/30 text-pink-400">
                    <Heart className="h-3 w-3 mr-1" /> Indicação
                  </Badge>
                )}
              </div>

              {parcelasConsultadas ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <div className="font-display text-lg text-emerald-400">{formatarMoeda(metricas.totalPago)}</div>
                  <div className="text-xs text-muted-foreground mt-1">Total Pago</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <div className="font-display text-lg text-blue-400">{formatarMoeda(metricas.totalPendente)}</div>
                  <div className="text-xs text-muted-foreground mt-1">A Receber</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <div className={`font-display text-lg ${metricas.totalAtrasado > 0 ? "text-red-400" : "text-muted-foreground"}`}>
                    {formatarMoeda(metricas.totalAtrasado)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Em Atraso</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <div className={`font-display text-lg ${metricas.taxaAdimplencia >= 80 ? "text-emerald-400" : metricas.taxaAdimplencia >= 50 ? "text-yellow-400" : "text-red-400"}`}>
                    {metricas.taxaAdimplencia}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{t('common.adimplencia', { defaultValue: i18n.language.toLowerCase().startsWith('es') ? 'Cumplimiento' : 'Adimplência' })}</div>
                </div>
              </div>
              ) : <p className="text-sm text-muted-foreground">Totais e adimplência não confirmados nesta consulta.</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      <ResumoDocumentos143
        documentos={documentosInterpretados143}
        fonteConfirmada={documentosVisiveis143}
        resultadoNaoConfirmado={releituraObrigatoria143 || updateDocumentosMutation.isError || observacaoUpload !== null}
        emAndamento={busy || rereading}
        onAbrir={() => { if (ticketAtual(renderTicket143) && !rereadRef.current.has(currentRef.current.scopeSignature)) setAbaAtiva("documentos"); }}
      />

      {/* Tabs */}
      <Tabs value={abaAtiva} onValueChange={setAbaAtiva}>
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="resumo" className="gap-1.5 text-xs"><User className="h-3.5 w-3.5" /> Dados</TabsTrigger>
          <TabsTrigger value="contratos" className="gap-1.5 text-xs"><FileText className="h-3.5 w-3.5" /> Contratos {contratosConsultados ? `(${contratos?.length} retornados)` : "(não confirmado)"}</TabsTrigger>
          <TabsTrigger value="parcelas" className="gap-1.5 text-xs"><Clock className="h-3.5 w-3.5" /> Parcelas {parcelasConsultadas ? `(${parcelas?.length})` : "(não confirmado)"}</TabsTrigger>
          <TabsTrigger value="documentos" className="gap-1.5 text-xs"><FileText className="h-3.5 w-3.5" /> Docs {documentosInterpretaveis ? `(${documentos.length})` : "(não confirmado)"}</TabsTrigger>
        </TabsList>

        {/* ── ABA: DADOS ── */}
        <TabsContent value="resumo" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Contato */}
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <Phone className="h-4 w-4" /> Contato
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { icon: <Phone className="h-4 w-4 text-muted-foreground" />, label: t('clients.phone'), value: cliente.telefone },
                  { icon: <MessageCircle className="h-4 w-4 text-emerald-400" />, label: "WhatsApp", value: cliente.whatsapp, link: whatsappNum ? `https://wa.me/55${whatsappNum}` : undefined },
                  { icon: <Mail className="h-4 w-4 text-blue-400" />, label: t('clients.email'), value: (cliente as any).email },
                  { icon: <Instagram className="h-4 w-4 text-pink-400" />, label: "Instagram", value: (cliente as any).instagram },
                  { icon: <Facebook className="h-4 w-4 text-blue-500" />, label: "Facebook", value: (cliente as any).facebook },
                  { icon: <Briefcase className="h-4 w-4 text-muted-foreground" />, label: t('clients.profession'), value: (cliente as any).profissao },
                ].filter(f => f.value).map(f => (
                  <div key={f.label} className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-muted">{f.icon}</div>
                    <div>
                      <div className="text-xs text-muted-foreground">{f.label}</div>
                      {f.link ? (
                        <a href={f.link} target="_blank" rel="noreferrer" className="text-sm text-emerald-400 hover:underline">{f.value}</a>
                      ) : (
                        <div className="text-sm text-foreground">{f.value}</div>
                      )}
                    </div>
                  </div>
                ))}
                {!(cliente.telefone || cliente.whatsapp || (cliente as any).email) && (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhum contato cadastrado</p>
                )}
              </CardContent>
            </Card>

            {/* Identificação */}
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <Hash className="h-4 w-4" /> Identificação
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  { label: "CPF", value: (cliente as any).cpfCnpj },
                  { label: "CNPJ", value: (cliente as any).cnpj },
                  { label: "RG", value: (cliente as any).rg },
                  { label: t('clients.birthDate'), value: (cliente as any).dataNascimento ? formatarData((cliente as any).dataNascimento) : null },
                  { label: t('clients.gender'), value: (cliente as any).sexo },
                  { label: t('clients.maritalStatus'), value: (cliente as any).estadoCivil },
                  { label: t('clients.motherName'), value: (cliente as any).nomeMae },
                  { label: t('clients.fatherName'), value: (cliente as any).nomePai },
                  { label: t('clients.pixKey'), value: (cliente as any).chavePix ? `${(cliente as any).chavePix} (${(cliente as any).tipoChavePix ?? ""})` : null },
                ].filter(f => f.value).map(f => (
                  <div key={f.label} className="flex justify-between items-center py-1.5 border-b border-border/50 last:border-0">
                    <span className="text-xs text-muted-foreground">{f.label}</span>
                    <span className="text-sm text-foreground font-medium">{f.value}</span>
                  </div>
                ))}
                {!((cliente as any).cpfCnpj || (cliente as any).rg) && (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhum documento cadastrado</p>
                )}
              </CardContent>
            </Card>

            {/* Endereço */}
            {((cliente as any).cep || cliente.cidade || cliente.endereco) && (
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                    <MapPin className="h-4 w-4" /> Endereço
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[
                    { label: "CEP", value: (cliente as any).cep },
                    { label: t('clients.address'), value: [cliente.endereco, (cliente as any).numero].filter(Boolean).join(", ") },
                    { label: t('clients.complement'), value: (cliente as any).complemento },
                    { label: t('clients.neighborhood'), value: (cliente as any).bairro },
                    { label: t('clients.cityState'), value: [cliente.cidade, cliente.estado].filter(Boolean).join(" — ") },
                  ].filter(f => f.value).map(f => (
                    <div key={f.label} className="flex justify-between items-center py-1.5 border-b border-border/50 last:border-0">
                      <span className="text-xs text-muted-foreground">{f.label}</span>
                      <span className="text-sm text-foreground">{f.value}</span>
                    </div>
                  ))}
                  {cliente.cidade && (
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent([cliente.endereco, (cliente as any).numero, (cliente as any).bairro, cliente.cidade, cliente.estado].filter(Boolean).join(", "))}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-primary hover:underline mt-2"
                    >
                      <ExternalLink className="h-3 w-3" /> Ver no Google Maps
                    </a>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Observações */}
            {cliente.observacoes && (
              <Card className="border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">{t('checks.observations')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{cliente.observacoes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* ── ABA: CONTRATOS ── */}
        <TabsContent value="contratos" className="mt-4">
          <Card className="border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <FileText className="h-4 w-4" /> Contratos {contratosConsultados ? `(${contratos?.length} retornados)` : "(não confirmado)"}
                </CardTitle>
                <Button size="sm" className="gap-1" onClick={() => setLocation("/contratos/novo")}>
                  <Plus className="h-3 w-3" /> Novo
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">Esta aba exibe os contratos retornados; completude e estado financeiro não foram validados. Preserve os registros encontrados e não recadastre para corrigir indisponibilidade.</p>
              {!contratosConsultados && <p className="text-sm text-muted-foreground">Consulta de contratos não confirmada. Isso não confirma ausência de contratos.</p>}
              {contratosConsultados && !contratos?.length && (
                <div className="text-center py-12">
                  <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhum contrato retornado nesta consulta; a ausência e a completude não estão confirmadas.</p>
                  <Button size="sm" className="mt-4 gap-1" onClick={() => setLocation("/contratos/novo")}>
                    <Plus className="h-3 w-3" /> Novo contrato
                  </Button>
                </div>
              )}
              {contratos?.map(contrato => (
                <div
                  key={contrato.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border hover:border-primary/30 transition-colors cursor-pointer"
                  onClick={() => setLocation(`/emprestimos/${contrato.id}`)}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-foreground">
                        {MODALIDADE_LABELS[(contrato as any).modalidade] ?? (contrato as any).modalidade ?? "Modalidade não confirmada"}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor((contrato as any).status)}`}>
                        {STATUS_CONTRATO_LABELS[(contrato as any).status] ?? (contrato as any).status ?? "Estado não confirmado"}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Contrato #{contrato.id} encontrado nesta consulta; estado financeiro não validado nesta aba. Não recadastre para corrigir indisponibilidade.
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {(contrato as any).numeroParcelas ?? "Quantidade não confirmada"}x de {(contrato as any).valorParcela != null ? formatarMoeda((contrato as any).valorParcela) : "valor não confirmado"} · Início: {(contrato as any).dataInicio ? formatarData((contrato as any).dataInicio) : "não confirmado"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg text-foreground">{(contrato as any).valorPrincipal != null ? formatarMoeda((contrato as any).valorPrincipal) : "Não confirmado"}</div>
                    <div className="text-xs text-muted-foreground">Principal</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── ABA: PARCELAS ── */}
        <TabsContent value="parcelas" className="mt-4">
          <Card className="border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Parcelas operacionais
                </CardTitle>
                {parcelasConsultadas && <div className="flex gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-emerald-400" /> {metricas.qtdPagas} pagas</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-blue-400" /> {metricas.qtdPendentes} pendentes</span>
                  {metricas.qtdAtrasadas > 0 && (
                    <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-red-400" /> {metricas.qtdAtrasadas} atrasadas</span>
                  )}
                </div>}
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">Parcelas do recorte operacional quando confirmado; não é o histórico completo. Parcial indica pagamento parcial registrado, não quitação; pendente indica estado da parcela, não solicitação de gravação em andamento.</p>
              {!parcelasConsultadas && <p className="text-sm text-muted-foreground">A consulta não confirmou os vínculos ou o estado financeiro das parcelas. Não presuma saldo zero nem recadastre; confira por leitura.</p>}
              {parcelasConsultadas && !parcelas?.length && (
                <div className="text-center py-12">
                  <Clock className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhuma parcela retornada no recorte operacional confirmado; isso não representa o histórico completo.</p>
                </div>
              )}
              <div className="space-y-2">
                {parcelasConsultadas && parcelas?.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:border-border transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        p.status === "paga" ? "bg-emerald-400" :
                        p.status === "atrasada" ? "bg-red-400" :
                        p.status === "vencendo_hoje" ? "bg-yellow-400" : "bg-blue-400"
                      }`} />
                      <div>
                        <div className="text-sm text-foreground">
                          Parcela {p.numeroParcela}/{(p as any).numeroParcelas}
                          <span className="text-xs text-muted-foreground ml-2">{MODALIDADE_LABELS[(p as any).modalidade] ?? (p as any).modalidade}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Vence: {formatarData(p.dataVencimento)}
                          {p.dataPagamento && <span className="ml-2 text-emerald-400">· Pago: {formatarData(p.dataPagamento)}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(p.status)}`}>
                        {STATUS_PARCELA_LABELS[p.status] ?? p.status}
                      </span>
                      <div className="text-right">
                        <div className="text-sm font-medium text-foreground">{formatarMoeda(parseFloat(String(p.valorOriginal)))}</div>
                        {p.valorPago && parseFloat(String(p.valorPago)) > 0 && (
                          <div className="text-xs text-emerald-400">Pago: {formatarMoeda(parseFloat(String(p.valorPago)))}</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── ABA: DOCUMENTOS ── */}
        <TabsContent value="documentos" className="mt-4">
          {/* Input oculto para seleção de arquivos */}
          <input
            ref={docInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.xls,.xlsx,.txt"
            className="hidden"
            disabled={bloqueioDocumentos143}
            onChange={(e) => { if (ticketAtual(renderTicket143)) return handleAddDocumentos(e.target.files); }}
          />

          <Card className="border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <FileText className="h-4 w-4" /> Documentos {documentosInterpretaveis ? `(${documentos.length})` : "(não confirmado)"}
                </CardTitle>
                <Button
                  size="sm"
                  className="gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                  onClick={() => { if (ticketAtual(renderTicket143) && podeAlterar()) docInputRef.current?.click(); }}
                  disabled={bloqueioDocumentos143}
                >
                  {uploadVisivel143 ? (
                    <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Enviando...</>
                  ) : (
                    <><Upload className="h-3.5 w-3.5" /> Adicionar Documento</>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {updateDocumentosMutation.isError || observacaoUpload ? (
                <ObservacaoDisponibilidade109 tipo={updateDocumentosMutation.isError ? "operacao" : observacaoUpload!} compacta />
              ) : !documentosInterpretaveis ? <ObservacaoDisponibilidade109 tipo="arquivo" compacta /> : null}
              {!documentosInterpretaveis && <p className="text-xs text-muted-foreground mb-3">A informação registrada de anexos não pôde ser interpretada. Isso não confirma ausência ou perda de arquivos; confira antes de alterar anexos, sem salvar uma lista vazia para corrigir o aviso.</p>}
              {(releituraObrigatoria143 || observacaoUpload || updateDocumentosMutation.isError) && <div className="mb-3" role="status"><p>Resultado ainda não reconfirmado. Upload e remoção bloqueados até releitura própria fresca após esta tentativa.</p>{leituraButton143}</div>}
              <p className="text-xs text-muted-foreground mb-3">Upload e vínculo ao cadastro são etapas distintas. O total confirmado pode ser menor que o selecionado; confira os arquivos listados por leitura antes de repetir. Falha de resposta não comprova que a alteração deixou de ocorrer.</p>
              {(busy || releituraObrigatoria143 || updateDocumentosMutation.isError || observacaoUpload === "operacao") && <p className="text-xs text-muted-foreground mb-3" role="status">Aguarde a resposta e confira o cadastro e os anexos; não repita envio ou remoção por causa deste aviso.</p>}
              {documentosInterpretaveis && documentos.length === 0 && !busy && (
                <div className="text-center py-10">
                  <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhum anexo retornado na informação deste cadastro</p>
                  <p className="text-xs text-muted-foreground mt-1">Antes de adicionar, confira se há resultado anterior ainda não confirmado.</p>
                </div>
              )}
              {uploadVisivel143 && (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enviando arquivos...
                </div>
              )}
              <div className="space-y-2">
                {documentosInterpretaveis && documentos.map((doc: any, i: number) => {
                  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.url ?? "");
                  const ext = (doc.url ?? "").split(".").pop()?.toUpperCase() ?? "FILE";
                  return (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border/50 hover:border-border transition-colors group">
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {isImage ? (
                          <img src={doc.url} alt={doc.nome} className="w-10 h-10 object-cover" />
                        ) : (
                          <span className="text-xs font-bold text-muted-foreground">{ext}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-foreground truncate">{doc.descricao || doc.nome || "Documento"}</div>
                        <div className="text-xs text-muted-foreground">
                          {doc.tamanho ? `${(doc.tamanho / 1024).toFixed(0)} KB` : ""}
                          {doc.data ? ` · ${new Date(doc.data).toLocaleDateString('pt-BR')}` : ""}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => { if (callbackDocumentosAtual143() && !rereadRef.current.has(currentRef.current.scopeSignature)) window.open(doc.url, "_blank"); }}
                          title="Visualizar"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            if (!callbackDocumentosAtual143() || rereadRef.current.has(currentRef.current.scopeSignature)) return;
                            const a = document.createElement("a");
                            a.href = doc.url;
                            a.download = doc.nome || "documento";
                            a.click();
                          }}
                          title="Baixar"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-400 hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => { if (callbackDocumentosAtual143()) return handleRemoveDocumento(i); }}
                          disabled={bloqueioDocumentos143}
                          title="Remover"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
