// Etapa151 — autoria somente. Fixtures em RAM, sem PG/env/rede/importação do appRouter.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  scope151, filtros151, cursor151, dados151, comando151, listarInput151, detalheInput151,
  candidatosInput151, resultadoInput151, intencao151, registro151, evento151, lista151,
  detalhe151, candidatos151, respostaComando151, recuperacao151, canonical151, dataCivil151,
  type Scope151, type Comando151, type Intencao151, type Registro151, type RespostaComando151,
} from '../shared/leads151';
import {
  autorizarGestao151, listarLeads151, detalharLead151, buscarCandidatos151,
  executarLead151, consultarResultado151, type Client151, type PerfilClient151,
} from './services/leads151';
import { COOKIE_NAME } from '../shared/const';
import { sessionScope51 } from './services/obrigacoes51Rpc';
import type { TrpcContext } from './_core/context';

const boundary151 = vi.hoisted(() => ({
  generation: vi.fn(async (_headers: Record<string, unknown>) => {}),
  provider: vi.fn(async (): Promise<any> => null),
}));
vi.mock('./db', () => ({ getSupabaseClientAsync: boundary151.provider }));
vi.mock('./services/dataGeneration131', () => ({ assertDataGeneration131: boundary151.generation }));
import { leads151Router, inputContext151 } from './routers/leads151';

const ID = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const EVENT = '33333333-3333-4333-8333-333333333333';
const REQUEST = '44444444-4444-4444-8444-444444444444';
const AT = '2026-12-17T17:00:00.123456Z';
const BEFORE = '2026-12-17T16:00:00.123456Z';
const cookie = `${COOKIE_NAME}=fixture151-privada`;
const scope: Scope151 = { ownerId: 1, sessionScope: sessionScope51(1, cookie), generation: 3 };
const data = () => ({ nome: 'Pessoa Fictícia151', documento: null, whatsapp: null, email: null,
  origem: 'manual' as const, origemDescricao: null, observacao: null, proximaDescricao: null, proximaEm: null });
const filters = () => ({ busca: '', origem: 'todas' as const, inicio: null, fim: null, proxima: 'todas' as const });
const listInput = () => listarInput151.parse({ ...scope, estado: 'aberto', etapa: null, filtros: filters(), cursor: null });
const detailInput = () => detalheInput151.parse({ ...scope, id: ID, cursor: null });
const candidateInput = () => candidatosInput151.parse({ ...scope, id: ID, busca: '', offset: 0 });
const intent = (request: Comando151 = { acao: 'criar', id: ID, dados: data() }): Intencao151 => ({ ...scope, requestId: REQUEST, request });
function row(patch: Partial<Registro151> = {}): Registro151 {
  return { id: ID, userId: 1, ...data(), etapa: 'novo', estado: 'aberto', entradaEtapa: AT,
    createdAt: AT, updatedAt: AT, versao: 1, clienteId: null, motivo: null, justificativa: null, tipoAlvo: null, alvoId: null, ...patch };
}
const base = () => ({ versao: 'leads151_v1' as const, ownerId: 1, generation: 3 });
const list = (items: Registro151[] = []) => ({ ...base(), items,
  counts: { novo: items.filter(x => x.estado === 'aberto' && x.etapa === 'novo').length, em_contato: 0, documentacao: 0, em_analise: 0, encerrados: items.filter(x => x.estado !== 'aberto').length }, nextCursor: null });
function result(i = intent()): RespostaComando151 {
  const q = i.request;
  const r = row(q.acao === 'criar' ? {} : { versao: q.versaoEsperada + 1, createdAt: BEFORE, entradaEtapa: BEFORE });
  if (q.acao === 'criar' || q.acao === 'editar') Object.assign(r, q.dados);
  if (q.acao === 'mover' || q.acao === 'reabrir') Object.assign(r, { etapa: q.etapa, entradaEtapa: AT });
  if (q.acao === 'reabrir') r.justificativa = q.justificativa;
  if (q.acao === 'perder') Object.assign(r, { estado: 'perdido', motivo: q.motivo, justificativa: q.justificativa || null });
  if (q.acao === 'duplicar') Object.assign(r, { estado: 'duplicado', tipoAlvo: q.tipoAlvo, alvoId: q.alvoId, justificativa: q.justificativa });
  if (q.acao === 'converter') Object.assign(r, { estado: 'convertido', clienteId: q.clienteId ?? 21 });
  return { ...base(), requestId: i.requestId, request: q, registro: r,
    evento: { id: EVENT, leadId: q.id, userId: 1, tipo: q.acao, instante: AT, versao: r.versao, descricao: q.acao === 'nota' ? q.texto : 'Evento comercial fictício151' } };
}
function memory(dataValue: unknown, error: unknown = null, rows: unknown[] = []) {
  const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const queries: unknown[][] = [];
  const client: Client151 & PerfilClient151 & { calls: typeof calls; queries: typeof queries } = {
    calls, queries,
    rpc: async (name, args) => { calls.push({ name, args }); return { data: dataValue, error, status: error ? 400 : 200, statusText: '' }; },
    from: table => { queries.push([table]); return { select: columns => { queries.push(['select', columns]); return {
      eq: (column, value) => { queries.push(['eq', column, value]); return { order: columnName => { queries.push(['order', columnName]); return { limit: async count => { queries.push(['limit', count]); return { data: rows, error: null, status: 200, statusText: '', count: null }; } }; } }; },
    }; } }; },
  };
  return client;
}
const allCommands: Comando151[] = [
  { acao: 'criar', id: ID, dados: data() }, { acao: 'editar', id: ID, versaoEsperada: 1, dados: { ...data(), nome: 'Nome Fictício Editado' } },
  { acao: 'mover', id: ID, versaoEsperada: 1, etapa: 'em_contato' },
  { acao: 'nota', id: ID, versaoEsperada: 1, texto: 'Nota fictícia sem contato.' },
  { acao: 'perder', id: ID, versaoEsperada: 1, motivo: 'outro', justificativa: 'Motivo fictício151' },
  { acao: 'reabrir', id: ID, versaoEsperada: 1, etapa: 'documentacao', justificativa: 'Retomada fictícia151' },
  { acao: 'duplicar', id: ID, versaoEsperada: 1, tipoAlvo: 'lead', alvoId: OTHER, justificativa: 'Registro fictício repetido151' },
  { acao: 'duplicar', id: ID, versaoEsperada: 1, tipoAlvo: 'cliente', alvoId: '21', justificativa: 'Cadastro fictício existente151' },
  { acao: 'converter', id: ID, versaoEsperada: 1, modo: 'criar', clienteId: null, candidatosRevisados: true },
  { acao: 'converter', id: ID, versaoEsperada: 1, modo: 'vincular', clienteId: 21, candidatosRevisados: true },
];

beforeEach(() => {
  boundary151.generation.mockReset().mockResolvedValue(undefined);
  boundary151.provider.mockReset().mockResolvedValue(null);
});

describe('backend151 — contrato público estrito', () => {
  it('mantém schemas e aliases fixos sem acao nos inputs de consultas', () => {
    for (const s of [scope151, filtros151, cursor151, dados151, comando151, listarInput151, detalheInput151,
      candidatosInput151, resultadoInput151, registro151, evento151, lista151, detalhe151, candidatos151,
      respostaComando151, recuperacao151, intencao151]) expect(typeof s.safeParse).toBe('function');
    expect(resultadoInput151).toBe(intencao151);
    for (const [s, input] of [[listarInput151, listInput()], [detalheInput151, detailInput()], [candidatosInput151, candidateInput()]] as const) expect(s.safeParse({ ...input, acao: 'listar' }).success).toBe(false);
    expect(intencao151.safeParse({ ...intent(), requestId: undefined }).success).toBe(false);
    expect(intencao151.safeParse({ ...intent(), userId: 2 }).success).toBe(false);
  });
  it('cadastrar só nome aceita opcionais null e normaliza vazio/documento/contato', () => {
    expect(dados151.parse(data())).toEqual(data());
    expect(dados151.parse({ ...data(), nome: '  Nome Fictício  ', documento: '529.982.247-25', whatsapp: '+55 (11) 99999-8888', email: ' FICTICIO@EXAMPLE.INVALID ', observacao: '' })).toMatchObject({
      nome: 'Nome Fictício', documento: '52998224725', whatsapp: '5511999998888', email: 'ficticio@example.invalid', observacao: null,
    });
    expect(dados151.parse({ ...data(), documento: '04.252.011/0001-10' }).documento).toBe('04252011000110');
    expect(dados151.parse({ ...data(), documento: '', whatsapp: '', email: '' })).toMatchObject({ documento: null, whatsapp: null, email: null });
  });
  it.each([
    { nome: 'x' }, { nome: 'x'.repeat(256) }, { documento: '11111111111' }, { documento: '52998224724' },
    { documento: 'abc52998224725' }, { whatsapp: '99999' }, { whatsapp: '5511999998888x' }, { email: 'sem-arroba' },
    { observacao: 'segredo\u0000' }, { observacao: 'x'.repeat(4001) }, { proximaDescricao: 'Somente texto' },
    { proximaEm: AT }, { origem: 'autocadastro' }, { credito: '100.00' },
  ])('recusa dados inválidos/fora da fatia %#', patch => expect(dados151.safeParse({ ...data(), ...patch }).success).toBe(false));
  it.each(['2026-02-29', '2026-13-01', '2026-00-01', '2026-04-31', '0000-01-01', '2026-1-01'])('recusa data civil %s', d => expect(dataCivil151(d)).toBe(false));
  it('data civil bissexta e agendamento pareado com offset são válidos', () => {
    expect(dataCivil151('2028-02-29')).toBe(true);
    expect(dados151.safeParse({ ...data(), proximaDescricao: 'Ação fictícia', proximaEm: '2026-12-18T10:00:00-03:00' }).success).toBe(true);
    expect(filtros151.safeParse({ ...filters(), inicio: '2026-12-18', fim: '2026-12-17' }).success).toBe(false);
    expect(cursor151.safeParse({ instante: '2026-12-17T10:00:00-03:00', id: ID }).success).toBe(false);
  });
  it.each(allCommands)('aceita comando comercial $acao sem campos financeiros', q => expect(comando151.parse(q)).toEqual(q));
  it.each([
    { acao: 'mover', id: ID, versaoEsperada: 0, etapa: 'novo' },
    { acao: 'mover', id: ID, versaoEsperada: 1.5, etapa: 'novo' },
    { acao: 'mover', id: ID, versaoEsperada: 1, etapa: 'aprovado' },
    { acao: 'perder', id: ID, versaoEsperada: 1, motivo: 'outro', justificativa: '' },
    { acao: 'reabrir', id: ID, versaoEsperada: 1, etapa: 'novo', justificativa: ' ' },
    { acao: 'duplicar', id: ID, versaoEsperada: 1, tipoAlvo: 'lead', alvoId: ID, justificativa: 'Autorreferência' },
    { acao: 'duplicar', id: ID, versaoEsperada: 1, tipoAlvo: 'cliente', alvoId: '01', justificativa: 'Não canônico' },
    { acao: 'converter', id: ID, versaoEsperada: 1, modo: 'criar', clienteId: 21, candidatosRevisados: true },
    { acao: 'converter', id: ID, versaoEsperada: 1, modo: 'vincular', clienteId: null, candidatosRevisados: true },
    { acao: 'converter', id: ID, versaoEsperada: 1, modo: 'criar', clienteId: null, candidatosRevisados: false },
    { acao: 'nota', id: ID, versaoEsperada: 1, texto: ' ', userId: 2 },
  ])('recusa comando sem versão/revisão/justificativa válida %#', q => expect(comando151.safeParse(q).success).toBe(false));
  it('JSON semanticamente igual ignora ordem de chaves sem colapsar tipos', () => {
    expect(canonical151({ aa: 2, b: { x: null, y: true } })).toBe(canonical151({ b: { y: true, x: null }, aa: 2 }));
    expect(canonical151({ id: 1 })).not.toBe(canonical151({ id: '1' }));
    for (const v of [NaN, Infinity, 1.5, undefined, new Date()]) expect(() => canonical151(v)).toThrow();
  });
  it.each([
    { estado: 'convertido', clienteId: null }, { estado: 'aberto', clienteId: 21 }, { estado: 'perdido', motivo: null },
    { estado: 'duplicado', tipoAlvo: null, alvoId: null }, { estado: 'aberto', tipoAlvo: 'cliente', alvoId: '21' },
    { updatedAt: BEFORE }, { entradaEtapa: BEFORE }, { versao: Infinity }, { userId: 1.5 },
  ])('estado impossível não passa como registro %#', patch => expect(registro151.safeParse(row(patch as Partial<Registro151>)).success).toBe(false));
  it('campos estranhos, >25 linhas e contagem não finita não passam; etapa preserva contrato literal', () => {
    expect(registro151.safeParse({ ...row(), saldo: '10.00' }).success).toBe(false);
    expect(lista151.safeParse(list(Array.from({ length: 26 }, () => row()))).success).toBe(false);
    expect(lista151.safeParse({ ...list(), counts: { ...list().counts, novo: NaN } }).success).toBe(false);
    expect(listarInput151.safeParse({ ...listInput(), estado: 'encerrados', etapa: 'novo' }).success).toBe(true);
    expect(candidatosInput151.safeParse({ ...candidateInput(), offset: -1 }).success).toBe(false);
  });
});

describe('backend151 — RPCs e confirmação semântica', () => {
  it.each(allCommands)('executa $acao uma única vez na RPC atômica e valida resultado', async q => {
    const i = intent(q), r = result(i), c = memory(r);
    expect(await executarLead151(c, scope, i)).toEqual(r);
    expect(c.calls).toEqual([{ name: 'rpc_leads151_comando', args: { p_user_id: 1, p_generation: 3, p_request_id: REQUEST, p_request: q } }]);
    expect(c.calls[0]!.args).not.toHaveProperty('sessionScope');
  });
  it('replay mantém UUID/request; recibo antigo é aceito sem fabricar nova versão ou cliente', async () => {
    const i = intent(allCommands[8]!), r = result(i), c = memory(r);
    expect(await executarLead151(c, scope, i)).toEqual(await executarLead151(c, scope, i));
    expect(c.calls[0]!.args).toEqual(c.calls[1]!.args);
    expect((await executarLead151(c, scope, i)).registro.clienteId).toBe(21);
  });
  it('normalização acontece antes do RPC, não altera identidade semântica do recibo', async () => {
    const i = intent(), c = memory(result(i));
    const raw = { ...i, request: { ...i.request, dados: { ...data(), nome: `  ${data().nome} `, documento: '', whatsapp: '' } } };
    expect(await executarLead151(c, scope, raw)).toEqual(result(i));
    expect(c.calls[0]!.args.p_request).toEqual(i.request);
  });
  it('request com outra ordem de propriedades é semântico exato, sem hash JSONB', async () => {
    const i = intent(), r = result(i);
    const reversed = Object.fromEntries(Object.entries(i.request).reverse());
    expect(await executarLead151(memory({ ...r, request: reversed }), scope, i)).toEqual({ ...r, request: reversed });
  });
  it.each([
    { ownerId: 2 }, { sessionScope: 'b'.repeat(64) }, { generation: 4 }, { requestId: 'invalido' }, { ownerId: 1.5 }, { extra: true },
  ])('input/contexto divergente barra antes de RPC %#', async patch => {
    const c = memory(result());
    await expect(executarLead151(c, scope, { ...intent(), ...patch })).rejects.toThrow();
    expect(c.calls).toHaveLength(0);
  });
  it('contexto seguro também é Zod strict, não aceita uid/generation inválidos', async () => {
    const c = memory(result());
    for (const patch of [{ ownerId: 0 }, { generation: Infinity }, { role: 'admin' }, { sessionScope: '' }]) await expect(executarLead151(c, { ...scope, ...patch }, intent())).rejects.toThrow();
    expect(c.calls).toHaveLength(0);
  });
  it.each([
    { ownerId: 2 }, { generation: 4 }, { requestId: OTHER }, { extra: true },
  ])('envelope de confirmação alheio ou malformado não produz sucesso %#', async patch => {
    await expect(executarLead151(memory({ ...result(), ...patch }), scope, intent())).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('mesmo UUID com outro request nunca confirma; DTO não é silenciosamente normalizado', async () => {
    const i = intent(), r = result(i);
    await expect(executarLead151(memory({ ...r, request: { ...r.request, dados: { ...data(), nome: 'Outra Pessoa Fictícia' } } }), scope, i)).rejects.toThrow('sem confirmação');
    await expect(executarLead151(memory({ ...r, request: { ...r.request, dados: { ...data(), nome: ` ${data().nome} ` } } }), scope, i)).rejects.toThrow('sem confirmação');
    await expect(executarLead151(memory({ ...r, registro: { ...r.registro, nome: 'Outra Pessoa Fictícia' } }), scope, i)).rejects.toThrow('sem confirmação');
  });
  it.each([
    { userId: 2 }, { id: OTHER }, { versao: 2 }, { etapa: 'em_analise' }, { estado: 'perdido', motivo: 'desistencia' },
  ])('registro divergente no recibo não produz sucesso %#', async patch => {
    const r = result();
    await expect(executarLead151(memory({ ...r, registro: { ...r.registro, ...patch } }), scope, intent())).rejects.toThrow('sem confirmação');
  });
  it.each([
    { userId: 2 }, { leadId: OTHER }, { tipo: 'nota' }, { versao: 2 }, { instante: BEFORE },
  ])('evento alheio/incoerente recusa confirmação %#', async patch => {
    const r = result();
    await expect(executarLead151(memory({ ...r, evento: { ...r.evento, ...patch } }), scope, intent())).rejects.toThrow('sem confirmação');
  });
  it('converter vincular recusa recibo de outro cliente; criar não aceita estado aberto', async () => {
    const i = intent(allCommands[9]!), r = result(i);
    await expect(executarLead151(memory({ ...r, registro: { ...r.registro, clienteId: 22 } }), scope, i)).rejects.toThrow('sem confirmação');
    const create = intent(allCommands[8]!), cr = result(create);
    await expect(executarLead151(memory({ ...cr, registro: { ...cr.registro, estado: 'aberto', clienteId: null } }), scope, create)).rejects.toThrow('sem confirmação');
  });
  it('estados finais/resposta da ação errada não passam em edição, nota ou movimento', async () => {
    for (const q of allCommands.filter(q => ['editar', 'nota', 'mover'].includes(q.acao))) {
      const i = intent(q), r = result(i);
      await expect(executarLead151(memory({ ...r, registro: { ...r.registro, estado: 'convertido', clienteId: 21 } }), scope, i)).rejects.toThrow('sem confirmação');
    }
  });
  it('nota precisa preservar texto exato no evento da mesma versão', async () => {
    const i = intent(allCommands[3]!), r = result(i);
    await expect(executarLead151(memory({ ...r, evento: { ...r.evento, descricao: 'Outro conteúdo fictício' } }), scope, i)).rejects.toThrow('sem confirmação');
  });
  it.each([null, {}, { data: null, error: null, status: 503 }, { data: null, error: null, extra: true }, { data: result(), error: undefined }, { data: result(), error: null, success: false }])('envelope RPC defeituoso não confirma nem vira vazio %#', async raw => {
    await expect(executarLead151({ rpc: async () => raw }, scope, intent())).rejects.toThrow('sem confirmação');
  });
  it.each(['23505', '40001', '55P03', '40P01'])('conflito %s é explícito, sem retries automáticos', async code => {
    const c = memory(null, { code, message: 'SEGREDO SQL ALHEIO', details: 'PII' });
    await expect(executarLead151(c, scope, intent())).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(c.calls).toHaveLength(1);
  });
  it.each([['42501', 'FORBIDDEN'], ['P0002', 'NOT_FOUND'], ['22023', 'BAD_REQUEST'], ['23514', 'BAD_REQUEST'], ['PGRST202', 'PRECONDITION_FAILED'], ['55000', 'PRECONDITION_FAILED'], ['42P01', 'PRECONDITION_FAILED']])('erro SQL %s não retorna conteúdo interno', async (code, expected) => {
    try { await executarLead151(memory(null, { code, message: 'SEGREDO_SQL', details: 'documento alheio', hint: 'token' }), scope, intent()); throw Error('SUCESSO INDEVIDO'); }
    catch (e) { expect(e).toMatchObject({ code: expected }); expect(String(e)).not.toMatch(/SEGREDO_SQL|documento alheio|token/); }
  });
  it('timeout nunca presume sucesso ou rollback e não reenvia', async () => {
    const rpc = vi.fn(async () => { throw Error('timeout SQL privado'); });
    await expect(executarLead151({ rpc }, scope, intent())).rejects.toThrow('Timeout não comprova rollback');
    expect(rpc).toHaveBeenCalledTimes(1);
    await expect(executarLead151(null, scope, intent())).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('ausente é só leitura e não comprova rollback nem executa comando', async () => {
    const i = intent(), absent = { ...base(), status: 'ausente', requestId: i.requestId, request: i.request }, c = memory(absent);
    expect(await consultarResultado151(c, scope, i)).toEqual(absent);
    expect(c.calls).toEqual([{ name: 'rpc_leads151_consultar', args: { p_user_id: 1, p_generation: 3, p_request: { acao: 'resultado', requestId: REQUEST, request: i.request } } }]);
  });
  it('resultado confirmado revalida envelope externo, recibo interno e request exato', async () => {
    const i = intent(), r = { ...base(), status: 'confirmado', resultado: result(i) };
    expect(await consultarResultado151(memory(r), scope, i)).toEqual(r);
    for (const patch of [{ ownerId: 2 }, { generation: 4 }, { resultado: { ...r.resultado, requestId: OTHER } }, { resultado: { ...r.resultado, ownerId: 2 } }]) await expect(consultarResultado151(memory({ ...r, ...patch }), scope, i)).rejects.toThrow('sem confirmação');
  });
  it('ausência alheia, outro UUID ou outro request é rejeitada', async () => {
    const i = intent(), absent = { ...base(), status: 'ausente', requestId: i.requestId, request: i.request };
    for (const patch of [{ ownerId: 2 }, { generation: 4 }, { requestId: OTHER }, { request: allCommands[1] }, { status: 'nao_executado' }]) await expect(consultarResultado151(memory({ ...absent, ...patch }), scope, i)).rejects.toThrow('sem confirmação');
  });
});

describe('backend151 — consultas, cardinalidade, cursores e isolamento', () => {
  it('listar monta p_request exato e vazio só existe com envelope validado', async () => {
    const i = listInput(), c = memory(list());
    expect(await listarLeads151(c, scope, i)).toEqual(list());
    expect(c.calls).toEqual([{ name: 'rpc_leads151_consultar', args: { p_user_id: 1, p_generation: 3, p_request: { acao: 'listar', estado: i.estado, etapa: i.etapa, filtros: i.filtros, cursor: null } } }]);
    await expect(listarLeads151(memory(null), scope, i)).rejects.toThrow('sem confirmação');
  });
  it('lista recusa tenant/generation e qualquer cartão alheio antes de devolver dados', async () => {
    const i = listInput();
    for (const r of [{ ...list(), ownerId: 2 }, { ...list(), generation: 4 }, list([row({ userId: 2 })])]) await expect(listarLeads151(memory(r), scope, i)).rejects.toThrow('sem confirmação');
  });
  it('lista valida estado, etapa, origem, período Brasília e sem_agendamento', async () => {
    await expect(listarLeads151(memory(list([row({ estado: 'convertido', clienteId: 21 })])), scope, listInput())).rejects.toThrow();
    await expect(listarLeads151(memory(list([row()])), scope, { ...listInput(), etapa: 'em_contato' })).rejects.toThrow();
    await expect(listarLeads151(memory(list([row()])), scope, { ...listInput(), filtros: { ...filters(), origem: 'outra' } })).rejects.toThrow();
    await expect(listarLeads151(memory(list([row()])), scope, { ...listInput(), filtros: { ...filters(), inicio: '2026-12-18' } })).rejects.toThrow();
    const scheduled = row({ proximaDescricao: 'Ação fictícia', proximaEm: AT });
    await expect(listarLeads151(memory(list([scheduled])), scope, { ...listInput(), filtros: { ...filters(), proxima: 'sem_agendamento' } })).rejects.toThrow();
  });
  it('microssegundos determinam ordem sem perder precisão de PostgreSQL', async () => {
    const a = row({ id: OTHER, entradaEtapa: '2026-12-17T17:00:00.123455Z', createdAt: BEFORE });
    const b = row({ entradaEtapa: '2026-12-17T17:00:00.123454Z', createdAt: BEFORE });
    expect((await listarLeads151(memory(list([a, b])), scope, listInput())).items).toHaveLength(2);
    await expect(listarLeads151(memory(list([b, a])), scope, listInput())).rejects.toThrow('sem confirmação');
    await expect(listarLeads151(memory(list([a, a])), scope, listInput())).rejects.toThrow('sem confirmação');
  });
  it('cursor não permite repetição, salto de próxima página inventado nem contagens menores', async () => {
    const r = row(), i = { ...listInput(), cursor: { instante: AT, id: ID } };
    await expect(listarLeads151(memory(list([r])), scope, i)).rejects.toThrow();
    await expect(listarLeads151(memory({ ...list([r]), nextCursor: { instante: AT, id: ID } }), scope, listInput())).rejects.toThrow();
    await expect(listarLeads151(memory({ ...list([r]), counts: list().counts }), scope, listInput())).rejects.toThrow();
  });
  it('25 cartões com lookahead só aceitam nextCursor do último item, preservando contagem integral', async () => {
    const items = Array.from({ length: 25 }, (_, n) => row({ id: `11111111-1111-4111-8111-${String(100 - n).padStart(12, '0')}` }));
    const last = items[24]!, r = { ...list(items), counts: { ...list(items).counts, novo: 81 }, nextCursor: { instante: last.entradaEtapa, id: last.id } };
    expect(await listarLeads151(memory(r), scope, listInput())).toEqual(r);
    await expect(listarLeads151(memory({ ...r, nextCursor: { instante: AT, id: items[0]!.id } }), scope, listInput())).rejects.toThrow('sem confirmação');
  });
  it('período de criação usa dia civil Brasília, não o prefixo UTC', async () => {
    const at = '2026-12-18T01:00:00.000001Z', r = row({ createdAt: at, updatedAt: at, entradaEtapa: at });
    const i = { ...listInput(), filtros: { ...filters(), inicio: '2026-12-17', fim: '2026-12-17' } };
    expect((await listarLeads151(memory(list([r])), scope, i)).items).toHaveLength(1);
    await expect(listarLeads151(memory(list([r])), scope, { ...i, filtros: { ...i.filtros, inicio: '2026-12-18', fim: '2026-12-18' } })).rejects.toThrow('sem confirmação');
  });
  it('detalhe confere registro, histórico e cursor, sem concluir histórico vazio fictício', async () => {
    const cr = result(), r = { ...base(), registro: cr.registro, eventos: [cr.evento], nextCursor: null }, c = memory(r);
    expect(await detalharLead151(c, scope, detailInput())).toEqual(r);
    expect(c.calls[0]!.args.p_request).toEqual({ acao: 'detalhe', id: ID, cursor: null });
    for (const patch of [{ registro: row({ id: OTHER }) }, { eventos: [{ ...cr.evento, userId: 2 }] }, { eventos: [] }, { eventos: [cr.evento, cr.evento] }]) await expect(detalharLead151(memory({ ...r, ...patch }), scope, detailInput())).rejects.toThrow('sem confirmação');
  });
  it('candidatos usa apenas consultar com id/busca/offset; documento legado não é reescrito', async () => {
    const i = { ...candidateInput(), busca: 'Fictícia', offset: 25 }, r = { ...base(), items: [{ id: 21, nome: 'Pessoa Fictícia Legada', documento: 'DOCUMENTO LEGADO', telefone: null, email: null }], hasMore: false, offset: 25 }, c = memory(r);
    expect(await buscarCandidatos151(c, scope, i)).toEqual(r);
    expect(c.calls[0]!.args.p_request).toEqual({ acao: 'candidatos', id: ID, busca: i.busca, offset: 25 });
    for (const patch of [{ ownerId: 2 }, { generation: 4 }, { offset: 0 }, { hasMore: true }, { items: [r.items[0], r.items[0]] }, { items: [{ ...r.items[0], userId: 2 }] }]) await expect(buscarCandidatos151(memory({ ...r, ...patch }), scope, i)).rejects.toThrow('sem confirmação');
  });
  it('todas as funções conferem contexto antes de consultar o banco', async () => {
    const c = memory(null), other = { ...scope, ownerId: 2 };
    await expect(listarLeads151(c, other, listInput())).rejects.toThrow();
    await expect(detalharLead151(c, other, detailInput())).rejects.toThrow();
    await expect(buscarCandidatos151(c, other, candidateInput())).rejects.toThrow();
    await expect(consultarResultado151(c, other, intent())).rejects.toThrow();
    expect(c.calls).toHaveLength(0);
  });
});

describe('backend151 — gestão coerente com perfil real143', () => {
  it('zero linhas é gestor e exatamente uma ativa admin/gerente também', async () => {
    for (const rows of [[], [{ id: 31, user_id: 1, perfil: 'admin', ativo: true }], [{ id: 31, user_id: 1, perfil: 'gerente', ativo: true }]]) {
      const c = memory(null, null, rows);
      await expect(autorizarGestao151(c, 1)).resolves.toBeUndefined();
      expect(c.queries).toEqual([['koletores'], ['select', 'id,user_id,perfil,ativo'], ['eq', 'user_id', 1], ['order', 'id'], ['limit', 2]]);
    }
  });
  it.each([
    { rows: [{ id: 31, user_id: 1, perfil: 'koletor', ativo: true }] }, { rows: [{ id: 31, user_id: 1, perfil: 'admin', ativo: false }] },
    { rows: [{ id: 31, user_id: 1, perfil: null, ativo: true }] }, { rows: [{ id: 31, user_id: 1, perfil: 'gerente', ativo: null }] },
    { rows: [{ id: 31, user_id: 1, perfil: 'admin', ativo: true }, { id: 32, user_id: 1, perfil: 'gerente', ativo: true }] },
  ])('perfil limitado/inativo/ambíguo/NULL recusa %#', async ({ rows }) => {
    await expect(autorizarGestao151(memory(null, null, rows), 1)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
  it('resposta de perfil alheia ou fonte ausente falha fechado', async () => {
    await expect(autorizarGestao151(memory(null, null, [{ id: 31, user_id: 2, perfil: 'admin', ativo: true }]), 1)).rejects.toThrow('sem confirmação');
    await expect(autorizarGestao151(null, 1)).rejects.toThrow('sem confirmação');
  });
});

function ctx(uid: number | null = 1, headers: Record<string, unknown> = {}, role = 'user'): TrpcContext {
  return { user: uid === null ? null : { id: uid, role }, req: { headers: { cookie, 'x-cobrapro-generation131': '3', ...headers } }, res: {} } as unknown as TrpcContext;
}
const routerOps = [
  ['sessao', undefined], ['listar', listInput()], ['detalhe', detailInput()], ['candidatos', candidateInput()], ['executar', intent()], ['resultado', intent()],
] as const;
async function routeCall(c: TrpcContext, name: typeof routerOps[number][0], input: unknown) {
  const caller = leads151Router.createCaller(c);
  switch (name) {
    case 'sessao': return caller.sessao();
    case 'listar': return caller.listar(input as ReturnType<typeof listInput>);
    case 'detalhe': return caller.detalhe(input as ReturnType<typeof detailInput>);
    case 'candidatos': return caller.candidatos(input as ReturnType<typeof candidateInput>);
    case 'executar': return caller.executar(input as Intencao151);
    case 'resultado': return caller.resultado(input as Intencao151);
  }
}
describe('backend151 — router isolado, proteção real tRPC/51 e ingresso131', () => {
  it.each(routerOps)('%s sem autenticação recusa antes de geração e provider', async (name, input) => {
    await expect(routeCall(ctx(null), name, input)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(boundary151.generation).not.toHaveBeenCalled(); expect(boundary151.provider).not.toHaveBeenCalled();
  });
  it.each(routerOps)('%s recebe ingresso131 fresh e bloqueia manutenção antes do provider', async (name, input) => {
    boundary151.generation.mockRejectedValueOnce(Error('manutenção151'));
    await expect(routeCall(ctx(), name, input)).rejects.toThrow('manutenção151');
    expect(boundary151.generation).toHaveBeenCalledTimes(1); expect(boundary151.provider).not.toHaveBeenCalled();
  });
  it.each(routerOps)('%s valida header/input/context antes do provider', async (name, input) => {
    await expect(routeCall(ctx(1, { 'x-cobrapro-generation131': ['3'] }), name, input)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(boundary151.provider).not.toHaveBeenCalled();
  });
  it('sessao retorna apenas scope confirmado sem dar autoridade ao browser', async () => {
    const c = memory(null); boundary151.provider.mockResolvedValueOnce(c);
    expect(await leads151Router.createCaller(ctx()).sessao()).toEqual(scope);
    expect(c.calls).toHaveLength(0); expect(boundary151.generation).toHaveBeenCalledTimes(1);
  });
  it.each(routerOps.filter(([name]) => name !== 'sessao'))('%s recusa owner/session/generation divergentes antes de fonte', async (name, input) => {
    for (const patch of [{ ownerId: 2 }, { sessionScope: 'a'.repeat(64) }, { generation: 4 }]) await expect(routeCall(ctx(), name, { ...(input ?? {}), ...patch })).rejects.toThrow();
    expect(boundary151.provider).not.toHaveBeenCalled();
  });
  it.each(routerOps)('%s nega koletor mesmo que users.role seja admin e nunca chama RPC', async (name, input) => {
    const c = memory(null, null, [{ id: 31, user_id: 1, perfil: 'koletor', ativo: true }]); boundary151.provider.mockResolvedValue(c);
    await expect(routeCall(ctx(1, {}, 'admin'), name, input)).rejects.toMatchObject({ code: 'FORBIDDEN' }); expect(c.calls).toHaveLength(0);
  });
  it('listar e executar passam contexto seguro e geração ao serviço sem import appRouter', async () => {
    const listing = memory(list()); boundary151.provider.mockResolvedValueOnce(listing);
    expect(await leads151Router.createCaller(ctx()).listar(listInput())).toEqual(list());
    const command = memory(result()); boundary151.provider.mockResolvedValueOnce(command);
    expect(await leads151Router.createCaller(ctx()).executar(intent())).toEqual(result());
    expect(boundary151.generation).toHaveBeenCalledTimes(2);
    expect(command.calls[0]!.args.p_user_id).toBe(1);
  });
  it('resultado roteado é query com intenção exata e nunca chama writer', async () => {
    const i = intent(), absent = { ...base(), status: 'ausente', requestId: REQUEST, request: i.request }, c = memory(absent); boundary151.provider.mockResolvedValueOnce(c);
    expect(await leads151Router.createCaller(ctx()).resultado(i)).toEqual(absent);
    expect(c.calls[0]!.name).toBe('rpc_leads151_consultar'); expect(boundary151.generation).toHaveBeenCalledTimes(1);
  });
  it('guarda exportada valida sessionScope51/cookie e não aceita generation via coercion', () => {
    expect(inputContext151(ctx() as Parameters<typeof inputContext151>[0], scope)).toEqual(scope);
    for (const value of [3, '03', '-1', '3.0', undefined]) expect(() => inputContext151(ctx(1, { 'x-cobrapro-generation131': value }) as Parameters<typeof inputContext151>[0], scope)).toThrow();
    expect(() => inputContext151(ctx(1, { cookie: '' }) as Parameters<typeof inputContext151>[0])).toThrow();
  });
});
