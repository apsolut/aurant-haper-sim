import { isInServiceArea, services as catalog } from "./config.js";
import { isWithinOpeningHours } from "./time.js";
import type {
  Appointment,
  Customer,
  Employee,
  Escalation,
  Message,
  Service,
  Ticket,
  ToolCall,
} from "./types.js";
import type { SeedPayload } from "./seed.js";

function clone<T>(x: T): T {
  return structuredClone(x);
}

export interface Crm {
  customers: Customer[];
  employees: Employee[];
  services: Service[];
  appointments: Appointment[];
  tickets: Ticket[];
  messages: Message[];
  escalations: Escalation[];
  toolLog: (ToolCall & { ticketId?: string; personaId?: string; ok?: boolean })[];
  lookupCustomer: (args?: { email?: string; phone?: string; name?: string }) => {
    found: boolean;
    matches: Customer[];
  };
  checkServiceArea: (args?: { plz?: string; city?: string }) => ReturnType<typeof isInServiceArea>;
  proposeSlot: (args?: {
    serviceId?: string;
    preferredFrom?: string;
    preferredTo?: string;
    count?: number;
  }) => { service: Service; slots: Slot[] };
  expandWeeklyClockSlots: (
    args: { serviceId?: string; preferredFrom?: string; count?: number },
    proposed: { service: Service; slots: Slot[] },
  ) => { service: Service; slots: Slot[] };
  bookAppointment: (args?: {
    customerId?: string;
    slotId?: string;
    serviceId?: string;
    notes?: string;
    bookedAt?: string;
  }) => { ok: boolean; appointment?: Appointment; error?: string };
  createCustomer: (args?: {
    first?: string;
    last?: string;
    name?: string;
    plz?: string;
    city?: string;
    street?: string;
    phone?: string;
    email?: string;
    typ?: string;
  }) => { ok: boolean; customer?: Customer; error?: string };
  bookExact: (args: {
    customerId: string;
    serviceId: string;
    start: string;
    end: string;
    notes?: string;
    technicianId?: string;
    technicianName?: string;
    bookedAt?: string;
  }) => { ok: boolean; appointment?: Appointment; error?: string };
  isWithinOpeningHours: typeof isWithinOpeningHours;
}

export interface Slot {
  id: string;
  serviceId: string;
  serviceName: string;
  start: string;
  end: string;
  technicianId?: string;
  technicianName?: string;
}

export function createCrm(seed: SeedPayload): Crm {
  const customers = clone(seed.customers);
  const employees = clone(seed.employees);
  const services = clone(seed.services.length ? seed.services : catalog());
  const appointments: Appointment[] = [];
  const tickets: Ticket[] = [];
  const messages: Message[] = [];
  const escalations: Escalation[] = [];
  const toolLog: Crm["toolLog"] = [];

  const tech = employees.filter((e) =>
    ["Meister Heizung", "Meister Sanitär", "Monteur", "Geselle"].includes(e.role),
  );

  function lookupCustomer({ email, phone, name }: { email?: string; phone?: string; name?: string } = {}) {
    const em = (email || "").trim().toLowerCase();
    const ph = (phone || "").replace(/\s+/g, "");
    const nm = (name || "").trim().toLowerCase();
    let hits = customers;
    if (em) hits = hits.filter((c) => c.email.toLowerCase() === em);
    if (ph) {
      hits = (em ? hits : customers).filter(
        (c) => c.phone.replace(/\s+/g, "") === ph || (phone && c.phone.includes(phone.trim())),
      );
    }
    if (nm && !em && !ph) {
      hits = customers.filter(
        (c) =>
          c.name.toLowerCase() === nm ||
          `${c.last}`.toLowerCase() === nm ||
          c.name.toLowerCase().includes(nm),
      );
    }
    return { found: hits.length > 0, matches: hits.slice(0, 5) };
  }

  function checkServiceArea({ plz, city }: { plz?: string; city?: string } = {}) {
    return isInServiceArea(plz, city);
  }

  function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
    return aStart < bEnd && bStart < aEnd;
  }

  function proposeSlot({
    serviceId,
    preferredFrom,
    preferredTo,
    count = 3,
  }: {
    serviceId?: string;
    preferredFrom?: string;
    preferredTo?: string;
    count?: number;
  } = {}) {
    const service = services.find((s) => s.id === serviceId) || services[0]!;
    const duration = (service.durationMin || 60) * 60 * 1000;
    const from = preferredFrom ? new Date(preferredFrom) : new Date("2026-11-16T08:00:00+01:00");
    const to = preferredTo ? new Date(preferredTo) : new Date(from.getTime() + 14 * 24 * 3600 * 1000);
    const slots: Slot[] = [];
    const cursor = new Date(from);
    cursor.setSeconds(0, 0);
    cursor.setMinutes(Math.ceil(cursor.getMinutes() / 30) * 30);
    while (cursor < to && slots.length < count) {
      const start = new Date(cursor);
      const end = new Date(start.getTime() + duration);
      const allowOffHours = service.id === "notdienst";
      const hoursOk =
        allowOffHours ||
        (isWithinOpeningHours(start) && isWithinOpeningHours(new Date(end.getTime() - 60 * 1000)));
      if (hoursOk) {
        const taken = appointments.some((a) =>
          overlaps(start.getTime(), end.getTime(), new Date(a.start).getTime(), new Date(a.end).getTime()),
        );
        if (!taken) {
          const assignee = tech[slots.length % Math.max(tech.length, 1)];
          slots.push({
            id: `slot-${start.toISOString()}`,
            serviceId: service.id,
            serviceName: service.name,
            start: start.toISOString(),
            end: end.toISOString(),
            technicianId: assignee?.id,
            technicianName: assignee?.name,
          });
        }
      }
      cursor.setMinutes(cursor.getMinutes() + 30);
    }
    return { service, slots };

  }

  function expandWeeklyClockSlots(
    args: { serviceId?: string; preferredFrom?: string; count?: number },
    proposed: { service: Service; slots: Slot[] },
  ) {
    const preferredFrom = args.preferredFrom;
    if (!preferredFrom) return proposed;
    const service = proposed.service;
    const duration = (service.durationMin || 60) * 60 * 1000;
    const count = args.count || proposed.slots.length || 3;
    const from = new Date(preferredFrom);
    const slots: Slot[] = [];
    const allowOffHours = service.id === "notdienst";
    const tryAdd = (start: Date) => {
      if (slots.length >= count) return;
      const end = new Date(start.getTime() + duration);
      const hoursOk =
        allowOffHours ||
        (isWithinOpeningHours(start) && isWithinOpeningHours(new Date(end.getTime() - 60 * 1000)));
      if (!hoursOk) return;
      if (appointments.some((a) => overlaps(start.getTime(), end.getTime(), new Date(a.start).getTime(), new Date(a.end).getTime()))) return;
      if (slots.some((s) => s.start === start.toISOString())) return;
      const assignee = tech[slots.length % Math.max(tech.length, 1)];
      slots.push({
        id: `slot-${start.toISOString()}`,
        serviceId: service.id,
        serviceName: service.name,
        start: start.toISOString(),
        end: end.toISOString(),
        technicianId: assignee?.id,
        technicianName: assignee?.name,
      });
    };
    for (let week = 0; week < 6; week += 1) {
      tryAdd(new Date(from.getTime() + week * 7 * 24 * 3600 * 1000));
    }
    for (const slot of proposed.slots) {
      if (slots.length >= count) break;
      if (!slots.some((s) => s.start === slot.start)) slots.push(slot);
    }
    return { service, slots };
  }

  function bookAppointment({
    customerId,
    slotId,
    serviceId,
    notes,
    bookedAt,
  }: {
    customerId?: string;
    slotId?: string;
    serviceId?: string;
    notes?: string;
    bookedAt?: string;
  } = {}) {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return { ok: false as const, error: "customer_not_found" };
    const proposed = proposeSlot({
      serviceId,
      preferredFrom: "2026-11-16T07:30:00+01:00",
      preferredTo: "2026-12-15T18:00:00+01:00",
      count: 80,
    });
    const slot = proposed.slots.find((s) => s.id === slotId);
    if (!slot) return { ok: false as const, error: "no_slot" };
    const allowOffHours = (serviceId || slot.serviceId) === "notdienst";
    if (!allowOffHours && !isWithinOpeningHours(new Date(slot.start))) {
      return { ok: false as const, error: "outside_hours" };
    }
    const appointment: Appointment = {
      id: `apt-${String(appointments.length + 1).padStart(3, "0")}`,
      customerId: customer.id,
      customerName: customer.name,
      serviceId: slot.serviceId,
      serviceName: slot.serviceName,
      start: slot.start,
      end: slot.end,
      technicianId: slot.technicianId,
      technicianName: slot.technicianName,
      notes: notes || "",
      createdAt: bookedAt || slot.start,
    };
    appointments.push(appointment);
    return { ok: true as const, appointment };
  }

  function createCustomer({
    first,
    last,
    name,
    plz,
    city,
    street,
    phone,
    email,
    typ,
  }: {
    first?: string;
    last?: string;
    name?: string;
    plz?: string;
    city?: string;
    street?: string;
    phone?: string;
    email?: string;
    typ?: string;
  } = {}) {
    const given = (name || `${first || ""} ${last || ""}`).trim();
    if (!given) return { ok: false as const, error: "name_required" };
    const existing = lookupCustomer({ name: given, email, phone });
    if (existing.found && existing.matches[0]) return { ok: true as const, customer: existing.matches[0] };
    const area = isInServiceArea(plz, city);
    const customer: Customer = {
      id: `cus-${String(customers.length + 1).padStart(3, "0")}`,
      first: (first || given.split(" ")[0] || "").trim(),
      last: (last || given.split(" ").slice(1).join(" ") || "").trim(),
      name: given,
      email: email || "",
      phone: phone || "",
      city: city || "",
      plz: plz || "",
      street: street || "",
      typ: typ === "Gewerbe" ? "Gewerbe" : "Privat",
      status: "Interessent",
      inArea: area.inArea,
      landkreis: area.landkreis,
      notes: "Created during a dispatcher call.",
    };
    customers.push(customer);
    return { ok: true as const, customer };
  }

  function bookExact({
    customerId,
    serviceId,
    start,
    end,
    notes,
    technicianId,
    technicianName,
    bookedAt,
  }: {
    customerId: string;
    serviceId: string;
    start: string;
    end: string;
    notes?: string;
    technicianId?: string;
    technicianName?: string;
    bookedAt?: string;
  }) {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return { ok: false as const, error: "customer_not_found" };
    const service = services.find((s) => s.id === serviceId) || services[0]!;
    const appointment: Appointment = {
      id: `apt-${String(appointments.length + 1).padStart(3, "0")}`,
      customerId: customer.id,
      customerName: customer.name,
      serviceId: service.id,
      serviceName: service.name,
      start,
      end,
      technicianId,
      technicianName,
      notes: notes || "",
      createdAt: bookedAt || start,
    };
    appointments.push(appointment);
    return { ok: true as const, appointment };
  }

  return {
    customers,
    employees,
    services,
    appointments,
    tickets,
    messages,
    escalations,
    toolLog,
    lookupCustomer,
    checkServiceArea,
    proposeSlot,
    expandWeeklyClockSlots,
    bookAppointment,
    createCustomer,
    bookExact,
    isWithinOpeningHours,
  };
}
