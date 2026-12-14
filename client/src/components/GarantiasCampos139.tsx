import { useId } from "react";
import { Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_GARANTIAS139,
  garantia139Schema,
  garantias139Schema,
  valorGarantia139,
  type Garantia139,
} from "../../../shared/garantias139";

/** Texto de edição: vírgulas, campos vazios e entradas inválidas não são apagados. */
export type RascunhoGarantia139 = {
  descricao: string;
  valorCombinado: string;
  observacoes: string;
};

export type GarantiasCampos139Props = {
  value: RascunhoGarantia139[];
  onChange: (value: RascunhoGarantia139[]) => void;
  disabled?: boolean;
  mostrarErros?: boolean;
};

export function novoRascunhoGarantia139(): RascunhoGarantia139 {
  return { descricao: "", valorCombinado: "", observacoes: "" };
}

export function garantiasParaRascunhos139(value: readonly Garantia139[]): RascunhoGarantia139[] {
  return value.map(item => ({
    descricao: item.descricao,
    valorCombinado: item.valorCombinado?.replace(".", ",") ?? "",
    observacoes: item.observacoes,
  }));
}

function errosDoRascunho139(item: RascunhoGarantia139) {
  const erros: Partial<Record<keyof RascunhoGarantia139, string>> = {};
  if (!item.descricao.trim()) erros.descricao = "Informe a descrição do bem.";
  else if (item.descricao.trim().length > 500) erros.descricao = "Use até 500 caracteres na descrição.";
  try { valorGarantia139(item.valorCombinado); }
  catch { erros.valorCombinado = "Informe um valor sem separador de milhar e com até dois centavos, ou deixe vazio."; }
  if (item.observacoes.trim().length > 1000) erros.observacoes = "Use até 1.000 caracteres nas observações.";
  return erros;
}

/** Normaliza somente ao preparar o envio. Nunca calcula ou altera a dívida. */
export function rascunhosParaGarantias139(value: readonly RascunhoGarantia139[]): Garantia139[] {
  if (value.length > MAX_GARANTIAS139) throw new Error(`Adicione no máximo ${MAX_GARANTIAS139} garantias.`);
  return garantias139Schema.parse(value.map((item, index) => {
    const erro = Object.values(errosDoRascunho139(item))[0];
    if (erro) throw new Error(`Garantia ${index + 1}: ${erro}`);
    return garantia139Schema.parse({
      descricao: item.descricao,
      valorCombinado: valorGarantia139(item.valorCombinado),
      observacoes: item.observacoes,
    });
  }));
}

/** Nomes de integração com o formulário pai. */
export const normalizarRascunhoGarantias139 = rascunhosParaGarantias139;
export const rascunhoGarantias139 = garantiasParaRascunhos139;

export function GarantiasCampos139({ value, onChange, disabled = false, mostrarErros = false }: GarantiasCampos139Props) {
  const id = useId();
  function alterar(index: number, field: keyof RascunhoGarantia139, text: string) {
    if (disabled) return;
    onChange(value.map((item, position) => position === index ? { ...item, [field]: text } : item));
  }
  return <section aria-labelledby={`${id}-titulo`} aria-describedby={`${id}-ajuda`} className="min-w-0 space-y-4">
    <h3 id={`${id}-titulo`} className="flex items-center gap-2 font-medium text-foreground">
      <ShieldCheck aria-hidden="true" className="size-5" /> Garantias (opcional)
    </h3>
    <p id={`${id}-ajuda`} className="text-sm text-muted-foreground">
      Registre o bem, o valor combinado e as observações. O valor é apenas informativo e não altera a dívida.
      Sem fotos ou documentos. Até {MAX_GARANTIAS139} garantias.
    </p>
    {value.length === 0 && <p role="status" className="text-sm text-muted-foreground">Nenhuma garantia adicionada.</p>}
    {value.map((item, index) => {
      const prefix = `${id}-${index}`;
      const erros = mostrarErros ? errosDoRascunho139(item) : {};
      return <fieldset key={index} disabled={disabled} className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-4 text-card-foreground">
        <legend className="px-1 text-sm font-medium">Garantia {index + 1}</legend>
        <div className="space-y-1">
          <Label htmlFor={`${prefix}-descricao`}>Descrição do bem (obrigatória)</Label>
          <Input id={`${prefix}-descricao`} value={item.descricao} type="text" autoComplete="off" maxLength={500}
            className="min-h-11" required aria-invalid={!!erros.descricao}
            aria-describedby={erros.descricao ? `${prefix}-descricao-erro` : undefined}
            onChange={event => alterar(index, "descricao", event.target.value)} />
          {erros.descricao && <p id={`${prefix}-descricao-erro`} className="text-sm text-destructive">{erros.descricao}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${prefix}-valor`}>Valor combinado (opcional)</Label>
          <Input id={`${prefix}-valor`} value={item.valorCombinado} type="text" inputMode="decimal" autoComplete="off"
            placeholder="Ex.: 1500,00" className="min-h-11" aria-invalid={!!erros.valorCombinado}
            aria-describedby={`${prefix}-valor-ajuda${erros.valorCombinado ? ` ${prefix}-valor-erro` : ""}`}
            onChange={event => alterar(index, "valorCombinado", event.target.value)} />
          <p id={`${prefix}-valor-ajuda`} className="text-xs text-muted-foreground">Sem separador de milhar. Vazio significa não informado; zero é um valor informado.</p>
          {erros.valorCombinado && <p id={`${prefix}-valor-erro`} className="text-sm text-destructive">{erros.valorCombinado}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${prefix}-observacoes`}>Observações (opcional)</Label>
          <Textarea id={`${prefix}-observacoes`} value={item.observacoes} maxLength={1000} className="min-h-24"
            aria-invalid={!!erros.observacoes} aria-describedby={erros.observacoes ? `${prefix}-observacoes-erro` : undefined}
            onChange={event => alterar(index, "observacoes", event.target.value)} />
          {erros.observacoes && <p id={`${prefix}-observacoes-erro`} className="text-sm text-destructive">{erros.observacoes}</p>}
        </div>
        <Button type="button" variant="outline" className="min-h-11" disabled={disabled}
          aria-label={`Remover garantia ${index + 1}`}
          onClick={() => { if (!disabled) onChange(value.filter((_, position) => position !== index)); }}>
          <Trash2 aria-hidden="true" className="size-4" /> Remover
        </Button>
      </fieldset>;
    })}
    <Button type="button" variant="outline" className="min-h-11" disabled={disabled || value.length >= MAX_GARANTIAS139}
      onClick={() => { if (!disabled && value.length < MAX_GARANTIAS139) onChange([...value, novoRascunhoGarantia139()]); }}>
      <Plus aria-hidden="true" className="size-4" /> Adicionar garantia
    </Button>
    {value.length >= MAX_GARANTIAS139 && <p role="status" className="text-sm text-muted-foreground">Limite de {MAX_GARANTIAS139} garantias atingido. Remova uma para adicionar outra.</p>}
  </section>;
}
