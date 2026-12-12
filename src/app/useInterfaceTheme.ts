import { useCallback, useEffect, useState } from "react";
import { interfaceThemeKey, readInterfaceTheme, saveInterfaceTheme, type InterfaceTheme } from "../services/interfaceTheme";
const eventName = "electrocad-interface-theme";
export function useInterfaceTheme() {
  const [theme, setTheme] = useState<InterfaceTheme>(readInterfaceTheme);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    const sync = (event: Event) => {
      const value = (event as CustomEvent<InterfaceTheme>).detail;
      if (value === "dark" || value === "light") setTheme(value);
    };
    const storage = (event: StorageEvent) => { if (event.key === interfaceThemeKey) setTheme(readInterfaceTheme()); };
    window.addEventListener(eventName, sync); window.addEventListener("storage", storage);
    return () => { window.removeEventListener(eventName, sync); window.removeEventListener("storage", storage); };
  }, []);
  const changeTheme = useCallback((value: InterfaceTheme) => {
    saveInterfaceTheme(value); setTheme(value);
    window.dispatchEvent(new CustomEvent(eventName, {detail: value}));
  }, []);
  return [theme, changeTheme] as const;
}
