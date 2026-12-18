// Etapa152: a fonte pública é projeção efêmera separada, nunca snapshot no recibo.
// Dependência de mão única: leads151 não importa este módulo.
import { z } from 'zod';
import {
  id151, generation151, instanteUtc151, scope151, texto151, comando151,
  respostaComando151, recuperacao151, canonical151, type RespostaComando151,
} from './leads151';
import { payload122 } from './autocadastro122';

export const uuidBridge152 = z.string().uuid().refine(v => v === v.toLowerCase(), 'UUID deve ser canônico minúsculo.');
const version152 = z.number().int().min(1).max(2147483647);
const expected152 = z.number().int().min(1).max(2147483646);
const cursor152 = z.object({ instante: instanteUtc151, id: uuidBridge152 }).strict();
const continuidade152 = z.enum(['continuar_privado', 'revisado_sem_continuar']);
const estadoOrigem152 = z.enum(['pendente', 'aprovado', 'rejeitado', 'expirado', 'revogado']);
const estadoSolicitacao152 = z.enum(['pendente', 'aprovado', 'rejeitado']);
const desfecho152 = z.enum(['aplicado', 'ja_importado', 'convergente', 'sem_alteracao', 'decisao_necessaria', 'conflito_destino']);
const importar152 = z.object({ acao: z.literal('importar_autocadastro'), solicitacaoId: uuidBridge152 }).strict();
const sincronizar152 = z.object({ acao: z.literal('sincronizar_autocadastro'), id: uuidBridge152 }).strict();
const decidir152 = z.object({ acao: z.literal('decidir_continuidade_autocadastro'), id: uuidBridge152,
  versaoFonteEsperada: expected152, decisao: continuidade152, justificativa: texto151(1000, 3),
}).strict();
export const comandoBridge152 = z.discriminatedUnion('acao', [importar152, sincronizar152, decidir152]);
// Converter permanece literal151, sem contato, snapshot ou novo campo de confirmação.
const converter152 = z.object({ acao: z.literal('converter'), id: uuidBridge152,
  versaoEsperada: expected152, modo: z.enum(['criar', 'vincular']), clienteId: id151.nullable(), candidatosRevisados: z.literal(true),
}).strict().refine(v => (v.modo === 'criar') === (v.clienteId === null), 'Selecione o cliente somente no vínculo.');
const requestRecibo152 = z.union([comandoBridge152, converter152]);
export const intencaoBridge152 = scope151.extend({ requestId: uuidBridge152, request: comandoBridge152 }).strict();
// A rota resultado recebe a intenção inteira151 ou152; o envelope depende da ação.
export const resultadoInputBridge152 = scope151.extend({ requestId: uuidBridge152,
  request: z.union([comandoBridge152, converter152, comando151.refine(q => q.acao !== 'converter')]),
}).strict();
export const importarInput152 = scope151.extend({ requestId: uuidBridge152, request: importar152 }).strict();
export const sincronizarInput152 = scope151.extend({ requestId: uuidBridge152, request: sincronizar152 }).strict();
export const decidirInput152 = scope151.extend({ requestId: uuidBridge152, request: decidir152 }).strict();
export const fonteInput152 = scope151.extend({ id: uuidBridge152, cursor: cursor152.nullable() }).strict();
const envelope152 = z.object({ versao: z.literal('leads_bridge152_v1'), ownerId: id151, generation: generation151 }).strict();

export const reciboBridge152 = envelope152.extend({
  requestId: uuidBridge152, request: requestRecibo152, solicitacaoId: uuidBridge152, leadId: uuidBridge152,
  versaoFonte: version152, desfecho: desfecho152, clienteId: id151.nullable(),
  clienteCanonico122Id: id151.nullable(), clienteContinuidadeId: id151.nullable(), estadoSolicitacao: estadoSolicitacao152,
  eventoOrigemId: uuidBridge152.nullable(), eventoLeadId: uuidBridge152.nullable(), versaoLead: version152,
}).strict().superRefine((r, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
  const q = r.request, destino = r.clienteCanonico122Id ?? r.clienteContinuidadeId;
  if ((r.estadoSolicitacao === 'aprovado') !== (r.clienteCanonico122Id !== null)) fail('Decisão122 e cliente canônico inconsistentes.');
  if (r.clienteId !== destino) fail('Destino comercial não corresponde ao cliente estabelecido.');
  if (q.acao === 'importar_autocadastro' ? q.solicitacaoId !== r.solicitacaoId : q.id !== r.leadId) fail('Identidade do recibo diverge da intenção.');
  if (r.eventoLeadId !== null && r.eventoLeadId === r.eventoOrigemId) fail('Eventos de origem e lead são distintos.');
  if (r.desfecho !== 'aplicado' && r.eventoLeadId !== null) fail('Resultado sem mutação não pode inventar evento151.');
  if (r.desfecho === 'ja_importado' && q.acao !== 'importar_autocadastro') fail('Já importado exige importação.');
  if ((r.desfecho === 'convergente' || r.desfecho === 'conflito_destino') && q.acao !== 'converter') fail('Destino exige conversão.');
  if (q.acao === 'importar_autocadastro' && !['aplicado', 'ja_importado'].includes(r.desfecho)) fail('Importação possui desfecho incompatível.');
  if (q.acao === 'sincronizar_autocadastro' && !['aplicado', 'sem_alteracao'].includes(r.desfecho)) fail('Sincronização possui desfecho incompatível.');
  if (q.acao === 'decidir_continuidade_autocadastro' && !['aplicado', 'sem_alteracao', 'decisao_necessaria'].includes(r.desfecho)) fail('Continuidade possui desfecho incompatível.');
  if (q.acao === 'converter' && !['aplicado', 'convergente', 'decisao_necessaria', 'conflito_destino'].includes(r.desfecho)) fail('Conversão possui desfecho incompatível.');
  if (r.desfecho === 'aplicado') {
    if (q.acao === 'importar_autocadastro' && (r.versaoLead !== 1 || r.eventoLeadId === null || r.eventoOrigemId === null || r.estadoSolicitacao !== 'pendente' || r.clienteId !== null || r.clienteContinuidadeId !== null)) fail('Importação aplicada exige criação técnica sem decisão122.');
    if (q.acao === 'converter' && (r.versaoLead !== q.versaoEsperada + 1 || r.eventoLeadId === null || r.clienteId === null)) fail('Conversão aplicada exige incremento e evento próprios.');
    if (q.acao === 'sincronizar_autocadastro' || q.acao === 'decidir_continuidade_autocadastro') {
      if (r.eventoOrigemId === null || r.eventoLeadId !== null) fail('Observação aplicada exige apenas evento de origem.');
    }
    if (q.acao === 'decidir_continuidade_autocadastro' && r.versaoFonte !== q.versaoFonteEsperada + 1) fail('Continuidade aplicada exige incremento próprio da fonte.');
  }
  if (q.acao === 'decidir_continuidade_autocadastro' && r.desfecho === 'sem_alteracao' && r.versaoFonte !== q.versaoFonteEsperada) fail('Continuidade sem alteração conserva versão observada.');
  if (r.desfecho === 'convergente' && (r.clienteId === null || r.eventoLeadId !== null)) fail('Convergência exige destino confirmado, sem incremento151.');
  if (q.acao === 'converter' && q.modo === 'vincular') {
    if (['aplicado', 'convergente'].includes(r.desfecho) && r.clienteId !== q.clienteId) fail('Vínculo não confirmou o destino escolhido.');
    if (r.desfecho === 'conflito_destino' && (r.clienteId === null || r.clienteId === q.clienteId)) fail('Conflito deve informar destino estabelecido diferente.');
  }
  if (r.desfecho === 'conflito_destino' && (q.acao !== 'converter' || q.modo !== 'vincular')) fail('Conflito de destino exige vínculo explícito.');
  // Uma ocorrência própria pode registrar observação de origem sem alterar lead;
  // a ausência de evento151 acima é obrigatória, não a ausência de ocorrência152.
  if (r.desfecho === 'sem_alteracao' && r.eventoOrigemId !== null) fail('Sem alteração não inventa ocorrência própria.');
});

export const resultadoBridge152 = z.union([respostaComando151, reciboBridge152]);
// O envelope externo152 pode conter o recibo histórico151 de um converter manual.
export const recuperacaoBridge152 = z.discriminatedUnion('status', [
  envelope152.extend({ status: z.literal('confirmado'), resultado: resultadoBridge152 }).strict(),
  envelope152.extend({ status: z.literal('ausente'), requestId: uuidBridge152, request: requestRecibo152 }).strict(),
]).superRefine((r, ctx) => {
  if (r.status !== 'confirmado') return;
  const x = r.resultado;
  if (r.ownerId !== x.ownerId || r.generation !== x.generation || (x.versao === 'leads151_v1' && x.request.acao !== 'converter')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Recuperação152 deve corresponder ao recibo e à conversão histórica.' });
  }
});
export const recuperacaoResultado152 = z.union([recuperacao151, recuperacaoBridge152]).superRefine((r, ctx) => {
  if (r.versao === 'leads151_v1') {
    const q = r.status === 'confirmado' ? r.resultado.request : r.request;
    if (q.acao === 'converter') ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Recuperação de converter exige envelope externo152.' });
  }
});

// Validar122 sem alterar a saída: telefone3–20 legítimo, sem reinterpretar DDD/WhatsApp.
const seguro152 = (v: string) => !/[\u0000-\u001f\u007f-\u009f]/u.test(v);
export const identificacao152 = z.object({ nome: z.string().min(2).max(255).refine(seguro152),
  telefone: z.string().min(3).max(20).refine(seguro152).nullable(), email: z.string().max(320).refine(seguro152).nullable(),
}).strict().refine(v => {
  const raw = { nome: v.nome, ...(v.telefone !== null ? { telefone: v.telefone } : {}), ...(v.email !== null ? { email: v.email } : {}) };
  const p = payload122.safeParse(raw);
  return p.success && canonical151(raw) === canonical151(p.data) && v.telefone !== '' && v.email !== '';
}, 'Identificação122 inválida ou não canônica.');
const legado152 = (max: number) => z.string().max(max).refine(v => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)).nullable();
export const cliente152 = z.object({ id: id151, nome: z.string().min(1).max(255).refine(v => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)), documento: legado152(64), telefone: legado152(64), email: legado152(320) }).strict();
// Comparação textual UTC preserva microssegundos, inclusive +00:00 versus Z.
export function tempoBridge152(v: string): string {
  return v.slice(0, 19) + '.' + (/\.(\d+)/.exec(v)?.[1] ?? '').padEnd(6, '0');
}
export const fonte152 = z.object({ ownerId: id151, generation: generation151, solicitacaoId: uuidBridge152, leadId: uuidBridge152,
  versaoFonte: version152, criadoEmFonte: instanteUtc151, expiraEmFonte: instanteUtc151, estadoOrigem: estadoOrigem152,
  decisaoNecessaria: z.boolean(), decisaoContinuidade: continuidade152.nullable(), clienteCanonico122Id: id151.nullable(),
  clienteContinuidadeId: id151.nullable(), identificacao: identificacao152.nullable(), sincronizacaoPendente: z.boolean(),
}).strict().superRefine((f, ctx) => {
  const fail = () => ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Fonte152 inconsistente.' });
  if (tempoBridge152(f.criadoEmFonte) >= tempoBridge152(f.expiraEmFonte)) fail();
  if ((f.estadoOrigem === 'aprovado') !== (f.clienteCanonico122Id !== null)) fail();
  if (f.estadoOrigem !== 'pendente' && f.identificacao !== null) fail();
  if (['rejeitado', 'expirado', 'revogado'].includes(f.estadoOrigem) && f.decisaoContinuidade === null && !f.decisaoNecessaria) fail();
  if (f.clienteContinuidadeId !== null && f.decisaoContinuidade !== 'continuar_privado') fail();
});
export const eventoOrigem152 = z.object({ id: uuidBridge152, solicitacaoId: uuidBridge152, leadId: uuidBridge152,
  tipo: z.enum(['importado', 'aprovado', 'rejeitado', 'expirado', 'revogado', 'continuidade_decidida']),
  instante: instanteUtc151, efetivoEm: instanteUtc151, versaoFonte: version152, decisaoNecessaria: z.boolean(),
  decisaoContinuidade: continuidade152.nullable(), clienteCanonico122Id: id151.nullable(), clienteContinuidadeId: id151.nullable(),
}).strict().superRefine((e, ctx) => {
  if ((e.tipo === 'aprovado' && e.clienteCanonico122Id === null) || (['importado', 'rejeitado', 'expirado', 'revogado'].includes(e.tipo) && e.clienteCanonico122Id !== null) || (e.tipo === 'continuidade_decidida' && e.decisaoContinuidade === null) || (e.clienteContinuidadeId !== null && e.decisaoContinuidade !== 'continuar_privado')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Evento de origem inconsistente.' });
  }
});
export const leituraFonte152 = envelope152.extend({ leadId: uuidBridge152, fonte: fonte152.nullable(), cliente: cliente152.nullable(),
  eventos: z.array(eventoOrigem152).max(25), nextCursor: cursor152.nullable(),
}).strict().superRefine((r, ctx) => {
  const fail = () => ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Leitura de fonte não corresponde ao escopo/histórico.' });
  if (r.fonte === null) {
    if (r.cliente !== null || r.eventos.length !== 0 || r.nextCursor !== null) fail();
    return;
  }
  const f = r.fonte, destino = f.clienteCanonico122Id ?? f.clienteContinuidadeId;
  if (f.ownerId !== r.ownerId || f.generation !== r.generation || f.leadId !== r.leadId) fail();
  if (destino === null ? r.cliente !== null : r.cliente === null || r.cliente.id !== destino) fail();
  if (new Set(r.eventos.map(e => e.id)).size !== r.eventos.length) fail();
  if (r.eventos.some(e => e.solicitacaoId !== f.solicitacaoId || e.leadId !== r.leadId || e.versaoFonte > f.versaoFonte)) fail();
});

export type ComandoBridge152 = z.infer<typeof comandoBridge152>;
export type IntencaoBridge152 = z.infer<typeof intencaoBridge152>;
export type ReciboBridge152 = z.infer<typeof reciboBridge152>;
export type RecuperacaoBridge152 = z.infer<typeof recuperacaoBridge152>;
export type Fonte152 = z.infer<typeof fonte152>;
export type LeituraFonte152 = z.infer<typeof leituraFonte152>;
export type EventoOrigem152 = z.infer<typeof eventoOrigem152>;
export type ResultadoBridge152 = RespostaComando151 | ReciboBridge152;
export type ResultadoInputBridge152 = z.infer<typeof resultadoInputBridge152>;
