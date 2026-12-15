import { ISSUES_URL, REPO_URL, openExternal } from "./external";
import { tr } from "./i18n";
import "./detail.css";

/** Who made the app, that LG has nothing to do with it, and where to find the project. Opened from Settings. */
export function About({ onBack }: { onBack: () => void }) {
  return (
    <div className="detail">
      <header className="d-header">
        <button className="icon-btn" onClick={onBack} aria-label={tr("common.back")}>
          ←
        </button>
        <h1>{tr("about.title")}</h1>
      </header>

      <section className="card">
        <div className="about-name">Roost</div>
        <div className="muted small">{tr("about.version", { version: __APP_VERSION__ })}</div>
        <p className="small" style={{ margin: "0.8rem 0 0" }}>
          {tr("about.tagline")}
        </p>
      </section>

      <section className="card">
        <div className="card-title">{tr("about.notAffiliated")}</div>
        <p className="small" style={{ margin: 0 }}>
          {tr("about.disclaimer")}
        </p>
      </section>

      <section className="card">
        <div className="card-title">{tr("about.howItWorks")}</div>
        <p className="small" style={{ margin: "0 0 0.6rem" }}>
          {tr("about.privacy")}
        </p>
        <p className="small muted" style={{ margin: 0 }}>
          {tr("about.personalUse")}
        </p>
      </section>

      <section className="card">
        <div className="card-title">{tr("about.project")}</div>
        <div className="about-links">
          <button className="chip" onClick={() => openExternal(REPO_URL)}>
            {tr("about.github")}
          </button>
          <button className="chip" onClick={() => openExternal(ISSUES_URL)}>
            {tr("about.issues")}
          </button>
        </div>
        <p className="small muted" style={{ margin: "0.8rem 0 0" }}>
          {tr("about.license")}
        </p>
      </section>
    </div>
  );
}
