// src/components/header/DarkModeSwitcher.tsx
import { useEffect, useState } from "react";

export default function DarkModeSwitcher() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [dark]);

  return (
    <button
      type="button"
      onClick={() => setDark((v) => !v)}
      className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs shadow-sm hover:bg-gray-50 dark:border-gray-600 dark:bg-neutral-800 dark:text-white"
    >
      {dark ? "Light" : "Dark"}
    </button>
  );
}
