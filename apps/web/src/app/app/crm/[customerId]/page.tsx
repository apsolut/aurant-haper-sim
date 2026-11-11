import type { Metadata } from "next";
import { archiveParams } from "@/lib/archiveParams";
import { CustomerDetail } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Customers — Aurant Haper Simulator" };

export default function Page() {
  return <CustomerDetail />;
}

export function generateStaticParams() {
  return archiveParams("customerId", "customers");
}
