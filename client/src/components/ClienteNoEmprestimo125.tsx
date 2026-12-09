import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { NovoClienteModal } from "@/pages/Clientes";

type Cliente125 = { id: number; userId: number; nome: string; [key: string]: any };
type Leitura125 = { data?: { clientes: Cliente125[] }; isError?: boolean; isLoading?: boolean; isFetching?: boolean; error?: unknown };
type Props125 = {
  userId: number; clienteId: string; disabled: boolean;
  podeAbrir: () => boolean;
  reconsultar: () => Promise<Leitura125>;
  onSelect: (id: number) => void;
  onBusyChange: (busy: boolean) => void;
};

/** Apenas cadastro de cliente: nenhuma intenção, cálculo ou operação financeira. */
export function ClienteNoEmprestimo125(props: Props125) {
  const atual = useRef(props); atual.current = props;
  const geracao = useRef({ userId: props.userId, ativa: false });
  if (geracao.current.userId !== props.userId) {
    geracao.current.ativa = false;
    geracao.current = { userId: props.userId, ativa: false };
  }
  const scope = geracao.current;
  const ticket = useRef(0), ocupado = useRef(false);
  const [modal, setModal] = useState<{ token: number; cliente?: Cliente125 } | null>(null);
  const [conferindo, setConferindo] = useState(false), [aviso, setAviso] = useState("");
  const valido = (token: number) => geracao.current === scope && scope.ativa && ticket.current === token;
  useEffect(() => {
    scope.ativa = true;
    return () => { scope.ativa = false; ticket.current++; };
  }, [scope]);
  function busy(value: boolean) {
    ocupado.current = value;
    atual.current.onBusyChange(value);
  }
  async function listaAtual(token: number) {
    if (!valido(token)) return null;
    const resultado = await atual.current.reconsultar();
    if (!valido(token)) return null;
    if (resultado.isError || resultado.error || resultado.isLoading || resultado.isFetching || !Array.isArray(resultado.data?.clientes)) {
      throw new Error("Não foi possível conferir a lista atual de clientes.");
    }
    return resultado.data.clientes;
  }
  async function abrir(documentos: boolean) {
    if (!scope.ativa || ocupado.current || atual.current.disabled || !atual.current.podeAbrir()) return;
    const token = ++ticket.current;
    busy(true); setAviso("");
    if (!documentos) { setModal({ token }); return; }
    setConferindo(true);
    try {
      const id = Number(atual.current.clienteId);
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Selecione um cliente da sua empresa.");
      const clientes = await listaAtual(token);
      if (!valido(token) || !clientes) return;
      const encontrados = clientes.filter(c => c.id === id);
      if (encontrados.length !== 1 || encontrados[0].userId !== scope.userId) throw new Error("O cliente não foi confirmado na sua empresa. Confira a seleção.");
      // Snapshot completo e estável: refetch não reinicializa a edição aberta.
      setModal({ token, cliente: { ...encontrados[0] } });
    } catch {
      if (valido(token)) { setAviso("Não foi possível abrir os documentos do cliente. Seu empréstimo continua preenchido; confira os dados e tente abrir novamente."); busy(false); }
    } finally { if (valido(token)) setConferindo(false); }
  }
  async function salvo(id: number, token: number) {
    if (!valido(token)) return;
    setConferindo(true);
    try {
      if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) throw new Error("Identificador de cliente não confirmado.");
      const clientes = await listaAtual(token);
      if (!valido(token) || !clientes) return;
      const encontrados = clientes.filter(c => c.id === id);
      if (encontrados.length !== 1 || encontrados[0].userId !== scope.userId) throw new Error("Cliente não confirmado na empresa atual.");
      atual.current.onSelect(id);
      if (valido(token)) setAviso("Cliente salvo e conferido. Os valores do empréstimo foram mantidos.");
    } catch {
      if (valido(token)) setAviso("O cadastro foi salvo, mas a releitura não confirmou o cliente. Atualize os dados e selecione o cadastro existente; não o crie novamente.");
    } finally { if (valido(token)) setConferindo(false); }
  }
  function fechar(token: number) {
    if (!valido(token)) return;
    ticket.current++; setModal(null); setConferindo(false); busy(false);
  }
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" disabled={props.disabled || ocupado.current} onClick={() => abrir(false)}>Cadastrar cliente</Button>
      <Button type="button" variant="outline" size="sm" disabled={props.disabled || ocupado.current || !props.clienteId} onClick={() => abrir(true)}>Documentos do cliente (opcional)</Button>
    </div>
    {conferindo && <p role="status" className="text-xs text-muted-foreground">Conferindo o cadastro do cliente...</p>}
    {aviso && <p role="status" className="text-sm">{aviso}</p>}
    {modal && <NovoClienteModal key={modal.token} open onClose={() => fechar(modal.token)} onSuccess={() => {}} onSave={id => salvo(id, modal.token)} clienteEditar={modal.cliente} abaInicial={modal.cliente ? "documentos" : "dados"} />}
  </div>;
}
