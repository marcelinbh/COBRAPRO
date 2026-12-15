'use client';
import "@/components/cliente140.css";
import { useTranslation } from 'react-i18next';
import { textoSeguroParaPlanilha } from "@/lib/spreadsheetSafety";
import { useState, useRef, useLayoutEffect } from "react";
import { clienteCreateInput, clienteUpdateInput, clienteTextoOpcional, clienteCorrespondeBusca } from "@shared/clientesInput";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { ObservacaoDisponibilidade109 } from "@/components/ObservacaoDisponibilidade109";
import AutocadastroClientes122 from "@/components/AutocadastroClientes122";
import { ResumoDocumentos143 } from "@/components/ResumoDocumentos143";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Plus, Search, User, Star, Trash2, Eye, Camera, MapPin, FileText,
  AlertCircle, Upload, Download, X, File, Image as ImageIcon, Pencil
} from "lucide-react";

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function getInitials(nome: string) {
  return nome.split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase();
}
const AVATAR_COLORS = [
  "bg-red-500", "bg-orange-500", "bg-amber-500", "bg-green-500",
  "bg-teal-500", "bg-blue-500", "bg-indigo-500", "bg-purple-500",
  "bg-pink-500", "bg-rose-500",
];
function getAvatarColor(nome: string) {
  let hash = 0;
  for (let i = 0; i < nome.length; i++) hash = nome.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ─── MÁSCARAS ─────────────────────────────────────────────────────────────────
function maskCPF(v: string) {
  return v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}
function maskCNPJ(v: string) {
  return v.replace(/\D/g, "").slice(0, 14)
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}
function maskRG(v: string) {
  return v.replace(/\D/g, "").slice(0, 9)
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1})$/, "$1-$2");
}
function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
  return d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
}
function maskCEP(v: string) {
  return v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d{0,3})/, "$1-$2");
}// ─── SCORE BADGE ──────────────────────────────────────────────────────────────────
function ScoreBadge({ score }: { score: number }) {
  const { t } = useTranslation();
  let color = "text-green-500 bg-green-500/15 border-green-500/30";
  let label = t('common.excellent');
  if (score < 300) { color = "text-red-500 bg-red-500/15 border-red-500/30"; label = t('common.poor'); }
  else if (score < 500) { color = "text-yellow-500 bg-yellow-500/15 border-yellow-500/30"; label = t('common.regular'); }
  else if (score < 700) { color = "text-foreground bg-muted border-border"; label = t('common.good'); }
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${color}`}>
      <Star className="h-3 w-3" />{score}
    </span>
  );
}

function StatusBadge({ status }: { status: boolean }) {
  const { t } = useTranslation();
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${status ? "bg-green-500/15 text-green-500 border-green-500/30" : "bg-gray-500/15 text-gray-500 border-gray-500/30"}`}>
      {status ? `✓ ${t('common.active')}` : t('common.inactiveStatus')}
    </span>
  );
}// ─── UPLOAD HELPER ────────────────────────────────────────────────────────────
async function uploadFile(file: File, folder = "clientes", geracaoValida: () => boolean = () => false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        // A leitura local pode terminar depois de fechar/trocar cliente ou sessão.
        if (!geracaoValida()) throw new Error("Upload fora da geração atual");
        const base64 = (reader.result as string).split(",")[1];
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base64, contentType: file.type, filename: file.name, folder }),
        });
        if (!geracaoValida()) throw new Error("Upload fora da geração atual");
        if (!res.ok) throw new Error("Upload falhou");
        const { url } = await res.json();
        if (!geracaoValida()) throw new Error("Upload fora da geração atual");
        if (typeof url !== "string" || !url) throw new Error("URL do upload não confirmada");
        resolve(url);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(reader.error || new Error("Leitura do arquivo falhou"));
    reader.onabort = () => reject(new Error("Leitura do arquivo cancelada"));
    if (!geracaoValida()) { reject(new Error("Upload fora da geração atual")); return; }
    reader.readAsDataURL(file);
  });
}

// ─── TIPOS ────────────────────────────────────────────────────────────────────
interface DocumentoSalvo {
  url: string;
  nome: string;
  tamanho?: number;
  data?: string;
  descricao?: string;
}

function interpretarDocumentosCliente125(valor: unknown): DocumentoSalvo[] | null {
  if (valor == null || valor === "") return [];
  if (typeof valor !== "string") return null;
  try {
    const docs: unknown = JSON.parse(valor);
    if (!Array.isArray(docs) || docs.some(doc => !doc || typeof doc !== "object"
      || typeof doc.url !== "string" || typeof doc.nome !== "string"
      || ["data", "descricao"].some(key => doc[key] != null && typeof doc[key] !== "string")
      || (doc.tamanho != null && (typeof doc.tamanho !== "number" || !Number.isFinite(doc.tamanho) || doc.tamanho < 0)))) return null;
    return docs;
  } catch { return null; }
}

// ─── MODAL NOVO/EDITAR CLIENTE ────────────────────────────────────────────────
interface NovoClienteModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clienteEditar?: any;
  onSave?: (id: number) => void | Promise<void>;
  abaInicial?: "dados" | "endereco" | "documentos";
}

export function NovoClienteModal({ open, onClose, onSuccess, clienteEditar, onSave, abaInicial = "dados" }: NovoClienteModalProps) {
  const { t } = useTranslation();
  const isEdit = !!clienteEditar;
  const [aba, setAba] = useState<"dados" | "endereco" | "documentos">("dados");

  // Dados Pessoais
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [rg, setRg] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [profissao, setProfissao] = useState("");
  const [tipoCliente, setTipoCliente] = useState("emprestimo");
  const [isReferral, setIsReferral] = useState(false);
  const [ativo, setAtivo] = useState(true);
  const [observacoes, setObservacoes] = useState("");
  const [fotoUrl, setFotoUrl] = useState("");
  const [fotoPreview, setFotoPreview] = useState("");
  const [uploadingFoto, setUploadingFoto] = useState(false);

  // Endereço
  const [cep, setCep] = useState("");
  const [endereco, setEndereco] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);

  // Documentos
  const [docDescricao, setDocDescricao] = useState("");
  const [documentos, setDocumentos] = useState<DocumentoSalvo[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadNaoConfirmado, setUploadNaoConfirmado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvamentoNaoConfirmado, setSalvamentoNaoConfirmado] = useState(false);
  const [salvamentoConfirmado, setSalvamentoConfirmado] = useState(false);
  const [falhaAposSalvar, setFalhaAposSalvar] = useState(false);
  const [documentosAlterados, setDocumentosAlterados] = useState(false);
  const busySalvar125 = useRef(false);
  const busyFoto125 = useRef(false);
  const busyDocumento125 = useRef(false);
  const confirmado125 = useRef(false);
  const envioFormulario125 = useRef(false);
  const montado125 = useRef(false);
  const consultaCep125 = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);

  const auth = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnMount: false, refetchOnWindowFocus: false });
  const identidadeAuth125 = JSON.stringify([auth.data?.id ?? null, auth.data?.openId ?? null]);
  const idAuthValido125 = typeof auth.data?.id === "number" && Number.isSafeInteger(auth.data.id) && auth.data.id > 0;
  const sessaoPronta125 = auth.isSuccess && !auth.isLoading && !auth.isPending && !auth.isFetching && !auth.isError
    && idAuthValido125;
  const abertura125 = useRef({ aberta: false, numero: 0, identidade: null as string | null, userId: null as number | null, invalidada: false });
  if (!open) abertura125.current.aberta = false;
  else if (!abertura125.current.aberta) {
    abertura125.current = { aberta: true, numero: abertura125.current.numero + 1, identidade: null, userId: null, invalidada: false };
  }
  if (open && !abertura125.current.invalidada) {
    if (abertura125.current.identidade === null) {
      // O primeiro loading não é uma identidade e não pode prender a abertura a undefined.
      if (sessaoPronta125) {
        abertura125.current.identidade = identidadeAuth125;
        abertura125.current.userId = auth.data!.id;
      }
    } else if ((idAuthValido125 || (auth.isSuccess && !auth.isLoading && !auth.isPending && !auth.isFetching && !auth.isError))
      && abertura125.current.identidade !== identidadeAuth125) {
      // Nem o retorno A → B → A nem novas props recuperam esta mesma abertura.
      abertura125.current.invalidada = true;
    }
    if (abertura125.current.identidade !== null && isEdit && clienteEditar.userId !== abertura125.current.userId) {
      abertura125.current.invalidada = true;
    }
  }
  const numeroAbertura125 = abertura125.current.numero;
  const identidadeAbertura125 = abertura125.current.identidade;
  const reabrirCadastro125 = abertura125.current.invalidada;
  const snapshotVisivel125 = open && identidadeAbertura125 !== null && !reabrirCadastro125;
  const ownerCompativel125 = !isEdit || (idAuthValido125 && clienteEditar.userId === auth.data?.id);
  const observacao125 = [open, clienteEditar, clienteEditar?.id, clienteEditar?.userId, identidadeAuth125, reabrirCadastro125,
    auth.isLoading, auth.isPending, auth.isFetching, auth.isError, auth.isSuccess];
  const escopo125 = useRef({ numero: 0, observacao: [] as unknown[], fechado: false });
  // Observar todas as transições, inclusive A → B → A, antes de qualquer retorno assíncrono.
  // Não depender só do id final ou de um effect passivo para invalidar closures antigas.
  if (observacao125.some((valor, i) => !Object.is(valor, escopo125.current.observacao[i]))) {
    escopo125.current = { numero: escopo125.current.numero + 1, observacao: observacao125, fechado: false };
  }
  const geracao125 = escopo125.current.numero;
  const geracaoValida125 = () => montado125.current && snapshotVisivel125 && sessaoPronta125 && ownerCompativel125
    && !abertura125.current.invalidada && abertura125.current.identidade === identidadeAuth125
    && !escopo125.current.fechado && escopo125.current.numero === geracao125;
  const documentosInterpretados125 = interpretarDocumentosCliente125(clienteEditar?.documentosUrls);
  const documentosNaoInterpretaveis = documentosInterpretados125 === null;
  const createMutation = trpc.clientes.create.useMutation();
  const updateMutation = trpc.clientes.update.useMutation();

  useLayoutEffect(() => {
    montado125.current = true;
    busySalvar125.current = false;
    busyFoto125.current = false;
    busyDocumento125.current = false;
    consultaCep125.current += 1;
    setSalvando(false);
    setUploadingFoto(false);
    setUploadingDoc(false);
    setBuscandoCep(false);
    setDragging(false);
    setUploadNaoConfirmado(false);
    setSalvamentoNaoConfirmado(false);
    return () => { montado125.current = false; };
  }, [geracao125]);

  const fecharModal125 = () => {
    if (!montado125.current || escopo125.current.numero !== geracao125 || escopo125.current.fechado) return;
    // Invalidação síncrona: nem o próximo microtask aguarda o rerender de open=false.
    escopo125.current.fechado = true;
    escopo125.current.numero += 1;
    onClose();
  };

  // Só uma abertura real (ou troca de cliente na mesma identidade) recebe outro snapshot.
  // Refetch/erro transitório não repopula campos nem remove a confirmação de envio.
  useLayoutEffect(() => {
    if (!snapshotVisivel125) return;
    confirmado125.current = false;
    envioFormulario125.current = false;
    setSalvamentoConfirmado(false);
    setFalhaAposSalvar(false);
    setDocumentosAlterados(false);
    setDocDescricao("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (fotoInputRef.current) fotoInputRef.current.value = "";
    if (clienteEditar) {
      setNome(clienteEditar.nome || "");
      setCpf(clienteEditar.cpfCnpj || "");
      setCnpj(clienteEditar.cnpj || "");
      setRg(clienteEditar.rg || "");
      setEmail(clienteEditar.email || "");
      setTelefone(clienteEditar.telefone || "");
      setInstagram(clienteEditar.instagram || "");
      setFacebook(clienteEditar.facebook || "");
      setProfissao(clienteEditar.profissao || "");
      setTipoCliente(clienteEditar.tipoCliente || "emprestimo");
      setIsReferral(clienteEditar.isReferral || false);
      setAtivo(clienteEditar.ativo !== false);
      setObservacoes(clienteEditar.observacoes || "");
      setFotoUrl(clienteEditar.fotoUrl || "");
      setFotoPreview(clienteEditar.fotoUrl || "");
      setCep(clienteEditar.cep || "");
      setEndereco(clienteEditar.endereco || "");
      setNumero(clienteEditar.numero || "");
      setComplemento(clienteEditar.complemento || "");
      setBairro(clienteEditar.bairro || "");
      setCidade(clienteEditar.cidade || "");
      setEstado(clienteEditar.estado || "");
      // [] é apenas a apresentação local; JSON legado inválido nunca entra no payload.
      setDocumentos(interpretarDocumentosCliente125(clienteEditar.documentosUrls) ?? []);
    } else {
      setNome(""); setCpf(""); setCnpj(""); setRg(""); setEmail(""); setTelefone("");
      setInstagram(""); setFacebook(""); setProfissao(""); setTipoCliente("emprestimo");
      setIsReferral(false); setAtivo(true); setObservacoes(""); setFotoUrl(""); setFotoPreview("");
      setCep(""); setEndereco(""); setNumero(""); setComplemento(""); setBairro(""); setCidade(""); setEstado("");
      setDocumentos([]);
    }
    setAba(abaInicial);
  }, [clienteEditar, clienteEditar?.id, clienteEditar?.userId, open, numeroAbertura125, identidadeAbertura125]);

  const podeEditar125 = () => geracaoValida125() && !busySalvar125.current
    && !confirmado125.current && !envioFormulario125.current;

  const alterarCampo125 = <T,>(setter: (value: T) => void, value: T) => {
    if (podeEditar125()) setter(value);
  };

  // Busca CEP automática
  const buscarCep = async (cepVal: string) => {
    if (!podeEditar125()) return;
    const consulta = ++consultaCep125.current;
    const cepLimpo = cepVal.replace(/\D/g, "");
    if (cepLimpo.length !== 8) { setBuscandoCep(false); return; }
    const consultaValida = () => podeEditar125() && consultaCep125.current === consulta;
    setBuscandoCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      if (!consultaValida()) return;
      const data = await res.json();
      if (!consultaValida()) return;
      if (!data.erro) {
        setEndereco(data.logradouro || "");
        setBairro(data.bairro || "");
        setCidade(data.localidade || "");
        setEstado(data.uf || "");
      }
    } catch {
      // Falha de consulta não deve alterar os dados já informados.
    } finally {
      if (consultaValida()) setBuscandoCep(false);
    }
  };

  // Upload de foto
  const handleFotoChange = async (file: File) => {
    if (!podeEditar125() || busyFoto125.current) return;
    if (!file.type.startsWith("image/")) { toast.error(t('toast_error.selecione_uma_imagem')); return; }
    busyFoto125.current = true;
    setUploadingFoto(true);
    setUploadNaoConfirmado(false);
    try {
      const preview = URL.createObjectURL(file);
      if (!geracaoValida125()) return;
      setFotoPreview(preview);
      const url = await uploadFile(file, "clientes/fotos", geracaoValida125);
      if (!geracaoValida125()) return;
      setFotoUrl(url);
      toast.success(t('toast_success.foto_carregada'));
    } catch {
      if (!geracaoValida125()) return;
      setUploadNaoConfirmado(true);
      toast.error(t('toast_error.erro_ao_fazer_upload_da_foto'));
    } finally {
      if (geracaoValida125()) {
        busyFoto125.current = false;
        setUploadingFoto(false);
      }
    }
  };

  // Upload de documentos
  const handleDocumentoUpload = async (files: FileList | File[]) => {
    if (!podeEditar125() || busyDocumento125.current || documentosNaoInterpretaveis) return;
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;
    busyDocumento125.current = true;
    setUploadingDoc(true);
    setUploadNaoConfirmado(false);
    try {
      const novos: DocumentoSalvo[] = [];
      for (const file of fileArr) {
        if (!geracaoValida125()) return;
        const url = await uploadFile(file, "clientes/documentos", geracaoValida125);
        if (!geracaoValida125()) return;
        novos.push({
          url,
          nome: file.name,
          tamanho: file.size,
          data: new Date().toLocaleDateString("pt-BR"),
          descricao: docDescricao || undefined,
        });
      }
      if (!geracaoValida125()) return;
      setDocumentos(prev => geracaoValida125() ? [...prev, ...novos] : prev);
      setDocumentosAlterados(true);
      setDocDescricao("");
      toast.success(`${novos.length} documento(s) enviado(s)!`);
    } catch {
      if (!geracaoValida125()) return;
      setUploadNaoConfirmado(true);
      toast.error(t('toast_error.erro_ao_fazer_upload_dos_documentos'));
    } finally {
      if (geracaoValida125()) {
        busyDocumento125.current = false;
        setUploadingDoc(false);
      }
    }
  };

  const removerDocumento = (idx: number) => {
    if (!podeEditar125() || busyDocumento125.current || documentosNaoInterpretaveis) return;
    setDocumentos(prev => geracaoValida125() ? prev.filter((_, i) => i !== idx) : prev);
    setDocumentosAlterados(true);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!podeEditar125() || documentosNaoInterpretaveis) return;
    setDragging(false);
    if (e.dataTransfer.files.length > 0) handleDocumentoUpload(e.dataTransfer.files);
  };

  const handleSalvar = async () => {
    if (!podeEditar125() || busyFoto125.current || busyDocumento125.current) return;
    if (!nome.trim()) { toast.error(t('toast_error.nome_é_obrigatório')); setAba("dados"); return; }
    const clienteOperacao125 = clienteEditar;
    const idOperacao125 = clienteOperacao125?.id;
    if (isEdit && (typeof idOperacao125 !== "number" || !Number.isSafeInteger(idOperacao125) || idOperacao125 <= 0)) {
      toast.error("Identificador do cliente não confirmado. Reabra o cadastro pela lista.");
      return;
    }
    const opcional = (value: string) => clienteTextoOpcional(value, isEdit);
    const payload = {
      nome,
      cpfCnpj: opcional(cpf),
      cnpj: opcional(cnpj),
      rg: opcional(rg),
      email: opcional(email),
      telefone: opcional(telefone),
      instagram: opcional(instagram),
      facebook: opcional(facebook),
      profissao: opcional(profissao),
      tipoCliente,
      isReferral,
      ativo,
      observacoes: opcional(observacoes),
      fotoUrl: opcional(fotoUrl),
      ...(!isEdit || (documentosAlterados && !documentosNaoInterpretaveis) ? { documentosUrls: JSON.stringify(documentos) } : {}),
      cep: opcional(cep),
      endereco: opcional(endereco),
      numero: opcional(numero),
      complemento: opcional(complemento),
      bairro: opcional(bairro),
      cidade: opcional(cidade),
      estado: opcional(estado),
    };
    // Não exigir saneamento de um campo legado intocado para editar outro campo.
    // Apagar um valor anterior continua enviando '', enquanto omissão não altera o dado.
    if (isEdit) {
      for (const [key, value] of Object.entries(payload)) {
        const anterior = clienteOperacao125[key];
        if (value === anterior || (value === "" && anterior == null)) {
          delete (payload as Record<string, unknown>)[key];
        }
      }
    }
    const validacao = isEdit
      ? clienteUpdateInput.safeParse({ id: idOperacao125, ...payload })
      : clienteCreateInput.safeParse(payload);
    if (!validacao.success) {
      const issue = validacao.error.issues[0];
      setAba(["estado", "cidade", "cep", "endereco", "numero", "complemento", "bairro"].includes(String(issue.path[0])) ? "endereco" : "dados");
      toast.error(issue.message);
      return;
    }
    if (!geracaoValida125()) return;
    busySalvar125.current = true;
    envioFormulario125.current = true;
    setSalvando(true);
    setSalvamentoNaoConfirmado(false);
    consultaCep125.current += 1;
    setBuscandoCep(false);
    let mutationConfirmada125 = false;
    // Callbacks pertencem à operação capturada, nunca ao próximo cliente/modal.
    const callbackSave125 = onSave;
    const callbackSuccess125 = onSuccess;
    try {
      if (!geracaoValida125()) return;
      const result = isEdit
        ? await updateMutation.mutateAsync({ id: idOperacao125, ...payload })
        : await createMutation.mutateAsync(payload);
      if (!geracaoValida125()) return;
      mutationConfirmada125 = true;
      confirmado125.current = true;
      setSalvamentoConfirmado(true);
      // Update usa o id capturado mesmo se o backend retornar outro id/nenhum id.
      const idSalvo125 = isEdit ? idOperacao125 : (result as { id?: unknown } | null)?.id;
      if (typeof idSalvo125 !== "number" || !Number.isSafeInteger(idSalvo125) || idSalvo125 <= 0) {
        throw new Error("Cadastro salvo, mas o identificador retornado não foi confirmado.");
      }
      if (callbackSave125) {
        if (!geracaoValida125()) return;
        await callbackSave125(idSalvo125);
        if (!geracaoValida125()) return;
      }
      if (!geracaoValida125()) return;
      await callbackSuccess125();
      if (!geracaoValida125()) return;
      toast.success(isEdit ? t('toast_success.cliente_atualizado') : t("toast.clientCreated"));
      if (!geracaoValida125()) return;
      fecharModal125();
    } catch (error) {
      if (!geracaoValida125()) return;
      if (mutationConfirmada125) {
        setFalhaAposSalvar(true);
        toast.error("Cadastro salvo. Não repita o envio; confira o cliente na lista. A atualização da tela ou a etapa seguinte falhou.");
      } else {
        envioFormulario125.current = false;
        setSalvamentoNaoConfirmado(true);
        toast.error(t("toast.errorPrefix") + (error instanceof Error ? error.message : "Resposta não confirmada"));
      }
    } finally {
      if (geracaoValida125()) {
        busySalvar125.current = false;
        setSalvando(false);
      }
    }
  };

  const isPending = salvando;
  const resultadoNaoConfirmado = salvamentoNaoConfirmado || uploadNaoConfirmado;
  const formularioBloqueado125 = !snapshotVisivel125 || !sessaoPronta125 || !ownerCompativel125
    || isPending || salvamentoConfirmado || envioFormulario125.current;

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (nome: string) => {
    const ext = nome.split(".").pop()?.toLowerCase();
    if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext || "")) return <ImageIcon className="h-5 w-5 text-blue-400" />;
    return <File className="h-5 w-5 text-orange-400" />;
  };

  const initials = nome ? getInitials(nome) : "CL";
  const avatarColor = nome ? getAvatarColor(nome) : "bg-green-500";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && fecharModal125()}>
      <DialogContent className="cp-client140">
        <DialogHeader className="cp-client140-header">
          <DialogTitle>{isEdit ? t('clients.editClient') : t('clients.newClient')}</DialogTitle>
          <p className="cp-client140-intro text-muted-foreground">Nome e contato primeiro. Complete o restante quando precisar.</p>
        </DialogHeader>

        {!snapshotVisivel125 ? (
          <div className="px-6 py-4 space-y-4">
            <p role="status">{reabrirCadastro125 ? "A sessão ou o responsável pelo cadastro mudou. Feche e reabra o cadastro pela lista da conta atual; os dados desta abertura não podem ser reutilizados." : "Aguarde a confirmação da sessão para abrir o cadastro."}</p>
            <Button variant="outline" onClick={fecharModal125}>{t('common.cancel')}</Button>
          </div>
        ) : <>
        {/* Abas */}
        <div className="cp-client140-tabs">
          {(["dados", "endereco", "documentos"] as const).map((a) => (
            <button
              key={a}
              onClick={() => { if (geracaoValida125()) setAba(a); }}
              className={`cp-client140-tab transition-colors ${aba === a ? "cp-client140-tab-active" : "text-muted-foreground hover:text-foreground"}`}
              aria-current={aba === a ? "page" : undefined}
            >
              {a === "dados" && <User className="h-3.5 w-3.5" />}
              {a === "endereco" && <MapPin className="h-3.5 w-3.5" />}
              {a === "documentos" && <FileText className="h-3.5 w-3.5" />}
              {a === "dados" ? "Dados" : a === "endereco" ? t('clients.address') : "Documentos"}
            </button>
          ))}
        </div>

        {/* Conteúdo */}
        <div className="cp-client140-body space-y-4">
          <p className="text-sm text-muted-foreground">Só o nome é obrigatório. Endereço e documentos são opcionais. Você pode salvar em qualquer aba.</p>
          {/* Ownership143: documentos. Usa somente o snapshot e a lista local guardados pelo estado125. */}
          {aba !== "documentos" && (
            <ResumoDocumentos143
              documentos={documentosNaoInterpretaveis ? null : documentos}
              fonteConfirmada={snapshotVisivel125 && sessaoPronta125 && ownerCompativel125}
              resultadoNaoConfirmado={resultadoNaoConfirmado || falhaAposSalvar}
              emAndamento={isPending || uploadingDoc}
              rascunho={!isEdit || documentosAlterados}
              onAbrir={() => { if (geracaoValida125()) setAba("documentos"); }}
              atalhoDesabilitado={!snapshotVisivel125 || !sessaoPronta125 || !ownerCompativel125}
            />
          )}
          {resultadoNaoConfirmado ? <ObservacaoDisponibilidade109 tipo="operacao" compacta /> : documentosNaoInterpretaveis ? <ObservacaoDisponibilidade109 tipo="arquivo" compacta /> : null}
          {(isPending || uploadingFoto || uploadingDoc || resultadoNaoConfirmado) && (
            <p className="text-xs text-muted-foreground" role="status">Aguarde a resposta ou confira o cadastro e os anexos por leitura antes de repetir. O resultado pode não estar confirmado; este aviso não autoriza reenvio.</p>
          )}
          {documentosNaoInterpretaveis && (
            <p className="text-xs text-muted-foreground">A informação registrada de anexos não pôde ser interpretada; isso não confirma ausência ou perda de arquivos. Confira antes de alterar anexos, sem salvar uma lista vazia para corrigir o aviso.</p>
          )}
          {!sessaoPronta125 && <p className="text-xs text-muted-foreground" role="status">Aguarde a confirmação da sessão para salvar ou enviar arquivos.</p>}
          {salvamentoConfirmado && (
            <p className="text-xs text-muted-foreground" role="status">{falhaAposSalvar ? "Cadastro salvo. Não repita o envio: confira o cliente na lista. A atualização da tela ou a etapa seguinte falhou." : "Cadastro salvo. Aguarde a atualização da tela; não repita o envio."}</p>
          )}
          {envioFormulario125.current && !salvamentoConfirmado && !isPending && (
            <p className="text-xs text-muted-foreground" role="status">A sessão mudou após o início do envio. Confira o cadastro na lista por leitura antes de reabrir ou iniciar outro envio.</p>
          )}
          <fieldset
            disabled={formularioBloqueado125}
            className="space-y-4 min-w-0"
            onChangeCapture={e => { if (!podeEditar125()) { e.preventDefault(); e.stopPropagation(); } }}
            onClickCapture={e => { if (!podeEditar125()) { e.preventDefault(); e.stopPropagation(); } }}
          >

          {/* ─── ABA DADOS PESSOAIS ─── */}
          {aba === "dados" && (
            <>
              <section className="cp-client140-essential" aria-label="Nome e contato">
                <h3 className="cp-client140-section-title">Nome e contato</h3>
              {/* Nome */}
              <div>
                <Label>{t('clientes.fullNameRequired')}</Label>
                <Input placeholder="Nome completo" value={nome} onChange={e => alterarCampo125(setNome, e.target.value)} className="mt-1" />
              </div>

              {/* Email / Telefone */}
              <div className="cp-client140-grid">
                <div>
                  <Label className="text-xs">{t('clientes.phoneWithDDD')}</Label>
                  <Input placeholder="(00) 00000-0000" value={telefone} onChange={e => alterarCampo125(setTelefone, maskPhone(e.target.value))} className="mt-1" />
                  <p className="text-xs text-muted-foreground mt-0.5">{t('clientes.includeDDD')}</p>
                </div>
                <div>
                  <Label className="text-xs">{t('common.email')}</Label>
                  <Input placeholder="cliente@email.com" value={email} onChange={e => alterarCampo125(setEmail, e.target.value)} className="mt-1" />
                </div>
              </div>

              {/* Identificação opcional */}
              <div className="cp-client140-grid">
                <div>
                  <Label className="text-xs">CPF</Label>
                  <Input placeholder="000.000.000-00" value={cpf} onChange={e => alterarCampo125(setCpf, maskCPF(e.target.value))} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">CNPJ</Label>
                  <Input placeholder="00.000.000/0000-00" value={cnpj} onChange={e => alterarCampo125(setCnpj, maskCNPJ(e.target.value))} className="mt-1" />
                </div>
              </div>

              </section>

              <details className="cp-client140-optional">
                <summary>Dados adicionais e foto · opcionais</summary>
                <div className="cp-client140-optional-body space-y-4">
                <div>
                  <Label className="text-xs">RG</Label>
                  <Input placeholder="00.000.000-0" value={rg} onChange={e => alterarCampo125(setRg, maskRG(e.target.value))} className="mt-1" />
                </div>
              {/* Instagram / Facebook */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">{t('clientes.instagram')}</Label>
                  <Input placeholder="@usuario" value={instagram} onChange={e => alterarCampo125(setInstagram, e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">{t('clientes.facebook')}</Label>
                  <Input placeholder="Nome ou URL do perfil" value={facebook} onChange={e => alterarCampo125(setFacebook, e.target.value)} className="mt-1" />
                </div>
              </div>

              {/* Profissão */}
              <div>
                <Label className="text-xs">{t('clientes.profession')}</Label>
                <Input placeholder="Ex: Eletricista, Comerciante, Motorista..." value={profissao} onChange={e => alterarCampo125(setProfissao, e.target.value)} className="mt-1" />
              </div>

              {/* Tipo de Cliente */}
              <div>
                <Label className="text-xs">{t('clientes.clientType')}</Label>
                <Select value={tipoCliente} onValueChange={value => alterarCampo125(setTipoCliente, value)} disabled={formularioBloqueado125}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="emprestimo">{t('clientes.typeEmprestimo')}</SelectItem>
                    <SelectItem value="mensalidade">{t('clientes.typeMensalidade')}</SelectItem>
                    <SelectItem value="ambos">{t('clientes.typeBoth')}</SelectItem>
                    <SelectItem value="cheque">{t('clientes.typeCheque')}</SelectItem>
                    <SelectItem value="veiculo">{t('clientes.typeVeiculo')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Switches */}
              <div className="flex items-center justify-between py-2 border-t border-border">
                <div>
                  <p className="text-sm font-medium">{t('clientes.referral')}</p>
                  <p className="text-xs text-muted-foreground">{t('clientes.referralDesc')}</p>
                </div>
                <Switch checked={isReferral} onCheckedChange={value => alterarCampo125(setIsReferral, value)} disabled={formularioBloqueado125} />
              </div>
              <div className="flex items-center justify-between py-2 border-t border-border">
                <div>
                  <p className="text-sm font-medium">{t('clientes.activeClient')}</p>
                  <p className="text-xs text-muted-foreground">{t('clientes.inactiveDesc')}</p>
                </div>
                <Switch checked={ativo} onCheckedChange={value => alterarCampo125(setAtivo, value)} disabled={formularioBloqueado125} />
              </div>

              {/* Observações */}
              <div>
                <Label className="text-xs">{t('common.notes')}</Label>
                <Textarea placeholder="Notas sobre o cliente..." value={observacoes} onChange={e => alterarCampo125(setObservacoes, e.target.value)} className="mt-1 resize-none" rows={3} />
              </div>
              {/* Avatar */}
              <div className="cp-client140-photo flex flex-col items-center gap-2">
                <div className="relative">
                  {fotoPreview ? (
                    <img src={fotoPreview} alt="Avatar" className="h-20 w-20 rounded-full object-cover border-2 border-border" />
                  ) : (
                    <div className={`h-20 w-20 rounded-full ${avatarColor} flex items-center justify-center`}>
                      <span className="text-white font-bold text-2xl">{initials}</span>
                    </div>
                  )}
                  {uploadingFoto && (
                    <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
                      <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{t('clientes.avatarAuto')}</p>
                <Button variant="outline" size="sm" className="gap-2" onClick={() => { if (podeEditar125()) fotoInputRef.current?.click(); }} disabled={uploadingFoto || formularioBloqueado125}>
                  <Camera className="h-3.5 w-3.5" />
                  {fotoUrl ? "Trocar foto" : "Adicionar foto"}
                </Button>
                <p className="text-xs text-muted-foreground">A foto é opcional. Aguarde o envio e salve o cadastro para vinculá-la ao cliente.</p>
                <input ref={fotoInputRef} type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleFotoChange(e.target.files[0])} />
              </div>

                </div>
              </details>
            </>
          )}

          {/* ─── ABA ENDEREÇO ─── */}
          {aba === "endereco" && (
            <>
              <div>
                <h3 className="cp-client140-section-title">Endereço · opcional</h3>
                <p className="mt-1 text-sm text-muted-foreground">Preencha se precisar. Você pode salvar sem informar o endereço.</p>
              </div>
              <div>
                <Label className="text-xs">CEP</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    placeholder="00000-000"
                    value={cep}
                    onChange={e => {
                      if (!podeEditar125()) return;
                      const v = maskCEP(e.target.value);
                      setCep(v);
                      void buscarCep(v);
                    }}
                    className="flex-1"
                  />
                  {buscandoCep && <div className="flex items-center px-3 text-muted-foreground text-sm">{t('common.loading')}</div>}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label className="text-xs">{t('clientes.street')}</Label>
                  <Input placeholder="Rua, Av., etc." value={endereco} onChange={e => alterarCampo125(setEndereco, e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">{t('clientes.number')}</Label>
                  <Input placeholder="Nº" value={numero} onChange={e => alterarCampo125(setNumero, e.target.value)} className="mt-1" />
                </div>
              </div>
              <div>
                <Label className="text-xs">{t('clientes.complement')}</Label>
                <Input placeholder="Apto, Bloco, Casa..." value={complemento} onChange={e => alterarCampo125(setComplemento, e.target.value)} className="mt-1" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">{t('clientes.neighborhood')}</Label>
                  <Input placeholder="Bairro" value={bairro} onChange={e => alterarCampo125(setBairro, e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">{t('clients.city')}</Label>
                  <Input placeholder={t('clients.city')} value={cidade} onChange={e => alterarCampo125(setCidade, e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">{t('clientes.state')}</Label>
                  <Input placeholder="UF" maxLength={2} value={estado} onChange={e => alterarCampo125(setEstado, e.target.value.toUpperCase())} className="mt-1" />
                </div>
              </div>
            </>
          )}

          {/* ─── ABA DOCUMENTOS ─── */}
          {aba === "documentos" && (
            <>
              <h3 className="cp-client140-section-title">Documentos · opcionais</h3>
              <p className="text-sm text-muted-foreground">Salve sem anexos, se preferir. Os arquivos são vinculados após salvar o cadastro. O total confirmado pode ser menor que o selecionado; confira a lista antes de repetir o envio.</p>
              <div>
                <Label className="text-xs">{t('clientes.docDescription')}</Label>
                <Input
                  placeholder="Ex: RG, CPF, Comprovante de residência..."
                  value={docDescricao}
                  onChange={e => { if (!documentosNaoInterpretaveis) alterarCampo125(setDocDescricao, e.target.value); }}
                  disabled={documentosNaoInterpretaveis || formularioBloqueado125}
                  className="mt-1"
                />
              </div>

              {/* Área de upload */}
              <div
                className={`border-2 border-dashed rounded-lg transition-colors ${dragging ? "border-green-500 bg-green-500/5" : "border-border"}`}
                onDragOver={e => { e.preventDefault(); if (podeEditar125() && !documentosNaoInterpretaveis) setDragging(true); }}
                onDragLeave={() => { if (geracaoValida125()) setDragging(false); }}
                onDrop={handleDrop}
              >
                <Button
                  variant="outline"
                  className="w-full gap-2 border-0 py-6 whitespace-normal"
                  onClick={() => { if (podeEditar125() && !documentosNaoInterpretaveis) fileInputRef.current?.click(); }}
                  disabled={uploadingDoc || documentosNaoInterpretaveis || formularioBloqueado125}
                >
                  {uploadingDoc ? (
                    <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploadingDoc ? "Enviando..." : "Selecionar Arquivos"}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                  className="hidden"
                  disabled={uploadingDoc || documentosNaoInterpretaveis || formularioBloqueado125}
                  onChange={e => e.target.files && handleDocumentoUpload(e.target.files)}
                />
              </div>
              <p className="text-xs text-muted-foreground -mt-2">
                Aceita: imagens, PDF, Word, Excel. Você pode selecionar múltiplos arquivos.
              </p>
              <div className="border border-dashed border-border rounded-lg p-3 text-xs text-muted-foreground text-center">
                No computador, você também pode arrastar arquivos para a área acima.
              </div>

              {/* Documentos salvos */}
              {documentos.length > 0 && (
                <div>
                  <p className="text-sm font-semibold mb-2">Arquivos para vincular ao salvar ({documentos.length})</p>
                  <div className="space-y-2">
                    {documentos.map((doc, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                        {getFileIcon(doc.nome)}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{doc.nome}</p>
                          <p className="text-xs text-muted-foreground">
                            {doc.tamanho ? formatFileSize(doc.tamanho) : ""}
                            {doc.tamanho && doc.data ? " • " : ""}
                            {doc.data || ""}
                            {doc.descricao ? ` • ${doc.descricao}` : ""}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" className="cp-client140-document-action h-8 w-8 p-0" asChild>
                            <a href={doc.url} target="_blank" rel="noopener noreferrer" download aria-label={`Baixar ${doc.nome}`}>
                              <Download className="h-4 w-4" />
                            </a>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="cp-client140-document-action h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                            aria-label={`Remover ${doc.nome}`}
                            onClick={() => removerDocumento(idx)}
                            disabled={uploadingDoc || documentosNaoInterpretaveis || formularioBloqueado125}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          </fieldset>
        </div>

        {/* Footer */}
        <div className="cp-client140-footer">
          <div className="cp-client140-actions">
          {aba !== "dados" ? (
            <Button variant="outline" onClick={() => { if (geracaoValida125()) setAba(aba === "documentos" ? "endereco" : "dados"); }}>
              ← Voltar
            </Button>
          ) : (
            <Button variant="outline" onClick={fecharModal125}>{t('common.cancel')}</Button>
          )}
          {aba !== "dados" && (
            <Button variant="outline" onClick={fecharModal125}>{t('common.cancel')}</Button>
          )}
          </div>
          <div className="cp-client140-actions">
            {aba !== "documentos" && (
              <Button variant="outline" onClick={() => { if (geracaoValida125()) setAba(aba === "dados" ? "endereco" : "documentos"); }}>
                {aba === "dados" ? "Endereço →" : "Documentos →"}
              </Button>
            )}
            <Button className="cp-client140-submit" onClick={handleSalvar} disabled={formularioBloqueado125 || uploadingDoc || uploadingFoto}>
              {isPending ? t('common.saving') : isEdit ? "Salvar alterações" : "Cadastrar cliente"}
            </Button>
          </div>
        </div>
        </>}
      </DialogContent>
    </Dialog>
  );
}

// ─── PÁGINA PRINCIPAL ─────────────────────────────────────────────────────────
export default function Clientes() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [filtroIndicado, setFiltroIndicado] = useState("todos");
  const [showImportModal, setShowImportModal] = useState(false);
  const [importando, setImportando] = useState(false);
  const importandoRef = useRef(false);
  const [importResultado, setImportResultado] = useState<{ ok: number; erros: number; mensagens: string[] } | null>(null);
  const [deleteClienteId, setDeleteClienteId] = useState<number | null>(null);
  const [deleteClienteNome, setDeleteClienteNome] = useState("");
  const [showNovoModal, setShowNovoModal] = useState(false);
  const [clienteEditar, setClienteEditar] = useState<any>(null);

  const { data: clientesData, isPending, isError, isFetching, refetch } = trpc.clientes.list.useQuery();
  const carregandoClientes = isPending || isFetching;
  const clientes = Array.isArray(clientesData) ? clientesData : (clientesData as any)?.clientes ?? [];
  const utils = trpc.useUtils();

  const createClienteMutation = trpc.clientes.create.useMutation({
    onError: (e) => toast.error(t("toast.errorCreateClient") + e.message),
  });

  const deleteClienteMutation = trpc.clientes.deletar.useMutation({
    onSuccess: () => {
      toast.success(t('toast_success.cliente_deletado_com_sucesso'));
      setDeleteClienteId(null);
      utils.clientes.list.invalidate();
    },
    onError: (e) => toast.error(t("toast.errorDelete") + e.message),
  });

  const filteredClientes = (clientes as any[]).filter((c: any) => {
    const buscaOk = clienteCorrespondeBusca(c, busca);
    const tipoOk = filtroTipo === "todos" || c.tipoCliente === filtroTipo;
    const indicadoOk = filtroIndicado === "todos" ||
      (filtroIndicado === "sim" && c.isReferral) ||
      (filtroIndicado === "nao" && !c.isReferral);
    return buscaOk && tipoOk && indicadoOk;
  });

  function exportarCSV() {
    const headers = ['Nome', 'CPF/CNPJ', 'RG', 'Telefone', 'E-mail', 'Instagram', 'Facebook', 'Profissão', 'Tipo', 'Indicado', 'CEP', 'Endereço', 'Número', 'Complemento', 'Bairro', 'Cidade', 'Estado', 'Score', 'Cadastrado em'];
    const rows = filteredClientes.map((c: any) => [
      c.nome ?? '',
      c.cpfCnpj ?? '',
      c.rg ?? '',
      c.telefone ?? '',
      c.email ?? '',
      c.instagram ?? '',
      c.facebook ?? '',
      c.profissao ?? '',
      c.tipoCliente ?? '',
      c.isReferral ? 'Sim' : 'Não',
      c.cep ?? '',
      c.endereco ?? '',
      c.numero ?? '',
      c.complemento ?? '',
      c.bairro ?? '',
      c.cidade ?? '',
      c.estado ?? '',
      String(c.score ?? 0),
      c.createdAt ? new Date(c.createdAt).toLocaleDateString('pt-BR') : '',
    ]);
    const csvContent = [headers, ...rows].map(row =>
      row.map(v => `"${textoSeguroParaPlanilha(v).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    const bom = '\uFEFF';
    const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clientes-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${filteredClientes.length} clientes exportados!`);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{t('clientes.title')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('clientes.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={exportarCSV} disabled={isError || carregandoClientes}>
            <Download className="h-4 w-4" />
            {t('clients.exportCSV')}
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setShowImportModal(true)} disabled={importando}>
            <Upload className="h-4 w-4" />
            {t('clients.importCSV')}
          </Button>
          <Button className="gap-2 bg-green-700 hover:bg-green-800" onClick={() => { setClienteEditar(null); setShowNovoModal(true); }}>
            <Plus className="h-4 w-4" />
            {t('clients.newClient')}
          </Button>
        </div>
      </div>

      {/* Filtros e Busca */}
      <AutocadastroClientes122 />
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={t('clients.searchPlaceholder')}
            value={busca}
            onChange={e => setBusca(e.target.value)}
          />
        </div>
        <Select value={filtroTipo} onValueChange={setFiltroTipo}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Tipo de cliente" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">{t('clientes.allTypes')}</SelectItem>
            <SelectItem value="emprestimo">{t('clientes.typeEmprestimo')}</SelectItem>
            <SelectItem value="mensalidade">{t('clientes.typeMensalidade')}</SelectItem>
            <SelectItem value="ambos">{t('clientes.typeBoth')}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filtroIndicado} onValueChange={setFiltroIndicado}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Indicação" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">{t('common.all')}</SelectItem>
            <SelectItem value="sim">{t('clientes.referred')}</SelectItem>
            <SelectItem value="nao">{t('clientes.notReferred')}</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center text-xs text-muted-foreground whitespace-nowrap">
          {carregandoClientes ? t('common.loading') : isError ? "Consulta indisponível" : `${filteredClientes.length} clientes`}
        </div>
      </div>

      {/* Tabela */}
      <div className="border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">{t('common.client')}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">{t('clients.phone')}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">{t('clients.type')}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">{t('clients.status')}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">{t('clients.score')}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">{t('clients.registeredAt')}</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {carregandoClientes && (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-muted-foreground" role="status">{t('clients.loadingClients')}</td>
                </tr>
              )}
              {isError && !carregandoClientes && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center" role="alert">
                    <AlertCircle className="h-10 w-10 text-destructive mx-auto mb-3" />
                    <p className="text-muted-foreground">A consulta dos clientes não foi confirmada. Isso não indica que os clientes foram apagados. Reconsultar apenas atualiza a leitura da lista.</p>
                    <Button variant="outline" className="mt-4" onClick={() => void refetch({ cancelRefetch: false })} disabled={isFetching}>
                      {isFetching ? "Reconsultando..." : "Reconsultar lista"}
                    </Button>
                  </td>
                </tr>
              )}
              {!carregandoClientes && !isError && filteredClientes.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center">
                    <User className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">{clientes.length > 0 ? "Nenhum cliente corresponde à busca ou aos filtros; revise-os." : "Nenhum cliente retornado no escopo desta consulta da conta atual. Isso não indica perda de registros."}</p>
                    <Button className="mt-4 gap-2 bg-green-700 hover:bg-green-800" onClick={() => { setClienteEditar(null); setShowNovoModal(true); }}>
                      <Plus className="h-4 w-4" /> {clientes.length > 0 ? "Cadastrar cliente" : t('clients.registerFirstClient')}
                    </Button>
                  </td>
                </tr>
              )}
              {!carregandoClientes && !isError && filteredClientes.map((cliente: any) => (
                <tr
                  key={cliente.id}
                  className="border-b border-border hover:bg-muted/30 transition-colors cursor-pointer"
                  onClick={() => setLocation(`/clientes/${cliente.id}`)}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {cliente.fotoUrl ? (
                        <img src={cliente.fotoUrl} alt={cliente.nome} className="h-8 w-8 rounded-full object-cover" />
                      ) : (
                        <div className={`h-8 w-8 rounded-full ${getAvatarColor(cliente.nome)} flex items-center justify-center`}>
                          <span className="text-white font-semibold text-xs">{getInitials(cliente.nome)}</span>
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-foreground">{cliente.nome}</div>
                        {cliente.cpfCnpj && <div className="text-xs text-muted-foreground">{cliente.cpfCnpj}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-foreground">{cliente.telefone || "—"}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border border-blue-500/30 bg-blue-500/15 text-blue-500">
                      {cliente.tipoCliente || "Tipo não confirmado"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {typeof cliente.ativo === "boolean" ? <StatusBadge status={cliente.ativo} /> : <span className="text-xs text-muted-foreground">Status não confirmado</span>}
                  </td>
                  <td className="px-6 py-4">
                    {typeof cliente.score === "number" && Number.isFinite(cliente.score) ? <ScoreBadge score={cliente.score} /> : <span className="text-xs text-muted-foreground">Score não confirmado</span>}
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">
                    {cliente.createdAt ? new Date(cliente.createdAt).toLocaleDateString("pt-BR") : "—"}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-blue-500 hover:bg-blue-500/10" onClick={() => { setClienteEditar(cliente); setShowNovoModal(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setLocation(`/clientes/${cliente.id}`)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                        onClick={() => { setDeleteClienteId(cliente.id); setDeleteClienteNome(cliente.nome); }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Novo/Editar Cliente */}
      <NovoClienteModal
        open={showNovoModal}
        onClose={() => setShowNovoModal(false)}
        onSuccess={() => utils.clientes.list.invalidate()}
        clienteEditar={clienteEditar}
      />

      {/* Modal de confirmação de exclusão */}
      <Dialog open={deleteClienteId !== null} onOpenChange={(open) => !open && setDeleteClienteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Deletar Cliente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-foreground">Tem certeza que deseja deletar este cliente?</p>
                <p className="text-sm text-muted-foreground mt-1">Cliente: <strong>{deleteClienteNome}</strong></p>
                <p className="text-sm text-muted-foreground mt-2">Esta ação não pode ser desfeita.</p>
              </div>
            </div>
            {deleteClienteMutation.isError && <ObservacaoDisponibilidade109 tipo="operacao" compacta />}
            {(deleteClienteMutation.isPending || deleteClienteMutation.isError) && (
              <p className="text-xs text-muted-foreground" role="status">Aguarde a resposta ou confira o cadastro na lista antes de repetir a exclusão. O resultado não está confirmado; não reenvie por causa deste aviso.</p>
            )}
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setDeleteClienteId(null)}>{t('common.cancel')}</Button>
              <Button
                variant="destructive"
                onClick={() => deleteClienteMutation.mutate({ id: deleteClienteId! })}
                disabled={deleteClienteMutation.isPending}
              >
                {deleteClienteMutation.isPending ? "Deletando..." : "Deletar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Importação CSV */}
      <Dialog open={showImportModal} onOpenChange={(open) => { if (!open) { setShowImportModal(false); setImportResultado(null); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Importar Clientes via CSV</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {!importResultado && createClienteMutation.isError && <ObservacaoDisponibilidade109 tipo="operacao" compacta />}
            {!importResultado ? (
              <>
                <div className="p-3 rounded-lg bg-muted/50 border border-border text-xs text-muted-foreground space-y-1">
                  <p className="font-medium text-foreground">Formato esperado do CSV:</p>
                  <p>Colunas (1ª linha = cabeçalho):</p>
                  <code className="block bg-background p-2 rounded text-[10px] font-mono overflow-x-auto">
                    nome,telefone,cpfCnpj,email,profissao,tipoCliente
                  </code>
                  <p>• Apenas <strong>nome</strong> é obrigatório</p>
                  <p>• tipoCliente: emprestimo, mensalidade ou ambos</p>
                  <p>• Separador: vírgula ou ponto-e-vírgula</p>
                </div>
                <div
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => document.getElementById('csv-import-input')?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={async e => {
                    e.preventDefault();
                    const file = e.dataTransfer.files[0];
                    if (file) processarCSV(file);
                  }}
                >
                  <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm font-medium">Clique ou arraste o arquivo CSV aqui</p>
                  <p className="text-xs text-muted-foreground mt-1">Aceita .csv e .txt</p>
                  <input
                    id="csv-import-input"
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) processarCSV(f); }}
                  />
                </div>
                {importando && (
                  <div className="flex items-center justify-center gap-2 py-4">
                    <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                    <span className="text-sm">Importando clientes...</span>
                  </div>
                )}
                {(importando || createClienteMutation.isError) && (
                  <p className="text-xs text-muted-foreground" role="status">Aguarde o resultado e confira as linhas por leitura na lista. Não repita o CSV enquanto os resultados não estiverem confirmados.</p>
                )}
              </>
            ) : (
              <div className="space-y-3">
                {importResultado.erros > 0 && <ObservacaoDisponibilidade109 tipo={importResultado.ok > 0 ? "parcial" : "operacao"} compacta />}
                <div className="flex items-center gap-3 p-4 rounded-lg bg-success/10 border border-success/20">
                  <div className="text-center flex-1">
                    <div className="text-2xl font-bold text-success">{importResultado.ok}</div>
                    <div className="text-xs text-muted-foreground">criações com resposta de sucesso</div>
                  </div>
                  {importResultado.erros > 0 && (
                    <div className="text-center flex-1">
                      <div className="text-2xl font-bold text-destructive">{importResultado.erros}</div>
                      <div className="text-xs text-muted-foreground">linhas com erro ou resultado não confirmado</div>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Linhas rejeitadas localmente (nome vazio) não foram enviadas; erro após envio não confirma que o cadastro deixou de ser criado. Confira as linhas na lista antes de repetir o CSV.</p>
                {importResultado.mensagens.length > 0 && (
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {importResultado.mensagens.map((m, i) => (
                      <div key={i} className="text-xs text-destructive bg-destructive/10 px-2 py-1 rounded">{m}</div>
                    ))}
                  </div>
                )}
                <Button className="w-full" onClick={() => { setShowImportModal(false); setImportResultado(null); utils.clientes.list.invalidate(); }}>
                  Fechar
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );

  async function processarCSV(file: File) {
    if (importando || importandoRef.current) return;
    importandoRef.current = true;
    setImportando(true);
    try {
      const text = await file.text();
      const linhas = text.split(/\r?\n/).filter(l => l.trim());
      if (linhas.length < 2) { toast.error(t('toast_error.csv_vazio_ou_sem_dados')); setImportando(false); return; }
      const sep = linhas[0].includes(';') ? ';' : ',';
      const headers = linhas[0].split(sep).map(h => h.trim().toLowerCase().replace(/["']/g, ''));
      const idxNome = headers.findIndex(h => h.includes('nome'));
      const idxTel = headers.findIndex(h => h.includes('telefone') || h.includes('fone') || h.includes('celular'));
      const idxCpf = headers.findIndex(h => h.includes('cpf') || h.includes('cnpj'));
      const idxEmail = headers.findIndex(h => h.includes('email') || h.includes('e-mail'));
      const idxProf = headers.findIndex(h => h.includes('profissao') || h.includes('profissão'));
      const idxTipo = headers.findIndex(h => h.includes('tipo'));
      if (idxNome === -1) { toast.error('Coluna "nome" não encontrada'); setImportando(false); return; }
      let ok = 0; let erros = 0; const mensagens: string[] = [];
      for (let i = 1; i < linhas.length; i++) {
        const cols = linhas[i].split(sep).map(c => c.trim().replace(/^["']|["']$/g, ''));
        const nome = idxNome >= 0 ? cols[idxNome] : '';
        if (!nome) { erros++; mensagens.push(`Linha ${i + 1}: nome vazio`); continue; }
        try {
          await createClienteMutation.mutateAsync({
            nome,
            telefone: idxTel >= 0 ? cols[idxTel] : undefined,
            cpfCnpj: idxCpf >= 0 ? cols[idxCpf] : undefined,
            email: idxEmail >= 0 ? cols[idxEmail] : undefined,
            profissao: idxProf >= 0 ? cols[idxProf] : undefined,
            tipoCliente: idxTipo >= 0 && ['emprestimo','mensalidade','ambos'].includes(cols[idxTipo]) ? cols[idxTipo] as any : 'emprestimo',
          });
          ok++;
        } catch (e: any) {
          erros++;
          mensagens.push(`Linha ${i + 1} (${nome}): ${e.message}`);
        }
      }
      setImportResultado({ ok, erros, mensagens });
    } catch (e: any) {
      toast.error('Erro ao processar CSV: ' + e.message);
    } finally {
      importandoRef.current = false;
      setImportando(false);
    }
  }
}
