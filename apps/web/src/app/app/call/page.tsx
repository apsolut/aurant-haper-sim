import type { Metadata } from "next";
import { CallScreen } from "@/components/app/CallScreen";

export const metadata: Metadata = { title: "Call Aurant Haper — Dispatcher" };

export default function Page() {
  return <CallScreen />;
}
