import type { Metadata } from "next";
import { JourneyScreen } from "@/components/app/JourneyScreen";
export const metadata: Metadata = { title: "Customer journey — Aurant Haper Simulator" };
export default function Page() { return <JourneyScreen />; }
