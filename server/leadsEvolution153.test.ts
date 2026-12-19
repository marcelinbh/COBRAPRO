// Autoria153: NÃO executado pelo autor. DB/provider são fronteiras fake, nunca PG/Evolution.
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { canonical151, type Scope151 } from '../shared/leads151';
import { prepararInput153, serializarPedido153, type PrepararInput153, type Resultado153 } from '../shared/leadsEvolution153';
import { prepararEnvioTexto153, confirmarEnvioTexto153, resultadoEnvioTexto153, historicoEnvioTexto153, hashPedido153, type Client153, type Dependencias153 } from './services/leadsEvolution153';
import { autorizarGestao151, type PerfilClient151 } from './services/leads151';

const LEAD = '11111111-1111-4111-8111-111111111111';
const REQUEST = '22222222-2222-4222-8222-222222222222';
const PREP = '33333333-3333-4333-8333-333333333333';
const ATTEMPT = '44444444-4444-4444-8444-444444444444';
const AT = '2026-12-18T20:00:00.000000Z';
const EXPIRES = '2026-12-18T20:10:00.000000Z';
const LEASE = '2026-12-18T20:01:00.000000Z';
const scope: Scope151 = { ownerId: 1, generation: 3, sessionScope: 'a'.repeat(64) };
const intent = (patch: Partial<PrepararInput153> = {}): PrepararInput153 => prepararInput153.parse({ ...scope, requestId: REQUEST, pedido: { leadId: LEAD, versaoEsperada: 1, texto: 'Mensagem privada fictícia153\nSegunda linha' }, ...patch });
const confirm = (i = intent()) => ({ ...i, preparoId: PREP, confirmado: true as const });
function row(i: PrepararInput153, state: Resultado153['estado'] = 'preparado'): Resultado153 {
  return { ...scope, versao: 'leads_evolution153_v1', requestId: i.requestId, pedidoHash: hashPedido153(scope, i), leadId: LEAD, estado: state, preparoId: PREP, messageId: null, instante: AT, motivo: null };
}
function memory() {
  let active: Resultado153 | null = null, claimed = false, uncertainHash: string | null = null;
  const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const controls = { failAt: '', fenceDenied: false, corruptRead: false, callbackReceipt: false };
  const commercial = { leads: [{ id: LEAD, estado: 'aberto', versao: 1 }], events151: [], financeiro: [] };
  const client: Client153 = { async rpc(name, args) {
    calls.push({ name, args: JSON.parse(JSON.stringify(args)) });
    const q = args.p_request as Record<string, unknown>, i = intent({ requestId: q.requestId as string, pedido: q.pedido as PrepararInput153['pedido'] });
    if (controls.failAt === q.acao || (controls.failAt === 'consultar' && name === 'rpc_leads_evolution153_consultar')) throw Error('Banco ambíguo fake');
    if (name === 'rpc_leads_evolution153_consultar') {
      const r = active === null ? null : { ...active, ...(controls.corruptRead ? { pedidoHash: 'b'.repeat(64) } : {}) };
      return { data: { ...scope, versao: 'leads_evolution153_v1', requestId: i.requestId, pedidoHash: hashPedido153(scope, i), leadId: LEAD, estado: r ? 'presente' : 'ausente', resultado: r }, error: null };
    }
    if (name !== 'rpc_leads_evolution153_comando') throw Error('RPC indevida');
    if (active && active.requestId === i.requestId && active.pedidoHash !== hashPedido153(scope, i)) return { data: null, error: { code: '23505' } };
    if (q.acao === 'preparar') return { data: { ...scope, versao: 'leads_evolution153_v1', requestId: i.requestId, pedidoHash: hashPedido153(scope, i), leadId: LEAD, versaoEsperada: 1, preparoId: PREP, expiraEm: EXPIRES, destinoMascarado: '+55 ** *****-1234', estado: 'preparado', motivo: null }, error: null };
    if (q.acao === 'reivindicar') {
      if (uncertainHash && hashPedido153(scope, i) === uncertainHash && active?.requestId !== i.requestId) return { data: null, error: { code: '23505' } };
      if (claimed || (active && ['desconhecido', 'aceito_evolution', 'entregue', 'lido'].includes(active.estado))) return { data: { resultado: active, claimed: false, attemptId: null, destino: null, leaseAte: null }, error: null };
      claimed = true; active = row(i, 'enviando');
      return { data: { resultado: active, claimed: true, attemptId: ATTEMPT, destino: '5511999991234', leaseAte: LEASE }, error: null };
    }
    if (q.acao === 'fronteira') return { data: { autorizado: !controls.fenceDenied, resultado: controls.fenceDenied ? { ...active, estado: 'nao_solicitado' } : active }, error: null };
    if (q.acao === 'finalizar') {
      const state = q.disposition === 'aceito' ? controls.callbackReceipt ? 'lido' : 'aceito_evolution' : q.disposition === 'nao_solicitado' ? 'nao_solicitado' : 'desconhecido';
      active = { ...row(i, state), messageId: q.messageId as string | null, motivo: q.motivo as Resultado153['motivo'] };
      if (state === 'desconhecido') uncertainHash = active.pedidoHash;
      if (state === 'nao_solicitado') claimed = false;
      return { data: active, error: null };
    }
    throw Error('Ação indevida');
  } };
  return { client, calls, controls, commercial, get active() { return active; } };
}
const dependencies = (send?: Dependencias153['enviarMensagemEvolution']): Dependencias153 => ({
  reautenticar: vi.fn(async () => ({ ...scope })),
  enviarMensagemEvolution: vi.fn(send ?? (async (_uid, _phone, _text, before) => (await before()) ? { ok: true, disposition: 'aceito', providerMessageId: 'fake-id153' } : { ok: false, disposition: 'nao_solicitado' })),
});
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(AT)); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Contrato153 e zero efeitos151', () => {
  it('hash LF UTF8 canônico, sem session/requestId, sem LF final e com trim151', () => {
    const i = intent({ pedido: { leadId: LEAD.toUpperCase(), versaoEsperada: 1, texto: '  Olá\nTudo bem?  ' } });
    const text = ['leads_evolution153_v1', '1', '3', LEAD, '1', 'Olá\nTudo bem?'].join('\n');
    expect(serializarPedido153(scope, i.pedido)).toBe(text);
    expect(hashPedido153(scope, i)).toBe(createHash('sha256').update(text, 'utf8').digest('hex'));
    expect(hashPedido153({ ...scope, sessionScope: 'b'.repeat(64) }, { ...i, requestId: PREP })).toBe(hashPedido153(scope, i));
  });
  it.each(['x'.repeat(4001), ' '.repeat(4001), '\u0000', '   '])('valida antes do provider e sem truncar', async texto => {
    const m = memory(), d = dependencies();
    await expect(confirmarEnvioTexto153(m.client, scope, { ...confirm(), pedido: { ...intent().pedido, texto } }, d)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(m.calls).toEqual([]); expect(d.enviarMensagemEvolution).not.toHaveBeenCalled();
  });
  it('4000 multibyte permanece inteiro e nenhuma operação151/financeira é tocada', async () => {
    const i = intent({ pedido: { ...intent().pedido, texto: 'á'.repeat(4000) } }), m = memory(), before = canonical151(m.commercial), d = dependencies();
    const r = await confirmarEnvioTexto153(m.client, scope, confirm(i), d);
    expect(r.estado).toBe('aceito_evolution'); expect(d.enviarMensagemEvolution).toHaveBeenCalledWith(1, '5511999991234', i.pedido.texto, expect.any(Function));
    expect(canonical151(m.commercial)).toBe(before);
    for (const key of ['destino', 'attemptId', 'leaseAte', 'pedido', 'texto', 'telefone', 'clienteId']) expect(r).not.toHaveProperty(key);
  });
  it('preparar/consultar usam apenas RPC nominal e zero provider', async () => {
    const m = memory(); const p = await prepararEnvioTexto153(m.client, scope, intent());
    expect(p.estado).toBe('preparado'); expect((await resultadoEnvioTexto153(m.client, scope, intent())).estado).toBe('ausente');
    expect(m.calls.map(x => x.name)).toEqual(['rpc_leads_evolution153_comando', 'rpc_leads_evolution153_consultar']);
    expect(m.calls.map(x => (x.args.p_request as Record<string, unknown>).acao)).toEqual(['preparar', undefined]);
  });
  it('histórico estrito só RPC STABLE e sem corpo da mensagem', async () => {
    const rpc = vi.fn(async (_name: string, _args: Record<string, unknown>) => ({ data: { ...scope, versao: 'leads_evolution153_v1', leadId: LEAD, itens: [row(intent())], proximoCursor: null }, error: null }));
    const r = await historicoEnvioTexto153({ rpc }, scope, { ...scope, leadId: LEAD, cursor: null, limite: 25 });
    expect(r.itens).toHaveLength(1); expect(rpc.mock.calls[0]?.[0]).toBe('rpc_leads_evolution153_historico');
  });
  it.each([{ ownerId: 2 }, { sessionScope: 'b'.repeat(64) }, { generation: 4 }])('autoridade input divergente barra antes de DB', async patch => {
    const m = memory(); await expect(prepararEnvioTexto153(m.client, scope, { ...intent(), ...patch })).rejects.toBeDefined(); expect(m.calls).toEqual([]);
  });
  it.each(['ownerId', 'requestId', 'pedidoHash', 'leadId', 'destino', 'texto', 'attemptId'])('DTO extra/divergente %s nunca vira leitura confirmada', async key => {
    const value = { ...scope, versao: 'leads_evolution153_v1', requestId: REQUEST, pedidoHash: hashPedido153(scope, intent()), leadId: LEAD, estado: 'ausente', resultado: null, [key]: key === 'ownerId' ? 2 : 'divergente' };
    await expect(resultadoEnvioTexto153({ rpc: async () => ({ data: value, error: null }) }, scope, intent())).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
});

describe('Claim → reauth → fronteira → provider → finalizar → readback', () => {
  it('CAS duplo/replay aceita no máximo uma chamada ao provider', async () => {
    const m = memory(), d = dependencies();
    const results = await Promise.all([confirmarEnvioTexto153(m.client, scope, confirm(), d), confirmarEnvioTexto153(m.client, scope, confirm(), d)]);
    expect(d.enviarMensagemEvolution).toHaveBeenCalledTimes(1);
    expect(results.map(x => x.estado)).toContain('aceito_evolution');
    await confirmarEnvioTexto153(m.client, scope, confirm(), d);
    expect(d.enviarMensagemEvolution).toHaveBeenCalledTimes(1);
    expect(d.reautenticar).toHaveBeenCalledTimes(2);
    expect(m.calls.map(x => (x.args.p_request as Record<string, unknown>).acao)).toContain('fronteira');
  });
  it('callback é função quarto argumento e fronteira precede o POST fake', async () => {
    const m = memory(), order: string[] = [];
    const d = dependencies(async (_u, _p, _t, before) => {
      expect(typeof before).toBe('function'); expect(m.calls.some(x => (x.args.p_request as Record<string, unknown>).acao === 'fronteira')).toBe(false);
      expect(await before()).toBe(true); order.push('post');
      expect(m.calls.some(x => (x.args.p_request as Record<string, unknown>).acao === 'fronteira')).toBe(true);
      return { ok: true, disposition: 'aceito', providerMessageId: 'fake-id153' };
    });
    await confirmarEnvioTexto153(m.client, scope, confirm(), d); expect(order).toEqual(['post']);
  });
  it.each([{ ownerId: 2 }, { sessionScope: 'b'.repeat(64) }, { generation: 4 }])('troca fresh %j impede POST antes da fronteira', async patch => {
    const m = memory(), d = dependencies(); d.reautenticar = vi.fn(async () => ({ ...scope, ...patch }));
    const r = await confirmarEnvioTexto153(m.client, scope, confirm(), d);
    expect(r.estado).toBe('nao_solicitado'); expect(m.calls.some(x => (x.args.p_request as Record<string, unknown>).acao === 'fronteira')).toBe(false);
  });
  it('falha reauth pós-COMMIT é desconhecida mesmo provider dizendo nao_solicitado', async () => {
    const m = memory(), d = dependencies(); d.reautenticar = vi.fn().mockResolvedValueOnce(scope).mockRejectedValueOnce(Error('revogada'));
    expect((await confirmarEnvioTexto153(m.client, scope, confirm(), d)).estado).toBe('desconhecido');
  });
  it('negação SQL fresh de versão/destino/decisão152 mantém zero POST', async () => {
    const m = memory(); m.controls.fenceDenied = true; const d = dependencies();
    expect((await confirmarEnvioTexto153(m.client, scope, confirm(), d)).estado).toBe('nao_solicitado');
  });
  it('falha pré-fronteira prova nao_solicitado e somente mesma UUID/payload retoma humanamente', async () => {
    const m = memory(), d = dependencies(async () => ({ ok: false, disposition: 'nao_solicitado' }));
    expect((await confirmarEnvioTexto153(m.client, scope, confirm(), d)).estado).toBe('nao_solicitado');
    const next = dependencies(); expect((await confirmarEnvioTexto153(m.client, scope, confirm(), next)).estado).toBe('aceito_evolution');
    expect(m.calls.filter(x => (x.args.p_request as Record<string, unknown>).acao === 'reivindicar').map(x => (x.args.p_request as Record<string, unknown>).requestId)).toEqual([REQUEST, REQUEST]);
  });
  it.each(['incerto', 'throw', 'semID', 'nao_solicitado'])('pós-fronteira %s é desconhecido e replay não envia', async mode => {
    const m = memory(), d = dependencies(async (_u, _p, _t, before) => {
      await before(); if (mode === 'throw') throw Error('timeout');
      return mode === 'semID' ? { ok: true, disposition: 'aceito' } : { ok: false, disposition: mode === 'nao_solicitado' ? 'nao_solicitado' : 'incerto' };
    });
    const r = await confirmarEnvioTexto153(m.client, scope, confirm(), d); expect(r.estado).toBe('desconhecido');
    await confirmarEnvioTexto153(m.client, scope, confirm(), d); expect(d.enviarMensagemEvolution).toHaveBeenCalledTimes(1);
    await expect(confirmarEnvioTexto153(m.client, scope, confirm(intent({ requestId: PREP })), d)).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(d.enviarMensagemEvolution).toHaveBeenCalledTimes(1);
  });
  it.each(['fronteira', 'finalizar', 'consultar'])('banco ambíguo em %s não prova aceite nem rollback', async step => {
    const m = memory(); m.controls.failAt = step; const d = dependencies();
    expect((await confirmarEnvioTexto153(m.client, scope, confirm(), d)).estado).toBe('desconhecido'); expect(d.enviarMensagemEvolution).toHaveBeenCalledTimes(1);
  });
  it('readback digest divergente nunca é sucesso', async () => {
    const m = memory(); m.controls.corruptRead = true;
    expect((await confirmarEnvioTexto153(m.client, scope, confirm(), dependencies())).estado).toBe('desconhecido');
  });
  it('callback receipt precoce pode retornar lido somente pelo finish/readback', async () => {
    const m = memory(); m.controls.callbackReceipt = true;
    const r = await confirmarEnvioTexto153(m.client, scope, confirm(), dependencies()); expect(r.estado).toBe('lido'); expect(r.messageId).toBe('fake-id153');
  });
  it('provider que ignora callback nunca comprova aceite', async () => {
    const m = memory(); const d = dependencies(async () => ({ ok: true, disposition: 'aceito', providerMessageId: 'fake-id153' }));
    expect((await confirmarEnvioTexto153(m.client, scope, confirm(), d)).estado).toBe('desconhecido'); expect(d.reautenticar).not.toHaveBeenCalled();
  });
  it('callback one-use repetido não cria segunda fronteira e não vira aceite', async () => {
    const m = memory(); const d = dependencies(async (_u, _p, _t, before) => {
      expect(await before()).toBe(true); expect(await before()).toBe(false);
      return { ok: true, disposition: 'aceito', providerMessageId: 'fake-id153' };
    });
    expect((await confirmarEnvioTexto153(m.client, scope, confirm(), d)).estado).toBe('desconhecido');
    expect(m.calls.filter(x => (x.args.p_request as Record<string, unknown>).acao === 'fronteira')).toHaveLength(1);
  });
  it('lease vencido no callback não invoca fronteira e SQL não é tomado como rollback', async () => {
    const m = memory(); const d = dependencies(async (_u, _p, _t, before) => {
      vi.setSystemTime(new Date('2026-12-18T20:02:00Z'));
      expect(await before()).toBe(false); return { ok: false, disposition: 'nao_solicitado' };
    });
    await confirmarEnvioTexto153(m.client, scope, confirm(), d);
    expect(m.calls.some(x => (x.args.p_request as Record<string, unknown>).acao === 'fronteira')).toBe(false);
  });
  it('mesma UUID com payload diferente conflita sem novo provider', async () => {
    const m = memory(), d = dependencies(); await confirmarEnvioTexto153(m.client, scope, confirm(), d);
    await expect(confirmarEnvioTexto153(m.client, scope, confirm(intent({ pedido: { ...intent().pedido, texto: 'Outro texto' } })), d)).rejects.toMatchObject({ code: 'CONFLICT' }); expect(d.enviarMensagemEvolution).toHaveBeenCalledTimes(1);
  });
  it('falha read-only não vira ausente nem chama writer/provider', async () => {
    const rpc = vi.fn(async (_name: string, _args: Record<string, unknown>) => { throw Error('read indisponível'); });
    await expect(resultadoEnvioTexto153({ rpc }, scope, intent())).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(rpc.mock.calls.map(x => x[0])).toEqual(['rpc_leads_evolution153_consultar']);
  });
  it('cursor histórico que não corresponde ao instante/UUID nominal é rejeitado', async () => {
    const items = Array.from({ length: 25 }, (_, n) => ({ ...row(intent()), requestId: `00000000-0000-4000-8000-${String(999999999999 - n).padStart(12, '0')}` }));
    const rpc = async () => ({ data: { ...scope, versao: 'leads_evolution153_v1', leadId: LEAD, itens: items, proximoCursor: { instante: '2026-12-18T19:59:00Z', id: items[24]!.requestId } }, error: null });
    await expect(historicoEnvioTexto153({ rpc }, scope, { ...scope, leadId: LEAD, cursor: null, limite: 25 })).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
});

describe('Perfil151 fresh permanece a autoridade humana', () => {
  it.each([
    { label: 'koletor', rows: [{ id: 1, user_id: 1, perfil: 'koletor', ativo: true }] },
    { label: 'inativo', rows: [{ id: 1, user_id: 1, perfil: 'gerente', ativo: false }] },
    { label: 'duplo', rows: [{ id: 1, user_id: 1, perfil: 'admin', ativo: true }, { id: 2, user_id: 1, perfil: 'gerente', ativo: true }] },
  ])('$label bloqueia', async ({ rows }) => {
    const client: PerfilClient151 = { from: () => ({ select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: rows, error: null }) }) }) }) }) };
    await expect(autorizarGestao151(client, 1)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
