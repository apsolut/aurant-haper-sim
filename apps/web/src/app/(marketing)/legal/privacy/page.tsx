import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy — Aurant Haper Simulator",
  description: "v1 has no user accounts. Simulated CRM data is synthetic.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-[768px] px-6 py-20">
      <h1 className="text-[32px] font-medium leading-10 tracking-[-0.02em]">Privacy</h1>
      <div className="mt-8 text-[16px] leading-6 text-[var(--op-muted)]">
        <>
      <p>v1 of the simulator does not create user accounts. If you open it locally, data stays on that machine. If you send the install form, the fields you type (name, email, company, message) are used only to answer you.</p>
      <p className="mt-4">The CRM, inbox and tickets you see in the app are synthetic. Do not enter real customer data into Settings or seeds.</p>
      <p className="mt-4">No analytics pixels are specified for v1. If a host later adds any, this page must be updated before they ship.</p>
    </>
      </div>
    </div>
  );
}
