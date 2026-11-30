// @vitest-environment node
/** PREPARADO88, NÃO EXECUTADO. Fonte real isolada por AST, apenas adapters em memória.
 * Nenhum DB/env/router/SQL/HTTP. RED causal caracteriza o original fixado por hash;
 * GREEN exige o candidato. Não introduz cobertura parcial na listagem de parcelas.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { TRPCError } from '@trpc/server';
import { listarRegistrosEmprestimos } from './emprestimosLeitura';
import { lerProjecaoVinculada51 } from './obrigacoes51Leitura';
import { projetarParcela51, projetarContrato51 } from '../../shared/obrigacoes51Projection';
import { source51Test, projection51Test, contract51Test, parcel51Test } from './projection51TestSource';

const APP = new URL('../../', import.meta.url);
const ORIGINAL = pathToFileURL((process.env.APP88_ORIGINAL_ROOT ?? '/home/ubuntu/cobrapro').replace(/\/$/, '') + '/');
const FILE = 'server/services/parcelas51Leitura.ts';
const HASH = '784c20f5612050bbc2e6cfbe4f7bf1b30814884862f2694905345a485b093430';
const TODAY = '2026-11-26';
const refusal = () => ({ data: null, error: { code: '42501', message: '51 vínculos próprios completos obrigatórios; sem saneamento', details: null, hint: null }, status: 403 });
function reader(root = APP): (...args: any[]) => Promise<any[]> {
  const bytes = readFileSync(new URL(FILE, root));
  if (root === ORIGINAL) expect(createHash('sha256').update(bytes).digest('hex')).toBe(HASH);
  const ast = ts.createSourceFile(FILE, bytes.toString('utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  expect((ast as any).parseDiagnostics ?? []).toEqual([]);
  const body = ast.statements.filter(s => !ts.isImportDeclaration(s)).map(s => s.getText(ast).replace(/^export\s+/, '')).join('\n');
  const bindings = { TRPCError, listarRegistrosEmprestimos, lerProjecaoVinculada51, projetarParcela51, projetarContrato51,
    dataHojeBrasilia: () => { throw Error('Fixture88 exige data explícita'); } };
  const output = ts.transpileModule(body + '\nreturn listarParcelasEfetivas51;', { compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2022 } });
  return new Function(...Object.keys(bindings), output.outputText)(...Object.values(bindings));
}
function fixture() {
  const f = source51Test();
  // A tem uma irmã paga. Mesmo filtrando pendente/data, toda A deve integrar a prova.
  f.tables.parcelas.push({ ...parcel51Test, id: 4, numero_parcela: 2, status: 'paga', valor_pago: '110.00', data_vencimento: '2026-11-01' });
  f.tables.contratos.push({ ...contract51Test, id: 25, cliente_id: 16 });
  f.tables.clientes.push({ id: 16, user_id: 41, nome: 'B NÃO SELECIONADO', whatsapp: 'B', chave_pix: null });
  f.tables.parcelas.push({ ...parcel51Test, id: 149, contrato_id: 25, cliente_id: 16 });
  const proof = projection51Test();
  proof.parcelas.push({ ...proof.parcelas[0], parcelaId: 4, statusFinanceiroOriginal: 'paga', statusObrigacao: 'paga', obrigacaoAtual: '0.00' });
  let onRpc: ((n: number) => void) | undefined;
  const rpc = async (name: string, args: Record<string, unknown>) => {
    f.events.push(`RPC:${name}`); f.rpcCalls.push({ name, args }); onRpc?.(f.rpcCalls.length);
    return args.p_contrato_id === 25 ? refusal() : { data: proof, error: null, status: 200 };
  };
  return { ...f, rpc, proof, setRpcHook(fn: typeof onRpc) { onRpc = fn; } };
}
const selected = { contratoId: 1, status: 'vencendo_hoje', dataInicio: TODAY, dataFim: TODAY };

describe('loan88 — seleção do contrato antecede todo work51', () => {
  it('GREEN A selecionado/B recusa: somente duas RPC A, prova completa e nenhum trabalho B', async () => {
    const f = fixture(), out = await reader()(f, 41, selected, TODAY);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: 3, contratoId: 1, obrigacaoAtual: '110.00', totalParcelas: 2 });
    expect(f.rpcCalls).toEqual(Array.from({ length: 2 }, () => ({ name: 'rpc_estado_obrigacoes51', args: { p_user_id: 41, p_contrato_id: 1 } })));
    const contracts = f.calls.filter(c => c.table === 'contratos');
    expect(contracts.length).toBeGreaterThan(0);
    for (const c of contracts) expect(c.filters).toEqual(expect.arrayContaining([['user_id', 41], ['id', 1]]));
    for (const c of f.calls.filter(c => c.table === 'clientes')) expect(c.filters).toContainEqual(['id', [2]]);
    for (const c of f.calls.filter(c => c.table === 'parcelas')) {
      expect(c.filters).toContainEqual(['contrato_id', [1]]);
      expect(c.filters.some(([k]) => ['status', 'data_vencimento'].includes(k))).toBe(false);
    }
    const firstRpc = f.events.findIndex(e => e.startsWith('RPC:'));
    expect(f.events.slice(0, firstRpc)).toContain('REST:parcelas:id, user_id, contrato_id, cliente_id');
    expect(f.events.slice(firstRpc + 1, -1)).toContain('REST:parcelas:id, user_id, contrato_id, cliente_id');
    expect(JSON.stringify(out)).not.toContain('B NÃO SELECIONADO');
  });
  it('RED causal original88: apesar de A selecionado, chega à RPC B recusada e rejeita a leitura', async () => {
    const f = fixture();
    await expect(reader(ORIGINAL)(f, 41, selected, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls.map(c => c.args.p_contrato_id)).toEqual([1, 1, 25]);
    expect(f.calls.find(c => c.table === 'contratos')!.filters).not.toContainEqual(['id', 1]);
  });
  it('recusa do contrato selecionado não é ignorada nem vira []/placeholder/zero', async () => {
    const f = fixture();
    await expect(reader()(f, 41, { contratoId: 25 }, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls.map(c => c.args.p_contrato_id)).toEqual([25]);
  });
  it('sem filtro não muda a política global estrita: recusa B continua erro', async () => {
    const f = fixture();
    await expect(reader()(f, 41, {}, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls.map(c => c.args.p_contrato_id)).toEqual([1, 1, 25]);
  });
  it('owner/cobrador permanecem interseção da seleção, sem alargar para A', async () => {
    const f = fixture();
    f.tables.koletores.push({ id: 7, user_id: 41, perfil: 'koletor', ativo: true });
    f.tables.contratos[0].koletor_id = 8;
    expect(await reader()(f, 41, { contratoId: 1 }, TODAY)).toEqual([]);
    expect(f.rpcCalls).toEqual([]);
    expect(f.calls.find(c => c.table === 'contratos')!.filters).toEqual(expect.arrayContaining([['id', 1], ['user_id', 41], ['koletor_id', 7]]));
    f.tables.contratos[0].koletor_id = 7;
    expect(await reader()(f, 41, selected, TODAY)).toHaveLength(1);
    expect(f.rpcCalls.map(c => c.args.p_contrato_id)).toEqual([1, 1]);
  });
  it.each([0, -1, 1.1, '1', null, NaN, Infinity, 2147483648])('ID externo inválido %s: falha antes de REST/RPC e sem coerção', async id => {
    const f = fixture();
    await expect(reader()(f, 41, { contratoId: id }, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.calls).toEqual([]); expect(f.rpcCalls).toEqual([]);
  });
  it('metadado foreign em irmã paga de A recusa antes de RPC, sem prefiltrar por status', async () => {
    const f = fixture(); f.tables.parcelas[1].user_id = 99;
    await expect(reader()(f, 41, selected, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls).toEqual([]);
  });
  it('irmã paga omitida da prova ou adicionada após primeira RPC invalida A', async () => {
    const missing = fixture(); missing.proof.parcelas.pop();
    await expect(reader()(missing, 41, selected, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(missing.rpcCalls).toHaveLength(1);
    const changed = fixture();
    changed.setRpcHook(n => { if (n === 1) changed.tables.parcelas.push({ ...parcel51Test, id: 5, status: 'paga', valor_pago: '110.00' }); });
    await expect(reader()(changed, 41, selected, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(changed.rpcCalls).toHaveLength(1);
  });
  it('mudança de prova entre as duas RPC A não é aceita', async () => {
    const f = fixture(); f.setRpcHook(n => { if (n === 2) f.proof.parcelas[0].obrigacaoAtual = '111.00'; });
    // Cada envelope recebe um clone, evitando que o adapter reescreva a primeira prova.
    const rpc = async (name: string, args: Record<string, unknown>) => {
      const r = await f.rpc(name, args); return { ...r, data: r.data ? structuredClone(r.data) : null };
    };
    await expect(reader()({ ...f, rpc }, 41, selected, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls.map(c => c.args.p_contrato_id)).toEqual([1, 1]);
  });
  it('adapter que ignora seleção e devolve contrato externo é recusado, nunca filtrado tardiamente', async () => {
    const f = fixture();
    const from = (table: string) => {
      const q = f.from(table), eq = q.eq;
      if (table === 'contratos') q.eq = (k: string, v: unknown) => k === 'id' ? q : eq(k, v);
      return q;
    };
    await expect(reader()({ ...f, from }, 41, selected, TODAY)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpcCalls).toEqual([]);
  });
});
