import { NextResponse } from "next/server";

import { CATEGORICAL_FIELDS, NUMERIC_FIELDS } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";

/**
 * Explains a risk score in plain language using DeepSeek.
 *
 * This is the highest-risk surface in the project: it is a medical context, so
 * the system prompt forbids diagnosis, prognosis and clinical advice outright.
 * The model may only describe which recorded measurements moved a statistical
 * risk score, and must repeat that this is not a diagnosis.
 */
const SYSTEM_PROMPT = `You explain the output of a statistical risk model to a general audience.

Context: a calibrated logistic regression trained on the UCI Cleveland heart
disease dataset (303 patients, 13 clinical features, collected 1988). It outputs
a probability that a patient has angiographically significant coronary disease.

Absolute rules:
- This is NOT a diagnosis and NOT medical advice. Say so plainly.
- Never tell the user what to do about their health, what treatment to seek, or
  whether they should be worried. Do not suggest tests or lifestyle changes.
- Only describe which of the supplied measurements the model statistically
  associates with higher or lower risk, and why that association exists in this
  dataset.
- Never invent numbers you were not given.
- Direct any real concern to a qualified clinician, once, briefly.
- 3 short paragraphs maximum. No headings, no bullet lists, no markdown.`;

function describePatient(patient: Record<string, unknown>): string {
  const lines: string[] = [];
  for (const f of NUMERIC_FIELDS) {
    const v = patient[f.name];
    if (v !== undefined) lines.push(`${f.label}: ${v}${f.unit ? ` ${f.unit}` : ""}`);
  }
  for (const f of CATEGORICAL_FIELDS) {
    const code = patient[f.name];
    const opt = f.options.find((o) => o.value === Number(code));
    if (opt) lines.push(`${f.label}: ${opt.label}`);
  }
  return lines.join("\n");
}

export async function POST(request: Request) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI explanations are not configured. Set DEEPSEEK_API_KEY to enable them.",
      },
      { status: 501 },
    );
  }

  let body: {
    patient?: Record<string, unknown>;
    prediction?: Record<string, unknown>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body was not valid JSON." }, { status: 400 });
  }

  const { patient, prediction } = body;
  if (!patient || !prediction) {
    return NextResponse.json(
      { error: "Both `patient` and `prediction` are required." },
      { status: 422 },
    );
  }

  const userPrompt = [
    "Recorded measurements:",
    describePatient(patient),
    "",
    "Model output:",
    `Probability of significant coronary disease: ${prediction.probability}`,
    `Risk level: ${prediction.risk_level}`,
    `Classification at the sensitivity-tuned threshold (${prediction.threshold}): ${prediction.prediction_label}`,
    "",
    "Explain which measurements drove this score.",
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 40_000);

  try {
    const res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.2,
        max_tokens: 420,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `The explanation service returned ${res.status}.` },
        { status: 502 },
      );
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();

    if (!text) {
      return NextResponse.json(
        { error: "The explanation service returned an empty response." },
        { status: 502 },
      );
    }

    return NextResponse.json({ explanation: text, model: "deepseek-chat" });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: aborted
          ? "The explanation request timed out."
          : "Could not reach the explanation service.",
      },
      { status: 504 },
    );
  } finally {
    clearTimeout(timer);
  }
}
