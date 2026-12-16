import { vi } from 'vitest';
import type { Fonte145 } from './relatorios145Fontes';

/** Transporte SINTÉTICO RAM148 para testes delegados por lerProvas145.
 * Só a versão do envelope muda; dados/valores/asserts147 permanecem originais.
 * Testes diretos de lerHistorico147 continuam no helper147 intacto. */
export function fonteRpcSintetica148(resposta: unknown | (() => unknown)) {
  const from = vi.fn((_table: string): never => { throw Error('SELECT/journal privado proibido na fixture RPC148 RAM.'); });
  const rpc = vi.fn(async (name: string, _args: Record<string, unknown>, _options?: { get?: boolean }) => {
    if (name !== 'rpc_relatorios_historico148') throw Error(`Writer/RPC não permitida: ${name}`);
    const raw = structuredClone(typeof resposta === 'function' ? resposta() : resposta) as Record<string, unknown>;
    return { data: { ...raw, versao: 'historico148_v1' }, error: null };
  });
  return { fonte: { from, rpc } as Fonte145, from, rpc };
}
