import { useId, useState, type ChangeEventHandler } from "react";
import { Input } from "@/components/ui/input";
import { buscarClientes133, clientesProprios133, identificacaoCliente133, type ClienteEmprestimo133 as Cliente } from "@/lib/clienteEmprestimo133";

type Props = {
  clientes: readonly Cliente[];
  empresaId: number;
  value: string;
  onChange: ChangeEventHandler<HTMLSelectElement>;
  disabled?: boolean;
};

export function ClienteEmprestimo133({ clientes, empresaId, value, onChange, disabled = false }: Props) {
  const [busca, setBusca] = useState("");
  const id = useId();
  const proprios = clientesProprios133(clientes, empresaId);
  const encontrados = buscarClientes133(proprios, empresaId, busca);
  const selecionado = proprios.find(cliente => String(cliente.id) === value);
  // Buscar outro nome nunca apaga, troca ou oculta a identidade já escolhida.
  const manterSelecionado = selecionado && !encontrados.some(cliente => cliente.id === selecionado.id);
  const opcoes = manterSelecionado ? [selecionado, ...encontrados] : encontrados;

  return <div className="min-w-0 space-y-2">
    <label htmlFor={`${id}-busca`} className="block text-sm font-medium">Buscar cliente</label>
    <Input id={`${id}-busca`} type="search" autoComplete="off" maxLength={255} disabled={disabled}
      value={busca} onChange={event => setBusca(event.target.value)}
      placeholder="Nome, CPF/CNPJ, telefone ou WhatsApp" aria-describedby={`${id}-resultado`} />
    <label htmlFor={`${id}-cliente`} className="block text-sm font-medium">Cliente da empresa</label>
    <select id={`${id}-cliente`} aria-label="Cliente da empresa" aria-describedby={`${id}-resultado`}
      className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background p-2 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      value={value} onChange={onChange} disabled={disabled}>
      <option value="">Selecione o cliente</option>
      {opcoes.map(cliente => <option key={cliente.id} value={cliente.id}>{identificacaoCliente133(cliente)}</option>)}
    </select>
    <p id={`${id}-resultado`} role="status" aria-live="polite" className="text-xs text-muted-foreground">
      {busca.trim() ? `${encontrados.length} cliente(s) encontrado(s).` : "Busque ou escolha um cliente da lista."}
      {busca.trim() && encontrados.length === 0 && " Limpe a busca ou cadastre um novo cliente abaixo."}
    </p>
    {selecionado && <p className="break-words rounded-lg bg-muted/40 p-2 text-sm">
      <span className="font-medium">Cliente selecionado: </span>{identificacaoCliente133(selecionado)}
      {manterSelecionado && <span className="block text-xs text-muted-foreground">A busca não alterou sua seleção. Escolha outro cliente na lista para trocar.</span>}
    </p>}
  </div>;
}
