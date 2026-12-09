import { z } from 'zod';
import { date51, hash51, int32_51 } from './obrigacoes51';

const texto123 = z.string().max(20000);
const cadastral123 = texto123.min(1).refine(value => value === value.trim()).nullable();
// Apenas transporte: não arredonda, não calcula e não substitui erro por zero.
const numero123 = z.union([z.string().regex(/^-?\d+(?:\.\d+)?$/), z.number().finite()]);
export const sessaoDocumento123 = z.object({ ownerId: int32_51, sessionScope: hash51 }).strict();
export const documentoInput123 = z.object({ contratoId: int32_51, sessionScope: hash51 }).strict();
export const camposCredor123 = ['nomeEmpresa', 'documento', 'telefone', 'endereco', 'logoUrl', 'pixKey', 'tipoPix', 'nomeCobranca'] as const;
export const credorDocumento123 = z.object({
  nomeEmpresa: cadastral123, documento: cadastral123, telefone: cadastral123,
  endereco: cadastral123, logoUrl: cadastral123, pixKey: cadastral123,
  tipoPix: cadastral123, nomeCobranca: cadastral123,
}).strict();
export const documento123 = z.object({
  version: z.literal('contrato_documento123_v1'),
  ownerId: int32_51, sessionScope: hash51, contratoId: int32_51, clienteId: int32_51,
  contrato: z.object({
    id: int32_51, modalidade: texto123.min(1), status: texto123.min(1),
    valorPrincipal: numero123, taxaJuros: numero123, tipoTaxa: texto123.min(1),
    numeroParcelas: int32_51, valorParcela: numero123,
    dataInicio: date51, dataVencimentoPrimeira: date51,
    descricao: cadastral123, observacoes: cadastral123,
    multaAtraso: numero123.nullable(), jurosMoraDiario: numero123.nullable(),
  }).strict(),
  cliente: z.object({ nome: texto123.min(1), cpfCnpj: cadastral123, telefone: cadastral123, endereco: cadastral123 }).strict(),
  credor: credorDocumento123,
  // Base pública derivada do cliente Storage configurado, nunca de logoUrl.
  logoPublicBaseUrl: z.string().nullable(),
  camposCredorAusentes: z.array(z.enum(camposCredor123)),
  parcelas: z.array(z.object({
    id: int32_51, contratoId: int32_51, clienteId: int32_51,
    numeroParcela: int32_51, valorOriginal: numero123, valorPago: numero123.nullable(),
    dataVencimento: date51, dataPagamento: z.string().nullable(), status: texto123.min(1),
  }).strict()),
}).strict().superRefine((d, ctx) => {
  const ausentes = camposCredor123.filter(k => d.credor[k] === null);
  if (d.contrato.id !== d.contratoId || new Set(d.parcelas.map(p => p.id)).size !== d.parcelas.length ||
      d.parcelas.some(p => p.contratoId !== d.contratoId || p.clienteId !== d.clienteId) ||
      JSON.stringify(d.camposCredorAusentes) !== JSON.stringify(ausentes)) {
    ctx.addIssue({ code: 'custom', message: 'Documento sem vínculos/ausências confirmados.' });
  }
});
export type Documento123 = z.infer<typeof documento123>;
export type CredorDocumento123 = z.infer<typeof credorDocumento123>;

/** Sem I/O. URL exata de uploadLogo, mesmo bucket, base e owner; sem query/fragmento. */
export function logoPermitida123(raw: string | null, base: string | null, ownerId: number): string | null {
  try {
    int32_51.parse(ownerId);
    if (!raw || !base) return null;
    const url = new URL(raw), configured = new URL(base);
    if (url.protocol !== 'https:' || configured.protocol !== 'https:' ||
        url.username || url.password || configured.username || configured.password ||
        url.search || url.hash || configured.search || configured.hash ||
        url.origin !== configured.origin || !configured.pathname.endsWith('/storage/v1/object/public/logos/')) return null;
    const prefix = configured.pathname;
    if (!url.pathname.startsWith(prefix)) return null;
    const key = url.pathname.slice(prefix.length);
    return new RegExp(`^${ownerId}-logo-[0-9]+\\.(png|jpg|jpeg|webp)$`).test(key) ? url.href : null;
  } catch { return null; }
}
