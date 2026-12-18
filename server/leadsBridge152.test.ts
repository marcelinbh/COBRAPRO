// Autoria152 apenas. Não executado pelo autor; fixtures em RAM, sem PG/env/rede.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dados151, dadosEdicao151, comando151, registro151, filtros151, canonical151,
  type Scope151, type Intencao151, type RespostaComando151,
} from '../shared/leads151';
import {
  comandoBridge152, intencaoBridge152, reciboBridge152, recuperacaoBridge152,
  leituraFonte152, fonteInput152, resultadoInputBridge152, identificacao152, fonte152,
  type ReciboBridge152, type IntencaoBridge152, type LeituraFonte152,
} from '../shared/leadsBridge152';
import { executarBridge152, consultarFonte152 } from './services/leadsBridge152';
import { executarLead151, consultarResultado151, type Client151 } from './services/leads151';
import { privado122, facades122, type Client122 } from './services/autocadastro122Rpc';

const LEAD = '11111111-1111-4111-8111-111111111111';
const SOURCE = '22222222-2222-4222-8222-222222222222';
const EVENT = '33333333-3333-4333-8333-333333333333';
const REQUEST = '44444444-4444-4444-8444-444444444444';
const ORIGIN = '55555555-5555-4555-8555-555555555555';
const AT = '2026-12-17T17:00:00.123456Z';
const scope: Scope151 = { ownerId: 1, generation: 3, sessionScope: 'a'.repeat(64) };
const base = { versao: 'leads_bridge152_v1' as const, ownerId: 1, generation: 3 };
const manualBase = { ...base, versao: 'leads151_v1' as const };
const data = { nome: 'Pessoa privada152', documento: null, whatsapp: null, email: null, origem: 'manual' as const, origemDescricao: null, observacao: null, proximaDescricao: null, proximaEm: null };
const importar = (): IntencaoBridge152 => ({ ...scope, requestId: REQUEST, request: { acao: 'importar_autocadastro', solicitacaoId: SOURCE } });
const converter = (): Intencao151 => ({ ...scope, requestId: REQUEST, request: { acao: 'converter', id: LEAD, versaoEsperada: 1, modo: 'vincular', clienteId: 21, candidatosRevisados: true } });
function recibo(patch: Partial<ReciboBridge152> = {}): ReciboBridge152 {
  return { ...base, requestId: REQUEST, request: importar().request, solicitacaoId: SOURCE, leadId: LEAD, versaoFonte: 1,
    desfecho: 'aplicado', clienteId: null, clienteCanonico122Id: null, clienteContinuidadeId: null, estadoSolicitacao: 'pendente',
    eventoOrigemId: ORIGIN, eventoLeadId: EVENT, versaoLead: 1, ...patch };
}
function convertido(patch: Partial<ReciboBridge152> = {}): ReciboBridge152 {
  return recibo({ request: converter().request as ReciboBridge152['request'], versaoFonte: 2, clienteId: 21, clienteCanonico122Id: 21,
    estadoSolicitacao: 'aprovado', eventoOrigemId: ORIGIN, versaoLead: 2, ...patch });
}
function manual(i: Intencao151): RespostaComando151 {
  if (i.request.acao !== 'converter' && i.request.acao !== 'nota') throw Error('Fixture manual inesperada.');
  const q = i.request;
  return { ...manualBase, requestId: REQUEST, request: q,
    registro: { id: LEAD, userId: 1, ...data, etapa: 'novo', estado: q.acao === 'converter' ? 'convertido' : 'aberto', entradaEtapa: AT,
      createdAt: AT, updatedAt: AT, versao: 2, clienteId: q.acao === 'converter' ? 21 : null, motivo: null, justificativa: null, tipoAlvo: null, alvoId: null },
    evento: { id: EVENT, leadId: LEAD, userId: 1, tipo: q.acao, instante: AT, versao: 2, descricao: q.acao === 'nota' ? q.texto : 'Conversão privada' } };
}
function memory(answer: unknown, error: unknown = null) {
  const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const client: Client151 = { rpc: async (name, args) => { calls.push({ name, args }); return { data: answer, error, status: error ? 400 : 200 }; } };
  return { client, calls };
}
function fonte(): LeituraFonte152 {
  return { ...base, leadId: LEAD, fonte: { ownerId: 1, generation: 3, solicitacaoId: SOURCE, leadId: LEAD, versaoFonte: 1,
    criadoEmFonte: AT, expiraEmFonte: '2027-01-16T17:00:00.123456Z', estadoOrigem: 'pendente', decisaoNecessaria: false,
    decisaoContinuidade: null, clienteCanonico122Id: null, clienteContinuidadeId: null, identificacao: { nome: 'Pessoa fonte152', telefone: '123', email: null }, sincronizacaoPendente: false },
    cliente: null, eventos: [{ id: ORIGIN, solicitacaoId: SOURCE, leadId: LEAD, tipo: 'importado', instante: AT, efetivoEm: AT,
      versaoFonte: 1, decisaoNecessaria: false, decisaoContinuidade: null, clienteCanonico122Id: null, clienteContinuidadeId: null }], nextCursor: null };
}
afterEach(() => vi.useRealTimers());

describe('152 — exports e fronteiras de schemas', () => {
  it('expõe os schemas acordados; criar manual não admite origem importada e editar/leitura/filtro admitem', () => {
    for (const s of [comandoBridge152, intencaoBridge152, resultadoInputBridge152, reciboBridge152, recuperacaoBridge152, leituraFonte152, fonteInput152]) expect(typeof s.safeParse).toBe('function');
    expect(dados151.safeParse({ ...data, origem: 'autocadastro' }).success).toBe(false);
    expect(dadosEdicao151.parse({ ...data, origem: 'autocadastro' }).origem).toBe('autocadastro');
    expect(comando151.safeParse({ acao: 'criar', id: LEAD, dados: { ...data, origem: 'autocadastro' } }).success).toBe(false);
    expect(comando151.parse({ acao: 'editar', id: LEAD, versaoEsperada: 1, dados: { ...data, origem: 'autocadastro' } }).acao).toBe('editar');
    expect(registro151.parse({ ...manual(converter()).registro, origem: 'autocadastro' }).origem).toBe('autocadastro');
    expect(filtros151.parse({ busca: '', origem: 'autocadastro', inicio: null, fim: null, proxima: 'todas' }).origem).toBe('autocadastro');
    expect(dadosEdicao151.safeParse({ ...data, proximaDescricao: 'Sem data' }).success).toBe(false);
  });
  it.each([{ ownerId: 0 }, { generation: -1 }, { generation: Number.MAX_SAFE_INTEGER + 1 }, { requestId: REQUEST.toUpperCase().replace('4444', 'AAAA') }, { requestId: undefined }, { extra: true }])('input strict recusa %#', patch => {
    expect(intencaoBridge152.safeParse({ ...importar(), ...patch }).success).toBe(false);
  });
  it('request exige null explícito/revisão/destino e não recebe PII da fonte', () => {
    expect(resultadoInputBridge152.safeParse({ ...converter(), request: { ...converter().request, clienteId: undefined } }).success).toBe(false);
    expect(resultadoInputBridge152.safeParse({ ...converter(), request: { ...converter().request, candidatosRevisados: false } }).success).toBe(false);
    expect(intencaoBridge152.safeParse({ ...importar(), request: { ...importar().request, nome: 'PII pública' } }).success).toBe(false);
    expect(comandoBridge152.safeParse({ acao: 'decidir_continuidade_autocadastro', id: LEAD, versaoFonteEsperada: 1, decisao: 'continuar_privado', justificativa: 'x' }).success).toBe(false);
  });
  it('telefone122 legítimo3–20 não é reinterpretado como WhatsApp151', () => {
    expect(identificacao152.parse({ nome: 'Pessoa fonte', telefone: '+123', email: 'fonte@example.invalid' }).telefone).toBe('+123');
    expect(identificacao152.safeParse({ nome: 'Pessoa fonte', telefone: '12', email: null }).success).toBe(false);
    expect(identificacao152.safeParse({ nome: ' Pessoa fonte ', telefone: '123', email: null }).success).toBe(false);
    expect(dados151.safeParse({ ...data, whatsapp: '123' }).success).toBe(false);
  });
  it('recibo não contém fonte, snapshot, cliente ou campos financeiros', () => {
    for (const key of ['fonte', 'snapshot', 'registro', 'cliente', 'nome', 'telefone', 'sucessoFinanceiro']) expect(reciboBridge152.safeParse({ ...recibo(), [key]: null }).success).toBe(false);
    for (const key of ['clienteId', 'clienteCanonico122Id', 'clienteContinuidadeId', 'eventoOrigemId', 'eventoLeadId']) expect(reciboBridge152.safeParse({ ...recibo(), [key]: undefined }).success).toBe(false);
  });
  it.each([
    { versaoLead: 2 }, { eventoLeadId: null }, { eventoOrigemId: null }, { estadoSolicitacao: 'aprovado' },
    { clienteId: 21 }, { solicitacaoId: LEAD }, { desfecho: 'ja_importado' }, { eventoLeadId: ORIGIN },
  ])('importação incompatível não confirma %#', patch => expect(reciboBridge152.safeParse({ ...recibo(), ...patch }).success).toBe(false));
  it('os seis desfechos são distintos; convergente/recusa nunca criam evento151', () => {
    const items = [recibo(), recibo({ desfecho: 'ja_importado', eventoLeadId: null, eventoOrigemId: null }),
      convertido({ desfecho: 'convergente', eventoLeadId: null, eventoOrigemId: null }),
      recibo({ request: { acao: 'sincronizar_autocadastro', id: LEAD }, desfecho: 'sem_alteracao', eventoLeadId: null, eventoOrigemId: null }),
      recibo({ request: converter().request as ReciboBridge152['request'], desfecho: 'decisao_necessaria', eventoLeadId: null }),
      convertido({ desfecho: 'conflito_destino', request: { ...converter().request, clienteId: 22 } as ReciboBridge152['request'], eventoLeadId: null, eventoOrigemId: null })];
    expect(new Set(items.map(x => reciboBridge152.parse(x).desfecho)).size).toBe(6);
    for (const x of items.slice(1)) expect(reciboBridge152.safeParse({ ...x, eventoLeadId: EVENT }).success).toBe(false);
    expect(reciboBridge152.safeParse(convertido({ versaoLead: 1 })).success).toBe(false);
    expect(reciboBridge152.safeParse(convertido({ clienteId: 22 })).success).toBe(false);
  });
  it('clienteContinuidade é destino separado sem reaprovar122', () => {
    const x = convertido({ estadoSolicitacao: 'rejeitado', clienteCanonico122Id: null, clienteContinuidadeId: 21 });
    expect(reciboBridge152.parse(x).clienteId).toBe(21);
    expect(reciboBridge152.safeParse({ ...x, clienteCanonico122Id: 21 }).success).toBe(false);
  });
});

describe('152 — RPC única, recuperação e confirmação histórica', () => {
  it('importar chama assinatura151 existente uma vez com owner/gen técnicos', async () => {
    const m = memory(recibo());
    expect(await executarBridge152(m.client, scope, importar())).toEqual(recibo());
    expect(m.calls).toEqual([{ name: 'rpc_leads151_comando', args: { p_user_id: 1, p_generation: 3, p_request_id: REQUEST, p_request: importar().request } }]);
  });
  it.each([{ ownerId: 2 }, { sessionScope: 'b'.repeat(64) }, { generation: 4 }])('contexto divergente barra antes de RPC %#', async patch => {
    const m = memory(recibo());
    await expect(executarBridge152(m.client, scope, { ...importar(), ...patch })).rejects.toThrow();
    expect(m.calls).toHaveLength(0);
  });
  it.each([{ ownerId: 2 }, { generation: 4 }, { requestId: SOURCE }, { request: { acao: 'importar_autocadastro', solicitacaoId: LEAD } }])('recibo alheio/request diferente não confirma %#', async patch => {
    await expect(executarBridge152(memory({ ...recibo(), ...patch }).client, scope, importar())).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('converter importado retorna152, converter manual continua151 literal', async () => {
    expect(await executarLead151(memory(convertido()).client, scope, converter())).toEqual(convertido());
    expect(await executarLead151(memory(manual(converter())).client, scope, converter())).toEqual(manual(converter()));
    const legacy = manual(converter());
    legacy.registro.origem = 'autocadastro';
    await expect(executarLead151(memory(legacy).client, scope, converter())).rejects.toThrow('sem confirmação');
    const recovery = { ...base, status: 'confirmado', resultado: legacy };
    expect(await consultarResultado151(memory(recovery).client, scope, converter())).toEqual(recovery);
  });
  it('recuperação converter usa envelope externo152 inclusive com recibo histórico151', async () => {
    for (const resultado of [convertido(), manual(converter())]) {
      const answer = { ...base, status: 'confirmado', resultado }, m = memory(answer);
      expect(await consultarResultado151(m.client, scope, converter())).toEqual(answer);
      expect(m.calls).toEqual([{ name: 'rpc_leads151_consultar', args: { p_user_id: 1, p_generation: 3, p_request: { acao: 'resultado', requestId: REQUEST, request: converter().request } } }]);
    }
    await expect(consultarResultado151(memory({ ...manualBase, status: 'confirmado', resultado: manual(converter()) }).client, scope, converter())).rejects.toThrow();
  });
  it('demais comandos151 preservam recuperação literal e rejeitam152 fora de converter', async () => {
    const i: Intencao151 = { ...scope, requestId: REQUEST, request: { acao: 'nota', id: LEAD, versaoEsperada: 1, texto: 'Nota privada152' } };
    const answer = { ...manualBase, status: 'confirmado', resultado: manual(i) };
    expect(await consultarResultado151(memory(answer).client, scope, i)).toEqual(answer);
    expect(recuperacaoBridge152.safeParse({ ...base, status: 'confirmado', resultado: manual(i) }).success).toBe(false);
  });
  it('ausente152 é snapshot somente leitura e preserva intenção inteira', async () => {
    const answer = { ...base, status: 'ausente', requestId: REQUEST, request: importar().request }, m = memory(answer);
    expect(await consultarResultado151(m.client, scope, importar())).toEqual(answer);
    expect(m.calls[0]!.name).toBe('rpc_leads151_consultar');
    for (const patch of [{ requestId: SOURCE }, { request: { acao: 'importar_autocadastro', solicitacaoId: LEAD } }, { generation: 4 }]) await expect(consultarResultado151(memory({ ...answer, ...patch }).client, scope, importar())).rejects.toThrow();
  });
  it('timeout/SQL conflito/falha não provocam segundo RPC ou fallback', async () => {
    const rpc = vi.fn(async () => { throw Error('Segredo RPC'); });
    await expect(executarBridge152({ rpc }, scope, importar())).rejects.toThrow('Timeout não comprova rollback');
    expect(rpc).toHaveBeenCalledTimes(1);
    for (const code of ['40001', '55P03', '23505', '40P01']) {
      const m = memory(null, { code, message: 'Segredo SQL' });
      await expect(executarBridge152(m.client, scope, importar())).rejects.toMatchObject({ code: 'CONFLICT' });
      expect(m.calls).toHaveLength(1);
    }
  });
  it('legado122 mantém assinatura antiga; produção com geração usa fachada152 e nunca presume zero', async () => {
    const rpc = vi.fn(async (_name: Parameters<Client122['rpc']>[0], _args: Record<string, unknown>) => ({ data: { ownerId: 1, status: 'links', links: [] }, error: null }));
    const client: Client122 = { rpc };
    await privado122(client, 1, { acao: 'listar' });
    await privado122(client, 1, { acao: 'listar' }, 3);
    expect(rpc.mock.calls).toEqual([[facades122.privado, { p_user_id: 1, p_pedido: { acao: 'listar' } }], [facades122.privado152, { p_user_id: 1, p_generation: 3, p_pedido: { acao: 'listar' } }]]);
    await expect(privado122(client, 1, { acao: 'listar' }, -1)).rejects.toThrow();
    expect(rpc).toHaveBeenCalledTimes(2);
  });
});

describe('152 — fonte separada, PII e paginação microsegundos', () => {
  it('consulta fonte própria sem alterar lista/detalhe e sem reinterpretar contato', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-18T00:00:00Z'));
    const r = fonte(), m = memory(r), before = canonical151(r);
    expect(await consultarFonte152(m.client, scope, { ...scope, id: LEAD, cursor: null })).toEqual(r);
    expect(m.calls).toEqual([{ name: 'rpc_leads151_consultar', args: { p_user_id: 1, p_generation: 3, p_request: { acao: 'fonte_autocadastro', id: LEAD, cursor: null } } }]);
    expect(canonical151(r)).toBe(before);
  });
  it('manual próprio exige fonte/cliente null e histórico vazio; alheio/erro não viram vazio', async () => {
    const answer = { ...base, leadId: LEAD, fonte: null, cliente: null, eventos: [], nextCursor: null };
    expect(await consultarFonte152(memory(answer).client, scope, { ...scope, id: LEAD, cursor: null })).toEqual(answer);
    await expect(consultarFonte152(memory(null, { code: 'P0002' }).client, scope, { ...scope, id: LEAD, cursor: null })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(consultarFonte152(memory({ ...answer, leadId: SOURCE }).client, scope, { ...scope, id: LEAD, cursor: null })).rejects.toThrow();
  });
  it('fonte expirada/rejeitada/revogada não pode conter identificação e expiração em trânsito falha fechado', async () => {
    const r = fonte();
    for (const estadoOrigem of ['expirado', 'rejeitado', 'revogado']) expect(fonte152.safeParse({ ...r.fonte, estadoOrigem, decisaoNecessaria: true }).success).toBe(false);
    vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-17T00:00:00Z'));
    await expect(consultarFonte152(memory(r).client, scope, { ...scope, id: LEAD, cursor: null })).rejects.toThrow('sem confirmação');
  });
  it('histórico mantém IDs/versões históricos e cursor próprio com precisão microssegundo', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-18T00:00:00Z'));
    const r = fonte(), event = r.eventos[0]!;
    const newer = { ...event, id: EVENT, instante: '2026-12-17T17:00:00.123457Z' };
    const good = { ...r, eventos: [newer, event] };
    expect(await consultarFonte152(memory(good).client, scope, { ...scope, id: LEAD, cursor: null })).toEqual(good);
    for (const eventos of [[event, newer], [event, event], [{ ...event, leadId: SOURCE }], [{ ...event, versaoFonte: 2 }]]) await expect(consultarFonte152(memory({ ...r, eventos }).client, scope, { ...scope, id: LEAD, cursor: null })).rejects.toThrow();
    await expect(consultarFonte152(memory(r).client, scope, { ...scope, id: LEAD, cursor: { instante: AT, id: ORIGIN } })).rejects.toThrow();
    await expect(consultarFonte152(memory({ ...r, nextCursor: { instante: AT, id: ORIGIN } }).client, scope, { ...scope, id: LEAD, cursor: null })).rejects.toThrow();
  });
  it('página25 aceita apenas nextCursor do último evento e rejeita lookahead inventado', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-18T00:00:00Z'));
    const r = fonte();
    if (!r.fonte) throw Error('Fixture exige fonte.');
    r.fonte.versaoFonte = 26;
    r.eventos = Array.from({ length: 25 }, (_, n) => ({ ...r.eventos[0]!,
      id: `55555555-5555-4555-8555-${String(100 - n).padStart(12, '0')}`,
      tipo: 'continuidade_decidida', decisaoContinuidade: 'revisado_sem_continuar', versaoFonte: 26 - n,
    }));
    r.nextCursor = { instante: AT, id: r.eventos[24]!.id };
    expect(await consultarFonte152(memory(r).client, scope, { ...scope, id: LEAD, cursor: null })).toEqual(r);
    await expect(consultarFonte152(memory({ ...r, nextCursor: { instante: AT, id: r.eventos[0]!.id } }).client, scope, { ...scope, id: LEAD, cursor: null })).rejects.toThrow();
  });
});
