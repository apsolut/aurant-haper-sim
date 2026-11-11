import type { Metadata } from "next";
import { archiveParams } from "@/lib/archiveParams";
import { CalendarScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Appointments — Aurant Haper Simulator" };

export default function Page() {
  return <CalendarScreen />;
}

export function generateStaticParams() {
  return archiveParams("appointmentId", "appointments");
}
