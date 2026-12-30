import { Droplets, Moon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const next = theme === "dark" ? "glass" : "dark";
  const label = next === "dark" ? "Usar tema Dark Perfectionist" : "Usar tema Liquid Glass";
  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} onClick={() => setTheme(next)}>
      {theme === "dark" ? <Droplets className="size-5" /> : <Moon className="size-5" />}
    </Button>
  );
}
