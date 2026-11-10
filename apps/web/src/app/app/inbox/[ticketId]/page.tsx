import type { Metadata } from "next";
import { InboxScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Inbox — Aurant Haper Simulator" };

export default function Page() {
  return <InboxScreen />;
}
