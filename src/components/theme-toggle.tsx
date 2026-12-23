"use client";

import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "office-crm-theme";

export function ThemeToggle({
  compact = false,
  fullWidth = false,
}: {
  compact?: boolean;
  fullWidth?: boolean;
}) {
  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Хранилище может быть недоступно — тема всё равно применится на эту сессию.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label="Переключить тему"
      title="Переключить светлую / тёмную тему"
      style={{ ...(compact ? { padding: 8 } : {}), ...(fullWidth ? { width: "100%" } : {}) }}
    >
      <Moon size={16} className="theme-icon-moon" />
      <Sun size={16} className="theme-icon-sun" />
      {!compact && <span className="theme-toggle__label-light">Тёмная тема</span>}
      {!compact && <span className="theme-toggle__label-dark">Светлая тема</span>}
    </button>
  );
}
