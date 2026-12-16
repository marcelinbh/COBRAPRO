import { vi } from 'vitest';
import { type Fonte145, type ProvaEvento145 } from './relatorios145Fontes';
import { createHash } from 'node:crypto';
import type { CoberturaContrato147, Familia147, Historico147 } from './relatorios147Avaliacao';

/** Fixtures exclusivamente SINTÉTICAS em RAM. Não são testes SQL, não atestam
 * cobertura de produção e nunca inferem origem/cadeia a partir de um evento.
 * Cada cenário positivo deve declarar o universo e a ordem causal abaixo. */
export const OWNER_SINTETICO147 = 41;
export const GENERATION_SINTETICA147 = 3;
export const uuidSintetico147 = (n: number) => `${n.toString(16).padStart(8, '0')}-1111-4111-8111-111111111111`;

export function coberturaComprovadaSintetica147(
  contratoId: number,
  parcelaIds: number[],
  transacaoIds: number[],
  operacaoIdsEmOrdemCausal: string[],
  familia: Familia147 = 'prospectivo22',
): CoberturaContrato147 {
  return {
    ownerId: OWNER_SINTETICO147, generation: GENERATION_SINTETICA147, contratoId, familia,
    // Proveniência e cadeia são premissas EXPLÍCITAS desta fixture, não deduções.
    leituraIntegral: true, origemComprovada: true, cadeiaAteAtualComprovada: true,
    parcelaIds: [...parcelaIds], transacaoIds: [...transacaoIds],
    operacaoIds: [...operacaoIdsEmOrdemCausal], estado: 'comprovada', motivos: [],
  };
}

export function coberturaDesconhecidaSintetica147(contratoId: number): CoberturaContrato147 {
  return {
    ownerId: OWNER_SINTETICO147, generation: GENERATION_SINTETICA147, contratoId, familia: null,
    leituraIntegral: false, origemComprovada: false, cadeiaAteAtualComprovada: false,
    parcelaIds: [], transacaoIds: [], operacaoIds: [], estado: 'desconhecida',
    motivos: ['Origem e cadeia não comprovadas nesta fixture RAM.'],
  };
}

export function historicoSintetico147(provas: ProvaEvento145[], cobertura: CoberturaContrato147[]): NonNullable<Historico147> {
  return { ownerId: OWNER_SINTETICO147, generation: GENERATION_SINTETICA147, provas, cobertura, pendencias: [] };
}

export type OperacaoSintetica147 = {
  id: string; user_id: number; payload: Record<string, any>; resultado: Record<string, any>;
  auditoria: Record<string, any>; concluida_em: string; fonte: 'ciclo_operacoes'|'multimodal_operacoes';
  family: string|null; hash_payload: string; payload_canonico147: string;
};
export type EnvelopeSintetico147 = {
  versao: 'historico147_v1'; ownerId: number; generation: number;
  contratos: CoberturaContrato147[]; operacoes: OperacaoSintetica147[];
};

/** Selar após alterar o cenário preserva a coerência payload/resultado/hash e
 * permite testar uma divergência específica, sem mascará-la com outra falha. */
export function selarOperacaoSintetica147(op: OperacaoSintetica147): OperacaoSintetica147 {
  // Texto JSON explícito da fixture RAM; o consumidor não reproduz serialização PG.
  // O ensaio PG separado usa JSONB::text real, com espaçamento/ordem nativos.
  op.payload_canonico147 = JSON.stringify(op.payload);
  op.hash_payload = createHash('sha256').update(op.payload_canonico147, 'utf8').digest('hex');
  op.auditoria.payload = structuredClone(op.payload);
  op.auditoria.resultado = structuredClone(op.resultado);
  op.auditoria.hashPayload = op.hash_payload;
  return op;
}

export function operacaoSintetica147(extra: Partial<OperacaoSintetica147> = {}): OperacaoSintetica147 {
  const before = {
    id: 1, user_id: OWNER_SINTETICO147, contrato_id: 1, status: 'pendente',
    valor_pago: '0.00', saldo_residual: '0.00', valor_original: '10.00', valor_juros: '2.00',
    data_vencimento: '2026-12-15',
  };
  return selarOperacaoSintetica147({
    id: uuidSintetico147(1), user_id: OWNER_SINTETICO147,
    payload: { contratoId: 1, parcelaId: 1, contaCaixaId: 1, dataPagamento: '2026-12-15', valorRecebido: '10.00' },
    resultado: { transacaoCaixaId: '1', contratoId: 1, parcelaId: 1, contaCaixaId: 1,
      valorRecebido: '10.00', dataPagamento: '2026-12-15', status: 'paga' },
    concluida_em: '2026-12-15T12:00:00Z', fonte: 'ciclo_operacoes', family: null, hash_payload: '', payload_canonico147: '',
    auditoria: {
      cotacao: { contratoId: 1, parcelaId: 1, dataPagamento: '2026-12-15', vencimento: '2026-12-15', multa: '0.00', mora: '0.00' },
      antes: { contrato: { id: 1, user_id: OWNER_SINTETICO147 }, parcelas: [before] },
      depois: { parcelas: [{ ...before, status: 'paga', saldo_residual: '0.00', valor_pago: '10.00' }] },
    }, ...extra,
  });
}

export function envelopeSintetico147(contratos: CoberturaContrato147[], operacoes: OperacaoSintetica147[]): EnvelopeSintetico147 {
  return { versao: 'historico147_v1', ownerId: OWNER_SINTETICO147, generation: GENERATION_SINTETICA147, contratos, operacoes };
}

/** Uma única RPC permitida por leitura; ZERO SELECT e ZERO writers/fallbacks.
 * As chamadas devem ser verificadas pelo teste, inclusive quando o serviço
 * captura exceções: uma asserção dentro da RPC poderia ser engolida por seguro(). */
export function fonteRpcSintetica147(resposta: unknown | (() => unknown)) {
  const from = vi.fn((_table: string): never => { throw Error('SELECT/journal privado proibido na fixture RPC147 RAM.'); });
  const rpc = vi.fn(async (name: string, _args: Record<string, unknown>, _options?: { get?: boolean }) => {
    if (name !== 'rpc_relatorios_historico147') throw Error(`Writer/RPC não permitida: ${name}`);
    return { data: typeof resposta === 'function' ? resposta() : structuredClone(resposta), error: null };
  });
  return { fonte: { from, rpc } as Fonte145, from, rpc };
}
