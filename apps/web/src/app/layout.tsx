import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./globals.css";
import { ArchiveBanner } from "@/components/ArchiveBanner";

export const metadata: Metadata = {
  title: "Aurant Haper Simulator — Prove the agent can survive a Bavarian Monday",
  description:
    "A fictional Heizungsbauer in Weidenbruck am See runs around the clock so you can grade a lead-qualifier agent before it sits in a real inbox. All data is simulated.",
  applicationName: "Aurant Haper Simulator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body
        className={GeistSans.className}
        style={
          {
            "--font-geist": "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
            "--font-mono": "'IBM Plex Mono', ui-monospace, monospace",
            "--font-plex-sans": "'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif",
          } as React.CSSProperties
        }
      >
        <ArchiveBanner />
        {children}
      </body>
    </html>
  );
}
