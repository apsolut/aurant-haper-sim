import type { Metadata } from "next";
import { AttackScreen } from "@/components/app/AttackScreen";

export const metadata: Metadata = { title: "Attack mode — Aurant Haper Simulator" };

export default function Page() {
  return <AttackScreen />;
}
