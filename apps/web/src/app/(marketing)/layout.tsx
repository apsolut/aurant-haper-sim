import { MarketingShell } from "@/components/shells/MarketingShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <MarketingShell>{children}</MarketingShell>;
}
