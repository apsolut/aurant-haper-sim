import type { Metadata } from "next";
import { SettingsAppearance } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Settings — Aurant Haper Simulator" };

export default function Page() {
  return <SettingsAppearance />;
}
