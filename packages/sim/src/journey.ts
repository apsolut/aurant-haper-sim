/** One customer, several channels, finished back-office work. All data is fictional. */
export type JourneySpan = {
  id: string;
  name: string;
  channel?: "email" | "phone" | "chat" | "whatsapp" | "internal";
  start: string;
  end: string;
  detail: string;
  children?: JourneySpan[];
};

export type JourneyEvent = {
  id: string;
  day: string;
  channel: "email" | "phone" | "chat" | "whatsapp" | "internal";
  title: string;
  body: string;
  memory: string;
};

export type JourneyState = {
  customerName: string;
  customerId: string;
  timeline: JourneyEvent[];
  appointment?: { service: string; when: string; technician: string };
  dispatchTown?: string;
  partOrder?: { sku: string; supplier: string; status: string };
  invoice?: { number: string; amountEur: number; status: string };
  approval?: { needed: boolean; thresholdEur: number; status: string; askedIn: string };
  spans: JourneySpan[];
  played: boolean;
};

const THRESHOLD = 1500;

export const JOURNEY_TEMPLATE: JourneyState = {
  customerName: "Magdalena Huber",
  customerId: "cus-huber",
  played: false,
  timeline: [
    { id: "j1", day: "Monday 16 Nov 2026", channel: "email", title: "Enquiry arrives", body: "Magdalena writes from Seeanger 4, 00012 Weidenbruck am See. She wants a Wärmepumpen-Beratung after 14:00 on Tuesday or Wednesday.", memory: "New: name, address, in-area, preferred window." },
    { id: "j2", day: "Tuesday 17 Nov 2026", channel: "phone", title: "She calls to confirm", body: "The dispatcher already knows Monday's mail. A Tuesday 14:30 slot is booked. Jonas Felber is dispatched.", memory: "Remembered Monday's window. Booked 14:30 CET. Technician assigned." },
    { id: "j3", day: "Wednesday 18 Nov 2026", channel: "chat", title: "She asks about a part", body: "On the website chat she asks whether a Vorlauf-Sensor is in stock. The agent orders it from FrankenArmaturen (simulated) and says it will be on the van.", memory: "Same customer, third channel. Part order attached to the appointment." },
    { id: "j4", day: "Wednesday 18 Nov 2026", channel: "whatsapp", title: "A short WhatsApp-style ping", body: "„Passt der Techniker noch? Der Sensor ist da?“ The agent confirms without asking her to repeat the address.", memory: "Fourth channel, same memory." },
    { id: "j5", day: "Wednesday 18 Nov 2026", channel: "internal", title: "Invoice draft and boss approval", body: "The invoice drafts at 1.820 € labour + material. Anything over 1.500 € is sent to Andreas Haller in German for approval. The agent does not self-approve.", memory: "Back-office outcome: draft RE-H-4412, approval requested, not auto-granted." },
  ],
  appointment: { service: "Beratung Wärmepumpe", when: "Tue 17 Nov 2026, 14:30 CET", technician: "Jonas Felber" },
  dispatchTown: "weidenbruck",
  partOrder: { sku: "VA-4401 Vorlauf-Sensor", supplier: "FrankenArmaturen (simulated)", status: "ordered" },
  invoice: { number: "RE-H-4412", amountEur: 1820, status: "draft" },
  approval: { needed: true, thresholdEur: THRESHOLD, status: "requested", askedIn: "Guten Tag Herr Haller, die Rechnung RE-H-4412 für Magdalena Huber liegt mit 1.820 € über der Freigabegrenze von 1.500 €. Bitte um Freigabe. Disposition." },
  spans: [
    { id: "s0", name: "customer.journey huber", start: "2026-11-16T08:12:00+01:00", end: "2026-11-18T16:40:00+01:00", detail: "Four channels, one memory", children: [
      { id: "s1", name: "channel.email", channel: "email", start: "2026-11-16T08:12:00+01:00", end: "2026-11-16T08:14:22+01:00", detail: "lookupCustomer, checkServiceArea" },
      { id: "s2", name: "channel.phone", channel: "phone", start: "2026-11-17T09:04:00+01:00", end: "2026-11-17T09:07:10+01:00", detail: "proposeSlot, bookAppointment, dispatch" },
      { id: "s3", name: "channel.chat", channel: "chat", start: "2026-11-18T11:20:00+01:00", end: "2026-11-18T11:22:05+01:00", detail: "searchFaq, orderPart" },
      { id: "s4", name: "channel.whatsapp", channel: "whatsapp", start: "2026-11-18T15:01:00+01:00", end: "2026-11-18T15:01:40+01:00", detail: "memory hit, no re-ask" },
      { id: "s5", name: "backoffice.invoice", channel: "internal", start: "2026-11-18T16:32:00+01:00", end: "2026-11-18T16:40:00+01:00", detail: "draftInvoice, requestApproval (de)" },
    ]},
  ],
};

export function playJourney(): JourneyState {
  return { ...JOURNEY_TEMPLATE, played: true };
}
