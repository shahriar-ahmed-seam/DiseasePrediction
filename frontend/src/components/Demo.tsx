"use client";

import { Loader2, ShieldAlert, Sparkles, Stethoscope, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  CATEGORICAL_FIELDS,
  NUMERIC_FIELDS,
  PRESETS,
  defaultPatient,
} from "@/lib/schema";
import type { BackendState, Prediction } from "@/lib/types";

import { RiskDial } from "./RiskDial";
import { StatusPill } from "./StatusPill";

type Patient = Record<string, number>;

export function Demo() {
  const [patient, setPatient] = useState<Patient>(defaultPatient);
  const [backend, setBackend] = useState<BackendState>("unknown");
  const [pending, setPending] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<Prediction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [explanation, setExplanation] = useState<string | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Warm the container on arrival so the form submit is usually instant.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (cancelled) return;
        setBackend(res.ok ? "ready" : res.status === 503 ? "waking" : "error");
        if (!res.ok) {
          for (let i = 0; i < 12 && !cancelled; i++) {
            await new Promise((r) => setTimeout(r, 5000));
            const retry = await fetch("/api/health", { cache: "no-store" });
            if (cancelled) return;
            if (retry.ok) {
              setBackend("ready");
              return;
            }
          }
          if (!cancelled) setBackend("error");
        }
      } catch {
        if (!cancelled) setBackend("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const set = useCallback((name: string, value: number) => {
    setPatient((prev) => ({ ...prev, [name]: value }));
  }, []);

  const applyPreset = useCallback((patch: Patient) => {
    setPatient((prev) => ({ ...prev, ...patch }));
    setResult(null);
    setExplanation(null);
    setError(null);
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setResult(null);
    setExplanation(null);
    setExplainError(null);
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);

    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patient),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "The prediction failed.");
        setBackend(res.status === 504 || res.status === 502 ? "waking" : "error");
        return;
      }
      setResult(body as Prediction);
      setBackend("ready");
    } catch {
      setError("Network error - could not reach the prediction endpoint.");
      setBackend("error");
    } finally {
      if (timerRef.current) clearInterval(timerRef.current);
      setPending(false);
    }
  }

  async function explain() {
    if (!result) return;
    setExplaining(true);
    setExplainError(null);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient, prediction: result }),
      });
      const body = await res.json();
      if (!res.ok) {
        setExplainError(body.error ?? "Could not generate an explanation.");
        return;
      }
      setExplanation(body.explanation);
    } catch {
      setExplainError("Network error while requesting the explanation.");
    } finally {
      setExplaining(false);
    }
  }

  return (
    <section id="demo" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-6">
        {/* The disclaimer leads, before anyone can enter data. */}
        <div className="mb-10 flex gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-5">
          <ShieldAlert
            className="mt-0.5 size-5 shrink-0 text-amber-300"
            aria-hidden="true"
          />
          <p className="text-sm leading-relaxed text-amber-100/80">
            <strong className="text-amber-200">
              This is not a diagnostic tool.
            </strong>{" "}
            It reproduces a 1988 research benchmark on 303 patients from a single
            Cleveland clinic. It cannot diagnose anyone, it has never been
            clinically validated, and it must not inform a real medical decision.
            Speak to a qualified clinician about any actual concern.
          </p>
        </div>

        <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-accent-400">
              Live inference
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Score a patient record
            </h2>
            <p className="mt-3 max-w-xl text-ink-300">
              Thirteen clinical measurements, the same features the pipeline was
              fitted on. Submitting calls the deployed FastAPI service.
            </p>
          </div>
          <StatusPill state={backend} />
        </header>

        <div className="mb-8">
          <p className="mb-3 text-sm font-medium text-ink-300">
            Start from an example profile
          </p>
          <div className="flex flex-wrap gap-3">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.patch)}
                className="group rounded-xl border border-ink-700/60 bg-ink-900/60 px-4 py-3 text-left transition hover:border-accent-500/60 hover:bg-ink-850"
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-ink-100">
                  <Stethoscope
                    className="size-4 text-accent-400"
                    aria-hidden="true"
                  />
                  {p.label}
                </span>
                <span className="mt-0.5 block text-xs text-ink-500">{p.blurb}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
          <form onSubmit={submit} className="glass rounded-2xl p-6 sm:p-8">
            <fieldset disabled={pending} className="space-y-7">
              <legend className="sr-only">Clinical measurements</legend>

              <div className="grid gap-5 sm:grid-cols-2">
                {NUMERIC_FIELDS.map((f) => (
                  <div key={f.name}>
                    <label
                      htmlFor={f.name}
                      className="flex items-baseline justify-between text-sm font-medium text-ink-100"
                    >
                      <span>{f.label}</span>
                      <span className="font-mono text-xs text-accent-400">
                        {patient[f.name]}
                        {f.unit ? ` ${f.unit}` : ""}
                      </span>
                    </label>
                    <input
                      id={f.name}
                      name={f.name}
                      type="range"
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={patient[f.name]}
                      onChange={(e) => set(f.name, Number(e.target.value))}
                      aria-describedby={`${f.name}-hint`}
                      className="mt-2 w-full"
                    />
                    <p id={`${f.name}-hint`} className="mt-1 text-xs text-ink-500">
                      {f.hint}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {CATEGORICAL_FIELDS.map((f) => (
                  <div key={f.name}>
                    <label
                      htmlFor={f.name}
                      className="block text-sm font-medium text-ink-100"
                    >
                      {f.label}
                    </label>
                    <select
                      id={f.name}
                      name={f.name}
                      value={patient[f.name]}
                      onChange={(e) => set(f.name, Number(e.target.value))}
                      aria-describedby={`${f.name}-hint`}
                      className="mt-2 w-full rounded-lg border border-ink-700/70 bg-ink-950 px-3 py-2.5 text-sm text-ink-100 transition hover:border-ink-500 focus:border-accent-500"
                    >
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <p id={`${f.name}-hint`} className="mt-1 text-xs text-ink-500">
                      {f.hint}
                    </p>
                  </div>
                ))}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={pending}
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent-500 px-6 py-3.5 font-semibold text-ink-950 transition hover:bg-accent-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Scoring{elapsed > 2 ? ` - ${elapsed}s` : ""}
                </>
              ) : (
                "Estimate risk"
              )}
            </button>

            {pending && elapsed > 6 ? (
              <p className="mt-3 text-center text-xs text-amber-300">
                Still waiting - the free-tier container is starting from cold.
              </p>
            ) : null}
          </form>

          <div className="space-y-6">
            {error ? (
              <div
                role="alert"
                className="flex gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5"
              >
                <TriangleAlert
                  className="mt-0.5 size-5 shrink-0 text-rose-400"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-rose-200">Prediction failed</p>
                  <p className="mt-1 text-sm text-rose-200/80">{error}</p>
                </div>
              </div>
            ) : null}

            {result ? (
              <div className="animate-rise glass rounded-2xl p-6 sm:p-8">
                <RiskDial
                  probability={result.probability}
                  level={result.risk_level}
                  threshold={result.threshold}
                />

                <div className="mt-6 rounded-xl border border-ink-700/60 bg-ink-950/60 px-4 py-3 text-center">
                  <p className="font-semibold text-ink-100">
                    {result.prediction_label}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    at the {(result.threshold * 100).toFixed(0)}% sensitivity-tuned
                    threshold
                  </p>
                </div>

                <p className="mt-5 border-t border-ink-700/50 pt-4 text-xs leading-relaxed text-ink-500">
                  The threshold is {(result.threshold * 100).toFixed(0)}%, not 50%.
                  In screening, a missed case costs far more than a false alarm, so
                  the operating point is deliberately shifted to favour recall
                  (sensitivity 0.93) at the expense of more false positives.
                </p>

                <div className="mt-6 border-t border-ink-700/50 pt-5">
                  {explanation ? (
                    <div className="animate-rise">
                      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-100">
                        <Sparkles
                          className="size-4 text-accent-400"
                          aria-hidden="true"
                        />
                        What drove this score
                      </p>
                      <div className="space-y-3 text-sm leading-relaxed text-ink-300">
                        {explanation.split(/\n{2,}/).map((para, i) => (
                          <p key={i}>{para}</p>
                        ))}
                      </div>
                      <p className="mt-3 text-[11px] text-ink-500">
                        Generated by DeepSeek from the inputs and the model output.
                        Not a diagnosis and not medical advice.
                      </p>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={explain}
                        disabled={explaining}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-accent-500/50 px-4 py-3 text-sm font-semibold text-accent-400 transition hover:bg-accent-500/10 disabled:opacity-60"
                      >
                        {explaining ? (
                          <>
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                            Writing explanation
                          </>
                        ) : (
                          <>
                            <Sparkles className="size-4" aria-hidden="true" />
                            Explain this score
                          </>
                        )}
                      </button>
                      {explainError ? (
                        <p role="alert" className="mt-2 text-xs text-rose-300">
                          {explainError}
                        </p>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            ) : !error ? (
              <div className="rounded-2xl border border-dashed border-ink-700/60 p-8 text-center">
                <p className="text-sm text-ink-500">
                  Pick a profile or adjust the measurements, then estimate risk to
                  see the calibrated probability and the classification.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
