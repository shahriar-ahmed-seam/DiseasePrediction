/** Response shape returned by `POST /predict` on the FastAPI service. */
export type Prediction = {
  probability: number;
  prediction: 0 | 1;
  prediction_label: string;
  risk_level: "Very Low" | "Low" | "Moderate" | "High";
  threshold: number;
  disclaimer: string;
};

export type Health = {
  status: "ok" | "model_missing";
  model_present: boolean;
  disease: string;
};

/** Lifecycle of the inference backend as far as the browser can tell. */
export type BackendState = "unknown" | "waking" | "ready" | "error";
