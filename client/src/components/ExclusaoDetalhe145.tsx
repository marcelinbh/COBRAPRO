import { LOGO_OFICIAL129 } from '@/components/Workspace129';
import { dataExcl145, moedaExcl145, saldoParcelaExcl145, textoExcl145 } from '@/lib/excluidos145';
import type { Exclusao145 } from '../../../shared/emprestimosExcluidos145';

type Linha = Record<string, unknown>;
const principalFields = [['Contrato', 'id'], ['Situação anterior', 'status'], ['Modalidade', 'modalidade'], ['Capital', 'valor_principal'], ['Taxa', 'taxa_juros'], ['Parcelas', 'numero_parcelas'], ['Valor da parcela', 'valor_parcela'], ['Total contratado', 'total_contrato'], ['Início', 'data_inicio'], ['Criado em', 'createdAt']] as const;
const money = new Set(['valor_principal', 'valor_parcela', 'total_contrato']);
function cell(row: Linha, key: string) {
  const value = row[key];
  if (money.has(key)) return moedaExcl145(typeof value === 'number' ? value.toFixed(2) : value);
  if (key.startsWith('data_') || key === 'createdAt') return dataExcl145(value);
  return textoExcl145(value);
}
const dinheiro = (v: unknown) => moedaExcl145(typeof v === 'number' && Number.isFinite(v) ? v.toFixed(2) : v);
function linhasParcelas(exclusao: Exclusao145) {
  return exclusao.snapshot.parcelas.map(p => [textoExcl145(p.numero_parcela ?? p.numero), dataExcl145(p.data_vencimento), dinheiro(p.valor_original ?? p.valor), dinheiro(p.valor_pago), moedaExcl145(saldoParcelaExcl145(exclusao, p.id)), textoExcl145(p.status)]);
}
function linhasPagamentos(exclusao: Exclusao145) {
  return exclusao.snapshot.pagamentos.map(p => [textoExcl145(p.id), textoExcl145(p.parcela_id), dataExcl145(p.data_transacao), dataExcl145(p.createdAt), dinheiro(p.valor), textoExcl145(p.forma), textoExcl145(p.autor_nome)]);
}
async function carregarMarca145(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => { img.onload = null; img.onerror = null; reject(Error('Não foi possível carregar a marca para impressão.')); }, 12_000);
    img.onload = () => { clearTimeout(timer); img.onload = null; img.onerror = null; resolve(img); };
    img.onerror = () => { clearTimeout(timer); img.onload = null; img.onerror = null; reject(Error('Não foi possível carregar a marca para impressão.')); };
    img.src = LOGO_OFICIAL129;
  });
}
export async function imprimirExclusao145(exclusao: Exclusao145, vigente: () => boolean) {
  if (!vigente()) throw Error('A sessão mudou.');
  const [{ jsPDF }, { default: autoTable }, marca] = await Promise.all([import('jspdf'), import('jspdf-autotable'), carregarMarca145()]);
  if (!vigente()) throw Error('A sessão mudou.');
  const doc = new jsPDF();
  doc.addImage(marca, 'WEBP', 14, 8, 44, 24.55);
  doc.setFontSize(16); doc.text('Empréstimo excluído', 14, 42);
  doc.setFontSize(10); doc.text(`Contrato #${exclusao.contratoId} · Empresa #${exclusao.ownerId}`, 14, 49);
  doc.text(`Cliente: ${exclusao.snapshot.cliente.nome}`, 14, 56, { maxWidth: 180 });
  doc.text(`Exclusão: ${dataExcl145(exclusao.registradoEm)} · Autor: ${exclusao.autorNome || `#${exclusao.autorId}`}`, 14, 66, { maxWidth: 180 });
  let y = 75;
  function tabela(head: string[], body: string[][], title?: string) {
    if (title) { if (y > 260) { doc.addPage(); y = 18; } doc.setFontSize(12); doc.text(title, 14, y); y += 5; }
    autoTable(doc, { startY: y, head: [head], body, theme: 'striped', styles: { fontSize: 8, overflow: 'linebreak' }, headStyles: { fillColor: [25, 79, 57] }, margin: { left: 14, right: 14 } });
    y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY ?? y) + 12;
  }
  tabela(['Campo', 'Valor capturado'], principalFields.map(([title, key]) => [title, cell(exclusao.snapshot.contrato, key)]), 'Contrato no momento da exclusão');
  tabela(['Motivo'], [[exclusao.motivo]]);
  tabela(['Capital', 'Recebimentos retirados', 'Pagamentos', 'Obrigação retirada'], [[moedaExcl145(exclusao.impacto.capitalOriginal), moedaExcl145(exclusao.impacto.entradasRetiradas), String(exclusao.impacto.quantidadePagamentos), moedaExcl145(exclusao.impacto.saldoObrigacaoRetirado)]]);
  tabela(['Parcela', 'Vencimento', 'Valor', 'Pago', 'Saldo', 'Situação'], linhasParcelas(exclusao), 'Parcelas preservadas');
  tabela(['ID', 'Parcela', 'Data efetiva', 'Lançamento', 'Total', 'Forma', 'Autor'], linhasPagamentos(exclusao), 'Pagamentos retirados da operação');
  tabela(['Integridade e efeito'], [[`Cópia ${exclusao.id} · SHA-256 ${exclusao.snapshotHash}`], ['Os valores vinculados não compõem o Caixa nem os relatórios operacionais. Os registros originais e esta cópia permanecem preservados. Não representa devolução bancária.']]);
  if (!vigente()) throw Error('A sessão mudou.');
  doc.save(`CobraPro-emprestimo-excluido-${exclusao.contratoId}.pdf`);
}
function Tabela145({ head, rows }: { head: string[]; rows: string[][] }) {
  return <div className="max-w-full overflow-x-auto rounded-xl border border-border"><table className="w-full text-left text-sm"><thead className="bg-muted/60"><tr>{head.map(h => <th key={h} className="whitespace-nowrap p-3 font-medium">{h}</th>)}</tr></thead><tbody>{rows.length === 0 ? <tr><td colSpan={head.length} className="p-4 text-muted-foreground">Nenhum registro nesta cópia.</td></tr> : rows.map((row, i) => <tr key={i} className="border-t border-border">{row.map((v, j) => <td key={j} className="p-3 align-top tabular-nums">{v}</td>)}</tr>)}</tbody></table></div>;
}
export function ExclusaoDetalhe145({ exclusao, vigente }: { exclusao: Exclusao145; vigente: () => boolean }) {
  const i = exclusao.impacto;
  if (!vigente()) return null;
  return <article className="min-w-0 space-y-5" aria-labelledby="copia145-title">
    <header><p className="text-sm text-muted-foreground">Cópia no momento da exclusão</p><h2 id="copia145-title" className="text-xl font-semibold">Contrato #{exclusao.contratoId} · {exclusao.snapshot.cliente.nome}</h2></header>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['Capital original', moedaExcl145(i.capitalOriginal)], ['Entradas retiradas da operação', moedaExcl145(i.entradasRetiradas)], ['Pagamentos preservados', String(i.quantidadePagamentos)], ['Saldo de obrigação retirado', moedaExcl145(i.saldoObrigacaoRetirado)]].map(([label, value]) => <div key={label} className="rounded-xl border border-border bg-card p-4 text-card-foreground"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums">{value}</p></div>)}</div>
    <section className="rounded-xl bg-muted/40 p-4 text-sm space-y-2"><p><strong>Excluído em:</strong> {dataExcl145(exclusao.registradoEm)}</p><p><strong>Data efetiva:</strong> {dataExcl145(exclusao.dataEfetiva)}</p><p><strong>Autor:</strong> {exclusao.autorNome || `Titular #${exclusao.autorId}`}</p><p className="whitespace-pre-wrap break-words"><strong>Motivo:</strong> {exclusao.motivo}</p><p>Os valores vinculados não compõem o Caixa nem os relatórios operacionais. O registro original e esta cópia permanecem preservados. A exclusão não representa devolução bancária.</p></section>
    <details className="rounded-xl border border-border p-4" open><summary className="min-h-11 cursor-pointer font-medium">Contrato e cliente</summary><dl className="grid gap-3 pt-2 sm:grid-cols-2">{principalFields.map(([title, key]) => <div key={key}><dt className="text-sm text-muted-foreground">{title}</dt><dd className="break-words font-medium">{cell(exclusao.snapshot.contrato, key)}</dd></div>)}</dl></details>
    <section className="space-y-3"><h3 className="font-semibold">Parcelas preservadas</h3><Tabela145 head={['Parcela', 'Vencimento', 'Valor', 'Pago', 'Saldo', 'Situação']} rows={linhasParcelas(exclusao)} /></section>
    <section className="space-y-3"><h3 className="font-semibold">Pagamentos retirados da operação</h3><Tabela145 head={['ID', 'Parcela', 'Data efetiva', 'Lançamento', 'Total', 'Forma', 'Autor']} rows={linhasPagamentos(exclusao)} /><p className="text-xs text-muted-foreground">Componentes, forma e autor só aparecem quando registrados na origem. O total preservado não é uma estimativa de capital ou juros.</p></section>
    <details className="rounded-xl border border-border p-4"><summary className="min-h-11 cursor-pointer font-medium">Identificação da cópia</summary><p className="break-all text-xs">Evento {exclusao.id}<br />SHA-256 {exclusao.snapshotHash}</p></details>
  </article>;
}
