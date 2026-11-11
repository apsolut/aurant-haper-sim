import type { Metadata } from "next";
import { InstallForm } from "@/components/marketing/InstallForm";
import { installConfig } from "@aurant-haper/sim";

export const metadata: Metadata = {
  title: "AI Agent Install — Aurant Haper Simulator",
  description: "Talk to Alek (Aleksandar Perisic, apsolut) about installing and evaluating operators after they survive this fictional firm.",
};

export default function Page() {
  return <InstallForm install={installConfig()} />;
}
