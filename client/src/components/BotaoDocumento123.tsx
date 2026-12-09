import { useEffect, useRef, useState } from 'react';
import { getQueryKey } from '@trpc/react-query';
import { hashKey, useQueryClient, type QueryState } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { trpc } from '@/lib/trpc';
import { gerarPdfContrato } from '@/lib/gerarPdfContrato';
import { documento123, sessaoDocumento123 } from '../../../shared/contratoDocumento123';
import { int32_51 } from '../../../shared/obrigacoes51';

let epoch123 = 0;
type Estado123 = Pick<QueryState, 'data' | 'status' | 'fetchStatus' | 'error'> | undefined;
function pronta123(q: Estado123, fetchingProprio = false): boolean {
  return !!q && q.status === 'success' && !q.error && q.data !== undefined &&
    (q.fetchStatus === 'idle' || (fetchingProprio && q.fetchStatus === 'fetching'));
}
type Ticket123 = { epoch: number; key: string; active: boolean; ready: boolean };
type Flight123 = { ticket: Ticket123; etapa: 'auth' | 'sessao' | 'documento' | 'pdf' };

/** Somente queries. Cada observer de documento/sessão tem hash privado por época. */
export function BotaoDocumento123({ contratoId, clienteId }: { contratoId: number; clienteId: number }) {
  const qc = useQueryClient();
  const flight = useRef<Flight123 | null>(null);
  const live = useRef<Ticket123 | null>(null);
  const mounted = useRef(true);
  const [, refreshEpoch] = useState(0);
  const auth = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnMount: false, refetchOnWindowFocus: true });
  const authKey = getQueryKey(trpc.auth.me, undefined, 'query');
  const authState = () => qc.getQueryState(authKey);
  // Lê props para subscrever o observer; decisões usam o cache síncrono, não
  // um snapshot React que pode atrasar o término do nosso próprio refetch.
  void [auth.data, auth.status, auth.fetchStatus, auth.error];
  const a = authState();
  const parsedOwner = int32_51.safeParse((a?.data as { id?: unknown } | null)?.id);
  const ownerId = parsedOwner.success ? parsedOwner.data : null;
  const ownAuth = flight.current?.ticket === live.current && flight.current?.etapa === 'auth';
  const authReady = ownerId !== null && pronta123(a, ownAuth);
  const sessionGeneration = useRef<{ key: string; epoch: number } | null>(null);
  const base = `${ownerId}:${contratoId}:${clienteId}:${authReady}`;
  // Uma revogação observada força outra key inclusive quando A já voltou a A.
  if (sessionGeneration.current?.key !== base || live.current?.active === false) {
    sessionGeneration.current = { key: base, epoch: ++epoch123 };
  }
  const sessionEpoch = sessionGeneration.current!.epoch;
  const sessionHash = (key: readonly unknown[]) => hashKey(['documento123-sessao', sessionEpoch, ownerId, contratoId, key]);
  const sessionKey = getQueryKey(trpc.contratos.historicoSessao, undefined, 'query');
  const sessionQueryHash = sessionHash(sessionKey);
  const session = trpc.contratos.historicoSessao.useQuery(undefined, {
    enabled: authReady && contratoId > 0, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: true,
    queryKeyHashFn: sessionHash, trpc: { abortOnUnmount: true },
  });
  const sessionState = () => qc.getQueryCache().get(sessionQueryHash)?.state;
  void [session.data, session.status, session.fetchStatus, session.error];
  const s = sessionState();
  const parsed = sessaoDocumento123.safeParse(s?.data);
  const scope = parsed.success && parsed.data.ownerId === ownerId ? parsed.data : null;
  const ownSession = flight.current?.ticket === live.current && flight.current?.etapa === 'sessao';
  const ready = authReady && pronta123(s, ownSession) && scope !== null &&
    int32_51.safeParse(contratoId).success && int32_51.safeParse(clienteId).success;
  const ticketKey = `${sessionEpoch}:${ownerId}:${scope?.sessionScope}:${contratoId}:${clienteId}:${ready}`;
  if (!live.current || live.current.key !== ticketKey || !live.current.active) {
    if (live.current) live.current.active = false;
    live.current = { epoch: ++epoch123, key: ticketKey, active: true, ready };
  }
  const ticket = live.current;
  const [busy, setBusy] = useState<Ticket123 | null>(null);
  const query = trpc.contratos.documento123.useQuery({ contratoId, sessionScope: scope?.sessionScope ?? '' }, {
    enabled: false, retry: false, staleTime: 0, gcTime: 0, refetchOnMount: false, refetchOnWindowFocus: false,
    queryKeyHashFn: key => hashKey(['documento123-dados', ticket.epoch, ownerId, scope?.sessionScope, contratoId, key]),
    trpc: { abortOnUnmount: true },
  });
  const authoritative = () => {
    const currentAuth = authState(), currentSession = sessionState();
    const identity = sessaoDocumento123.safeParse(currentSession?.data);
    const own = flight.current?.ticket === ticket ? flight.current.etapa : null;
    return mounted.current && ticket.active && live.current === ticket && ticket.ready && ownerId !== null && !!scope &&
      pronta123(currentAuth, own === 'auth') && (currentAuth?.data as { id?: unknown } | null)?.id === ownerId &&
      pronta123(currentSession, own === 'sessao') && identity.success &&
      identity.data.ownerId === ownerId && identity.data.sessionScope === scope.sessionScope;
  };
  const latest = useRef(authoritative);
  latest.current = authoritative;
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  // Cache events revogam sincronicamente: React pode agrupar renders B e A.
  useEffect(() => {
    const stop = qc.getQueryCache().subscribe(() => {
      const current = live.current;
      if (current === ticket && current.ready && current.active && !latest.current()) {
        current.active = false;
        refreshEpoch(epoch => epoch + 1);
      }
    });
    return stop;
  }, [qc, ticket]);
  const vigente = () => {
    const valid = authoritative();
    if (!valid) ticket.active = false;
    return valid;
  };
  async function gerar(e: React.MouseEvent) {
    e.stopPropagation();
    if (!vigente() || flight.current?.ticket === ticket || !scope || ownerId === null) return;
    const trabalho: Flight123 = { ticket, etapa: 'auth' };
    flight.current = trabalho; setBusy(ticket);
    async function confirmarSessao(): Promise<boolean> {
      if (!vigente()) return false;
      trabalho.etapa = 'auth';
      const freshAuth = await auth.refetch();
      if (!vigente() || freshAuth.isError || freshAuth.isPending || freshAuth.fetchStatus !== 'idle' || freshAuth.data?.id !== ownerId) return false;
      trabalho.etapa = 'sessao';
      const freshSession = await session.refetch();
      const fresh = sessaoDocumento123.safeParse(freshSession.data);
      if (!vigente() || freshSession.isError || freshSession.isPending || freshSession.fetchStatus !== 'idle' || !fresh.success || fresh.data.ownerId !== ownerId ||
          fresh.data.sessionScope !== scope!.sessionScope) return false;
      trabalho.etapa = 'pdf';
      return vigente();
    }
    try {
      if (!await confirmarSessao() || !vigente()) return;
      trabalho.etapa = 'documento';
      const result = await query.refetch();
      if (!vigente()) return;
      if (result.isError || result.isPending || result.fetchStatus !== 'idle') throw Error('Documento não confirmado.');
      // parse produz uma cópia; nenhuma leitura de perfil/auth durante o desenho.
      const d = documento123.parse(result.data);
      if (d.ownerId !== ownerId || d.sessionScope !== scope.sessionScope || d.contratoId !== contratoId ||
          d.clienteId !== clienteId) throw Error('Documento de outra sessão, contrato ou cliente.');
      trabalho.etapa = 'pdf';
      const c = d.contrato;
      const gerado = await gerarPdfContrato({
        ...c, clienteNome: d.cliente.nome, clienteCpfCnpj: d.cliente.cpfCnpj,
        clienteTelefone: d.cliente.telefone, clienteEndereco: d.cliente.endereco,
        credor: d.credor, ownerId: d.ownerId, logoPublicBaseUrl: d.logoPublicBaseUrl,
        totalPagar: d.parcelas.reduce((sum, p) => sum + parseFloat(String(p.valorOriginal)), 0),
        parcelas: d.parcelas.map(p => ({ numero: p.numeroParcela, dataVencimento: p.dataVencimento,
          valorParcela: p.valorOriginal, status: p.status, valorPago: p.valorPago, dataPagamento: p.dataPagamento })),
      }, { vigente, confirmarSessao, avisar: message => { if (vigente()) toast.warning(message); } });
      if (gerado && vigente()) toast.success('PDF gerado com sucesso.');
    } catch {
      if (vigente()) toast.error('Não foi possível confirmar os dados do contrato na sessão atual. Tente novamente.');
    } finally {
      if (flight.current === trabalho) flight.current = null;
      if (live.current === ticket && ticket.active) setBusy(null);
    }
  }
  return <Button variant="outline" size="sm" className="gap-1.5 shrink-0 h-8 px-2.5"
    onClick={gerar} disabled={!ready || busy === ticket || flight.current?.ticket === ticket} title="Baixar Contrato em PDF">
    {busy === ticket ? <span className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" /> : <Download className="h-3.5 w-3.5" />}
    <span className="hidden sm:inline text-xs">PDF</span>
  </Button>;
}
