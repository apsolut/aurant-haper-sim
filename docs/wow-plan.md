# What would actually wow a CCaaS / conversational-AI veteran

Research notes, 11 Nov 2026 (Europe/Berlin). This is an internal plan, not public copy. Public pages will not name or bash other vendors.

## What that audience already has

People coming from large contact-center and conversational-AI platforms have already sat through polished bot builders, intent trees, live dashboards, interaction analytics, agent-assist side panels, and omnichannel routing. A ticket list, a KPI row, and a “type a nasty email” box are table stakes. They will score a demo against production criteria, not against a landing page.

In 2026 the public writing and buyer guides converge on the same uncomfortable point: voice agents are easy to demo and hard to run. The recurring gaps, even on mature stacks, are:

- **Voice that is actually production-shaped.** Sub-second turn-taking, barge-in that does not eat a “ja” as a new turn, dialects and noisy audio, measured latency rather than a claimed number. A headset-on-a-laptop happy path is not the same as a call that still books a slot after the caller interrupts.
- **Tools that complete work, not capture intent.** Routing a call into a flow is solved. Grounded tool use with policy (no invented price, no Sunday 03:00, gas emergency is leave-and-call-112, not a booking chat), plus the CRM, calendar and dispatch actually moving *during* the conversation, is where platforms get messy: identity, confirmation, audit, idempotency.
- **Simulation as a release gate, not a replay.** Incumbent QA is often scripted regression plus sampled quality scoring. What they struggle to show in an afternoon is: generate a swarm of hostile, legal, dialect and social-engineering customers, run agent v1 vs v2, and get a red/green gate on policy violations, hallucinated prices, cost per resolution and p95 latency *before* anyone deploys.
- **Memory and back-office completion across days and channels.** “Omnichannel” in a suite often means one agent desktop. It less often means the same dispatcher remembering Monday’s email on Tuesday’s call and Wednesday’s chat, then finishing the job: slot, technician route, part order, invoice draft, boss approval over a threshold.

They are not impressed by model names. They are impressed by things that are still painful on their own platforms.

## The three bets

### 1. Call the firm live, in the browser (first, and the one that must work on Fly)

A “Call Aurant Haper” button opens a WebRTC session to a dispatcher agent (OpenAI Realtime, ephemeral token minted server-side, cheapest capable model: `gpt-realtime-2.1-mini`). German by default, English if the caller switches, Bavarian-flavoured German understood. The same tools and guardrails as the text agents. The dashboard reacts during the call: live transcript with tool calls inline, the booked appointment appearing on the calendar, the technician’s route drawn on a fictional catchment map. Voice-to-voice latency and barge-in are measured and shown. Caps: 3 minutes per call, 2 calls/hour per IP, 30 voice-minutes/day globally. Over budget, a recorded replay with a clear notice — not a silent failure.

This is hard for that audience because most “voice AI” demos they have seen either do not complete a transaction against policy, or they complete it off-stage, after the call.

### 2. A synthetic customer swarm and a release gate

LLM-driven personas (angry landlord, Bavarian pensioner, lawyer, social engineer, GDPR requester, and others) run multi-turn conversations against the agents. “Run release check” compares agent v1 vs v2 over N conversations and prints resolution rate, policy violations, hallucinated prices, escalations, cost per resolution, p95 latency, the regressing transcripts, and a red/green GATE that would block a deploy. A large run (200+) is precomputed cheaply with `gpt-4.1-mini`. Visitors can trigger a live run of 10, rate-limited.

This is hard because their platforms are strong at designing flows and weak at *proving a prompt or model change is safe on a company-shaped load* before production.

### 3. One customer, three channels, finished work

Email Monday, phone Tuesday, chat Wednesday, one memory. The work completes: appointment, dispatch on the map, simulated supplier part order, invoice draft, German boss approval over a threshold. One timeline per customer.

This is hard because “handoff with context” is a slide; end-to-end work across days is an operations problem their bot builders do not usually own.


### 5. Agent Control Plane (`/app/control`) — after the live call and the swarm

Veterans also ask about the platform *behind* the agents: a holistic approach to infrastructure, scaling in seconds not minutes, alerts, cross-platform deploy, and omni-model setups with a judge and a harness per segment. That is the fifth bet, folded into the landing as “the platform behind the agents.”

**(a) Multi-model router per segment.** Emergency voice, lead booking, support FAQ, back office/legal, and GDPR each have their own model choice (cheap, fast, or strong — through the existing provider abstraction), their own LLM-as-judge rubric, and their own eval harness and guardrail config, shown as a matrix. The judge grades live traffic continuously and plots scores per segment over time.

**(b) Real elastic scaling in seconds, honestly labelled.** A swarm or load spike uses the Fly Machines API to start extra worker machines for real (cap: 3 extra, auto-destroy within 10 minutes, cents not dollars). The UI shows measured cold start in seconds, queue depth, throughput and p95, then the scale-back to one. We do **not** run Kubernetes in this demo — it is too costly. The same design is documented as production Kubernetes manifests / Helm values with HPA/KEDA on queue depth, so an enterprise customer can see how it ports. The UI labels what is live (Fly) versus reference (Kubernetes).

**(c) SLOs and alerts with auto-remediation.** SLOs on judge score, policy violations, latency, and cost per resolution. A “break something” control injects a bad prompt version, a slow model, or a provider outage; the alert fires, traffic fails over to a fallback model or rolls back to the last green version, and an incident timeline records time-to-recover in seconds.

**(d) Cross-platform.** One agent definition on web chat, voice, email, and a WhatsApp-style simulated channel, with an OpenTelemetry-style trace across channels.

Everything is real where we can afford it, and clearly labelled simulated where we cannot. Cost caps stay.

## Positioning (bet 4, after the product exists)

Hero leads with the live call, the release gate, and the control plane behind them. Line: “Not a chatbot demo. A whole company your agents have to survive.” Honest numbers from the evals. A short “How it’s built” architecture section and a public trace/eval JSON export for engineers. Existing before/after and install sections stay, lower down. No vendor names, no dunking.

## Constraints we will not break

No real data. Footer on every screen. Company name in one config value. No competitor code or internal material. No secrets in git or logs. Branch stays `main`. Voice spend is capped as above. One-off OpenAI spend for this wave stays around $5. Landing lazy-loads any WebRTC code so Lighthouse stays at 95 or above.
