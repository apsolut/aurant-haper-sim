import type { Metadata } from "next";
import { ReleaseScreen } from "@/components/app/ReleaseScreen";

export const metadata: Metadata = { title: "Release gate — Aurant Haper Simulator" };

export default function Page() {
  return <ReleaseScreen />;
}
