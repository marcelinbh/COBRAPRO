// BASE publicada7f38. Deltas literais: não é uma cópia full-file para comparação.
export const inverses130 = {
  "client/src/App.tsx": {
    "baseSha256": "7ff3d547a16a9fc9983c6b8ad66a5710d10edfe41087d62173a7c2981a7fbdfa",
    "deltas": [
      {
        "from": "      <ThemeProvider defaultTheme=\"dark\" switchable>\n",
        "to": "      <ThemeProvider defaultTheme=\"dark\">\n",
        "count": 1
      },
      {
        "from": "          <Toaster richColors />\n",
        "to": "          <Toaster richColors theme=\"dark\" />\n",
        "count": 1
      }
    ]
  },
  "client/src/components/DashboardLayout.tsx": {
    "baseSha256": "4f8ec4f18014b738faa30477de12c4b8f0f0dc5a644a54784fb94e76c5fec7d6",
    "deltas": [
      {
        "from": "import { ThemeToggle130, WorkspaceThemeScope130 } from './Theme130';\n",
        "to": "",
        "count": 1
      },
      {
        "from": "        <WorkspaceThemeScope130 />\n",
        "to": "",
        "count": 1
      },
      {
        "from": "      <WorkspaceThemeScope130 />\n",
        "to": "",
        "count": 1
      },
      {
        "from": "      <ThemeToggle130 />\n",
        "to": "",
        "count": 1
      }
    ]
  },
  "client/src/components/Workspace129.tsx": {
    "baseSha256": "4ea38360b163c2fabb66a107e8ee0431a7cb95255118a8c9769bc085c59b3c24",
    "deltas": [
      {
        "from": "import { ThemeToggle130 } from './Theme130';\n",
        "to": "",
        "count": 1
      },
      {
        "from": "    <div className=\"cp-header-actions129\"><ThemeToggle130 /><Recursos129 menuItems={menuItems} />\n",
        "to": "    <div className=\"cp-header-actions129\"><Recursos129 menuItems={menuItems} />\n",
        "count": 1
      }
    ]
  },
  "client/src/contexts/ThemeContext.tsx": {
    "baseSha256": "e025cdb51ad747757235b16dccbb39b5e949cdf93fa9a822ff81ef6e32f65924",
    "deltas": [
      {
        "from": "    if (switchable && typeof window !== \"undefined\") {\n      try {\n        const stored = window.localStorage?.getItem(\"theme\");\n        if (stored === \"light\" || stored === \"dark\") return stored;\n      } catch {\n        // Storage bloqueado não impede o workspace de abrir.\n      }\n",
        "to": "    if (switchable) {\n      const stored = localStorage.getItem(\"theme\");\n      return (stored as Theme) || defaultTheme;\n",
        "count": 1
      },
      {
        "from": "    if (switchable && typeof window !== \"undefined\") {\n      try {\n        window.localStorage?.setItem(\"theme\", theme);\n      } catch {\n        // A preferência continua válida em memória sem persistência.\n      }\n",
        "to": "    const root = document.documentElement;\n    if (theme === \"dark\") {\n      root.classList.add(\"dark\");\n    } else {\n      root.classList.remove(\"dark\");\n    }\n\n    if (switchable) {\n      localStorage.setItem(\"theme\", theme);\n",
        "count": 1
      },
      {
        "from": "  // Classes/tokens de documento pertencem ao escopo autenticado Theme130.\n",
        "to": "",
        "count": 1
      }
    ]
  }
} as const;

/** Inversa pura por blocos de linhas; não lê arquivos e não depende de Vitest. */
export function restoreText130(file: keyof typeof inverses130, text: string) {
  for (const delta of inverses130[file].deltas) {
    const lines = text.split(/(?<=\n)/), block = delta.from.split(/(?<=\n)/);
    const matches = lines.flatMap((_, index) => lines.slice(index, index + block.length).join("") === delta.from ? [index] : []);
    if (matches.length !== delta.count) throw Error(`Inversa130 ${file}: bloco não único (${matches.length})`);
    for (const index of matches.reverse()) lines.splice(index, block.length, delta.to);
    text = lines.join("");
  }
  return text;
}
