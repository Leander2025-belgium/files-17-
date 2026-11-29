"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { IconMoon, IconSun } from "@/components/ui/icons";

export function ThemeToggle() {
  const { t } = useI18n();
  const [dark, setDark] = useState(true);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("orbit-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };
  return (
    <button type="button" onClick={toggle} className="btn-ghost h-10 w-10 !min-h-0 !px-0" aria-label={dark ? t.common.lightMode : t.common.darkMode} title={t.common.toggleTheme}>
      {dark ? <IconSun /> : <IconMoon />}
    </button>
  );
}
