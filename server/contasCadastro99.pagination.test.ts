import { describe, expect, it } from "vitest";
import { listarContasParaCadastro } from "./services/contasCadastro";
import { listarContasParaCadastro as listarOriginal } from "./contasCadastro99.pagination.original.fixture";

// Import direto do helper REAL: nenhum algoritmo de paginação é reimplementado
// no teste. Só o SDK/transporte é substituído por uma fonte em memória.
// A fixture adjacente é a fonte original integral, para controle inverso fullfile.
const OWNER = 77;
const MENSAGEM_LEITURA = "Não foi possível carregar todas as contas para cadastro. Tente novamente.";
const MENSAGEM_CONTAS = "Não foi possível confirmar as contas desta empresa. Tente novamente.";
const row = (id: number, userId = OWNER) => ({
  id, nome: `Conta ${id}`, tipo: "dinheiro", ativo: true, user_id: userId,
  saldo: "não projetar", ledger: "não consultar",
});
const rows = (n: number) => Array.from({ length: n }, (_, i) => row(i + 1));
const dto = (rs: ReturnType<typeof rows>) => rs.map(({ id, nome, tipo }) => ({ id, nome, tipo }));
type Resposta = { data: unknown; error: unknown; count: unknown };
const resposta = (data: unknown, count: unknown, error: unknown = null): Resposta => ({ data, error, count });

type Opcoes = {
  cap?: number;
  total?: number;
  respostas?: Record<number, Resposta>;
  rejeicao?: { offset: number; erro: Error };
};
type Consulta = {
  select: (...args: unknown[]) => Consulta;
  eq: (...args: unknown[]) => Consulta;
  order: (...args: unknown[]) => Consulta;
  range: (inicio: number, fim: number) => Promise<Resposta>;
};
function fonte(rs: unknown[], opcoes: Opcoes = {}) {
  const tabelas: string[] = [];
  const selects: unknown[][] = [];
  const filtros: unknown[][] = [];
  const ordens: unknown[][] = [];
  const ranges: number[][] = [];
  const from = (tabela: string) => {
    tabelas.push(tabela);
    const q: Consulta = {
      select: (...args: unknown[]) => { selects.push(args); return q; },
      eq: (...args: unknown[]) => { filtros.push(args); return q; },
      order: (...args: unknown[]) => { ordens.push(args); return q; },
      range: (inicio: number, fim: number): Promise<Resposta> => {
        ranges.push([inicio, fim]);
        if (opcoes.rejeicao?.offset === inicio) return Promise.reject(opcoes.rejeicao.erro);
        const personalizada = opcoes.respostas?.[inicio];
        return Promise.resolve(personalizada ?? resposta(
          rs.slice(inicio, Math.min(fim + 1, inicio + (opcoes.cap ?? 100))),
          opcoes.total ?? rs.length,
        ));
      },
    };
    return q;
  };
  return { from, tabelas, selects, filtros, ordens, ranges };
}
type Fonte = ReturnType<typeof fonte>;
function contrato(f: Fonte, offsets: number[]) {
  expect(f.ranges).toEqual(offsets.map(offset => [offset, offset + 99]));
  expect(f.tabelas).toEqual(offsets.map(() => "contas_caixa"));
  expect(f.selects).toEqual(offsets.map(() => ["id,nome,tipo,ativo,user_id", { count: "exact" }]));
  expect(f.filtros).toEqual(offsets.flatMap(() => [["user_id", OWNER], ["ativo", true]]));
  expect(f.ordens).toEqual(offsets.map(() => ["id", { ascending: true }]));
}
async function falhaSemParcial(f: Fonte, code: string, message: string) {
  const resolvidos: unknown[] = [];
  const tentativa = listarContasParaCadastro(f, OWNER).then(resultado => {
    resolvidos.push(resultado);
    return resultado;
  });
  await expect(tentativa).rejects.toMatchObject({ code, message });
  expect(resolvidos).toEqual([]);
}

// A lista literal de nomes e a expansão esperada de it.each constam de CASES.json.
const sucessos = [
  { nome: "S01 cap50 count150 offsets0,50,100", n: 150, cap: 50, offsets: [0, 50, 100] },
  { nome: "S02 cap37 count150 final2", n: 150, cap: 37, offsets: [0, 37, 74, 111, 148] },
  { nome: "S03 cap49 count101 final3", n: 101, cap: 49, offsets: [0, 49, 98] },
  { nome: "S04 cap17 count35 final1", n: 35, cap: 17, offsets: [0, 17, 34] },
  { nome: "S05 cap99 count100 final1", n: 100, cap: 99, offsets: [0, 99] },
  { nome: "S06 cap1 count3", n: 3, cap: 1, offsets: [0, 1, 2] },
  { nome: "S07 cap100 count205 final5", n: 205, cap: 100, offsets: [0, 100, 200] },
];
const respostasInvalidas: { nome: string; valor: Resposta }[] = [
  { nome: "R01 data null", valor: resposta(null, 0) },
  { nome: "R02 data objeto", valor: resposta({}, 0) },
  { nome: "R03 data string", valor: resposta("[]", 0) },
  { nome: "R04 data undefined", valor: resposta(undefined, 0) },
  { nome: "R05 error com lista vazia count0", valor: resposta([], 0, { message: "Falha REST" }) },
  { nome: "R06 error com dados validos", valor: resposta([row(1)], 1, { message: "Falha REST" }) },
  { nome: "R07 count null", valor: resposta([], null) },
  { nome: "R08 count undefined", valor: resposta([], undefined) },
  { nome: "R09 count string", valor: resposta([], "0") },
  { nome: "R10 count negativo", valor: resposta([], -1) },
  { nome: "R11 count fracionario", valor: resposta([], 0.5) },
  { nome: "R12 count NaN", valor: resposta([], Number.NaN) },
  { nome: "R13 count Infinity", valor: resposta([], Number.POSITIVE_INFINITY) },
  { nome: "R14 count inseguro", valor: resposta([], Number.MAX_SAFE_INTEGER + 1) },
  { nome: "R15 count booleano", valor: resposta([], false) },
  { nome: "R16 count10001 excede MAX_CONTAS", valor: resposta(rows(100), 10001) },
  { nome: "R17 pagina vazia prematura", valor: resposta([], 1) },
  { nome: "R18 excede requested100", valor: resposta(rows(101), 150) },
  { nome: "R19 excede remaining3", valor: resposta(rows(4), 3) },
  { nome: "R20 count0 com linha", valor: resposta([row(1)], 0) },
];
const metadadosInvalidos: { nome: string; valor: unknown }[] = [
  { nome: "M01 owner diferente", valor: row(1, 88) },
  { nome: "M02 owner null", valor: { ...row(1), user_id: null } },
  { nome: "M03 owner string", valor: { ...row(1), user_id: "77" } },
  { nome: "M04 ativo false", valor: { ...row(1), ativo: false } },
  { nome: "M05 ativo ausente", valor: { ...row(1), ativo: undefined } },
  { nome: "M06 ativo string", valor: { ...row(1), ativo: "true" } },
  { nome: "M07 id string", valor: { ...row(1), id: "1" } },
  { nome: "M08 id0", valor: { ...row(1), id: 0 } },
  { nome: "M09 id negativo", valor: { ...row(1), id: -1 } },
  { nome: "M10 id fracionario", valor: { ...row(1), id: 1.5 } },
  { nome: "M11 id inseguro", valor: { ...row(1), id: Number.MAX_SAFE_INTEGER + 1 } },
  { nome: "M12 id NaN", valor: { ...row(1), id: Number.NaN } },
  { nome: "M13 nome null", valor: { ...row(1), nome: null } },
  { nome: "M14 nome numero", valor: { ...row(1), nome: 1 } },
  { nome: "M15 tipo null", valor: { ...row(1), tipo: null } },
  { nome: "M16 tipo numero", valor: { ...row(1), tipo: 1 } },
];
const sessoesInvalidas = [
  { nome: "U01 sessao0", valor: 0 },
  { nome: "U02 sessao negativa", valor: -1 },
  { nome: "U03 sessao fracionaria", valor: 1.5 },
  { nome: "U04 sessao NaN", valor: Number.NaN },
  { nome: "U05 sessao Infinity", valor: Number.POSITIVE_INFINITY },
  { nome: "U06 sessao insegura", valor: Number.MAX_SAFE_INTEGER + 1 },
];
const falhasPosteriores: { nome: string; offset: number; valor: Resposta; code: string }[] = [
  { nome: "L01 erro apos duas paginas validas", offset: 100, valor: resposta(rows(50), 150, { message: "Falha REST tardia" }), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L02 count aumenta", offset: 50, valor: resposta(rows(50), 151), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L03 count diminui", offset: 50, valor: resposta(rows(50), 149), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L04 count zera", offset: 50, valor: resposta([], 0), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L05 count null posterior", offset: 50, valor: resposta([], null), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L06 pagina vazia posterior", offset: 50, valor: resposta([], 150), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L07 data null posterior", offset: 50, valor: resposta(null, 150), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L08 data objeto posterior", offset: 50, valor: resposta({}, 150), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L09 excede requested posterior", offset: 50, valor: resposta(rows(101), 150), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L10 excede remaining posterior", offset: 100, valor: resposta(rows(51), 150), code: "INTERNAL_SERVER_ERROR" },
  { nome: "L11 owner diferente terceira pagina", offset: 100, valor: resposta([row(101, 88)], 150), code: "PRECONDITION_FAILED" },
  { nome: "L12 duplicacao entre paginas", offset: 50, valor: resposta([row(50)], 150), code: "PRECONDITION_FAILED" },
  { nome: "L13 desordem entre paginas", offset: 50, valor: resposta([row(49)], 150), code: "PRECONDITION_FAILED" },
  { nome: "L14 ativo falso posterior", offset: 50, valor: resposta([{ ...row(51), ativo: false }], 150), code: "PRECONDITION_FAILED" },
];

describe("99 contas cadastro: pagina REST curta com count exact estavel", () => {
  it.each(sucessos)("$nome", async ({ n, cap, offsets }) => {
    const rs = rows(n);
    const f = fonte(rs, { cap });
    expect(await listarContasParaCadastro(f, OWNER)).toEqual({ empresaId: OWNER, contas: dto(rs) });
    contrato(f, offsets);
  });
  it("S08 count0 com array vazio continua sucesso", async () => {
    const f = fonte([]);
    expect(await listarContasParaCadastro(f, OWNER)).toEqual({ empresaId: OWNER, contas: [] });
    contrato(f, [0]);
  });
  it("S09 pagina unica menor que100 e DTO sem saldo owner ou ativo", async () => {
    const rs = rows(2);
    const f = fonte(rs);
    expect(await listarContasParaCadastro(f, OWNER)).toEqual({ empresaId: OWNER, contas: dto(rs) });
    contrato(f, [0]);
  });
  it("S10 tamanhos variaveis usam acumulado real 0,1,50,53", async () => {
    const rs = rows(150);
    const f = fonte(rs, { respostas: {
      0: resposta(rs.slice(0, 1), 150),
      1: resposta(rs.slice(1, 50), 150),
      50: resposta(rs.slice(50, 53), 150),
      53: resposta(rs.slice(53), 150),
    } });
    expect(await listarContasParaCadastro(f, OWNER)).toEqual({ empresaId: OWNER, contas: dto(rs) });
    contrato(f, [0, 1, 50, 53]);
  });
  it("S11 count10000 cap100 preserva limite inclusivo", async () => {
    const rs = rows(10000);
    const f = fonte(rs);
    expect(await listarContasParaCadastro(f, OWNER)).toEqual({ empresaId: OWNER, contas: dto(rs) });
    contrato(f, Array.from({ length: 100 }, (_, i) => i * 100));
  });
  it("S12 count10000 cap1 permite10000 leituras sem teto100 paginas", async () => {
    const rs = rows(10000);
    const f = fonte(rs, { cap: 1 });
    expect(await listarContasParaCadastro(f, OWNER)).toEqual({ empresaId: OWNER, contas: dto(rs) });
    contrato(f, Array.from({ length: 10000 }, (_, i) => i));
  });
  it("S13 ids crescentes com lacunas nao alteram offset", async () => {
    const rs = [row(2), row(500), row(9999)];
    const f = fonte(rs, { cap: 1 });
    expect(await listarContasParaCadastro(f, OWNER)).toEqual({ empresaId: OWNER, contas: dto(rs) });
    contrato(f, [0, 1, 2]);
  });
  it.each(respostasInvalidas)("$nome", async ({ valor }) => {
    const f = fonte([], { respostas: { 0: valor } });
    await falhaSemParcial(f, "INTERNAL_SERVER_ERROR", MENSAGEM_LEITURA);
    contrato(f, [0]);
  });
  it.each(metadadosInvalidos)("$nome", async ({ valor }) => {
    const f = fonte([valor]);
    await falhaSemParcial(f, "PRECONDITION_FAILED", MENSAGEM_CONTAS);
    contrato(f, [0]);
  });
  it.each(sessoesInvalidas)("$nome", async ({ valor }) => {
    const f = fonte([]);
    await expect(listarContasParaCadastro(f, valor)).rejects.toMatchObject({ code: "UNAUTHORIZED", message: "Sessão inválida." });
    contrato(f, []);
  });
  it.each(falhasPosteriores)("$nome", async ({ offset, valor, code }) => {
    const f = fonte(rows(150), { cap: 50, respostas: { [offset]: valor } });
    await falhaSemParcial(f, code, code === "INTERNAL_SERVER_ERROR" ? MENSAGEM_LEITURA : MENSAGEM_CONTAS);
    contrato(f, offset === 50 ? [0, 50] : [0, 50, 100]);
  });
  it("O01 duplicacao dentro da pagina", async () => {
    const f = fonte([row(1), row(1)]);
    await falhaSemParcial(f, "PRECONDITION_FAILED", MENSAGEM_CONTAS);
    contrato(f, [0]);
  });
  it("O02 desordem dentro da pagina", async () => {
    const f = fonte([row(2), row(1)]);
    await falhaSemParcial(f, "PRECONDITION_FAILED", MENSAGEM_CONTAS);
    contrato(f, [0]);
  });
  it("T01 rejeicao de transporte posterior nao retorna parcial", async () => {
    const erro = new Error("Transporte indisponível");
    const f = fonte(rows(150), { cap: 50, rejeicao: { offset: 100, erro } });
    const resolvidos: unknown[] = [];
    const tentativa = listarContasParaCadastro(f, OWNER).then(resultado => { resolvidos.push(resultado); return resultado; });
    await expect(tentativa).rejects.toBe(erro);
    expect(resolvidos).toEqual([]);
    contrato(f, [0, 50, 100]);
  });
  it("N01 elemento null mantem TypeError preexistente sem ampliar escopo", async () => {
    const f = fonte([null]);
    const resolvidos: unknown[] = [];
    const tentativa = listarContasParaCadastro(f, OWNER).then(resultado => { resolvidos.push(resultado); return resultado; });
    await expect(tentativa).rejects.toBeInstanceOf(TypeError);
    expect(resolvidos).toEqual([]);
    contrato(f, [0]);
  });
  it("N02 elemento null posterior tambem nao retorna parcial", async () => {
    const f = fonte(rows(150), { cap: 50, respostas: { 100: resposta([null], 150) } });
    const resolvidos: unknown[] = [];
    const tentativa = listarContasParaCadastro(f, OWNER).then(resultado => { resolvidos.push(resultado); return resultado; });
    await expect(tentativa).rejects.toBeInstanceOf(TypeError);
    expect(resolvidos).toEqual([]);
    contrato(f, [0, 50, 100]);
  });
});

describe("99 controle inverso: fixture original integral adjacente", () => {
  it("I01 original recusa cap50 count150 na primeira pagina", async () => {
    const f = fonte(rows(150), { cap: 50 });
    await expect(listarOriginal(f, OWNER)).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR", message: MENSAGEM_LEITURA });
    contrato(f, [0]);
  });
  it("I02 original aceita205 com paginas100,100,5", async () => {
    const rs = rows(205);
    const f = fonte(rs);
    expect(await listarOriginal(f, OWNER)).toEqual({ empresaId: OWNER, contas: dto(rs) });
    contrato(f, [0, 100, 200]);
  });
  it("I03 original count0 vazio continua sucesso", async () => {
    const f = fonte([]);
    expect(await listarOriginal(f, OWNER)).toEqual({ empresaId: OWNER, contas: [] });
    contrato(f, [0]);
  });
});
