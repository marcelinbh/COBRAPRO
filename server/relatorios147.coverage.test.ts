import { describe, expect, it, vi } from 'vitest';
import {
  consultarRelatorios145,
  type Dependencias145,
} from './services/relatorios145';
import {
  lerProvas145,
  type Base145,
  type Caixa145,
  type Fonte145,
  type ProvaEvento145,
} from './services/relatorios145Fontes';
import type { Resposta145 } from '../shared/relatorios145';
import { coberturaComprovadaSintetica147, coberturaDesconhecidaSintetica147, envelopeSintetico147, historicoSintetico147, uuidSintetico147 } from './services/helperfixture147.testdata';
import { fonteRpcSintetica149 as fonteRpcSintetica147 } from './services/helperfixture149Gateway.testdata';

/**
 * Testes comportamentais147 do serviço real com fontes SINTÉTICAS em RAM.
 * As expectativas descrevem o comportamento correto, NÃO a aceitação dos bugs.
 * Sem mock do serviço, SQL, cliente externo, relógio real ou credenciais.
 * Reprodução baseline original preservada fora deste WT; não reexecutada aqui.
 */
const OWNER = 41;
const ESCOPO = { ownerId: OWNER, sessionScope: 'a'.repeat(64), generation: 3 };
const AGORA = '2026-12-16T01:00:00Z'; // Ainda 15/12 no calendário de Brasília.
const VENCIMENTO = '2026-12-10';

type Historico = Awaited<ReturnType<typeof lerProvas145>>;

const contrato = (id = 1, clienteId = 1) => ({
  id, user_id: OWNER, cliente_id: clienteId, modalidade: 'mensal', status: 'ativo',
  valor_principal: '100.00', total_contrato: '120.00', data_inicio: '2026-12-01',
  contrato_origem_id: null,
});
const cliente = (id = 1, nome = 'Cliente Alfa') => ({
  id, user_id: OWNER, nome, cpf_cnpj: null,
});
const parcela = (extra: Record<string, unknown> = {}) => ({
  id: 1, contratoId: 1, clienteId: 1, clienteNome: 'Cliente Alfa',
  numeroParcela: 1, modalidade: 'mensal', status: 'pendente',
  dataVencimento: VENCIMENTO, aberto: '10.00', valor: '10.00',
  valorOriginal: '10.00', bairro: 'Centro', endereco: 'Rua 1, 20',
  arquivada: false, ...extra,
});
const base = (parcelas: Base145['parcelas'] = [parcela()]): Base145 => ({
  contratos: [contrato()], clientes: [cliente()], parcelas,
});
const prova = (extra: Partial<ProvaEvento145> = {}): ProvaEvento145 => ({
  transacaoId: 1, contratoId: 1, parcelaId: 1,
  capital: '8.00', juros: '2.00', multa: '0.00', mora: '0.00',
  tipo: 'Parcela', quitacao: { data: VENCIMENTO, vencimento: VENCIMENTO },
  fonte: 'ciclo_operacoes', operacaoId147: uuidSintetico147(extra.transacaoId ?? 1), familia147: 'prospectivo22', ...extra,
});
const caixa = (provas: ProvaEvento145[] = []): Caixa145 => ({
  contas: [{ id: 1, user_id: OWNER, nome: 'Principal', tipo: 'caixa', ativo: true, saldo: '0.00' }],
  movimentos: provas.map(p => ({
    id: p.transacaoId, user_id: OWNER, conta_caixa_id: 1,
    tipo: 'entrada', categoria: 'pagamento_parcela', valor: '10.00',
    data_transacao: p.quitacao?.data ?? VENCIMENTO,
    dataTransacao: p.quitacao?.data ?? VENCIMENTO,
    registradoEm: `${p.quitacao?.data ?? VENCIMENTO}T12:00:00Z`,
    contrato_id: p.contratoId, parcela_id: p.parcelaId,
  })),
});

const fonteSemIO: Fonte145 = {
  from: () => { throw Error('Acesso à fonte não injetada proibido neste teste RAM.'); },
  rpc: async () => { throw Error('RPC proibida neste teste RAM.'); },
};

/** Fornece todas as dependências, inclusive as que estas visões não deveriam usar. */
function dependenciasRAM(
  dados: Base145,
  historico: Historico | (() => Promise<Historico>),
): Dependencias145 {
  const movimentos = typeof historico === 'function' ? [] : historico.provas;
  return {
    agora: () => new Date(AGORA),
    base: async () => dados,
    caixa: async () => caixa(movimentos),
    vendas: async () => [],
    provas: typeof historico === 'function' ? historico : async () => historico,
    marcadores: async () => [],
    fechamento: async () => { throw Error('Fechamento fora do escopo desta reprodução.'); },
  };
}

const ranking = (deps: Dependencias145, extra: Record<string, unknown> = {}, fonte = fonteSemIO) =>
  consultarRelatorios145(fonte, OWNER, {
    ...ESCOPO, visao: 'ranking-atraso', inicio: '2026-12-01', fim: '2026-12-15', ...extra,
  }, false, deps);
const terminando = (deps: Dependencias145, fonte = fonteSemIO) =>
  consultarRelatorios145(fonte, OWNER, { ...ESCOPO, visao: 'terminando', restantes: 2 }, false, deps);

function esperarHistoricoNaoComprovado(r: Resposta145) {
  expect(r.linhas).toHaveLength(1);
  expect.soft(r.completo, 'Métrica histórica desconhecida não é relatório completo').toBe(false);
  expect.soft(r.linhas[0].valores.classificacao).toBe('Sem histórico completo');
  for (const chave of ['pontuais', 'pagasAtrasadas', 'pontualidade', 'media', 'maximo']) {
    expect.soft(r.linhas[0].valores[chave], `${chave} não pode transformar ausência de prova em zero`).toBeNull();
  }
  expect(r.linhas[0].valores.multasPagas).toBeNull();
}

/** O ramo vazio tem resposta unknown válida, não exception de uma asserção
 * proibindo RPC que seguro() poderia capturar e confundir com ausência real. */
function historicoDesconhecidoRPC_RAM() {
  return fonteRpcSintetica147(envelopeSintetico147([coberturaDesconhecidaSintetica147(1)], []));
}

/** Universo declarado pela fixture positiva. Proveniência/flags/cadeia são
 * premissas SINTÉTICAS explícitas, nunca inferência de uma quitação isolada. */
function historicoCobertoRAM(dados: Base145, provas: ProvaEvento145[]): Historico {
  return historicoSintetico147(provas, dados.contratos.map(c => coberturaComprovadaSintetica147(
    c.id, dados.parcelas.filter(p => p.contratoId === c.id).map(p => p.id),
    provas.filter(p => p.contratoId === c.id).map(p => p.transacaoId),
    [...provas].filter(p => p.contratoId === c.id).sort((a,b) => (a.quitacao?.data ?? VENCIMENTO).localeCompare(b.quitacao?.data ?? VENCIMENTO) || a.transacaoId-b.transacaoId).map(p => p.operacaoId147!),
  )));
}

describe('relatorios147: cobertura histórica não se deduz de envelope unknown RPC', () => {
  it('parcela vencida aberta conserva atraso atual, mas não recebe histórico pago completo ou zeros comprovados', async () => {
    const { fonte, rpc, from } = historicoDesconhecidoRPC_RAM();
    const lerHistorico = vi.fn<NonNullable<Dependencias145['provas']>>(lerProvas145);
    const deps = {
      ...dependenciasRAM(base(), { provas: [], pendencias: [] }),
      provas: lerHistorico,
    };
    const r = await ranking(deps, {}, fonte);

    expect(lerHistorico).toHaveBeenCalledTimes(2); // Reconferência real do serviço.
    expect(rpc).toHaveBeenCalledTimes(4); // Gateway149 + reader148 por leitura/reconferência.
    expect(rpc.mock.calls.map(c=>c[0])).toEqual(['rpc_relatorios_receipts149','rpc_relatorios_historico148','rpc_relatorios_receipts149','rpc_relatorios_historico148']);
    for(const chamada of rpc.mock.calls) expect(chamada).toEqual([
      chamada[0], { p_user_id: OWNER, p_generation: ESCOPO.generation, p_contrato_ids: [1] }, { get: true },
    ]);
    expect(from).not.toHaveBeenCalled(); // Nenhum journal privado, fallback ou writer.
    expect(r.linhas[0].valores.atual).toBe(5);
    esperarHistoricoNaoComprovado(r);
  });

  it('status paga e saldo zero sem prova também não substituem histórico', async () => {
    const r = await ranking(dependenciasRAM(
      base([parcela({ status: 'paga', aberto: '0.00', valor_pago: '10.00' })]),
      { provas: [], pendencias: [] },
    ));
    esperarHistoricoNaoComprovado(r);
  });

  it('controle positivo: cobertura explícita integral e quitação única continuam comprovando pontualidade', async () => {
    const dados = base([parcela({ status: 'paga', aberto: '0.00' })]);
    const r = await ranking(dependenciasRAM(
      dados,
      historicoCobertoRAM(dados, [prova()]),
    ));
    expect(r.linhas[0].valores).toMatchObject({
      classificacao: 'Ótimo', amostra: 1, pontuais: 1, pagasAtrasadas: 0,
      pontualidade: '100.0% (1/1)', media: 0, maximo: 0, atual: 0,
    });
  });
  it('uma quitação única sem cobertura e sem metadata de operação/protocolo continua unknown', async () => {
    const semMetadata = prova();delete semMetadata.operacaoId147;delete semMetadata.familia147;
    const r = await ranking(dependenciasRAM(
      base([parcela({ status: 'paga', aberto: '0.00' })]),
      { provas: [semMetadata], pendencias: [] },
    ));
    esperarHistoricoNaoComprovado(r);
  });
  it('uma quitação com família diferente da cobertura não aprova ranking', async () => {
    const dados = base([parcela({ status: 'paga', aberto: '0.00' })]),p = prova();
    const historico = historicoCobertoRAM(dados, [p]);p.familia147 = 'multimodal35';
    const r = await ranking(dependenciasRAM(dados, historico));
    esperarHistoricoNaoComprovado(r);
  });
  it.each(['terminal-primeiro','posterior-primeiro'] as const)('op posterior com quitacao null não oculta cadeia incompatível: %s', async ordem => {
    const dados = base([parcela({ status: 'paga', aberto: '0.00' })]);
    const terminal = prova(),posterior = prova({ transacaoId: 2, quitacao: null });
    const historico = historicoCobertoRAM(dados, [terminal,posterior]);
    expect(historico.cobertura![0].operacaoIds).toEqual([terminal.operacaoId147,posterior.operacaoId147]);
    historico.provas = ordem === 'terminal-primeiro' ? [terminal,posterior] : [posterior,terminal];
    expect(historico.provas.filter(p => p.quitacao !== null)).toHaveLength(1);
    const antes = structuredClone(historico),r = await ranking(dependenciasRAM(dados, historico));
    esperarHistoricoNaoComprovado(r);expect(historico).toEqual(antes);
  });
});

describe('relatorios147: vínculo e unicidade da quitação no serviço real', () => {
  it('não adota quitação de outro contrato só porque o ID da parcela coincide', async () => {
    const dados = base([parcela({ status: 'paga', aberto: '0.00' })]);
    dados.contratos.push(contrato(2));
    const r = await ranking(dependenciasRAM(dados, historicoCobertoRAM(dados, [prova({ contratoId: 2 })])));
    esperarHistoricoNaoComprovado(r);
  });

  it.each(['pontual-primeiro', 'atrasado-primeiro'] as const)(
    'duas quitações incompatíveis não elegem a primeira da lista: %s',
    async ordem => {
      const pontual = prova();
      const atrasada = prova({
        transacaoId: 2,
        quitacao: { data: '2026-12-12', vencimento: VENCIMENTO },
      });
      const provas = ordem === 'pontual-primeiro' ? [pontual, atrasada] : [atrasada, pontual];
      const antes = structuredClone(provas);
      const dados = base([parcela({ status: 'paga', aberto: '0.00' })]);
      const r = await ranking(dependenciasRAM(
        dados,
        historicoCobertoRAM(dados, provas),
      ));
      expect(provas).toEqual(antes);
      esperarHistoricoNaoComprovado(r);
    },
  );

  it('reversão sem reconciliação sinalizada na API existente mantém os indicadores desconhecidos', async () => {
    // ProvaEvento145 não tem DTO próprio de reversão: não se inventa esse contrato.
    const dados = base([parcela({ status: 'paga', aberto: '0.00' })]);
    const r = await ranking(dependenciasRAM(
      dados,
      { ...historicoCobertoRAM(dados, [prova()]), pendencias: ['Reversão posterior sem reconciliação histórica confirmada.'] },
    ));
    esperarHistoricoNaoComprovado(r);
  });
});

describe('relatorios147: terminando não converte falha histórica em quitação comprovada zero', () => {
  it.each(['excecao', 'pendencia'] as const)(
    'mantém saldo e restantes atuais, mas deixa progresso desconhecido após %s do histórico',
    async modo => {
      const dados = base([
        parcela({ status: 'paga', aberto: '0.00' }),
        parcela({ id: 2, numeroParcela: 2, dataVencimento: '2026-12-20' }),
      ]);
      const historico = modo === 'excecao'
        ? async (): Promise<Historico> => { throw Error('Falha simulada de leitura histórica.'); }
        : { provas: [], pendencias: ['Alocações históricas não confirmadas.'] };
      const r = await terminando(dependenciasRAM(dados, historico));

      expect(r.linhas).toHaveLength(1);
      expect(r.linhas[0].valores).toMatchObject({ restantes: 1, saldo: '10.00' });
      expect(r.pendencias.some(p => /históric/i.test(p))).toBe(true);
      expect.soft(r.completo).toBe(false);
      expect(r.linhas[0].valores.progresso).toBeNull();
    },
  );

  it('envelope unknown RPC também não comprova o numerador zero em terminando', async () => {
    const { fonte, rpc, from } = historicoDesconhecidoRPC_RAM();
    const r = await terminando({
      ...dependenciasRAM(base(), { provas: [], pendencias: [] }),
      provas: lerProvas145,
    }, fonte);
    expect(r.linhas).toHaveLength(1);
    expect(r.linhas[0].valores.restantes).toBe(1);
    expect.soft(r.completo).toBe(false);
    expect(r.linhas[0].valores.progresso).toBeNull();
    expect(rpc).toHaveBeenCalledTimes(4);expect(from).not.toHaveBeenCalled();
  });
});

describe('relatorios147: desempate de ranking por ID antes de paginar', () => {
  it.each(['nome', 'maior-atraso'] as const)(
    'empate por %s não depende da ordem física da fonte RAM',
    async ordem => {
      const dados: Base145 = {
        contratos: [contrato(2, 2), contrato()],
        clientes: [cliente(2, 'Cliente Homônimo'), cliente(1, 'Cliente Homônimo')],
        parcelas: [
          parcela({ id: 2, contratoId: 2, clienteId: 2, clienteNome: 'Cliente Homônimo' }),
          parcela({ clienteNome: 'Cliente Homônimo' }),
        ],
      };
      const deps = dependenciasRAM(dados, { provas: [], pendencias: [] });
      const primeira = await ranking(deps, { ordem, limite: 1 });
      const segunda = await ranking(deps, {
        ordem, limite: 1, pagina: 2, snapshotId: primeira.snapshotId,
      });
      expect.soft([primeira.linhas[0].clienteId, segunda.linhas[0].clienteId]).toEqual([1, 2]);
      expect(primeira.totalLinhas).toBe(2);
      expect(primeira.proximaPagina).toBe(2);
      expect(segunda.proximaPagina).toBeNull();
      expect(segunda.snapshotId).toBe(primeira.snapshotId);

      const reordenada = { ...dados, parcelas: [...dados.parcelas].reverse() };
      const equivalente = await ranking(
        dependenciasRAM(reordenada, { provas: [], pendencias: [] }), { ordem, limite: 1 },
      );
      expect.soft(equivalente.linhas[0].clienteId).toBe(1);
      expect.soft(equivalente.snapshotId).toBe(primeira.snapshotId);
      expect(dados.parcelas.map(p => p.id)).toEqual([2, 1]);
    },
  );
});
