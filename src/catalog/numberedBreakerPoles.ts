import type { TerminalDefinition } from "../types/electrical";

export const gridBreakerPolePitch = 40;
export const gridBreakerLeadReach = 40;

export function supportsGridBreakerLayout(symbolId: string) {
  return /^(?:breaker-acti9-[2-4]pn?|switch-disconnector-[2-4]p)$/.test(symbolId);
}

export function isSinglePoleSwitchingSymbol(symbolId: string | undefined) {
  return symbolId === "breaker-acti9-1p" || symbolId === "switch-disconnector-1p";
}
export function numberedBreakerPoleOffset(poles: number, index: number, pitch = 24) {
  return (index - (poles - 1) / 2) * pitch;
}

export function numberedBreakerPoles(poles: number) {
  const branches = Array.from({ length: poles }, (_, index) => ["l" + (index + 1) + "-in", "l" + (index + 1) + "-out"]);
  const terminals = branches.flatMap(([line, load], index): TerminalDefinition[] => {
    const x = numberedBreakerPoleOffset(poles, index);
    return [
      { id: line, label: String(index * 2 + 1), kind: "power", direction: "bidirectional", position: { x, y: -27, vertical: true } },
      { id: load, label: String(index * 2 + 2), kind: "power", direction: "bidirectional", position: { x, y: 27, vertical: true } },
    ];
  });
  return { branches, terminals };
}
