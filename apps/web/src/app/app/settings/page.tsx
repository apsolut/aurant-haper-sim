import type { Metadata } from "next";
import { SettingsIndex } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Settings — Aurant Haper Simulator" };

export default function Page() {
  return <SettingsIndex />;
}
