import { useState } from "react";
import { copy, languages, type Locale } from "../app/localization";

type Utility = "language" | "settings" | "search" | "help";
function UtilityIcon({ name }: { name: Utility | "user" }) {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === "user" ? <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="9" r="3" /><path d="M5.5 19a6.5 6.5 0 0 1 13 0" /></> : name === "language" ? <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18" /></> : name === "settings" ? <><path d="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3z" /><circle cx="12" cy="12" r="3" /></> : name === "search" ? <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></> : <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 2.5M12 17h.01" /></>}
  </svg>;
}

export function HeaderUtilities({ saved, signedIn, accountOpen, locale, theme, search, grid, onAccount, onDismissAccount, onLocale, onTheme, onSearch, onGrid, onHelp }: {
  saved: boolean; signedIn: boolean; accountOpen: boolean; locale: Locale; theme: string; search: string; grid: boolean;
  onAccount: () => void; onDismissAccount: () => void; onLocale: (value: Locale) => void; onTheme: (value: string) => void; onSearch: (value: string) => void; onGrid: (value: boolean) => void; onHelp: () => void;
}) {
  const t = copy[locale];
  const [panel, setPanel] = useState<Exclude<Utility, "help"> | null>(null);
  return (
    <div className="header-utilities" role="group" aria-label="Account and application menu">
      <span className={`header-saved ${saved ? "saved" : "dirty"}`}>{saved ? t.saved : t.dirty}</span>
      <button type="button" className="utility-icon account-button" title={signedIn ? t.account : t.signin} aria-label={signedIn ? t.account : t.signin} aria-expanded={accountOpen} data-login-status={signedIn ? "signed-in" : "guest"} onClick={() => { setPanel(null); onAccount(); }}><span className="profile-status-icon"><UtilityIcon name="user" /><span className={`login-status-dot ${signedIn ? "signed-in" : "guest"}`} aria-hidden="true" /></span></button>
      {(["language", "settings", "search"] as const).map((utility) => {
        const expanded = panel === utility;
        const label = utility === "language" ? `${t.language}: ${languages[locale]}` : t[utility];
        const open = () => { onDismissAccount(); setPanel(utility); };
        const close = () => setPanel((current) => current === utility ? null : current);
        return <div key={utility} className="header-utility-dropdown"
          onPointerEnter={(event) => { if (event.pointerType === "mouse" && event.buttons === 0) open(); }}
          onPointerLeave={(event) => { if (event.pointerType === "mouse") close(); }}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !expanded) return;
            event.stopPropagation();
            event.currentTarget.querySelector("button")?.focus();
            close();
          }}>
          <button type="button" className="utility-icon" title={label} aria-label={label} aria-expanded={expanded}
            aria-controls={expanded ? `header-utility-${utility}` : undefined}
            onClick={(event) => { if (expanded && (event.detail === 0 || (event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType !== "mouse"))) close(); else open(); }}>
            <UtilityIcon name={utility} />
          </button>
          {expanded && <section id={`header-utility-${utility}`} className="header-utility-panel" aria-label={label}>
            {utility === "language" && <label>{t.language}<select value={locale} onChange={(event) => onLocale(event.target.value as Locale)}>{Object.entries(languages).map(([id, name]) => <option key={id} value={id} lang={id}>{name}</option>)}</select></label>}
            {utility === "settings" && <><label>{t.theme}<select value={theme} onChange={(event) => onTheme(event.target.value)}><option value="dark">{t.dark}</option><option value="light">{t.light}</option></select></label><label className="header-grid-setting"><input type="checkbox" checked={grid} onChange={(event) => onGrid(event.target.checked)} />{t.grid}</label></>}
            {utility === "search" && <><label>{t.searchParts}<input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder={t.searchParts} /></label><button type="button" onClick={() => onSearch("")}>{t.clearSearch}</button></>}
          </section>}
        </div>;
      })}
      <button type="button" className="utility-icon" title={t.help} aria-label={t.help} onClick={() => { setPanel(null); onHelp(); }}><UtilityIcon name="help" /></button>
    </div>
  );
}
