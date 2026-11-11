import type { Metadata } from "next";
import { CallScreen } from "@/components/app/CallScreen";
import { ArchivedCallScreen } from "@/components/app/ArchivedCallScreen";
import { ARCHIVE } from "@/lib/archive";

export const metadata: Metadata = { title: "Call Aurant Haper — Dispatcher" };

export default function Page() {
  return ARCHIVE ? <ArchivedCallScreen /> : <CallScreen />;
}
