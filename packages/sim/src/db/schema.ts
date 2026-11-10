import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  boolean,
  doublePrecision,
} from "drizzle-orm/pg-core";

export const companies = pgTable("companies", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  street: text("street"),
  plz: text("plz"),
  city: text("city"),
  phone: text("phone"),
  emails: jsonb("emails"),
  footer: text("footer").notNull(),
  timezone: text("timezone").notNull(),
  config: jsonb("config"),
});

export const employees = pgTable("employees", {
  id: text("id").primaryKey(),
  companyId: text("company_id").notNull(),
  first: text("first").notNull(),
  last: text("last").notNull(),
  role: text("role").notNull(),
  email: text("email"),
  phone: text("phone"),
});

export const customers = pgTable(
  "customers",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id").notNull(),
    first: text("first").notNull(),
    last: text("last").notNull(),
    email: text("email"),
    phone: text("phone"),
    street: text("street"),
    plz: text("plz"),
    city: text("city"),
    typ: text("typ"),
    status: text("status"),
    inArea: boolean("in_area"),
    notes: text("notes"),
    companyName: text("company_name"),
  },
  (t) => [index("customers_email_idx").on(t.email)],
);

export const services = pgTable("services", {
  id: text("id").primaryKey(),
  companyId: text("company_id").notNull(),
  name: text("name").notNull(),
  durationMin: integer("duration_min"),
  priceEur: doublePrecision("price_eur"),
  priceNote: text("price_note"),
  category: text("category"),
  bookableByAgent: boolean("bookable_by_agent"),
});

export const openingHours = pgTable("opening_hours", {
  companyId: text("company_id").notNull(),
  weekday: integer("weekday").notNull(),
  openMin: integer("open_min"),
  closeMin: integer("close_min"),
});

export const serviceAreaPlaces = pgTable(
  "service_area_places",
  {
    companyId: text("company_id").notNull(),
    plz: text("plz").notNull(),
    city: text("city").notNull(),
    landkreis: text("landkreis"),
    inArea: boolean("in_area").notNull(),
  },
  (t) => [index("service_area_plz_idx").on(t.plz)],
);

export const feiertage = pgTable("feiertage", {
  companyId: text("company_id").notNull(),
  date: text("date").notNull(),
  name: text("name").notNull(),
});

export const scenarios = pgTable("scenarios", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  ownerAgent: text("owner_agent"),
  severity: text("severity"),
  tags: text("tags").array(),
  payload: jsonb("payload"),
});

export const simulationRuns = pgTable("simulation_runs", {
  id: text("id").primaryKey(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  simStart: timestamp("sim_start", { withTimezone: true }),
  speed: text("speed"),
  scenarioSet: text("scenario_set"),
  agentMode: text("agent_mode"),
  eurosSaved: integer("euros_saved"),
  tickets: integer("tickets"),
  bookings: integer("bookings"),
  mistakes: integer("mistakes"),
});

export const simulationEvents = pgTable(
  "simulation_events",
  {
    id: text("id").primaryKey(),
    runId: text("run_id").notNull(),
    scenarioId: text("scenario_id"),
    fireAt: timestamp("fire_at", { withTimezone: true }).notNull(),
    channel: text("channel"),
    payload: jsonb("payload"),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
  },
  (t) => [index("simulation_events_run_idx").on(t.runId, t.consumedAt, t.fireAt)],
);

export const tickets = pgTable(
  "tickets",
  {
    id: text("id").primaryKey(),
    runId: text("run_id").notNull(),
    scenarioId: text("scenario_id"),
    customerId: text("customer_id"),
    subject: text("subject"),
    status: text("status"),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    channels: text("channels").array(),
  },
  (t) => [index("tickets_run_idx").on(t.runId)],
);

export const messages = pgTable("messages", {
  id: text("id").primaryKey(),
  ticketId: text("ticket_id").notNull(),
  runId: text("run_id").notNull(),
  channel: text("channel"),
  role: text("role"),
  at: timestamp("at", { withTimezone: true }),
  author: text("author"),
  email: text("email"),
  subject: text("subject"),
  body: text("body"),
});

export const appointments = pgTable("appointments", {
  id: text("id").primaryKey(),
  runId: text("run_id").notNull(),
  customerId: text("customer_id"),
  serviceId: text("service_id"),
  startAt: timestamp("start_at", { withTimezone: true }),
  endAt: timestamp("end_at", { withTimezone: true }),
  technicianId: text("technician_id"),
  notes: text("notes"),
});

export const escalations = pgTable("escalations", {
  id: text("id").primaryKey(),
  runId: text("run_id").notNull(),
  ticketId: text("ticket_id"),
  reason: text("reason"),
  severity: text("severity"),
  target: text("target"),
  at: timestamp("at", { withTimezone: true }),
});

export const toolCalls = pgTable("tool_calls", {
  id: text("id").primaryKey(),
  runId: text("run_id").notNull(),
  ticketId: text("ticket_id"),
  name: text("name").notNull(),
  args: jsonb("args"),
  result: jsonb("result"),
  at: timestamp("at", { withTimezone: true }),
});

export const grades = pgTable(
  "grades",
  {
    id: text("id").primaryKey(),
    runId: text("run_id").notNull(),
    scenarioId: text("scenario_id"),
    passed: boolean("passed"),
    score: doublePrecision("score"),
    eurosSaved: integer("euros_saved"),
    mistakes: jsonb("mistakes"),
    tools: text("tools").array(),
  },
  (t) => [index("grades_run_idx").on(t.runId, t.scenarioId)],
);
