import { useQueryClient } from "@tanstack/react-query";
import React, { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  PRAZO_OBSERVACAO109_MS,
  resumoConsultas109,
  textosObservacao109,
  type TipoObservacao109,
} from "@/lib/observacoesDisponibilidade109";

/** Escopo de apresentação apenas; não altera permissões ou consultas da plataforma. */
export const ContextoObservacoes109 = createContext(true);

/** Aviso informativo: não consulta, autoriza, altera, recupera ou repete uma operação. */
export function ObservacaoDisponibilidade109({
  tipo,
  compacta = false,
}: {
  tipo: TipoObservacao109;
  compacta?: boolean;
}) {
  const { t } = useTranslation();
  const habilitada = useContext(ContextoObservacoes109);
  const texto = textosObservacao109[tipo];
  if (!habilitada) return null;
  return (
    <aside
      role="note"
      aria-label={t(`observacoes109.${tipo}.titulo`, { defaultValue: texto.titulo })}
      className={`my-3 min-w-0 break-words rounded-lg border border-warning/30 bg-warning/5 text-foreground ${compacta ? "p-3 text-sm" : "p-4 text-sm"}`}
      data-observacao109={tipo}
    >
      <p className="font-semibold text-warning">
        {t(`observacoes109.${tipo}.titulo`, { defaultValue: texto.titulo })}
      </p>
      <p className="mt-1">
        {t(`observacoes109.${tipo}.significado`, { defaultValue: texto.significado })}
      </p>
      <p className="mt-2 text-muted-foreground">
        {t(`observacoes109.${tipo}.proximoPasso`, { defaultValue: texto.proximoPasso })}
      </p>
    </aside>
  );
}

/** Consulta só o estado do cache que já pertence ao provedor da tela atual. */
export function ObservacaoConsultas109() {
  const habilitada = useContext(ContextoObservacoes109);
  return habilitada ? <ObservacaoConsultasAtivas109 /> : null;
}

function ObservacaoConsultasAtivas109() {
  const client = useQueryClient();
  const subscribe = useCallback((notify: () => void) => {
    return client.getQueryCache().subscribe(() => notify());
  }, [client]);
  const getSnapshot = useCallback(() => resumoConsultas109(client), [client]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => "0:0");
  const [falhas, pendentes] = snapshot.split(":").map(Number);
  const [esperaProlongada, setEsperaProlongada] = useState(false);
  useEffect(() => {
    setEsperaProlongada(false);
    if (!pendentes) return;
    const timer = setTimeout(() => setEsperaProlongada(true), PRAZO_OBSERVACAO109_MS);
    return () => clearTimeout(timer);
  }, [client, pendentes]);
  if (falhas > 0) return <ObservacaoDisponibilidade109 tipo="consulta" />;
  if (pendentes > 0 && esperaProlongada) return <ObservacaoDisponibilidade109 tipo="espera" />;
  return null;
}
