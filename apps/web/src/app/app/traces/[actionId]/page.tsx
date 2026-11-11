import type { Metadata } from "next";
import { TraceScreen } from "@/components/app/TraceView";

export const metadata: Metadata = { title: "Trace — Aurant Haper Simulator" };

export default function Page() {
  return <TraceScreen />;
}
