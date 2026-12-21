import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";

const inter = localFont({
  src: [{ path: "./fonts/inter.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-inter",
  display: "swap",
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "system-ui", "sans-serif"],
});

const description =
  "Alethia connects to the ultrasound machine the hospital already owns and helps the doctor who sees the patient first read the image, live.";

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
    images: [{ url: "/onda/og.jpg", width: 1200, height: 630, alt: "The Alethia tablet reading a fetal ultrasound, next to the words: the old ultrasound, reborn with AI" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kainos Medical, the old ultrasound reborn with AI",
    description,
    images: ["/onda/og.jpg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#050c1d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Before first paint, so the hero opens on its first frame. If the page scripts never arrive, everything is shown laid out. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(c){if(!matchMedia('(prefers-reduced-motion:reduce)').matches){c.add('js');setTimeout(function(){if(!c.contains('on'))c.remove('js')},9000)}})(document.documentElement.classList)",
          }}
        />
      </head>
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
