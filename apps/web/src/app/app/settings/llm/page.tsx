import type { Metadata } from "next";
import { SettingsLlm } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Settings — Aurant Haper Simulator" };

export default function Page() {
  return <SettingsLlm />;
}
