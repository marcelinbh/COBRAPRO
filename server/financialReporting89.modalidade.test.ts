import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as ts from "typescript";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import { DATA_GENERATION_KEY131 } from "../shared/dataGeneration131";

/** NOVO teste89; não importa routers, DB, SDK, ENV nem inicialização APP.
 * O loader transpila/executa os módulos REAIS de uma allowlist pura. Não reescreve
 * funções de relatório, prova51, projeção, paginação ou matemática.
 * O original87 completo está pinado no fim deste arquivo; ambos usam os mesmos helpers.
 * Preparado sem execução: RED/GREEN abaixo são expectativas, não resultados de gates. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGINAL_SHA256 = "c17ca022276d1874094d7059e82790d467210a819236ba742bf0f289bf8b8f88";
const READER = "server/financialReporting.ts";
const ALLOW = new Set([
  "server/services/emprestimosExcluidos145.ts", "server/services/dataGeneration131.ts",
  "shared/emprestimosExcluidos145.ts", "shared/dataGeneration131.ts", "shared/promessas143.ts",
  READER, "server/services/obrigacoes51Leitura.ts", "server/services/emprestimosLeitura.ts",
  "shared/obrigacoes51.ts", "shared/obrigacoes51Projection.ts", "shared/parcelasCalendar.ts",
  "shared/reporting.ts", "shared/dashboardPortfolio.ts", "shared/finance.ts", "shared/caixa.ts",
]);
function realModules(original = false) {
  const cache = new Map<string, any>();
  function load(relative: string): any {
    if (!ALLOW.has(relative)) throw new Error(`Módulo fora da allowlist inerte: ${relative}`);
    if (cache.has(relative)) return cache.get(relative).exports;
    const source = original && relative === READER ? ORIGINAL_SOURCE : readFileSync(path.join(ROOT, relative), "utf8");
    const compiled = ts.transpileModule(source, {
      fileName: relative,
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    });
    const module = { exports: {} as any };
    cache.set(relative, module);
    const inertRequire = (specifier: string) => {
      if (specifier === "@trpc/server") return { TRPCError };
      if (specifier === "zod") return { z };
      if (specifier === "node:crypto") return { createHash };
      if (specifier === "node:util") return { isDeepStrictEqual };
      if (!specifier.startsWith(".")) throw new Error(`Import externo proibido: ${specifier}`);
      const dependency = path.posix.normalize(path.posix.join(path.posix.dirname(relative), `${specifier}.ts`));
      return load(dependency);
    };
    new Function("require", "module", "exports", compiled.outputText)(inertRequire, module, module.exports);
    return module.exports;
  }
  return { reader: load(READER), proof: load("server/services/obrigacoes51Leitura.ts") };
}
const UID = 41, A = 25, B = 1;
const HOJE = "2026-11-10";
const INPUT = { inicio: HOJE, fim: HOJE, modalidade: "diario", clienteId: 16 };
type Row = Record<string, any>;
type Query = { tabela: string; colunas: string; count?: string; inicio: number; fim: number; filtros: { metodo: string; coluna: string; valor: any }[] };
type Options = {
  recusas?: Record<number, Row>;
  ignoreContractIn?: boolean;
  restError?: (q: Query) => boolean;
  alterRows?: (q: Query, rows: Row[]) => Row[];
  alterRPC?: (data: Row, cid: number, call: number) => any;
};
const parcela = (extra: Row = {}): Row => ({ id: 250, user_id: UID, contrato_id: A, cliente_id: 16,
  numero_parcela: 1, valor: "100.00", valor_original: "100.00", saldo_residual: "0.00", valor_multa: "0.00",
  status: "pendente", data_vencimento: HOJE, ...extra });
function fixture(): Record<string, Row[]> {
  return {
    contratos: [
      { id: B, user_id: UID, cliente_id: 16, modalidade: "mensal", status: "ativo", valor_principal: "100.00", data_inicio: "2026-10-01" },
      { id: A, user_id: UID, cliente_id: 16, modalidade: "diario", status: "ativo", valor_principal: "100.00", data_inicio: "2026-10-01" },
    ],
    clientes: [{ id: 16, user_id: UID, nome: "Cliente sintético89", ativo: true }, { id: 2, user_id: UID, nome: "Outro sintético89", ativo: false }],
    parcelas: [parcela({ id: 10, contrato_id: B, status: "parcial" }), parcela(),
      parcela({ id: 251, numero_parcela: 2, status: "paga", data_vencimento: "2026-10-01" })],
    contas_caixa: [{ id: 7, user_id: UID }],
    transacoes_caixa: [
      { id: 1, user_id: UID, conta_caixa_id: 7, tipo: "entrada", categoria: "pagamento_parcela", valor: "60.00", data_transacao: HOJE, contrato_id: B, parcela_id: 10 },
      { id: 2, user_id: UID, conta_caixa_id: 7, tipo: "entrada", categoria: "pagamento_parcela", valor: "30.00", data_transacao: HOJE, contrato_id: A, parcela_id: 250 },
      { id: 3, user_id: UID, conta_caixa_id: 7, tipo: "saida", categoria: "despesa_operacional", valor: "7.00", data_transacao: "2026-10-01", contrato_id: null, parcela_id: null },
    ],
    configuracoes: [{ id: 2, user_id: null, chave: DATA_GENERATION_KEY131, valor: JSON.stringify({ generation: 8, maintenance: false }) }, { id: 1, user_id: UID, chave: "nomeEmpresa", valor: "Empresa sintética89" }],
  };
}
const residual = { code: "23514", message: "51 residual parcial ambíguo", details: null, hint: null };
function transporte(tabelas = fixture(), options: Options = {}) {
  const consultas: (Query & { ids: number[] })[] = [];
  const events: Row[] = [];
  const rpcCalls: { cid: number; call: number }[] = [];
  const counts = new Map<number, number>();
  const fonte = {
    async rpc(name: string, args: Row) {
      if (name === "rpc_marcadores_emprestimos_excluidos145") {
        expect(args).toEqual({ p_user_id: UID, p_generation: 8, p_after: 0, p_limite: 500, p_corte: null, p_contrato_ids: null });
        return { data: { ownerId: UID, generation: 8, corte: HOJE + "T12:00:00Z", total: 0, itens: [], nextAfter: null }, error: null, status: 200 };
      }
      expect(name).toBe("rpc_estado_obrigacoes51");
      expect(Object.keys(args).sort()).toEqual(["p_contrato_id", "p_user_id"]);
      expect(args.p_user_id).toBe(UID);
      const cid = args.p_contrato_id, call = (counts.get(cid) ?? 0) + 1;
      counts.set(cid, call); rpcCalls.push({ cid, call }); events.push({ type: "rpc", cid });
      const refusal = options.recusas?.[cid];
      if (refusal) return { data: null, error: structuredClone(refusal), status: refusal.code === "42501" ? 403 : 400 };
      const parent = tabelas.contratos.find(c => c.id === cid);
      expect(parent?.user_id).toBe(UID);
      // Envelope sintético, nunca substitui validadores/prova51. Valor110 é autoritativo,
      // deliberadamente diferente de valor_original100; irmã paga é zero, não receita.
      const rows = tabelas.parcelas.filter(p => p.contrato_id === cid).map(p => ({
        parcelaId: p.id, statusFinanceiroOriginal: p.status,
        statusObrigacao: p.status === "paga" ? "paga" : "aberta",
        obrigacaoAtual: p.status === "paga" ? "0.00" : p.id === 250 ? "110.00" : "1.00",
        componenteAdicional: "0.00", arquivada: p.id === 251,
      }));
      const data = { versao: "obrigacoes51_v1", userId: UID, contratoId: cid,
        statusObrigacao: rows.some(p => p.statusObrigacao === "aberta") ? "ativo" : "quitado",
        arquivado: false, obrigacaoAdicional: "0.00", parcelas: rows };
      return options.alterRPC ? options.alterRPC(structuredClone(data), cid, call) : { data, error: null };
    },
    from(tabela: string) {
      if (!Object.hasOwn(tabelas, tabela)) throw new Error(`Tabela não prevista: ${tabela}`);
      const q: Query = { tabela, colunas: "", inicio: 0, fim: 999, filtros: [] };
      const builder: any = {
        select(colunas: string, config: Row = {}) { q.colunas = colunas; q.count = config.count; return builder; },
        limit(n: number) { q.fim = n - 1; return builder; },
        abortSignal() { return builder; },
        order(coluna: string) { expect(coluna).toBe("id"); return builder; },
        range(inicio: number, fim: number) { q.inicio = inicio; q.fim = fim; return builder; },
        then(resolve: any, reject: any) {
          if (!(q.tabela === "configuracoes" && q.colunas === "valor")) expect(q.count).toBe("exact"); expect(q.colunas).not.toContain("*"); expect(q.colunas).not.toContain("(");
          if (options.restError?.(q)) return Promise.resolve({ data: null, error: { code: "42501" }, count: null }).then(resolve, reject);
          const financial = q.tabela === "parcelas" && q.colunas.includes("numero_parcela");
          let rows = tabelas[tabela].filter(row => q.filtros.every(f => {
            if (financial && options.ignoreContractIn && f.metodo === "in" && f.coluna === "contrato_id") return true;
            if (f.metodo === "is") return row[f.coluna] === f.valor;
            if (f.metodo === "eq") return row[f.coluna] === f.valor;
            if (f.metodo === "in") return f.valor.includes(row[f.coluna]);
            if (f.metodo === "gte") return row[f.coluna] >= f.valor;
            if (f.metodo === "lte") return row[f.coluna] <= f.valor;
            throw new Error(`Filtro proibido: ${f.metodo}`);
          })).sort((a, b) => a.id - b.id).map(row => ({ ...row }));
          rows = options.alterRows ? options.alterRows(q, rows) : rows;
          const count = rows.length;
          const data = rows.slice(q.inicio, q.fim + 1).map(row => Object.fromEntries(q.colunas.split(",").map(c => c.trim()).map(c => [c, row[c]])));
          consultas.push({ ...structuredClone(q), ids: data.map(p => p.id) });
          events.push({ type: "rest", tabela, colunas: q.colunas, ids: data.map(p => p.id) });
          return Promise.resolve({ data, error: null, count }).then(resolve, reject);
        },
      };
      for (const metodo of ["eq", "in", "gte", "lte", "is"]) builder[metodo] = (coluna: string, valor: any) => {
        q.filtros.push({ metodo, coluna, valor: structuredClone(valor) }); return builder;
      };
      for (const metodo of ["insert", "update", "delete", "upsert"]) builder[metodo] = () => { throw new Error(`Writer proibido: ${metodo}`); };
      return builder;
    },
  };
  return { fonte, consultas, events, rpcCalls, tabelas };
}
const financialQueries = (rest: ReturnType<typeof transporte>) => rest.consultas.filter(q => q.tabela === "parcelas" && q.colunas.includes("numero_parcela"));
const ledgerQueries = (rest: ReturnType<typeof transporte>) => rest.consultas.filter(q => ["contas_caixa", "transacoes_caixa"].includes(q.tabela));
function unavailable(section: any) {
  expect(section).toMatchObject({ status: "indisponivel", completo: false });
  expect(section).not.toHaveProperty("dados");
}
function validatedDebt(section: any, amount = 110) {
  expect(section).toMatchObject({ status: "validado", completo: true, dados: { aberto: amount, abertoCentavos: amount * 100 } });
}
async function report(reader: any, rest: ReturnType<typeof transporte>, input: Row = INPUT) {
  return reader.lerRelatorioFinancialReporting(rest.fonte, UID, input, HOJE);
}
beforeEach(() => vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Rede real proibida no teste89"); })));
afterEach(() => vi.unstubAllGlobals());


// Oráculo ESTRUTURAL por blocos: nunca é usado como fonte executável.
// Não alega inversa byte-a-byte da base89 indisponível sem git. O pin87 inteiro
// permanece abaixo. Só os blocos145 explicitamente revisados podem diferir;
// cada um tem SHA fixo, e todos os demais continuam literalmente iguais ao87.
const BLOCOS145_SHA256: Record<string, string> = {
  "import:../shared/obrigacoes51:value": "a870d5ce760720a7bc811cb36d4e532ba06415bd38ffcb80a77a0de93c42de27",
  "listarPaginasFinancialReporting": "35c22b17e18facd95b0e575d6628938601141a7be2c0dc1e204d7bedb4ed5b85",
  "ProjecaoFinancialReporting145": "131e88272db05c6f6ac874e760e720673a27ad2e11bc23d4ed3cad2a0d5472b4",
  "SEMANTICA_OPERACIONAL145": "5047893d50d3a1bf93068fc51c15b7248044792b1e3d0b2d17944a9d50f1a3aa",
  "revisaoOperacional145": "01d6cb7f64342a48cb898ebe809fcfbd39fa5a06a21f05856ca7037701335890",
  "comProjecaoFinancialReporting145": "c38b4890f12bd134c2d651b86eff083d7eea883062b4263cb86f2f1040dfa071",
  "ledgerProjetado145": "ba7bb10d821d663c8b3389c737d89ab7fca48391c15ca997e9e070086ec09ecf",
  "lerScoreFinancialReportingOperacional145": "5ff35b9de5b2ac1af2819d681666cf408118fd9dd6cdd222e9d197cdcfd2e6ff",
  "InputFinancialReporting": "7c919c14c53cd0aa1fabe1687fc59b8bdfe133768b88f317f2396c7d5cd55f1e",
  "lerRelatorioFinancialReporting": "3103918b807e2e071c723369238a0d0f47d9dfa261374bba6686e17713b689bb",
  "lerRelatorioFinancialReportingOperacional145": "cf4ad8f9b7ed4bd131c9f3b42ff89752547eb6639f76618bdc75840f36a9c377",
  "montarRelatorioFinancialReporting": "c7612450b4a76dfe04ef36534024dc3da35a391e917ea930ba6bae5250e51238",
  "gerarPreviewRelatorioDiario": "2fb8fdf2aa1974dff801370ca1c29cccae801bc1fd89ec8ff3fc900ca16592e5",
  "gerarPreviewRelatorioDiarioOperacional145": "720dc83d9970c5d742ae56f9baaeeccc9d76c325ef555277397b7ca9b47b5cdc",
  "gerarPreviewRelatorioDiarioReal": "a923c5082b0da48ab435cd64f88899d5af06caeebb469f48f2ebfbe025983d78",
  "montarPreviewRelatorioDiario": "bf2de8be29a81e13dcd25f729ce19b9e534b41af927e1fc163f85f956ea25996"
};
const statementKey145 = (n: ts.Statement) => ts.isImportDeclaration(n)
  ? `import:${(n.moduleSpecifier as ts.StringLiteral).text}:${n.importClause?.isTypeOnly ? "type" : "value"}`
  : (n as any).name?.text ?? (ts.isVariableStatement(n) ? n.declarationList.declarations.map(d => d.name.getText()).join(",") : "?");
function verificarBlocos145(candidate: string) {
  const statements = (source: string) => ts.createSourceFile(READER, source, ts.ScriptTarget.Latest, true).statements;
  const actual = statements(candidate), baseline = statements(ORIGINAL_SOURCE);
  const changed = new Set(Object.keys(BLOCOS145_SHA256));
  expect(actual.map(statementKey145).length).toBe(new Set(actual.map(statementKey145)).size);
  for (const [key, hash] of Object.entries(BLOCOS145_SHA256)) {
    const node = actual.find(n => statementKey145(n) === key);
    expect(node, key).toBeDefined();
    expect(createHash("sha256").update(node!.getText()).digest("hex"), key).toBe(hash);
  }
  const outside = (source: string) => statements(source).filter(n => !changed.has(statementKey145(n))).map(n => n.getText());
  expect(outside(candidate)).toEqual(outside(ORIGINAL_SOURCE));
}

describe("89 relatório — prova causal com leitor e helper reais", () => {
  it("pina original87 e protege blocos fora dos deltas89/145 explicitamente fixados", () => {
    expect(createHash("sha256").update(ORIGINAL_SOURCE).digest("hex")).toBe(ORIGINAL_SHA256);
    const candidate = readFileSync(path.join(ROOT, READER), "utf8");
    verificarBlocos145(candidate);
  });

  it.each([
    ["ledger protegido", "const contasProprias = new Set(contaIds);", "const contasProprias = new Set<number>();"],
    ["guard owner protegido", "row.user_id === userId && lote.includes(row.conta_caixa_id)", "true"],
    ["envelope145 fixado", "resposta.error !== null", "resposta.error"],
    ["wrapper145 fixado", "return montarRelatorioFinancialReporting(fonte, userId, input, hoje);", "return null;"],
  ])("oráculo recusa mutação sintética %s sem tocar APP", (_caso, before, after) => {
    const candidate = readFileSync(path.join(ROOT, READER), "utf8");
    expect(candidate).toContain(before);
    expect(() => verificarBlocos145(candidate.replace(before, after))).toThrow();
  });
  it("oráculo recusa declaração não autorizada", () => {
    const candidate = readFileSync(path.join(ROOT, READER), "utf8");
    expect(() => verificarBlocos145(candidate + "\nconst intruso = true;\n")).toThrow();
  });

  it("RED original: recusa de B fora da modalidade impede A; GREEN candidato: A110 com ledger idêntico incluindo B", async () => {
    const original = realModules(true).reader, candidate = realModules().reader;
    const redRest = transporte(fixture(), { recusas: { [B]: residual } });
    const greenRest = transporte(fixture(), { recusas: { [B]: residual } });
    const frozen = structuredClone(greenRest.tabelas);
    const red = await report(original, redRest), green = await report(candidate, greenRest);
    for (const section of [red.dividas, red.projecao, red.extrato]) unavailable(section);
    expect(red.completo).toBe(false); expect(redRest.rpcCalls.some(c => c.cid === B)).toBe(true);
    expect(financialQueries(redRest).every(q => !q.filtros.some(f => f.coluna === "contrato_id"))).toBe(true);
    expect(green.completo).toBe(true);
    for (const section of [green.dividas, green.projecao, green.extrato]) validatedDebt(section);
    expect(green.dividas.dados.parcelas).toMatchObject([{ id: 250, contratoId: A, obrigacaoAtual: "110.00", valorOriginal: "100.00" }]);
    expect(green.projecao.dados.parcelas.map((p: Row) => p.id)).toEqual([250]);
    expect(green.extrato.dados.parcelas.map((p: Row) => p.id)).toEqual([250, 251]);
    // Dívida do extrato é selecionada, recebimentos do cliente continuam multimodal.
    expect(green.extrato.dados.recebidoPeriodo).toBe(90);
    expect(green.extrato.dados.movimentosPeriodo.map((p: Row) => p.contrato_id)).toEqual([B, A]);
    expect(green.ledger).toEqual(red.ledger); expect(green.fluxo).toEqual(red.fluxo);
    expect(green.vinculos).toEqual(red.vinculos);
    expect(green.ledger).toMatchObject({ status: "validado", dados: { recebido: 90, entradas: 90, saldo: 90 } });
    expect(ledgerQueries(greenRest)).toEqual(ledgerQueries(redRest));
    const financial = financialQueries(greenRest);
    expect(financial).toHaveLength(3);
    for (const q of financial) expect(q.filtros).toContainEqual({ metodo: "in", coluna: "contrato_id", valor: [A] });
    expect(financial[0].filtros).toContainEqual({ metodo: "gte", coluna: "data_vencimento", valor: HOJE });
    expect(financial.some(q => q.filtros.some(f => f.coluna === "status" && f.metodo === "in"))).toBe(true);
    expect(financial.some(q => q.filtros.some(f => f.coluna === "cliente_id" && f.valor === 16))).toBe(true);
    expect(greenRest.rpcCalls).toHaveLength(6); expect(greenRest.rpcCalls.every(c => c.cid === A)).toBe(true);
    const metadata = greenRest.consultas.filter(q => q.tabela === "parcelas" && q.colunas === "id, user_id, contrato_id, cliente_id");
    expect(metadata).toHaveLength(6);
    for (const q of metadata) {
      expect(q.filtros).toEqual([{ metodo: "eq", coluna: "contrato_id", valor: A }]);
      expect(q.ids).toEqual([250, 251]); // irmã paga, arquivada e fora da janela continua na prova/releitura.
    }
    const firstRPC = greenRest.events.findIndex(e => e.type === "rpc");
    expect(greenRest.events.slice(0, firstRPC).some(e => e.type === "rest" && e.tabela === "parcelas" && e.colunas.includes("numero_parcela"))).toBe(true);
    expect(greenRest.tabelas).toEqual(frozen);
  });

  it.each([
    { code: "23514", message: "51 residual parcial ambíguo" },
    { code: "42501", message: "51 vínculos próprios completos obrigatórios; sem saneamento" },
    { code: "PGRST202", message: "RPC indisponível" },
  ])("A selecionado recusado $code nunca vira parcial/zero/sucesso", async refusal => {
    const rest = transporte(fixture(), { recusas: { [A]: refusal, [B]: residual } });
    const r = await report(realModules().reader, rest);
    expect(r.completo).toBe(false);
    for (const section of [r.dividas, r.projecao, r.extrato]) unavailable(section);
    expect(r.ledger.status).toBe("validado"); expect(rest.rpcCalls.every(c => c.cid === A)).toBe(true);
  });

  it("sem modalidade, score, helper global e preview diário mantêm recusa global, não herdam sucesso de A", async () => {
    for (const original of [true, false]) {
      const reader = realModules(original).reader;
      const make = () => transporte(fixture(), { recusas: { [B]: residual } });
      const rest = make(), r = await report(reader, rest, { inicio: HOJE, fim: HOJE, clienteId: 16 });
      for (const section of [r.dividas, r.projecao, r.extrato]) unavailable(section);
      expect(r.completo).toBe(false);
      expect(financialQueries(rest).every(q => !q.filtros.some(f => f.coluna === "contrato_id"))).toBe(true);
      await expect(reader.lerScoreFinancialReporting(make().fonte, UID, HOJE)).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
      const dailyRest = make();
      await expect(reader.gerarPreviewRelatorioDiario(dailyRest.fonte, UID, HOJE)).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
      // Mesmo code131 não prova recusa financeira: exige alcançar a RPC51 de B.
      expect(dailyRest.rpcCalls.some(c => c.cid === B)).toBe(true);
      await expect(reader.lerDividasFinancialReporting(make().fonte, UID, HOJE)).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    }
  });

  it("modalidade vazia confirmada não chama parcelas/RPC/in([]), não reduz ledger e não prova total global", async () => {
    const rest = transporte(fixture(), { recusas: { [B]: residual } });
    const r = await report(realModules().reader, rest, { ...INPUT, modalidade: "semanal" });
    for (const section of [r.dividas, r.projecao, r.extrato]) {
      validatedDebt(section, 0); expect(section.dados.parcelas).toEqual([]);
    }
    expect(r.completo).toBe(true); expect(r.ledger.dados.recebido).toBe(90); expect(r.extrato.dados.recebidoPeriodo).toBe(90);
    expect(rest.consultas.filter(q => q.tabela === "parcelas")).toEqual([]); expect(rest.rpcCalls).toEqual([]);
  });

  it.each(["principal-B", "status-B", "DATE-B", "cliente-B", "nome-cliente", "ativo-cliente", "owner-contrato", "owner-cliente"])("vínculo global inválido %s não é escondido pela modalidade", async caso => {
    const tables = fixture();
    if (caso === "principal-B") tables.contratos[0].valor_principal = "inválido";
    if (caso === "status-B") tables.contratos[0].status = "inválido";
    if (caso === "DATE-B") tables.contratos[0].data_inicio = "2026-02-30";
    if (caso === "cliente-B") tables.contratos[0].cliente_id = 999;
    if (caso === "nome-cliente") tables.clientes[1].nome = "";
    if (caso === "ativo-cliente") tables.clientes[1].ativo = "true";
    const rest = transporte(tables, { alterRows: (q, rows) => {
      if (caso === "owner-contrato" && q.tabela === "contratos" && q.colunas.includes("modalidade")) rows[0].user_id = 999;
      if (caso === "owner-cliente" && q.tabela === "clientes" && q.colunas.includes("nome")) rows[0].user_id = 999;
      return rows;
    } });
    const r = await report(realModules().reader, rest);
    unavailable(r.vinculos); for (const section of [r.dividas, r.projecao, r.extrato]) unavailable(section);
    expect(r.completo).toBe(false); expect(rest.rpcCalls).toEqual([]);
    expect(financialQueries(rest)).toEqual([]); expect(r.ledger.status).toBe("validado");
  });

  it.each(["owner-irmã", "cliente-irmã", "owner-financeiro"])("A conserva guard de %s", async caso => {
    const tables = fixture();
    if (caso === "owner-irmã") tables.parcelas[2].user_id = 999;
    if (caso === "cliente-irmã") tables.parcelas[2].cliente_id = 2;
    const rest = transporte(tables, { alterRows: (q, rows) => {
      if (caso === "owner-financeiro" && q.colunas.includes("numero_parcela") && rows.length) rows[0].user_id = 999;
      return rows;
    } });
    const r = await report(realModules().reader, rest);
    for (const section of [r.dividas, r.projecao, r.extrato]) unavailable(section);
    expect(r.completo).toBe(false); expect(r.ledger.status).toBe("validado");
  });

  it.each(["envelope-extra", "payload-extra", "parcela-extra", "owner-payload", "irmã-omitida", "id-extraneous", "rede"])("prova51 real recusa %s em A", async caso => {
    const rest = transporte(fixture(), { alterRPC: data => {
      if (caso === "rede") throw new Error("Falha sintética de transporte");
      if (caso === "envelope-extra") return { data, error: null, extra: true };
      if (caso === "payload-extra") data.extra = true;
      if (caso === "parcela-extra") data.parcelas[0].extra = true;
      if (caso === "owner-payload") data.userId = 999;
      if (caso === "irmã-omitida") data.parcelas.pop();
      if (caso === "id-extraneous") data.parcelas[1].parcelaId = 999;
      return { data, error: null };
    } });
    const r = await report(realModules().reader, rest);
    for (const section of [r.dividas, r.projecao, r.extrato]) unavailable(section);
    expect(r.completo).toBe(false); expect(r.ledger.status).toBe("validado");
  });

  it("helper real reconfere a projeção e recusa alteração entre as duas RPCs", async () => {
    const rest = transporte(fixture(), { alterRPC: (data, _cid, call) => {
      if (call === 2) data.parcelas[0].obrigacaoAtual = "120.00";
      return { data, error: null };
    } });
    await expect(realModules().proof.lerEstadoVinculado51(rest.fonte, UID, A)).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    expect(rest.rpcCalls).toEqual([{ cid: A, call: 1 }, { cid: A, call: 2 }]);
  });

  it("adapter que ignora IN é recusado, não corrigido por filter tardio mesmo com B financeiramente válido", async () => {
    const rest = transporte(fixture(), { ignoreContractIn: true });
    const r = await report(realModules().reader, rest);
    for (const section of [r.dividas, r.projecao, r.extrato]) {
      unavailable(section); expect(section.motivo).toMatch(/fora da modalidade selecionada/);
    }
    expect(rest.rpcCalls.some(c => c.cid === B)).toBe(true); expect(r.completo).toBe(false);
    expect(r.ledger.dados.recebido).toBe(90);
  });

  it("erro REST42501 em dívida selecionada não vira vazio confirmado", async () => {
    const rest = transporte(fixture(), { restError: q => q.tabela === "parcelas" && q.colunas.includes("numero_parcela") });
    const r = await report(realModules().reader, rest);
    for (const section of [r.dividas, r.projecao, r.extrato]) unavailable(section);
    expect(r.completo).toBe(false); expect(r.ledger.dados.recebido).toBe(90);
  });

  it("1001 IDs selecionados com recusa do transporte não abrem consulta ampla nem total parcial", async () => {
    const tables = fixture();
    tables.contratos.push(...Array.from({ length: 1000 }, (_, i) => ({ ...tables.contratos[1], id: 1000 + i })));
    let attempts = 0;
    const rest = transporte(tables, { restError: q => {
      if (q.tabela !== "parcelas" || !q.colunas.includes("numero_parcela")) return false;
      const selected = q.filtros.find(f => f.metodo === "in" && f.coluna === "contrato_id");
      expect(selected?.valor).toHaveLength(1001);
      attempts++;
      return true; // Limite sintético; não afirma limite real de URL/SDK.
    } });
    const r = await report(realModules().reader, rest);
    for (const section of [r.dividas, r.projecao, r.extrato]) unavailable(section);
    expect(attempts).toBe(3); expect(rest.rpcCalls).toEqual([]);
    expect(r.completo).toBe(false); expect(r.ledger.dados.recebido).toBe(90);
  });

  it("ledger inteiro continua sem modalidade/cliente/status/owner-filter, inclusive divergência fora do período/categoria", async () => {
    const tables = fixture(); tables.transacoes_caixa[2].user_id = 999;
    for (const original of [true, false]) {
      const rest = transporte(tables, { recusas: { [B]: residual } });
      const r = await report(realModules(original).reader, rest);
      unavailable(r.ledger); unavailable(r.fluxo); unavailable(r.extrato); expect(r.completo).toBe(false);
      if (!original) { validatedDebt(r.dividas); validatedDebt(r.projecao); }
      const checks = rest.consultas.filter(q => q.colunas === "id, user_id, conta_caixa_id");
      expect(checks.length).toBeGreaterThan(0);
      for (const q of checks) {
        expect(q.filtros).toEqual([{ metodo: "in", coluna: "conta_caixa_id", valor: [7] }]);
        expect(q.ids).toEqual([1, 2, 3]);
      }
    }
  });

  it("extrato mantém recusa de pagamento sem contrato global confirmado", async () => {
    const tables = fixture(); tables.transacoes_caixa[0].contrato_id = 999;
    const rest = transporte(tables, { recusas: { [B]: residual } });
    const r = await report(realModules().reader, rest);
    validatedDebt(r.dividas); validatedDebt(r.projecao); unavailable(r.extrato);
    expect(r.ledger.dados.recebido).toBe(90); expect(r.completo).toBe(false);
  });

  it("1001 parcelas selecionadas mantêm paginação/count e prova completa sem ler B", async () => {
    const tables = fixture(); tables.parcelas = [tables.parcelas[0], ...Array.from({ length: 1001 }, (_, i) => parcela({ id: 1000 + i, valor: "1.00", valor_original: "1.00", numero_parcela: i + 1 }))];
    const rest = transporte(tables, { recusas: { [B]: residual } });
    const r = await report(realModules().reader, rest, { inicio: HOJE, fim: HOJE, modalidade: "diario" });
    expect(r.completo).toBe(true); validatedDebt(r.dividas, 1001); validatedDebt(r.projecao, 1001);
    expect(r.dividas.dados.parcelas).toHaveLength(1001);
    expect(rest.rpcCalls.every(c => c.cid === A)).toBe(true);
    const financial = financialQueries(rest);
    expect(financial).toHaveLength(6);
    expect(financial.filter(q => !q.filtros.some(f => f.coluna === "status")).map(q => [q.inicio, q.fim])).toEqual([[0, 499], [500, 999], [1000, 1499]]);
    for (const q of financial) expect(q.filtros).toContainEqual({ metodo: "in", coluna: "contrato_id", valor: [A] });
  });
});

// ORIGINAL87_INLINE_PIN — conteúdo completo, sem imports do APP original nem dependência de caminho externo.
const ORIGINAL_SOURCE = "import { TRPCError } from \"@trpc/server\";\nimport type { Projection51 } from \"../shared/obrigacoes51\";\nimport { lerEstadoVinculado51 } from \"./services/obrigacoes51Leitura\";\nimport { projetarParcela51 } from \"../shared/obrigacoes51Projection\";\nimport {\n  abertoCentavosRelatorio, adicionarDiasRelatorio, atrasadaRelatorio, centavosRelatorio,\n  dataRelatorio, formatarDataRelatorio, hojeRelatorio, leituraValidada,\n  reaisRelatorio, resumirDividasRelatorio, resumirLedgerRelatorio, scoreRelatorio, somarCentavosRelatorio,\n  STATUS_ABERTOS_RELATORIO, type LeituraRelatorio,\n} from \"../shared/reporting\";\n\nexport const REPORTING_PAGE_SIZE = 500;\nexport const REPORTING_MAX_PAGES = 200;\nconst COLUNAS_PARCELAS = \"id, user_id, contrato_id, cliente_id, numero_parcela, valor, valor_original, saldo_residual, valor_multa, status, data_vencimento\";\nconst COLUNAS_LEDGER = \"id, user_id, conta_caixa_id, tipo, categoria, valor, data_transacao, parcela_id, contrato_id\";\n\nfunction exigirFonte(fonte: any) {\n  if (!fonte) throw new TRPCError({ code: \"SERVICE_UNAVAILABLE\", message: \"Fonte de relatórios indisponível; valores não calculados.\" });\n  return fonte;\n}\n\n/** REST físico: DATE e ativo:boolean. Sem embeds/FKs inferidas ou writes. */\nexport async function listarFinancialReporting(fonte: any, tabela: string, colunas: string, userId: number, configurar?: (q: any) => any): Promise<any[]> {\n  return listarPaginasFinancialReporting(fonte, tabela, colunas, q => {\n    q = q.eq(\"user_id\", userId);\n    return configurar ? configurar(q) : q;\n  }, row => row.user_id === userId);\n}\n\nasync function listarPaginasFinancialReporting(fonte: any, tabela: string, colunas: string, configurar: (q: any) => any, validar: (row: any) => boolean): Promise<any[]> {\n  exigirFonte(fonte);\n  const registros: any[] = [];\n  const ids = new Set<number>();\n  let esperado: number | undefined;\n  for (let pagina = 0; pagina < REPORTING_MAX_PAGES; pagina++) {\n    let q = fonte.from(tabela).select(colunas, { count: \"exact\" }).order(\"id\", { ascending: true })\n      .range(pagina * REPORTING_PAGE_SIZE, (pagina + 1) * REPORTING_PAGE_SIZE - 1);\n    q = configurar(q);\n    const resposta = await q;\n    if (resposta.error) throw new TRPCError({ code: \"INTERNAL_SERVER_ERROR\", message: \"Falha na consulta de relatórios; valores não calculados.\" });\n    if (!Array.isArray(resposta.data) || !Number.isSafeInteger(resposta.count) || resposta.count < 0 || resposta.data.length > REPORTING_PAGE_SIZE) {\n      throw new TRPCError({ code: \"INTERNAL_SERVER_ERROR\", message: \"Completude da leitura não confirmada; relatório indisponível.\" });\n    }\n    if (esperado == null) esperado = resposta.count;\n    if (resposta.count !== esperado) throw new TRPCError({ code: \"PRECONDITION_FAILED\", message: \"A fonte mudou durante a paginação; atualize o relatório.\" });\n    for (const row of resposta.data) {\n      if (!row || !Number.isSafeInteger(row.id) || row.id <= 0 || ids.has(row.id) || !validar(row)) throw new TRPCError({ code: \"PRECONDITION_FAILED\", message: \"Leitura duplicada ou vínculo de empresa inválido; revisão necessária.\" });\n      ids.add(row.id);\n      registros.push(row);\n    }\n    if (esperado === undefined || registros.length > esperado) throw new TRPCError({ code: \"PRECONDITION_FAILED\", message: \"Contagem divergente; relatório indisponível.\" });\n    if (resposta.data.length < REPORTING_PAGE_SIZE) {\n      if (registros.length !== esperado) throw new TRPCError({ code: \"PRECONDITION_FAILED\", message: \"Leitura truncada; total incompleto não apresentado.\" });\n      return registros;\n    }\n  }\n  throw new TRPCError({ code: \"PRECONDITION_FAILED\", message: \"Limite de leitura excedido; total incompleto não apresentado.\" });\n}\n\n/** Não filtrar user_id aqui: isso esconderia lançamentos de outro tenant na\n * conta alvo. Ler somente metadados, restritos a IDs de contas já autorizadas;\n * nenhum valor, descrição ou identificador divergente é devolvido ao caller.\n * A conferência cobre o livro inteiro, antes dos filtros de período/categoria. */\nexport async function validarIntegridadeLedgerFinancialReporting(fonte: any, userId: number, contaIds: readonly number[]): Promise<void> {\n  if (contaIds.some(id => !Number.isSafeInteger(id) || id <= 0) || new Set(contaIds).size !== contaIds.length) {\n    throw new TRPCError({ code: \"PRECONDITION_FAILED\", message: \"Contas sem vínculo validado; revisão necessária.\" });\n  }\n  // Lotes pequenos evitam URLs REST excessivas, mantendo cada lote paginado.\n  for (let inicio = 0; inicio < contaIds.length; inicio += 100) {\n    const lote = contaIds.slice(inicio, inicio + 100);\n    await listarPaginasFinancialReporting(fonte, \"transacoes_caixa\", \"id, user_id, conta_caixa_id\",\n      q => q.in(\"conta_caixa_id\", lote), row => row.user_id === userId && lote.includes(row.conta_caixa_id));\n  }\n}\n\nfunction mapParcela(p: any) {\n  dataRelatorio(p.data_vencimento);\n  return { id: p.id, contratoId: p.contrato_id, clienteId: p.cliente_id, numeroParcela: p.numero_parcela,\n    status: p.status, valor: p.valor, valorOriginal: p.valor_original, saldoResidual: p.saldo_residual,\n    valorMulta: p.valor_multa, dataVencimento: p.data_vencimento,\n    statusFinanceiroOriginal: p.statusFinanceiroOriginal, statusObrigacao: p.statusObrigacao,\n    obrigacaoAtual: p.obrigacaoAtual, componenteAdicional: p.componenteAdicional, arquivada: p.arquivada };\n}\nconst mapMovimento = (m: any) => ({ ...m, dataTransacao: m.data_transacao });\n\nasync function seguro<T>(ler: () => Promise<T>): Promise<LeituraRelatorio<T>> {\n  try { return { status: \"validado\", completo: true, dados: await ler() }; }\n  catch (erro) {\n    return { status: \"indisponivel\", completo: false, motivo: erro instanceof Error ? erro.message : \"Leitura indisponível; revisão necessária.\" };\n  }\n}\n\nexport async function lerLedgerFinancialReporting(fonte: any, userId: number, inicio?: string, fim?: string, configurar?: (q: any) => any) {\n  if (inicio != null) dataRelatorio(inicio);\n  if (fim != null) dataRelatorio(fim);\n  if (inicio && fim && inicio > fim) throw new TRPCError({ code: \"BAD_REQUEST\", message: \"Período inválido.\" });\n  const contas = await listarFinancialReporting(fonte, \"contas_caixa\", \"id, user_id\", userId);\n  const contaIds = contas.map(c => c.id);\n  await validarIntegridadeLedgerFinancialReporting(fonte, userId, contaIds);\n  const rows = await listarFinancialReporting(fonte, \"transacoes_caixa\", COLUNAS_LEDGER, userId, q => {\n    // data_transacao é DATE no schema físico versionado. Filtro antes da paginação.\n    if (inicio) q = q.gte(\"data_transacao\", inicio);\n    if (fim) q = q.lte(\"data_transacao\", fim);\n    return configurar ? configurar(q) : q;\n  });\n  const contasProprias = new Set(contaIds);\n  if (rows.some(row => !contasProprias.has(row.conta_caixa_id))) {\n    throw new TRPCError({ code: \"PRECONDITION_FAILED\", message: \"Livro-caixa sem conta confirmada na empresa; revisão necessária.\" });\n  }\n  const movimentos = rows.map(mapMovimento);\n  return { ...resumirLedgerRelatorio(movimentos), movimentos };\n}\n\nexport async function lerDividasFinancialReporting(fonte: any, userId: number, hoje: string, configurar?: (q: any) => any) {\n  const rows = await listarFinancialReporting(fonte, \"parcelas\", COLUNAS_PARCELAS, userId, configurar);\n  // Período/status podem selecionar parte da carteira, nunca os IDs completos\n  // necessários à prova51. O helper reconfere os vínculos originais completos.\n  const proofs = new Map<number, Projection51>();\n  for (const cid of [...new Set(rows.map(p => p.contrato_id))]) proofs.set(cid, await lerEstadoVinculado51(fonte, userId, cid));\n  const parcelas = rows.map(p => mapParcela(projetarParcela51(p, proofs.get(p.contrato_id)!, hoje)));\n  return { ...resumirDividasRelatorio(parcelas, hoje), parcelas };\n}\n\nexport async function lerScoreFinancialReporting(fonte: any, userId: number, hoje = hojeRelatorio()) {\n  const [ledger, dividas] = await Promise.all([\n    lerLedgerFinancialReporting(fonte, userId, undefined, undefined, q => q.eq(\"tipo\", \"entrada\").eq(\"categoria\", \"pagamento_parcela\")),\n    lerDividasFinancialReporting(fonte, userId, hoje, q => q.in(\"status\", [...STATUS_ABERTOS_RELATORIO])),\n  ]);\n  return { ...scoreRelatorio(ledger.recebidoCentavos, dividas.abertoCentavos, dividas.atrasoCentavos), dataReferencia: hoje };\n}\n\nexport async function lerRelatorioFinancialReporting(fonte: any, userId: number, input: { inicio: string; fim: string; modalidade?: string; clienteId?: number }, hoje = hojeRelatorio()) {\n  exigirFonte(fonte);\n  dataRelatorio(input.inicio); dataRelatorio(input.fim); dataRelatorio(hoje);\n  if (input.inicio > input.fim) throw new TRPCError({ code: \"BAD_REQUEST\", message: \"Data inicial deve ser anterior à data final.\" });\n  const contratosLeitura = seguro(async () => {\n    const contratos = await listarFinancialReporting(fonte, \"contratos\", \"id, user_id, cliente_id, modalidade, status, valor_principal, data_inicio\", userId);\n    const clientes = await listarFinancialReporting(fonte, \"clientes\", \"id, user_id, nome, ativo\", userId);\n    const clientesMap = new Map(clientes.map(c => [c.id, c]));\n    for (const c of clientes) if (typeof c.nome !== \"string\" || !c.nome.trim() || typeof c.ativo !== \"boolean\") throw new Error(\"Cliente inválido; revisão necessária.\");\n    for (const c of contratos) {\n      if (!clientesMap.has(c.cliente_id) || typeof c.modalidade !== \"string\" || !c.modalidade || ![\"ativo\", \"quitado\", \"inadimplente\", \"cancelado\"].includes(c.status)) throw new Error(\"Contrato sem vínculo validado; revisão necessária.\");\n      centavosRelatorio(c.valor_principal); dataRelatorio(c.data_inicio);\n    }\n    return { contratos, clientes };\n  });\n  const enriquecer = async (ler: () => ReturnType<typeof lerDividasFinancialReporting>) => {\n    const vinculos = await contratosLeitura;\n    if (!leituraValidada(vinculos)) throw new Error(\"Vínculos da carteira indisponíveis; revisão necessária.\");\n    const dados = await ler();\n    const contratos = new Map(vinculos.dados.contratos.map(c => [c.id, c]));\n    const clientes = new Map(vinculos.dados.clientes.map(c => [c.id, c]));\n    const parcelas = dados.parcelas.map(p => {\n      const contrato = contratos.get(p.contratoId);\n      const cliente = clientes.get(p.clienteId);\n      if (!contrato || !cliente || contrato.cliente_id !== p.clienteId) throw new Error(\"Parcela sem vínculo validado; revisão necessária.\");\n      return { ...p, modalidade: contrato.modalidade as string, clienteNome: cliente.nome as string };\n    }).filter(p => !input.modalidade || p.modalidade === input.modalidade);\n    return { ...resumirDividasRelatorio(parcelas, hoje), parcelas };\n  };\n  const [ledger, fluxo, dividas, projecao, extrato, vinculos] = await Promise.all([\n    seguro(() => lerLedgerFinancialReporting(fonte, userId, input.inicio, input.fim)),\n    seguro(() => lerLedgerFinancialReporting(fonte, userId, adicionarDiasRelatorio(hoje, -6), hoje)),\n    seguro(() => enriquecer(() => lerDividasFinancialReporting(fonte, userId, hoje, q => q.gte(\"data_vencimento\", input.inicio).lte(\"data_vencimento\", input.fim)))),\n    seguro(() => enriquecer(() => lerDividasFinancialReporting(fonte, userId, hoje, q => q.in(\"status\", [...STATUS_ABERTOS_RELATORIO]).gte(\"data_vencimento\", hoje).lte(\"data_vencimento\", adicionarDiasRelatorio(hoje, 30))))),\n    input.clienteId ? seguro(async () => {\n      const [divida, caixa] = await Promise.all([\n        enriquecer(() => lerDividasFinancialReporting(fonte, userId, hoje, q => q.eq(\"cliente_id\", input.clienteId))),\n        lerLedgerFinancialReporting(fonte, userId, input.inicio, input.fim),\n      ]);\n      const vinculos = await contratosLeitura;\n      if (!leituraValidada(vinculos)) throw new Error(\"Vínculos do extrato indisponíveis; revisão necessária.\");\n      const contratos = new Map(vinculos.dados.contratos.map(c => [c.id, c]));\n      const pagamentos = caixa.movimentos.filter(m => m.tipo === \"entrada\" && m.categoria === \"pagamento_parcela\");\n      // O ledger físico não possui cliente_id. Evento sem contrato confirmado não\n      // permite afirmar recebimento zero de um cliente nem inferir por status.\n      for (const m of pagamentos) if (!contratos.has(m.contrato_id)) throw new Error(\"Recebimento sem contrato confirmado no ledger; extrato requer revisão.\");\n      const movimentosPeriodo = pagamentos.filter(m => contratos.get(m.contrato_id)?.cliente_id === input.clienteId);\n      return { ...divida, recebidoPeriodo: resumirLedgerRelatorio(movimentosPeriodo).recebido, movimentosPeriodo };\n    }) : Promise.resolve(null),\n    contratosLeitura,\n  ]);\n  const completo = [ledger, fluxo, dividas, projecao, vinculos, ...(extrato ? [extrato] : [])].every(l => l.status === \"validado\" && l.completo === true);\n  return { inicio: input.inicio, fim: input.fim, hoje, completo, ledger, fluxo, dividas, projecao, extrato, vinculos,\n    base: \"Entradas e saídas exclusivamente do livro-caixa, sem somar contas pagas novamente. Dívida aberta por vencimento, no estado atual; não reconstrói saldo histórico nem pagamentos por status. Modalidade filtra somente dívida/projeção.\" };\n}\n\n/** Preview confiável e compartilhado; esta camada não envia nem configura WhatsApp. */\nexport async function gerarPreviewRelatorioDiario(fonte: any, userId: number, hoje = hojeRelatorio()) {\n  exigirFonte(fonte);\n  const [ledger, dividas, contratos, clientes, config] = await Promise.all([\n    lerLedgerFinancialReporting(fonte, userId, hoje, hoje),\n    lerDividasFinancialReporting(fonte, userId, hoje, q => q.in(\"status\", [...STATUS_ABERTOS_RELATORIO])),\n    listarFinancialReporting(fonte, \"contratos\", \"id, user_id, cliente_id, valor_principal, status\", userId, q => q.eq(\"status\", \"ativo\")),\n    listarFinancialReporting(fonte, \"clientes\", \"id, user_id, ativo\", userId, q => q.eq(\"ativo\", true)),\n    listarFinancialReporting(fonte, \"configuracoes\", \"id, user_id, chave, valor\", userId, q => q.in(\"chave\", [\"nomeEmpresa\", \"assinaturaWhatsapp\", \"telefoneEmpresa\"])),\n  ]);\n  for (const c of clientes) if (c.ativo !== true) throw new Error(\"Atividade do cliente inválida; revisão necessária.\");\n  const capitalCentavos = somarCentavosRelatorio(contratos.map(c => centavosRelatorio(c.valor_principal)));\n  const venceHoje = dividas.parcelas.filter(p => p.dataVencimento === hoje && abertoCentavosRelatorio(p) > 0);\n  const totalVencendoHoje = reaisRelatorio(somarCentavosRelatorio(venceHoje.map(abertoCentavosRelatorio)));\n  const cfg: Record<string, string> = {};\n  for (const r of config) {\n    if (typeof r.chave !== \"string\" || typeof r.valor !== \"string\" || r.chave in cfg) throw new Error(\"Configuração de relatório inválida; revisão necessária.\");\n    cfg[r.chave] = r.valor;\n  }\n  const fmt = (n: number) => `R$ ${n.toFixed(2).replace(\".\", \",\")}`;\n  const nomeEmpresa = cfg.nomeEmpresa || cfg.assinaturaWhatsapp || \"CobraPro\";\n  const mensagem = `*RELATÓRIO COBRAPRO — ${formatarDataRelatorio(hoje)} (Brasília)*\\n_${nomeEmpresa}_\\n\\n` +\n    `*RESUMO DO DIA*\\nRecebido hoje (ledger / pagamento_parcela): *${fmt(ledger.recebido)}* (${ledger.pagamentosCount} movimento(s))\\n` +\n    `Entradas no Caixa: ${fmt(ledger.entradas)}\\nSaídas no Caixa: ${fmt(ledger.saidas)}\\nSaldo do período: ${fmt(ledger.saldo)}\\n` +\n    `A cobrar hoje: *${fmt(totalVencendoHoje)}* (${venceHoje.length} parcela(s))\\n` +\n    `Total em atraso (dívida aberta validada): *${fmt(dividas.emAtraso)}* (${dividas.quantidadeAtrasadas} parcela(s))\\n\\n` +\n    `*CARTEIRA*\\nClientes ativos: ${clientes.length}\\nEmpréstimos ativos: ${contratos.length}\\nCapital contratual ativo (não saldo de Caixa): ${fmt(reaisRelatorio(capitalCentavos))}\\n` +\n    `Leituras completas e validadas. Não infere pagamentos por status nem reconstrói legado.\\n_${cfg.assinaturaWhatsapp || nomeEmpresa}_`;\n  return { mensagem, completo: true as const, totalRecebidoHoje: ledger.recebido,\n    totalVencendoHoje: venceHoje.length, valorVencendoHoje: totalVencendoHoje,\n    totalAtrasadas: dividas.parcelas.filter(p => atrasadaRelatorio(p, hoje)).length,\n    pagamentosCount: ledger.pagamentosCount, telefoneEmpresa: cfg.telefoneEmpresa || \"\" };\n}\n";
