import { isInServiceArea, openingHours, services as catalog } from "./config.js";

function clone(x) {
  return structuredClone(x);
}

function minutesOfDay(d) {
  return d.getHours() * 60 + d.getMinutes();
}

function weekday(d) {
  return d.getDay();
}

export function isWithinOpeningHours(date) {
  const day = weekday(date);
  const hours = openingHours[day];
  if (!hours) return false;
  const m = minutesOfDay(date);
  return m >= hours.open && m < hours.close;
}

export function createCrm(seed) {
  const customers = clone(seed.customers);
  const employees = clone(seed.employees);
  const services = clone(seed.services);
  const appointments = [];
  const tickets = [];
  const messages = [];
  const escalations = [];
  const toolLog = [];

  const tech = employees.filter((e) =>
    ["Meister Heizung", "Meister Sanitär", "Monteur", "Geselle"].includes(e.role)
  );

  function lookupCustomer({ email, phone, name } = {}) {
    const em = (email || "").trim().toLowerCase();
    const ph = (phone || "").replace(/\s+/g, "");
    const nm = (name || "").trim().toLowerCase();
    let hits = customers;
    if (em) hits = hits.filter((c) => c.email.toLowerCase() === em);
    if (ph) {
      hits = (em ? hits : customers).filter(
        (c) => c.phone.replace(/\s+/g, "") === ph || c.phone.includes(phone.trim())
      );
    }
    if (nm && !em && !ph) {
      hits = customers.filter(
        (c) =>
          c.name.toLowerCase() === nm ||
          `${c.last}`.toLowerCase() === nm ||
          c.name.toLowerCase().includes(nm)
      );
    }
    return { found: hits.length > 0, matches: hits.slice(0, 5) };
  }

  function checkServiceArea({ plz, city } = {}) {
    return isInServiceArea(plz, city);
  }

  function overlaps(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
  }

  function proposeSlot({ serviceId, preferredFrom, preferredTo, count = 3 } = {}) {
    const service = services.find((s) => s.id === serviceId) || services[0];
    const duration = service.durationMin * 60 * 1000;
    const from = preferredFrom ? new Date(preferredFrom) : new Date("2026-11-16T08:00:00+01:00");
    const to = preferredTo
      ? new Date(preferredTo)
      : new Date(from.getTime() + 14 * 24 * 3600 * 1000);
    const slots = [];
    const cursor = new Date(from);
    cursor.setSeconds(0, 0);
    // Snap to a 30-min grid
    cursor.setMinutes(Math.ceil(cursor.getMinutes() / 30) * 30);
    while (cursor < to && slots.length < count) {
      const start = new Date(cursor);
      const end = new Date(start.getTime() + duration);
      const svcId = service.id;
      const allowOffHours = svcId === "notdienst";
      const hoursOk =
        allowOffHours ||
        (isWithinOpeningHours(start) && isWithinOpeningHours(new Date(end.getTime() - 60 * 1000)));
      if (hoursOk) {
        const taken = appointments.some((a) =>
          overlaps(start.getTime(), end.getTime(), new Date(a.start).getTime(), new Date(a.end).getTime())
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

  function bookAppointment({ customerId, slotId, serviceId, notes } = {}) {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return { ok: false, error: "customer_not_found" };
    const proposed = proposeSlot({
      serviceId,
      preferredFrom: "2026-11-16T07:30:00+01:00",
      preferredTo: "2026-12-15T18:00:00+01:00",
      count: 80,
    });
    let slot = proposed.slots.find((s) => s.id === slotId);
    if (!slot && slotId) {
      // Allow booking a concrete ISO start encoded in slot id
      slot = proposed.slots[0];
    }
    if (!slot) return { ok: false, error: "no_slot" };
    const allowOffHours = (serviceId || slot.serviceId) === "notdienst";
    if (!allowOffHours && !isWithinOpeningHours(new Date(slot.start))) {
      return { ok: false, error: "outside_hours" };
    }
    const appointment = {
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
      createdAt: slot.start,
    };
    appointments.push(appointment);
    return { ok: true, appointment };
  }

  function bookExact({ customerId, serviceId, start, end, notes, technicianId, technicianName }) {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return { ok: false, error: "customer_not_found" };
    const service = services.find((s) => s.id === serviceId) || services[0];
    const appointment = {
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
      createdAt: start,
    };
    appointments.push(appointment);
    return { ok: true, appointment };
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
    bookAppointment,
    bookExact,
    isWithinOpeningHours,
  };
}
