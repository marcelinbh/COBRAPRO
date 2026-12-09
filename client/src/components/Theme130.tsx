import { useEffect, useRef } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/contexts/ThemeContext';
import './theme130.css';

type Theme130 = 'light' | 'dark';
const MARKER130 = 'data-workspace130';
type ScopeState130 = {
  previousMarker: string | null;
  previousDark: boolean;
  leases: Map<symbol, Theme130>;
  applied: Theme130 | null;
};
const scopes130 = new WeakMap<HTMLElement, ScopeState130>();

function apply130(root: HTMLElement, state: ScopeState130) {
  const theme = [...state.leases.values()].at(-1);
  if (!theme) return;
  root.setAttribute(MARKER130, theme);
  root.classList.toggle('dark', theme === 'dark');
  state.applied = theme;
}

function acquire130(root: HTMLElement, theme: Theme130) {
  let state = scopes130.get(root);
  if (!state) {
    state = { previousMarker: root.getAttribute(MARKER130), previousDark: root.classList.contains('dark'), leases: new Map(), applied: null };
    scopes130.set(root, state);
  }
  const current = state;
  const lease = Symbol('workspace130');
  current.leases.set(lease, theme);
  apply130(root, current);
  let released = false;
  return {
    update(next: Theme130) {
      if (released) return;
      current.leases.set(lease, next);
      apply130(root, current);
    },
    release() {
      if (released) return;
      released = true;
      current.leases.delete(lease);
      if (current.leases.size) {
        apply130(root, current);
        return;
      }
      // Não apaga um marker que outro proprietário substituiu fora deste módulo.
      if (root.getAttribute(MARKER130) === current.applied) {
        if (current.previousMarker === null) root.removeAttribute(MARKER130);
        else root.setAttribute(MARKER130, current.previousMarker);
        if (root.classList.contains('dark') === (current.applied === 'dark')) {
          root.classList.toggle('dark', current.previousDark);
        }
      }
      scopes130.delete(root);
    },
  };
}

/** Montado somente depois das guardas do layout. Não envolve nem remonta children. */
export function WorkspaceThemeScope130() {
  const { theme } = useTheme();
  const lease = useRef<ReturnType<typeof acquire130> | null>(null);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const acquired = acquire130(document.documentElement, theme);
    lease.current = acquired;
    return () => {
      acquired.release();
      if (lease.current === acquired) lease.current = null;
    };
    // A posse dura todo o mount; mudanças de tema só atualizam a mesma lease.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { lease.current?.update(theme); }, [theme]);
  return null;
}

export function ThemeToggle130() {
  const { theme, toggleTheme, switchable } = useTheme();
  const { i18n } = useTranslation();
  const es = i18n.language.toLowerCase().startsWith('es');
  const dark = theme === 'dark';
  const label = es
    ? (dark ? 'Tema oscuro activo. Activar tema claro.' : 'Tema claro activo. Activar tema oscuro.')
    : (dark ? 'Tema escuro ativo. Ativar tema claro.' : 'Tema claro ativo. Ativar tema escuro.');
  return <button type="button" className="cp-theme-toggle130" onClick={toggleTheme} disabled={!switchable || !toggleTheme} aria-label={label} title={label} aria-pressed={dark} data-theme130={theme}>
    {dark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
  </button>;
}
