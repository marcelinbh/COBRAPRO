/** Somente pedidos NOVOS, depois da confirmação específica do responsável.
 * Nunca normaliza/regrava uma intenção salva ou seu reenvio.
 * Compatibilidade com o registro textual115: ausência de documento é declarada,
 * não convertida em comprovante. Referências longas válidas ficam intactas.
 */
export function evidenciaOpcional117(referencia: string): string {
  const texto = referencia.trim();
  if (texto.length > 1000) throw new Error('Referência opcional excede 1000 caracteres.');
  if (!texto) return 'Sem documento informado. Conta original confirmada pelo responsável nesta operação.';
  if (texto.length < 20) return `Referência opcional informada: ${texto}`;
  return texto;
}
