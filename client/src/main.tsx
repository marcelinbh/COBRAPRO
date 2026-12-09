import { Suspense } from 'react';
import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, httpLink, splitLink, TRPCClientError } from "@trpc/client";
import { shouldIsolateReadOnlyQuery } from "@/lib/readOnlyTransport";
import { createAvailabilityRead71Fetch } from "@/lib/availabilityRead71";
import { createRoot } from "react-dom/client";
import { blockGeneration131, createGenerationFetch131 } from '@/lib/dataGeneration131';
import { isGenerationMessage131 } from '@shared/dataGeneration131';
import superjson from "superjson";
import i18n from './i18n/i18n';
import { TranslationProvider } from './contexts/TranslationContext';
import App from "./App";
import "./index.css";

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  // Redirecionar para login próprio (NÃO OAuth do Manus)
  if (window.location.pathname !== '/login' && window.location.pathname !== '/' && window.location.pathname !== '/recuperar-senha') {
    window.location.href = '/login';
  }
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    if (error instanceof Error && isGenerationMessage131(error.message)) { blockGeneration131(error.message); return; }
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    if (error instanceof Error && isGenerationMessage131(error.message)) { blockGeneration131(error.message); return; }
    console.error("[API Mutation Error]", error);
  }
});

const availabilityFetch = createAvailabilityRead71Fetch((input, init) => globalThis.fetch(input, init), window.location.href);
const generationAvailabilityFetch = createGenerationFetch131(availabilityFetch, window.location.href);
const generationFetch = createGenerationFetch131((input, init) => globalThis.fetch(input, init), window.location.href);

const trpcClient = trpc.createClient({
  links: [
    splitLink({
      condition: shouldIsolateReadOnlyQuery,
      true: httpLink({
        url: "/api/trpc",
        transformer: superjson,
        fetch(input, init) {
          return generationAvailabilityFetch(input, {
            ...(init ?? {}),
            credentials: "include",
          });
        },
      }),
      false:
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        return generationFetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });
      },
    }),
    }),
  ],
});

// Remove splash screen com fade-out suave quando o React montar
const splash = document.getElementById("splash");
if (splash) {
  splash.style.transition = "opacity 0.3s ease";
  splash.style.opacity = "0";
  setTimeout(() => splash.remove(), 350);
}

// Aguardar i18n estar pronto antes de renderizar
i18n.on('initialized', () => {
  createRoot(document.getElementById("root")!).render(
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <TranslationProvider>
          <Suspense fallback={<div>Loading...</div>}>
            <App />
          </Suspense>
        </TranslationProvider>
      </QueryClientProvider>
    </trpc.Provider>
  );
});

// Fallback em caso de i18n já estar inicializado
if (i18n.isInitialized) {
  createRoot(document.getElementById("root")!).render(
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <TranslationProvider>
          <Suspense fallback={<div>Loading...</div>}>
            <App />
          </Suspense>
        </TranslationProvider>
      </QueryClientProvider>
    </trpc.Provider>
  );
}
