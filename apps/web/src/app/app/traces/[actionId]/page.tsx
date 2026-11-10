import type { Metadata } from "next";
import { TraceScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Trace — Aurant Haper Simulator" };

export default function Page() {
  return <TraceScreen />;
}
