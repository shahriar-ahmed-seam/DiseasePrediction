import { ArrowDown } from "lucide-react";
import Image from "next/image";

import { photo } from "@/lib/images";

import { GithubMark } from "./GithubMark";

const REPO_URL =
  "https://github.com/shahriar-ahmed-seam/DiseasePrediction";

const HEADLINE_STATS = [
  { value: "0.936", label: "ROC-AUC", hint: "held-out test set" },
  { value: "0.929", label: "Sensitivity", hint: "recall on positives" },
  { value: "0.30", label: "Threshold", hint: "tuned, not 0.5" },
  { value: "303", label: "Patients", hint: "UCI Cleveland, 1988" },
];

export function Hero() {
  const hero = photo(0);

  return (
    <header className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        {hero ? (
          <Image
            src={hero.src_large2x}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-25"
            style={{ backgroundColor: hero.avg_color }}
          />
        ) : (
          <div className="size-full bg-[radial-gradient(ellipse_at_top,oklch(0.35_0.1_15),transparent_60%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/85 to-ink-950" />
        <div className="absolute inset-0 grid-fade opacity-40" />
      </div>

      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="text-sm font-semibold tracking-tight text-ink-100">
          CodeAlpha
          <span className="text-accent-400"> / Cardiac Risk</span>
        </span>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-ink-700/60 px-3 py-1.5 text-sm text-ink-300 transition hover:border-ink-500 hover:text-ink-100"
        >
          <GithubMark className="size-4" />
          Source
        </a>
      </nav>

      <div className="mx-auto max-w-6xl px-6 pb-24 pt-16 sm:pb-32 sm:pt-24">
        <p className="inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-accent-500/10 px-3 py-1 text-xs font-medium text-accent-400">
          Decision support, not diagnosis
        </p>

        <h1 className="mt-6 max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
          Heart disease risk, <span className="text-gradient">tuned for recall</span>
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-300">
          A calibrated logistic regression reads thirteen clinical measurements and
          returns a probability of angiographically significant coronary disease. The
          threshold sits at 0.30 rather than 0.5, because in screening a missed case
          costs far more than a false alarm.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <a
            href="#demo"
            className="inline-flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-3.5 font-semibold text-ink-950 transition hover:bg-accent-400"
          >
            Try the live model
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
          <a
            href="#how"
            className="inline-flex items-center gap-2 rounded-xl border border-ink-700/70 px-6 py-3.5 font-semibold text-ink-100 transition hover:border-ink-500"
          >
            How it was built
          </a>
        </div>

        <dl className="mt-16 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
          {HEADLINE_STATS.map((s) => (
            <div key={s.label}>
              <dd className="font-mono text-2xl font-semibold text-ink-100 sm:text-3xl">
                {s.value}
              </dd>
              <dt className="mt-1 text-sm font-medium text-ink-300">{s.label}</dt>
              <p className="text-xs text-ink-500">{s.hint}</p>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
