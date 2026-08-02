/**
 * Server-side helpers for talking to the FastAPI inference service.
 *
 * The browser never calls the model host directly. Everything goes through this
 * app's own /api/* routes, which means:
 *   - no CORS negotiation between vercel.app and the model host,
 *   - the backend URL and any future auth token stay server-side,
 *   - cold starts can be retried and reported in one place.
 */

export const BACKEND_URL = (
  process.env.MODEL_API_URL ?? "http://127.0.0.1:8000"
).replace(/\/$/, "");

/** Free-tier hosts idle down to zero; the first request pays the wake-up cost. */
export const COLD_START_HINT =
  "The inference service is on a free tier and idles down when unused. " +
  "The first request wakes the container and can take up to a minute.";

export class BackendError extends Error {
  status: number;
  coldStart: boolean;

  constructor(message: string, status: number, coldStart = false) {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.coldStart = coldStart;
  }
}

/** fetch() with an AbortController timeout, since fetch has no native timeout. */
export async function fetchWithTimeout(
  path: string,
  init: RequestInit = {},
  timeoutMs = 55_000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    throw new BackendError(
      aborted
        ? "The model service did not respond in time."
        : "Could not reach the model service.",
      aborted ? 504 : 502,
      true,
    );
  } finally {
    clearTimeout(timer);
  }
}
