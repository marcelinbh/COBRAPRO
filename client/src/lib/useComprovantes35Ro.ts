import { useEffect, useRef, useState } from 'react';
import { hashKey } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import {
  comprovanteEntrada35, comprovanteResultado35, descobertaEntrada35, descobertaResultado35,
  int32_35, sessionScope35, PAGE_SIZE35, MAX_PAGES35,
  type ReferenciaComprovante35, type DescobertaEntrada35, type DescobertaResultado35,
} from '../../../shared/comprovantes35Ro';
import { gerarComprovante35 } from '@/lib/gerarComprovante35';

/** Contrato estrutural do pai78: reutiliza os observers e a conferência existentes. */
export type Consulta35 = {
  data?: unknown; error?: unknown; isError?: boolean; isPending?: boolean; isLoading?: boolean;
  isFetching?: boolean; isSuccess?: boolean; status?: string; fetchStatus?: string;
};
export type LeituraPai35 = {
  auth: Consulta35; session: Consulta35; ownerId: number | null;
  scope: { ownerId: number; sessionScope: string } | null;
  pronta: boolean; busy: boolean; erro: boolean; geracao: Readonly<{ epoch: number }>;
  conferirLeitura: (source: { refetch: () => Promise<Consulta35> }, vigente?: () => boolean, falhaFonte?: 'local35') => () => Promise<void>;
};
export type PropsController35 = {
  contratoId: number; clienteId: number; leitura: LeituraPai35; ficha: Consulta35; ativa: boolean;
};
export function consultaPronta35(q: Consulta35): boolean {
  return !q.isError && !q.error && !q.isPending && !q.isLoading && !q.isFetching &&
    q.fetchStatus !== 'paused' && q.fetchStatus !== 'fetching' &&
    q.status !== 'pending' && q.status !== 'error' && q.isSuccess !== false && q.data !== undefined;
}
function idAuth35(q: Consulta35): unknown {
  return q.data && typeof q.data === 'object' && !Array.isArray(q.data)
    ? (q.data as Record<string, unknown>).id : null;
}
function sessao35(q: Consulta35, owner: number | null, scope: string | undefined): boolean {
  if (!q.data || typeof q.data !== 'object' || Array.isArray(q.data)) return false;
  const d = q.data as Record<string, unknown>;
  return Object.keys(d).length === 2 && Object.prototype.hasOwnProperty.call(d, 'ownerId') &&
    Object.prototype.hasOwnProperty.call(d, 'sessionScope') && int32_35.safeParse(owner).success &&
    sessionScope35.safeParse(scope).success && d.ownerId === owner && d.sessionScope === scope;
}
/** Só IDs próprios da ficha. Não seleciona parcela por status, saldo ou posição. */
export function parcelasFicha35(p: PropsController35): number[] | null {
  const { ficha, leitura, contratoId, clienteId } = p;
  if (!consultaPronta35(ficha) || !int32_35.safeParse(contratoId).success ||
    !int32_35.safeParse(clienteId).success || !int32_35.safeParse(leitura.ownerId).success ||
    !sessionScope35.safeParse(leitura.scope?.sessionScope).success || !ficha.data ||
    typeof ficha.data !== 'object' || Array.isArray(ficha.data)) return null;
  const d = ficha.data as Record<string, unknown>;
  if (d.id !== contratoId || d.clienteId !== clienteId ||
    ['ownerId', 'userId', 'user_id'].some(k => k in d && d[k] !== leitura.ownerId) ||
    ('sessionScope' in d && d.sessionScope !== leitura.scope?.sessionScope) || !Array.isArray(d.todasParcelas)) return null;
  const ids: number[] = [];
  for (const item of d.todasParcelas) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const parcela = item as Record<string, unknown>, id = int32_35.safeParse(parcela.id);
    if (!id.success || ['contratoId', 'contrato_id', 'emprestimo_id'].some(k => k in parcela && parcela[k] !== contratoId) ||
      ['ownerId', 'userId', 'user_id'].some(k => k in parcela && parcela[k] !== leitura.ownerId)) return null;
    ids.push(id.data);
  }
  return new Set(ids).size === ids.length ? ids : null;
}
function snapshot35(data: unknown): string | null { try { return JSON.stringify(data) ?? null; } catch { return null; } }
let epoch35 = 0;
type Contexto35 = Readonly<{ key: string; epoch: number; card: unknown }>;
type Conteudo35 = Readonly<{
  contexto: Contexto35; epoch: number; parcelaId: number | null;
  cursor: DescobertaEntrada35['cursor']; ordinal: number;
  pagina: DescobertaResultado35 | null; selecionada: ReferenciaComprovante35 | null;
}>;
type Binding35 = Readonly<{
  contexto: Contexto35; conteudo: Conteudo35; epoch: number;
  descoberta: DescobertaEntrada35 | null; prova: ReferenciaComprovante35 | null;
}>;
type Flight35 = {
  binding: Binding35; etapa: 'auth' | 'sessao' | 'fonte' | 'pdf';
  authObservada?: Consulta35; sessaoObservada?: Consulta35;
};
/** Montar UMA vez no pai, depois79 e antes de todos os early returns.
 * O componente filho é só apresentação; não monta auth/session/queries.
 */
export function useComprovantes35Ro(input: PropsController35) {
  const { contratoId, clienteId, leitura, ficha, ativa } = input;
  const flight = useRef<Flight35 | null>(null);
  const contextRef = useRef<Contexto35 | null>(null);
  const contentRef = useRef<Conteudo35 | null>(null);
  const bindingRef = useRef<Binding35 | null>(null);
  const live = useRef<Binding35 | null>(null);
  const committed = useRef<Binding35 | null>(null);
  const latest = useRef(input); latest.current = input;
  const [, renderContent] = useState(0);
  const [bound, setBound] = useState<Binding35 | null>(null);
  const [ocupada, setOcupada] = useState<Flight35 | null>(null);
  const [falha, setFalha] = useState<{ binding: Binding35; mensagem: string } | null>(null);
  const ownFlight = !!flight.current && flight.current.binding === bindingRef.current;
  // Padrão79: apenas o fetching provocado pela conferência78 do próprio flight.
  if (ownFlight && flight.current?.etapa === 'auth' && consultaPronta35(leitura.auth) &&
    (leitura.session.isFetching || leitura.session.fetchStatus === 'fetching')) flight.current.etapa = 'sessao';
  const fetchingProprio = (q: Consulta35, etapa: 'auth' | 'sessao') => ownFlight && flight.current?.etapa === etapa &&
    consultaPronta35({ ...q, isFetching: false, fetchStatus: q.fetchStatus === 'fetching' ? 'idle' : q.fetchStatus });
  if (flight.current && fetchingProprio(leitura.auth, 'auth') && !consultaPronta35(leitura.auth)) flight.current.authObservada = leitura.auth;
  if (flight.current && fetchingProprio(leitura.session, 'sessao') && !consultaPronta35(leitura.session)) flight.current.sessaoObservada = leitura.session;
  const parcelas = parcelasFicha35(input);
  const cardKey = snapshot35(ficha.data);
  const pronta = ativa && parcelas !== null && cardKey !== null && !leitura.erro &&
    (!leitura.busy || ownFlight) && idAuth35(leitura.auth) === leitura.ownerId &&
    leitura.scope?.ownerId === leitura.ownerId && sessao35(leitura.session, leitura.ownerId, leitura.scope?.sessionScope) &&
    (consultaPronta35(leitura.auth) || fetchingProprio(leitura.auth, 'auth')) &&
    (consultaPronta35(leitura.session) || fetchingProprio(leitura.session, 'sessao'));
  const contextKey = JSON.stringify([leitura.geracao.epoch, leitura.ownerId, leitura.scope?.sessionScope,
    contratoId, clienteId, ativa, pronta, cardKey]);
  if (!contextRef.current || contextRef.current.key !== contextKey || contextRef.current.card !== ficha.data) {
    contextRef.current = Object.freeze({ key: contextKey, epoch: ++epoch35, card: ficha.data });
  }
  const contexto = contextRef.current!;
  if (contentRef.current?.contexto !== contexto) {
    contentRef.current = Object.freeze({ contexto, epoch: ++epoch35, parcelaId: null, cursor: null,
      ordinal: 1, pagina: null, selecionada: null });
  }
  const conteudo = contentRef.current!;
  if (bindingRef.current?.conteudo !== conteudo) {
    const descoberta = descobertaEntrada35.safeParse({ version: 'descoberta_comprovante35_v1', familia: 'multimodal_receber',
      contratoId, clienteId, ownerId: leitura.ownerId, sessionScope: leitura.scope?.sessionScope,
      parcelaId: conteudo.parcelaId, pageSize: PAGE_SIZE35, cursor: conteudo.cursor });
    // A validação pode clonar JSON; o cursor enviado é o MESMO objeto APP recebido, congelado.
    const request = descoberta.success ? Object.freeze({ ...descoberta.data, cursor: conteudo.cursor }) : null;
    const selecao = comprovanteEntrada35.safeParse(conteudo.selecionada);
    bindingRef.current = Object.freeze({ contexto, conteudo, epoch: ++epoch35, descoberta: request,
      prova: selecao.success ? Object.freeze(selecao.data) : null });
  }
  const binding = bindingRef.current!;
  live.current = binding; // Revoga em RENDER antes dos effects, inclusive A→B→A.
  if (flight.current && flight.current.binding !== binding) flight.current = null;
  useEffect(() => {
    // Só libera gesto manual após input de useQuery ter sido renderizado/commitado.
    if (live.current === binding) { committed.current = binding; setBound(binding); }
    return () => {
      if (committed.current === binding) committed.current = null;
      if (live.current === binding) live.current = null;
    };
  }, [binding]);
  const options = {
    enabled: false, retry: false as const, staleTime: 0, gcTime: 0,
    refetchOnMount: false as const, refetchOnWindowFocus: false,
    queryKeyHashFn: (key: readonly unknown[]) => hashKey(['comprovantes35-ro', binding.epoch, key]),
    trpc: { abortOnUnmount: true },
  };
  const descobertaQuery = trpc.emprestimosMultimodal.descobrirComprovantes35.useQuery(
    binding.descoberta ?? { version: 'descoberta_comprovante35_v1', familia: 'multimodal_receber',
      contratoId, clienteId, ownerId: 0, sessionScope: '', parcelaId: null, pageSize: PAGE_SIZE35, cursor: null }, options);
  const provaQuery = trpc.emprestimosMultimodal.comprovante35.useQuery(
    binding.prova ?? { version: 'referencia_comprovante35_v1', familia: 'multimodal_receber', contratoId,
      clienteId, ownerId: 0, sessionScope: '', parcelaId: 0, journalOperationId: '' }, options);
  function vigente(): boolean {
    if (live.current !== binding || bindingRef.current !== binding || committed.current !== binding ||
      contentRef.current !== conteudo || !pronta) return false;
    const atual = latest.current;
    const tolerar = (q: Consulta35, etapa: 'auth' | 'sessao') => flight.current?.binding === binding &&
      (flight.current.etapa === etapa || q === (etapa === 'auth' ? flight.current.authObservada : flight.current.sessaoObservada)) &&
      consultaPronta35({ ...q, isFetching: false, fetchStatus: q.fetchStatus === 'fetching' ? 'idle' : q.fetchStatus });
    return atual.ativa && atual.contratoId === contratoId && atual.clienteId === clienteId &&
      atual.leitura.geracao === leitura.geracao && atual.leitura.ownerId === leitura.ownerId &&
      atual.leitura.scope?.ownerId === leitura.ownerId && atual.leitura.scope?.sessionScope === leitura.scope?.sessionScope &&
      idAuth35(atual.leitura.auth) === leitura.ownerId && sessao35(atual.leitura.session, leitura.ownerId, leitura.scope?.sessionScope) &&
      !atual.leitura.erro && (!atual.leitura.busy || flight.current?.binding === binding) &&
      (consultaPronta35(atual.leitura.auth) || tolerar(atual.leitura.auth, 'auth')) &&
      (consultaPronta35(atual.leitura.session) || tolerar(atual.leitura.session, 'sessao')) &&
      atual.ficha.data === contexto.card && snapshot35(atual.ficha.data) === cardKey && parcelasFicha35(atual) !== null;
  }
  function trocar(next: Omit<Conteudo35, 'contexto' | 'epoch'>) {
    // Ref síncrona revoga o callback/input anterior no MESMO turno de evento.
    committed.current = null; live.current = null;
    contentRef.current = Object.freeze({ ...next, contexto, epoch: ++epoch35 });
    renderContent(n => n + 1);
  }
  function filtrar(valor: string) {
    if (!vigente()) return;
    const parsed = valor === '' ? null : int32_35.safeParse(Number(valor));
    if (parsed !== null && (!parsed.success || !parcelas?.includes(parsed.data) || String(parsed.data) !== valor)) return;
    trocar({ parcelaId: parsed === null ? null : parsed.data, cursor: null, ordinal: 1, pagina: null, selecionada: null });
  }
  function selecionar(journal: string) {
    if (!vigente() || !conteudo.pagina) return;
    const item = conteudo.pagina.items.find(i => i.journalOperationId === journal);
    if (journal !== '' && !item) return;
    const ref = item ? comprovanteEntrada35.parse({ version: 'referencia_comprovante35_v1', familia: 'multimodal_receber',
      ownerId: leitura.ownerId, sessionScope: leitura.scope?.sessionScope, contratoId, clienteId,
      parcelaId: item.parcelaId, journalOperationId: item.journalOperationId }) : null;
    trocar({ ...conteudo, selecionada: ref ? Object.freeze(ref) : null });
  }
  function prepararProxima() {
    const pagina = conteudo.pagina;
    if (!vigente() || flight.current || !pagina || pagina.continuation !== 'proxima' ||
      !pagina.nextCursor || conteudo.ordinal >= MAX_PAGES35) return;
    // NÃO incrementar page, trocar anchor ou assinar cursor. Avanço manual em dois gestos.
    trocar({ parcelaId: conteudo.parcelaId, cursor: pagina.nextCursor, ordinal: conteudo.ordinal + 1,
      pagina: null, selecionada: null });
  }
  async function executar(tipo: 'descoberta' | 'pdf') {
    if (!vigente() || flight.current || leitura.busy || !leitura.pronta ||
      !binding.descoberta || (tipo === 'pdf' && !binding.prova)) return;
    const trabalho: Flight35 = { binding, etapa: 'auth' };
    flight.current = trabalho; setOcupada(trabalho); setFalha(null);
    let resposta: Consulta35 | undefined;
    try {
      const source = { refetch: async () => {
        trabalho.etapa = 'fonte';
        if (!vigente()) throw Error('Leitura35 revogada');
        // O observer já recebeu o input deste binding ANTES da conferência78.
        const r = await (tipo === 'descoberta' ? descobertaQuery : provaQuery).refetch({ cancelRefetch: false });
        if (!vigente()) throw Error('Leitura35 revogada');
        resposta = r; return r;
      } };
      await leitura.conferirLeitura(source, vigente, 'local35')();
      if (!vigente()) return;
      if (!resposta || !consultaPronta35(resposta)) throw Error('Leitura35 não confirmada');
      if (tipo === 'descoberta') {
        const pagina = descobertaResultado35.parse(resposta.data), request = binding.descoberta;
        if (pagina.familia !== request.familia || pagina.ownerId !== request.ownerId || pagina.sessionScope !== request.sessionScope ||
          pagina.contratoId !== request.contratoId || pagina.clienteId !== request.clienteId || pagina.parcelaId !== request.parcelaId ||
          pagina.items.some(i => !parcelas?.includes(i.parcelaId)) ||
          (pagina.nextCursor !== null && pagina.nextCursor.page !== conteudo.ordinal) ||
          (pagina.continuation === 'proxima' && conteudo.ordinal >= MAX_PAGES35) ||
          (pagina.continuation === 'limite' && conteudo.ordinal !== MAX_PAGES35)) throw Error('Página35 fora do contexto');
        if (!vigente()) return;
        if (pagina.nextCursor) Object.freeze(pagina.nextCursor);
        pagina.items.forEach(Object.freeze); Object.freeze(pagina.items); Object.freeze(pagina);
        // Nenhum item é auto-selecionado, nem quando items.length === 1.
        trocar({ ...conteudo, pagina, selecionada: null });
      } else {
        const prova = comprovanteResultado35.parse(resposta.data), ref = binding.prova!;
        const campos = ['familia', 'ownerId', 'sessionScope', 'contratoId', 'clienteId', 'parcelaId', 'journalOperationId'] as const;
        if (!campos.every(k => prova[k] === ref[k])) throw Error('Prova35 fora do contexto');
        if (prova.status === 'sem_prova') {
          if (vigente()) setFalha({ binding, mensagem: 'Nenhuma prova admitida foi localizada para esta referência no escopo atual. Isso não afirma ausência de pagamento.' });
          return;
        }
        trabalho.etapa = 'pdf';
        if (!vigente()) return;
        const gerado = await gerarComprovante35(Object.freeze(prova), { vigente });
        if (!vigente()) return;
        if (gerado !== true) throw Error('PDF35 não confirmado');
        if (!vigente()) return;
        toast.success('Comprovante35 gerado para a operação selecionada.');
        if (!vigente()) return;
      }
    } catch {
      if (vigente()) setFalha({ binding, mensagem: 'Leitura35 indisponível ou não confirmada na sessão atual. A falha não significa ausência de pagamento. Nenhuma operação financeira foi executada.' });
    } finally {
      // Nunca limpar ocupação de outro flight/generation por callback tardio.
      if (flight.current === trabalho) {
        flight.current = null;
        if (live.current === binding) setOcupada(old => old === trabalho ? null : old);
      }
    }
  }
  const busy = flight.current?.binding === binding || ocupada?.binding === binding;
  const habilitada = pronta && bound === binding && committed.current === binding && !busy && leitura.pronta && !leitura.busy;
  return {
    parcelas: parcelas ?? [], parcelaId: conteudo.parcelaId, pagina: conteudo.pagina,
    ordinal: conteudo.ordinal, selecionada: binding.prova, busy, habilitada,
    erro: falha?.binding === binding ? falha.mensagem : null,
    filtrar, selecionar, prepararProxima, buscar: () => executar('descoberta'), gerar: () => executar('pdf'),
  };
}
export type ControllerComprovantes35 = ReturnType<typeof useComprovantes35Ro>;
