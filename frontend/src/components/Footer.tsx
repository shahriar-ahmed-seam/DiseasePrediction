import { credits } from "@/lib/images";

const REPO_URL =
  "https://github.com/shahriar-ahmed-seam/DiseasePrediction";

export function Footer() {
  const photographers = credits();

  return (
    <footer className="border-t border-ink-800/60 py-12">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-100">
              CodeAlpha <span className="text-accent-400">/ Cardiac Risk</span>
            </p>
            <p className="mt-2 max-w-md text-sm text-ink-500">
              Built for the CodeAlpha Machine Learning internship by{" "}
              <a
                href="https://github.com/shahriar-ahmed-seam"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink-300 underline decoration-ink-700 underline-offset-2 hover:text-ink-100"
              >
                Shahriar Ahmed Seam
              </a>
              .
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink-300 transition hover:text-ink-100"
            >
              Source code
            </a>
            <a href="#demo" className="text-ink-300 transition hover:text-ink-100">
              Live demo
            </a>
            <a
              href="https://archive.ics.uci.edu/dataset/45/heart+disease"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink-300 transition hover:text-ink-100"
            >
              Dataset (UCI)
            </a>
          </nav>
        </div>

        <div className="mt-10 space-y-3 border-t border-ink-800/60 pt-6 text-xs text-ink-500">
          <p>
            <strong className="text-ink-300">Not a medical device.</strong> This
            model reproduces a 1988 research benchmark on 303 patients from one
            clinic. It has not been clinically validated, cannot diagnose anyone,
            and must not inform a real medical decision. Consult a qualified
            clinician about any health concern.
          </p>
          {photographers.length > 0 ? (
            <p>
              Photography from{" "}
              <a
                href="https://www.pexels.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-ink-700 underline-offset-2 hover:text-ink-300"
              >
                Pexels
              </a>{" "}
              by{" "}
              {photographers.map((p, i) => (
                <span key={p.name}>
                  {i > 0 ? ", " : ""}
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-ink-700 underline-offset-2 hover:text-ink-300"
                  >
                    {p.name}
                  </a>
                </span>
              ))}
              .
            </p>
          ) : null}
          <p>MIT licensed. Model artifacts included in the repository.</p>
        </div>
      </div>
    </footer>
  );
}
