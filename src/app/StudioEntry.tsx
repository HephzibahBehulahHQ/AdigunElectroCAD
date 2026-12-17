import { useInterfaceTheme } from "./useInterfaceTheme";
import { useEffect, useState } from "react";
import { App } from "./App";
import { CinematicLanding } from "./CinematicLanding";
import { NativeStudioPreview } from "./NativeStudioPreview";
import { copy, languages, localeStorageKey, readLocale, type Locale } from "./localization";
import "./studioEntry.css";

const inStudio = () => /^(#studio|#lab|#cad)$/i.test(window.location.hash);

export function StudioEntry() {
  const [locale, setLocale] = useState(readLocale);
  const t = copy[locale];
  const [theme, setTheme] = useInterfaceTheme();

  useEffect(() => {
    document.documentElement.lang = locale;
    try { localStorage.setItem(localeStorageKey, locale); } catch { /* Storage can be unavailable. */ }
  }, [locale]);

  const [studio, setStudio] = useState(inStudio);
  const [started, setStarted] = useState(inStudio);

  useEffect(() => {
    const sync = () => {
      const next = inStudio();
      setStudio(next);
      if (next) setStarted(true);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const cinematic = new URLSearchParams(location.search).get("cinema") !== "0";
  return <>
    {cinematic && <CinematicLanding locale={locale} onLocale={setLocale} theme={theme} onTheme={() => setTheme(theme === "dark" ? "light" : "dark")} active={!studio} />}
    {!cinematic && <div className="studio-overview" hidden={studio}>
      <div className="studio-product-controls"><span>ADIGUNELECTROCAD · HB ELEKTRONIKER</span><select aria-label={t.language} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
          {Object.entries(languages).map(([id, name]) => <option key={id} value={id} lang={id}>{name}</option>)}
        </select><button className="studio-theme-toggle" type="button" aria-label={t.theme + ": " + (theme === "dark" ? t.light : t.dark)} title={t.theme} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "☀" : "☾"}</button></div>
      <main>
        <section className="studio-hero">
          <div className="studio-copy">
            <h1>{t.hero}<br />{" "}<span>{t.response}</span></h1>
            <p>{t.intro}</p>
            <a className="studio-launch" href="#studio">{t.launch} <span aria-hidden="true">→</span></a>
          </div>
          <NativeStudioPreview locale={locale} active={!studio && !cinematic} />
        </section>
        <details className="studio-guide-disclosure"><summary>{t.help} · {t.draw} · {t.runTitle}</summary><section className="studio-guide" aria-label={t.simulator}>
          <article><h2>{t.draw}</h2><p>{t.drawText}</p><a href="#studio">{t.launch} →</a></article>
          <article><h2>{t.runTitle}</h2><p>{t.runText}</p><a href="#studio">{t.launch} →</a></article>
          <article><h2>{t.example}</h2><p>{t.exampleText}</p><a href="#studio">{t.launch} →</a></article>
        </section></details>
      </main>
    </div>}
    {started && <div className="studio-viewport" hidden={!studio}>
      <a className="studio-back" href="#">← {t.overview}</a>
      <App locale={locale} onLocale={setLocale} />
    </div>}
  </>;
}
