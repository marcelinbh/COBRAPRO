// @vitest-environment node
/** Etapa135: fronteira sintética de apresentação, NÃO integração financeira/E2E.
 * Extrai corpos APP reais via AST, transpila só em memória e executa em VM.
 * React19/SSR reais; hooks locais determinísticos e queries de leitura com DTOs
 * sintéticos. Componentes operacionais são folhas inertes: nunca importados nem
 * montados. Storage/rede/writers/timers proibidos. Sem serviços financeiros.
 * A prova integral usa git show do commit LOCAL fixo, não ROOT mutável nem provas
 * externas. As 14 substituições estão embutidas e são invertidas em ordem reversa.
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { Script, createContext } from 'node:vm';
import * as ts from 'typescript';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const FILE = 'client/src/pages/EmprestimoDetalhes.tsx';
const BASE = 'fc42a124b2aff5e72ed98f81d26f19ba04bc8d13';
const BASE_SHA = 'ff210009cbd9e4bb69fc2baa41af4a754320f943522dd644bb4d6622579f8b44';
const MANIFEST = {
  "base": "fc42a124b2aff5e72ed98f81d26f19ba04bc8d13",
  "changes": {
    "client/src/pages/EmprestimoDetalhes.tsx": [
      {
        "old": "  return (\n    <div className=\"space-y-6\">\n      {apresentacaoParcial109",
        "new": "  return (\n    <div id=\"manutencao-financeira\" className=\"space-y-6 min-w-0\">\n      {apresentacaoParcial109"
      },
      {
        "old": "      {/* Header */}\n      <div className=\"flex items-center justify-between\">\n        <div className=\"flex items-center gap-4\">\n          <Button variant=\"ghost\" size=\"icon\" onClick={() => setLocation('/emprestimos')}>\n            <ArrowLeft className=\"h-4 w-4\" />\n          </Button>\n          <div>\n            <h1 className=\"font-display text-3xl text-foreground tracking-wide\">{emprestimo.clienteNome}</h1>\n            <p className=\"text-sm text-muted-foreground mt-1\">{emprestimo.modalidade}</p>\n          </div>\n        </div>\n        <Badge variant={statusBadge.variant}>\n          {statusBadge.label}{emprestimo.arquivado ? ' · Arquivado' : ''}\n        </Badge>\n      </div>\n\n",
        "new": "      {/* Identificação da ficha */}\n      <div className=\"flex flex-wrap items-start justify-between gap-3\">\n        <div className=\"flex items-start gap-3 min-w-0 flex-1\">\n          <Button variant=\"ghost\" size=\"icon\" aria-label=\"Voltar para Empréstimos\" className=\"shrink-0\" onClick={() => setLocation('/emprestimos')}>\n            <ArrowLeft className=\"h-4 w-4\" />\n          </Button>\n          <div className=\"min-w-0\">\n            <p className=\"text-xs text-muted-foreground mb-1\">Empréstimo #{emprestimo.id}</p>\n            <h1 className=\"font-display text-2xl sm:text-3xl text-foreground tracking-wide break-words [overflow-wrap:anywhere]\">{emprestimo.clienteNome}</h1>\n            <p className=\"text-sm text-muted-foreground mt-1\">{emprestimo.modalidade}</p>\n          </div>\n        </div>\n        <Badge variant={statusBadge.variant} className=\"whitespace-normal\">\n          {statusBadge.label}{emprestimo.arquivado ? ' · Arquivado' : ''}\n        </Badge>\n      </div>\n\n"
      },
      {
        "old": "      {/* KPI Principal */}\n      <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">\n        <div className=\"p-6 rounded-lg bg-gradient-to-br from-red-500/10 to-orange-500/10 border border-red-500/20\">\n          <p className=\"text-sm text-muted-foreground mb-2\">Restante a Receber</p>\n          <p className=\"text-4xl font-bold text-red-400 mb-1\">{moedaFicha109(emprestimo.totalReceber)}</p>\n          <p className=\"text-xs text-muted-foreground\">{abertasConfirmadas109 ? `${emprestimo.parcelasAbertas} parcelas pendentes` : 'Contagem de parcelas não confirmada'}</p>\n        </div>\n        <div className=\"p-6 rounded-lg bg-gradient-to-br from-orange-500/10 to-yellow-500/10 border border-orange-500/20\">\n          <p className=\"text-sm text-muted-foreground mb-2\">Juros por Atraso</p>\n          <p className=\"text-4xl font-bold text-orange-400 mb-1\">{!atrasoConfirmado109 ? 'Valor não confirmado' : isAtrasado ? moedaFicha109(jurosAtraso) : 'R$ 0,00'}</p>\n          <p className=\"text-xs text-muted-foreground\">{!atrasoConfirmado109 ? 'Situação de atraso não confirmada' : emprestimo.status !== 'ativo' ? statusBadge.label : isAtrasado ? `${diasAtraso} dias de atraso` : 'Em dia'}</p>\n        </div>\n      </div>\n\n      <section aria-label=\"Composição da obrigação\" className=\"rounded-lg border p-3 text-sm space-y-1\">\n        <p>Obrigação registrada51: {referenciaMonetaria51(emprestimo.obrigacaoAtual)}</p>\n        <p>A — obrigação adicional não desembolsada: {referenciaMonetaria51(emprestimo.obrigacaoAdicional)}. Não compõe capital, juros ou lucro.</p>\n        <p>{parcelasConfirmadas109 ? `${contagens.pagas} pagas reais · ${contagens.canceladas} canceladas · ${contagens.arquivadas} arquivadas (atributo separado).` : 'Contagens de parcelas não confirmadas.'}</p>\n        <p className=\"text-xs text-muted-foreground\">{REFERENCIA51} Restante a receber acima conserva a apresentação validada do reader.</p>\n      </section>\n",
        "new": "      {/* Resumo: valores e próxima parcela do reader, sem novo cálculo. */}\n      <section aria-label=\"Resumo do empréstimo\" className=\"rounded-xl border border-primary/20 bg-card text-card-foreground p-4 sm:p-6 space-y-5 shadow-sm\">\n        <div className=\"grid grid-cols-1 sm:grid-cols-3 gap-5\">\n          <div className=\"min-w-0 sm:col-span-1\">\n            <h2 className=\"text-sm text-muted-foreground mb-2\">Saldo a receber</h2>\n            <p className=\"text-3xl sm:text-4xl font-bold tracking-tight break-words [overflow-wrap:anywhere]\">{moedaFicha109(emprestimo.totalReceber)}</p>\n            <p className=\"text-xs text-muted-foreground mt-2\">Valor apresentado na ficha. A operação confere o valor de recebimento.</p>\n          </div>\n          <div className=\"min-w-0\">\n            <h2 className=\"text-sm text-muted-foreground mb-2\">Próximo vencimento</h2>\n            <p className=\"text-xl font-semibold break-words\">{typeof emprestimo.proximaParcela?.data_vencimento === 'string' && dataCivilLocal79(emprestimo.proximaParcela.data_vencimento)\n              ? formatarData(emprestimo.proximaParcela.data_vencimento)\n              : emprestimo.proximaParcela === null ? 'Sem parcela em aberto' : 'Vencimento não confirmado'}</p>\n            <p className=\"text-xs text-muted-foreground mt-2\">Próxima parcela operacional da consulta, inclusive vencida. Ausência de vencimento não confirma quitação.</p>\n          </div>\n          <div className=\"min-w-0\">\n            <h2 className=\"text-sm text-muted-foreground mb-2\">Parcelas</h2>\n            <p className=\"text-xl font-semibold\">{abertasConfirmadas109 ? `${emprestimo.parcelasAbertas} em aberto` : 'Contagem não confirmada'}</p>\n            <p className=\"text-xs text-muted-foreground mt-2\">{parcelasConfirmadas109 ? `${contagens.pagas} pagas reais · ${emprestimo.todasParcelas.length} no total` : 'Lista de parcelas não confirmada'}</p>\n            <Button variant=\"outline\" size=\"sm\" className=\"mt-3 min-h-11\" onClick={() => setAba('detalhes')}>Ver parcelas</Button>\n          </div>\n        </div>\n        <div id=\"receber-conferir\" tabIndex={-1} className=\"flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&>button]:min-h-11 [&>button]:w-full sm:[&>button]:w-auto\">\n          <div className=\"min-w-0\">\n            <p className=\"font-semibold\">Recebimento</p>\n            <p className=\"text-sm text-muted-foreground\">Confira a parcela, os valores e a conta antes de confirmar.</p>\n          </div>\n          {parcela ? <RecebimentoValidado contratoId={emprestimo.id} parcelaId={parcela.id} permitirRenovacao revalidarSessaoAoMontar={false} onSuccess={atualizarFinanceiro} /> :\n            <p className=\"text-sm text-muted-foreground\">Nenhuma parcela disponível para receber nesta ficha. Abra a aba Detalhes para conferir as parcelas; nenhuma parcela será escolhida pelo atalho.</p>}\n        </div>\n      </section>\n\n      <details className=\"rounded-lg border bg-card text-card-foreground p-3\">\n        <summary className=\"cursor-pointer text-sm font-medium min-h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">Composição e encargos</summary>\n        <div className=\"space-y-3 mt-3\">\n        <div className=\"p-6 rounded-lg bg-gradient-to-br from-orange-500/10 to-yellow-500/10 border border-orange-500/20\">\n          <p className=\"text-sm text-muted-foreground mb-2\">Juros por Atraso</p>\n          <p className=\"text-4xl font-bold text-orange-400 mb-1\">{!atrasoConfirmado109 ? 'Valor não confirmado' : isAtrasado ? moedaFicha109(jurosAtraso) : 'R$ 0,00'}</p>\n          <p className=\"text-xs text-muted-foreground\">{!atrasoConfirmado109 ? 'Situação de atraso não confirmada' : emprestimo.status !== 'ativo' ? statusBadge.label : isAtrasado ? `${diasAtraso} dias de atraso` : 'Em dia'}</p>\n        </div>\n      <section aria-label=\"Composição da obrigação\" className=\"rounded-lg border p-3 text-sm space-y-1\">\n        <p>Obrigação registrada51: {referenciaMonetaria51(emprestimo.obrigacaoAtual)}</p>\n        <p>A — obrigação adicional não desembolsada: {referenciaMonetaria51(emprestimo.obrigacaoAdicional)}. Não compõe capital, juros ou lucro.</p>\n        <p>{parcelasConfirmadas109 ? `${contagens.pagas} pagas reais · ${contagens.canceladas} canceladas · ${contagens.arquivadas} arquivadas (atributo separado).` : 'Contagens de parcelas não confirmadas.'}</p>\n        <p className=\"text-xs text-muted-foreground\">{REFERENCIA51} Restante a receber acima conserva a apresentação validada do reader.</p>\n      </section>\n        </div>\n      </details>\n"
      },
      {
        "old": "        <div id=\"receber-conferir\" tabIndex={-1} className=\"rounded-lg border border-border p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">\n          {parcela ? <RecebimentoValidado contratoId={emprestimo.id} parcelaId={parcela.id} permitirRenovacao revalidarSessaoAoMontar={false} onSuccess={atualizarFinanceiro} /> :\n            <p className=\"text-sm text-muted-foreground\">Nenhuma parcela disponível para receber nesta ficha. Abra a aba Detalhes para conferir as parcelas; nenhuma parcela será escolhida pelo atalho.</p>}\n        </div>\n        <ManutencaoJuros48 contratoId={emprestimo.id} parcelasIds={(emprestimo.todasParcelas??[]).map((p: {id:number})=>p.id)} onSuccess={atualizarFinanceiro} />",
        "new": "        <ManutencaoJuros48 contratoId={emprestimo.id} parcelasIds={(emprestimo.todasParcelas??[]).map((p: {id:number})=>p.id)} onSuccess={atualizarFinanceiro} />"
      },
      {
        "old": "      <div className=\"border-b border-border\">\n        <div className=\"flex gap-2\">",
        "new": "      <nav aria-label=\"Seções da ficha\" className=\"border-b border-border\">\n        <div className=\"flex flex-wrap gap-1\">"
      },
      {
        "old": "              onClick={() => setAba(tab)}\n              className={`px-4 py-3 text-sm font-medium transition-colors border-b-2 ${",
        "new": "              onClick={() => setAba(tab)}\n              aria-pressed={aba === tab}\n              className={`px-3 py-3 min-h-11 text-sm font-medium transition-colors border-b-2 ${"
      },
      {
        "old": "{tab === 'etiqueta' ? '🏷️ Etiqueta' : tab === 'detalhes' ? '📋 Detalhes' : tab === 'comprovante' ? '📄 Comprovante' : '📜 Histórico'}",
        "new": "{tab === 'etiqueta' ? 'Resumo' : tab === 'detalhes' ? 'Parcelas / Detalhes' : tab === 'comprovante' ? 'Comprovante' : 'Histórico'}"
      },
      {
        "old": "          ))}\n        </div>\n      </div>\n\n      {/* Conteúdo das Abas */}",
        "new": "          ))}\n        </div>\n      </nav>\n\n      {/* Conteúdo das Abas */}"
      },
      {
        "old": "            <div className=\"grid grid-cols-2 md:grid-cols-4 gap-3\">\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">Emprestado</p>\n                <p className=\"text-xl font-bold text-foreground\">{moedaFicha109(emprestimo.valorPrincipal)}</p>\n              </div>\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">Lucro Previsto</p>\n                <p className=\"text-xl font-bold text-green-400\">{moedaFicha109(emprestimo.lucroPrevisto)}</p>\n              </div>\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">Lucro Realizado</p>\n                <p className=\"text-xl font-bold text-green-500\">{moedaFicha109(emprestimo.lucroRealizado)}</p>\n              </div>\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">{t('common.dueDate')}</p>\n                <p className=\"text-xl font-bold text-foreground\">{formatarData(emprestimo.dataVencimento)}</p>\n              </div>\n            </div>\n            <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n              <p className=\"text-sm font-semibold text-foreground mb-2\">Só Juros (por parcela)</p>\n              <p className=\"text-3xl font-bold text-amber-400\">{moedaFicha109(emprestimo.valorJurosParcela)}</p>\n            </div>\n",
        "new": "            <details className=\"rounded-lg border bg-card text-card-foreground p-3\">\n              <summary className=\"cursor-pointer text-sm font-medium min-h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring\">Valores e detalhes do contrato</summary>\n              <div className=\"space-y-3 mt-3\">\n            <div className=\"grid grid-cols-2 md:grid-cols-4 gap-3\">\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">Emprestado</p>\n                <p className=\"text-xl font-bold text-foreground\">{moedaFicha109(emprestimo.valorPrincipal)}</p>\n              </div>\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">Lucro Previsto</p>\n                <p className=\"text-xl font-bold text-green-400\">{moedaFicha109(emprestimo.lucroPrevisto)}</p>\n              </div>\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">Lucro Realizado</p>\n                <p className=\"text-xl font-bold text-green-500\">{moedaFicha109(emprestimo.lucroRealizado)}</p>\n              </div>\n              <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n                <p className=\"text-xs text-muted-foreground mb-1\">{t('common.dueDate')}</p>\n                <p className=\"text-xl font-bold text-foreground\">{formatarData(emprestimo.dataVencimento)}</p>\n              </div>\n            </div>\n            <div className=\"p-4 rounded-lg bg-muted/50 border border-border\">\n              <p className=\"text-sm font-semibold text-foreground mb-2\">Só Juros (por parcela)</p>\n              <p className=\"text-3xl font-bold text-amber-400\">{moedaFicha109(emprestimo.valorJurosParcela)}</p>\n            </div>\n              </div>\n            </details>\n"
      },
      {
        "old": "                <p className=\"text-xs text-muted-foreground mb-1\">{t('common.dueDate')}</p>\n                <p className=\"text-xl font-bold text-foreground\">{formatarData(emprestimo.dataVencimento)}</p>",
        "new": "                <p className=\"text-xs text-muted-foreground mb-1\">Primeiro vencimento do contrato</p>\n                <p className=\"text-xl font-bold text-foreground\">{formatarData(emprestimo.dataVencimento)}</p>"
      },
      {
        "old": "              <div className=\"flex items-center justify-between\">\n                <p className=\"text-sm font-semibold text-foreground\">Todas as Parcelas</p>\n                <div className=\"flex gap-1\">",
        "new": "              <div className=\"flex flex-wrap items-center justify-between gap-3\">\n                <h2 className=\"text-sm font-semibold text-foreground\">Todas as Parcelas</h2>\n                <div className=\"flex flex-wrap gap-1\" role=\"group\" aria-label=\"Filtrar parcelas por estado\">"
      },
      {
        "old": "                      onClick={() => setFiltroStatus(f)}\n                      className={`px-2 py-1 text-xs rounded-md border transition-colors ${",
        "new": "                      onClick={() => setFiltroStatus(f)}\n                      aria-pressed={filtroStatus === f}\n                      className={`px-2 py-2 min-h-10 text-xs rounded-md border transition-colors ${"
      },
      {
        "old": "      {/* Botões de Ação */}\n      <div id=\"manutencao-financeira\" className=\"grid grid-cols-2 md:grid-cols-4 gap-2 pt-6 border-t border-border\">",
        "new": "      {/* Ações secundárias: destinos sempre visíveis para os atalhos62. */}\n      <section aria-label=\"Outras ações do empréstimo\" className=\"space-y-3 pt-5 border-t border-border\">\n        <div>\n          <h2 className=\"text-sm font-semibold\">Outras ações</h2>\n          <p className=\"text-xs text-muted-foreground mt-1\">Edição, encargos, reparcelamento, cobrança e documentos.</p>\n        </div>\n        <div className=\"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 [&_button]:whitespace-normal [&_button]:h-auto [&_button]:min-h-11 [&_button]:max-w-full [&_button]:break-words\">"
      },
      {
        "old": "        </Button>\n      </div>\n\n      {/* ── MODAL DELETAR ── */}",
        "new": "        </Button>\n        </div>\n      </section>\n\n      {/* ── MODAL DELETAR ── */}"
      }
    ]
  }
};
const atual139 = readFileSync(resolve(ROOT, FILE), 'utf8');
//139: remove exclusivamente os dois deltas aditivos, comprovando a imagem inteira
// da BASE139 antes de executar TODAS as asserções históricas135 sem modificá-las.
const deltas139 = [
  "import { GarantiasEmprestimo139 } from '@/components/GarantiasEmprestimo139';\n",
  '      <details className="rounded-xl border bg-card text-card-foreground p-4">\n        <summary className="min-h-11 cursor-pointer font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Garantias e bens do empréstimo</summary>\n        {leitura78.scope && <GarantiasEmprestimo139 key={contexto79} ownerId={leitura78.scope.ownerId} sessionScope={leitura78.scope.sessionScope} contratoId={emprestimoId} />}\n      </details>\n',
];
const src = deltas139.reduce((image, delta) => {
  expect(image.split(delta).length - 1, '139: delta aditivo único').toBe(1);
  return image.replace(delta, '');
}, atual139);
const base139 = execFileSync('git', ['show', `8937264313c9bab87c2a52feccd7c2be9acc8378:${FILE}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 });
expect(Buffer.from(src), '139: página inteira após duas inversas preserva BASE139').toEqual(Buffer.from(base139));
const base = execFileSync('git', ['show', `${BASE}:${FILE}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 });
const parse = (text: string, path = FILE) => ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
const ast = parse(src), old = parse(base);
function walk(node: ts.Node, predicate: (n: ts.Node) => boolean): ts.Node[] {
  const out: ts.Node[] = [];
  const visit = (n: ts.Node) => { if (predicate(n)) out.push(n); ts.forEachChild(n, visit); };
  visit(node); return out;
}
function fn(file: ts.SourceFile, name: string): ts.FunctionDeclaration {
  const found = file.statements.filter(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
  expect(found, `função real ${name}`).toHaveLength(1); return found[0] as ts.FunctionDeclaration;
}
function binding(file: ts.SourceFile, name: string): ts.VariableDeclaration {
  const found = walk(file, n => ts.isVariableDeclaration(n) && (
    (ts.isIdentifier(n.name) && n.name.text === name) ||
    (ts.isArrayBindingPattern(n.name) && n.name.elements.some(e => ts.isBindingElement(e) && ts.isIdentifier(e.name) && e.name.text === name))));
  expect(found, `binding real ${name}`).toHaveLength(1); return found[0] as ts.VariableDeclaration;
}
function plain(n: ts.Node, file: ts.SourceFile) { return n.getText(file).replace(/^export\s+(?:default\s+)?/, ''); }
const main = fn(ast, 'EmprestimoDetalhes');
const returns = main.body!.statements.filter(ts.isReturnStatement);
expect(returns).toHaveLength(1);
const primaryReturn = returns[0];
function evaluate(code: string, expression: string, extra: Record<string, any> = {}) {
  const denied = () => { throw Error('135: efeito externo proibido'); };
  const storage = { getItem: denied, setItem: denied, removeItem: denied, clear: denied };
  const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React }, reportDiagnostics: true });
  expect(js.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error)).toEqual([]);
  const ctx = createContext({ React, fetch: denied, XMLHttpRequest: denied, WebSocket: denied,
    require: denied, process: undefined, localStorage: storage, sessionStorage: storage,
    window: { open: denied }, navigator: {}, document: new Proxy({}, { get: denied }),
    setTimeout: denied, setInterval: denied, ...extra }, { codeGeneration: { strings: false, wasm: false } });
  return new Script(`${js.outputText}\n;(${expression})`).runInContext(ctx, { timeout: 1000 });
}
const financeAst = parse(readFileSync(resolve(ROOT, 'shared/finance.ts'), 'utf8'), 'shared/finance.ts');
const finance = evaluate(['formatarMoeda', 'formatarData'].map(n => plain(fn(financeAst, n), financeAst)).join('\n'), '({formatarMoeda,formatarData})', { TIME_ZONE_BRASILIA: 'America/Sao_Paulo' });
const presAst = parse(readFileSync(resolve(ROOT, 'client/src/lib/obrigacoes51Apresentacao.ts'), 'utf8'), 'presentation.ts');
const presentation = evaluate(presAst.statements.filter(n => ts.isFunctionDeclaration(n) || ts.isVariableStatement(n)).map(n => plain(n, presAst)).join('\n'), '({contagensParcelas51,arquivada51,statusParcela51,statusContrato51,referenciaMonetaria51,REFERENCIA51})');
const pureCode = ['moedaFicha109', 'dataCivilLocal79'].map(n => plain(fn(ast, n), ast)).join('\n');
const pure = evaluate(pureCode, '({moedaFicha109,dataCivilLocal79})', finance);

type El = React.ReactElement<any>;
function nodes(tree: any, predicate: (e: El) => boolean = () => true): El[] {
  if (Array.isArray(tree)) return tree.flatMap(e => nodes(e, predicate));
  if (!React.isValidElement(tree)) return [];
  const e = tree as El;
  return [...(predicate(e) ? [e] : []), ...nodes(e.props.children, predicate)];
}
function text(tree: any): string {
  if (Array.isArray(tree)) return tree.map(text).join('');
  if (React.isValidElement(tree)) return text((tree as El).props.children);
  return typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
}
function one(tree: any, predicate: (e: El) => boolean): El {
  const found = nodes(tree, predicate); expect(found).toHaveLength(1); return found[0];
}
function area(tree: any, label: string) { return one(tree, e => e.props['aria-label'] === label); }
function ancestorPath(tree: any, target: El, parents: El[] = []): El[] | null {
  if (Array.isArray(tree)) { for (const e of tree) { const p = ancestorPath(e, target, parents); if (p) return p; } return null; }
  if (!React.isValidElement(tree)) return null;
  if (tree === target) return parents;
  return ancestorPath((tree as El).props.children, target, [...parents, tree as El]);
}
class Hooks {
  cursor = 0; state: any[] = []; effects: (() => void)[] = []; writes: any[] = [];
  useState = (initial: any) => {
    const i = this.cursor++; if (!(i in this.state)) this.state[i] = typeof initial === 'function' ? initial() : initial;
    return [this.state[i], (v: any) => { this.writes.push([i, v]); this.state[i] = typeof v === 'function' ? v(this.state[i]) : v; }];
  };
  useEffect = (effect: () => void) => { this.effects.push(effect); };
  render(component: () => any) { this.cursor = 0; const tree = component(); this.effects.splice(0).forEach(f => f()); return tree; }
}
const Button = ({ children, variant, size, ...props }: any) => React.createElement('button', props, children);
const Receipt = (p: any) => React.createElement('button', { 'data-audit': 'RecebimentoValidado', 'data-contrato': p.contratoId, 'data-parcela': p.parcelaId }, 'Receber / conferir');
const leaf = (name: string) => ({ children }: any) => React.createElement('span', { 'data-audit': name }, children);
const row = (id: number, status: string, extra = {}) => ({ id, numero_parcela: id, status, statusObrigacao: status === 'paga' || status === 'pago' ? 'paga' : status === 'cancelada' ? 'cancelada' : 'aberta', statusFinanceiroOriginal: status, obrigacaoAtual: status === 'paga' || status === 'cancelada' ? '0.00' : '100.00', componenteAdicional: '0.00', valor_original: '100.00', valor_pago: '0.00', data_vencimento: '2026-11-20', ...extra });
function loan(extra = {}) {
  return { id: 135, clienteId: 7, clienteNome: 'Nome muito longo '.repeat(12), modalidade: 'mensal', status: 'ativo', statusObrigacao: 'ativo', arquivado: false,
    totalReceber: 83.25, totalPago: 1000, valorPrincipal: 900, lucroPrevisto: 200, lucroRealizado: 30, valorJurosParcela: 10,
    obrigacaoAtual: '75.00', obrigacaoAdicional: '25.00', parcelasAbertas: 7, parcelasComAtraso: [],
    todasParcelas: [row(1, 'paga'), row(2, 'cancelada', { arquivada: true }), row(3, 'parcial')],
    proximaParcela: { id: 3, data_vencimento: '2026-11-20' }, dataVencimento: '2020-01-01', dataCriacao: '2020-01-01', taxaJuros: '10', tipoTaxa: 'mensal', ...extra };
}
function mounted(data: any = loan()) {
  const hooks = new Hooks();
  const trap = vi.fn(() => { throw Error('135: writer/refetch/storage/rede proibido'); });
  const queries: any[] = [], navigate = vi.fn();
  const query = { data, isPending: false, isLoading: false, isFetching: false, isError: false, isSuccess: true, refetch: trap };
  const leitura = { pronta: true, busy: false, erro: false, ownerId: 8, scope: { sessionScope: 'a'.repeat(64) }, geracao: { epoch: 1 }, options: { enabled: true }, conferirLeitura: () => trap };
  const extras: any = { ...finance, ...presentation, ...pure, z, idLocal79: z.number().int().positive().max(2147483647), Button, RecebimentoValidado: Receipt,
    useState: hooks.useState, useEffect: hooks.useEffect, useTranslation: () => ({ t: (k: string) => k }),
    useLocation: () => ['', navigate], useParams: () => ({ id: '135' }), idContratoAcao62: (s: string) => Number(s),
    useLeituraHistorico78: () => leitura, consultaPronta78: (q: any) => q.isSuccess && q.data !== undefined,
    fichaPropria78: (d: any) => !!d && d.id === 135, useHistoricoConsulta78: () => ({}),
    useAcoesListaEmprestimo62: vi.fn(), useComprovante79: () => ({ ocupada: false, pronta: false, erro: false, gerar: trap }), useComprovantes35Ro: () => ({}),
    lerReferenciaPreservada79: trap, badgeContrato: () => ({ variant: 'default', label: 'Ativo' }), badgeParcela: (s: string) => ({ variant: 'default', label: s }),
    rotaReparcelamentoAtual: (id: number) => `/reparcelamento?contratoId=${id}`, toast: { info: trap, error: trap, success: trap },
    trpc: { useUtils: () => new Proxy({}, { get: () => { throw Error('135: utils não pode ser acionado'); } }), configuracoes: { get: { useQuery: () => ({ data: {} }) } }, contratos: { obterDetalhes: { useQuery: (...args: any[]) => { queries.push(args); return query; } } } },
  };
  // Origem das folhas auditada em teste separado; nenhuma importação operacional.
  for (const stmt of ast.statements) if (ts.isImportDeclaration(stmt)) {
    const named = stmt.importClause?.namedBindings;
    if (named && ts.isNamedImports(named)) for (const item of named.elements) if (!(item.name.text in extras)) extras[item.name.text] = leaf(item.name.text);
  }
  extras.HistoricoAba = leaf('HistoricoAba');
  const component = evaluate(plain(main, ast), 'EmprestimoDetalhes', extras);
  return { hooks, trap, queries, navigate, render: () => hooks.render(component), receipt: Receipt };
}
function summary(data: any) {
  const section = walk(main, n => ts.isJsxElement(n) && n.openingElement.attributes.properties.some(a => ts.isJsxAttribute(a) && a.name.getText(ast) === 'aria-label' && a.initializer && ts.isStringLiteral(a.initializer) && a.initializer.text === 'Resumo do empréstimo'));
  expect(section).toHaveLength(1);
  const setAba = vi.fn(), atualizarFinanceiro = vi.fn();
  // Mesmos inicializadores APP reais, não reprodução de fórmulas.
  const locals = ['contagens', 'parcela', 'parcelasConfirmadas109', 'abertasConfirmadas109'].map(n => `const ${plain(binding(ast, n), ast)};`).join('\n');
  const render = evaluate(`${locals}\nfunction Resumo135(){return (${section[0].getText(ast)});}`, 'Resumo135', { ...finance, ...presentation, ...pure, emprestimo: data, Button, RecebimentoValidado: Receipt, setAba, atualizarFinanceiro });
  const tree = render(); return { tree, html: renderToStaticMarkup(tree), setAba, atualizarFinanceiro };
}

describe('Ficha simples135 — prova local integral e apresentação confinada', () => {
  it('inverte exatamente as 14 substituições e recupera TODOS os bytes de uma única fonte base local', () => {
    expect(MANIFEST.base).toBe(BASE);
    expect(Object.keys(MANIFEST.changes)).toEqual([FILE]);
    const changes = MANIFEST.changes[FILE]; expect(changes).toHaveLength(14);
    expect(createHash('sha256').update(base).digest('hex')).toBe(BASE_SHA);
    let inverse = src;
    for (const c of [...changes].reverse()) {
      expect(inverse.split(c.new).length - 1, `substituição inversa única: ${c.new.slice(0, 55)}`).toBe(1);
      inverse = inverse.replace(c.new, c.old);
    }
    expect(Buffer.from(inverse)).toEqual(Buffer.from(base));
    let forward = base;
    for (const c of changes) { expect(forward.split(c.old).length - 1).toBe(1); forward = forward.replace(c.old, c.new); }
    expect(Buffer.from(forward)).toEqual(Buffer.from(src));
  });
  it('hooks, queries, guardas, handlers e seleção antes do retorno principal permanecem byteiguais', () => {
    const before = fn(old, 'EmprestimoDetalhes');
    const oldReturn = before.body!.statements.filter(ts.isReturnStatement); expect(oldReturn).toHaveLength(1);
    expect(src.slice(0, primaryReturn.getStart(ast))).toBe(base.slice(0, oldReturn[0].getStart(old)));
    expect(src.slice(main.end)).toBe(base.slice(before.end));
    for (const name of ['parcela', 'atualizarFinanceiro', 'handleWhatsApp', 'handleGerarComprovante', 'filtroStatus', 'aba']) expect(binding(ast, name).getText(ast)).toBe(binding(old, name).getText(old));
  });
  it('CTA mantém origem, props, seleção e mesma ausência sem fallback financeiro', () => {
    const receipt = (file: ts.SourceFile) => walk(file, n => ts.isJsxSelfClosingElement(n) && n.tagName.getText(file) === 'RecebimentoValidado').map(n => n.getText(file)).sort();
    expect(receipt(ast)).toEqual(receipt(old)); expect(receipt(ast)).toHaveLength(2);
    const imports = ast.statements.filter(ts.isImportDeclaration).filter(n => n.importClause?.namedBindings?.getText(ast).includes('RecebimentoValidado'));
    expect(imports).toHaveLength(1); expect((imports[0].moduleSpecifier as ts.StringLiteral).text).toBe('@/components/RecebimentoValidado');
    for (const [rows, selected] of [ [[row(1, 'paga'), row(2, 'cancelada'), row(3, 'parcial')], 3], [[row(1, 'pago'), row(2, 'paga')], 1], [[row(1, 'cancelada')], null], [[], null], [[row(1, 'paga'), row(2, 'atrasada'), row(3, 'pendente')], 2] ] as any) {
      const m = mounted(loan({ todasParcelas: rows })); const tree = m.render();
      const ctas = nodes(area(tree, 'Resumo do empréstimo'), e => e.type === Receipt);
      expect(ctas).toHaveLength(selected === null ? 0 : 1);
      if (selected !== null) expect(ctas[0].props).toMatchObject({ contratoId: 135, parcelaId: selected, permitirRenovacao: true, revalidarSessaoAoMontar: false });
      else expect(text(tree)).toContain('nenhuma parcela será escolhida pelo atalho');
      expect(m.trap).not.toHaveBeenCalled();
    }
  });
  it.each([83.25, '0.00', 0, '9999999999.99', null, undefined, '', 'NaN', Infinity])('saldo %s vem só de totalReceber/moedaFicha109, sem derivar capital ou pago', totalReceber => {
    const fixture: any = loan({ totalReceber });
    const touched: string[] = [];
    for (const name of ['totalPago', 'valorPrincipal', 'lucroPrevisto', 'lucroRealizado', 'valorJurosParcela', 'obrigacaoAtual', 'obrigacaoAdicional', 'dataVencimento']) Object.defineProperty(fixture, name, { get() { touched.push(name); throw Error(`acesso proibido no resumo: ${name}`); } });
    const s = summary(fixture);
    const balance = nodes(s.tree, e => e.type === 'p')[0];
    expect(text(balance)).toBe(pure.moedaFicha109(totalReceber));
    expect(touched).toEqual([]); expect(s.html).not.toContain('NaN');
  });
  it.each([
    [null, 'Sem parcela em aberto'], [undefined, 'Vencimento não confirmado'], [{}, 'Vencimento não confirmado'],
    [{ data_vencimento: null }, 'Vencimento não confirmado'], [{ data_vencimento: undefined }, 'Vencimento não confirmado'],
    [{ data_vencimento: '' }, 'Vencimento não confirmado'], [{ data_vencimento: '2026-02-30' }, 'Vencimento não confirmado'],
    [{ data_vencimento: '2025-02-29' }, 'Vencimento não confirmado'], [{ data_vencimento: '0000-01-01' }, 'Vencimento não confirmado'],
    [{ data_vencimento: '2026-13-01' }, 'Vencimento não confirmado'], [{ data_vencimento: '2026-01-00' }, 'Vencimento não confirmado'],
    [{ data_vencimento: '2026-01-01T00:00:00Z' }, 'Vencimento não confirmado'], [{ data_vencimento: new Date(NaN) }, 'Vencimento não confirmado'],
    [{ data_vencimento: '2024-02-29' }, '29/02/2024'], [{ data_vencimento: '2026-11-20' }, '20/11/2026'],
  ])('próxima parcela %j distingue null/undefined e valida civil sem inventar data/quitação', (proximaParcela, expected) => {
    const s = summary(loan({ proximaParcela }));
    const date = nodes(s.tree, e => e.type === 'p' && String(e.props.className).includes('break-words'))[1];
    expect(text(date)).toBe(expected); expect(s.html).not.toMatch(/Invalid Date|NaN|Quitado/);
    expect(text(s.tree)).toContain('Ausência de vencimento não confirma quitação.');
    expect(text(s.tree)).not.toContain('01/01/2020');
  });
  it.each([0, 7, undefined, null, -1, 1.5, '7', Number.MAX_SAFE_INTEGER + 1])('contagem aberta %s independente do capital, pago e contagem de linhas', parcelasAbertas => {
    const fixture = loan({ parcelasAbertas, totalPago: 9999999, valorPrincipal: 0 }); const before = JSON.stringify(fixture);
    const s = summary(fixture); const valid = typeof parcelasAbertas === 'number' && Number.isSafeInteger(parcelasAbertas) && parcelasAbertas >= 0;
    expect(text(s.tree)).toContain(valid ? `${parcelasAbertas} em aberto` : 'Contagem não confirmada');
    expect(text(s.tree)).toContain('1 pagas reais · 3 no total'); expect(JSON.stringify(fixture)).toBe(before);
  });
  it('lista ausente não vira contagem zero e cancelamento/arquivo não fabricam pagamento', () => {
    for (const todasParcelas of [undefined, null]) expect(text(summary(loan({ todasParcelas })).tree)).toContain('Lista de parcelas não confirmada');
    const rows = [row(1, 'paga', { arquivada: true }), row(2, 'cancelada'), row(3, 'parcial'), row(4, 'paga', { statusObrigacao: 'cancelada' })];
    expect(text(summary(loan({ todasParcelas: rows })).tree)).toContain('1 pagas reais · 4 no total');
  });
  it('Ver parcelas chama só setAba(detalhes), sem refetch, writer, navegação ou callback operacional', () => {
    const m = mounted(); let tree = m.render(); const baselineQueries = m.queries.length;
    const b = one(area(tree, 'Resumo do empréstimo'), e => e.type === Button && text(e) === 'Ver parcelas');
    b.props.onClick(); expect(m.hooks.writes).toEqual([[0, 'detalhes']]);
    expect(m.queries).toHaveLength(baselineQueries); expect(m.navigate).not.toHaveBeenCalled(); expect(m.trap).not.toHaveBeenCalled();
    tree = m.render(); expect(nodes(tree, e => e.type === 'table')).toHaveLength(1);
    const isolated = summary(loan()); one(isolated.tree, e => e.type === Button && text(e) === 'Ver parcelas').props.onClick();
    expect(isolated.setAba).toHaveBeenCalledTimes(1); expect(isolated.setAba).toHaveBeenCalledWith('detalhes');
    expect(isolated.atualizarFinanceiro).not.toHaveBeenCalled();
  });
  it('default etiqueta é Resumo; abas e filtros preservam estados e seleção real', () => {
    const rows = [row(1, 'paga'), row(2, 'cancelada', { arquivada: true }), row(3, 'parcial'), row(4, 'pendente'), row(5, 'atrasada'), row(6, 'vencendo_hoje')];
    const m = mounted(loan({ todasParcelas: rows })); let tree = m.render();
    const nav = area(tree, 'Seções da ficha'); expect(nodes(nav, e => e.type === 'button').map(e => [text(e), e.props['aria-pressed']])).toEqual([['Resumo', true], ['Parcelas / Detalhes', false], ['Comprovante', false], ['Histórico', false]]);
    expect(nodes(tree, e => e.type === 'table')).toHaveLength(0);
    one(nav, e => e.type === 'button' && text(e) === 'Parcelas / Detalhes').props.onClick(); tree = m.render();
    for (const [label, ids] of [['Todas', [1,2,3,4,5,6]], ['Pendentes', [4]], ['Pagas', [1]], ['Atrasadas', [5]], ['Canceladas', [2]], ['Arquivadas', [2]]] as any) {
      const group = area(tree, 'Filtrar parcelas por estado');
      one(group, e => e.type === 'button' && text(e) === label).props.onClick(); tree = m.render();
      const tbody = one(tree, e => e.type === 'tbody');
      expect(nodes(tbody, e => e.type === 'tr').map(e => text(nodes(e, n => n.type === 'td')[0]))).toEqual(ids.map((id: number) => `#${id}`));
      expect(nodes(area(tree, 'Filtrar parcelas por estado'), e => e.props['aria-pressed'] === true).map(text)).toEqual([label]);
    }
    expect(m.trap).not.toHaveBeenCalled();
  });
  it('destinos62 únicos em TODAS as abas, fora de details/hidden e sem precisar abrir', () => {
    const m = mounted(); let tree = m.render();
    for (const tab of ['Resumo', 'Parcelas / Detalhes', 'Comprovante', 'Histórico']) {
      one(area(tree, 'Seções da ficha'), e => e.type === 'button' && text(e) === tab).props.onClick(); tree = m.render();
      for (const id of ['manutencao-financeira', 'receber-conferir', 'editar-obrigacao', 'reparcelar', 'cancelar-arquivar']) {
        const target = one(tree, e => e.props.id === id);
        const path = [...ancestorPath(tree, target)!, target];
        expect(path.some(e => e.type === 'details' || e.props.hidden || e.props['aria-hidden'] === true || /(?:^|\s)(hidden|sm:hidden|md:hidden|lg:hidden)(?:\s|$)/.test(e.props.className ?? ''))).toBe(false);
      }
    }
    expect(m.trap).not.toHaveBeenCalled();
  });
  it('details nativos mantêm conteúdos DOM; abrir não usa estado/key/toggle nem remonta CTA', () => {
    const m = mounted(); const tree = m.render();
    const details = nodes(tree, e => e.type === 'details'); expect(details).toHaveLength(2);
    expect(details.map(e => text(nodes(e, n => n.type === 'summary')[0]))).toEqual(['Composição e encargos', 'Valores e detalhes do contrato']);
    for (const d of details) {
      expect(d.key).toBeNull(); expect(d.props.onToggle).toBeUndefined(); expect(d.props.onClick).toBeUndefined(); expect(d.props.open).toBeUndefined();
      expect(nodes(d, e => e.type === 'summary')).toHaveLength(1); expect(nodes(d, e => e.type === Receipt)).toHaveLength(0);
    }
    const html = renderToStaticMarkup(tree); expect(html.match(/<details/g)).toHaveLength(2);
    expect(html).toContain('Juros por Atraso'); expect(html).toContain('Lucro Previsto'); expect(html).toContain('Obrigação registrada51:');
    const receipt = one(area(tree, 'Resumo do empréstimo'), e => e.type === Receipt);
    expect(ancestorPath(tree, receipt)!.some(e => e.type === 'details')).toBe(false); expect(receipt.key).toBeNull();
    // Não simulamos reconciliação/browser: garantia é estrutura nativa estável,
    // children incondicionais e ausência de controlador de abertura APP.
    const detailAst = walk(main, n => ts.isJsxElement(n) && n.openingElement.tagName.getText(ast) === 'details') as ts.JsxElement[];
    expect(detailAst).toHaveLength(2);
    for (const d of detailAst) expect(d.openingElement.attributes.properties.every(a => ts.isJsxAttribute(a) && a.name.getText(ast) === 'className')).toBe(true);
    const again = m.render(); expect(nodes(again, e => e.type === 'details').map(e => [e.type, e.key, text(e)])).toEqual(details.map(e => [e.type, e.key, text(e)]));
    expect(m.trap).not.toHaveBeenCalled();
  });
  it('classes mobile/desktop reais mantêm quebra, grade, área de toque e scroll de tabela', () => {
    const m = mounted(); let tree = m.render();
    const tokens = (e: El) => String(e.props.className ?? '').split(/\s+/);
    expect(tokens(one(tree, e => e.type === 'h1'))).toEqual(expect.arrayContaining(['text-2xl', 'sm:text-3xl', 'break-words', '[overflow-wrap:anywhere]']));
    const s = area(tree, 'Resumo do empréstimo'); expect(tokens(s)).toEqual(expect.arrayContaining(['p-4', 'sm:p-6']));
    expect(nodes(s, e => tokens(e).includes('sm:grid-cols-3'))).toHaveLength(1);
    const receive = one(s, e => e.props.id === 'receber-conferir'); expect(tokens(receive)).toEqual(expect.arrayContaining(['flex-col', 'sm:flex-row', '[&>button]:min-h-11', '[&>button]:w-full', 'sm:[&>button]:w-auto']));
    const actions = area(tree, 'Outras ações do empréstimo'); expect(nodes(actions, e => tokens(e).includes('lg:grid-cols-3')).map(tokens)[0]).toEqual(expect.arrayContaining(['grid-cols-1', 'sm:grid-cols-2', '[&_button]:min-h-11', '[&_button]:whitespace-normal']));
    one(area(tree, 'Seções da ficha'), e => e.type === 'button' && text(e) === 'Parcelas / Detalhes').props.onClick(); tree = m.render();
    expect(nodes(tree, e => tokens(e).includes('overflow-x-auto'))).toHaveLength(1);
    expect(nodes(area(tree, 'Filtrar parcelas por estado'), e => e.type === 'button').every(e => tokens(e).includes('min-h-10'))).toBe(true);
    expect(m.trap).not.toHaveBeenCalled();
  });
});
