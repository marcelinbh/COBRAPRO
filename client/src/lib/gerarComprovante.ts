import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { z } from 'zod';

export interface DadosComprovante {
  clienteNome: string;
  clienteCPF?: string;
  clienteTelefone?: string;
  contratoId: number;
  parcelaNumero: number;
  valorOriginal: number;
  juros: number;
  valorPago: number;
  dataPagamento: string;
  modalidade: string;
  proximoVencimento?: string;
  // Dados da empresa (das configurações)
  nomeEmpresa?: string;
  logoUrl?: string;
  enderecoEmpresa?: string;
  telefoneEmpresa?: string;
}

/** Codifica texto não confiável antes de interpolá-lo no HTML usado pelo PDF. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatarMoedaPdf(valor: number): string {
  const valorSeguro = Number.isFinite(valor) ? valor : 0;
  return valorSeguro.toFixed(2).replace('.', ',');
}

function formatarDataPdf(data: string | undefined): string {
  if (!data) return 'N/A';
  const parsed = new Date(data);
  return Number.isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleDateString('pt-BR');
}

/** Aceita apenas URL HTTPS em atributo src; evita javascript:, data: e URLs relativas ambíguas. */
export function normalizarLogoUrl(valor: string | undefined): string | null {
  if (!valor) return null;
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export async function gerarComprovanteHTML(dados: DadosComprovante): Promise<string> {
  const dataFormatada = formatarDataPdf(dados.dataPagamento);
  const proximaData = formatarDataPdf(dados.proximoVencimento);
  const nomeEmpresa = dados.nomeEmpresa || 'CobraPro';
  const logoUrl = normalizarLogoUrl(dados.logoUrl);

  const texto = {
    dataFormatada: escapeHtml(dataFormatada),
    proximaData: escapeHtml(proximaData),
    nomeEmpresa: escapeHtml(nomeEmpresa),
    enderecoEmpresa: escapeHtml(dados.enderecoEmpresa),
    telefoneEmpresa: escapeHtml(dados.telefoneEmpresa),
    clienteNome: escapeHtml(dados.clienteNome),
    clienteCPF: escapeHtml(dados.clienteCPF),
    clienteTelefone: escapeHtml(dados.clienteTelefone),
    modalidade: escapeHtml(dados.modalidade),
    logoUrl: logoUrl ? escapeHtml(logoUrl) : null,
  };

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: white;">
      <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px;">
        ${texto.logoUrl ? `<img src="${texto.logoUrl}" alt="Logo" style="max-height: 60px; max-width: 200px; margin-bottom: 10px; display: block; margin-left: auto; margin-right: auto;" />` : ''}
        <h1 style="margin: 0; color: #1a1a1a; font-size: 22px;">${texto.nomeEmpresa}</h1>
        <h2 style="margin: 5px 0; color: #333; font-size: 16px; font-weight: normal;">COMPROVANTE DE PAGAMENTO</h2>
        ${dados.enderecoEmpresa ? `<p style="margin: 3px 0; color: #666; font-size: 11px;">${texto.enderecoEmpresa}</p>` : ''}
        ${dados.telefoneEmpresa ? `<p style="margin: 3px 0; color: #666; font-size: 11px;">Tel: ${texto.telefoneEmpresa}</p>` : ''}
      </div>

      <div style="margin-bottom: 20px;">
        <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 10px;">DADOS DO PAGAMENTO</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr><td style="padding: 8px; width: 50%; border: 1px solid #eee;"><strong>Data:</strong></td><td style="padding: 8px; border: 1px solid #eee;">${texto.dataFormatada}</td></tr>
          <tr><td style="padding: 8px; width: 50%; border: 1px solid #eee;"><strong>Contrato:</strong></td><td style="padding: 8px; border: 1px solid #eee;">#${escapeHtml(dados.contratoId)}</td></tr>
          <tr><td style="padding: 8px; width: 50%; border: 1px solid #eee;"><strong>Parcela:</strong></td><td style="padding: 8px; border: 1px solid #eee;">${escapeHtml(dados.parcelaNumero)}</td></tr>
          <tr><td style="padding: 8px; width: 50%; border: 1px solid #eee;"><strong>Modalidade:</strong></td><td style="padding: 8px; border: 1px solid #eee;">${texto.modalidade}</td></tr>
        </table>
      </div>

      <div style="margin-bottom: 20px;">
        <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 10px;">DADOS DO CLIENTE</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr><td style="padding: 8px; width: 50%; border: 1px solid #eee;"><strong>Nome:</strong></td><td style="padding: 8px; border: 1px solid #eee;">${texto.clienteNome}</td></tr>
          ${dados.clienteCPF ? `<tr><td style="padding: 8px; border: 1px solid #eee;"><strong>CPF:</strong></td><td style="padding: 8px; border: 1px solid #eee;">${texto.clienteCPF}</td></tr>` : ''}
          ${dados.clienteTelefone ? `<tr><td style="padding: 8px; border: 1px solid #eee;"><strong>Telefone:</strong></td><td style="padding: 8px; border: 1px solid #eee;">${texto.clienteTelefone}</td></tr>` : ''}
        </table>
      </div>

      <div style="margin-bottom: 20px;">
        <h3 style="color: #333; border-bottom: 1px solid #ddd; padding-bottom: 10px;">VALORES</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr><td style="padding: 8px; width: 50%; border: 1px solid #eee;"><strong>Valor Original:</strong></td><td style="padding: 8px; border: 1px solid #eee; text-align: right;">R$ ${formatarMoedaPdf(dados.valorOriginal)}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #eee;"><strong>Juros:</strong></td><td style="padding: 8px; border: 1px solid #eee; text-align: right;">R$ ${formatarMoedaPdf(dados.juros)}</td></tr>
          <tr style="background-color: #f0f0f0;"><td style="padding: 8px; border: 1px solid #ddd;"><strong>Valor Pago:</strong></td><td style="padding: 8px; border: 1px solid #ddd; text-align: right; font-weight: bold; font-size: 14px;">R$ ${formatarMoedaPdf(dados.valorPago)}</td></tr>
        </table>
      </div>

      ${dados.proximoVencimento ? `<div style="margin-bottom: 20px; background-color: #f9f9f9; padding: 15px; border-left: 4px solid #4CAF50;"><strong>Próximo Vencimento:</strong> ${texto.proximaData}</div>` : ''}

      <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 11px; color: #999;">
        <p>Comprovante gerado automaticamente pelo sistema CobraPro</p>
        <p>Data e hora: ${escapeHtml(new Date().toLocaleString('pt-BR'))}</p>
      </div>
    </div>
  `;
}

export async function gerarComprovantePDF(dados: DadosComprovante, nomeArquivo?: string) {
  try {
    const container = document.createElement('div');
    container.innerHTML = await gerarComprovanteHTML(dados);
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    document.body.appendChild(container);

    const canvas = await html2canvas(container, { scale: 2, useCORS: true, logging: false });
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const imgData = canvas.toDataURL('image/png');
    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);

    const filename = nomeArquivo || `comprovante_${dados.contratoId}_${dados.parcelaNumero}.pdf`;
    pdf.save(filename);
    document.body.removeChild(container);
    return true;
  } catch (error) {
    console.error('Erro ao gerar comprovante:', error);
    return false;
  }
}

// Espelho puro do braço estrito comprovado do DTO79; sem import runtime server.
function dataCivilPdf79(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ano = Number(value.slice(0, 4)), mes = Number(value.slice(5, 7)), dia = Number(value.slice(8, 10));
  if (ano < 1 || ano > 9999 || mes < 1 || mes > 12 || dia < 1) return false;
  const bissexto = ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
  return dia <= [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1]!;
}
const idPdf79 = z.number().int().positive().max(2147483647);
const comprovadoSchemaPdf79 = z.object({
  version: z.literal('comprovante_recebimento_v1'), status: z.literal('comprovado'),
  familia: z.enum(['prospectivo', 'legado']), operationId: z.string().uuid(),
  contratoId: idPdf79, parcelaId: idPdf79, clienteId: idPdf79, ownerId: idPdf79,
  sessionScope: z.string().regex(/^[a-f0-9]{64}$/),
  valorRecebido: z.string().regex(/^(0|[1-9][0-9]{0,12})\.[0-9]{2}$/).refine(value => value !== '0.00'),
  dataPagamento: z.string().refine(dataCivilPdf79),
}).strict();
export type Comprovado79 = Readonly<z.infer<typeof comprovadoSchemaPdf79>>;

/** Somente a prova da operação: não adapta DadosComprovante nem completa campos. */
export async function gerarComprovanteRecebimentoHTML79(dados: Comprovado79): Promise<string> {
  const prova = Object.freeze(comprovadoSchemaPdf79.parse(dados));
  const [ano, mes, dia] = prova.dataPagamento.split('-');
  const linhas = [
    ['Família do recebimento', prova.familia], ['Operação', prova.operationId],
    ['Contrato (ID)', prova.contratoId], ['Parcela (ID)', prova.parcelaId], ['Cliente (ID)', prova.clienteId],
    ['Data civil do pagamento', `${dia}/${mes}/${ano}`],
    ['Valor recebido nesta operação', `R$ ${prova.valorRecebido.replace('.', ',')}`],
  ];
  return `<div style="font-family:Arial,sans-serif;width:600px;padding:24px;background:white;color:#222;box-sizing:border-box;">
    <h1 style="font-size:22px;">COMPROVANTE DE RECEBIMENTO</h1>
    <p style="font-size:12px;">Recebimento por operação conferida. Este documento não certifica a situação global do contrato.</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">${linhas.map(([rotulo, valor]) =>
      `<tr><th style="text-align:left;padding:10px;border:1px solid #ddd;">${escapeHtml(rotulo)}</th><td style="padding:10px;border:1px solid #ddd;overflow-wrap:anywhere;">${escapeHtml(valor)}</td></tr>`).join('')}</table>
    <footer style="margin-top:24px;font-size:11px;color:#666;">Sistema CobraPro · Data e hora de geração: ${escapeHtml(new Date().toLocaleString('pt-BR'))}</footer>
  </div>`;
}

/** O guard pertence à seleção/sessão do caller e é relido em todas as fronteiras. */
export async function gerarComprovanteRecebimentoPDF79(
  dados: Comprovado79, options: { vigente: () => boolean; nomeArquivo?: string },
): Promise<boolean> {
  let container: HTMLDivElement | null = null;
  try {
    const guard = options?.vigente;
    const vigente = () => { try { return typeof guard === 'function' && guard() === true; } catch { return false; } };
    if (!vigente()) return false;
    const prova = Object.freeze(comprovadoSchemaPdf79.parse(dados));
    // Também congela a escolha de nome antes dos awaits; nunca adota DTO adulterado.
    const nome = options.nomeArquivo;
    if (nome !== undefined && (typeof nome !== 'string' || !/^[A-Za-z0-9._-]{1,180}\.pdf$/i.test(nome))) return false;
    const filename = nome || `recebimento_${prova.familia}_${prova.contratoId}_${prova.parcelaId}_${prova.operationId}.pdf`;
    if (!vigente()) return false;
    const html = await gerarComprovanteRecebimentoHTML79(prova);
    if (!vigente()) return false;
    container = document.createElement('div');
    container.innerHTML = html;
    container.style.position = 'absolute'; container.style.left = '-9999px';
    document.body.appendChild(container);
    if (!vigente()) return false;
    const canvas = await html2canvas(container, { scale: 2, useCORS: false, logging: false });
    if (!vigente()) return false;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const image = canvas.toDataURL('image/png');
    if (!vigente()) return false;
    const width = 190, height = canvas.height * width / canvas.width;
    if (!Number.isFinite(height) || height <= 0) return false;
    pdf.addImage(image, 'PNG', 10, 10, width, height);
    // addImage pode executar código síncrono: o guard anterior não autoriza save.
    if (!vigente()) return false;
    pdf.save(filename);
    return vigente();
  } catch {
    return false;
  } finally {
    try { if (container?.parentNode) container.parentNode.removeChild(container); }
    catch { /* Somente o container próprio; nenhuma limpeza de storage. */ }
  }
}
