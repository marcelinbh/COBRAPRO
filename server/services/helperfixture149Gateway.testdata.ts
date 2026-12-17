import { vi } from 'vitest';
import type { Fonte145 } from './relatorios145Fontes';

/** SOMENTE TRANSPORTE SINTÉTICO RAM: ausência de referências34 é premissa da
 * fixture legada, não resultado de descoberta SQL. Nenhum valor, prova ou
 * cobertura147/148 é produzido ou corrigido aqui. */
export function delegacaoSintetica149(args: Record<string, unknown>) {
  return {
    versao: 'receipts149_v1', ownerId: args.p_user_id, generation: args.p_generation,
    contratos: (args.p_contrato_ids as number[]).map(contratoId => ({
      contratoId, rota: 'delegar148', coberturaEventos149: null, motivos: [],
    })),
    operacoes34: [],
  };
}

export function fonteRpcSintetica149(resposta: unknown | (() => unknown)) {
  const from = vi.fn((_table: string): never => { throw Error('SELECT/journal privado proibido na fixture RPC149 RAM.'); });
  const rpc = vi.fn(async (name: string, args: Record<string, unknown>, _options?: { get?: boolean }) => {
    if (name === 'rpc_relatorios_receipts149') return { data: delegacaoSintetica149(args), error: null };
    if (name !== 'rpc_relatorios_historico148') throw Error(`Writer/RPC não permitida: ${name}`);
    const raw = structuredClone(typeof resposta === 'function' ? resposta() : resposta) as Record<string, unknown>;
    return { data: { ...raw, versao: 'historico148_v1' }, error: null };
  });
  return { fonte: { from, rpc } as Fonte145, from, rpc };
}
