import { clienteCorrespondeBusca, somenteDigitos } from "@shared/clientesInput";

export type ClienteEmprestimo133 = {
  id: number;
  userId: number;
  nome: string;
  cpfCnpj?: string | null;
  cnpj?: string | null;
  telefone?: string | null;
  whatsapp?: string | null;
};

const texto133 = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Apenas apresentação local. O cadastro continua validando cliente/empresa no servidor. */
export function clientesProprios133(clientes: readonly ClienteEmprestimo133[], empresaId: number) {
  if (!Number.isSafeInteger(empresaId) || empresaId <= 0) return [];
  return clientes.filter(cliente => cliente.userId === empresaId && Number.isSafeInteger(cliente.id) && cliente.id > 0 && typeof cliente.nome === "string");
}

export function buscarClientes133(clientes: readonly ClienteEmprestimo133[], empresaId: number, termo: string) {
  const busca = texto133(termo.trim());
  return clientesProprios133(clientes, empresaId).filter(cliente =>
    clienteCorrespondeBusca({ ...cliente, nome: texto133(cliente.nome) }, busca) ||
    clienteCorrespondeBusca({ telefone: cliente.whatsapp }, busca) ||
    clienteCorrespondeBusca({ cpfCnpj: cliente.cnpj }, busca),
  );
}

export function identificacaoCliente133(cliente: ClienteEmprestimo133) {
  const telefone = somenteDigitos(cliente.whatsapp || cliente.telefone || "");
  const documento = somenteDigitos(cliente.cpfCnpj || cliente.cnpj || "");
  const detalhe = telefone ? ` · Tel. final ${telefone.slice(-4)}` : documento ? ` · Doc. final ${documento.slice(-4)}` : "";
  return `${cliente.nome} — #${cliente.id}${detalhe}`;
}
