import { describe, expect, it } from "vitest";
import { interfaceThemeKey, readInterfaceTheme, saveInterfaceTheme } from "../src/services/interfaceTheme";
function memory() { const values = new Map<string,string>(); return {values,getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}}; }
describe("local interface palette preference",()=>{
 it("restores both real palettes through a fresh reader without touching native projects or accounts",()=>{const store=memory();store.setItem("native-project","project");store.setItem("account","session");expect(saveInterfaceTheme("light",store)).toBe(true);expect(readInterfaceTheme(store)).toBe("light");expect(saveInterfaceTheme("dark",store)).toBe(true);expect(readInterfaceTheme(store)).toBe("dark");expect(store.values.size).toBe(3);expect(store.getItem("native-project")).toBe("project");expect(store.getItem("account")).toBe("session");});
 it("rejects unsupported palettes and tolerates disabled browser storage",()=>{const store=memory();store.setItem(interfaceThemeKey,"invalid");expect(readInterfaceTheme(store)).toBe("dark");expect(saveInterfaceTheme("neon" as "dark",store)).toBe(false);const blocked={getItem(){throw Error("disabled")},setItem(){throw Error("disabled")}};expect(readInterfaceTheme(blocked)).toBe("dark");expect(saveInterfaceTheme("light",blocked)).toBe(false);});
});
