import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono-loaded",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans-loaded",
});

export const metadata: Metadata = {
  title: "Aurant Haper Simulator — Prove the agent can survive a Bavarian Monday",
  description:
    "A fictional Heizungsbauer in Weidenbruck am See runs around the clock so you can grade a lead-qualifier agent before it sits in a real inbox. All data is simulated.",
  applicationName: "Aurant Haper Simulator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${plexMono.variable} ${plexSans.variable}`}>
      <body
        className={GeistSans.className}
        style={
          {
            "--font-geist": "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
            "--font-mono": "var(--font-plex-mono-loaded), 'IBM Plex Mono', ui-monospace, monospace",
            "--font-plex-sans": "var(--font-plex-sans-loaded), 'IBM Plex Sans', ui-sans-serif, system-ui, sans-serif",
          } as React.CSSProperties
        }
      >
        {children}
      </body>
    </html>
  );
}
