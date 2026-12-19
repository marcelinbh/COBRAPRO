// @vitest-environment node
// Autoria153 NÃO EXECUTADA. SSR React19 real certifica markup, NÃO viewport,
// Tab/Escape/foco, CSS/tema/zoom ou browser. Estes gates ficam no plano do pai.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { registro151, scope151 } from '@shared/leads151';
import { LeadWhatsApp153 } from './LeadWhatsApp153';
import { nomeEstado153 } from './contracts153';
import type { LeadsEvolutionController153 } from './useLeadsEvolution153';

const LEAD = '10000000-0000-4000-8000-000000000001', REQUEST = '20000000-0000-4000-8000-000000000001', PREP = '30000000-0000-4000-8000-000000000001';
const scope = scope151.parse({ ownerId: 41, generation: 7, sessionScope: 'a'.repeat(64) });
const instant = '2026-12-18T18:00:00.000000Z';
const lead = registro151.parse({ id: LEAD, userId: 41, nome: 'Nome privado', documento: null, whatsapp: null, email: null, origem: 'manual', origemDescricao: null, observacao: null,
  proximaDescricao: null, proximaEm: null, etapa: 'novo', estado: 'aberto', entradaEtapa: instant, createdAt: instant, updatedAt: instant, versao: 1, clienteId: null,
  motivo: null, justificativa: null, tipoAlvo: null, alvoId: null });
const input = { ...scope, requestId: REQUEST, pedido: { leadId: LEAD, versaoEsperada: 1, texto: '<script>alert("manual")</script>\nSegunda linha' } };
const preparo = { ...scope, versao: 'leads_evolution153_v1' as const, requestId: REQUEST, pedidoHash: 'b'.repeat(64), leadId: LEAD, versaoEsperada: 1, preparoId: PREP,
  expiraEm: '2099-12-18T18:00:00.000000Z', destinoMascarado: '(**) *****-1234', estado: 'preparado' as const, motivo: null };
const result = { ...scope, versao: 'leads_evolution153_v1' as const, requestId: REQUEST, pedidoHash: 'b'.repeat(64), leadId: LEAD, estado: 'desconhecido' as const,
  preparoId: PREP, messageId: null, instante: instant, motivo: null };
function controller(patch: Partial<LeadsEvolutionController153> = {}): LeadsEvolutionController153 {
  return { fresh: true, row: lead, eligible: false, busy: false, canConfirm: false, canLeave: false,
    view: { expanded: true, draft: '', fase: 'draft', input: null, hash: null, preparo: null, resultado: null, historico: null, checked: false,
      invalid: false, attempted: false, retryChecked: false, durable: false, released: false, reading: false, context: null, error: '', notice: '' },
    blocked: vi.fn(() => false), navigationBlocked: vi.fn(() => false), expand: vi.fn(), edit: vi.fn(), checkbox: vi.fn(), prepare: vi.fn(async () => undefined),
    revalidate: vi.fn(async () => undefined), confirm: vi.fn(async () => undefined), check: vi.fn(async () => undefined), history: vi.fn(async () => undefined), allowLeave: vi.fn(), newDraft: vi.fn(), dismiss: vi.fn(() => true), ...patch };
}
const html = (c = controller(), row = lead) => renderToStaticMarkup(<LeadWhatsApp153 lead={row} controller={c} />);

describe('UI153 · React real, nenhuma ligação automática', () => {
  it('abrir ação é opcional, texto vazio manual e nenhum campo telefone/fonte122/fallback', () => {
    const c = controller(); const text = html(c);
    expect(text).toContain('Enviar WhatsApp'); expect(text).toContain('aria-expanded="true"'); expect(text).toContain('Cadastre um WhatsApp privado para enviar');
    expect(text).toMatch(/<textarea[^>]*><\/textarea>/); expect(text).toContain('0/4000');
    expect(text).not.toContain('type="tel"'); expect(text).not.toContain('Pessoa Pública'); expect(text).not.toContain('wa.me');
    expect(text).toMatch(/<button[^>]*disabled[^>]*>Conferir mensagem<\/button>/);
    for (const action of [c.prepare, c.confirm, c.check, c.history, c.edit, c.expand]) expect(action).not.toHaveBeenCalled();
    const closed = html(controller({ view: { ...c.view, expanded: false } }));
    expect(closed).toContain('Enviar WhatsApp'); expect(closed).not.toContain('textarea');
  });
  it('preview usa destino do servidor e texto escapado, checkbox false e confirmação explícita', () => {
    const c = controller(); const text = html(controller({ eligible: true, view: { ...c.view, draft: input.pedido.texto, input, preparo, fase: 'preparado' } }), { ...lead, whatsapp: '11999999999' });
    expect(text).toContain('Destino conferido:'); expect(text).toContain('(**) *****-1234'); expect(text).not.toContain('11999999999');
    expect(text).toContain('&lt;script&gt;'); expect(text).not.toContain('<script>');
    expect(text).toContain('type="checkbox"'); expect(text).not.toContain('checked=""');
    expect(text).toMatch(/<button[^>]*disabled[^>]*>Confirmar envio desta mensagem<\/button>/);
    expect(text).toContain('whitespace-pre-wrap'); expect(text).toContain('[overflow-wrap:anywhere]'); expect(text).toContain('min-h-11');
    expect(text).toContain('role="status"'); expect(text).toContain('aria-live="polite"'); expect(text).toContain('aria-describedby='); expect(text).toContain('for=');
    expect(text).not.toContain('<form'); expect(text).not.toContain('type="submit"');
  });
  it('unknown é somente leitura; referência durável não libera saída implicitamente', () => {
    const c = controller(); const unknown = controller({ eligible: true, blocked: () => true, navigationBlocked: () => true,
      view: { ...c.view, draft: input.pedido.texto, input, preparo, resultado: result, fase: 'desconhecido', attempted: true, durable: true } });
    const text = html(unknown);
    expect(text).toContain(REQUEST); expect(text).toContain('Conferir status'); expect(text).toContain('Consultar histórico de envios');
    expect(text).toContain('Não use outra UUID'); expect(text).not.toContain('Confirmar envio desta mensagem'); expect(text).not.toContain('Continuar mesmo envio');
    expect(text).not.toContain('Escrever outra mensagem'); expect(text).not.toContain('Permitir saída com referência recuperável');
    expect(text).toMatch(/<textarea[^>]*disabled/); expect(text).toMatch(/<button[^>]*disabled[^>]*>Recolher mensagem<\/button>/);
    expect(html({ ...unknown, canLeave: true })).toContain('Permitir saída com referência recuperável');
    expect(unknown.confirm).not.toHaveBeenCalled(); expect(unknown.check).not.toHaveBeenCalled();
  });
  it('TTL/alteração bloqueia confirmação, recusa não vira entrega e não solicitado exige consulta humana', () => {
    const c = controller(); const v = { ...c.view, input, preparo, fase: 'preparado' as const, invalid: true };
    expect(html(controller({ eligible: true, view: v }))).toContain('prazo, ficha ou autoridade mudou');
    expect(html(controller({ eligible: true, view: { ...v, invalid: false, fase: 'resultado', attempted: true, resultado: { ...result, estado: 'nao_solicitado' } } }))).toMatch(/<button[^>]*disabled[^>]*>Continuar mesmo envio não solicitado<\/button>/);
    expect(nomeEstado153.aceito_evolution).toContain('entrega não comprovada'); expect(nomeEstado153.entregue).toBe('Entrega confirmada'); expect(nomeEstado153.lido).toBe('Leitura confirmada');
    expect(nomeEstado153.nao_solicitado).not.toBe(nomeEstado153.cancelado);
  });
  it('máscara não divulga intenção; reload journal metadata não recria texto nem autorização', () => {
    const c = controller(); expect(html(controller({ fresh: false, view: { ...c.view, input, preparo, resultado: result } }))).toBe('');
    const text = html(controller({ eligible: true, view: { ...c.view, historico: { ...scope, versao: 'leads_evolution153_v1', leadId: LEAD, itens: [result], proximoCursor: null } } }));
    expect(text).toContain(REQUEST); expect(text).toContain('não guarda nem recupera o texto'); expect(text).not.toContain('alert');
    expect(text).not.toContain('Confirmar envio desta mensagem'); expect(text).not.toContain('Reenviar');
    expect(text).not.toMatch(/beta|em desenvolvimento|ambiente de teste/i);
  });
});
