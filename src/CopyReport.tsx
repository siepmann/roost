import { useState } from "react";
import { tr } from "./i18n";

/** Copies a shareable device report (no identifiers) for GitHub issues. */
export function CopyReport({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="copy-report">
      <button
        className="chip"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setDone(true);
          window.setTimeout(() => setDone(false), 2000);
        }}
      >
        {done ? tr("report.copied") : tr("report.copy")}
      </button>
      <span className="muted small"> {tr("report.hint")}</span>
    </div>
  );
}
