import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { int32_51 } from '../../shared/obrigacoes51';

export type Item78 = {
  id: number;
  tipo: string;
  descricao: string;
  valorAnterior: string | null;
  valorNovo: string | null;
  createdAt: string;
};

/** Superfície estrutural de leitura: não importa SDK, DB ou métodos escritores. */
export type ConsultaHistorico78 = Readonly<{
  eq: (coluna: 'id' | 'user_id' | 'contrato_id', valor: number) => ConsultaHistorico78;
  order: (coluna: 'created_at' | 'id', opcoes: Readonly<{ ascending: boolean }>) => ConsultaHistorico78;
  limit: (quantidade: number) => ConsultaHistorico78;
}> & PromiseLike<unknown>;

export type FonteHistorico78 = Readonly<{
  from: (tabela: 'contratos' | 'contrato_historico') => Readonly<{
    select: (colunas: string) => ConsultaHistorico78;
  }>;
}>;

const pais78 = z.array(z.object({ id: int32_51, user_id: int32_51 }).strict()).max(1);
const linhas78 = z.array(z.object({
  id: int32_51,
  user_id: z.string(),
  contrato_id: int32_51,
  tipo: z.string(),
  descricao: z.string(),
  valor_anterior: z.string().nullable(),
  valor_novo: z.string().nullable(),
  created_at: z.string(),
}).strict()).max(100);

function falhaLeitura78(): TRPCError {
  return new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Não foi possível consultar os registros de alterações. Tente novamente.',
  });
}

function exigirFonte78(fonte: FonteHistorico78 | null | undefined): FonteHistorico78 {
  try {
    if (fonte !== null && typeof fonte === 'object' && typeof fonte.from === 'function') return fonte;
  } catch {
    // A própria aquisição da superfície de leitura pode falhar; não expor sua causa.
  }
  throw falhaLeitura78();
}

/** O envelope deve afirmar sucesso; ausência/error/status contraditório nunca é vazio. */
async function consultar78(consultar: () => PromiseLike<unknown>): Promise<unknown[]> {
  try {
    const resposta = await consultar();
    if (resposta !== null && typeof resposta === 'object' && !Array.isArray(resposta)) {
      const envelope = resposta as Record<string, unknown>;
      const possui = (campo: string) => Object.prototype.hasOwnProperty.call(envelope, campo);
      if (possui('data') && possui('error') && possui('status')
        && envelope.error === null
        && typeof envelope.status === 'number' && Number.isInteger(envelope.status)
        && envelope.status >= 200 && envelope.status < 300
        && Array.isArray(envelope.data)) {
        return envelope.data;
      }
    }
  } catch {
    // Inclui throw/reject do builder e transporte, sem anexar erro bruto ou causa.
  }
  throw falhaLeitura78();
}

function validar78<T>(schema: z.ZodType<T>, dados: unknown): T {
  try {
    const resultado = schema.safeParse(dados);
    if (resultado.success) return resultado.data;
  } catch {
    // Objetos malformados não devem escapar pela validação com mensagens da fonte.
  }
  throw falhaLeitura78();
}

/** Registros legados, sem reconstrução de operações ou interpretação dos valores. */
export async function lerContratoHistorico78(
  fonte: FonteHistorico78 | null | undefined,
  ownerId: number,
  contratoId: number,
): Promise<Item78[]> {
  if (!int32_51.safeParse(ownerId).success || !int32_51.safeParse(contratoId).success) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Identificação inválida para consultar os registros de alterações.' });
  }
  const leitura = exigirFonte78(fonte);
  const pais = validar78(pais78, await consultar78(() => leitura.from('contratos')
    .select('id,user_id')
    .eq('id', contratoId)
    .eq('user_id', ownerId)
    .limit(1)));

  if (pais.length === 0) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'Contrato não encontrado para esta empresa.' });
  }
  if (pais[0].id !== contratoId || pais[0].user_id !== ownerId) {
    throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Não foi possível confirmar o vínculo do contrato para esta leitura.' });
  }

  const linhas = validar78(linhas78, await consultar78(() => leitura.from('contrato_historico')
    .select('id,user_id,contrato_id,tipo,descricao,valor_anterior::text,valor_novo::text,created_at')
    .eq('contrato_id', contratoId)
    .eq('user_id', ownerId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(100)));

  const ids = new Set<number>();
  for (const linha of linhas) {
    if (linha.user_id !== String(ownerId) || linha.contrato_id !== contratoId || ids.has(linha.id)) {
      throw falhaLeitura78();
    }
    ids.add(linha.id);
  }
  return linhas.map(linha => ({
    id: linha.id,
    tipo: linha.tipo,
    descricao: linha.descricao,
    valorAnterior: linha.valor_anterior,
    valorNovo: linha.valor_novo,
    createdAt: linha.created_at,
  }));
}
