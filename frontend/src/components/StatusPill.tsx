"use client";

import type { BackendState } from "@/lib/types";

const COPY: Record<BackendState, { label: string; dot: string; title: string }> = {
  unknown: {
    label: "Checking model service",
    dot: "bg-ink-500",
    title: "Contacting the inference service.",
  },
  waking: {
    label: "Model service waking up",
    dot: "bg-amber-400 animate-pulse-soft",
    title:
      "The service idles down on the free tier. The first request wakes it and can take up to a minute.",
  },
  ready: {
    label: "Model service ready",
    dot: "bg-accent-400",
    title: "The model is loaded and answering requests.",
  },
  error: {
    label: "Model service unreachable",
    dot: "bg-rose-500",
    title: "The inference service could not be reached.",
  },
};

export function StatusPill({ state }: { state: BackendState }) {
  const { label, dot, title } = COPY[state];
  return (
    <span
      title={title}
      className="inline-flex items-center gap-2 rounded-full border border-ink-700/60 bg-ink-900/70 px-3 py-1.5 text-xs font-medium text-ink-300"
    >
      <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />
      <span role="status" aria-live="polite">
        {label}
      </span>
    </span>
  );
}
