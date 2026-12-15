export type IdentidadeDocumentos143 = Readonly<{
  ownerId: number | null;
  sessionScope: string;
  generation: number | null;
  clienteId: number;
  epoch: number;
  confirmed?: boolean;
}>;
export type TicketDocumentos143 = Readonly<IdentidadeDocumentos143 & { ticket: number }>;

export function ownerId143(value: unknown): number | null {
  const id = (value as { id?: unknown } | null | undefined)?.id;
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0 ? id : null;
}
export function generation143(value: unknown): number | null {
  const generation = (value as { dataGeneration131?: unknown } | null | undefined)?.dataGeneration131;
  return typeof generation === "number" && Number.isSafeInteger(generation) && generation >= 0 ? generation : null;
}
export function documentoOwner143(value: unknown): number | null {
  const row = value as { userId?: unknown; user_id?: unknown } | null | undefined;
  const raw = row?.userId ?? row?.user_id;
  return typeof raw === "number" && Number.isSafeInteger(raw) && raw > 0 ? raw : null;
}
export function sessaoReal143(value: unknown, owner: number | null): string {
  const row = value as { ownerId?: unknown; sessionScope?: unknown } | null | undefined;
  return owner !== null && row?.ownerId === owner && typeof row.sessionScope === "string" && /^[a-f0-9]{64}$/.test(row.sessionScope) ? row.sessionScope : "";
}
export type ConsultaDocumentos143 = {
  data?: unknown; isSuccess?: boolean; isLoading?: boolean; isPending?: boolean;
  isError?: boolean; isFetching?: boolean; fetchStatus?: string; isFetchedAfterMount?: boolean;
};
export function consultaFresca143(query: ConsultaDocumentos143, afterMount = false): boolean {
  return query.isSuccess === true && !query.isLoading && !query.isPending && !query.isError &&
    !query.isFetching && query.fetchStatus === "idle" && query.data !== undefined &&
    (!afterMount || query.isFetchedAfterMount === true);
}
export function mascaraConsulta143(query: ConsultaDocumentos143): unknown[] {
  return [query.isSuccess, query.isLoading, query.isPending, query.isError, query.isFetching, query.fetchStatus, query.isFetchedAfterMount, query.data === undefined];
}
export function urlDocumento143(value: unknown): value is string {
  if (typeof value !== "string" || value.trim() === "") return false;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
}
export function criarMutexDocumentos143() {
  let token: object | null = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());
  return {
    tryAcquire(): object | null { if (token) return null; token = {}; notify(); return token; },
    release(acquired: object): void { if (token === acquired) { token = null; notify(); } },
    subscribe(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener); }; },
    snapshot(): boolean { return token !== null; },
    get locked(): boolean { return token !== null; },
  };
}
export function abortar143(controller: AbortController | null | undefined): void {
  if (controller && !controller.signal.aborted) controller.abort();
}
export function ticketAtual143(ticket: TicketDocumentos143, atual: IdentidadeDocumentos143, mounted: boolean): boolean {
  return mounted && atual.confirmed !== false && ticket.ticket === atual.epoch && ticket.ownerId === atual.ownerId &&
    ticket.sessionScope === atual.sessionScope && ticket.generation === atual.generation && ticket.clienteId === atual.clienteId;
}
/** Every observed mask transition revokes forever, including A-B-A. Query epochs are separate to avoid fetch/key loops. */
export function criarLifecycleDocumentos143() {
  let signature = "";
  let epoch = 0;
  return {
    observe(identity: Omit<IdentidadeDocumentos143, "epoch">, masks: unknown): IdentidadeDocumentos143 {
      const next = JSON.stringify([identity, masks]);
      if (next !== signature) { signature = next; epoch++; }
      return { ...identity, epoch };
    },
    revoke(): void { epoch++; signature = ""; },
  };
}
let nonce143 = 0;
export function nonceDocumentos143(): string { return `documentos143:${++nonce143}`; }
