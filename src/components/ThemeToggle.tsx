import React from "react";
import { Sun, Moon } from "lucide-react";

interface ThemeToggleProps {
  theme: "light" | "dark";
  onToggle: () => void;
  variant?: "default" | "header";
  className?: string;
}

export default function ThemeToggle({ theme, onToggle, variant = "default", className = "" }: ThemeToggleProps) {
  const btnClass = variant === "header" ? "w2k-toolbtn" : "w2k-btn";

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`${btnClass} inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap shrink-0 ${className}`}
      title={theme === "light" ? "Switch to High-Contrast Dark Theme" : "Switch to Windows 2000 Classic Theme"}
    >
      {theme === "light" ? (
        <>
          <Moon className="w-3.5 h-3.5 text-[#0a246a]" />
          <span className="hidden lg:inline">Dark</span>
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 text-[#ffff00]" />
          <span className="hidden lg:inline">Classic</span>
        </>
      )}
    </button>
  );
}
