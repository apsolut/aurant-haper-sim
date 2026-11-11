/**
 * AI Agent Install — public conversion copy. Prices are placeholders only.
 * CONTACT_HREF is the single booking/mail target; change it here, not in components.
 */
export type InstallPackage = {
  id: string;
  name: string;
  price: string;
  pricePlaceholder: true;
  blurb: string;
  includes: string[];
};

export const INSTALL_CONTACT_HREF =
  process.env.INSTALL_CONTACT_HREF || "mailto:aleksandar@apsolut.io?subject=AI%20Agent%20Install";
export const INSTALL_CONTACT_LABEL = process.env.INSTALL_CONTACT_LABEL || "Email Alek about an install";

export const INSTALL_PACKAGES: InstallPackage[] = [
  {
    id: "pilot",
    name: "Pilot",
    price: "Price on request",
    pricePlaceholder: true,
    blurb: "One inbox, one agent, a two-week evaluation on a fictional or shadow copy of the firm.",
    includes: ["One operator (usually the lead qualifier)", "Eval set and a graded report", "Weekly review with Alek"],
  },
  {
    id: "install",
    name: "Install",
    price: "Price on request",
    pricePlaceholder: true,
    blurb: "The lead qualifier and booker installed against the real inbox, with tools and a grader that stay on.",
    includes: ["Production install of the booker", "Policy and catchment encoded as tools", "Handover runbook"],
  },
  {
    id: "operate",
    name: "Operate",
    price: "Price on request",
    pricePlaceholder: true,
    blurb: "Forward-deployed: all three agents, weekly evals, and Alek on the hook for the week’s grades.",
    includes: ["Leads, website support, and back-office inbox", "Weekly eval and euro-rule report", "Named Forward Deployed Engineer"],
  },
];

export const INSTALL_WEEKS = [
  { week: "Week 1", title: "Model the firm", body: "Catchment, opening hours, services, and the tickets that actually arrive. We write the same kind of fixture this simulator uses." },
  { week: "Week 2", title: "Install and grade", body: "The chosen agent is wired to the real or shadow inbox. Every tool call is graded, including the ones that should fail." },
  { week: "Week 3", title: "Operate or stop", body: "We either leave a runbook and an eval set, or we keep operating week by week. No silent rollout." },
];

export function installConfig() {
  return {
    contactHref: INSTALL_CONTACT_HREF,
    contactLabel: INSTALL_CONTACT_LABEL,
    packages: INSTALL_PACKAGES,
    weeks: INSTALL_WEEKS,
  };
}
