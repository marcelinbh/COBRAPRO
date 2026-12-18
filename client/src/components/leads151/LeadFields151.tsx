import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { etapas151, type Draft151, type Etapa151 } from '@/lib/leads151';

export function Escolha151({ label, value, options, disabled, onChange }: { label: string; value: string; options: readonly { value: string; label: string }[]; disabled?: boolean; onChange: (v: string) => void }) {
  const id = useId();
  return <div className="min-w-0 space-y-1.5"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger id={id} className="w-full min-w-0 min-h-11 h-auto whitespace-normal [&>span]:whitespace-normal [&>span]:break-words"><SelectValue /></SelectTrigger><SelectContent>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
export function EscolhaEtapa151({ value, disabled, onChange }: { value: Etapa151; disabled?: boolean; onChange: (value: Etapa151) => void }) {
  return <Escolha151 label="Etapa de destino" value={value} disabled={disabled} onChange={v => onChange(v as Etapa151)} options={etapas151.map(e => ({ value: e.id, label: e.nome }))} />;
}
export function LeadFields151({ value, disabled, onChange }: { value: Draft151; disabled: boolean; onChange: (value: Draft151) => void }) {
  const id = useId();
  function field(key: keyof Draft151, text: string) { onChange({ ...value, [key]: text }); }
  const input = (key: keyof Draft151, label: string, maxLength: number, type = 'text', required = false) => <div className="min-w-0 space-y-1.5"><Label htmlFor={`${id}-${key}`}>{label}</Label><Input id={`${id}-${key}`} className="min-w-0 max-w-full" value={value[key]} onChange={e => field(key, e.target.value)} disabled={disabled} maxLength={maxLength} type={type} required={required} autoComplete="off" /></div>;
  return <fieldset disabled={disabled} className="min-w-0 w-full max-w-full space-y-4">
    <legend className="sr-only">Dados do lead</legend>
    <p className="text-sm text-muted-foreground">Só o nome é obrigatório. Documento e contatos podem ser informados depois. Não há upload obrigatório.</p>
    {value.origem === 'autocadastro' && <p className="rounded-lg border p-3 text-sm">Origem Autocadastro vinculada e imutável. Estes são dados comerciais privados; a identificação pública é consultada separadamente e nunca preenche este formulário. “Autocadastro pendente” é um nome técnico, não um nome confirmado para criação privada de cliente.</p>}
    {input('nome', 'Nome *', 255, 'text', true)}
    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">{input('documento', 'Documento (opcional)', 30)}{input('whatsapp', 'WhatsApp de contato (opcional)', 30, 'tel')}</div>
    {input('email', 'E-mail (opcional)', 255, 'email')}
    <Escolha151 label="Origem" value={value.origem} disabled={disabled || value.origem === 'autocadastro'} onChange={v => { if (value.origem !== 'autocadastro') field('origem', v); }} options={value.origem === 'autocadastro' ? [{ value: 'autocadastro', label: 'Autocadastro · origem vinculada' }] : [{ value: 'manual', label: 'Manual' }, { value: 'outra', label: 'Outra' }]} />
    {value.origem === 'outra' && input('origemDescricao', 'Descreva a origem', 120)}
    <div className="min-w-0 space-y-1.5"><Label htmlFor={`${id}-observacao`}>Observação</Label><Textarea id={`${id}-observacao`} className="min-w-0 max-w-full" value={value.observacao} onChange={e => field('observacao', e.target.value)} maxLength={4000} rows={3} /></div>
    <section className="min-w-0 space-y-3 rounded-lg border p-3" aria-label="Próxima ação"><h3 className="font-medium">Próxima ação</h3>
      <p className="text-xs text-muted-foreground">Para agendar, informe descrição e data/hora. Horário de Brasília. Isto não envia mensagens.</p>
      {input('proximaDescricao', 'O que fazer', 500)}{input('proximaLocal', 'Quando (Brasília)', 16, 'datetime-local')}
    </section>
  </fieldset>;
}
