import { NextResponse } from "next/server";

import { BackendError, COLD_START_HINT, fetchWithTimeout } from "@/lib/backend";
import { CATEGORICAL_FIELDS, NUMERIC_FIELDS } from "@/lib/schema";

export const dynamic = "force-dynamic";
/** Generous, because a cold container can take most of a minute to answer. */
export const maxDuration = 60;

function validate(
  payload: unknown,
): { ok: true; value: Record<string, number> } | { ok: false; error: string } {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const input = payload as Record<string, unknown>;
  const clean: Record<string, number> = {};

  for (const f of NUMERIC_FIELDS) {
    const raw = input[f.name];
    const num = typeof raw === "string" ? Number(raw) : raw;
    if (typeof num !== "number" || !Number.isFinite(num)) {
      return { ok: false, error: `"${f.label}" must be a number.` };
    }
    if (num < f.min || num > f.max) {
      return {
        ok: false,
        error: `"${f.label}" must be between ${f.min} and ${f.max}${f.unit ? ` ${f.unit}` : ""}.`,
      };
    }
    clean[f.name] = num;
  }

  for (const f of CATEGORICAL_FIELDS) {
    const raw = input[f.name];
    const num = typeof raw === "string" ? Number(raw) : raw;
    if (typeof num !== "number" || !Number.isInteger(num)) {
      return { ok: false, error: `"${f.label}" must be an integer code.` };
    }
    if (!f.options.some((o) => o.value === num)) {
      return { ok: false, error: `${num} is not a valid value for "${f.label}".` };
    }
    clean[f.name] = num;
  }

  return { ok: true, value: clean };
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Body was not valid JSON." }, { status: 400 });
  }

  const parsed = validate(payload);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 422 });
  }

  try {
    const res = await fetchWithTimeout(
      "/predict",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.value),
      },
      58_000,
    );

    const text = await res.text();

    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            res.status === 503
              ? "The model artifact is not loaded on the inference service."
              : "The model service rejected the request.",
          detail: text.slice(0, 400),
        },
        { status: res.status === 503 ? 503 : 502 },
      );
    }

    return new NextResponse(text, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    if (err instanceof BackendError) {
      return NextResponse.json(
        { error: err.message, hint: COLD_START_HINT, coldStart: err.coldStart },
        { status: err.status },
      );
    }
    return NextResponse.json({ error: "Unexpected proxy failure." }, { status: 500 });
  }
}
