import type { Metadata } from "next";
import { MetricsScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Metrics and assumptions — Aurant Haper Simulator" };

export default function Page() {
  return <MetricsScreen />;
}
