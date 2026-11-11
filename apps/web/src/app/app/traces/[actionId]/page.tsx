import type { Metadata } from "next";
import { archiveParams } from "@/lib/archiveParams";
import { TraceScreen } from "@/components/app/TraceView";

export const metadata: Metadata = { title: "Trace — Aurant Haper Simulator" };

export default function Page() {
  return <TraceScreen />;
}

export function generateStaticParams() {
  return archiveParams("actionId", "tickets");
}
