import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { trpc } from '@/lib/trpc';
import { blockGeneration131, generationBlock131, generationSnapshot131, prepareGeneration131, subscribeGeneration131 } from '@/lib/dataGeneration131';
import { DATA_GENERATION_UNAVAILABLE131 } from '../../../shared/dataGeneration131';
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from './ui/button';

export function DataGenerationBarrier131({ user, children }: { user: { id: number; dataGeneration131: number; maintenance131: boolean }; children: ReactNode }) {
  const utils = trpc.useUtils();
  const blocked = useSyncExternalStore(subscribeGeneration131, generationBlock131, generationBlock131);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    // Raw authenticated query bypasses React Query's cached auth DTO. No mutation/recovery retries.
    void utils.client.auth.me.query().then(fresh => {
      if (!active) return;
      if (!fresh || fresh.id !== user.id) throw Error(DATA_GENERATION_UNAVAILABLE131);
      prepareGeneration131(fresh, [window.sessionStorage, window.localStorage]);
      utils.auth.me.setData(undefined, fresh);
      setReady(true);
    }).catch(() => { if (active) blockGeneration131(DATA_GENERATION_UNAVAILABLE131); });
    return () => { active = false; };
  }, [utils.client, user.id]);
  // Subsequent fresh auth.me responses are observed by the HTTP transport, never by cached props.
  if (blocked) return <main className="min-h-screen bg-background text-foreground p-6"><section role="alert" className="max-w-lg space-y-4 rounded-lg border p-6">
    <p>{blocked}</p>
    <Button type="button" onClick={() => window.location.reload()}>Recarregar</Button>
    <Button type="button" variant="outline" onClick={() => { window.location.href = '/login'; }}>Voltar para login</Button>
  </section></main>;
  if (!ready || generationSnapshot131()?.owner !== user.id) return <DashboardLayoutSkeleton />;
  return children;
}
