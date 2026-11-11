import type { Metadata } from "next";
import { archiveParams } from "@/lib/archiveParams";
import { StaffScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Staff — Aurant Haper Simulator" };

export default function Page() {
  return <StaffScreen />;
}

export function generateStaticParams() {
  return archiveParams("employeeId", "employees");
}
