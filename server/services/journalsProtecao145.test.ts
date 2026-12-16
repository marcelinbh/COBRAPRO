import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { salvarGarantias139, reconciliarGarantias139 } from './garantias139Rpc';
import { salvarPromessa143, consultarIntencao143 } from './promessas143';
import { executar51 } from './obrigacoes51Rpc';

const file = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const sql = file('../../drizzle/0079_emprestimos_excluidos145.sql');
const hook = file('./emprestimosExcluidos145.postgres.mjs');
const scope = { ownerId: 1, sessionScope: 'a'.repeat(64), contratoId: 41 };
function unavailable(code = 'PGRST202') {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  return { calls, rpc: async (name: string, args: Record<string, unknown>) => {
    calls.push({ name, args }); return { data: null, error: { code, message: 'indisponível' }, status: 503 };
  } };
}
const promessa = () => ({ ...scope, generation: 3, requestId: randomUUID(), request: {
  acao: 'criar', contratoId: 41, tipo: 'promessa', dataPrometida: '2026-12-31', descricao: 'Ensaio proteção145',
} });
const garantia = () => ({ ...scope, chave: randomUUID(), versaoEsperada: 0, garantias: [] });
const proof = JSON.parse(file('../../tests/composition-obrigacoes/proofs/settlement51-proof.json'));
const intent51 = { ...proof.r.request, idempotencyKey: proof.r.idempotencyKey, ownerId: 1, sessionScope: scope.sessionScope };

describe('Proteção transacional145 — chamadas reais dos serviços, transporte sintético', () => {
  it.each(['PGRST202', '55000', '55P03', '40001'])('fachada ausente/recusa %s nunca tenta RPC antiga', async code => {
    const a = unavailable(code), b = unavailable(code), c = unavailable(code);
    await expect(salvarGarantias139(a, 1, garantia())).rejects.toThrow();
    await expect(salvarPromessa143(b, 1, promessa())).rejects.toThrow();
    await expect(executar51(c, 1, intent51)).rejects.toThrow();
    expect(a.calls.map(x => x.name)).toEqual(['rpc_salvar_garantias139_emprestimos_excluidos145']);
    expect(b.calls.map(x => x.name)).toEqual(['rpc_salvar_promessas143_emprestimos_excluidos145']);
    expect(c.calls.map(x => x.name)).toEqual(['rpc_executar_obrigacoes51_emprestimos_excluidos145']);
  });
  it('recovery143 e conferir51 continuam nos nomes originais com intenção exata', async () => {
    const c = unavailable(), i = promessa();
    await expect(consultarIntencao143(c, 1, i)).rejects.toThrow();
    expect(c.calls[0]).toEqual({ name: 'rpc_consultar_intencao_promessas143', args: {
      p_user_id: 1, p_generation: 3, p_contrato_id: 41, p_request_id: i.requestId, p_request: i.request,
    } });
    await expect(executar51(c, 1, intent51, true)).rejects.toThrow();
    expect(c.calls[1].name).toBe('rpc_conferir_obrigacoes51');
    expect(c.calls[1].args.p_chave).toBe(intent51.idempotencyKey);
  });
  it('recovery139 permanece original e não recebe guarda de execução145', () => {
    expect(typeof reconciliarGarantias139).toBe('function');
    const source = file('./garantias139Rpc.ts');
    expect(source.slice(source.indexOf('export async function reconciliarGarantias139'))).toContain("'rpc_reconciliar_garantias139'");
  });
});

describe('Proteção145 — contrato estático SQL/hook, NÃO prova execução PostgreSQL', () => {
  const names = ['rpc_salvar_garantias139_emprestimos_excluidos145', 'rpc_salvar_promessas143_emprestimos_excluidos145', 'rpc_executar_obrigacoes51_emprestimos_excluidos145'];
  it('exatamente nove RPCs/4 triggers com witness de contagens exatas', () => {
    expect(sql.match(/CREATE FUNCTION public\./g)).toHaveLength(9);
    expect(sql.match(/CREATE TRIGGER exclusoes145_guard /g)).toHaveLength(4);
    expect(sql).toContain('cardinality(ids)<>9 OR cardinality(tids)<>4');
    expect(sql).toContain('WHERE (x->>0)::oid=ANY(ids) LIMIT 1)<>9');
    expect(sql).toContain('FILTER(WHERE page.n<=p_limite)');
    expect(sql).toContain('FROM page WHERE page.n=p_limite');
  });
  it.each(names)('%s adquire mutex145 antes de consultar tombstone e delega ao original', name => {
    const begin = sql.indexOf('CREATE FUNCTION public.' + name + '(');
    expect(begin).toBeGreaterThan(0);
    const body = sql.slice(begin, sql.indexOf('END $$;', begin));
    expect(body).toContain('SECURITY DEFINER SET search_path=pg_catalog,pg_temp');
    const lock = body.indexOf('pg_advisory_xact_lock(145145,p_user_id)');
    const marker = body.indexOf('FROM emprestimos_excluidos145.exclusoes');
    expect(lock).toBeGreaterThan(0); expect(marker).toBeGreaterThan(lock);
    expect(body).toContain('RETURN public.' + name.replace('_emprestimos_excluidos145', '') + '(');
    expect(body).not.toMatch(/UPDATE |INSERT |DELETE |RETURN j\.resultado|RETURN e\.registro/);
    expect(hook).toContain("'" + name + "'");
  });
  it('hook contém dez IDs nominais e exercita journals reais nos casos já coordenados', () => {
    const ids = [...hook.matchAll(/await test\('([^']+)'/g)].map(x => x[1]);
    expect(ids).toHaveLength(10); expect(new Set(ids).size).toBe(10);
    for (const proof of ['await journalProofs.tenant(', 'await journalProofs.replay()', 'await journalProofs.atomic()', 'exclusion-first impede três novos journals', 'journals139/143/renúncia/arquivo51 não alteram financeiro']) expect(hook).toContain(proof);
  });
  it('0077/0078/0051 originais permanecem byte-exatos', () => {
    for (const [path, sha] of Object.entries({
      '../../drizzle/0051_composicao_obrigacoes.sql': '4df5a5b8fe7b3f0ed88be71e9376779e79a3c24f5a043fc64f7813dda6c18365',
      '../../drizzle/0077_garantias_emprestimos.sql': 'a078c886ff3ee49d34d9889a270d082a980089468ddc53dd922e72e6ad11d278',
      '../../drizzle/0078_promessas143.sql': 'b4c7a9a041bbe35ce2d3f4194b069f68b68cf67c8e53e616cb5203cd635b1e30',
    })) expect(createHash('sha256').update(file(path)).digest('hex')).toBe(sha);
  });
});
