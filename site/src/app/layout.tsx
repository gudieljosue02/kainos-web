import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";

const fraunces = localFont({
  src: [
    { path: "./fonts/fraunces-normal.woff2", weight: "300 700", style: "normal" },
    { path: "./fonts/fraunces-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-fraunces",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const karla = localFont({
  src: [{ path: "./fonts/karla-normal.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-karla",
  display: "swap",
  fallback: ["Segoe UI", "system-ui", "sans-serif"],
});

const description =
  "Alethia turns the ultrasound machines hospitals already own into real-time AI diagnostic assistants, built for the doctor who sees the patient first.";

export const metadata: Metadata = {
  metadataBase: new URL("https://kainosmedical.com"),
  title: {
    default: "Kainos Medical, the old ultrasound reborn with AI",
    template: "%s, Kainos Medical",
  },
  description,
  applicationName: "Kainos Medical",
  keywords: ["medical AI", "ultrasound AI", "point-of-care ultrasound", "POCUS", "Alethia", "Kainos Medical", "emergency medicine", "global health"],
  openGraph: {
    type: "website",
    title: "Kainos Medical, the old ultrasound reborn with AI",
    description,
    siteName: "Kainos Medical",
    locale: "en_US",
    images: [{ url: "/hero/hoy-en.webp", width: 2000, height: 1125, alt: "The Alethia tablet with Kainos AI activated next to an older cart ultrasound" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kainos Medical, the old ultrasound reborn with AI",
    description,
    images: ["/hero/hoy-en.webp"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#03060c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${karla.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks scripting as available before first paint so the hero opens on its first frame. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
