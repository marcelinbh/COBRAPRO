import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { badgeContrato, badgeParcela } from '../client/src/lib/statusEmprestimoBadge';
import { contagensParcelas51, statusContrato51, statusParcela51, somaOperacional51 } from '../client/src/lib/obrigacoes51Apresentacao';

// Dados sintéticos no mesmo perfil da composição observada, sem IDs ou referências de produção.
const parcelas = (arquivada: boolean) => Object.freeze([
  Object.freeze({ status: 'paga', statusFinanceiroOriginal: 'paga', statusObrigacao: 'paga', obrigacaoAtual: '0.00', componenteAdicional: '0.00', arquivada }),
  Object.freeze({ status: 'pago', statusFinanceiroOriginal: 'pago', statusObrigacao: 'paga', obrigacaoAtual: '0.00', componenteAdicional: '0.00', arquivada }),
  Object.freeze({ status: 'cancelada', statusFinanceiroOriginal: 'cancelada', statusObrigacao: 'cancelada', obrigacaoAtual: '0.00', componenteAdicional: '1.00', arquivada }),
]);

// O status do DTO permanece o mesmo: o helper de rótulo não conhece a causa exclusiva do encerramento.
describe('Rótulo82 de contrato encerrado sem atribuir cancelamento aos pagamentos', () => {
  it.each([false, true])('encerramento explícito permanece neutro mesmo com atraso=%s', atraso => {
    expect(badgeContrato('encerrado_por_cancelamento', atraso)).toEqual({ label: 'ENCERRADO', variant: 'secondary' });
  });
  it.each([false, true])('composição de duas pagas e uma cancelada preserva todas as contagens, arquivo=%s', arquivada => {
    const rows = parcelas(arquivada);
    const dto = Object.freeze({ status: 'quitado', statusObrigacao: 'encerrado_por_cancelamento', arquivado: arquivada });
    const before = JSON.stringify({ dto, rows });
    expect(statusContrato51(dto)).toBe('encerrado_por_cancelamento');
    expect(badgeContrato(statusContrato51(dto)).label).toBe('ENCERRADO');
    expect(contagensParcelas51(rows)).toEqual({ pagas: 2, canceladas: 1, arquivadas: arquivada ? 3 : 0, abertas: 0, transferidas: 0 });
    expect(somaOperacional51(rows)).toBe(0);
    expect(rows.map(p => badgeParcela(statusParcela51(p), dto.status).label)).toEqual(['Paga', 'Paga', 'Cancelada']);
    expect(JSON.stringify({ dto, rows })).toBe(before);
  });
  it('renderização React real conserva pagos e cancelados separados do badge neutro', () => {
    const rows = parcelas(true);
    const dto = Object.freeze({ status: 'quitado', statusObrigacao: 'encerrado_por_cancelamento', arquivado: true });
    const badge = badgeContrato(statusContrato51(dto));
    const counts = contagensParcelas51(rows);
    const html = renderToStaticMarkup(createElement('section', null,
      createElement('span', { 'data-status': badge.variant }, `${badge.label} · Arquivado`),
      createElement('p', null, `${counts.pagas} pagas reais · ${counts.canceladas} canceladas · ${counts.arquivadas} arquivadas`),
      ...rows.map((p, index) => createElement('span', { key: index }, badgeParcela(statusParcela51(p), dto.status).label)),
    ));
    expect(html).toContain('ENCERRADO · Arquivado');
    expect(html).toContain('2 pagas reais · 1 canceladas · 3 arquivadas');
    expect(html.match(/>Paga</g)).toHaveLength(2);
    expect(html.match(/>Cancelada</g)).toHaveLength(1);
    expect(html).not.toContain('ENCERRADO POR CANCELAMENTO');
  });
  it('encerramento não vira quitação: quitado só é exibido quando o status explícito é quitado', () => {
    expect(badgeContrato('encerrado_por_cancelamento').label).not.toBe('QUITADO');
    expect(badgeContrato('quitado')).toEqual({ label: 'QUITADO', variant: 'secondary' });
    expect(badgeContrato('cancelado')).toEqual({ label: 'CANCELADO', variant: 'secondary' });
  });
  it('saldo zero, isoladamente, não muda o rótulo de contrato ativo', () => {
    const dto = Object.freeze({ status: 'ativo', statusObrigacao: 'ativo', obrigacaoAtual: '0.00' });
    expect(badgeContrato(statusContrato51(dto))).toEqual({ label: 'EM DIA', variant: 'default' });
  });
  it.each([undefined, null, '', 'novo_estado', 0, {}, '__proto__'])('entrada sem encerramento confirmado %j mantém a política antiga', status => {
    const result = badgeContrato(status, true);
    expect(result.label).toBe(status === undefined || status === null || status === '' ? 'SEM STATUS' : 'STATUS NÃO RECONHECIDO');
    expect(result.variant).toBe('secondary');
  });
  it.each(['paga', 'pago'])('parcela paga %s não é reclassificada pelo status do contrato', status => {
    expect(badgeParcela(status, 'encerrado_por_cancelamento')).toEqual({ label: 'Paga', variant: 'default' });
  });
});
