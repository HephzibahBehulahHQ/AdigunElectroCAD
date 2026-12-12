export type InterfaceTheme = "dark" | "light";
export const interfaceThemeKey = "adigun-electrocad.interface-theme.v1";
type Store = Pick<Storage, "getItem" | "setItem">;
export function readInterfaceTheme(storage?: Store): InterfaceTheme {
  try { return (storage ?? globalThis.localStorage).getItem(interfaceThemeKey) === "light" ? "light" : "dark"; }
  catch { return "dark"; }
}
export function saveInterfaceTheme(theme: InterfaceTheme, storage?: Store): boolean {
  if (theme !== "dark" && theme !== "light") return false;
  try { (storage ?? globalThis.localStorage).setItem(interfaceThemeKey, theme); return true; }
  catch { return false; }
}
