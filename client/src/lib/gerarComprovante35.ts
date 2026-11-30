import { comprovanteResultado35, type ComprovanteResultado35 } from '../../../shared/comprovantes35Ro';

export type Comprovado35 = Readonly<Extract<ComprovanteResultado35, { status: 'comprovado' }>>;
function escape35(value: string | number): string {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export function htmlComprovante35(dados: Comprovado35): string {
  const prova = comprovanteResultado35.parse(dados);
  if (prova.status !== 'comprovado') throw Error('Prova35 não confirmada');
  const [ano, mes, dia] = prova.dataPagamento.split('-');
  const linhas: [string, string | number][] = [
    ['Família', prova.familia], ['Journal da operação (UUID)', prova.journalOperationId],
    ['Contrato (ID)', prova.contratoId], ['Parcela (ID)', prova.parcelaId], ['Cliente (ID)', prova.clienteId],
    ['Transação de caixa (ID)', prova.transacaoCaixaId], ['Conta de caixa (ID)', prova.contaCaixaId],
    ['Modo do recebimento', prova.modo], ['Valor desta operação', `R$ ${prova.valorRecebido.replace('.', ',')}`],
    ['Data civil do pagamento', `${dia}/${mes}/${ano}`],
  ];
  return `<div style="font-family:Arial,sans-serif;width:600px;padding:24px;background:white;color:#222;box-sizing:border-box;">
    <h1 style="font-size:22px;">COMPROVANTE DE RECEBIMENTO35</h1>
    <p style="font-size:12px;">Prova da operação selecionada. Este documento não certifica quitação, saldo, juros ou situação global do contrato.</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">${linhas.map(([rotulo, valor]) =>
      `<tr><th style="text-align:left;padding:10px;border:1px solid #ddd;">${escape35(rotulo)}</th><td style="padding:10px;border:1px solid #ddd;overflow-wrap:anywhere;">${escape35(valor)}</td></tr>`).join('')}</table>
    <footer style="margin-top:24px;font-size:11px;color:#666;">CobraPro · Recebimento por operação, sem projeção financeira atual.</footer>
  </div>`;
}
/** Imports e raster são aguardados; somente o container próprio é removido no finally. */
export async function gerarComprovante35(dados: Comprovado35, options: { vigente: () => boolean }): Promise<boolean> {
  let container: HTMLDivElement | null = null;
  const guard = options?.vigente;
  const vigente = () => { try { return typeof guard === 'function' && guard() === true; } catch { return false; } };
  try {
    if (!vigente()) return false;
    const parsed = comprovanteResultado35.parse(dados);
    if (parsed.status !== 'comprovado') return false;
    const prova = Object.freeze(parsed);
    if (!vigente()) return false;
    const { default: jsPDF } = await import('jspdf');
    if (!vigente()) return false;
    const { default: html2canvas } = await import('html2canvas');
    if (!vigente()) return false;
    const html = htmlComprovante35(prova);
    if (!vigente()) return false; // Antes de qualquer DOM.
    container = document.createElement('div');
    if (!vigente()) return false;
    container.innerHTML = html;
    container.style.position = 'absolute'; container.style.left = '-9999px';
    if (!vigente()) return false;
    document.body.appendChild(container);
    if (!vigente()) return false;
    const canvas = await html2canvas(container, { scale: 2, useCORS: false, logging: false });
    if (!vigente()) return false;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    if (!vigente()) return false;
    const image = canvas.toDataURL('image/png');
    if (!vigente()) return false;
    const width = 190, height = canvas.height * width / canvas.width;
    if (!Number.isFinite(height) || height <= 0) return false;
    if (!vigente()) return false;
    pdf.addImage(image, 'PNG', 10, 10, width, height);
    if (!vigente()) return false; // addImage pode revogar sincronamente.
    const filename = `recebimento35_${prova.contratoId}_${prova.parcelaId}_${prova.journalOperationId}.pdf`;
    if (!vigente()) return false; // Imediatamente antes do save.
    pdf.save(filename);
    return vigente(); // Save pode revogar; caller não publica sucesso tardio.
  } catch { return false; }
  finally {
    try { if (container?.parentNode) container.parentNode.removeChild(container); }
    catch { /* Limpeza apenas do container próprio; sem storage/cache ou logs de DTO. */ }
  }
}
