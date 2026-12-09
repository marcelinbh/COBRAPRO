// Conteúdo local de leitura: nenhum dado de cliente ou autorização financeira.
export const categoriasAjuda121 = ['primeiros-passos', 'emprestimos', 'recebimentos', 'organizacao', 'documentos', 'acesso'] as const;
export type CategoriaAjuda121 = typeof categoriasAjuda121[number];
export type GuiaAjuda121 = {
  id: string;
  categoria: CategoriaAjuda121;
  titulo: string;
  corpo: readonly string[];
  links: readonly { href: string; texto: string }[];
};

const pt = {
  menu: 'Ajuda', titulo: 'Central de ajuda',
  introducao: 'Guias rápidos para usar as telas do CobraPro. Esta central é somente leitura; cada operação continua com suas próprias conferências.',
  busca: 'Buscar nos guias', placeholder: 'Ex.: diário, conta, PDF', categorias: 'Categorias de ajuda', todas: 'Todas as categorias',
  resultados: 'guias encontrados', vazio: 'Nenhum guia encontrado. Tente outra palavra ou escolha todas as categorias.',
  limpar: 'Limpar busca e categoria', voltar: 'Voltar aos empréstimos',
  categoriasNomes: { 'primeiros-passos': 'Primeiros passos', emprestimos: 'Empréstimos', recebimentos: 'Recebimentos', organizacao: 'Organização', documentos: 'Documentos', acesso: 'Acesso' },
  navegacao: 'Atalhos de empréstimos', menuMobile: 'Menu de ajuda',
  atalhos: [
    { href: '/emprestimos/novo', texto: 'Novo empréstimo' },
    { href: '/simulador', texto: 'Simular' },
    { href: '/parcelas', texto: 'Parcelas e recebimentos' },
    { href: '/calendario', texto: 'Calendário' },
    { href: '/ajuda', texto: 'Ajuda' },
  ],
  modalidades: 'Filtrar por modalidade', todasModalidades: 'Todas as modalidades',
  modalidadeNomes: { mensal: 'Mensal', diario: 'Diário', semanal: 'Semanal', quinzenal: 'Quinzenal', tabela_price: 'Price' },
  filtrosAvancados: 'Filtros avançados e organização',
  avisoFiltros: 'Os filtros afetam apenas os empréstimos validados. Registros indisponíveis continuam visíveis.',
};
const es: typeof pt = {
  menu: 'Ayuda', titulo: 'Centro de ayuda',
  introducao: 'Guías rápidas para usar las pantallas de CobraPro. Este centro es de solo lectura; cada operación mantiene sus propias comprobaciones.',
  busca: 'Buscar en las guías', placeholder: 'Ej.: diario, cuenta, PDF', categorias: 'Categorías de ayuda', todas: 'Todas las categorías',
  resultados: 'guías encontradas', vazio: 'No se encontraron guías. Pruebe otra palabra o elija todas las categorías.',
  limpar: 'Limpiar búsqueda y categoría', voltar: 'Volver a los préstamos',
  categoriasNomes: { 'primeiros-passos': 'Primeros pasos', emprestimos: 'Préstamos', recebimentos: 'Cobros', organizacao: 'Organización', documentos: 'Documentos', acesso: 'Acceso' },
  navegacao: 'Atajos de préstamos', menuMobile: 'Menú de ayuda',
  atalhos: [
    { href: '/emprestimos/novo', texto: 'Nuevo préstamo' },
    { href: '/simulador', texto: 'Simular' },
    { href: '/parcelas', texto: 'Cuotas y cobros' },
    { href: '/calendario', texto: 'Calendario' },
    { href: '/ajuda', texto: 'Ayuda' },
  ],
  modalidades: 'Filtrar por modalidad', todasModalidades: 'Todas las modalidades',
  modalidadeNomes: { mensal: 'Mensual', diario: 'Diario', semanal: 'Semanal', quinzenal: 'Quincenal', tabela_price: 'Price' },
  filtrosAvancados: 'Filtros avanzados y organización',
  avisoFiltros: 'Los filtros solo afectan a los préstamos validados. Los registros no disponibles siguen visibles.',
};

const guiasPt: readonly GuiaAjuda121[] = [
  {
    id: 'autocadastro', categoria: 'primeiros-passos', titulo: 'Convidar um cliente e aprovar o autocadastro',
    corpo: ['Em Clientes, abra Autocadastro com aprovação e use Emitir link secreto. Copie o link na hora e compartilhe apenas com quem vai solicitar cadastro. Ele vale por sete dias; Revogar este link bloqueia novos envios e novas aprovações pendentes desse link.', 'A pessoa informa somente nome e contato, sem login. Confira cada solicitação pendente e use Aprovar este cadastro ou Rejeitar esta solicitação. Confirme a ação específica. A aprovação cria somente um cliente da sua empresa, sem dívida ou pagamento.', 'Se uma operação ficar sem confirmação, anote a UUID exibida e consulte o resultado do pedido original. Na decisão, só reenvie exatamente a mesma UUID e ação. Se perder a resposta da emissão, consulte sua UUID e revogue o link localizado: o segredo não é recuperável. As pendências expiram em trinta dias.'],
    links: [{ href: '/clientes', texto: 'Abrir painel em Clientes' }],
  },
  {
    id: 'cliente', categoria: 'primeiros-passos', titulo: 'Cadastrar e localizar um cliente',
    corpo: ['Em Clientes, procure o nome antes de cadastrar. Abra o cliente encontrado para conferir se é a pessoa certa.', 'Se ainda não existir, use o cadastro da tela e confira nome e contato antes de salvar. Depois volte aos empréstimos.'],
    links: [{ href: '/clientes', texto: 'Abrir Clientes' }, { href: '/emprestimos', texto: 'Ver empréstimos' }],
  },
  {
    id: 'novo', categoria: 'emprestimos', titulo: 'Preparar um novo empréstimo',
    corpo: ['Abra Novo empréstimo e confira o cliente, a modalidade e a conta de origem. Preencha o valor e as datas no próprio formulário.', 'Os centavos são opcionais nos campos de valor do cadastro. Confira a prévia e as parcelas antes de confirmar; abrir o atalho não cria um contrato.'],
    links: [{ href: '/emprestimos/novo', texto: 'Abrir Novo empréstimo' }],
  },
  {
    id: 'diario', categoria: 'emprestimos', titulo: 'Simular o diário com taxa única',
    corpo: ['No simulador, escolha o empréstimo diário. A taxa única é aplicada ao capital uma vez no período; ela não é uma taxa repetida a cada dia.', 'A parcela desejada é uma referência para a simulação. Confira a taxa resultante, o total e o cronograma: a última parcela pode ter um acerto de centavos.', 'Se a referência não puder ser reproduzida, reveja os valores indicados na tela. No cadastro, preencha e confira novamente os dados.'],
    links: [{ href: '/simulador', texto: 'Conferir simulação diária' }, { href: '/emprestimos/novo', texto: 'Abrir cadastro' }],
  },
  {
    id: 'receber', categoria: 'recebimentos', titulo: 'Receber pela ficha e conferir a conta',
    corpo: ['Na lista de empréstimos, localize o contrato e use Receber / conferir para abrir a ficha com validação própria.', 'Confira o cliente, a parcela, o valor devido, o valor recebido e a conta do recebimento antes de confirmar. Depois confira o resultado na própria ficha.'],
    links: [{ href: '/emprestimos', texto: 'Localizar ficha' }, { href: '/parcelas', texto: 'Consultar parcelas e recebimentos' }],
  },
  {
    id: 'simulador', categoria: 'emprestimos', titulo: 'Usar a simulação como prévia',
    corpo: ['Use o simulador para comparar condições e conferir a prévia. Simular não cria empréstimo nem registra recebimento.', 'O atalho para um novo empréstimo não importa os valores financeiros da simulação. Digite os dados no cadastro e confira a prévia desse formulário.'],
    links: [{ href: '/simulador', texto: 'Abrir Simulador' }, { href: '/emprestimos/novo', texto: 'Ir ao cadastro' }],
  },
  {
    id: 'pdf', categoria: 'documentos', titulo: 'Conferir o perfil e os dados do credor no PDF',
    corpo: ['Em Meu perfil, confira os dados da empresa e a logo. Ao gerar um documento pela tela correspondente, confira o PDF antes de compartilhar.', 'O vínculo dos dados do credor do perfil com todos os PDFs ainda é uma melhoria pendente. Editar o perfil não garante atualizar todo documento; confira o nome do credor em cada arquivo.'],
    links: [{ href: '/perfil', texto: 'Conferir Meu perfil' }, { href: '/contratos', texto: 'Consultar contratos' }],
  },
  {
    id: 'filtros', categoria: 'organizacao', titulo: 'Buscar, filtrar e entender os totais parciais',
    corpo: ['Na lista, busque pelo nome do cliente e escolha uma modalidade. Abra Filtros avançados e organização para conferir os demais filtros; mudar filtros limpa a seleção e a prévia do lote.', 'Os filtros afetam os cards validados. Os totais e a cobertura continuam referentes ao escopo integral consultado, incluindo o histórico.', 'Indisponível não significa saldo zero. Esses registros continuam visíveis; use Atualizar consulta segura para conferir e não recadastre a mesma dívida. A exportação mantém os avisos de consulta parcial.'],
    links: [{ href: '/emprestimos', texto: 'Abrir lista segura' }, { href: '/calendario', texto: 'Consultar calendário' }],
  },
  {
    id: 'whatsapp', categoria: 'organizacao', titulo: 'Conferir WhatsApp QR e cobrança em lote',
    corpo: ['Na tela WhatsApp QR, confira a conexão antes de usar a cobrança. Na lista de empréstimos, selecione até 20 contratos e confira os destinatários e as mensagens na prévia.', 'Os filtros ficam bloqueados enquanto o lote está em curso. Esta ajuda não conecta aparelhos nem envia mensagens. Confira o resultado do lote original antes de iniciar outro envio.'],
    links: [{ href: '/whatsapp', texto: 'Abrir WhatsApp QR' }, { href: '/emprestimos', texto: 'Conferir seleção para cobrança' }],
  },
  {
    id: 'timeout', categoria: 'recebimentos', titulo: 'Retomar um pagamento sem resposta',
    corpo: ['Se a confirmação demorar ou ocorrer timeout, não repita o pagamento e não crie outro pedido para a mesma operação.', 'Retome o pedido original no fluxo que o registrou e confira seu resultado. Uma falha de resposta não confirma falha do pagamento; confira a ficha antes de qualquer nova ação.'],
    links: [{ href: '/emprestimos', texto: 'Localizar o contrato original' }],
  },
  {
    id: 'vinculos', categoria: 'documentos', titulo: 'Conferir o vínculo de um empréstimo antigo',
    corpo: ['Em Corrigir vínculos antigos, escolha o contrato em Conferir vínculo. O tutorial opcional ajuda a conferir cliente, valores e conta de origem; as respostas ficam apenas na tela.', 'O documento ou registro original é opcional. Se souber a conta original, o responsável pode confirmar o vínculo específico sem documento; se não souber, confira antes de escolher.', 'Esse fluxo corrige somente o vínculo de Caixa ausente. Contas ADM ficam fora dessa correção. Ler este guia ou concluir o tutorial não registra correção nem cria um aceite geral.'],
    links: [{ href: '/reconciliacao-vinculos', texto: 'Abrir Corrigir vínculos antigos' }],
  },
  {
    id: 'sessao', categoria: 'acesso', titulo: 'Esperar a sessão e tratar um erro de acesso',
    corpo: ['Se a verificação da sessão passar de 30 segundos, a tela informa que continua aguardando. Espere a resposta; a demora por si só não confirma que a sessão terminou.', 'Se aparecer um erro de verificação, use Reconsultar sessão para uma consulta manual. O conteúdo protegido permanece oculto até a confirmação. Você também pode voltar para login pelo botão da tela.'],
    links: [{ href: '/login', texto: 'Abrir login' }],
  },
];

const guiasEs: readonly GuiaAjuda121[] = [
  {
    id: 'autocadastro', categoria: 'primeiros-passos', titulo: 'Invitar a un cliente y aprobar su registro',
    corpo: ['En Clientes, abra Registro con aprobación y cree un enlace secreto. Cópielo en ese momento y compártalo solo con quien solicitará registro. Vence en siete días; revocarlo bloquea nuevos envíos y nuevas aprobaciones pendientes de ese enlace.', 'La persona informa solo nombre y contacto, sin login. Revise cada solicitud y apruebe o rechace ese registro con su confirmación específica. La aprobación crea solo un cliente de su empresa, sin deuda ni pago.', 'Si una operación queda sin confirmar, anote su UUID y consulte el resultado original. En decisiones, reenvíe solo la misma UUID y acción. Si pierde la respuesta de emisión, consulte su UUID y revoque el enlace encontrado: el secreto no se puede recuperar. Las solicitudes vencen en treinta días.'],
    links: [{ href: '/clientes', texto: 'Abrir panel en Clientes' }],
  },
  {
    id: 'cliente', categoria: 'primeiros-passos', titulo: 'Registrar y localizar un cliente',
    corpo: ['En Clientes, busque el nombre antes de registrar. Abra el cliente encontrado para comprobar que sea la persona correcta.', 'Si aún no existe, use el registro de la pantalla y revise el nombre y el contacto antes de guardar. Después vuelva a los préstamos.'],
    links: [{ href: '/clientes', texto: 'Abrir Clientes' }, { href: '/emprestimos', texto: 'Ver préstamos' }],
  },
  {
    id: 'novo', categoria: 'emprestimos', titulo: 'Preparar un nuevo préstamo',
    corpo: ['Abra Nuevo préstamo y compruebe el cliente, la modalidad y la cuenta de origen. Introduzca el importe y las fechas en el formulario.', 'Los centavos son opcionales en los campos de importe del registro. Revise la vista previa y las cuotas antes de confirmar; abrir el atajo no crea un contrato.'],
    links: [{ href: '/emprestimos/novo', texto: 'Abrir Nuevo préstamo' }],
  },
  {
    id: 'diario', categoria: 'emprestimos', titulo: 'Simular el diario con tasa única',
    corpo: ['En el simulador, elija el préstamo diario. La tasa única se aplica al capital una sola vez en el período; no se repite cada día.', 'La cuota deseada es una referencia para la simulación. Revise la tasa resultante, el total y el calendario: la última cuota puede tener un ajuste de centavos.', 'Si la referencia no se puede reproducir, revise los valores señalados en la pantalla. En el registro, introduzca y compruebe los datos de nuevo.'],
    links: [{ href: '/simulador', texto: 'Revisar simulación diaria' }, { href: '/emprestimos/novo', texto: 'Abrir registro' }],
  },
  {
    id: 'receber', categoria: 'recebimentos', titulo: 'Cobrar desde la ficha y comprobar la cuenta',
    corpo: ['En la lista de préstamos, localice el contrato y use Receber / conferir para abrir la ficha con validación propia.', 'Compruebe el cliente, la cuota, el importe debido, el importe recibido y la cuenta del cobro antes de confirmar. Después revise el resultado en la ficha.'],
    links: [{ href: '/emprestimos', texto: 'Localizar ficha' }, { href: '/parcelas', texto: 'Consultar cuotas y cobros' }],
  },
  {
    id: 'simulador', categoria: 'emprestimos', titulo: 'Usar la simulación como vista previa',
    corpo: ['Use el simulador para comparar condiciones y revisar la vista previa. Simular no crea un préstamo ni registra un cobro.', 'El atajo a un nuevo préstamo no importa los valores financieros de la simulación. Introduzca los datos en el registro y revise la vista previa de ese formulario.'],
    links: [{ href: '/simulador', texto: 'Abrir Simulador' }, { href: '/emprestimos/novo', texto: 'Ir al registro' }],
  },
  {
    id: 'pdf', categoria: 'documentos', titulo: 'Revisar el perfil y los datos del acreedor en el PDF',
    corpo: ['En Mi perfil, revise los datos de la empresa y el logo. Al generar un documento desde su pantalla, revise el PDF antes de compartirlo.', 'La vinculación de los datos del acreedor del perfil con todos los PDF sigue pendiente de mejora. Editar el perfil no garantiza actualizar cada documento; compruebe el nombre del acreedor en cada archivo.'],
    links: [{ href: '/perfil', texto: 'Revisar Mi perfil' }, { href: '/contratos', texto: 'Consultar contratos' }],
  },
  {
    id: 'filtros', categoria: 'organizacao', titulo: 'Buscar, filtrar y entender los totales parciales',
    corpo: ['En la lista, busque por nombre del cliente y elija una modalidad. Abra Filtros avanzados y organización para ver los demás filtros; cambiar filtros limpia la selección y la vista previa del lote.', 'Los filtros afectan a las tarjetas validadas. Los totales y la cobertura siguen correspondiendo al alcance completo consultado, incluido el historial.', 'No disponible no significa saldo cero. Estos registros siguen visibles; use Atualizar consulta segura para comprobarlos y no vuelva a registrar la misma deuda. La exportación conserva los avisos de consulta parcial.'],
    links: [{ href: '/emprestimos', texto: 'Abrir lista segura' }, { href: '/calendario', texto: 'Consultar calendario' }],
  },
  {
    id: 'whatsapp', categoria: 'organizacao', titulo: 'Revisar WhatsApp QR y el cobro por lote',
    corpo: ['En WhatsApp QR, compruebe la conexión antes de usar el cobro. En la lista de préstamos, seleccione hasta 20 contratos y revise los destinatarios y los mensajes en la vista previa.', 'Los filtros quedan bloqueados mientras el lote está en curso. Esta ayuda no conecta dispositivos ni envía mensajes. Compruebe el resultado del lote original antes de iniciar otro envío.'],
    links: [{ href: '/whatsapp', texto: 'Abrir WhatsApp QR' }, { href: '/emprestimos', texto: 'Revisar selección de cobro' }],
  },
  {
    id: 'timeout', categoria: 'recebimentos', titulo: 'Retomar un pago sin respuesta',
    corpo: ['Si la confirmación tarda o se produce un timeout, no repita el pago ni cree otro pedido para la misma operación.', 'Retome el pedido original en el flujo que lo registró y compruebe su resultado. Un fallo de respuesta no confirma un fallo del pago; revise la ficha antes de otra acción.'],
    links: [{ href: '/emprestimos', texto: 'Localizar el contrato original' }],
  },
  {
    id: 'vinculos', categoria: 'documentos', titulo: 'Comprobar el vínculo de un préstamo antiguo',
    corpo: ['En Corrigir vínculos antigos, elija el contrato en Conferir vínculo. El tutorial opcional ayuda a comprobar el cliente, los importes y la cuenta de origen; las respuestas quedan solo en la pantalla.', 'El documento o registro original es opcional. Si conoce la cuenta original, el responsable puede confirmar el vínculo específico sin documento; si no la conoce, compruébela antes de elegir.', 'Este flujo solo corrige el vínculo de Caja ausente. Las cuentas ADM quedan fuera de esta corrección. Leer esta guía o completar el tutorial no registra una corrección ni crea una aceptación general.'],
    links: [{ href: '/reconciliacao-vinculos', texto: 'Abrir Corrigir vínculos antigos' }],
  },
  {
    id: 'sessao', categoria: 'acesso', titulo: 'Esperar la sesión y tratar un error de acceso',
    corpo: ['Si la verificación de la sesión supera los 30 segundos, la pantalla indica que sigue esperando. Espere la respuesta; la demora por sí sola no confirma que haya terminado la sesión.', 'Si aparece un error de verificación, use Reconsultar sessão para una consulta manual. El contenido protegido sigue oculto hasta la confirmación. También puede volver al inicio de sesión con el botón de la pantalla.'],
    links: [{ href: '/login', texto: 'Abrir inicio de sesión' }],
  },
];

export function conteudoAjuda121(idioma?: string) {
  return idioma?.toLowerCase().startsWith('es') ? { textos: es, guias: guiasEs } : { textos: pt, guias: guiasPt };
}

export function rotuloModalidade121(valor: string, idioma?: string): string {
  const nomes = conteudoAjuda121(idioma).textos.modalidadeNomes;
  // Apenas rótulos dos valores canônicos. Nunca converte aliases financeiros.
  return Object.prototype.hasOwnProperty.call(nomes, valor) ? nomes[valor as keyof typeof nomes] : valor;
}

const normalizar121 = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
export function filtrarGuiasAjuda121(guias: readonly GuiaAjuda121[], busca: string, categoria: CategoriaAjuda121 | 'todas' = 'todas'): GuiaAjuda121[] {
  const palavras = normalizar121(busca).split(/\s+/).filter(Boolean);
  return guias.filter(guia => (categoria === 'todas' || guia.categoria === categoria) &&
    palavras.every(palavra => normalizar121([guia.titulo, ...guia.corpo].join(' ')).includes(palavra)));
}
