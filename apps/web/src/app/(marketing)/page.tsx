import type { Metadata } from "next";
import { Landing } from "@/components/marketing/Landing";

export const metadata: Metadata = {
  title: "Aurant Haper Simulator — Prove the agent can survive a Bavarian Monday",
  description:
    "A fictional Heizungsbauer in Weidenbruck am See runs around the clock so you can grade a lead-qualifier agent before it sits in a real inbox. All data is simulated.",
};

export default function Page() {
  return <Landing />;
}
