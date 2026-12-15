// Ownership143: agenda — apresentação local; não autoriza envio ou recebimento.
import { dataVencimentoCivil } from '../../../shared/finance';
import { statusCalendarioParcela } from '../../../shared/parcelasCalendar';
import { arquivada51, parcelaAberta51, statusParcela51, type LinhaApresentacao51 } from './obrigacoes51Apresentacao';

export type EstadoTriagemAgenda143 = 'hoje' | 'atrasadas' | 'proximas';
export type LinhaTriagemAgenda143 = LinhaApresentacao51 & { dataVencimento?: unknown };
export type ContagensTriagemAgenda143 = Record<EstadoTriagemAgenda143 | 'pagas' | 'parciais' | 'canceladas' | 'transferidas' | 'outras' | 'arquivadas' | 'total', number>;
export type ResumoTriagemAgenda143 =
  | { estado: 'aguardando' | 'erro' | 'bloqueado' }
  | { estado: 'pronto'; parcial: boolean; contagens: ContagensTriagemAgenda143; dias: Record<EstadoTriagemAgenda143, string | null> };

/** Recebe APENAS o recorte B já filtrado pela agenda (arquivo AND cobrador AND
 * período AND dia selecionado). Não filtra contratos A, não consulta outra fila,
 * não muda status persistido e não transforma referência em cotação. */
export function resumirTriagemAgenda143(rows: readonly LinhaTriagemAgenda143[], contexto: {
  pronta: boolean; carregando: boolean; erro: boolean; filtroBloqueado: boolean; parcial: boolean; hoje: string;
}): ResumoTriagemAgenda143 {
  // Nunca divulgar contagens de dados anteriores sob máscara de leitura.
  if (contexto.erro) return { estado: 'erro' };
  if (!contexto.pronta || contexto.carregando) return { estado: 'aguardando' };
  if (contexto.filtroBloqueado) return { estado: 'bloqueado' };
  const contagens: ContagensTriagemAgenda143 = {
    hoje: 0, atrasadas: 0, proximas: 0, pagas: 0, parciais: 0, canceladas: 0,
    transferidas: 0, outras: 0, arquivadas: 0, total: rows.length,
  };
  const dias: Record<EstadoTriagemAgenda143, string | null> = { hoje: null, atrasadas: null, proximas: null };
  for (const row of rows) {
    if (arquivada51(row)) contagens.arquivadas++;
    let vencimento: string | null = null;
    try {
      if (typeof row.dataVencimento === 'string' || row.dataVencimento instanceof Date)
        vencimento = dataVencimentoCivil(row.dataVencimento);
    } catch { /* Sem dia inventado. */ }
    const status = vencimento === null ? statusParcela51(row)
      : statusCalendarioParcela(statusParcela51(row), vencimento, contexto.hoje);
    const estado: EstadoTriagemAgenda143 | null = parcelaAberta51(row) && vencimento !== null
      ? status === 'vencendo_hoje' ? 'hoje' : status === 'atrasada' ? 'atrasadas' : status === 'pendente' ? 'proximas' : null
      : null;
    if (estado !== null) {
      contagens[estado]++;
      if (dias[estado] === null || vencimento! < dias[estado]!) dias[estado] = vencimento;
    } else if (status === 'paga' || status === 'pago') contagens.pagas++;
    else if (status === 'parcial') contagens.parciais++;
    else if (status === 'cancelada') contagens.canceladas++;
    else if (status === 'renovada') contagens.transferidas++;
    else contagens.outras++;
  }
  return { estado: 'pronto', parcial: contexto.parcial, contagens, dias };
}

export function rotulosTriagemAgenda143(idioma?: string) {
  return idioma?.toLowerCase().startsWith('es') ? {
    titulo: 'Triaje de la agenda', recorte: 'Recorte visible', mensal: 'Mes', semanal: 'Semana', dia: 'Día',
    operacional: 'Operativas', historico: 'Histórico', todos: 'Todos', cobrador: 'Filtro de cobrador',
    hoje: 'Vencen hoy', atrasadas: 'Vencidas', proximas: 'Próximas',
    pagas: 'Pagadas', parciais: 'Parciales', canceladas: 'Canceladas', transferidas: 'Capital transferido', outras: 'Otros estados', arquivadas: 'Archivadas (atributo separado)',
    somenteB: 'Solo cuotas B comprobadas en este recorte; no es un total global.',
    parcial: 'La correspondencia de A con este recorte es desconocida; cero B no confirma ausencia.',
    semB: 'Ninguna cuota B comprobada en este recorte.',
    aguardando: 'Confirmando la lectura; recuentos y atajos ocultos.',
    erro: 'Lectura no confirmada; no permite concluir presencia o ausencia de cuotas.',
    bloqueado: 'Filtro de cobrador no comprobado; recuentos y atajos ocultos. Seleccione Todos.',
    conferir: 'Ver el primer día de este estado en el recorte. Muestra todas las cuotas del día, sin aplicar otro filtro.',
    intencao: 'Los atajos solo abren los detalles del día. WhatsApp abre mensajes para revisión manual; no confirma envío ni entrega. El lote con vista previa y autorización sigue en la lista de préstamos.',
    abrirWhatsApp: 'Abrir WhatsApp para revisar', abrirTodos: 'Abrir WhatsApp para revisar el día', semEnvio: 'Abrir no confirma envío ni entrega.', abertasB: 'abiertas B',
  } : {
    titulo: 'Triagem da agenda', recorte: 'Recorte visível', mensal: 'Mês', semanal: 'Semana', dia: 'Dia',
    operacional: 'Operacionais', historico: 'Histórico', todos: 'Todos', cobrador: 'Filtro de cobrador',
    hoje: 'Vencem hoje', atrasadas: 'Atrasadas', proximas: 'Próximas',
    pagas: 'Pagas', parciais: 'Parciais', canceladas: 'Canceladas', transferidas: 'Principal transferido', outras: 'Outros estados', arquivadas: 'Arquivadas (atributo separado)',
    somenteB: 'Somente parcelas B comprovadas neste recorte; não é total global.',
    parcial: 'Correspondência de A a este recorte desconhecida; zero B não confirma ausência.',
    semB: 'Nenhuma parcela B comprovada neste recorte.',
    aguardando: 'Confirmando a leitura; contagens e atalhos ocultos.',
    erro: 'Leitura não confirmada; não permite concluir presença ou ausência de parcelas.',
    bloqueado: 'Filtro por cobrador não comprovado; contagens e atalhos ocultos. Selecione Todos.',
    conferir: 'Conferir o primeiro dia deste estado no recorte. Mostra todas as parcelas do dia, sem aplicar outro filtro.',
    intencao: 'Atalhos só abrem os detalhes do dia. WhatsApp abre mensagens para revisão manual; não confirma envio nem entrega. O lote com prévia e autorização continua na lista de empréstimos.',
    abrirWhatsApp: 'Abrir WhatsApp para revisar', abrirTodos: 'Abrir WhatsApp para revisar o dia', semEnvio: 'Abrir não confirma envio nem entrega.', abertasB: 'abertas B',
  };
}
