import type { Metadata } from "next";
import { ScenariosScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Scenarios — Aurant Haper Simulator" };

export default function Page() {
  return <ScenariosScreen />;
}
