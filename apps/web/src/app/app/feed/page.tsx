import type { Metadata } from "next";
import { FeedScreen } from "@/components/app/Screens";

export const metadata: Metadata = { title: "Live feed — Aurant Haper Simulator" };

export default function Page() {
  return <FeedScreen />;
}
