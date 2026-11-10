import type { Metadata } from "next";
import { company } from "@aurant-haper/sim";
import { WorldShell } from "@/components/shells/WorldShell";

const name = company().name;

export const metadata: Metadata = {
  title: `${name} — Heizung & Sanitär in Weidenbruck am See`,
  description: "Fiktiver Meisterbetrieb. Alle Daten simuliert.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <WorldShell companyName={name}>{children}</WorldShell>;
}
