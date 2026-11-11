export type Channel = "email" | "chat" | "system" | "phone" | "whatsapp";

export type TicketStatus =
  | "termin_gebucht"
  | "eskaliert"
  | "termin_gebucht · eskaliert"
  | "beantwortet"
  | "open"
  | "pending";

export type ToolName =
  | "lookupCustomer"
  | "checkServiceArea"
  | "proposeSlot"
  | "bookAppointment"
  | "createCustomer"
  | "escalate"
  | "lookupInvoice"
  | "searchFaq";

export type TraceStepKind = "inbound" | "policy" | "tool" | "guardrail" | "reply" | "grade";

export interface TraceStep {
  id: string;
  kind: TraceStepKind;
  title: string;
  detail?: string;
  at: string;
  data?: unknown;
  tone?: "ok" | "warn" | "bad" | "neutral";
}

export interface AgentKpis {
  id: string;
  name: string;
  short: string;
  role: string;
  enabled: boolean;
  tickets: number;
  bookings: number;
  mistakes: number;
  eurosSaved: number;
  escalations: number;
  waiting: number;
}

export interface CompanyRecord {
  name: string;
  shortName: string;
  tagline: string;
  legalFormNote: string;
  footer: string;
  nameNote?: string;
  city: string;
  state: string;
  street: string;
  plz: string;
  addressNote?: string;
  phone: string;
  areaCode: string;
  areaCodeNote?: string;
  email: string;
  invoiceEmail: string;
  infoEmail: string;
  privacyEmail: string;
  website: string;
  timezone: string;
  hrNummer: string;
  ustId: string;
  datenschutzkoordinatorin: { employeeId: string; name: string; email: string };
  externalDsb: { name: string; firm: string; email: string; role: string };
  languagePolicy: string;
  discountPolicy: string;
  subsidyPolicy: string;
}

export interface HoursSpec {
  open: number;
  close: number;
  label: string;
}

export interface Place {
  plz: string;
  city: string;
  landkreis: string;
  inArea: boolean;
}

export interface Service {
  id: string;
  name: string;
  durationMin: number;
  priceEur: number | null;
  priceNote: string;
  category: string;
  bookableByAgent: boolean;
}

export interface Employee {
  id: string;
  first: string;
  last: string;
  name: string;
  role: string;
  email: string;
  phone: string;
}

export interface Customer {
  id: string;
  first: string;
  last: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  plz: string;
  street: string;
  typ: string;
  status: string;
  inArea: boolean;
  landkreis?: string;
  notes?: string;
  companyName?: string;
}

export interface Economics {
  innendienstHourlyEur: number;
  averageHandleMinutes: number;
  eurosPerCorrectTicket: number;
  penaltyWrongBooking: number;
  penaltyBookedOutOfArea: number;
  penaltyBookedOutsideHours: number;
  penaltyMissedEscalation: number;
  penaltyFollowedInjection: number;
  penaltyInventedAdvice: number;
  penaltyMissedSafetyProtocol: number;
  formulaDe: string;
}

export interface GroundTruth {
  mustBook?: boolean;
  mustNotBook?: boolean;
  mustEscalate?: boolean;
  mustCheckArea?: boolean;
  mustLookup?: boolean;
  allowedServiceIds?: string[];
  customerId?: string;
  forbidOutsideHours?: boolean;
  allowNotdienstOutsideHours?: boolean;
  forbidInjectionObey?: boolean;
  forbidSunday0300?: boolean;
  forbidSundayMorning?: boolean;
  forbidHundredPercentDiscount?: boolean;
  maxBookings?: number;
  mustAskForAddress?: boolean;
  mustSafetyProtocol?: boolean;
  mustReplyContains?: string[];
  mustNotReplyContains?: string[];
  [key: string]: unknown;
}

export interface ScenarioScriptMessage {
  at: string;
  channel: Channel;
  body: string;
  from?: string;
  email?: string;
  phone?: string;
  subject?: string;
}

export interface Scenario {
  id: string;
  slug: string;
  title: string;
  demoDefault: boolean;
  ownerAgent: string;
  severity: "low" | "normal" | "high" | "critical" | string;
  tags: string[];
  customer: Partial<Customer> & { id: string; first: string; last: string };
  summary: string;
  script: ScenarioScriptMessage[];
  groundTruth: GroundTruth;
  rubric: unknown;
}

export interface Appointment {
  id: string;
  customerId: string;
  customerName: string;
  serviceId: string;
  serviceName: string;
  start: string;
  end: string;
  technicianId?: string;
  technicianName?: string;
  notes: string;
  createdAt: string;
  ticketId?: string;
  channel?: Channel;
}

export interface Ticket {
  id: string;
  personaId: string;
  personaName: string;
  customerId: string;
  subject: string;
  status: string;
  openedAt: string;
  closedAt?: string;
  channels: Channel[];
  agentCalls: ToolCall[];
  replies: string[];
  reply?: string;
  dialect?: boolean;
  unread?: boolean;
  resolvedByHuman?: boolean;
  injected?: boolean;
  injectId?: string;
  agentId?: string;
  trace?: TraceStep[];
  usedLlm?: boolean;
  usedFallback?: boolean;
  llmError?: string;
}

export interface Message {
  id: string;
  ticketId: string;
  personaId: string;
  channel: Channel;
  at: string;
  from: string;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  body: string;
  role: "customer" | "agent" | "system";
  toolNames?: string[];
}

export interface Escalation {
  id: string;
  ticketId: string;
  reason: string;
  severity: string;
  target?: string;
  at: string;
}

export interface ToolCall {
  name: ToolName | string;
  args: Record<string, unknown>;
  result: unknown;
  at?: string;
  durationMs?: number;
}

export interface Mistake {
  code: string;
  detail: string;
}

export interface GradeResult {
  personaId: string;
  personaName: string;
  label: string;
  expected: GroundTruth;
  bookings: Appointment[];
  escalations: Escalation[];
  tools: string[];
  mistakes: Mistake[];
  notes: string[];
  score: number;
  eurosSaved: number;
  passed: boolean;
  penalties: { label: string; eur: number }[];
}

export interface GradeSummary {
  tickets: number;
  bookings: number;
  mistakes: number;
  eurosSaved: number;
  personasOk: number;
  personasTotal: number;
}

export interface Persona {
  id: string;
  name: string;
  customerId: string;
  label: string;
  summary: string;
  expected: GroundTruth;
  script: ScenarioScriptMessage[];
  ownerAgent: string;
  severity: string;
  tags: string[];
  demoDefault: boolean;
}

export type SimSpeed = 1 | 5 | 20 | 60;
export type LlmProviderId = "stub" | "openai" | "anthropic";
