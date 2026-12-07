import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import type { TrpcContext } from '../_core/context';
import { COOKIE_NAME } from '../../shared/const';
import {
  aplicar115InputSchema, consulta115Schema, criarIntent115, intent115Schema,
  lista115Schema, listar115InputSchema, MAX_CONTAS115, type Intent115,
} from '../../shared/reconciliacao115';
import {
  aplicar115, conferirSessao115, consultar115, cotar115, encerrar115, facades115,
  listar115, sessionScope115,
} from './reconciliacao115Rpc';

const mocks = vi.hoisted(() => ({ db: vi.fn() }));
vi.mock('../db', () => ({ getSupabaseClientAsync: mocks.db }));
import { reconciliacao115Router } from '../routers/reconciliacao115';

const UID = 7;
const COOKIE = `${COOKIE_NAME}=synthetic-session-115`;
const SCOPE = sessionScope115(UID, COOKIE);
const KEY = '11111111-1111-4111-8111-111111111111';
const OPERATION = '22222222-2222-4222-8222-222222222222';
const intent: Intent115 = {
  idempotencyKey: KEY, contratoId: 31, contaId: 41, estadoHash: 'a'.repeat(64),
  motivo: 'Vincular conta escolhida pelo gestor.',
  evidencia: 'Referência documental: contrato assinado 31.',
};
const listarInput = { sessionScope: SCOPE, offset: 0, limit: 25 };
const cotarInput = { sessionScope: SCOPE, contratoId: intent.contratoId, contaId: intent.contaId };
const aplicarInput = { sessionScope: SCOPE, intent };
const consultarInput = { sessionScope: SCOPE, idempotencyKey: KEY };
const conta = { id: 41, nome: 'Conta escolhida' };
const contrato = { contratoId: 31, contaAtualId: null, candidatas: [conta], estado: 'pendente', motivo: 'Sem vínculo de conta.' };
const lista = { ownerId: UID, total: 1, offset: 0, limit: 25, contratos: [contrato], contas: [conta] };
const quote = { ownerId: UID, contratoId: 31, contaId: 41, estadoHash: intent.estadoHash, elegivel: true, motivo: 'Vínculo elegível.', parcelasVincular: 2 };
const result = { ownerId: UID, contratoId: 31, contaId: 41, operationId: OPERATION, status: 'confirmed', repetida: false };
const confirmed = { ownerId: UID, status: 'confirmed', result };
const notFound = { ownerId: UID, status: 'not_found' };
const fenced = { ownerId: UID, status: 'not_executed' };
const client = (data: unknown, error: { code?: string; message?: string } | null = null) => ({
  rpc: vi.fn(async (_name: string, _args: Record<string, unknown>) => ({ data, error })),
  from: vi.fn(() => { throw new Error('REST fallback proibido'); }),
});
function caller(uid: number | null = UID, cookie: string | undefined = COOKIE, role = 'user') {
  return reconciliacao115Router.createCaller({
    user: uid === null ? null : { id: uid, role }, req: { headers: { cookie } }, res: {},
  } as TrpcContext);
}

beforeEach(() => { vi.resetAllMocks(); });

describe('Reconciliação115: parâmetros exatos e owner exclusivamente do contexto', () => {
  it('listar envia apenas os parâmetros SQL nomeados e paginação default é 0/25', async () => {
    const c = client(lista);
    expect(await listar115(c, UID, { sessionScope: SCOPE })).toEqual(lista);
    expect(c.rpc).toHaveBeenCalledOnce();
    expect(c.rpc).toHaveBeenCalledWith(facades115.listar, { p_user_id: UID, p_offset: 0, p_limit: 25 });
    expect(c.from).not.toHaveBeenCalled();
  });
  it('cotar nunca escolhe conta automaticamente e usa owner contextual', async () => {
    const c = client(quote);
    expect(await cotar115(c, UID, cotarInput)).toEqual(quote);
    expect(c.rpc).toHaveBeenCalledOnce();
    expect(c.rpc).toHaveBeenCalledWith(facades115.cotar, { p_user_id: UID, p_contrato_id: 31, p_conta_id: 41 });
    expect(c.from).not.toHaveBeenCalled();
  });
  it('aplicar preserva UUID, hash, conta escolhida e justificativa/documento verbatim', async () => {
    const c = client(result);
    expect(await aplicar115(c, UID, aplicarInput)).toEqual(result);
    expect(c.rpc).toHaveBeenCalledOnce();
    expect(c.rpc).toHaveBeenCalledWith(facades115.aplicar, {
      p_user_id: UID, p_chave: KEY, p_contrato_id: 31, p_conta_id: 41,
      p_estado_hash: intent.estadoHash, p_motivo: intent.motivo, p_evidencia: intent.evidencia,
    });
    expect(c.from).not.toHaveBeenCalled();
  });
  it('consultar usa exclusivamente owner contextual e a mesma UUID', async () => {
    const c = client(confirmed);
    expect(await consultar115(c, UID, consultarInput)).toEqual(confirmed);
    expect(c.rpc).toHaveBeenCalledOnce();
    expect(c.rpc).toHaveBeenCalledWith(facades115.consultar, { p_user_id: UID, p_chave: KEY });
  });
  it('router não consulta DB para emitir sessão e retorna somente ownerId/sessionScope', async () => {
    expect(await caller().sessao()).toEqual({ ownerId: UID, sessionScope: SCOPE });
    expect(mocks.db).not.toHaveBeenCalled();
  });
  it('router usa ctx.user.id nas cinco RPCs e não encaminha sessionScope ao SQL', async () => {
    const c = client(result);
    mocks.db.mockResolvedValue(c);
    c.rpc.mockResolvedValueOnce({ data: lista, error: null });
    expect(await caller().listar({ sessionScope: SCOPE })).toEqual(lista);
    c.rpc.mockResolvedValueOnce({ data: quote, error: null });
    expect(await caller().cotar(cotarInput)).toEqual(quote);
    expect(await caller().aplicar(aplicarInput)).toEqual(result);
    c.rpc.mockResolvedValueOnce({ data: confirmed, error: null });
    expect(await caller().consultar(consultarInput)).toEqual(confirmed);
    c.rpc.mockResolvedValueOnce({ data: fenced, error: null });
    expect(await caller().encerrar(aplicarInput)).toEqual(fenced);
    expect(c.rpc).toHaveBeenCalledTimes(5);
    for (const [, args] of c.rpc.mock.calls) {
      expect(args.p_user_id).toBe(UID);
      expect(args).not.toHaveProperty('sessionScope');
    }
    expect(c.from).not.toHaveBeenCalled();
  });
});

describe('Reconciliação115: schemas estritos e intenção imutável', () => {
  it('trim somente antes de criar uma intenção nova; o schema não transforma reenvios', () => {
    expect(criarIntent115({ ...intent, motivo: ` ${intent.motivo} `, evidencia: ` ${intent.evidencia} ` })).toEqual(intent);
    expect(intent115Schema.parse(Object.freeze({ ...intent }))).toEqual(intent);
    expect(intent115Schema.safeParse({ ...intent, motivo: ` ${intent.motivo}` }).success).toBe(false);
    expect(intent115Schema.safeParse({ ...intent, evidencia: `${intent.evidencia} ` }).success).toBe(false);
  });
  it('motivo/evidência exigem limites documentais e conta explícita, sem coerção', () => {
    for (const change of [
      { motivo: 'x'.repeat(19) }, { motivo: 'x'.repeat(501) },
      { evidencia: 'x'.repeat(19) }, { evidencia: 'x'.repeat(1001) },
      { contaId: undefined }, { contaId: null }, { contaId: '41' },
      { contratoId: 0 }, { contratoId: 2147483648 }, { contaId: 1.5 },
      { estadoHash: 'f'.repeat(63) }, { estadoHash: 'F'.repeat(64) }, { idempotencyKey: 'inválida' },
      { ownerId: 99 }, { data: new Date() }, { parcelas: [1] },
    ]) expect(intent115Schema.safeParse({ ...intent, ...change }).success).toBe(false);
    expect(intent115Schema.safeParse({ ...intent, motivo: 'm'.repeat(20), evidencia: 'e'.repeat(1000) }).success).toBe(true);
  });
  it('rejeita injeção de owner, extras e arrays genéricos no envelope sem acessar RPC', async () => {
    const c = client(result);
    for (const input of [
      { ...aplicarInput, ownerId: 99 }, { ...aplicarInput, extra: true },
      { ...aplicarInput, intent: { ...intent, ownerId: 99 } }, [], null,
    ]) await expect(aplicar115(c, UID, input)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(aplicar115InputSchema.safeParse({ ...aplicarInput, extra: 1 }).success).toBe(false);
    expect(c.rpc).not.toHaveBeenCalled();
  });
  it('owner inválido e paginação fora do contrato são recusados antes da RPC', async () => {
    const c = client(lista);
    for (const uid of [0, -1, 1.5, 2147483648, NaN]) {
      await expect(listar115(c, uid, listarInput)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    }
    for (const change of [{ limit: 0 }, { limit: 51 }, { limit: 1.5 }, { offset: -1 }, { offset: 2147483648 }, { ownerId: 99 }, { sessionScope: '' }]) {
      await expect(listar115(c, UID, { ...listarInput, ...change })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    }
    expect(c.rpc).not.toHaveBeenCalled();
    expect(listar115InputSchema.parse({ sessionScope: SCOPE })).toEqual(listarInput);
  });
});

describe('Reconciliação115: respostas não confiáveis nunca viram vazio/sucesso', () => {
  it('rejeita data null, primitivas, arrays, malformed, extras e foreign owner em toda RPC', async () => {
    const cases = [
      { run: (data: unknown) => listar115(client(data), UID, listarInput), valid: lista },
      { run: (data: unknown) => cotar115(client(data), UID, cotarInput), valid: quote },
      { run: (data: unknown) => aplicar115(client(data), UID, aplicarInput), valid: result },
      { run: (data: unknown) => consultar115(client(data), UID, consultarInput), valid: confirmed },
      { run: (data: unknown) => encerrar115(client(data), UID, aplicarInput), valid: confirmed },
    ];
    for (const { run, valid } of cases) {
      for (const data of [null, undefined, [], 'segredo', 1, {}, { ...valid, ownerId: 99 }, { ...valid, extra: true }]) {
        await expect(run(data)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
      }
    }
  });
  it('rejeita contas/contratos/candidatas duplicadas ou candidata fora das contas cadastradas', async () => {
    for (const data of [
      { ...lista, contas: [conta, conta] },
      { ...lista, total: 2, contratos: [contrato, contrato] },
      { ...lista, contratos: [{ ...contrato, candidatas: [conta, conta] }] },
      { ...lista, contratos: [{ ...contrato, candidatas: [{ id: 42, nome: 'Fora da lista' }] }] },
      { ...lista, contas: [] },
      { ...lista, contratos: [{ ...contrato, contaAtualId: 41 }] },
      { ...lista, contratos: [{ ...contrato, estado: 'executado' }] },
      { ...lista, contratos: [{ ...contrato, candidatas: [{ id: 0, nome: 'Inválida' }] }] },
      { ...lista, contas: [{ id: 41, nome: 'x'.repeat(201) }] },
      { ...lista, contratos: [{ ...contrato, motivo: 'x'.repeat(1001) }] },
    ]) await expect(listar115(client(data), UID, listarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('arrays são limitados e IDs de contas são validados mesmo sem candidatos', () => {
    expect(lista115Schema.safeParse({ ...lista, contas: Array.from({ length: MAX_CONTAS115 + 1 }, (_, i) => ({ id: i + 1, nome: 'Conta' })) }).success).toBe(false);
    expect(lista115Schema.safeParse({ ...lista, contratos: [{ ...contrato, candidatas: Array.from({ length: MAX_CONTAS115 + 1 }, (_, i) => ({ id: i + 1, nome: 'Conta' })) }] }).success).toBe(false);
    expect(lista115Schema.safeParse({ ...lista, contratos: [{ ...contrato, candidatas: [] }], contas: [{ ...conta, id: 2147483648 }] }).success).toBe(false);
  });
  it('cotar e aplicar exigem exatamente contrato e conta recebidos na entrada', async () => {
    for (const change of [{ contratoId: 32 }, { contaId: 42 }]) {
      await expect(cotar115(client({ ...quote, ...change }), UID, cotarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
      await expect(aplicar115(client({ ...result, ...change }), UID, aplicarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    }
    for (const change of [{ estadoHash: 'inválido' }, { parcelasVincular: -1 }, { parcelasVincular: 1.5 }, { elegivel: 'true' }]) {
      await expect(cotar115(client({ ...quote, ...change }), UID, cotarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    }
    for (const change of [{ operationId: 'inválida' }, { repetida: 'true' }, { status: 'pending' }]) {
      await expect(aplicar115(client({ ...result, ...change }), UID, aplicarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    }
  });
  it('consultar valida owners externos/internos sem inventar comparação de IDs ausentes na entrada', async () => {
    await expect(consultar115(client({ ...confirmed, result: { ...result, ownerId: 99 } }), UID, consultarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    const otherIds = { ...confirmed, result: { ...result, contratoId: 51, contaId: 61 } };
    expect(await consultar115(client(otherIds), UID, consultarInput)).toEqual(otherIds);
    expect(consulta115Schema.safeParse({ ...notFound, result }).success).toBe(false);
  });
  it('cotação inelegível e zero parcelas são respostas válidas, não autorização implícita', async () => {
    const data = { ...quote, elegivel: false, parcelasVincular: 0 };
    expect(await cotar115(client(data), UID, cotarInput)).toEqual(data);
  });
});

describe('Reconciliação115: coerência de paginação e vazios confirmados', () => {
  it('aceita página vazia confirmada e listas de candidatas vazias', async () => {
    const empty = { ...lista, total: 0, contratos: [], contas: [] };
    expect(await listar115(client(empty), UID, listarInput)).toEqual(empty);
    expect(await listar115(client({ ...lista, contratos: [{ ...contrato, candidatas: [] }] }), UID, listarInput)).toMatchObject({ total: 1 });
    const beyond = { ...empty, total: 1, offset: 100 };
    expect(await listar115(client(beyond), UID, { ...listarInput, offset: 100 })).toEqual(beyond);
  });
  it('confere offset/limit exatos, total não negativo, contagem completa e limite de página', async () => {
    for (const data of [
      { ...lista, total: -1 }, { ...lista, total: 0 }, { ...lista, total: 2 },
      { ...lista, contratos: [] }, { ...lista, offset: 1 }, { ...lista, limit: 26 },
      { ...lista, limit: 51 }, { ...lista, total: 2147483648 },
    ]) await expect(listar115(client(data), UID, listarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    const page = { ...lista, total: 60, offset: 10, limit: 50, contratos: Array.from({ length: 50 }, (_, i) => ({ ...contrato, contratoId: i + 1 })) };
    expect(await listar115(client(page), UID, { sessionScope: SCOPE, offset: 10, limit: 50 })).toEqual(page);
    await expect(listar115(client({ ...page, contratos: [...page.contratos, { ...contrato, contratoId: 101 }] }), UID, { sessionScope: SCOPE, offset: 10, limit: 50 })).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
});

describe('Reconciliação115: SQL errors, indeterminação e replay sem fallback', () => {
  it('mapeia códigos SQL/configuração sem revelar detalhes ou PII do servidor', async () => {
    for (const [sqlCode, code] of [
      ['42501', 'FORBIDDEN'], ['22023', 'BAD_REQUEST'], ['23505', 'CONFLICT'], ['40001', 'CONFLICT'], ['23514', 'CONFLICT'],
      ['42883', 'PRECONDITION_FAILED'], ['42P01', 'PRECONDITION_FAILED'], ['PGRST202', 'PRECONDITION_FAILED'],
      ['55000', 'PRECONDITION_FAILED'], ['57014', 'INTERNAL_SERVER_ERROR'], ['unknown', 'INTERNAL_SERVER_ERROR'],
    ]) {
      const c = client(result, { code: sqlCode, message: 'CPF segredo cookie token' });
      await expect(aplicar115(c, UID, aplicarInput)).rejects.toMatchObject({ code });
      await expect(aplicar115(c, UID, aplicarInput)).rejects.not.toThrow('CPF segredo cookie token');
      expect(c.rpc).toHaveBeenCalledTimes(2);
      expect(c.from).not.toHaveBeenCalled();
    }
  });
  it('error prevalece mesmo diante de data aparentemente válida', async () => {
    await expect(aplicar115(client(result, { code: '23514' }), UID, aplicarInput)).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(listar115(client(lista, { code: '42501' }), UID, listarInput)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
  it('timeout não faz retry automático nem presume rollback; replay mantém parâmetros idênticos', async () => {
    const c = client(result);
    c.rpc.mockRejectedValueOnce(new Error('timeout com segredo'));
    await expect(aplicar115(c, UID, aplicarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR', message: expect.stringContaining('sem presumir rollback') });
    expect(c.rpc).toHaveBeenCalledOnce();
    c.rpc.mockResolvedValueOnce({ data: { ...result, repetida: true }, error: null });
    expect(await aplicar115(c, UID, aplicarInput)).toEqual({ ...result, repetida: true });
    expect(c.rpc.mock.calls[0]).toEqual(c.rpc.mock.calls[1]);
    expect(c.from).not.toHaveBeenCalled();
  });
  it('not_found é honesto, não cria fechamento local nem substitui a UUID', async () => {
    const c = client(notFound);
    expect(await consultar115(c, UID, consultarInput)).toEqual(notFound);
    expect(c.rpc).toHaveBeenCalledOnce();
    c.rpc.mockResolvedValueOnce({ data: { ...result, repetida: true }, error: null });
    expect((await aplicar115(c, UID, aplicarInput)).repetida).toBe(true);
    expect(c.rpc.mock.calls[1][1].p_chave).toBe(KEY);
  });
  it('envelope RPC ausente/malformed não é aceito como página vazia', async () => {
    for (const response of [null, undefined, {}, [], { data: lista }, { data: lista, error: undefined }]) {
      const c = { rpc: vi.fn(async () => response) };
      await expect(listar115(c as never, UID, listarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
      expect(c.rpc).toHaveBeenCalledOnce();
    }
  });
});

describe('Reconciliação115: cookie autenticado, sessão trocada e role', () => {
  it('scope possui domínio journal115 e depende de uid+COOKIE_NAME, não de cookie estranho', () => {
    expect(SCOPE).toBe(createHash('sha256').update(`journal115:${UID}:synthetic-session-115`).digest('hex'));
    expect(sessionScope115(UID, `outro=ignorado; ${COOKIE}`)).toBe(SCOPE);
    expect(sessionScope115(8, COOKIE)).not.toBe(SCOPE);
    expect(sessionScope115(UID, `${COOKIE_NAME}=outra-sessao`)).not.toBe(SCOPE);
    expect(() => conferirSessao115(UID, COOKIE, SCOPE)).not.toThrow();
    expect(() => conferirSessao115(UID, COOKIE, 'invalido')).toThrow();
  });
  it('recusa cookie/headers ausentes e token não correspondente ao COOKIE_NAME', async () => {
    for (const cookie of [undefined, '', `${COOKIE_NAME}=`, 'outro=token']) {
      expect(() => sessionScope115(UID, cookie)).toThrow();
      const c = reconciliacao115Router.createCaller({ user: { id: UID, role: 'user' }, req: { headers: { cookie } }, res: {} } as TrpcContext);
      await expect(c.sessao()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
      await expect(c.aplicar(aplicarInput)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    }
    const missingHeaders = reconciliacao115Router.createCaller({ user: { id: UID, role: 'user' }, req: {}, res: {} } as TrpcContext);
    await expect(missingHeaders.consultar(consultarInput)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(mocks.db).not.toHaveBeenCalled();
  });
  it('retry de sessão A na B, inclusive mesmo usuário em outro login, falha ANTES de obter cliente', async () => {
    for (const c of [caller(8), caller(UID, `${COOKIE_NAME}=nova-sessao`)]) {
      await expect(c.listar(listarInput)).rejects.toMatchObject({ code: 'CONFLICT' });
      await expect(c.cotar(cotarInput)).rejects.toMatchObject({ code: 'CONFLICT' });
      await expect(c.aplicar(aplicarInput)).rejects.toMatchObject({ code: 'CONFLICT' });
      await expect(c.encerrar(aplicarInput)).rejects.toMatchObject({ code: 'CONFLICT' });
      await expect(c.consultar(consultarInput)).rejects.toMatchObject({ code: 'CONFLICT' });
    }
    expect(mocks.db).not.toHaveBeenCalled();
  });
  it('admin, ADM e roles não-user não alcançam sessão nem RPC; deslogado é UNAUTHORIZED', async () => {
    for (const role of ['admin', 'ADM', 'koletor', 'gerente', '']) {
      const c = caller(UID, COOKIE, role);
      await expect(c.sessao()).rejects.toMatchObject({ code: 'FORBIDDEN' });
      await expect(c.aplicar(aplicarInput)).rejects.toMatchObject({ code: 'FORBIDDEN' });
      await expect(c.encerrar(aplicarInput)).rejects.toMatchObject({ code: 'FORBIDDEN' });
      await expect(c.listar(listarInput)).rejects.toMatchObject({ code: 'FORBIDDEN' });
      await expect(c.cotar(cotarInput)).rejects.toMatchObject({ code: 'FORBIDDEN' });
      await expect(c.consultar(consultarInput)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    }
    await expect(caller(null).sessao()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(mocks.db).not.toHaveBeenCalled();
  });
  it('router rejeita extras e sessão não hex64 com mensagem fixa, sem ler DB', async () => {
    await expect(caller().sessao({ ownerId: UID } as never)).rejects.toMatchObject({ code: 'BAD_REQUEST', message: 'Pedido de reconciliação inválido.' });
    await expect(caller().listar({ ...listarInput, ownerId: 99 } as never)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(caller().cotar({ ...cotarInput, contaId: undefined } as never)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(caller().aplicar({ ...aplicarInput, intent: { ...intent, ownerId: 99 } } as never)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(caller().consultar({ ...consultarInput, sessionScope: 'inválido' })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(mocks.db).not.toHaveBeenCalled();
  });
  it('configuração ausente é PRECONDITION_FAILED; falha de conexão é indeterminada, sem raw erro', async () => {
    mocks.db.mockResolvedValueOnce(null);
    await expect(caller().aplicar(aplicarInput)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    mocks.db.mockRejectedValueOnce(new Error('credenciais privadas'));
    await expect(caller().aplicar(aplicarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR', message: 'Backend de reconciliação indisponível; sem fallback.' });
    expect(mocks.db).toHaveBeenCalledTimes(2);
  });
});

describe('Reconciliação115: encerramento persistido e not_executed autoritativo', () => {
  it('encerrar envia exatamente os mesmos argumentos da aplicação para o RPC de fence', async () => {
    const c = client(fenced);
    expect(await encerrar115(c, UID, aplicarInput)).toEqual(fenced);
    expect(c.rpc).toHaveBeenCalledOnce();
    expect(c.rpc).toHaveBeenCalledWith(facades115.encerrar, {
      p_user_id: UID, p_chave: KEY, p_contrato_id: 31, p_conta_id: 41,
      p_estado_hash: intent.estadoHash, p_motivo: intent.motivo, p_evidencia: intent.evidencia,
    });
    expect(c.from).not.toHaveBeenCalled();
  });
  it('encerrar aceita confirmação prévia/replay somente para owner, contrato e conta exatos', async () => {
    const c = client(confirmed);
    expect(await encerrar115(c, UID, aplicarInput)).toEqual(confirmed);
    c.rpc.mockResolvedValueOnce({ data: { ...confirmed, result: { ...result, repetida: true } }, error: null });
    expect(await encerrar115(c, UID, aplicarInput)).toEqual({ ...confirmed, result: { ...result, repetida: true } });
    expect(c.rpc.mock.calls[0]).toEqual(c.rpc.mock.calls[1]);
    for (const data of [
      { ...confirmed, ownerId: 99 },
      { ...confirmed, result: { ...result, ownerId: 99 } },
      { ...confirmed, result: { ...result, contratoId: 32 } },
      { ...confirmed, result: { ...result, contaId: 42 } },
      { ...fenced, ownerId: 99 }, notFound,
    ]) await expect(encerrar115(client(data), UID, aplicarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('consultar distingue ausência indeterminada de fence persistido sem sintetizar campos', async () => {
    expect(await consultar115(client(fenced), UID, consultarInput)).toEqual(fenced);
    expect(await consultar115(client(notFound), UID, consultarInput)).toEqual(notFound);
    await expect(consultar115(client({ ...fenced, ownerId: 99 }), UID, consultarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(consulta115Schema.safeParse({ ...fenced, result }).success).toBe(false);
  });
  it('UUID fenced recusada por 55000 não gera operação nova nem fallback', async () => {
    const c = client(null, { code: '55000' });
    await expect(aplicar115(c, UID, aplicarInput)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(c.rpc).toHaveBeenCalledOnce();
    expect(c.rpc.mock.calls[0][1].p_chave).toBe(KEY);
    expect(c.from).not.toHaveBeenCalled();
  });
  it('CONFLICT genérico nunca vira fence not_executed, e timeout do encerramento continua indeterminado', async () => {
    const c = client(fenced, { code: '40001' });
    await expect(encerrar115(c, UID, aplicarInput)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(c.rpc).toHaveBeenCalledOnce();
    c.rpc.mockRejectedValueOnce(new Error('timeout encerramento'));
    await expect(encerrar115(c, UID, aplicarInput)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR', message: expect.stringContaining('sem presumir rollback') });
    expect(c.rpc.mock.calls[0]).toEqual(c.rpc.mock.calls[1]);
    expect(c.from).not.toHaveBeenCalled();
  });
  it('encerrar exige intenção completa e sessão vinculada antes de obter o cliente', async () => {
    const c = client(fenced);
    await expect(encerrar115(c, UID, { sessionScope: SCOPE, intent: { ...intent, evidencia: '' } })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(c.rpc).not.toHaveBeenCalled();
    await expect(caller(UID, '').encerrar(aplicarInput)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(caller().encerrar({ ...aplicarInput, extra: true } as never)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(mocks.db).not.toHaveBeenCalled();
  });
});
