import {
  candidatos151, dadosEdicao151, detalhe151, lista151, recuperacao151, respostaComando151, intencao151,
  type Candidatos151, type Comando151, type Detalhe151, type Intencao151, type Lista151,
  type Registro151, type RespostaComando151, type Scope151,
} from '@shared/leads151';
import { reciboBridge152, recuperacaoBridge152, leituraFonte152,
  type IntencaoBridge152, type ReciboBridge152, type ResultadoBridge152, type Fonte152, type LeituraFonte152,
} from '@shared/leadsBridge152';

export const etapas151 = [
  { id: 'novo', nome: 'Novo' }, { id: 'em_contato', nome: 'Em contato' },
  { id: 'documentacao', nome: 'Documentação' }, { id: 'em_analise', nome: 'Em análise' },
] as const;
export type Etapa151 = Registro151['etapa'];
export type Cursor151 = Lista151['nextCursor'];
export type FiltrosUI151 = { busca: string; origem: 'todas' | 'manual' | 'outra' | 'autocadastro'; inicio: string | null; fim: string | null; proxima: 'todas' | 'hoje' | 'vencidas' | 'sem_agendamento' };
export const filtrosIniciais151: FiltrosUI151 = { busca: '', origem: 'todas', inicio: null, fim: null, proxima: 'todas' };
export type Draft151 = {
  nome: string; documento: string; whatsapp: string; email: string; origem: 'manual' | 'outra' | 'autocadastro';
  origemDescricao: string; observacao: string; proximaDescricao: string; proximaLocal: string;
};
export const nomeEtapa151 = (etapa: Etapa151) => etapas151.find(e => e.id === etapa)!.nome;
export const nomeEstado151 = (estado: Registro151['estado']) => ({ aberto: 'Aberto', perdido: 'Perdido', convertido: 'Convertido', duplicado: 'Duplicado' })[estado];

/** Objetos JSON de contratos estritos: comparação independente da ordem das chaves. */
export function exato151(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(exato151).join(',') + ']';
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + exato151((value as Record<string, unknown>)[key])).join(',') + '}';
}
export function congelarIntencao151(scope: Scope151, request: Comando151, requestId = globalThis.crypto.randomUUID()): Intencao151 {
  const parsed = intencao151.parse({ ...scope, requestId, request });
  Object.freeze(parsed.request);
  if ('dados' in parsed.request) Object.freeze(parsed.request.dados);
  return Object.freeze(parsed);
}
function envelope151(value: { ownerId: number; generation: number }, scope: Scope151) {
  if (value.ownerId !== scope.ownerId || value.generation !== scope.generation) throw Error('Leitura de outra sessão.');
}
export function validarListaUI151(raw: unknown, scope: Scope151, estado: 'aberto' | 'encerrados', etapa: Etapa151 | null): Lista151 {
  const r = lista151.parse(raw); envelope151(r, scope);
  if (r.items.length > 25 || new Set(r.items.map(x => x.id)).size !== r.items.length ||
    r.items.some(x => x.userId !== scope.ownerId || (estado === 'aberto' ? x.estado !== 'aberto' : x.estado === 'aberto') || (etapa !== null && x.etapa !== etapa))) throw Error('Página não validada.');
  if (r.nextCursor && (r.items.length !== 25 || r.nextCursor.id !== r.items.at(-1)?.id ||
    r.nextCursor.instante !== (estado === 'aberto' ? r.items.at(-1)?.entradaEtapa : r.items.at(-1)?.updatedAt))) throw Error('Cursor não validado.');
  return r;
}
export function validarDetalheUI151(raw: unknown, scope: Scope151, id: string): Detalhe151 {
  const r = detalhe151.parse(raw); envelope151(r, scope);
  if (r.registro.id !== id || r.registro.userId !== scope.ownerId || r.eventos.length > 25 ||
    new Set(r.eventos.map(e => e.id)).size !== r.eventos.length || r.eventos.some(e => e.leadId !== id || e.userId !== scope.ownerId)) throw Error('Ficha não validada.');
  if (r.nextCursor && (r.eventos.length !== 25 || r.nextCursor.id !== r.eventos.at(-1)?.id || r.nextCursor.instante !== r.eventos.at(-1)?.instante)) throw Error('Histórico não validado.');
  return r;
}
export function validarCandidatosUI151(raw: unknown, scope: Scope151, offset: number): Candidatos151 {
  const r = candidatos151.parse(raw); envelope151(r, scope);
  if (r.offset !== offset || r.items.length > 25 || new Set(r.items.map(c => c.id)).size !== r.items.length) throw Error('Candidatos não validados.');
  return r;
}
export function validarComandoUI151(raw: unknown, input: Intencao151): RespostaComando151 {
  const r = respostaComando151.parse(raw); envelope151(r, input);
  const q = input.request, x = r.registro;
  if (r.requestId !== input.requestId || exato151(r.request) !== exato151(q) || x.id !== q.id || x.userId !== input.ownerId ||
    r.evento.userId !== input.ownerId || r.evento.leadId !== x.id || r.evento.versao !== x.versao || r.evento.tipo !== q.acao || Date.parse(r.evento.instante) !== Date.parse(x.updatedAt) ||
    x.versao !== (q.acao === 'criar' ? 1 : q.versaoEsperada + 1)) throw Error('Confirmação divergente.');
  if ((q.acao === 'criar' || q.acao === 'editar') && Object.entries(q.dados).some(([key, value]) => {
    const actual = x[key as keyof Registro151];
    return key === 'proximaEm' && value !== null && typeof actual === 'string' ? Date.parse(actual) !== Date.parse(String(value)) : actual !== value;
  })) throw Error('Campos não confirmados.');
  if ((q.acao === 'criar' && (x.estado !== 'aberto' || x.etapa !== 'novo')) ||
    (q.acao === 'mover' && (x.etapa !== q.etapa || x.estado !== 'aberto')) ||
    (q.acao === 'perder' && (x.estado !== 'perdido' || x.motivo !== q.motivo)) ||
    (q.acao === 'reabrir' && (x.estado !== 'aberto' || x.etapa !== q.etapa)) ||
    (q.acao === 'duplicar' && (x.estado !== 'duplicado' || x.tipoAlvo !== q.tipoAlvo || x.alvoId !== q.alvoId)) ||
    (q.acao === 'converter' && (x.estado !== 'convertido' || !x.clienteId || (q.modo === 'vincular' && x.clienteId !== q.clienteId)))) throw Error('Estado não confirmado.');
  return r;
}
export function validarRecuperacaoUI151(raw: unknown, input: Intencao151) {
  const r = recuperacao151.parse(raw); envelope151(r, input);
  if (r.status === 'confirmado') return { status: 'confirmado' as const, resultado: validarComandoUI151(r.resultado, input) };
  if (r.requestId !== input.requestId || exato151(r.request) !== exato151(input.request)) throw Error('Consulta exata divergente.');
  return r;
}
/** Não duplica cartões/eventos já carregados. Conflitos de revisão exigem reler. */
export function juntarPagina151<T extends { id: string }>(before: T[], after: T[]): T[] {
  const ids = new Set(before.map(x => x.id));
  if (after.some(x => ids.has(x.id))) throw Error('A lista mudou durante a paginação. Atualize o quadro.');
  return [...before, ...after];
}
export async function esperar151<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort: (() => void) | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Error('Resultado sem confirmação.')), 30_000);
      abort = () => reject(Error('Leitura revogada.'));
      if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true });
    });
    return await Promise.race([promise, timeout]);
  } finally { if (timer) clearTimeout(timer); if (abort) signal?.removeEventListener('abort', abort); }
}
export function localBrasil151(value: string | null): string {
  if (!value) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(value));
  const p = (type: string) => parts.find(x => x.type === type)?.value ?? '';
  return `${p('year')}-${p('month')}-${p('day')}T${p('hour')}:${p('minute')}`;
}
export function formatarInstante151(value: string | null): string {
  return value ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : 'Sem agendamento';
}
export function draft151(r: Registro151 | null): Draft151 {
  return { nome: r?.nome ?? '', documento: r?.documento ?? '', whatsapp: r?.whatsapp ?? '', email: r?.email ?? '', origem: r?.origem ?? 'manual', origemDescricao: r?.origemDescricao ?? '', observacao: r?.observacao ?? '', proximaDescricao: r?.proximaDescricao ?? '', proximaLocal: localBrasil151(r?.proximaEm ?? null) };
}
export function dadosDraft151(d: Draft151) {
  const optional = (s: string) => s.trim() || null;
  const instante = d.proximaLocal ? new Date(`${d.proximaLocal}:00-03:00`).toISOString() : null;
  return dadosEdicao151.parse({ nome: d.nome.trim(), documento: optional(d.documento), whatsapp: optional(d.whatsapp), email: optional(d.email), origem: d.origem, origemDescricao: d.origem === 'outra' ? optional(d.origemDescricao) : null, observacao: optional(d.observacao), proximaDescricao: optional(d.proximaDescricao), proximaEm: instante });
}
export function contatoMascarado151(r: Registro151): string {
  if (r.whatsapp) return `•••• ${r.whatsapp.replace(/\D/g, '').slice(-4)}`;
  if (r.email) { const [name, domain] = r.email.split('@'); return `${name.slice(0, 1)}•••@${domain}`; }
  return 'Sem contato';
}

export const nomeReservado152 = 'Autocadastro pendente';
export type IntencaoUI152 = Intencao151 | IntencaoBridge152;
export const bridgeResultado152 = (r: ResultadoBridge152): r is ReciboBridge152 => r.versao === 'leads_bridge152_v1';
/** Relógio local é apenas ocultação preventiva; não certifica estado ou evento. */
export function identificacaoFonteUI152(f: Fonte152 | null | undefined, now = Date.now()) {
  return f?.estadoOrigem === 'pendente' && Number.isFinite(now) && now < Date.parse(f.expiraEmFonte) ? f.identificacao : null;
}
export function propostaCliente152(r: Registro151, f: Fonte152 | null | undefined, now = Date.now()) {
  const publicData = identificacaoFonteUI152(f, now);
  const privateOnly = r.origem !== 'autocadastro' || f?.decisaoContinuidade === 'continuar_privado' && f.estadoOrigem !== 'pendente';
  return { nome: r.origem !== 'autocadastro' || r.nome !== nomeReservado152 ? r.nome : privateOnly ? null : publicData?.nome ?? null,
    cpf_cnpj: r.documento, telefone: privateOnly ? null : publicData?.telefone ?? null,
    whatsapp: r.whatsapp, email: r.email ?? (privateOnly ? null : publicData?.email ?? null), observacoes: r.observacao };
}
export function validarFonteUI152(raw: unknown, scope: Scope151, id: string): LeituraFonte152 {
  const r = leituraFonte152.parse(raw); envelope151(r, scope);
  if (r.leadId !== id || r.fonte && (r.fonte.ownerId !== scope.ownerId || r.fonte.generation !== scope.generation || r.fonte.leadId !== id) ||
    r.eventos.some(e => e.leadId !== id || e.solicitacaoId !== r.fonte?.solicitacaoId) || new Set(r.eventos.map(e => e.id)).size !== r.eventos.length ||
    r.nextCursor && (r.eventos.length !== 25 || r.nextCursor.id !== r.eventos.at(-1)?.id || r.nextCursor.instante !== r.eventos.at(-1)?.instante)) throw Error('Fonte ou histórico de outra leitura.');
  return r;
}
export function validarResultadoUI152(raw: unknown, input: IntencaoUI152): ResultadoBridge152 {
  if ((raw as { versao?: string } | null)?.versao !== 'leads_bridge152_v1') {
    if (!['criar', 'editar', 'mover', 'nota', 'perder', 'reabrir', 'duplicar', 'converter'].includes(input.request.acao)) throw Error('Envelope da ponte ausente.');
    return validarComandoUI151(raw, intencao151.parse(input));
  }
  if (!['converter', 'importar_autocadastro', 'sincronizar_autocadastro', 'decidir_continuidade_autocadastro'].includes(input.request.acao)) throw Error('Envelope152 fora da operação nominal.');
  const r = reciboBridge152.parse(raw); envelope151(r, input);
  const q = input.request;
  if (r.requestId !== input.requestId || exato151(r.request) !== exato151(q) ||
    (q.acao === 'importar_autocadastro' ? r.solicitacaoId !== q.solicitacaoId : !('id' in q) || r.leadId !== q.id)) throw Error('Recibo de outra intenção.');
  if (r.desfecho !== 'aplicado' && r.eventoLeadId !== null) throw Error('Recusa/convergência não cria evento de lead.');
  if (q.acao === 'importar_autocadastro' && r.desfecho === 'aplicado' && (r.versaoLead !== 1 || !r.eventoLeadId || r.clienteId !== null || r.estadoSolicitacao !== 'pendente')) throw Error('Importação divergente.');
  if (q.acao === 'converter') {
    if (r.desfecho === 'aplicado' && (!r.clienteId || !r.eventoLeadId || r.versaoLead !== q.versaoEsperada + 1)) throw Error('Conversão não aplicada.');
    if (r.desfecho === 'convergente' && (!r.clienteId || r.clienteId !== (r.clienteCanonico122Id ?? r.clienteContinuidadeId))) throw Error('Convergência sem destino estabelecido.');
    if (['aplicado', 'convergente'].includes(r.desfecho) && q.modo === 'vincular' && r.clienteId !== q.clienteId) throw Error('Destino escolhido divergente.');
  }
  return r;
}
export function validarRecuperacaoUI152(raw: unknown, input: IntencaoUI152) {
  if ((raw as { versao?: string } | null)?.versao !== 'leads_bridge152_v1') {
    if (input.request.acao === 'converter' || ['importar_autocadastro', 'sincronizar_autocadastro', 'decidir_continuidade_autocadastro'].includes(input.request.acao)) throw Error('Recuperação152 ausente.');
    return validarRecuperacaoUI151(raw, intencao151.parse(input));
  }
  const r = recuperacaoBridge152.parse(raw); envelope151(r, input);
  if (r.status === 'confirmado') return { status: 'confirmado' as const, resultado: validarResultadoUI152(r.resultado, input) };
  if (r.requestId !== input.requestId || exato151(r.request) !== exato151(input.request)) throw Error('Recuperação de outra intenção.');
  return r;
}
export function mensagemResultado152(r: ReciboBridge152) {
  return ({ aplicado: 'Operação aplicada e confirmada.', ja_importado: 'Solicitação já importada. O mesmo lead foi reutilizado, sem aprovar o cadastro.',
    convergente: 'Conversão já estabelecida para o mesmo cliente. A ficha atual será relida.', sem_alteracao: 'Pedido confirmado sem alteração.',
    decisao_necessaria: 'Conversão não confirmada: sincronize a origem e registre uma decisão comercial explícita. O lead não foi encerrado.',
    conflito_destino: 'Conversão recusada: o destino escolhido difere do cliente estabelecido. Nenhum cliente foi substituído.' })[r.desfecho];
}
export function conversaoCanonicaUI152(receipt: ReciboBridge152, current: Registro151 | null | undefined) {
  return receipt.request.acao === 'converter' && ['aplicado', 'convergente'].includes(receipt.desfecho) && !!receipt.clienteId &&
    current?.id === receipt.leadId && current.estado === 'convertido' && current.clienteId === receipt.clienteId;
}
