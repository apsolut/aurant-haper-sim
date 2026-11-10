import type { Metadata } from "next";
import { StaffScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Staff — Aurant Haper Simulator" };

export default function Page() {
  return <StaffScreen />;
}
