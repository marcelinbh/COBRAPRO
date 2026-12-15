import { useTranslation } from 'react-i18next';
import React, { useContext, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, Database, AlertCircle, CheckCircle, Users, FileText, DollarSign, Car, Loader2, Calendar } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { ContextoObservacoes109, ObservacaoDisponibilidade109 } from '@/components/ObservacaoDisponibilidade109';

function protegerCelulaCsv(value: unknown): string {
  const text = String(value ?? '');
  // Excel/LibreOffice podem interpretar texto iniciado por =, +, - ou @
  // como fórmula ao abrir um CSV. Números reais permanecem numéricos.
  if (typeof value === 'string' && /^[=+\-@]/.test(text)) return `'${text}`;
  return text;
}

export function jsonToCsv(data: any[]): string {
  if (!data || data.length === 0) return '';
  const flatten = (obj: any, prefix = ''): Record<string, any> => {
    return Object.keys(obj).reduce((acc: Record<string, any>, k) => {
      const pre = prefix ? `${prefix}_${k}` : k;
      if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
        Object.assign(acc, flatten(obj[k], pre));
      } else if (Array.isArray(obj[k])) {
        acc[pre] = JSON.stringify(obj[k]);
      } else {
        acc[pre] = obj[k];
      }
      return acc;
    }, {});
  };
  const flat = data.map(r => flatten(r));
  const headers = Array.from(new Set(flat.flatMap(r => Object.keys(r))));
  const rows = flat.map(r => headers.map(h => {
    const v = r[h] ?? '';
    const s = protegerCelulaCsv(v);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(','));
  return [headers.join(','), ...rows].join('\n');
}

function downloadCsv(content: string, filename: string) {
  const bom = '\uFEFF';
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function downloadJson(data: any, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function quantidadeConfirmada(value: unknown, consulta: { isSuccess: boolean; isFetching: boolean }): number | undefined {
  return consulta.isSuccess && !consulta.isFetching && typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : undefined;
}

function descricaoQuantidade(total: number | undefined, consulta: { isError: boolean; isFetching: boolean }): string {
  if (total !== undefined) return total === 0
    ? 'Nenhum registro retornado para esta conta e seleção'
    : `${total} registros retornados para esta conta e seleção`;
  if (consulta.isError) return 'Quantidade não confirmada; a última atualização não foi confirmada';
  if (consulta.isFetching) return 'Consulta em andamento; quantidade ainda não confirmada';
  return 'Quantidade ainda não confirmada';
}

const hoje = new Date().toISOString().split('T')[0];

export default function Backup() {
  const { t } = useTranslation();
  const observacoesAtivas109 = useContext(ContextoObservacoes109);
  const [formato, setFormato] = useState<'csv' | 'json'>('csv');
  const [exportando, setExportando] = useState<string | null>(null);
  const [filtroModalidade, setFiltroModalidade] = useState('todos');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState(hoje);

  const clientesConsulta = trpc.backup.exportarClientes.useQuery();
  const contratosConsulta = trpc.backup.exportarContratos.useQuery({ modalidade: 'todos' });
  const vendasConsulta = trpc.backup.exportarVendas.useQuery();
  const clientes = clientesConsulta.data;
  const contratos = contratosConsulta.data;
  const vendas = vendasConsulta.data;
  const totalClientes = quantidadeConfirmada(clientes?.total, clientesConsulta);
  const totalContratos = quantidadeConfirmada(contratos?.total, contratosConsulta);
  const totalProdutos = quantidadeConfirmada(vendas?.totalProdutos, vendasConsulta);
  const totalVeiculos = quantidadeConfirmada(vendas?.totalVeiculos, vendasConsulta);
  const totalVendas = totalProdutos !== undefined && totalVeiculos !== undefined ? totalProdutos + totalVeiculos : undefined;
  const quantidades = [totalClientes, totalContratos, totalVendas];
  const consultasParciais = quantidades.some(total => total !== undefined) && quantidades.some(total => total === undefined);
  const contratoEncontradoSemVinculoConfirmado = contratosConsulta.isSuccess && !contratosConsulta.isFetching
    && Array.isArray(contratos?.dados) && contratos.dados.some((contrato: any) => contrato?.id != null && contrato?.cliente_id != null
      && (contrato.clientes == null || (Array.isArray(contrato.clientes) && contrato.clientes.length === 0)));

  const exportarClientesMutation = trpc.backup.exportarClientes.useQuery(undefined, { enabled: false });
  const utils = trpc.useUtils();

  const handleExportar = async (tipo: string) => {
    setExportando(tipo);
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const date = new Date().toISOString().split('T')[0];
      
      // Limita a espera local; não cancela as requisições no backend.
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Exportação expirou após 30 segundos')), 30000);
      });

      if (tipo === 'clientes') {
        const res = await Promise.race([utils.backup.exportarClientes.fetch(), timeoutPromise]) as any;
        if (formato === 'csv') {
          downloadCsv(jsonToCsv(res.dados), `clientes_${date}.csv`);
        } else {
          downloadJson(res.dados, `clientes_${date}.json`);
        }
        toast.success(`${res.total} clientes retornados; download solicitado. Confira o arquivo na pasta de downloads.${res.total === 0 ? ' Nenhum registro retornado para esta conta e seleção; o arquivo pode estar vazio.' : ''}`);
      }

      else if (tipo === 'contratos') {
        const res = await Promise.race([utils.backup.exportarContratos.fetch({ modalidade: 'todos' }), timeoutPromise]) as any;
        if (formato === 'csv') {
          downloadCsv(jsonToCsv(res.dados), `contratos_${date}.csv`);
        } else {
          downloadJson(res.dados, `contratos_${date}.json`);
        }
        toast.success(`${res.total} contratos retornados; download solicitado. Confira o arquivo na pasta de downloads.${res.total === 0 ? ' Nenhum registro retornado para esta conta e seleção; o arquivo pode estar vazio.' : ''}`);
      }

      else if (tipo === 'contratos_diarios') {
        const res = await Promise.race([utils.backup.exportarContratos.fetch({ modalidade: 'diario' }), timeoutPromise]) as any;
        if (formato === 'csv') {
          downloadCsv(jsonToCsv(res.dados), `emprestimos_diarios_${date}.csv`);
        } else {
          downloadJson(res.dados, `emprestimos_diarios_${date}.json`);
        }
        toast.success(`${res.total} empréstimos diários retornados; download solicitado. Confira o arquivo na pasta de downloads.${res.total === 0 ? ' Nenhum registro retornado para esta conta e seleção; o arquivo pode estar vazio.' : ''}`);
      }

      else if (tipo === 'parcelas') {
        const res = await Promise.race([utils.backup.exportarParcelas.fetch({
          status: filtroStatus,
          dataInicio: dataInicio || undefined,
          dataFim: dataFim || undefined,
        }), timeoutPromise]) as any;
        if (formato === 'csv') {
          downloadCsv(jsonToCsv(res.dados), `parcelas_${date}.csv`);
        } else {
          downloadJson(res.dados, `parcelas_${date}.json`);
        }
        toast.success(`${res.total} parcelas retornadas; download solicitado. Confira o arquivo na pasta de downloads.${res.total === 0 ? ' Nenhum registro retornado para esta conta e seleção; o arquivo pode estar vazio.' : ''}`);
      }

      else if (tipo === 'vendas') {
        const res = await Promise.race([utils.backup.exportarVendas.fetch(), timeoutPromise]) as any;
        const todos = [
          ...res.produtos.map((p: any) => ({ tipo: 'produto', ...p })),
          ...res.veiculos.map((v: any) => ({ tipo: 'veiculo', ...v })),
        ];
        if (formato === 'csv') {
          downloadCsv(jsonToCsv(todos), `vendas_${date}.csv`);
        } else {
          downloadJson({ produtos: res.produtos, veiculos: res.veiculos }, `vendas_${date}.json`);
        }
        toast.success(`${todos.length} vendas retornadas; download solicitado. Confira o arquivo na pasta de downloads.${todos.length === 0 ? ' Nenhum registro retornado para esta conta e seleção; o arquivo pode estar vazio.' : ''}`);
      }

      else if (tipo === 'transacoes') {
        const res = await Promise.race([utils.backup.exportarTransacoes.fetch({
          dataInicio: dataInicio || undefined,
          dataFim: dataFim || undefined,
        }), timeoutPromise]) as any;
        if (formato === 'csv') {
          downloadCsv(jsonToCsv(res.dados), `transacoes_${date}.csv`);
        } else {
          downloadJson(res.dados, `transacoes_${date}.json`);
        }
        toast.success(`${res.total} transações retornadas; download solicitado. Confira o arquivo na pasta de downloads.${res.total === 0 ? ' Nenhum registro retornado para esta conta e seleção; o arquivo pode estar vazio.' : ''}`);
      }

      else if (tipo === 'completo') {
        const [cRes, pRes, vRes, tRes] = await Promise.race([Promise.all([
          utils.backup.exportarClientes.fetch(),
          utils.backup.exportarContratos.fetch({ modalidade: 'todos' }),
          utils.backup.exportarVendas.fetch(),
          utils.backup.exportarTransacoes.fetch({}),
        ]), timeoutPromise]);
        const backup = {
          dataExportacao: new Date().toISOString(),
          clientes: cRes.dados,
          contratos: pRes.dados,
          produtos: vRes.produtos,
          veiculos: vRes.veiculos,
          transacoes: tRes.dados,
          manifesto: {
            versao: 1,
            tipo: 'exportacao_parcial',
            restauracaoImplementada: false,
            escopo: 'Projeções legadas selecionadas; não é backup integral nem formato de restauração.',
            inventarioUniversal: false,
            snapshotGlobalCoerenteGarantido: false,
            incluidas: {
              clientes: { tabela: 'clientes', projecao: 'id, nome, cpf_cnpj, telefone, whatsapp, email, endereco, cidade, estado, cep, chave_pix, tipo_chave_pix, "createdAt"' },
              contratos: { tabela: 'contratos', projecao: 'id, cliente_id, modalidade, status, valor_principal, valor_parcela, numero_parcelas, taxa_juros, tipo_taxa, data_inicio, data_vencimento_primeira, dia_vencimento, multa_atraso, juros_mora_diario, etiquetas, "createdAt", clientes(nome, cpf_cnpj, telefone, whatsapp)' },
              produtos: { tabela: 'vendas_telefone', projecao: 'id, marca, modelo, imei, cor, armazenamento, custo, preco_venda, entrada_percentual, entrada_valor, num_parcelas, juros_mensal, valor_parcela, total_juros, total_a_receber, lucro_bruto, roi, payback_meses, comprador_nome, comprador_cpf, comprador_rg, comprador_telefone, comprador_email, comprador_estado_civil, comprador_profissao, comprador_instagram, comprador_cep, comprador_cidade, comprador_estado, comprador_endereco, comprador_local_trabalho, status, data_venda, "createdAt"' },
              veiculos: { tabela: 'veiculos', projecao: 'id, cliente_id, placa, marca, modelo, ano, cor, renavam, chassi, observacoes, "createdAt", "updatedAt"' },
              transacoes: { tabela: 'transacoes_caixa', projecao: 'id, conta_caixa_id, tipo, categoria, descricao, valor, data_transacao, "createdAt", contas_caixa(nome)' },
            },
            aliasesLegados: { produtos: 'vendas_telefone' },
            exclusoesConhecidas: ['parcelas', 'produtos_reais', 'contas_caixa_completas', 'familia_Vendas74', 'familia_Despesas68'],
          },
        };
        downloadJson(backup, `exportacao_parcial_cobrapro_${date}.json`);
        toast.success(<div><p>Download da exportação parcial (JSON) solicitado. Confira o arquivo na pasta de downloads; não permite restauração integral.</p><ContextoObservacoes109.Provider value={observacoesAtivas109}><ObservacaoDisponibilidade109 tipo="parcial" compacta /></ContextoObservacoes109.Provider></div>);
      }
    } catch (e: any) {
      toast.error(<div><p>{e?.message === 'Exportação expirou após 30 segundos' ? 'A espera local terminou após 30 segundos; a consulta pode continuar. Não foi possível confirmar a conclusão da exportação. Confira os downloads e aguarde a conclusão; isso não comprova perda de dados.' : 'Não foi possível confirmar a conclusão da exportação. Isso não comprova perda de dados. Confira os downloads e aguarde a confirmação do resultado.'}</p>{e?.message && <p>Detalhe informado: {String(e.message)}</p>}<ContextoObservacoes109.Provider value={observacoesAtivas109}><ObservacaoDisponibilidade109 tipo="consulta" compacta /></ContextoObservacoes109.Provider></div>);
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      setExportando(null);
    }
  };

  const isLoading = (tipo: string) => exportando === tipo;

  return (
    <div className="cp-page143 space-y-6">
      {/* Header */}
      <div>
        <h1 className="cp-page143-title text-3xl font-bold text-foreground">{t('backup.title')}</h1>
        <p className="text-muted-foreground mt-1">{t('backup.subtitle')}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-blue-500/10 border-blue-500/30 p-4">
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8 text-blue-400" />
            <div>
              <div className="text-blue-400 text-sm">Clientes</div>
              <div className="text-2xl font-bold text-blue-300">{totalClientes ?? '—'}</div>
            </div>
          </div>
        </Card>
        <Card className="bg-emerald-500/10 border-emerald-500/30 p-4">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-emerald-400" />
            <div>
              <div className="text-emerald-400 text-sm">Contratos</div>
              <div className="text-2xl font-bold text-emerald-300">{totalContratos ?? '—'}</div>
            </div>
          </div>
        </Card>
        <Card className="bg-purple-500/10 border-purple-500/30 p-4">
          <div className="flex items-center gap-3">
            <DollarSign className="w-8 h-8 text-purple-400" />
            <div>
              <div className="text-purple-400 text-sm">{t('backup.totalProducts')}</div>
              <div className="text-2xl font-bold text-purple-300">{totalProdutos ?? '—'}</div>
            </div>
          </div>
        </Card>
        <Card className="bg-orange-500/10 border-orange-500/30 p-4">
          <div className="flex items-center gap-3">
            <Car className="w-8 h-8 text-orange-400" />
            <div>
              <div className="text-orange-400 text-sm">{t('backup.vehicles')}</div>
              <div className="text-2xl font-bold text-orange-300">{totalVeiculos ?? '—'}</div>
            </div>
          </div>
        </Card>
      </div>
      <p className="text-xs text-muted-foreground">As quantidades se referem somente às projeções retornadas para esta conta e seleção. “—” significa quantidade ainda não confirmada, não zero; dados de consultas anteriores ficam ocultos enquanto a atualização não estiver confirmada.</p>
      {(contratoEncontradoSemVinculoConfirmado || consultasParciais) && (
        <div>
          <ObservacaoDisponibilidade109 tipo={contratoEncontradoSemVinculoConfirmado ? 'registro' : 'parcial'} />
          <p className="text-sm text-muted-foreground">{contratoEncontradoSemVinculoConfirmado
            ? 'Contrato encontrado na resposta, mas os dados do cliente vinculado não foram confirmados nesta consulta. Preserve o registro e não recadastre o empréstimo para remover o aviso.'
            : 'Somente as seções com quantidade confirmada têm resposta válida para esta apresentação; as demais continuam não confirmadas.'}</p>
        </div>
      )}

      {/* Formato */}
      <Card className="bg-card border-border p-5">
        <h2 className="text-base font-semibold text-foreground mb-3">Formato de Exportação</h2>
        <div className="flex gap-6">
          {(['csv', 'json'] as const).map(f => (
            <label key={f} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="formato" value={f} checked={formato === f} onChange={() => setFormato(f)} className="w-4 h-4 accent-blue-500" />
              <span className="text-foreground font-medium">{f === 'csv' ? 'CSV (Planilha)' : 'JSON (Estruturado)'}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* Filtros de Período */}
      <Card className="bg-card border-border p-5">
        <h2 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground" /> Filtros (para Parcelas e Transações)
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Data Início</label>
            <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded text-foreground text-sm" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Data Fim</label>
            <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded text-foreground text-sm" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Status Parcelas</label>
            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger className="bg-background border-input text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Status</SelectItem>
                <SelectItem value="paga">Pagas</SelectItem>
                <SelectItem value="pendente">Pendentes</SelectItem>
                <SelectItem value="atrasada">Atrasadas</SelectItem>
                <SelectItem value="vencendo_hoje">Vencendo Hoje</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Exportações Individuais */}
      <Card className="bg-card border-border p-5">
        <h2 className="text-base font-semibold text-foreground mb-4">Exportar por Módulo</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { tipo: 'clientes', label: 'Clientes', icon: Users, color: 'blue', desc: descricaoQuantidade(totalClientes, clientesConsulta) },
            { tipo: 'contratos', label: 'Todos os Contratos', icon: FileText, color: 'emerald', desc: descricaoQuantidade(totalContratos, contratosConsulta) },
            { tipo: 'contratos_diarios', label: 'Empréstimos Diários', icon: FileText, color: 'yellow', desc: 'Somente modalidade Diário' },
            { tipo: 'parcelas', label: 'Parcelas', icon: DollarSign, color: 'purple', desc: 'Com filtros de data e status' },
            { tipo: 'vendas', label: t('backup.sales'), icon: Car, color: 'orange', desc: descricaoQuantidade(totalVendas, vendasConsulta) },
            { tipo: 'transacoes', label: 'Transações de Caixa', icon: Database, color: 'pink', desc: 'Com filtro de período' },
          ].map(({ tipo, label, icon: Icon, color, desc }) => (
            <div key={tipo} className={`flex items-center justify-between p-4 bg-${color}-500/10 border border-${color}-500/30 rounded-lg`}>
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 text-${color}-400`} />
                <div>
                  <div className={`font-semibold text-${color}-300 text-sm`}>{label}</div>
                  <div className="text-xs text-muted-foreground">{desc}</div>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className={`border-${color}-500/50 text-${color}-400 hover:bg-${color}-500/20 gap-1.5`}
                onClick={() => handleExportar(tipo)}
                disabled={!!exportando}
              >
                {isLoading(tipo) ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                {isLoading(tipo) ? 'Exportando...' : 'Exportar'}
              </Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Exportação parcial legada */}
      <Card className="bg-card border-border p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-8 h-8 text-blue-400" />
            <div>
              <div className="font-semibold text-foreground">{t('backup.fullBackup')}</div>
              <div className="text-sm text-muted-foreground">{t('backup.fullBackupSubtitle')}</div>
              <p className="text-sm text-muted-foreground mt-2">Não inclui parcelas nem todas as entidades e campos; não garante snapshot global coerente. Os filtros acima aplicam-se somente às exportações individuais de Parcelas e Transações, não a esta exportação parcial.</p>
            </div>
          </div>
          <Button
            onClick={() => handleExportar('completo')}
            disabled={!!exportando}
            className="bg-blue-600 hover:bg-blue-700 gap-2"
          >
            {isLoading('completo') ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isLoading('completo') ? t('backup.exporting') : t('backup.fullBackupButton')}
          </Button>
        </div>
      </Card>

      {/* Aviso */}
      <Card className="bg-yellow-500/10 border-yellow-500/30 p-4 flex gap-3">
        <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-yellow-400">Dados Sensíveis</div>
          <p className="text-sm text-yellow-300 mt-1">
            O arquivo de backup contém informações sensíveis de clientes. Guarde-o em local seguro e não compartilhe com terceiros.
          </p>
        </div>
      </Card>
    </div>
  );
}
