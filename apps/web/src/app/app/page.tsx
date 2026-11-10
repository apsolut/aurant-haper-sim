import type { Metadata } from "next";
import { Dashboard } from "@/components/app/Dashboard";

export const metadata: Metadata = { title: "Dashboard — Aurant Haper Simulator" };

export default function Page() {
  return <Dashboard />;
}
