// Ownership143: documentos. Apenas interpretação/apresentação; não acessa arquivos nem persiste dados.
export interface DocumentoResumo143 {
  url: string;
  nome: string;
  tamanho?: number;
  data?: string;
  descricao?: string;
}

/** Mesmo contrato do interpretarDocumentosCliente125, preservado no modal para seus harnesses reais. */
export function interpretarDocumentos143(valor: unknown): DocumentoResumo143[] | null {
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

export interface FonteResumoDocumentos143 {
  documentos: readonly DocumentoResumo143[] | null;
  fonteConfirmada: boolean;
  resultadoNaoConfirmado?: boolean;
  emAndamento?: boolean;
  rascunho?: boolean;
}

export function resumirDocumentos143(fonte: FonteResumoDocumentos143) {
  const base = { rascunho: fonte.rascunho === true, acesso: "nao_verificado" as const };
  if (!fonte.fonteConfirmada || fonte.resultadoNaoConfirmado || fonte.emAndamento) {
    return { ...base, estado: "nao_confirmado" as const, total: null, semReferencia: null };
  }
  if (fonte.documentos === null) {
    return { ...base, estado: "invalido" as const, total: null, semReferencia: null };
  }
  return {
    ...base,
    estado: fonte.documentos.length === 0 ? "vazio" as const : "registrados" as const,
    total: fonte.documentos.length,
    // URL presente é só metadado, nunca prova de disponibilidade ou autorização de acesso.
    semReferencia: fonte.documentos.filter(doc => !doc.url.trim()).length,
  };
}

export function textoResumoDocumentos143(resumo: ReturnType<typeof resumirDocumentos143>, idioma: string) {
  const es = idioma.toLowerCase().startsWith("es");
  const titulo = es ? "Documentos · opcionales" : "Documentos · opcionais";
  const atalho = es ? "Revisar documentos" : "Conferir documentos";
  if (resumo.estado === "nao_confirmado") return {
    titulo, atalho,
    principal: es ? "Información de anexos no confirmada" : "Informação de anexos não confirmada",
    detalhe: es ? "Espere y revise el registro. No repita envíos ni suponga que faltan archivos." : "Aguarde e confira o cadastro. Não repita envios nem presuma ausência de arquivos.",
  };
  if (resumo.estado === "invalido") return {
    titulo, atalho,
    principal: es ? "No se pudo interpretar la información de anexos" : "Informação de anexos não pôde ser interpretada",
    detalhe: es ? "Esto no confirma ausencia de archivos. No guarde una lista vacía para corregir el aviso." : "Isso não confirma ausência de arquivos. Não salve uma lista vazia para corrigir o aviso.",
  };
  if (resumo.estado === "vazio") return {
    titulo, atalho,
    principal: es ? "Ningún anexo informado en esta lista" : "Nenhum anexo informado nesta lista",
    detalhe: es ? "Los documentos son opcionales; no es necesario volver a registrar al cliente." : "Documentos são opcionais; não é necessário recadastrar o cliente.",
  };
  return {
    titulo, atalho,
    principal: es
      ? `${resumo.total} anexo(s) ${resumo.rascunho ? "en la lista para guardar" : "registrado(s) en este cliente"}`
      : `${resumo.total} anexo(s) ${resumo.rascunho ? "na lista para salvar" : "registrado(s) neste cliente"}`,
    detalhe: (es ? "Acceso a los archivos no verificado." : "Acesso aos arquivos não verificado.")
      + (resumo.semReferencia ? (es ? ` ${resumo.semReferencia} sin referencia de URL informada.` : ` ${resumo.semReferencia} sem referência de URL informada.`) : "")
      + (resumo.rascunho ? (es ? " El vínculo depende de guardar el registro." : " O vínculo depende de salvar o cadastro.") : ""),
  };
}
