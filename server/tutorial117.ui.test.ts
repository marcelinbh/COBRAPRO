import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { memoryDom88, type MemoryNode88 } from '../client/src/lib/loan88.memory-dom';

// Componente real extraído inteiro por AST. React19/state/reconciler são reais.
// Host mínimo sem layout/eventos de usuário: handlers são chamados diretamente
// dentro de act. Não é navegador, teclado, formulário financeiro ou E2Eprod.
const source = fs.readFileSync(new URL('../client/src/components/TutorialVerificacao117.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('TutorialVerificacao117.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declaration = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'TutorialVerificacao117');
if (!declaration) throw Error('Componente real ausente');
const exports117: any = {};
vm.runInNewContext(ts.transpileModule(declaration.getText(ast), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText, {
  exports: exports117, React, useState,
  Button: ({ variant: _variant, ...props }: any) => React.createElement('button', props),
});
const Tutorial = exports117.TutorialVerificacao117 as React.ComponentType<{ contratoId: number | null; disabled?: boolean }>;
let host: ReturnType<typeof memoryDom88>, root: Root | undefined;
let network: ReturnType<typeof vi.fn>, storage: { getItem: ReturnType<typeof vi.fn>; setItem: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn> };
let errors: ReturnType<typeof vi.spyOn>, warnings: ReturnType<typeof vi.spyOn>;
function nodes(node: MemoryNode88 = host.container): MemoryNode88[] { return [node, ...node.childNodes.flatMap(n => nodes(n))]; }
function buttons() { return nodes().filter(n => n.nodeName === 'BUTTON'); }
function props(node: MemoryNode88): any { const key = Object.keys(node).find(k => k.startsWith('__reactProps$')); if (!key) throw Error('Props React reais ausentes'); return (node as any)[key]; }
async function mount(contratoId: number | null = 7, key = '41:scopeA:7', disabled = false) {
  root ??= createRoot(host.container as any);
  await act(async () => { root!.render(React.createElement(Tutorial, { key, contratoId, disabled })); });
}
async function choose(index: number, label: 'V' | 'X' | 'Conferir') {
  const matches = buttons().filter(n => label === 'Conferir' ? n.textContent === label : n.textContent.startsWith(label + ' —'));
  const node = matches[index]; expect(node).toBeDefined(); expect(props(node).disabled).toBe(false);
  await act(async () => { props(node).onClick(); });
}
beforeEach(() => {
  host = memoryDom88(); root = undefined;
  storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() };
  host.window.sessionStorage = storage; host.window.localStorage = storage;
  vi.stubGlobal('window', host.window); vi.stubGlobal('document', host.document);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  network = vi.fn(() => { throw Error('Rede proibida no tutorial'); }); vi.stubGlobal('fetch', network);
  errors = vi.spyOn(console, 'error').mockImplementation(() => {}); warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
  try {
    if (root) await act(async () => { root!.unmount(); });
    expect(network).not.toHaveBeenCalled(); Object.values(storage).forEach(f => expect(f).not.toHaveBeenCalled());
    expect(errors.mock.calls).toEqual([]); expect(warnings.mock.calls).toEqual([]);
  } finally { vi.restoreAllMocks(); vi.unstubAllGlobals(); }
});
describe('tutorial117 — conferência didática, opcional e sem efeitos financeiros', () => {
  it('mostra três perguntas e explica V, X, dúvida, limites e não exclusão', () => {
    const html = renderToStaticMarkup(React.createElement(Tutorial, { contratoId: 7 }));
    for (const text of ['Tutorial rápido', 'Este é o contrato certo?', 'conta de origem?', 'confirmar essa conta como responsável?', 'Documento é opcional', 'Não ter documento não significa marcar X', 'V — Está correto', 'X — Não está correto', 'Conferir', 'Não é um novo aceite geral', 'não aprovam, recusam ou excluem', 'Valores pagos ausentes']) expect(html).toContain(text);
    expect((html.match(/role="group"/g) ?? []).length).toBe(3);
    expect(html).not.toContain('<form'); expect(html).not.toContain('type="submit"');
  });
  it('não lê storage, faz RPC ou usa callbacks de alteração', () => {
    const imports = ast.statements.filter(ts.isImportDeclaration).map(n => n.moduleSpecifier.getText(ast));
    expect(imports).toEqual(["'react'", "'@/components/ui/button'"]);
    expect(source).not.toMatch(/\b(fetch|sessionStorage|localStorage|trpc|mutate|useEffect|useRef)\b/);
  });
  it('nenhum contrato selecionado deixa todos os controles desabilitados', async () => {
    await mount(null, '41:scopeA:nenhum');
    expect(host.container.textContent).toContain('escolha um contrato');
    expect(buttons()).toHaveLength(10); expect(buttons().every(n => props(n).disabled === true)).toBe(true);
    expect(host.container.textContent).not.toContain('Roteiro concluído');
  });
  it('começa em dúvida e sem declarar contrato aprovado', async () => {
    await mount(); expect(host.container.textContent).toContain('Ainda há informação para conferir');
    expect(buttons().filter(n => props(n)['aria-pressed'] === true).map(n => n.textContent)).toEqual(['Conferir', 'Conferir', 'Conferir']);
  });
  it.each([0, 1, 2])('V na pergunta %s altera apenas essa resposta, sem concluir as demais', async index => {
    await mount(); await choose(index, 'V');
    expect(buttons().filter(n => props(n)['aria-pressed'] === true).map(n => n.textContent)).toEqual([0, 1, 2].map(i => i === index ? 'V — Está correto' : 'Conferir'));
    expect(host.container.textContent).not.toContain('Roteiro concluído');
  });
  it('três V orientam o preenchimento; não afirmam correção executada ou liberação', async () => {
    await mount(); for (let i = 0; i < 3; i++) await choose(i, 'V');
    expect(host.container.textContent).toContain('Roteiro concluído. Preencha abaixo a conta original');
    expect(host.container.textContent).toContain('O documento é opcional e pode ficar vazio');
    expect(host.container.textContent).toContain('se ela for permitida');
    expect(host.container.textContent).toContain('marcar V não libera');
  });
  it.each([0, 1, 2])('X na pergunta %s explica a divergência e preserva o contrato', async index => {
    await mount(); await choose(index, 'X');
    expect(host.container.textContent).toContain('Você marcou X');
    expect(host.container.textContent).toContain('não apaga nem cancela nada');
    expect(host.container.textContent).not.toContain('Roteiro concluído');
  });
  it('X prevalece sobre os V das outras perguntas e dúvida pode ser retomada', async () => {
    await mount(); await choose(0, 'V'); await choose(1, 'X'); await choose(2, 'V');
    expect(host.container.textContent).toContain('Você marcou X'); await choose(1, 'Conferir');
    expect(host.container.textContent).toContain('Ainda há informação para conferir');
  });
  it('reiniciar roteiro volta as três respostas à dúvida sem tocar em registros', async () => {
    await mount(); for (let i = 0; i < 3; i++) await choose(i, 'V');
    await act(async () => { props(buttons().find(n => n.textContent === 'Reiniciar roteiro')!).onClick(); });
    expect(buttons().filter(n => props(n)['aria-pressed'] === true).map(n => n.textContent)).toEqual(['Conferir', 'Conferir', 'Conferir']);
  });
  it('mesmo contrato mantém respostas na mesma sessão; nova chave, empresa ou ABA não herda aprovação', async () => {
    await mount(); await choose(0, 'V'); await mount();
    expect(buttons().filter(n => props(n)['aria-pressed'] === true)[0].textContent).toBe('V — Está correto');
    for (const [id, key] of [[8, '41:scopeA:8'], [8, '82:scopeB:8'], [7, '41:scopeA:7']] as const) {
      await mount(id, key);
      expect(buttons().filter(n => props(n)['aria-pressed'] === true).map(n => n.textContent)).toEqual(['Conferir', 'Conferir', 'Conferir']);
      await choose(0, 'V');
    }
  });
  it('estado indisponível ou pedido em voo desabilita respostas e handler não as altera', async () => {
    await mount(7, '41:scopeA:7', true); const v = buttons().find(n => n.textContent.startsWith('V —'))!;
    expect(props(v).disabled).toBe(true); await act(async () => { props(v).onClick(); });
    expect(buttons().filter(n => props(n)['aria-pressed'] === true).map(n => n.textContent)).toEqual(['Conferir', 'Conferir', 'Conferir']);
  });
  it('integração tem chave owner/sessão/contrato, não vira condição de aplicar e não aparece sobre pedido pendente', () => {
    const page = fs.readFileSync(new URL('../client/src/pages/ReconciliacaoVinculos115.tsx', import.meta.url), 'utf8');
    expect(page).toContain('!journal.intent && !journal.error && <TutorialVerificacao117');
    expect(page).toContain("key={`${owner}:${scope}:${contratoId ?? 'nenhum'}`}");
    expect(page).toContain('disabled={frozen || !freshList || !chosen}');
    const statement = ts.createSourceFile('page.tsx', page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    let guard = ''; const walk = (n: ts.Node) => { if (ts.isVariableDeclaration(n) && n.name.getText(statement) === 'applyEnabled') guard = n.getText(statement); ts.forEachChild(n, walk); }; walk(statement);
    expect(guard).not.toContain('Tutorial'); expect(guard).not.toContain('respostas');
  });
});

// Helper puro real; nenhum frontend ou segredo é importado.
import { evidenciaOpcional117 } from '../shared/evidenciaOpcional117';
import { intent115Schema } from '../shared/reconciliacao115';
describe('referência opcional117 — declaração transparente compatível com o contrato115', () => {
  it.each(['', ' ', '\n\t', '\u00a0'])('ausência %j declara sem documento, não simula comprovante', value => {
    expect(evidenciaOpcional117(value)).toBe('Sem documento informado. Conta original confirmada pelo responsável nesta operação.');
  });
  it.each(['a', 'abc', 'x'.repeat(19)])('referência curta %j é identificada sem exigir tamanho mínimo ao usuário', value => {
    expect(evidenciaOpcional117(' ' + value + ' ')).toBe('Referência opcional informada: ' + value);
  });
  it.each(['x'.repeat(20), 'Extrato original de novembro de 2026', 'é'.repeat(1000)])('referência longa válida fica exata após trim', value => {
    expect(evidenciaOpcional117(' ' + value + ' ')).toBe(value);
  });
  it('recusa excesso sem truncar referência', () => {
    expect(() => evidenciaOpcional117('x'.repeat(1001))).toThrow('1000');
  });
  it.each(['', 'abc', 'Referência original completa de novembro'])('novo pedido com %j respeita a API115 sem alterar o esquema', reference => {
    const evidencia = evidenciaOpcional117(reference);
    const payload = { idempotencyKey: '11111111-1111-4111-8111-111111111111', contratoId: 7, contaId: 9, estadoHash: 'c'.repeat(64), motivo: 'Conta original confirmada pelo responsável', evidencia };
    expect(intent115Schema.parse(payload)).toEqual(payload);
    expect(evidencia.length).toBeGreaterThanOrEqual(20); expect(evidencia.length).toBeLessThanOrEqual(1000);
    expect(evidencia).not.toMatch(/[\u0000-\u001f\u007f]/);
  });
});
