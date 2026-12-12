import { useEffect, useState } from "react";
import { App } from "./App";
import { copy, languages, localeStorageKey, readLocale, type Locale } from "./localization";
import "./studioEntry.css";

const inStudio = () => /^(#studio|#lab|#cad)$/i.test(window.location.hash);

export function StudioEntry() {
  const [locale, setLocale] = useState(readLocale);
  const t = copy[locale];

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

  return <>
    <div className="studio-overview" hidden={studio}>
      <div className="studio-product-controls"><span>ADIGUNELECTROCAD · HB ELEKTRONIKER</span><select aria-label={t.language} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
          {Object.entries(languages).map(([id, name]) => <option key={id} value={id} lang={id}>{name}</option>)}
        </select></div>
      <main>
        <section className="studio-hero">
          <div className="studio-copy">
            <h1>{t.hero}<br /><span>{t.response}</span></h1>
            <p>{t.intro}</p>
            <a className="studio-launch" href="#studio">{t.launch} <span aria-hidden="true">→</span></a>
          </div>
          <figure className="studio-native-preview">
            <a href="#studio" aria-label={t.launch}><img src="/assets/studio-native-example.jpg" alt={`AdigunElectroCAD Studio — ${t.example}`} width="1600" height="1000" /></a>
            <figcaption>AdigunElectroCAD Studio · <a href="#studio">{t.launch} →</a></figcaption>
          </figure>
        </section>
        <details className="studio-guide-disclosure"><summary>{t.help} · {t.draw} · {t.runTitle}</summary><section className="studio-guide" aria-label={t.simulator}>
          <article><h2>{t.draw}</h2><p>{t.drawText}</p><a href="#studio">{t.launch} →</a></article>
          <article><h2>{t.runTitle}</h2><p>{t.runText}</p><a href="#studio">{t.launch} →</a></article>
          <article><h2>{t.example}</h2><p>{t.exampleText}</p><a href="#studio">{t.launch} →</a></article>
        </section></details>
      </main>
    </div>
    {started && <div className="studio-viewport" hidden={!studio}>
      <a className="studio-back" href="#">← {t.overview}</a>
      <App locale={locale} onLocale={setLocale} />
    </div>}
  </>;
}
