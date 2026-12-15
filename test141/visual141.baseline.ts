/** Etapa141 — dados estáticos portáteis; sem filesystem, ROOT ou manifesto externo.
 * O loader externo140 pode aplicar somente stripNovoContrato141 ao Novo histórico.
 * UI141 deve ler a fonte real141, sem strip. Autor: NOTRUN.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

export const sha256141 = (source: string | Uint8Array): string => createHash('sha256').update(source).digest('hex');
export const hashes141 = {
  "novo": {
    "path": "client/src/pages/NovoContrato.tsx",
    "base140": "5f2f4933db0fd2eb80431fdb7e8865ab2ab62bd372269bdb33ab3ec95464ae11",
    "final": "3a85d0e4cfbd911c0f22b9d6f1e7b3647398a8cb359c459d51a1caf31fb90073"
  },
  "chooser": {
    "path": "client/src/components/ModalidadeAntes141.tsx",
    "final": "0f367e31719ab935a4e76d49823163ca4e546f4936d1039422fabb265911201e"
  },
  "css": {
    "path": "client/src/components/modalidade141.css",
    "final": "a3f2b0b46f1ca1b00e1c697b205e608927005e365c11dec2a49c0b7894ad3dd8"
  }
} as const;
export const inversasNovoContrato141: readonly { readonly find: string; readonly replace: string; readonly occurrences: number }[] = [
  {
    "find": "  // Durante auth.fetching os flags locais não são relidos: preserve a intenção já vista.\n  if (user && !auth.isFetching && !falhaStorage) contextoAtual141.current.pendencia = mensalSalva || multimodalSalva;\n  if (!user) return <div className=\"space-y-4\"><p role={auth.isError ? 'alert' : 'status'}>Conferindo a sessão da sua empresa antes de abrir o cadastro.</p>{auth.isError && <Button variant=\"outline\" onClick={() => auth.refetch()}>Tentar novamente</Button>}</div>;\n  if (falhaStorage) return <div className=\"space-y-4\"><p role=\"alert\">Não foi possível conferir a intenção desta sessão. Preserve o histórico antes de iniciar outra operação.</p><Button variant=\"outline\" onClick={() => atualizarEscolha(v => v + 1)}>Tentar novamente</Button></div>;\n  if (suportado && mensalSalva && multimodalSalva && !escolha.current?.explicita) return <div className=\"space-y-4\"><p role=\"alert\">Há intenções em dois ciclos. Confira cada uma sem iniciar outra cobrança.</p>{(['mensal', 'multimodal'] as const).map(ciclo => <Button key={ciclo} variant=\"outline\" onClick={() => { escolha.current = { escopo, ciclo, explicita: true }; atualizarEscolha(v => v + 1); }}>Conferir intenção {ciclo === 'mensal' ? 'mensal anterior' : 'multimodal'}</Button>)}</div>;\n  if (params.get('modalidade') === null && !tipoTaxa && !modalidadeEscolhida141.current && !mensalSalva && !multimodalSalva && !contextoAtual141.current.pendencia) {\n    const contextoDoGesto141 = contextoAtual141.current;\n    return <ModalidadeAntes141 permitidas={contextoAtual141.current.permitidas}\n      ocupado={auth.isFetching || capacidade.isLoading || capacidade.isFetching}\n      onVoltar={() => setLocation('/contratos')}\n      onReconsultar={() => { void auth.refetch(); void capacidade.refetch(); }}\n      onEscolher={selecionada => {\n        const atual = contextoAtual141.current;\n        if (atual !== contextoDoGesto141 || atual.ownerId !== user.id || !atual.pronto || !atual.permitidas.includes(selecionada)\n          || !modalidadesDisponiveis141(auth, capacidade, user.id).includes(selecionada)) return;\n        const uriAtual141 = new URLSearchParams(window.location.search);\n        if (uriAtual141.get('modalidade') !== null || uriAtual141.get('tipoTaxa')) return;\n        try {\n          if (sessionStorage.getItem(chaveIntencao(user.id, 'criar')) !== null || sessionStorage.getItem(chaveMultimodal(user.id, 'criar')) !== null) return;\n        } catch { return; }\n        modalidadeEscolhida141.current = { ownerId: user.id, modalidade: selecionada };\n        atualizarEscolha(v => v + 1);\n      }} />;\n  }\n  return <div className=\"cp-loan140-page\">\n",
    "replace": "  if (!user) return <div className=\"space-y-4\"><p role={auth.isError ? 'alert' : 'status'}>Conferindo a sessão da sua empresa antes de abrir o cadastro.</p>{auth.isError && <Button variant=\"outline\" onClick={() => auth.refetch()}>Tentar novamente</Button>}</div>;\n  if (falhaStorage) return <div className=\"space-y-4\"><p role=\"alert\">Não foi possível conferir a intenção desta sessão. Preserve o histórico antes de iniciar outra operação.</p><Button variant=\"outline\" onClick={() => atualizarEscolha(v => v + 1)}>Tentar novamente</Button></div>;\n  if (suportado && mensalSalva && multimodalSalva && !escolha.current?.explicita) return <div className=\"space-y-4\"><p role=\"alert\">Há intenções em dois ciclos. Confira cada uma sem iniciar outra cobrança.</p>{(['mensal', 'multimodal'] as const).map(ciclo => <Button key={ciclo} variant=\"outline\" onClick={() => { escolha.current = { escopo, ciclo, explicita: true }; atualizarEscolha(v => v + 1); }}>Conferir intenção {ciclo === 'mensal' ? 'mensal anterior' : 'multimodal'}</Button>)}</div>;\n  return <div className=\"cp-loan140-page\">\n",
    "occurrences": 1
  },
  {
    "find": "  const solicitada = params.get('modalidade') ?? (modalidadeEscolhida141.current?.ownerId === user?.id ? modalidadeEscolhida141.current?.modalidade ?? null : null);\n",
    "replace": "  const solicitada = params.get('modalidade');\n",
    "occurrences": 1
  },
  {
    "find": "  const user = auth.isError || auth.isLoading ? null : auth.data;\n  const modalidadeEscolhida141 = useRef<{ ownerId: number; modalidade: ModalidadeMultimodal } | null>(null);\n  const contextoAtual141 = useRef<{ ownerId: number | null; pronto: boolean; permitidas: readonly ModalidadeMultimodal[]; pendencia: boolean }>({ ownerId: null, pronto: false, permitidas: [], pendencia: false });\n  // Snapshot novo a cada render: invalida callbacks antigos após refetch e A → B → A.\n  contextoAtual141.current = { ownerId: user?.id ?? null, pronto: false, permitidas: [], pendencia: contextoAtual141.current.ownerId === (user?.id ?? null) && contextoAtual141.current.pendencia };\n  if (modalidadeEscolhida141.current && modalidadeEscolhida141.current.ownerId !== user?.id) modalidadeEscolhida141.current = null;\n  const capacidade = trpc.emprestimosMultimodal.disponibilidade.useQuery(undefined, { enabled: !!user && !auth.isFetching, refetchOnMount: false });\n  contextoAtual141.current.permitidas = user ? modalidadesDisponiveis141(auth, capacidade, user.id) : [];\n  contextoAtual141.current.pronto = contextoAtual141.current.permitidas.length > 0;\n",
    "replace": "  const user = auth.isError || auth.isLoading ? null : auth.data;\n  const capacidade = trpc.emprestimosMultimodal.disponibilidade.useQuery(undefined, { enabled: !!user && !auth.isFetching, refetchOnMount: false });\n",
    "occurrences": 1
  },
  {
    "find": "import { chaveMultimodal } from \"@/components/EmprestimoMultimodalRpc\";\nimport { ModalidadeAntes141, modalidadesDisponiveis141 } from \"@/components/ModalidadeAntes141\";\n",
    "replace": "import { chaveMultimodal } from \"@/components/EmprestimoMultimodalRpc\";\n",
    "occurrences": 1
  }
];

export function stripNovoContrato141(source: string): string {
  assert.equal(sha256141(source), hashes141.novo.final, 'SHA-256 da fonte final141 divergiu');
  let restored = source;
  for (const inverse of inversasNovoContrato141) {
    const at = restored.indexOf(inverse.find);
    assert.ok(at >= 0 && restored.indexOf(inverse.find, at + 1) === -1 && inverse.occurrences === 1, 'Inversa141 deve ser única e exata');
    restored = restored.slice(0, at) + inverse.replace + restored.slice(at + inverse.find.length);
  }
  assert.equal(sha256141(restored), hashes141.novo.base140, 'SHA-256 restaurado não corresponde a140');
  return restored;
}
