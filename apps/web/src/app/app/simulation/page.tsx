import type { Metadata } from "next";
import { SimulationScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Simulation — Aurant Haper Simulator" };

export default function Page() {
  return <SimulationScreen />;
}
