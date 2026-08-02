import { Activity, Database, Scale, Server } from "lucide-react";

const STEPS = [
  {
    icon: Database,
    title: "Data & scale",
    body: "303 patients, 13 features from the UCI Cleveland study. This is a small dataset by any standard, which is exactly why the simplest model wins and why the confidence intervals around every metric here are wide.",
  },
  {
    icon: Scale,
    title: "Model selection",
    body: "Logistic regression, random forest, SVM and XGBoost were compared under identical 5-fold cross-validation. Logistic regression came first at 0.902 CV ROC-AUC, ahead of the tree ensembles.",
  },
  {
    icon: Activity,
    title: "Threshold for sensitivity",
    body: "The operating point is 0.30, chosen to push recall to 0.93. In a screening context a false negative sends someone home with undetected disease, while a false positive costs one further test.",
  },
  {
    icon: Server,
    title: "Serving",
    body: "Preprocessing is pickled inside the pipeline, so serving cannot drift from training. FastAPI loads it once into a cached singleton; this site reaches it through its own proxy route.",
  },
];

const MODEL_COMPARISON = [
  { name: "Logistic regression", auc: 0.902, chosen: true },
  { name: "Random forest", auc: 0.899, chosen: false },
  { name: "SVM (RBF)", auc: 0.889, chosen: false },
  { name: "XGBoost", auc: 0.875, chosen: false },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-ink-800/60 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent-400">
          Methodology
        </p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          How the model was built
        </h2>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {STEPS.map((s) => (
            <article key={s.title} className="glass rounded-2xl p-6">
              <s.icon className="size-5 text-accent-400" aria-hidden="true" />
              <h3 className="mt-4 font-semibold text-ink-100">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">{s.body}</p>
            </article>
          ))}
        </div>

        <div className="mt-12 glass rounded-2xl p-6 sm:p-8">
          <h3 className="font-semibold text-ink-100">
            5-fold cross-validated ROC-AUC
          </h3>
          <ul className="mt-6 space-y-4">
            {MODEL_COMPARISON.map((m) => {
              const pct = ((m.auc - 0.85) / 0.06) * 100;
              return (
                <li key={m.name}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span
                      className={
                        m.chosen ? "font-semibold text-ink-100" : "text-ink-300"
                      }
                    >
                      {m.name}
                      {m.chosen ? (
                        <span className="ml-2 rounded bg-accent-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-400">
                          selected
                        </span>
                      ) : null}
                    </span>
                    <span className="font-mono text-ink-300">{m.auc.toFixed(3)}</span>
                  </div>
                  <div
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-850"
                    role="img"
                    aria-label={`${m.name}: ROC-AUC ${m.auc.toFixed(3)}`}
                  >
                    <div
                      className={`h-full rounded-full ${
                        m.chosen ? "bg-accent-500" : "bg-ink-700"
                      }`}
                      style={{ width: `${Math.max(6, Math.min(100, pct))}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 text-xs leading-relaxed text-ink-500">
            A linear model beating three ensembles is the expected result at this
            sample size, not a surprise. With 303 rows and 13 features the
            decision boundary is close to linear and the ensembles mostly find
            noise. Reporting the simple model honestly is more useful than tuning
            a gradient booster until it edges ahead on one split.
          </p>
        </div>
      </div>
    </section>
  );
}
