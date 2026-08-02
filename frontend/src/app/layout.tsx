import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const title = "Heart Disease Risk Prediction - CodeAlpha ML";
const description =
  "A calibrated logistic-regression model scoring heart-disease risk from 13 clinical measurements, tuned for sensitivity. Decision support only, not a medical diagnosis.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "CodeAlpha Cardiac Risk",
  authors: [{ name: "Shahriar Ahmed Seam" }],
  keywords: [
    "heart disease",
    "clinical risk",
    "logistic regression",
    "sensitivity",
    "ROC-AUC",
  ],
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0b0d12",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-dvh antialiased">
        <a
          href="#demo"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent-500 focus:px-4 focus:py-2 focus:font-semibold focus:text-ink-950"
        >
          Skip to the live demo
        </a>
        {children}
      </body>
    </html>
  );
}
