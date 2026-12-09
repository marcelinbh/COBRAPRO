import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme?: () => void;
  switchable: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
  switchable = false,
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() => {
    if (switchable && typeof window !== "undefined") {
      try {
        const stored = window.localStorage?.getItem("theme");
        if (stored === "light" || stored === "dark") return stored;
      } catch {
        // Storage bloqueado não impede o workspace de abrir.
      }
    }
    return defaultTheme;
  });

  useEffect(() => {
    if (switchable && typeof window !== "undefined") {
      try {
        window.localStorage?.setItem("theme", theme);
      } catch {
        // A preferência continua válida em memória sem persistência.
      }
    }
  }, [theme, switchable]);

  // Classes/tokens de documento pertencem ao escopo autenticado Theme130.
  const toggleTheme = switchable
    ? () => {
        setTheme(prev => (prev === "light" ? "dark" : "light"));
      }
    : undefined;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, switchable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
