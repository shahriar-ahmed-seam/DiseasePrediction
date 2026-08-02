import { NextResponse } from "next/server";

import { BackendError, COLD_START_HINT, fetchWithTimeout } from "@/lib/backend";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Lightweight probe the landing page calls on mount to warm the model host and
 * to drive the "service ready / waking up" indicator.
 */
export async function GET() {
  try {
    const res = await fetchWithTimeout("/health", { method: "GET" }, 25_000);

    if (!res.ok) {
      return NextResponse.json(
        { status: "error", detail: `Model service returned ${res.status}.` },
        { status: 502 },
      );
    }

    const body = (await res.json()) as { status?: string; model_present?: boolean };

    if (!body.model_present) {
      return NextResponse.json(
        {
          status: "model_missing",
          detail:
            "The service is running but no trained artifact was found on disk.",
        },
        { status: 503 },
      );
    }

    return NextResponse.json({ status: "ok", model_present: true });
  } catch (err) {
    const backendErr = err instanceof BackendError;
    return NextResponse.json(
      {
        status: "waking",
        detail: backendErr ? err.message : "Model service unreachable.",
        hint: COLD_START_HINT,
      },
      { status: 503 },
    );
  }
}
