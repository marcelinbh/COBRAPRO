import { describe, expect, it } from 'vitest';
import { comporCredor123, configuracoesDocumento123, lerDocumento123 } from './contratoDocumento123';
import { documento123, documentoInput123, camposCredor123 } from '../../shared/contratoDocumento123';
import { source51Test } from './projection51TestSource';
import { listarParcelasEfetivas51 } from './parcelas51Leitura';

const scope = 'a'.repeat(64);
function fixture() {
  const f = source51Test();
  Object.assign(f.tables.contratos[0], { taxa_juros: '10.0000', tipo_taxa: 'mensal', valor_parcela: '110.00',
    data_inicio: '2026-11-01', data_vencimento_primeira: '2026-11-26', descricao: null, observacoes: null,
    multa_atraso: '2.00', juros_mora_diario: '0.033' });
  Object.assign(f.tables.clientes[0], { cpf_cnpj: 'DEV-123', telefone: 'DEV-TEL', endereco: 'Rua Devedor',
    numero: '8', complemento: null, bairro: null, cidade: 'Cidade', estado: 'MG', cep: null });
  f.tables.configuracoes.push({ user_id: 41, chave: 'nomeEmpresa', valor: 'Credor real sintético' },
    { user_id: 42, chave: 'nomeEmpresa', valor: 'OUTRO OWNER' });
  return { ...f, storage: { from: (_bucket: string) => ({ getPublicUrl: (key: string) => ({ data: { publicUrl: `https://storage123.invalid/storage/v1/object/public/logos/${key}` } }) }) } };
}
const row = (chave: string, valor: unknown, user_id = 41) => ({ user_id, chave, valor });

describe('documento123 — aliases estritos e ausências confirmadas', () => {
  const pairs = [['nomeEmpresa', 'nome_empresa', 'nomeEmpresa'], ['cnpjEmpresa', 'cnpj_empresa', 'documento'],
    ['telefoneEmpresa', 'telefone_empresa', 'telefone'], ['whatsappEmpresa', 'whatsapp_empresa', 'telefone'],
    ['enderecoEmpresa', 'endereco_empresa', 'endereco'], ['logoUrl', 'logo_url', 'logoUrl'],
    ['pixKey', 'pix_key', 'pixKey'], ['tipoPix', 'tipo_pix', 'tipoPix'], ['nomeCobranca', 'nome_cobranca', 'nomeCobranca']] as const;
  it.each(pairs)('%s presente vence %s inclusive quando limpo', (camel, snake, out) => {
    expect(comporCredor123([row(snake, ' antigo ')], 41)[out]).toBe('antigo');
    expect(comporCredor123([row(snake, 'antigo'), row(camel, ' novo ')], 41)[out]).toBe('novo');
    expect(comporCredor123([row(snake, 'antigo'), row(camel, '')], 41)[out]).toBeNull();
    expect(comporCredor123([row(snake, 'antigo'), row(camel, '  ')], 41)[out]).toBeNull();
  });
  it('telefone de Configurações e fallback preenchido de Meu Perfil, sem migração', () => {
    expect(comporCredor123([row('telefoneEmpresa', 'fixo'), row('whatsappEmpresa', 'whats')], 41).telefone).toBe('fixo');
    expect(comporCredor123([row('telefoneEmpresa', ''), row('telefone_empresa', 'antigo'), row('whatsapp_empresa', 'whats')], 41).telefone).toBe('whats');
  });
  it('PIX não completa documento/tipo e nomeCobranca não completa nome empresarial', () => {
    const c = comporCredor123([row('pixKey', '12345678901'), row('nomeCobranca', 'Apelido')], 41);
    expect(c.documento).toBeNull(); expect(c.tipoPix).toBeNull(); expect(c.nomeEmpresa).toBeNull();
    expect(c.nomeCobranca).toBe('Apelido');
    expect(Object.values(comporCredor123([], 41))).toEqual(camposCredor123.map(() => null));
  });
  it.each([[row('nomeEmpresa', 'a'), row('nomeEmpresa', 'b')], [row('pixKey', {})], [row('pixKey', 'x', 42)], [row('segredo', 'x')]])('duplicata/malformado/owner/chave fora da allowlist são erros: %j', rows => {
    expect(() => comporCredor123(rows, 41)).toThrow();
  });
});

describe('documento123 — compositor real e leitor51 real, sem DB/env/rede', () => {
  it('compõe exclusivamente owner41 e preserva campos/parcelas sem zero de erro', async () => {
    const f = fixture();
    const d = await lerDocumento123(f, 41, 1, scope);
    expect(d).toMatchObject({ ownerId: 41, sessionScope: scope, contratoId: 1, clienteId: 2,
      contrato: { valorParcela: '110.00' }, cliente: { nome: 'Cliente sintético', cpfCnpj: 'DEV-123', telefone: 'DEV-TEL', endereco: 'Rua Devedor, 8, Cidade, MG' },
      credor: { nomeEmpresa: 'Credor real sintético', documento: null, tipoPix: null }, logoPublicBaseUrl: 'https://storage123.invalid/storage/v1/object/public/logos/' });
    expect(JSON.stringify(d)).not.toContain('OUTRO OWNER');
    const baseline = await listarParcelasEfetivas51(f, 41, { contratoId: 1 });
    expect(d.parcelas).toEqual(baseline.map(p => ({ id: p.id, contratoId: p.contratoId, clienteId: p.clienteId, numeroParcela: p.numeroParcela,
      valorOriginal: p.valorOriginal, valorPago: p.valorPago, dataVencimento: p.dataVencimento, dataPagamento: p.dataPagamento, status: p.status })));
    const config = f.calls.find(c => c.table === 'configuracoes')!;
    expect(config.fields).toBe('user_id,chave,valor');
    expect(config.filters).toEqual([['user_id', 41], ['chave', configuracoesDocumento123]]);
    const customer = f.calls.find(c => c.table === 'clientes')!;
    expect(customer.fields).not.toContain('*'); expect(customer.fields).not.toContain('chave_pix');
    expect(customer.filters).toEqual([['user_id', 41], ['id', 2]]);
    expect(f.rpcCalls.every(c => c.name === 'rpc_estado_obrigacoes51' && c.args.p_user_id === 41 && c.args.p_contrato_id === 1)).toBe(true);
  });
  it.each(['contrato-foreign', 'contrato-ausente', 'cliente-foreign', 'cliente-ausente', 'parcela-foreign', 'parcela-cliente', 'koletor', 'duplicata'] as const)('%s falha antes de configurações', async mode => {
    const f = fixture();
    if (mode === 'contrato-foreign') f.tables.contratos[0].user_id = 42;
    if (mode === 'contrato-ausente') f.tables.contratos.length = 0;
    if (mode === 'cliente-foreign') f.tables.clientes[0].user_id = 42;
    if (mode === 'cliente-ausente') f.tables.clientes.length = 0;
    if (mode === 'parcela-foreign') f.tables.parcelas[0].user_id = 42;
    if (mode === 'parcela-cliente') f.tables.parcelas[0].cliente_id = 9;
    if (mode === 'koletor') f.tables.koletores.push({ id: 7, user_id: 41, perfil: 'koletor', ativo: true });
    if (mode === 'duplicata') f.tables.contratos.push({ ...f.tables.contratos[0] });
    await expect(lerDocumento123(f, 41, 1, scope)).rejects.toThrow();
    expect(f.calls.some(c => c.table === 'configuracoes')).toBe(false);
    if (mode === 'koletor') expect(f.calls.find(c => c.table === 'contratos')!.filters).toContainEqual(['koletor_id', 7]);
  });
  it('adapter ignorando filtro de cliente/owner é recusado explicitamente', async () => {
    const f = fixture(); f.tables.clientes[0].user_id = 42;
    const from = (table: string) => {
      const q = f.from(table), eq = q.eq;
      if (table === 'clientes') q.eq = (k, v) => k === 'user_id' ? q : eq(k, v);
      return q;
    };
    await expect(lerDocumento123({ ...f, from }, 41, 1, scope)).rejects.toThrow();
    expect(f.calls.some(c => c.table === 'configuracoes')).toBe(false);
  });
  it('pai desaparecendo na segunda leitura não transforma falta de prova em parcelas vazias', async () => {
    const f = fixture(); let contractReads = 0;
    const from = (table: string) => {
      const q = f.from(table), range = q.range;
      if (table === 'contratos') q.range = async (start, end) => {
        if (++contractReads === 2) f.tables.contratos.length = 0;
        return range(start, end);
      };
      return q;
    };
    await expect(lerDocumento123({ ...f, from }, 41, 1, scope)).rejects.toThrow();
    expect(f.calls.some(c => c.table === 'configuracoes')).toBe(false);
  });
  it('configurações ausentes permitem nulls; erro/count/duplicata não viram ausência', async () => {
    const f = fixture(); f.tables.configuracoes.length = 0;
    const d = await lerDocumento123(f, 41, 1, scope);
    expect(d.camposCredorAusentes).toEqual(camposCredor123);
    for (const mode of ['error', 'count', 'duplicate']) {
      const g = fixture();
      const from = (table: string) => {
        const q = g.from(table), range = q.range;
        if (table === 'configuracoes') q.range = async (start, end) => {
          const r = await range(start, end);
          if (mode === 'error') return { ...r, error: { message: 'fixture' } } as any;
          if (mode === 'count') return { ...r, count: 999 };
          return { ...r, data: [...r.data, ...r.data], count: r.count * 2 };
        };
        return q;
      };
      await expect(lerDocumento123({ ...g, from }, 41, 1, scope)).rejects.toThrow();
    }
  });
  it('schema rejeita envelope cruzado, ausências adulteradas, duplicatas e owner extra no input', async () => {
    const d = await lerDocumento123(fixture(), 41, 1, scope);
    expect(documento123.safeParse({ ...d, contratoId: 9 }).success).toBe(false);
    expect(documento123.safeParse({ ...d, clienteId: 9 }).success).toBe(false);
    expect(documento123.safeParse({ ...d, camposCredorAusentes: [] }).success).toBe(false);
    expect(documento123.safeParse({ ...d, parcelas: [...d.parcelas, ...d.parcelas] }).success).toBe(false);
    expect(documentoInput123.safeParse({ contratoId: 1, sessionScope: scope, ownerId: 41 }).success).toBe(false);
  });
});
