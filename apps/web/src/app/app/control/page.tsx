import type { Metadata } from "next";
import { ControlScreen } from "@/components/app/ControlScreen";
export const metadata: Metadata = { title: "Agent control plane — Aurant Haper Simulator" };
export default function Page() { return <ControlScreen />; }
