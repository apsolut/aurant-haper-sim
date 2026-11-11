import type { Metadata } from "next";
import { archiveParams } from "@/lib/archiveParams";
import { InboxScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Inbox — Aurant Haper Simulator" };

export default function Page() {
  return <InboxScreen />;
}

export function generateStaticParams() {
  return archiveParams("ticketId", "tickets");
}
