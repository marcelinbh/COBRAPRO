import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';
import { listarRegistrosEmprestimos, falhaLeituraEmprestimos, falhaVinculoEmprestimos } from './services/emprestimosLeitura';
import { lerProjecaoVinculada51, lerCobrancaExigivel51 } from './services/obrigacoes51Leitura';
import { apresentarEmprestimo } from './services/emprestimosApresentacao';
import { lerCotacoesApresentacaoMulta } from './services/multaManualApresentacao';
import { dataHojeBrasilia, adicionarDiasData } from './services/businessDate';
import { DIAS_LEMBRETE, referenciaVigente, lerChavePagamento, obterProvaPagamento, chavePagamento } from './services/notificacoes.operational.safe';
import { source51Test, projection51Test } from './services/projection51TestSource';
import { prepararContratosOperacionais145 } from './services/emprestimosListaSegura';
import { lerMarcadoresExclusoes145 } from './services/emprestimosExcluidos145';
import { DATA_GENERATION_KEY131 } from '../shared/dataGeneration131';
// Só transporte: prova51/pagamento e todas as consultas de negócio continuam
// na fixture original. Leitores131/145 e helper de retirada executam fonte real.
function withControls145<T extends { from: (table: string) => any; rpc: (...args: any[]) => any }>(source: T) {
  const originalFrom = source.from.bind(source), originalRpc = source.rpc.bind(source);
  const configs = [{ user_id: null, chave: DATA_GENERATION_KEY131, valor: JSON.stringify({ generation: 8, maintenance: false }) }];
  const generationRead = vi.fn(async (filters: [string, unknown][]) => ({ data: configs
    .filter(r => filters.every(([k, v]) => r[k as keyof typeof r] === v)).slice(0, 2).map(r => ({ valor: r.valor })), error: null, status: 200 }));
  const markersRpc = vi.fn(async (name: string, args: Record<string, unknown>) => {
    expect(name).toBe('rpc_marcadores_emprestimos_excluidos145');
    expect(args).toEqual({ p_user_id: 41, p_generation: 8, p_after: 0, p_limite: 500, p_corte: null, p_contrato_ids: null });
    return { data: { ownerId: 41, generation: 8, corte: '2026-11-26T12:00:00Z', total: 0, itens: [], nextAfter: null }, error: null, status: 200 };
  });
  return { ...source, configs, generationRead, markersRpc,
    from: (table: string) => {
      const q = originalFrom(table);
      if (table !== 'configuracoes') return q;
      const select = q.select.bind(q);
      q.select = (fields: string, ...args: unknown[]) => {
        if (fields !== 'valor') return select(fields, ...args);
        const filters: [string, unknown][] = [];
        const generationQuery = {
          eq: (k: string, v: unknown) => { filters.push([k, v]); return generationQuery; },
          is: (k: string, v: unknown) => { filters.push([k, v]); return generationQuery; },
          limit: async (n: number) => { expect(n).toBe(2); expect(filters).toEqual([['chave', DATA_GENERATION_KEY131], ['user_id', null]]); return generationRead(filters); },
        }; return generationQuery;
      }; return q;
    },
    rpc: async (name: string, args: Record<string, unknown>) => name === 'rpc_marcadores_emprestimos_excluidos145'
      ? markersRpc(name, args) : originalRpc(name, args),
  };
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function parse(file: string) { return ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS); }
/** Executa somente a função extraída da fonte INTEGRADA, não uma cópia/manual
 * nem uma asserção textual. Nenhum import da fonte é avaliado. */
function compile(node: ts.Node, source: ts.SourceFile, deps: Record<string, unknown>) {
  const js = ts.transpileModule(`const extracted = (${node.getText(source)});`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  return new Function(...Object.keys(deps), `${js}; return extracted;`)(...Object.values(deps));
}
function queryHandler(router: string, name: string, deps: Record<string, unknown>) {
  const source = parse('server/routers.ts'); let init: ts.Expression | undefined;
  function visit(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === router && node.initializer && ts.isCallExpression(node.initializer)) {
      const object = node.initializer.arguments[0];
      if (object && ts.isObjectLiteralExpression(object)) {
        const property = object.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText(source) === name);
        if (property && ts.isPropertyAssignment(property)) init = property.initializer;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (!init || !ts.isCallExpression(init) || !init.arguments[0] || !ts.isArrowFunction(init.arguments[0])) throw new Error('Handler real não encontrado');
  return compile(init.arguments[0], source, deps);
}
function notificationHandler(name: string, deps: Record<string, unknown>) {
  const source = parse('server/services/notificacoesAutomaticas.ts');
  const fn = source.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
  if (!fn || !ts.isFunctionDeclaration(fn)) throw new Error('Função real não encontrada');
  // Retira apenas o modificador export; declaração é preservada integralmente.
  const node = ts.factory.updateFunctionDeclaration(fn, fn.modifiers?.filter(m => m.kind !== ts.SyntaxKind.ExportKeyword), fn.asteriskToken, fn.name, fn.typeParameters, fn.parameters, fn.type, fn.body);
  const text = ts.createPrinter().printNode(ts.EmitHint.Unspecified, node, source);
  const js = ts.transpileModule(`${text}; const extracted = ${name};`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  const bindings = name === 'parcelaRetiradaOperacional145' ? deps : { ...deps,
    parcelaRetiradaOperacional145: notificationHandler('parcelaRetiradaOperacional145', { listarRegistrosEmprestimos, lerMarcadoresExclusoes145 }) };
  return new Function(...Object.keys(bindings), `${js};return extracted;`)(...Object.values(bindings));
}
function readDeps(f: ReturnType<typeof source51Test>) { return { getSupabaseClientAsync: async () => withControls145(f), prepararContratosOperacionais145, listarRegistrosEmprestimos, falhaLeituraEmprestimos, falhaVinculoEmprestimos, lerProjecaoVinculada51, apresentarEmprestimo, lerCotacoesApresentacaoMulta, dataHojeBrasilia: () => '2026-11-26' }; }
describe('Handlers reais51 extraídos por AST e dependências inertes', () => {
  it('obterDetalhes projeta cancelamento sem perder o pago nem zerar capital', async () => {
    const p = projection51Test(); p.statusObrigacao = 'encerrado_por_cancelamento'; p.parcelas[0].statusObrigacao = 'cancelada'; p.parcelas[0].obrigacaoAtual = '0.00';
    const f = source51Test(p); f.tables.parcelas[0].valor_pago = '30.00';
    const handler = queryHandler('contratosRouter', 'obterDetalhes', readDeps(f));
    const result = await handler({ ctx: { user: { id: 41 } }, input: { id: 1 } });
    expect(result).toMatchObject({ status: 'encerrado_por_cancelamento', statusFinanceiroOriginal: 'ativo', valorPrincipal: '100.00', totalPago: 30, totalReceber: 0, obrigacaoAtual: '0.00' });
    expect(result.todasParcelas[0]).toMatchObject({ status: 'cancelada', statusFinanceiroOriginal: 'pendente', valor_pago: '30.00' });
  });
  it('listComParcelas filtra status efetivo e arquivo depois de provas completas', async () => {
    const p = projection51Test(); p.statusObrigacao = 'encerrado_por_cancelamento'; p.arquivado = true; p.parcelas[0] = { ...p.parcelas[0], statusObrigacao: 'cancelada', obrigacaoAtual: '0.00', arquivada: true };
    const f = source51Test(p), handler = queryHandler('contratosRouter', 'listComParcelas', readDeps(f));
    const ctx = { user: { id: 41 } };
    expect(await handler({ ctx, input: { arquivo: 'operacional' } })).toEqual([]);
    expect(await handler({ ctx, input: { arquivo: 'historico', status: 'encerrado_por_cancelamento' } })).toHaveLength(1);
    expect(f.calls.filter(c => c.table === 'contratos').every(c => c.filters.every(([k]) => k !== 'status'))).toBe(true);
  });
  it('enfileiramento real rejeita cobrança renunciada antes de qualquer upsert', async () => {
    const p = projection51Test(); p.statusObrigacao = 'encerrado_por_cancelamento'; p.parcelas[0].statusObrigacao = 'cancelada'; p.parcelas[0].obrigacaoAtual = '0.00';
    const f = source51Test(p);
    const handler = notificationHandler('enfileirarMensagemWhatsApp', { getSupabaseClientAsync: async () => withControls145(f), normalizarTelefoneWhatsApp: (v: string) => v, DIAS_LEMBRETE, lerCobrancaExigivel51, lerChavePagamento, obterProvaPagamento });
    expect(await handler({ userId: 41, tipo: 'no_vencimento', telefone: '5531999999999', mensagem: 'fixture', chaveDeduplicacao: 'fixture', dataReferencia: '2026-11-26', parcelaId: 3, clienteId: 2 })).toEqual({ criada: false, chave: 'fixture' });
    expect(f.calls.some(c => c.table === 'whatsapp_outbox')).toBe(false);
  });
  it('confirmação real já provada ignora estado atual51 cancelado/indisponível', async () => {
    const f = source51Test(), rpc = vi.fn(async (name: string) => {
      if (name !== 'legados_prova_pagamento') throw new Error('Estado51 não deve bloquear evidência');
      return { data: { parcelaId: 3, contratoId: 1, clienteId: 2, valor: '30.00', dataPagamento: '2026-11-26' }, error: null };
    });
    const handler = notificationHandler('enfileirarMensagemWhatsApp', { getSupabaseClientAsync: async () => withControls145({ ...f, rpc }), normalizarTelefoneWhatsApp: (v: string) => v, DIAS_LEMBRETE, lerCobrancaExigivel51, lerChavePagamento, obterProvaPagamento });
    const op = '11111111-1111-4111-8111-111111111111';
    await handler({ userId: 41, tipo: 'confirmacao_pagamento', telefone: '5531999999999', mensagem: 'fixture', chaveDeduplicacao: chavePagamento(41, 'legados_operacoes', op), dataReferencia: '2026-11-26', parcelaId: 3, clienteId: 2 }, true);
    expect(rpc).toHaveBeenCalledTimes(1); expect(rpc.mock.calls[0][0]).toBe('legados_prova_pagamento');
  });
  it('pré-envio real reconfirma exigibilidade51; confirmação de pagamento segue evidência', async () => {
    const p = projection51Test(); p.statusObrigacao = 'encerrado_por_cancelamento'; p.parcelas[0].statusObrigacao = 'cancelada'; p.parcelas[0].obrigacaoAtual = '0.00';
    const f = source51Test(p), original = f.from;
    const db = withControls145({ ...f, from(table: string) {
      const q = original(table);
      const one = table === 'configuracoes' ? { user_id: 41, valor: 'true' }
        : table === 'notificacoes_automaticas' ? { user_id: 41, ativo: true }
        : table === 'parcelas' ? f.tables.parcelas[0]
        : table === 'contratos' ? f.tables.contratos[0] : f.tables.clientes[0];
      // Fluent methods return q; attach the terminal operation to q itself.
      return Object.assign(q, { maybeSingle: async () => ({ data: one, error: null }) });
    } });
    const handler = notificationHandler('motivoItemObsoleto', { DIAS_LEMBRETE, referenciaVigente, adicionarDiasData, lerCobrancaExigivel51, lerChavePagamento, obterProvaPagamento, normalizarTelefoneWhatsApp: (v: string) => v, ownerValido: (v: { user_id: number } | null, owner?: number) => Boolean(v && v.user_id > 0 && (owner === undefined || v.user_id === owner)) });
    const item = { user_id: 41, tipo: 'no_vencimento', parcela_id: 3, cliente_id: 2, data_referencia: '2026-11-26', telefone: '5531999999999' };
    expect(await handler(db, item, new Date('2026-11-26T12:00:00Z'))).toBe('OBRIGACAO51_NAO_EXIGIVEL');
    const op = '11111111-1111-4111-8111-111111111111';
    const confirmed = withControls145({ ...db, rpc: async (name: string) => { if (name !== 'legados_prova_pagamento') throw new Error('51 desnecessário'); return { data: { parcelaId: 3, contratoId: 1, clienteId: 2, valor: '30.00', dataPagamento: '2026-11-26' }, error: null }; } });
    expect(await handler(confirmed, { ...item, tipo: 'confirmacao_pagamento', chave_deduplicacao: chavePagamento(41, 'legados_operacoes', op) }, new Date('2026-11-26T12:00:00Z'))).toBeNull();
  });
});

describe('Bindings AST adjacentes145: helper real e transporte sem exclusões', () => {
  it('obterDetalhes executa gate real145 duas vezes sem suprimir a dupla prova51', async () => {
    const source = source51Test(), f = withControls145(source);
    const handler = queryHandler('contratosRouter', 'obterDetalhes', { ...readDeps(source), getSupabaseClientAsync: async () => f });
    const result = await handler({ ctx: { user: { id: 41 } }, input: { id: 1 } });
    expect(result).toMatchObject({ valorPrincipal: '100.00', totalPago: 0, totalReceber: 110 });
    expect(f.generationRead).toHaveBeenCalledTimes(2);
    expect(f.markersRpc).toHaveBeenCalledTimes(2);
    expect(source.rpcCalls.map(c => c.name)).toEqual(['rpc_estado_obrigacoes51', 'rpc_estado_obrigacoes51']);
  });

  it.each(['ownerPrivado', 'maintenance'])('gate AST real com geração %s não chega a dinheiro/prova51', async mode => {
    const source = source51Test(), f = withControls145(source);
    if (mode === 'ownerPrivado') Object.assign(f.configs[0], { user_id: 41 });
    else f.configs[0].valor = JSON.stringify({ generation: 8, maintenance: true });
    const handler = queryHandler('contratosRouter', 'obterDetalhes', { ...readDeps(source), getSupabaseClientAsync: async () => f });
    await expect(handler({ ctx: { user: { id: 41 } }, input: { id: 1 } })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.markersRpc).not.toHaveBeenCalled();
    expect(source.rpcCalls).toEqual([]);
    expect(source.calls.filter(c => /valor_principal|valor_original|nome/.test(c.fields))).toEqual([]);
  });

  it.each(['inicial', 'final'])('confirmação com prova permanece bloqueada se controle145 %s indisponível; nenhum upsert', async phase => {
    const source = source51Test(), proof = vi.fn(async (name: string) => {
      expect(name).toBe('legados_prova_pagamento');
      return { data: { parcelaId: 3, contratoId: 1, clienteId: 2, valor: '30.00', dataPagamento: '2026-11-26' }, error: null };
    });
    const f = withControls145({ ...source, rpc: proof });
    const unavailable = { data: null, error: null, status: 503 };
    if (phase === 'inicial') f.markersRpc.mockResolvedValueOnce(unavailable as any);
    else f.markersRpc.mockImplementationOnce(f.markersRpc.getMockImplementation()!).mockResolvedValueOnce(unavailable as any);
    const handler = notificationHandler('enfileirarMensagemWhatsApp', { getSupabaseClientAsync: async () => f,
      normalizarTelefoneWhatsApp: (v: string) => v, DIAS_LEMBRETE, lerCobrancaExigivel51, lerChavePagamento, obterProvaPagamento });
    const key = chavePagamento(41, 'legados_operacoes', '11111111-1111-4111-8111-111111111111');
    await expect(handler({ userId: 41, tipo: 'confirmacao_pagamento', telefone: '5531999999999', mensagem: 'fixture',
      chaveDeduplicacao: key, dataReferencia: '2026-11-26', parcelaId: 3, clienteId: 2 }, true)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(proof).toHaveBeenCalledTimes(phase === 'inicial' ? 0 : 1);
    expect(f.markersRpc).toHaveBeenCalledTimes(phase === 'inicial' ? 1 : 2);
    expect(source.calls.some(c => c.table === 'whatsapp_outbox')).toBe(false);
  });
});
