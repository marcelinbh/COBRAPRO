import { TRPCError } from '@trpc/server';
import { camposCredor123, credorDocumento123, documento123, type CredorDocumento123 } from '../../shared/contratoDocumento123';
import { hash51, int32_51 } from '../../shared/obrigacoes51';
import { listarRegistrosEmprestimos } from './emprestimosLeitura';
import { listarParcelasEfetivas51 } from './parcelas51Leitura';
import type { FonteLeitura51 } from './obrigacoes51Leitura';
export { documentoInput123 } from '../../shared/contratoDocumento123';

export type FonteDocumento123 = FonteLeitura51 & {
  storage?: { from(bucket: string): { getPublicUrl(key: string): { data: { publicUrl: string } } } };
};
const aliases123 = {
  nomeEmpresa: ['nomeEmpresa', 'nome_empresa'], documento: ['cnpjEmpresa', 'cnpj_empresa'],
  telefone: ['telefoneEmpresa', 'telefone_empresa'], whatsapp: ['whatsappEmpresa', 'whatsapp_empresa'],
  endereco: ['enderecoEmpresa', 'endereco_empresa'], logoUrl: ['logoUrl', 'logo_url'],
  pixKey: ['pixKey', 'pix_key'], tipoPix: ['tipoPix', 'tipo_pix'], nomeCobranca: ['nomeCobranca', 'nome_cobranca'],
} as const;
export const configuracoesDocumento123 = Object.values(aliases123).flat();
const fail = (): never => { throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Dados do documento não confirmados para esta empresa.' }); };
function texto(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || value.length > 20000) return fail();
  return value.trim() || null;
}
export function comporCredor123(rows: readonly Record<string, unknown>[], ownerId: number): CredorDocumento123 {
  const map = new Map<string, string | null>();
  for (const row of rows) {
    if (row.user_id !== ownerId || typeof row.chave !== 'string' ||
        !configuracoesDocumento123.includes(row.chave as typeof configuracoesDocumento123[number]) || map.has(row.chave)) return fail();
    map.set(row.chave, texto(row.valor));
  }
  const get = (keys: readonly [string, string]) => map.has(keys[0]) ? map.get(keys[0])! : map.get(keys[1]) ?? null;
  return credorDocumento123.parse({
    nomeEmpresa: get(aliases123.nomeEmpresa), documento: get(aliases123.documento),
    telefone: get(aliases123.telefone) ?? get(aliases123.whatsapp), endereco: get(aliases123.endereco),
    logoUrl: get(aliases123.logoUrl), pixKey: get(aliases123.pixKey), tipoPix: get(aliases123.tipoPix),
    nomeCobranca: get(aliases123.nomeCobranca),
  });
}
function baseLogo(fonte: FonteDocumento123): string | null {
  // getPublicUrl é local ao SDK; nenhuma requisição a storage/terceiros no servidor.
  try {
    const configured = fonte.storage?.from('logos').getPublicUrl('documento123-base').data.publicUrl;
    if (!configured) return null;
    const url = new URL(configured);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
        !url.pathname.endsWith('/storage/v1/object/public/logos/documento123-base')) return null;
    return url.href.slice(0, -'documento123-base'.length);
  } catch { return null; }
}
export async function lerDocumento123(fonte: FonteDocumento123 | null, ownerId: number, contratoId: number, sessionScope: string) {
  int32_51.parse(ownerId); int32_51.parse(contratoId); hash51.parse(sessionScope);
  if (!fonte) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Fonte do documento indisponível.' });
  const read = (query: () => any) => listarRegistrosEmprestimos(query, ownerId);
  const collectors = await read(() => fonte.from('koletores').select('id, user_id, perfil, ativo', { count: 'exact' }).eq('user_id', ownerId).eq('ativo', true).order('id'));
  if (collectors.length > 1 || collectors.some(c => c.ativo !== true || !['koletor', 'admin', 'gerente'].includes(c.perfil))) return fail();
  const collectorId = collectors[0]?.perfil === 'koletor' ? collectors[0].id : null;
  const contracts = await read(() => {
    let q = fonte.from('contratos').select('id, user_id, cliente_id, koletor_id, modalidade, status, valor_principal, taxa_juros, tipo_taxa, numero_parcelas, valor_parcela, data_inicio, data_vencimento_primeira, descricao, observacoes, multa_atraso, juros_mora_diario', { count: 'exact' })
      .eq('user_id', ownerId).eq('id', contratoId).order('id');
    if (collectorId !== null) q = q.eq('koletor_id', collectorId);
    return q;
  });
  if (contracts.length === 0) throw new TRPCError({ code: 'NOT_FOUND', message: 'Contrato não encontrado nesta empresa.' });
  if (contracts.length !== 1) return fail();
  const c = contracts[0];
  if (c.id !== contratoId || !int32_51.safeParse(c.cliente_id).success || (collectorId !== null && c.koletor_id !== collectorId)) return fail();
  const customers = await read(() => fonte.from('clientes').select('id, user_id, nome, cpf_cnpj, telefone, endereco, numero, complemento, bairro, cidade, estado, cep', { count: 'exact' })
    .eq('user_id', ownerId).eq('id', c.cliente_id).order('id'));
  if (customers.length !== 1 || customers[0].id !== c.cliente_id) return fail();
  const cliente = customers[0];
  const endereco = ['endereco', 'numero', 'complemento', 'bairro', 'cidade', 'estado', 'cep'].map(k => texto(cliente[k])).filter(Boolean).join(', ') || null;
  // Preserva projeções, filtro operacional e valores financeiros51 existentes.
  const parcelas = await listarParcelasEfetivas51(fonte, ownerId, { contratoId });
  if (parcelas.some(p => p.contratoId !== contratoId || p.clienteId !== c.cliente_id)) return fail();
  // O leitor51 retorna [] quando o pai deixa de ser visível. Não confundir esse
  // caso com ausência operacional confirmada (por exemplo, arquivo integral).
  const review = await read(() => {
    let q = fonte.from('contratos').select('id, user_id, cliente_id, koletor_id', { count: 'exact' })
      .eq('user_id', ownerId).eq('id', contratoId).order('id');
    if (collectorId !== null) q = q.eq('koletor_id', collectorId);
    return q;
  });
  if (review.length !== 1 || review[0].id !== contratoId || review[0].cliente_id !== c.cliente_id ||
      review[0].koletor_id !== c.koletor_id) return fail();
  const rows = await read(() => fonte.from('configuracoes').select('user_id,chave,valor', { count: 'exact' })
    .eq('user_id', ownerId).in('chave', configuracoesDocumento123).order('chave'));
  const credor = comporCredor123(rows, ownerId);
  try {
    return documento123.parse({
      version: 'contrato_documento123_v1', ownerId, sessionScope, contratoId, clienteId: c.cliente_id,
      contrato: { id: c.id, modalidade: c.modalidade, status: c.status, valorPrincipal: c.valor_principal,
        taxaJuros: c.taxa_juros, tipoTaxa: c.tipo_taxa, numeroParcelas: c.numero_parcelas, valorParcela: c.valor_parcela,
        dataInicio: c.data_inicio, dataVencimentoPrimeira: c.data_vencimento_primeira,
        descricao: texto(c.descricao), observacoes: texto(c.observacoes), multaAtraso: c.multa_atraso, jurosMoraDiario: c.juros_mora_diario },
      cliente: { nome: texto(cliente.nome), cpfCnpj: texto(cliente.cpf_cnpj), telefone: texto(cliente.telefone), endereco },
      credor, logoPublicBaseUrl: baseLogo(fonte), camposCredorAusentes: camposCredor123.filter(k => credor[k] === null),
      parcelas: parcelas.map(p => ({ id: p.id, contratoId: p.contratoId, clienteId: p.clienteId, numeroParcela: p.numeroParcela,
        valorOriginal: p.valorOriginal, valorPago: p.valorPago, dataVencimento: p.dataVencimento, dataPagamento: p.dataPagamento, status: p.status })),
    });
  } catch { return fail(); }
}
