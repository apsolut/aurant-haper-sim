import type { Metadata } from "next";
import { AppFrame } from "@/components/shells/AppFrame";

export const metadata: Metadata = { title: "Dashboard — Aurant Haper Simulator" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppFrame>{children}</AppFrame>;
}
