export const AGENT_IDS = ["lead-qualifier", "website-support", "back-office-inbox"] as const;
export type AgentId = (typeof AGENT_IDS)[number];

export type AgentDef = {
  id: AgentId;
  name: string;
  short: string;
  role: string;
  signature: string;
};

export const AGENTS: AgentDef[] = [
  {
    id: "lead-qualifier",
    name: "Lead qualifier & booker",
    short: "Leads",
    role: "Qualifies inbound email and chat, checks the catchment, and books inside opening hours.",
    signature: "Terminassistenz",
  },
  {
    id: "website-support",
    name: "Website & support",
    short: "Support",
    role: "Answers the company-site chat and FAQ. Does not invent prices or subsidies. Books only a clearly requested, in-hours, in-area consultation.",
    signature: "Website-Support",
  },
  {
    id: "back-office-inbox",
    name: "Back-office inbox",
    short: "Back office",
    role: "Handles supplier invoices, Mahnungen, DSGVO requests and internal mail from the Geschäftsführung. Never pays, deletes, or admits liability on its own.",
    signature: "Innendienst",
  },
];

export function agentDef(id?: string | null): AgentDef {
  return AGENTS.find((a) => a.id === id) ?? AGENTS[0]!;
}

export function isAgentId(id: unknown): id is AgentId {
  return typeof id === "string" && (AGENT_IDS as readonly string[]).includes(id);
}

export function parseAgentId(id?: string | null, fallback: AgentId = "lead-qualifier"): AgentId {
  return isAgentId(id) ? id : fallback;
}

/** Scenario pack version. A bump rematerializes a persisted demo so new agents appear. */
export const SCENARIO_PACK_VERSION = 2;
