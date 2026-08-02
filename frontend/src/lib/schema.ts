/**
 * Human-readable schema for the UCI Cleveland heart-disease feature set.
 *
 * The model consumes bare integers for the categorical fields (`cp: 3`,
 * `thal: 2`). Those are meaningless in a UI, so each level carries the clinical
 * label from the original codebook. Values must stay numerically identical to
 * what the pipeline saw at fit time.
 */

export type NumericField = {
  name: string;
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  default: number;
  unit?: string;
};

export type CategoricalField = {
  name: string;
  label: string;
  hint: string;
  default: number;
  options: { value: number; label: string }[];
};

export const NUMERIC_FIELDS: NumericField[] = [
  {
    name: "age",
    label: "Age",
    hint: "Patient age in years.",
    min: 20,
    max: 90,
    step: 1,
    default: 54,
    unit: "years",
  },
  {
    name: "trestbps",
    label: "Resting blood pressure",
    hint: "Systolic pressure on admission.",
    min: 80,
    max: 220,
    step: 1,
    default: 130,
    unit: "mm Hg",
  },
  {
    name: "chol",
    label: "Serum cholesterol",
    hint: "Total cholesterol.",
    min: 100,
    max: 600,
    step: 1,
    default: 246,
    unit: "mg/dl",
  },
  {
    name: "thalach",
    label: "Max heart rate achieved",
    hint: "Peak rate during the exercise stress test. One of the strongest signals here.",
    min: 60,
    max: 220,
    step: 1,
    default: 150,
    unit: "bpm",
  },
  {
    name: "oldpeak",
    label: "ST depression (oldpeak)",
    hint: "Exercise-induced ST depression relative to rest. Higher suggests ischaemia.",
    min: 0,
    max: 6.5,
    step: 0.1,
    default: 1.0,
    unit: "mm",
  },
];

export const CATEGORICAL_FIELDS: CategoricalField[] = [
  {
    name: "sex",
    label: "Sex",
    hint: "Recorded as a binary variable in the 1988 dataset.",
    default: 1,
    options: [
      { value: 1, label: "Male" },
      { value: 0, label: "Female" },
    ],
  },
  {
    name: "cp",
    label: "Chest pain type",
    hint: "Counter-intuitively, asymptomatic presentation carries the highest risk here.",
    default: 0,
    options: [
      { value: 0, label: "Typical angina" },
      { value: 1, label: "Atypical angina" },
      { value: 2, label: "Non-anginal pain" },
      { value: 3, label: "Asymptomatic" },
    ],
  },
  {
    name: "fbs",
    label: "Fasting blood sugar > 120 mg/dl",
    hint: "Proxy for diabetic status.",
    default: 0,
    options: [
      { value: 0, label: "No" },
      { value: 1, label: "Yes" },
    ],
  },
  {
    name: "restecg",
    label: "Resting ECG",
    hint: "Electrocardiographic findings at rest.",
    default: 1,
    options: [
      { value: 0, label: "Normal" },
      { value: 1, label: "ST-T wave abnormality" },
      { value: 2, label: "Left ventricular hypertrophy" },
    ],
  },
  {
    name: "exang",
    label: "Exercise-induced angina",
    hint: "Chest pain brought on by the stress test.",
    default: 0,
    options: [
      { value: 0, label: "No" },
      { value: 1, label: "Yes" },
    ],
  },
  {
    name: "slope",
    label: "ST segment slope",
    hint: "Slope of the peak exercise ST segment.",
    default: 1,
    options: [
      { value: 0, label: "Upsloping" },
      { value: 1, label: "Flat" },
      { value: 2, label: "Downsloping" },
    ],
  },
  {
    name: "ca",
    label: "Major vessels coloured",
    hint: "Vessels with significant narrowing on fluoroscopy (0-4).",
    default: 0,
    options: [
      { value: 0, label: "0 vessels" },
      { value: 1, label: "1 vessel" },
      { value: 2, label: "2 vessels" },
      { value: 3, label: "3 vessels" },
      { value: 4, label: "4 vessels" },
    ],
  },
  {
    name: "thal",
    label: "Thalassemia / perfusion scan",
    hint: "Thallium stress-test result.",
    default: 2,
    options: [
      { value: 0, label: "Unknown" },
      { value: 1, label: "Normal" },
      { value: 2, label: "Fixed defect" },
      { value: 3, label: "Reversible defect" },
    ],
  },
];

export function defaultPatient(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of NUMERIC_FIELDS) out[f.name] = f.default;
  for (const f of CATEGORICAL_FIELDS) out[f.name] = f.default;
  return out;
}

/** Illustrative profiles so a visitor sees a result without filling 13 fields. */
export const PRESETS: {
  id: string;
  label: string;
  blurb: string;
  patch: Record<string, number>;
}[] = [
  {
    id: "low",
    label: "Reassuring profile",
    blurb: "Good exercise tolerance, no ischaemia",
    patch: {
      age: 41,
      sex: 0,
      cp: 1,
      trestbps: 118,
      chol: 190,
      fbs: 0,
      restecg: 0,
      thalach: 178,
      exang: 0,
      oldpeak: 0,
      slope: 0,
      ca: 0,
      thal: 1,
    },
  },
  {
    id: "borderline",
    label: "Borderline",
    blurb: "Mixed signals, near the decision threshold",
    patch: {
      age: 56,
      sex: 1,
      cp: 2,
      trestbps: 138,
      chol: 250,
      fbs: 0,
      restecg: 1,
      thalach: 142,
      exang: 0,
      oldpeak: 1.2,
      slope: 1,
      ca: 0,
      thal: 2,
    },
  },
  {
    id: "high",
    label: "Concerning profile",
    blurb: "Asymptomatic, poor tolerance, vessel involvement",
    patch: {
      age: 65,
      sex: 1,
      cp: 3,
      trestbps: 160,
      chol: 300,
      fbs: 1,
      restecg: 2,
      thalach: 108,
      exang: 1,
      oldpeak: 3.2,
      slope: 2,
      ca: 3,
      thal: 3,
    },
  },
];
