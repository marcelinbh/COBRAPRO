import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AutocadastroClientes122 from '@/components/AutocadastroClientes122';

export default function AutocadastroLeads151() {
  const { i18n } = useTranslation();
  const es = i18n.language.startsWith('es');
  return <div className="space-y-5">
    <Link href="/leads" className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />{es ? 'Volver a leads' : 'Voltar para leads'}
    </Link>
    <header className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight">{es ? 'Autoregistro' : 'Autocadastro'}</h1>
      <p className="text-sm text-muted-foreground">{es ? 'Administra las invitaciones y revisa las solicitudes de tu empresa.' : 'Gerencie convites e confira as solicitações da sua empresa.'}</p>
    </header>
    <AutocadastroClientes122 />
  </div>;
}
