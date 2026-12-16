import { operationalSessionStorage131 as sessionStorage } from '@/lib/dataGeneration131';
'use client';
import { arquivada51, contagensParcelas51, referenciaMonetaria51, statusContrato51, statusParcela51, REFERENCIA51 } from "@/lib/obrigacoes51Apresentacao";
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { hashKey } from '@tanstack/react-query';
import { z } from 'zod';
import { int32_51, hash51 } from '../../../shared/obrigacoes51';
import { useLocation, useParams } from 'wouter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  MessageCircle, AlertTriangle,
  Trash2, FileText, Send, ArrowLeft, Download, Loader2, History, Clock
} from 'lucide-react';
import { formatarMoeda, formatarData } from '../../../shared/finance';
import { trpc } from '@/lib/trpc';
import { badgeContrato, badgeParcela } from '@/lib/statusEmprestimoBadge';
import { DeleteEmprestimoDialog } from '@/components/DeleteEmprestimoDialog';
import { OperacoesObrigacao51 } from '@/components/OperacoesObrigacao51';
import { ManutencaoSucessor53 } from '@/components/ManutencaoSucessor53';
import { RecebimentoValidado } from '@/components/RecebimentoValidado';
import { ManutencaoJuros48 } from '@/components/ManutencaoJuros48';
import { ManutencaoCalendario } from '@/components/ManutencaoCalendario';
import { MultaManualAplicar } from '@/components/MultaManualOperacoes';
import { rotaReparcelamentoAtual } from '@/lib/legacyFinanceNavigation';
import { useAcoesListaEmprestimo62 } from '@/lib/useAcoesListaEmprestimo62';
import { idContratoAcao62 } from '@/lib/acoesListaEmprestimo62';
import { gerarComprovanteRecebimentoPDF79 } from '@/lib/gerarComprovante';
import { useComprovantes35Ro } from '@/lib/useComprovantes35Ro';
import { Comprovantes35Ro } from '@/components/Comprovantes35Ro';
import { ObservacaoDisponibilidade109 } from '@/components/ObservacaoDisponibilidade109';
import { GarantiasEmprestimo139 } from '@/components/GarantiasEmprestimo139';
import { Promessas143 } from '@/components/Promessas143';
import { ExcluirEmprestimo145 } from '@/components/ExcluirEmprestimo145';
import type { EntradaRecebimentoProspectivo, ResultadoRecebimentoProspectivo } from '../../../server/services/cicloEmprestimosRpc';
import type { EntradaRecebimentoLegado, ResultadoRecebimentoLegado } from '../../../server/services/recebimentosLegadosRpc';

type Consulta78 = {
  data?: unknown; error?: unknown; isError?: boolean; isPending?: boolean;
  isLoading?: boolean; isFetching?: boolean; isSuccess?: boolean;
  status?: string; fetchStatus?: string;
};
type Geracao78 = Readonly<{ identidade: string; epoch: number }>;
let epochHistorico78 = 0;
const sessaoHistorico78 = z.object({ ownerId: int32_51, sessionScope: hash51.refine(s => s.length === 64) }).strict();
const itemHistorico78 = z.object({
  id: int32_51, tipo: z.string(), descricao: z.string(),
  valorAnterior: z.string().nullable(), valorNovo: z.string().nullable(),
  createdAt: z.string().refine(s => Number.isFinite(Date.parse(s))),
}).strict();
const respostaHistorico78 = sessaoHistorico78.extend({
  contratoId: int32_51, itens: z.array(itemHistorico78).max(100),
}).strict().refine(s => new Set(s.itens.map(h => h.id)).size === s.itens.length);
const avisoHistorico78 = 'Registros legados de alterações; até 100 registros recentes. Esta lista pode não incluir operações dos fluxos atuais e não substitui a confirmação financeira por operação.';

function consultaPronta78(q: Consulta78): boolean {
  return !q.isError && !q.error && !q.isPending && !q.isLoading && !q.isFetching &&
    q.fetchStatus !== 'paused' && q.fetchStatus !== 'fetching' &&
    q.status !== 'pending' && q.status !== 'error' && q.isSuccess !== false && q.data !== undefined;
}

/** Apenas rótulo visual; não normaliza DTO, cotação ou valor financeiro. */
function moedaFicha109(value: number | string | null | undefined): string {
  return value == null || String(value).trim() === '' || !Number.isFinite(Number(value))
    ? 'Valor não confirmado' : formatarMoeda(value);
}

/** Somente identidade e leitura: nenhum journal, capacidade, writer ou invalidação. */
function useLeituraHistorico78(contratoId: number) {
  const flight = useRef<Geracao78 | null>(null);
  const auth = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnMount: false, refetchOnWindowFocus: true });
  const parsedOwner = int32_51.safeParse(auth.data?.id);
  const ownerId = parsedOwner.success ? parsedOwner.data : null;
  const authPronta = ownerId !== null && consultaPronta78(auth);
  const authDoRetry = !!flight.current && ownerId !== null && !auth.isError && !auth.error &&
    !auth.isPending && !auth.isLoading && auth.fetchStatus !== 'paused';
  const identidadeRef = useRef<Geracao78 | null>(null);
  const identidadeBase = `${ownerId ?? 'sem-auth'}:${contratoId}:`;
  const identidade = flight.current && identidadeRef.current?.identidade.startsWith(identidadeBase)
    ? identidadeRef.current.identidade : `${identidadeBase}${authPronta ? 'confirmada' : 'aguardando'}`;
  if (identidadeRef.current?.identidade !== identidade) {
    identidadeRef.current = Object.freeze({ identidade, epoch: ++epochHistorico78 });
  }
  const sessaoGeracao = identidadeRef.current!;
  const session = trpc.contratos.historicoSessao.useQuery(undefined, {
    enabled: authPronta && contratoId > 0, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: true,
    queryKeyHashFn: key => hashKey(['historico78-sessao', sessaoGeracao.epoch, ownerId, contratoId, key]),
    trpc: { abortOnUnmount: true },
  });
  const parsedSession = sessaoHistorico78.safeParse(session.data);
  const scope = parsedSession.success && parsedSession.data.ownerId === ownerId ? parsedSession.data : null;
  const pronta = authPronta && consultaPronta78(session) && scope !== null && contratoId > 0;
  const sessaoDoRetry = !!flight.current && !session.isError && !session.error &&
    !session.isPending && !session.isLoading && session.fetchStatus !== 'paused';
  // A própria sessão não inclui seu fetching na key: evita ciclo de remontagem.
  // As keys dos dados e callbacks, porém, são revogadas na revalidação externa.
  const frescorDados = (authPronta || authDoRetry) && (consultaPronta78(session) || sessaoDoRetry);
  const geracaoRef = useRef<Geracao78 | null>(null);
  const dadosBase = `${sessaoGeracao.epoch}:${scope?.ownerId ?? ''}:${scope?.sessionScope ?? ''}:${contratoId}:`;
  const identidadeDados = flight.current === geracaoRef.current && geracaoRef.current?.identidade.startsWith(dadosBase)
    ? geracaoRef.current.identidade : `${dadosBase}${frescorDados ? 'confirmada' : 'aguardando'}`;
  if (geracaoRef.current?.identidade !== identidadeDados) {
    geracaoRef.current = Object.freeze({ identidade: identidadeDados, epoch: ++epochHistorico78 });
  }
  const geracao = geracaoRef.current!;
  const live = useRef<Geracao78 | null>(null);
  live.current = geracao; // Revoga callbacks antigos no render, antes do cleanup.
  const [ocupada, setOcupada] = useState<Geracao78 | null>(null);
  const [falhaRetry, setFalhaRetry] = useState<Geracao78 | null>(null);
  useEffect(() => {
    live.current = geracao;
    return () => { if (live.current === geracao) live.current = null; };
  }, [geracao]);
  const busy = ocupada === geracao || flight.current === geracao;
  const options = {
    enabled: pronta || (busy && frescorDados && scope !== null && contratoId > 0),
    retry: false as const, staleTime: 0, gcTime: 0, refetchOnMount: 'always' as const,
    refetchOnWindowFocus: !busy,
    queryKeyHashFn: (key: readonly unknown[]) => hashKey(['historico78-dados', geracao.epoch, ownerId, scope?.sessionScope ?? null, contratoId, key]),
    trpc: { abortOnUnmount: true },
  };
  function conferirLeitura(source: { refetch: () => Promise<Consulta78> }, vigente: () => boolean = () => true, falhaFonte?: 'local35') {
    return async () => {
      const atual = () => live.current === geracao && vigente();
      if (!atual() || flight.current || ownerId === null || contratoId <= 0) return;
      flight.current = geracao; setOcupada(geracao); setFalhaRetry(null);
      let etapaFonte = false;
      try {
        const a = await auth.refetch();
        if (!atual()) return;
        if (!consultaPronta78(a) || a.data?.id !== ownerId) throw Error('Leitura não confirmada');
        const s = await session.refetch();
        if (!atual()) return;
        const fresh = sessaoHistorico78.safeParse(s.data);
        if (!consultaPronta78(s) || !fresh.success || fresh.data.ownerId !== ownerId ||
          !scope || fresh.data.sessionScope !== scope.sessionScope) throw Error('Leitura não confirmada');
        if (!atual()) return;
        etapaFonte = true; // Auth e sessão frescas confirmadas; só a fonte pode falhar localmente.
        const result = await source.refetch();
        if (!atual()) return;
        if (!consultaPronta78(result)) throw Error('Leitura não confirmada');
      } catch {
        if (atual()) {
          if (falhaFonte === 'local35' && etapaFonte) throw Error('Leitura da fonte não confirmada');
          setFalhaRetry(geracao);
        }
      } finally {
        if (flight.current === geracao) flight.current = null;
        // A seleção pode ser revogada sem trocar a geração compartilhada do pai.
        if (live.current === geracao) setOcupada(null);
      }
    };
  }
  const erro = !!auth.isError || !!auth.error || !!session.isError || !!session.error ||
    (authPronta && consultaPronta78(session) && !scope) || falhaRetry === geracao;
  return { auth, session, ownerId, scope, pronta, geracao, options, busy, erro, conferirLeitura };
}

function fichaPropria78(data: unknown, ownerId: number | null, contratoId: number): boolean {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const ficha = data as Record<string, unknown>;
  return ownerId !== null && ficha.id === contratoId &&
    ['ownerId', 'userId', 'user_id'].every(k => !(k in ficha) || ficha[k] === ownerId);
}

/** Observer persistente no pai; seleção revoga callbacks, não cria outra sessão. */
function useHistoricoConsulta78(contratoId: number, leitura: ReturnType<typeof useLeituraHistorico78>, ativa: boolean, fichaPronta: boolean) {
  const selecaoRef = useRef<Readonly<{ geracao: Geracao78; ativa: boolean; fichaPronta: boolean }> | null>(null);
  if (!selecaoRef.current || selecaoRef.current.geracao !== leitura.geracao ||
    selecaoRef.current.ativa !== ativa || selecaoRef.current.fichaPronta !== fichaPronta) {
    selecaoRef.current = Object.freeze({ geracao: leitura.geracao, ativa, fichaPronta });
  }
  const selecao = selecaoRef.current!;
  useEffect(() => {
    selecaoRef.current = selecao;
    return () => { if (selecaoRef.current === selecao) selecaoRef.current = null; };
  }, [selecao]);
  const query = trpc.contratos.historico.useQuery(
    { contratoId, ownerId: leitura.ownerId ?? 0, sessionScope: leitura.scope?.sessionScope ?? '' },
    { ...leitura.options, enabled: ativa && fichaPronta && leitura.options.enabled }
  );
  const retry = leitura.conferirLeitura(query, () =>
    selecaoRef.current === selecao && selecao.ativa && selecao.fichaPronta);
  return { query, retry };
}

// Equivalentes puros dos schemas/normalizadores22 e0034 lidos: os módulos server
// importam TRPCError (22 também emprestimosRpc). Somente seus tipos são importados.
function dataCivilLocal79(value: string, permitirAnoZero = false): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ano = Number(value.slice(0, 4)), mes = Number(value.slice(5, 7)), dia = Number(value.slice(8, 10));
  if (ano < (permitirAnoZero ? 0 : 1) || ano > 9999 || mes < 1 || mes > 12 || dia < 1) return false;
  const bissexto = ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
  return dia <= [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1]!;
}
const idLocal79 = z.number().int().positive().max(2147483647);
const dinheiroLocal79 = z.string().regex(/^(0|[1-9]\d{0,9})\.\d{2}$/);
const hashLocal79 = z.string().regex(/^[0-9a-f]{64}$/);
const dateLegadoLocal79 = z.string().refine(value => dataCivilLocal79(value, true));
const date22Local79 = dateLegadoLocal79.refine(value => value >= '1900-01-01');
const entrada22Local79 = z.object({
  contratoId: idLocal79, parcelaId: idLocal79, idempotencyKey: z.string().uuid(),
  valorRecebido: dinheiroLocal79, totalExigido: dinheiroLocal79, dataPagamento: date22Local79,
  estadoHash: hashLocal79, modo: z.enum(['integral', 'parcial']), observacoes: z.string().max(1000).optional(),
}).strict().superRefine((v, ctx) => {
  if (!dinheiroLocal79.safeParse(v.valorRecebido).success || !dinheiroLocal79.safeParse(v.totalExigido).success) return;
  const pago = BigInt(v.valorRecebido.replace('.', '')), total = BigInt(v.totalExigido.replace('.', ''));
  if (pago <= BigInt(0) || total <= BigInt(0) || (v.modo === 'integral' ? pago !== total : pago >= total))
    ctx.addIssue({ code: 'custom', message: 'Intenção inválida' });
});
const entradaLegadoLocal79 = z.object({
  contratoId: idLocal79, parcelaId: idLocal79, contaCaixaId: idLocal79, idempotencyKey: z.string().uuid(),
  estadoHash: hashLocal79, regra: z.literal('recebimento_legado_sem_recalculo_v1'),
  totalExigido: dinheiroLocal79, valorRecebido: dinheiroLocal79, dataPagamento: dateLegadoLocal79,
  observacoes: z.string().max(1000).optional(),
}).strict().superRefine((v, ctx) => {
  if (v.totalExigido === '0.00' || v.valorRecebido !== v.totalExigido)
    ctx.addIssue({ code: 'custom', message: 'Intenção inválida' });
});
const resultado22Local79 = z.object({
  success: z.literal(true), repetida: z.boolean(), operationId: z.string().uuid(),
  contratoId: idLocal79, parcelaId: idLocal79, transacaoCaixaId: z.string().regex(/^[1-9]\d{0,18}$/),
  contaCaixaId: idLocal79, valorRecebido: dinheiroLocal79, totalExigido: dinheiroLocal79,
  saldoResidual: dinheiroLocal79, valorPagoAcumulado: dinheiroLocal79,
  status: z.enum(['paga', 'parcial']), contratoStatus: z.enum(['ativo', 'quitado']),
  dataPagamento: date22Local79, regra: z.literal('recebimento_defaults_brt_v1'),
}).strict();
const resultadoLegadoLocal79 = z.object({
  contratoId: idLocal79, parcelaId: idLocal79, contaCaixaId: idLocal79,
  success: z.literal(true), repetida: z.boolean(), operationId: z.string().uuid(),
  transacaoCaixaId: z.string().regex(/^[1-9]\d{0,9}$/), valorRecebido: dinheiroLocal79,
  totalExigido: dinheiroLocal79, valorPagoAcumulado: dinheiroLocal79,
  saldoResidual: z.literal('0.00'), status: z.literal('paga'), contratoStatus: z.enum(['ativo', 'atrasado', 'quitado']),
  dataPagamento: dateLegadoLocal79, regra: z.literal('recebimento_legado_sem_recalculo_v1'),
}).strict();
function normalizar22Local79(value: unknown, input: EntradaRecebimentoProspectivo): ResultadoRecebimentoProspectivo {
  const r = resultado22Local79.parse(value), cents = (v: string) => BigInt(v.replace('.', ''));
  if (r.contratoId !== input.contratoId || r.parcelaId !== input.parcelaId || r.dataPagamento !== input.dataPagamento ||
    r.valorRecebido !== input.valorRecebido || r.totalExigido !== input.totalExigido ||
    cents(r.saldoResidual) !== cents(input.totalExigido) - cents(input.valorRecebido) ||
    (r.status === 'paga') !== (cents(r.saldoResidual) === BigInt(0)) ||
    (input.modo === 'integral') !== (r.status === 'paga') || cents(r.valorPagoAcumulado) < cents(r.valorRecebido) ||
    (r.contratoStatus === 'quitado' && r.status !== 'paga') || BigInt(r.transacaoCaixaId) > BigInt('9223372036854775807'))
    throw Error('Referência inválida');
  return r;
}
function normalizarLegadoLocal79(value: unknown, i: EntradaRecebimentoLegado): ResultadoRecebimentoLegado {
  const r = resultadoLegadoLocal79.parse(value);
  if (r.contratoId !== i.contratoId || r.parcelaId !== i.parcelaId || r.contaCaixaId !== i.contaCaixaId ||
    r.valorRecebido !== i.valorRecebido || r.totalExigido !== i.totalExigido || r.valorPagoAcumulado !== i.valorRecebido ||
    r.dataPagamento !== i.dataPagamento || BigInt(r.transacaoCaixaId) > BigInt(2147483647)) throw Error('Referência inválida');
  return r;
}
const referenciaLocal79 = z.object({
  familia: z.enum(['prospectivo', 'legado']), operationId: z.string().uuid(),
  contratoId: idLocal79, parcelaId: idLocal79, clienteId: idLocal79, ownerId: idLocal79, sessionScope: hashLocal79,
}).strict();
type Referencia79 = Readonly<z.infer<typeof referenciaLocal79>>;
// Espelho exato do braço comprovado do DTO79. Não importa service/notificações.
  const comprovadoLocal79 = referenciaLocal79.extend({
  version: z.literal('comprovante_recebimento_v1'), status: z.literal('comprovado'),
  valorRecebido: z.string().regex(/^(0|[1-9][0-9]{0,12})\.[0-9]{2}$/).refine(value => value !== '0.00'),
  dataPagamento: z.string().refine(value => dataCivilLocal79(value)),
}).strict();

function lerReferenciaPreservada79(input: {
  familia: unknown; chave: string; texto: string | null; ownerId: number; sessionScope: string;
  contratoId: number; parcelaId: number; clienteId: number;
}): Referencia79 | null {
  try {
    const contexto = referenciaLocal79.omit({ operationId: true }).parse({
      familia: input.familia, contratoId: input.contratoId, parcelaId: input.parcelaId,
      clienteId: input.clienteId, ownerId: input.ownerId, sessionScope: input.sessionScope,
    });
    const chave = contexto.familia === 'prospectivo'
      ? `cobrapro:ciclo:v1:${contexto.ownerId}:receber:${contexto.parcelaId}`
      : `cobrapro:legado:v1:${contexto.ownerId}:${contexto.contratoId}:${contexto.parcelaId}`;
    if (input.chave !== chave || typeof input.texto !== 'string' || !input.texto) return null;
    const value = JSON.parse(input.texto);
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.versao !== 1 || value.confirmacao == null) return null;
    const payload = contexto.familia === 'prospectivo' ? entrada22Local79.parse(value.payload) : entradaLegadoLocal79.parse(value.payload);
    if (payload.contratoId !== contexto.contratoId || payload.parcelaId !== contexto.parcelaId) return null;
    const confirmacao = contexto.familia === 'prospectivo'
      ? normalizar22Local79(value.confirmacao, payload as EntradaRecebimentoProspectivo)
      : normalizarLegadoLocal79(value.confirmacao, payload as EntradaRecebimentoLegado);
    return Object.freeze(referenciaLocal79.parse({ ...contexto, operationId: confirmacao.operationId }));
  } catch { return null; }
}

let epochComprovante79 = 0;
type TicketComprovante79 = Readonly<{ key: string; epoch: number; card: unknown }>;
function fichaContextual79(ficha: Consulta78, ref: Referencia79 | null, contratoId: number, clienteId: number): boolean {
  if (!ref || !consultaPronta78(ficha) || !fichaPropria78(ficha.data, ref.ownerId, contratoId)) return false;
  const data = ficha.data as Record<string, unknown>;
  if (data.clienteId !== clienteId || ref.clienteId !== clienteId || ref.contratoId !== contratoId ||
    ('sessionScope' in data && data.sessionScope !== ref.sessionScope) || !Array.isArray(data.todasParcelas)) return false;
  const parcelas = data.todasParcelas as Record<string, unknown>[];
  return parcelas.every(p => p && typeof p === 'object' && idLocal79.safeParse(p.id).success &&
    ['contratoId', 'contrato_id', 'emprestimo_id'].every(k => !(k in p) || p[k] === contratoId) &&
    ['ownerId', 'userId', 'user_id'].every(k => !(k in p) || p[k] === ref.ownerId)) &&
    new Set(parcelas.map(p => p.id)).size === parcelas.length && parcelas.some(p => p.id === ref.parcelaId);
}

/** Flight79 usa a conferência78 byte-preservada, sem reconsultar ficha/cotação. */
function useComprovante79(input: {
  contratoId: number; clienteId: number; leitura: ReturnType<typeof useLeituraHistorico78>;
  ficha: Consulta78; ativa: boolean; referencia: Referencia79 | null | undefined;
}) {
  const { contratoId, clienteId, leitura, ficha, ativa } = input;
  const parsed = referenciaLocal79.safeParse(input.referencia);
  const ref = parsed.success ? Object.freeze(parsed.data) : null;
  const flight = useRef<{ ticket: TicketComprovante79; etapa: 'auth' | 'sessao' | 'prova' | 'pdf';
    authObservada?: Consulta78; sessaoObservada?: Consulta78 } | null>(null);
  const ticketRef = useRef<TicketComprovante79 | null>(null);
  const live = useRef<TicketComprovante79 | null>(null);
  const latest = useRef(input); latest.current = input;
  const proprioFlight = !!flight.current && flight.current.ticket === ticketRef.current;
  // conferirLeitura78 mantém o seu ticket durante estes dois refetchs. A sessão
  // só pertence ao flight79 depois que o observer de auth voltou a pronto.
  if (proprioFlight && flight.current?.etapa === 'auth' && consultaPronta78(leitura.auth) &&
    (leitura.session.isFetching || leitura.session.fetchStatus === 'fetching')) flight.current.etapa = 'sessao';
  const fetchingProprio = (q: Consulta78, etapa: 'auth' | 'sessao') => proprioFlight && flight.current?.etapa === etapa &&
    consultaPronta78({ ...q, isFetching: false, fetchStatus: q.fetchStatus === 'fetching' ? 'idle' : q.fetchStatus });
  const authPronta = consultaPronta78(leitura.auth) || fetchingProprio(leitura.auth, 'auth');
  const sessaoPronta = consultaPronta78(leitura.session) || fetchingProprio(leitura.session, 'sessao');
  if (flight.current && fetchingProprio(leitura.auth, 'auth') && !consultaPronta78(leitura.auth))
    flight.current.authObservada = leitura.auth;
  if (flight.current && fetchingProprio(leitura.session, 'sessao') && !consultaPronta78(leitura.session))
    flight.current.sessaoObservada = leitura.session;
  const session = sessaoHistorico78.safeParse(leitura.session.data);
  const contextual = !!ref && ref.ownerId === leitura.ownerId && leitura.auth.data?.id === ref.ownerId &&
    session.success && session.data.ownerId === ref.ownerId && session.data.sessionScope === ref.sessionScope &&
    leitura.scope?.sessionScope === ref.sessionScope && fichaContextual79(ficha, ref, contratoId, clienteId);
  let cardKey = 'invalida';
  try { cardKey = JSON.stringify(ficha.data); } catch { /* fecha snapshot não serializável */ }
  const pronta = cardKey !== 'invalida' && ativa && contextual && authPronta && sessaoPronta && !leitura.erro && (!leitura.busy || proprioFlight);
  const key = JSON.stringify([leitura.geracao.epoch, contratoId, clienteId, ativa, ref, pronta, cardKey]);
  if (!ticketRef.current || ticketRef.current.key !== key || ticketRef.current.card !== ficha.data)
    ticketRef.current = Object.freeze({ key, epoch: ++epochComprovante79, card: ficha.data });
  const ticket = ticketRef.current!;
  live.current = ticket; // Revogação no render, inclusive ABA, antes dos effects.
  const [ocupada, setOcupada] = useState<TicketComprovante79 | null>(null);
  const [falha, setFalha] = useState<TicketComprovante79 | null>(null);
  useEffect(() => {
    if (ticketRef.current === ticket) live.current = ticket;
    return () => { if (live.current === ticket) live.current = null; };
  }, [ticket]);
  const query = trpc.recebimentosLegados.comprovante.useQuery(
    ref ?? { familia: 'prospectivo', operationId: '', contratoId, parcelaId: 0, clienteId, ownerId: 0, sessionScope: '' },
    { enabled: false, retry: false, staleTime: 0, gcTime: 0, refetchOnMount: false, refetchOnWindowFocus: false,
      queryKeyHashFn: key => hashKey(['comprovante79', ticket.epoch, ref, contratoId, clienteId, key]),
      trpc: { abortOnUnmount: true } }
  );
  async function gerar() {
    const vigente = () => {
      if (live.current !== ticket || ticketRef.current !== ticket || !pronta || !ref) return false;
      const atual = latest.current;
      // Reconfere também mutações in-place da ficha, não só identidade do objeto.
      let snapshotAtual: string; try { snapshotAtual = JSON.stringify(atual.ficha.data); } catch { return false; }
      const selecao = referenciaLocal79.safeParse(atual.referencia);
      const identidade = sessaoHistorico78.safeParse(atual.leitura.session.data);
      const tolerarFetching = (q: Consulta78, etapa: 'auth' | 'sessao') => flight.current?.ticket === ticket &&
        (flight.current.etapa === etapa || q === (etapa === 'auth' ? flight.current.authObservada : flight.current.sessaoObservada)) &&
        consultaPronta78({ ...q, isFetching: false,
          fetchStatus: q.fetchStatus === 'fetching' ? 'idle' : q.fetchStatus });
      return atual.ativa && atual.contratoId === contratoId && atual.clienteId === clienteId &&
        selecao.success && Object.entries(ref).every(([k, v]) => selecao.data[k as keyof Referencia79] === v) &&
        atual.leitura.auth.data?.id === ref.ownerId && atual.leitura.ownerId === ref.ownerId && identidade.success &&
        identidade.data.ownerId === ref.ownerId && identidade.data.sessionScope === ref.sessionScope && !atual.leitura.erro &&
        (consultaPronta78(atual.leitura.auth) || tolerarFetching(atual.leitura.auth, 'auth')) &&
        (consultaPronta78(atual.leitura.session) || tolerarFetching(atual.leitura.session, 'sessao')) &&
        atual.leitura.geracao === leitura.geracao && snapshotAtual === cardKey && atual.ficha.data === ticket.card &&
        fichaContextual79(atual.ficha, ref, contratoId, clienteId);
    };
    if (!vigente() || flight.current || leitura.busy || !leitura.pronta || !ref) return;
    const trabalho = { ticket, etapa: 'auth' as 'auth' | 'sessao' | 'prova' | 'pdf' };
    flight.current = trabalho; setOcupada(ticket); setFalha(null);
    let resposta: Consulta78 | undefined;
    try {
      // Refetchs78 já validam auth e scope frescos entre awaits, sem wrappers,
      // sem alterar o controller78 e sem buscar a ficha financeira.
      // O source só é alcançado depois da confirmação78 das duas identidades.
      const source = { refetch: async () => {
        trabalho.etapa = 'prova';
        if (!vigente()) throw Error('Leitura não confirmada');
        const r = await query.refetch();
        if (!vigente()) throw Error('Leitura não confirmada');
        resposta = r; return r;
      } };
      await leitura.conferirLeitura(source, vigente)();
      if (!vigente()) return;
      if (!resposta || !consultaPronta78(resposta)) throw Error('Leitura não confirmada');
      const prova = comprovadoLocal79.parse(resposta.data);
      if (!Object.entries(ref).every(([k, v]) => prova[k as keyof typeof prova] === v)) throw Error('Leitura não confirmada');
      trabalho.etapa = 'pdf';
      if (!vigente()) return;
      const gerado = await gerarComprovanteRecebimentoPDF79(Object.freeze(prova), { vigente });
      if (!vigente()) return;
      if (gerado !== true) throw Error('PDF não confirmado');
      toast.success('Comprovante de recebimento gerado para a operação selecionada.');
    } catch {
      if (vigente()) { setFalha(ticket); toast.error('Comprovante indisponível: a referência e a prova precisam ser confirmadas na sessão atual. Nenhuma operação financeira foi executada.'); }
    } finally {
      if (flight.current === trabalho) flight.current = null;
      if (live.current === ticket) setOcupada(null);
    }
  }
  return { gerar, pronta: pronta && !!ref, ocupada: ocupada === ticket || proprioFlight, erro: falha === ticket };
}

// Calendário46 posterior à manutenção48 preserva valores atuais, somente após prova fechada criação25→46/48.
export default function EmprestimoDetalhes() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [aba, setAba] = useState<'etiqueta' | 'detalhes' | 'comprovante' | 'historico'>('etiqueta');
  const { id } = useParams<{ id: string }>();
  const emprestimoId = idContratoAcao62(id) ?? 0;

  const [modalDeletar, setModalDeletar] = useState(false);
  const [loadingWpp, setLoadingWpp] = useState(false);
  const [selecao79, setSelecao79] = useState({ contexto: '', familia: '', parcela: '', operationId: '' });
  const [preservada79, setPreservada79] = useState<{ contexto: string; chave: string; referencia: Referencia79 | null } | null>(null);
  const [filtroStatus, setFiltroStatus] = useState<'todas' | 'pendente' | 'paga' | 'atrasada' | 'cancelada' | 'arquivada'>('todas');

  const utils = trpc.useUtils();
  const { data: config } = trpc.configuracoes.get.useQuery();

  const leitura78 = useLeituraHistorico78(emprestimoId);
  const ficha78 = trpc.contratos.obterDetalhes.useQuery(
    { id: emprestimoId },
    leitura78.options
  );
  const { isPending, isLoading, isFetching, refetch } = ficha78;
  const propria78 = ficha78.data === null || fichaPropria78(ficha78.data, leitura78.ownerId, emprestimoId);
  const isError = ficha78.isError || leitura78.erro || (consultaPronta78(ficha78) && !propria78);
  const emprestimo = leitura78.pronta && consultaPronta78(ficha78) && propria78 && !leitura78.busy ? ficha78.data : undefined;
  const historico78 = useHistoricoConsulta78(emprestimoId, leitura78, aba === 'historico', consultaPronta78(ficha78) && propria78 && ficha78.data !== null);
  const repetirFicha78 = leitura78.conferirLeitura(ficha78);
  useAcoesListaEmprestimo62({ id, emprestimo, isPending, isLoading, isError, isFetching });
  // Host estável: a ficha pode ser mascarada por loading/erro durante a
  // revalidação, mas a posse RAM do painel não deve ser desmontada.
  const promessasScopeRef = useRef<{ ownerId: number; sessionScope: string } | null>(null);
  if (leitura78.scope) promessasScopeRef.current = leitura78.scope;
  const promessasScope = promessasScopeRef.current;
  const promessasHost = promessasScope ? (
    <div className="space-y-4">
    <Promessas143 key={`promessas143:${promessasScope.ownerId}:${promessasScope.sessionScope}:${emprestimoId}`}
      ownerId={promessasScope.ownerId} sessionScope={promessasScope.sessionScope} contratoId={emprestimoId}
      scopeConfirmed={!!leitura78.scope && leitura78.pronta && !leitura78.busy && !leitura78.erro} />
    <ExcluirEmprestimo145 key={`excluir145:${promessasScope.ownerId}:${promessasScope.sessionScope}:${emprestimoId}`}
      ownerId={promessasScope.ownerId} sessionScope={promessasScope.sessionScope} contratoId={emprestimoId}
      scopeConfirmed={!!leitura78.scope && leitura78.pronta && !leitura78.busy && !leitura78.erro} />
    </div>
  ) : null;
  const cliente79 = idLocal79.safeParse(ficha78.data?.clienteId);
  const clienteId79 = cliente79.success ? cliente79.data : 0;
  const contexto79 = JSON.stringify([leitura78.geracao.epoch, leitura78.ownerId, leitura78.scope?.sessionScope, emprestimoId, clienteId79]);
  const selecionada79 = selecao79.contexto === contexto79 ? selecao79 : { contexto: contexto79, familia: '', parcela: '', operationId: '' };
  const parcelas79 = consultaPronta78(ficha78) && propria78 && Array.isArray(ficha78.data?.todasParcelas)
    ? ficha78.data.todasParcelas.filter((p: { id: number }) => idLocal79.safeParse(p.id).success) : [];
  const parcelaId79 = idContratoAcao62(selecionada79.parcela) ?? 0;
  const chave79 = emprestimoId > 0 && clienteId79 > 0 && leitura78.ownerId !== null && leitura78.scope &&
    parcelas79.some((p: { id: number }) => p.id === parcelaId79)
    ? selecionada79.familia === 'prospectivo' ? `cobrapro:ciclo:v1:${leitura78.ownerId}:receber:${parcelaId79}`
      : selecionada79.familia === 'legado' ? `cobrapro:legado:v1:${leitura78.ownerId}:${emprestimoId}:${parcelaId79}` : '' : '';
  useEffect(() => {
    if (chave79 && aba === 'comprovante') {
      let referencia: Referencia79 | null = null;
      try {
        referencia = lerReferenciaPreservada79({ familia: selecionada79.familia, chave: chave79,
          texto: sessionStorage.getItem(chave79), ownerId: leitura78.ownerId!, sessionScope: leitura78.scope!.sessionScope,
          contratoId: emprestimoId, parcelaId: parcelaId79, clienteId: clienteId79 });
      } catch { /* Storage é só pista; indisponível não autoriza fallback. */ }
      setPreservada79({ contexto: contexto79, chave: chave79, referencia });
    }
  }, [contexto79, chave79, aba]);
  const disponivel79 = preservada79?.contexto === contexto79 && preservada79.chave === chave79 ? preservada79.referencia : null;
  const referencia79 = disponivel79?.operationId === selecionada79.operationId ? disponivel79 : null;
  const comprovante79 = useComprovante79({ contratoId: emprestimoId, clienteId: clienteId79,
    leitura: leitura78, ficha: ficha78, ativa: aba === 'comprovante', referencia: referencia79 });
  const comprovantes35 = useComprovantes35Ro({ contratoId: emprestimoId, clienteId: clienteId79,
    leitura: leitura78, ficha: ficha78, ativa: aba === 'comprovante' });
  const gerandoPDF = comprovante79.ocupada;

  // Pending/paused e ausência de resposta não comprovam exclusão do contrato.
  const registroDetectado109 = leitura78.pronta && !leitura78.busy && consultaPronta78(ficha78) &&
    fichaPropria78(ficha78.data, leitura78.ownerId, emprestimoId);
  const leituraEmAndamento = emprestimoId > 0 && !isError && (
    isLoading || isPending || emprestimo === undefined || (isFetching && emprestimo === null)
  );
  if (leituraEmAndamento) {
    return (
      <div className="space-y-6">
        {promessasHost}
        <p role="status" aria-live="polite">Carregando ficha do empréstimo...</p>
        <p className="text-sm text-muted-foreground">A leitura ainda não foi confirmada. Aguarde ou volte para Empréstimos; não recadastre a dívida nem repita operações financeiras por este aviso.</p>
        <div className="animate-pulse space-y-4">
          <div className="h-12 bg-muted rounded-lg" />
          <div className="h-48 bg-muted rounded-lg" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={isFetching || leitura78.busy} onClick={repetirFicha78}>Reconsultar ficha</Button>
          <Button variant="outline" onClick={() => setLocation('/emprestimos')}>Voltar para Empréstimos</Button>
        </div>
      </div>
    );
  }

  if (isError) {
    return <div role="alert" className="space-y-4 rounded-lg border p-4">
      {promessasHost}
      <ObservacaoDisponibilidade109 tipo="consulta" compacta />
      <p>Não foi possível carregar a ficha do empréstimo. A consulta precisa ser conferida; isso não significa que o contrato foi apagado. Não cadastre novamente a mesma dívida.</p>
      <p>Não foi possível validar os dados ou vínculos necessários nesta consulta; nenhum saldo ou elegibilidade pode ser concluído por esta falha.</p>
      <Button variant="outline" disabled={isFetching || leitura78.busy} onClick={repetirFicha78}>Reconsultar ficha</Button>
      <Button variant="outline" onClick={() => setLocation('/emprestimos')}>Voltar para Empréstimos</Button>
    </div>;
  }

  if (!emprestimo) {
    return (
      <div className="text-center py-16">
        {promessasHost}
        <p className="text-muted-foreground mb-4">{emprestimoId === 0
          ? 'O endereço tem identificação inválida. Volte para Empréstimos e abra a ficha pela lista.'
          : 'Nenhum empréstimo foi localizado para esta identificação na conta consultada. Isso não comprova exclusão ou inexistência em outra conta. Não recadastre a dívida por este resultado.'}</p>
        <Button onClick={() => setLocation('/emprestimos')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar para Empréstimos
        </Button>
      </div>
    );
  }

  const contagens = contagensParcelas51(emprestimo.todasParcelas ?? []);
  const diasAtraso = emprestimo.parcelasComAtraso?.[0]?.diasAtraso ?? 0;
  const jurosAtraso = emprestimo.parcelasComAtraso?.[0]?.jurosAtraso ?? 0;
  const isAtrasado = diasAtraso > 0;
  const statusBadge = badgeContrato(statusContrato51(emprestimo), isAtrasado);
  const parcela = emprestimo.todasParcelas?.find((p: any) => ['pendente', 'atrasada', 'vencendo_hoje', 'parcial'].includes(p.status)) ?? emprestimo.todasParcelas?.find((p: any) => ['paga', 'pago'].includes(p.status));
  const parcelasConfirmadas109 = Array.isArray(emprestimo.todasParcelas);
  const atrasoConfirmado109 = Array.isArray(emprestimo.parcelasComAtraso) && emprestimo.parcelasComAtraso.every((p: any) =>
    typeof p.diasAtraso === 'number' && Number.isFinite(p.diasAtraso) && typeof p.jurosAtraso === 'number' && Number.isFinite(p.jurosAtraso));
  const abertasConfirmadas109 = typeof emprestimo.parcelasAbertas === 'number' && Number.isSafeInteger(emprestimo.parcelasAbertas) && emprestimo.parcelasAbertas >= 0;
  const apresentacaoParcial109 = !parcelasConfirmadas109 || !atrasoConfirmado109 || !abertasConfirmadas109 ||
    [emprestimo.totalReceber, emprestimo.totalPago, emprestimo.valorPrincipal, emprestimo.lucroPrevisto,
      emprestimo.lucroRealizado, emprestimo.valorJurosParcela].some(value => value == null || String(value).trim() === '' || !Number.isFinite(Number(value)));
  const estadoFinanceiroConfirmado109 = typeof emprestimo.arquivado === 'boolean' &&
    ['ativo', 'quitado', 'encerrado_por_cancelamento'].includes(String(emprestimo.statusObrigacao));
  const atualizarFinanceiro = () => {
    void refetch();
    void utils.contratos.listComParcelas.invalidate();
    void utils.dashboard.invalidate();
    void utils.caixa.invalidate();
    void utils.parcelas.invalidate();
  };
  const handleWhatsApp = async (tipo: 'atraso' | 'preventivo' = 'atraso') => {
    if (emprestimo.arquivado || emprestimo.statusObrigacao !== 'ativo') { toast.info('Cobrança indisponível para obrigação encerrada ou não confirmada.'); return; }
    if (!emprestimo.clienteWhatsapp) { toast.error(t('toast_error.telefone_whatsapp_não_cadastrado')); return; }
    setLoadingWpp(true);
    try {
      const result = await utils.client.whatsapp.gerarMensagemContrato.query({
        contratoId: emprestimo.id,
        tipo,
      });
      if (result.whatsappUrl) {
        window.open(result.whatsappUrl, '_blank');
      } else {
        toast.error(t('toast_error.não_foi_possível_gerar_o_link_do_whatsap'));
      }
    } catch {
      const msg = tipo === 'atraso'
        ? `⚠️ Olá ${emprestimo.clienteNome}, você tem parcela(s) em atraso. Favor regularizar o quanto antes.`
        : `🟢 Olá ${emprestimo.clienteNome}! Lembrete: você tem parcela vencendo em breve. Fique em dia!`;
      const url = `https://wa.me/55${emprestimo.clienteWhatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank');
    } finally {
      setLoadingWpp(false);
    }
  };

  const handleGerarComprovante = async () => {
    if (aba !== 'comprovante') { setAba('comprovante'); return; }
    if (!referencia79 || !comprovante79.pronta || gerandoPDF) return;
    await comprovante79.gerar();
  };

  return (
    <div id="manutencao-financeira" className="space-y-6 min-w-0">
      {promessasHost}
      {apresentacaoParcial109 ? <ObservacaoDisponibilidade109 tipo="parcial" compacta />
        : !estadoFinanceiroConfirmado109 ? <ObservacaoDisponibilidade109 tipo={registroDetectado109 ? 'registro' : 'consulta'} compacta />
        : aba === 'comprovante' && comprovante79.erro ? <ObservacaoDisponibilidade109 tipo="arquivo" compacta /> : null}
      {/* Identificação da ficha */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <Button variant="ghost" size="icon" aria-label="Voltar para Empréstimos" className="shrink-0" onClick={() => setLocation('/emprestimos')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground mb-1">Empréstimo #{emprestimo.id}</p>
            <h1 className="font-display text-2xl sm:text-3xl text-foreground tracking-wide break-words [overflow-wrap:anywhere]">{emprestimo.clienteNome}</h1>
            <p className="text-sm text-muted-foreground mt-1">{emprestimo.modalidade}</p>
          </div>
        </div>
        <Badge variant={statusBadge.variant} className="whitespace-normal">
          {statusBadge.label}{emprestimo.arquivado ? ' · Arquivado' : ''}
        </Badge>
      </div>

      {/* Resumo: valores e próxima parcela do reader, sem novo cálculo. */}
      <section aria-label="Resumo do empréstimo" className="rounded-xl border border-primary/20 bg-card text-card-foreground p-4 sm:p-6 space-y-5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="min-w-0 sm:col-span-1">
            <h2 className="text-sm text-muted-foreground mb-2">Saldo a receber</h2>
            <p className="text-3xl sm:text-4xl font-bold tracking-tight break-words [overflow-wrap:anywhere]">{moedaFicha109(emprestimo.totalReceber)}</p>
            <p className="text-xs text-muted-foreground mt-2">Valor apresentado na ficha. A operação confere o valor de recebimento.</p>
          </div>
          <div className="min-w-0">
            <h2 className="text-sm text-muted-foreground mb-2">Próximo vencimento</h2>
            <p className="text-xl font-semibold break-words">{typeof emprestimo.proximaParcela?.data_vencimento === 'string' && dataCivilLocal79(emprestimo.proximaParcela.data_vencimento)
              ? formatarData(emprestimo.proximaParcela.data_vencimento)
              : emprestimo.proximaParcela === null ? 'Sem parcela em aberto' : 'Vencimento não confirmado'}</p>
            <p className="text-xs text-muted-foreground mt-2">Próxima parcela operacional da consulta, inclusive vencida. Ausência de vencimento não confirma quitação.</p>
          </div>
          <div className="min-w-0">
            <h2 className="text-sm text-muted-foreground mb-2">Parcelas</h2>
            <p className="text-xl font-semibold">{abertasConfirmadas109 ? `${emprestimo.parcelasAbertas} em aberto` : 'Contagem não confirmada'}</p>
            <p className="text-xs text-muted-foreground mt-2">{parcelasConfirmadas109 ? `${contagens.pagas} pagas reais · ${emprestimo.todasParcelas.length} no total` : 'Lista de parcelas não confirmada'}</p>
            <Button variant="outline" size="sm" className="mt-3 min-h-11" onClick={() => setAba('detalhes')}>Ver parcelas</Button>
          </div>
        </div>
        <div id="receber-conferir" tabIndex={-1} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&>button]:min-h-11 [&>button]:w-full sm:[&>button]:w-auto">
          <div className="min-w-0">
            <p className="font-semibold">Recebimento</p>
            <p className="text-sm text-muted-foreground">Confira a parcela, os valores e a conta antes de confirmar.</p>
          </div>
          {parcela ? <RecebimentoValidado contratoId={emprestimo.id} parcelaId={parcela.id} permitirRenovacao revalidarSessaoAoMontar={false} onSuccess={atualizarFinanceiro} /> :
            <p className="text-sm text-muted-foreground">Nenhuma parcela disponível para receber nesta ficha. Abra a aba Detalhes para conferir as parcelas; nenhuma parcela será escolhida pelo atalho.</p>}
        </div>
      </section>

      <details className="rounded-lg border bg-card text-card-foreground p-3">
        <summary className="cursor-pointer text-sm font-medium min-h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Composição e encargos</summary>
        <div className="space-y-3 mt-3">
        <div className="p-6 rounded-lg bg-gradient-to-br from-orange-500/10 to-yellow-500/10 border border-orange-500/20">
          <p className="text-sm text-muted-foreground mb-2">Juros por Atraso</p>
          <p className="text-4xl font-bold text-orange-400 mb-1">{!atrasoConfirmado109 ? 'Valor não confirmado' : isAtrasado ? moedaFicha109(jurosAtraso) : 'R$ 0,00'}</p>
          <p className="text-xs text-muted-foreground">{!atrasoConfirmado109 ? 'Situação de atraso não confirmada' : emprestimo.status !== 'ativo' ? statusBadge.label : isAtrasado ? `${diasAtraso} dias de atraso` : 'Em dia'}</p>
        </div>
      <section aria-label="Composição da obrigação" className="rounded-lg border p-3 text-sm space-y-1">
        <p>Obrigação registrada51: {referenciaMonetaria51(emprestimo.obrigacaoAtual)}</p>
        <p>A — obrigação adicional não desembolsada: {referenciaMonetaria51(emprestimo.obrigacaoAdicional)}. Não compõe capital, juros ou lucro.</p>
        <p>{parcelasConfirmadas109 ? `${contagens.pagas} pagas reais · ${contagens.canceladas} canceladas · ${contagens.arquivadas} arquivadas (atributo separado).` : 'Contagens de parcelas não confirmadas.'}</p>
        <p className="text-xs text-muted-foreground">{REFERENCIA51} Restante a receber acima conserva a apresentação validada do reader.</p>
      </section>
        </div>
      </details>
      <details className="rounded-xl border bg-card text-card-foreground p-4">
        <summary className="min-h-11 cursor-pointer font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Garantias e bens do empréstimo</summary>
        {leitura78.scope && <GarantiasEmprestimo139 key={contexto79} ownerId={leitura78.scope.ownerId} sessionScope={leitura78.scope.sessionScope} contratoId={emprestimoId} />}
      </details>
      {/* Abas */}
      <nav aria-label="Seções da ficha" className="border-b border-border">
        <div className="flex flex-wrap gap-1">
          {(['etiqueta', 'detalhes', 'comprovante', 'historico'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setAba(tab)}
              aria-pressed={aba === tab}
              className={`px-3 py-3 min-h-11 text-sm font-medium transition-colors border-b-2 ${
                aba === tab ? 'text-foreground border-primary' : 'text-muted-foreground border-transparent hover:text-foreground'
              }`}
            >
              {tab === 'etiqueta' ? 'Resumo' : tab === 'detalhes' ? 'Parcelas / Detalhes' : tab === 'comprovante' ? 'Comprovante' : 'Histórico'}
            </button>
          ))}
        </div>
      </nav>

      {/* Conteúdo das Abas */}
      <div className="space-y-4">
        {aba === 'etiqueta' && (
          <div className="space-y-4">
            <details className="rounded-lg border bg-card text-card-foreground p-3">
              <summary className="cursor-pointer text-sm font-medium min-h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Valores e detalhes do contrato</summary>
              <div className="space-y-3 mt-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Emprestado</p>
                <p className="text-xl font-bold text-foreground">{moedaFicha109(emprestimo.valorPrincipal)}</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Lucro Previsto</p>
                <p className="text-xl font-bold text-green-400">{moedaFicha109(emprestimo.lucroPrevisto)}</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Lucro Realizado</p>
                <p className="text-xl font-bold text-green-500">{moedaFicha109(emprestimo.lucroRealizado)}</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Primeiro vencimento do contrato</p>
                <p className="text-xl font-bold text-foreground">{formatarData(emprestimo.dataVencimento)}</p>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-muted/50 border border-border">
              <p className="text-sm font-semibold text-foreground mb-2">Só Juros (por parcela)</p>
              <p className="text-3xl font-bold text-amber-400">{moedaFicha109(emprestimo.valorJurosParcela)}</p>
            </div>
              </div>
            </details>
            {emprestimo.parcelasComAtraso?.length > 0 && (
              <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  <p className="font-semibold text-red-500">Parcela em Atraso</p>
                </div>
                {emprestimo.parcelasComAtraso.map((p: any) => (
                  <div key={p.id} className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Parcela #{p.numero_parcela}</span>
                      <span className="font-semibold text-red-400">{p.diasAtraso} dias</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('common.dueDate')}</span>
                      <span>{formatarData(p.data_vencimento)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Valor Original</span>
                      <span>{formatarMoeda(p.valor_original)}</span>
                    </div>
                    <div className="border-t border-red-500/20 pt-2 flex justify-between font-bold">
                      <span>Total com Atraso:</span>
                      <span className="text-red-400">{formatarMoeda(p.totalComAtraso)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {aba === 'detalhes' && (
          <div className="space-y-4">
            <div className="rounded border p-3 space-y-2">
              <h2 className="font-semibold">Editar / operações do contrato</h2>
              <OperacoesObrigacao51 contratoId={emprestimo.id} alvoInicial={{ tipo: 'contrato' }} onSuccess={atualizarFinanceiro} />
              <ManutencaoSucessor53 contratoId={emprestimo.id} onSuccess={atualizarFinanceiro} />
              <p className="text-sm text-muted-foreground">Adicionar parcela manual é obrigação adicional não desembolsada. Reparcelamento redistribui dívida existente; não substitui inclusão.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: 'Total a Receber', value: moedaFicha109(emprestimo.totalReceber) },
                { label: 'Total Pago', value: moedaFicha109(emprestimo.totalPago), cls: 'text-green-500' },
                { label: 'Parcelas Pagas', value: parcelasConfirmadas109 ? `${contagens.pagas}/${emprestimo.todasParcelas?.length}` : 'Contagem não confirmada' },
                { label: 'Taxa de Juros', value: `${emprestimo.taxaJuros}% ${emprestimo.tipoTaxa}` },
                { label: 'Parcelas Abertas', value: abertasConfirmadas109 ? String(emprestimo.parcelasAbertas) : 'Contagem não confirmada' },
                { label: 'Data de Criação', value: formatarData(emprestimo.dataCriacao) },
              ].map(({ label, value, cls }) => (
                <div key={label} className="p-4 rounded-lg bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground mb-1">{label}</p>
                  <p className={`text-lg font-bold ${cls ?? 'text-foreground'}`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-foreground">Todas as Parcelas</h2>
                <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar parcelas por estado">
                  {(['todas', 'pendente', 'paga', 'atrasada', 'cancelada', 'arquivada'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setFiltroStatus(f)}
                      aria-pressed={filtroStatus === f}
                      className={`px-2 py-2 min-h-10 text-xs rounded-md border transition-colors ${
                        filtroStatus === f
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-border text-muted-foreground hover:bg-muted/50'
                      }`}
                    >
                      {f === 'todas' ? 'Todas' : f === 'pendente' ? 'Pendentes' : f === 'paga' ? 'Pagas' : f === 'cancelada' ? 'Canceladas' : f === 'arquivada' ? 'Arquivadas' : 'Atrasadas'}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">Pendentes é um filtro de status; parciais e parcelas que vencem hoje aparecem em Todas. Parcial indica recebimento parcial, não falha de consulta. Confira o residual em Receber / conferir.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left px-3 py-2 text-muted-foreground font-medium">#</th>
                      <th className="text-left px-3 py-2 text-muted-foreground font-medium">{t('common.dueDate')}</th>
                      <th className="text-right px-3 py-2 text-muted-foreground font-medium">Obrigação registrada / histórico</th>
                      <th className="text-center px-3 py-2 text-muted-foreground font-medium">Status</th>
                      <th className="text-center px-3 py-2 text-muted-foreground font-medium">Editar</th>
                      <th className="text-center px-3 py-2 text-muted-foreground font-medium">Pagar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {emprestimo.todasParcelas
                      ?.filter((p: any) => filtroStatus === 'todas' || (filtroStatus === 'arquivada' ? arquivada51(p) : statusParcela51(p) === filtroStatus))
                      .map((p: any) => (
                          <tr key={p.id} className="border-b border-border/50 hover:bg-muted/30">
                            <td className="px-3 py-2 text-foreground">#{p.numero_parcela}</td>
                            <td className="px-3 py-2 text-foreground">{formatarData(p.data_vencimento)}</td>
                            <td className="px-3 py-2 text-right text-foreground">{referenciaMonetaria51(p.obrigacaoAtual)}
                              <div className="text-xs text-muted-foreground">Original histórico: {formatarMoeda(p.valor_original)} · Pago histórico: {p.valor_pago == null ? 'Não registrado' : formatarMoeda(p.valor_pago)}</div>
                              <div className="text-xs text-muted-foreground">A: {referenciaMonetaria51(p.componenteAdicional)} (não desembolsada)</div>
                            </td>
                            <td className="px-3 py-2 text-center">
                              <Badge variant={badgeParcela(statusParcela51(p), emprestimo.status).variant}>
                                {badgeParcela(statusParcela51(p), emprestimo.status).label}{p.arquivada ? ' · Arquivada' : ''}
                              </Badge>
                            </td>
                            <td className="px-3 py-2 text-center">
                              <OperacoesObrigacao51 contratoId={emprestimo.id} alvoInicial={{ tipo: 'parcela', parcelaId: p.id }} acaoInicial="editar" label="Editar / cancelar / arquivar parcela" onSuccess={atualizarFinanceiro} />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <RecebimentoValidado contratoId={emprestimo.id} parcelaId={p.id} permitirRenovacao revalidarSessaoAoMontar={false} onSuccess={atualizarFinanceiro} />
                            </td>
                          </tr>
                    ))}
                    {!parcelasConfirmadas109 && <tr><td colSpan={6} className="px-3 py-4 text-muted-foreground">Lista de parcelas não confirmada nesta consulta; não conclua que está vazia.</td></tr>}
                    {Array.isArray(emprestimo.todasParcelas) && (emprestimo.todasParcelas.length === 0 ||
                      !emprestimo.todasParcelas.some((p: any) => filtroStatus === 'todas' || (filtroStatus === 'arquivada' ? arquivada51(p) : statusParcela51(p) === filtroStatus))) && (
                      <tr><td colSpan={6} className="px-3 py-4 text-muted-foreground">{emprestimo.todasParcelas.length === 0
                        ? 'Nenhuma parcela foi retornada para esta ficha na leitura confirmada; isso não certifica ausência de pagamentos.'
                        : 'Nenhuma parcela corresponde ao filtro atual. Selecione Todas para conferir os demais estados.'}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-muted-foreground">Para incluir obrigação nova não desembolsada, use Adicionar parcela manual em Operações do contrato. Reparcelamento redistribui a dívida existente, não inclui nova obrigação. Para renovar pagando juros, abra Receber / conferir na parcela; a origem determina a operação disponível.</p>
              <Button variant="outline" onClick={() => setLocation(rotaReparcelamentoAtual(emprestimo.id))}>Simular reparcelamento mensal</Button>
            </div>
          </div>
        )}

        {aba === 'historico' && (
          <HistoricoAba contratoId={emprestimoId} leitura={leitura78} {...historico78} />
        )}
        {aba === 'comprovante' && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Selecione uma referência já preservada. A confirmação local é apenas uma pista; o PDF mínimo depende de prova relida na sessão atual e não certifica saldo ou encerramento do contrato.</p>
            <label className="block text-sm">Família do recebimento preservado
              <select aria-label="Família do recebimento preservado" className="w-full border rounded p-2 bg-background" value={selecionada79.familia}
                onChange={e => setSelecao79({ contexto: contexto79, familia: e.target.value, parcela: '', operationId: '' })}>
                <option value="">Selecione a família</option><option value="prospectivo">prospectivo (22)</option><option value="legado">legado (0034)</option>
              </select>
            </label>
            <label className="block text-sm">Parcela do recebimento preservado
              <select aria-label="Parcela do recebimento preservado" className="w-full border rounded p-2 bg-background" value={selecionada79.parcela}
                onChange={e => setSelecao79({ ...selecionada79, contexto: contexto79, parcela: e.target.value, operationId: '' })}>
                <option value="">Selecione a parcela por ID</option>
                {parcelas79.map((p: { id: number }) => <option key={p.id} value={String(p.id)}>Parcela (ID) {p.id}</option>)}
              </select>
            </label>
            <label className="block text-sm">Referência preservada do recebimento
              <select aria-label="Referência preservada do recebimento" className="w-full border rounded p-2 bg-background" value={referencia79 ? selecionada79.operationId : ''}
                onChange={e => setSelecao79({ ...selecionada79, contexto: contexto79, operationId: e.target.value })}>
                <option value="">Selecione a operação preservada</option>
                {disponivel79 && <option value={disponivel79.operationId}>{disponivel79.operationId}</option>}
              </select>
            </label>
            {!referencia79 && <p role="status" className="text-sm text-muted-foreground">Sem referência local válida selecionada, este PDF não pode ser confirmado aqui; isso não informa se houve pagamento. Não faça novo recebimento para obter comprovante. Este seletor admite22/0034; recebimentos35 usam a seção própria abaixo, sem fallback.</p>}
            {comprovante79.erro && <p role="alert" className="text-sm">Não foi possível confirmar a prova. A falha não significa ausência de pagamento; a intenção preservada não foi alterada. Confira a referência preservada e a sessão antes de solicitar novamente apenas o PDF; não repita o financeiro.</p>}
            <Button className="gap-2 w-full" size="lg" onClick={handleGerarComprovante} disabled={gerandoPDF || !referencia79 || !comprovante79.pronta}>
              <Download className="h-4 w-4" />
              {gerandoPDF ? 'Gerando PDF...' : 'Gerar Comprovante em PDF'}
            </Button>
            <Comprovantes35Ro controller={comprovantes35} />
          </div>
        )}
      </div>

      {/* Ações secundárias: destinos sempre visíveis para os atalhos62. */}
      <section aria-label="Outras ações do empréstimo" className="space-y-3 pt-5 border-t border-border">
        <div>
          <h2 className="text-sm font-semibold">Outras ações</h2>
          <p className="text-xs text-muted-foreground mt-1">Edição, encargos, reparcelamento, cobrança e documentos.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 [&_button]:whitespace-normal [&_button]:h-auto [&_button]:min-h-11 [&_button]:max-w-full [&_button]:break-words">
        <ManutencaoJuros48 contratoId={emprestimo.id} parcelasIds={(emprestimo.todasParcelas??[]).map((p: {id:number})=>p.id)} onSuccess={atualizarFinanceiro} />
        <ManutencaoCalendario contratoId={emprestimo.id} onSuccess={atualizarFinanceiro} />
        <div id="editar-obrigacao" tabIndex={-1} className="rounded-lg border border-border p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <OperacoesObrigacao51 contratoId={emprestimo.id} alvoInicial={{ tipo: 'contrato' }} acaoInicial="editar" label="Adicionar parcela / editar obrigação / quitar" onSuccess={atualizarFinanceiro} />
        </div>
        <MultaManualAplicar contratoId={emprestimo.id} onSuccess={atualizarFinanceiro} />
        <Button id="reparcelar" variant="outline" size="sm" onClick={() => setLocation(rotaReparcelamentoAtual(emprestimo.id))}>Reparcelar mensal</Button>
        {emprestimo.clienteWhatsapp && (
          <Button className="gap-2" variant="outline" size="sm" onClick={() => handleWhatsApp(isAtrasado ? 'atraso' : 'preventivo')} disabled={loadingWpp || emprestimo.arquivado || emprestimo.statusObrigacao !== 'ativo'}>
            {loadingWpp ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
            Cobrar (WhatsApp)
          </Button>
        )}
        <Button className="gap-2" variant="outline" size="sm" onClick={() => handleWhatsApp(isAtrasado ? 'atraso' : 'preventivo')} disabled={loadingWpp || !emprestimo.clienteWhatsapp || emprestimo.arquivado || emprestimo.statusObrigacao !== 'ativo'}>
          {loadingWpp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Enviar Cobrança
        </Button>
        <Button className="gap-2" variant="outline" size="sm" onClick={handleGerarComprovante} disabled={gerandoPDF}>
          <FileText className="h-4 w-4" />
          {gerandoPDF ? 'Gerando...' : 'Comprovante'}
        </Button>
        <Button id="cancelar-arquivar" title="Renúncia sem estorno ou arquivo de contrato encerrado; nunca exclusão do histórico." className="gap-2" variant="destructive" size="sm" onClick={() => setModalDeletar(true)}>
          <Trash2 className="h-4 w-4" /> Cancelar / arquivar
        </Button>
        </div>
      </section>

      {/* ── MODAL DELETAR ── */}
      <DeleteEmprestimoDialog
        emprestimoId={emprestimo.id}
        clienteNome={emprestimo.clienteNome}
        open={modalDeletar}
        onOpenChange={setModalDeletar}
        onSuccess={() => setLocation('/emprestimos')}
      />
    </div>
  );
}

function HistoricoAba({ contratoId, leitura, query, retry }: {
  contratoId: number;
  leitura: ReturnType<typeof useLeituraHistorico78>;
  query: ReturnType<typeof useHistoricoConsulta78>['query'];
  retry: ReturnType<typeof useHistoricoConsulta78>['retry'];
}) {
  const { t } = useTranslation();
  const resposta = respostaHistorico78.safeParse(query.data);
  const propria = resposta.success && resposta.data.ownerId === leitura.ownerId &&
    resposta.data.sessionScope === leitura.scope?.sessionScope && resposta.data.contratoId === contratoId;
  const erro = leitura.erro || query.isError || !!query.error ||
    (leitura.pronta && consultaPronta78(query) && !propria);
  if (erro && !leitura.busy) {
    return <div role="alert" className="space-y-3 rounded-lg border p-4">
      <p>Não foi possível confirmar os registros de alterações deste empréstimo na sessão atual. A falha de consulta não significa ausência de operações ou de pagamentos.</p>
      <Button variant="outline" disabled={leitura.busy} onClick={retry}>Tentar novamente</Button>
    </div>;
  }
  if (!leitura.pronta || leitura.busy || !consultaPronta78(query) || !propria || !resposta.success) {
    return <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 py-12">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      <p>Conferindo a sessão e os registros de alterações...</p>
    </div>;
  }
  const historico = resposta.data.itens;

  const tipoLabel: Record<string, string> = {
    pagamento: 'Pagamento',
    pagamento_juros: 'Pagamento de Juros',
    edicao_juros: 'Edição de Juros',
    aplicacao_multa: 'Multa Aplicada',
    edicao_parcela: 'Edição de Parcela',
    edicao_contrato: 'Edição de Contrato',
    reparcelamento: 'Reparcelamento',
    criacao: 'Criação',
  };

  const tipoColor: Record<string, string> = {
    pagamento: 'text-emerald-400',
    pagamento_juros: 'text-amber-400',
    edicao_juros: 'text-blue-400',
    aplicacao_multa: 'text-red-400',
    edicao_parcela: 'text-purple-400',
    edicao_contrato: 'text-cyan-400',
    reparcelamento: 'text-orange-400',
    criacao: 'text-green-400',
  };

  if (historico.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <History className="h-12 w-12 text-muted-foreground/30 mb-3" />
        <p className="text-muted-foreground text-sm">{t('emprestimos.noHistory')}</p>
        <p className="text-muted-foreground text-xs mt-1">{avisoHistorico78}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{avisoHistorico78}</p>
      <p className="text-sm font-semibold text-foreground mb-3">Histórico de Alterações ({historico.length})</p>
      <div className="space-y-2">
        {historico.map((h) => (
          <div key={h.id} className="flex gap-3 p-3 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
            <div className="mt-0.5">
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold uppercase tracking-wide ${tipoColor[h.tipo] ?? 'text-foreground'}`}>
                  {tipoLabel[h.tipo] ?? h.tipo}
                </span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {new Date(h.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-sm text-foreground mt-0.5">{h.descricao}</p>
              {(h.valorAnterior !== null || h.valorNovo !== null) && (
                <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                  {h.valorAnterior !== null && <span>Antes: <span className="text-foreground">{h.valorAnterior}</span></span>}
                  {h.valorNovo !== null && <span>Depois: <span className="text-foreground">{h.valorNovo}</span></span>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
