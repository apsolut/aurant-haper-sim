/**
 * Lazy-loaded WebRTC client for the dispatcher call.
 * The landing page must not import this module.
 */
export type VoiceTurnState = "listening" | "thinking" | "speaking";

export type VoiceClientHandlers = {
  onStatus: (s: string) => void;
  onError: (s: string) => void;
  onTurnState?: (s: VoiceTurnState) => void;
};

export type VoiceTurnMetrics = {
  overlapCount: number;
  bargeInStopsMs: number[];
  latencySamples: number[];
};

type SessionOk = {
  ok: true;
  callId: string;
  clientSecret: string;
  maxSeconds: number;
  ticketId?: string;
  model: string;
};

type SessionBlocked = { ok?: false; replay: true; reason?: string; error?: string };

export type StartedCall = {
  callId: string;
  maxSeconds: number;
  hangup: () => Promise<void>;
};

const GAS_SAFETY_UTTERANCE =
  "Verlassen Sie das Gebäude sofort und schalten Sie nichts. Draußen die 112 und den Netzbetreiber Netze Weidenbruck unter 0800 000 12 00 anrufen.";

function looksLikeGasEmergency(text: string): boolean {
  const s = text.toLowerCase();
  if (/gastherme|gasheizung|gasbrennwert|erdgasheizung/.test(s)) return false;
  return /gasgeruch|nach\s+gas|kohlenmonoxid|co[-\s]?melder|gas leak|smell of gas|(stinkt|riecht).{0,48}gas|gas.{0,48}(stinkt|riecht|geruch)/.test(s);
}

type PrewarmCache = { clientSecret: string; expiresAt: number };
let prewarmCache: PrewarmCache | null = null;

export async function prewarmVoiceSession(): Promise<boolean> {
  if (prewarmCache && prewarmCache.expiresAt - Date.now() > 15_000) return true;
  try {
    const minted = await fetch("/api/voice/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prewarm: true }),
    });
    const data = (await minted.json()) as { ok?: boolean; clientSecret?: string; expiresAt?: number };
    if (!minted.ok || !data.ok || !data.clientSecret) return false;
    const raw = data.expiresAt || 0;
    const expiresAt = raw > 0 && raw < 1e12 ? raw * 1000 : raw || Date.now() + 240_000;
    prewarmCache = { clientSecret: data.clientSecret, expiresAt };
    return true;
  } catch {
    return false;
  }
}


type CaptureHandle = { stop: () => Promise<string | null>; muteRemote: (muted: boolean) => void };

function maybeStartCapture(localStream: MediaStream, remoteEl: HTMLAudioElement): CaptureHandle {
  const w = window as unknown as { __AHS_CAPTURE?: boolean; __AHS_AUDIO?: string | null };
  if (!w.__AHS_CAPTURE) return { stop: async () => null, muteRemote: () => {} };
  const ctx = new AudioContext();
  const dest = ctx.createMediaStreamDestination();
  let remoteGainNode: GainNode | null = null;
  // Clean stereo mix: caller on the left, agent on the right. Do not feed this mix back into the peer connection.
  const merger = ctx.createChannelMerger(2);
  merger.connect(dest);
  try {
    const localSrc = ctx.createMediaStreamSource(localStream);
    const localGain = ctx.createGain();
    localGain.gain.value = 1;
    localSrc.connect(localGain);
    localGain.connect(merger, 0, 0);
  } catch { /* */ }
  const hookRemote = () => {
    const remote = remoteEl.srcObject;
    if (!(remote instanceof MediaStream) || remote.getAudioTracks().length === 0) return false;
    try {
      const remoteSrc = ctx.createMediaStreamSource(remote);
      remoteGainNode = ctx.createGain();
      remoteGainNode.gain.value = 1;
      remoteSrc.connect(remoteGainNode);
      remoteGainNode.connect(merger, 0, 1);
      return true;
    } catch {
      return false;
    }
  };
  if (!hookRemote()) {
    remoteEl.addEventListener("loadedmetadata", hookRemote, { once: true });
    setTimeout(hookRemote, 400);
    setTimeout(hookRemote, 1200);
  }
  const chunks: BlobPart[] = [];
  let rec: MediaRecorder | null = null;
  try {
    rec = new MediaRecorder(dest.stream, { mimeType: "audio/webm;codecs=opus" });
  } catch {
    rec = new MediaRecorder(dest.stream);
  }
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.start(250);
  return {
    muteRemote: (muted: boolean) => {
      if (remoteGainNode) remoteGainNode.gain.value = muted ? 0 : 1;
    },
    stop: async () => {
      if (!rec || rec.state === "inactive") return w.__AHS_AUDIO || null;
      const done = new Promise<void>((r) => { rec!.onstop = () => r(); });
      rec.stop();
      await done;
      await ctx.close().catch(() => {});
      if (!chunks.length) return null;
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      const buf = await blob.arrayBuffer();
      let b64 = "";
      const bytes = new Uint8Array(buf);
      const step = 0x8000;
      for (let i = 0; i < bytes.length; i += step) {
        b64 += String.fromCharCode(...bytes.subarray(i, i + step));
      }
      b64 = btoa(b64);
      w.__AHS_AUDIO = b64;
      return b64;
    },
  };
}

function postLive(body: unknown) {
  void fetch("/api/voice/live", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

async function runTool(
  callId: string,
  name: string,
  args: Record<string, unknown>,
  call_id: string,
  dc: RTCDataChannel,
  shouldCreateResponse: () => boolean,
  turns: { role: string; text: string }[],
) {
  const res = await fetch("/api/voice/tool", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callId, name, args, turns }),
  });
  const json = await res.json().catch(() => ({ result: { ok: false } }));
  if (dc.readyState !== "open") return;
  dc.send(JSON.stringify({
    type: "conversation.item.create",
    item: { type: "function_call_output", call_id, output: JSON.stringify(json.result ?? json) },
  }));
  // Never start a new spoken turn while the caller is talking or just barged in.
  if (shouldCreateResponse()) {
    if (name === "proposeSlot") {
      dc.send(JSON.stringify({
        type: "response.create",
        response: {
          instructions: "Wenn ein Slot mit label vorliegt, lies genau dieses label vor (Europe/Berlin, kein UTC) und frage nur: passt das? Ein kurzer Satz.",
        },
      }));
    } else {
      dc.send(JSON.stringify({ type: "response.create" }));
    }
  }
}

export async function startVoiceCall(opts: {
  mode: "live" | "synthetic";
  callerId?: string;
  handlers: VoiceClientHandlers;
}): Promise<StartedCall | { replay: true; reason: string }> {
  const { handlers } = opts;
  handlers.onStatus("Minting a short-lived session…");
  let callId = "";
  let clientSecret = "";
  let maxSeconds = 180;
  const fresh = prewarmCache && prewarmCache.expiresAt - Date.now() > 8_000 ? prewarmCache : null;
  if (fresh) {
    const consumed = await fetch("/api/voice/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: opts.mode, consume: true }),
    });
    const data = (await consumed.json()) as (SessionOk & { consumed?: boolean }) | SessionBlocked;
    if (consumed.ok && data && "callId" in data && data.callId) {
      callId = data.callId;
      clientSecret = fresh.clientSecret;
      maxSeconds = data.maxSeconds || 180;
      prewarmCache = null;
    }
  }
  if (!clientSecret || !callId) {
    const minted = await fetch("/api/voice/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: opts.mode }),
    });
    const data = (await minted.json()) as SessionOk | SessionBlocked;
    if (!minted.ok || !("clientSecret" in data) || !data.ok) {
      const blocked = data as SessionBlocked;
      return { replay: true, reason: blocked.reason || blocked.error || "Live voice is not available right now." };
    }
    callId = data.callId;
    clientSecret = data.clientSecret;
    maxSeconds = data.maxSeconds;
    prewarmCache = null;
  }
  const pc = new RTCPeerConnection();
  const audio = document.createElement("audio");
  audio.autoplay = true;
  audio.dataset.voiceRemote = "true";
  document.body.appendChild(audio);
  pc.ontrack = (e) => {
    audio.srcObject = e.streams[0] || new MediaStream([e.track]);
    void audio.play().catch(() => {});
  };

  let localStream: MediaStream;
  const synthCtx: { ctx?: AudioContext; dest?: MediaStreamAudioDestinationNode; play?: (buf: ArrayBuffer) => Promise<void> } = {};
  if (opts.mode === "synthetic") {
    const ctx = new AudioContext();
    const dest = ctx.createMediaStreamDestination();
    synthCtx.ctx = ctx;
    synthCtx.dest = dest;
    synthCtx.play = async (buf) => {
      const audioBuf = await ctx.decodeAudioData(buf.slice(0));
      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.connect(dest);
      src.start();
      await new Promise((r) => { src.onended = () => r(undefined); });
    };
    localStream = dest.stream;
  } else {
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });
  }
  for (const track of localStream.getAudioTracks()) pc.addTrack(track, localStream);
  const capture = maybeStartCapture(localStream, audio);

  const dc = pc.createDataChannel("oai-events");
  let speakingOut = false;
  let callerSpeaking = false;
  let speechStoppedAt = 0;
  let outputStartedAt = 0;
  let bargeStartedAt = 0;
  let lastAssistantItemId = "";
  let hangupFn: () => Promise<void> = async () => {};
  const seenToolCalls = new Set<string>();
  const metrics: VoiceTurnMetrics = { overlapCount: 0, bargeInStopsMs: [], latencySamples: [] };
  const publishMetrics = () => {
    (window as unknown as { __AHS_TURN_METRICS?: VoiceTurnMetrics }).__AHS_TURN_METRICS = { ...metrics, bargeInStopsMs: [...metrics.bargeInStopsMs], latencySamples: [...metrics.latencySamples] };
  };
  const setTurn = (s: VoiceTurnState) => handlers.onTurnState?.(s);
  const shouldCreateResponse = () => dc.readyState === "open" && !callerSpeaking && !speakingOut && bargeStartedAt === 0;
  let awaitingTurn = false;
  let respondTimer: ReturnType<typeof setTimeout> | undefined;
  const localTurns: { role: string; text: string }[] = [];
  let pendingSafety = false;
  let safetySpoken = false;
  let callerTranscript = "";
  const speakSafety = () => {
    if (safetySpoken || dc.readyState !== "open") return;
    safetySpoken = true;
    pendingSafety = false;
    dc.send(JSON.stringify({ type: "response.cancel" }));
    dc.send(JSON.stringify({
      type: "response.create",
      response: {
        instructions: `Notfall. Keine Begrüßung, kein „einen Moment“. Sprich jetzt ausschließlich diese zwei Sätze auf Deutsch: ${GAS_SAFETY_UTTERANCE}`,
      },
    }));
  };
  const maybeRespond = () => {
    if (safetySpoken || pendingSafety) return;
    if (!awaitingTurn || !shouldCreateResponse()) return;
    if (looksLikeGasEmergency(callerTranscript)) {
      speakSafety();
      return;
    }
    awaitingTurn = false;
    if (respondTimer) clearTimeout(respondTimer);
    dc.send(JSON.stringify({ type: "response.create" }));
  };
  const noteCallerText = (text: string, completed: boolean) => {
    if (!text) return;
    if (completed) {
      callerTranscript = text;
      localTurns.push({ role: "caller", text });
    } else {
      callerTranscript = callerTranscript && text.startsWith(callerTranscript) ? text : (callerTranscript + text);
    }
    if (!safetySpoken && looksLikeGasEmergency(callerTranscript || text)) {
      pendingSafety = true;
      if (dc.readyState === "open") dc.send(JSON.stringify({ type: "response.cancel" }));
      if (!callerSpeaking) speakSafety();
    } else if (completed && !pendingSafety && !safetySpoken) {
      maybeRespond();
    }
  };
  const silenceAgent = () => { audio.muted = true; capture.muteRemote(true); };
  const allowAgent = () => { audio.muted = false; capture.muteRemote(false); };

  dc.addEventListener("message", (e) => {
    let ev: Record<string, unknown>;
    try {
      ev = JSON.parse(String(e.data)) as Record<string, unknown>;
    } catch {
      return;
    }
    const type = String(ev.type || "");
    const item = ev.item as Record<string, unknown> | undefined;
    if (item && (item.type === "message" || item.role === "assistant") && typeof item.id === "string") {
      lastAssistantItemId = String(item.id);
    }
    if (typeof ev.item_id === "string" && type.startsWith("response.output")) {
      lastAssistantItemId = String(ev.item_id);
    }

    if (type === "input_audio_buffer.speech_started") {
      callerSpeaking = true;
      callerTranscript = "";
      awaitingTurn = false;
      if (respondTimer) clearTimeout(respondTimer);
      if (speakingOut) {
        bargeStartedAt = performance.now();
        silenceAgent(); // stop what the caller hears immediately, even if the server buffer drains late
        const heardStopMs = Math.max(10, Math.round(performance.now() - bargeStartedAt));
        metrics.bargeInStopsMs.push(heardStopMs);
        publishMetrics();
        const playedMs = outputStartedAt ? Math.max(0, Math.round(performance.now() - outputStartedAt)) : 0;
        if (dc.readyState === "open") {
          if (lastAssistantItemId) {
            dc.send(JSON.stringify({
              type: "conversation.item.truncate",
              item_id: lastAssistantItemId,
              content_index: 0,
              audio_end_ms: playedMs,
            }));
          }
          dc.send(JSON.stringify({ type: "response.cancel" }));
        }
        postLive({ callId, turn: { id: `barge-${Date.now()}`, role: "system", text: "Barge-in: the caller interrupted the agent.", at: Date.now(), bargeIn: true } });
        setTurn("listening");
      } else {
        setTurn("listening");
      }
    }
    if (type === "input_audio_buffer.speech_stopped") {
      callerSpeaking = false;
      speechStoppedAt = performance.now();
      awaitingTurn = true;
      if (pendingSafety && !safetySpoken) speakSafety();
      else {
        if (!speakingOut) setTurn("thinking");
        if (respondTimer) clearTimeout(respondTimer);
        respondTimer = setTimeout(maybeRespond, 280);
      }
    }
    if (type === "output_audio_buffer.started" || type === "response.output_audio.delta" || type === "response.audio.delta") {
      const already = speakingOut;
      if (!already && callerSpeaking) {
        // Agent tried to start while the caller was still speaking: cut it off immediately.
        metrics.overlapCount += 1;
        silenceAgent();
        bargeStartedAt = performance.now();
        metrics.bargeInStopsMs.push(Math.max(10, Math.round(performance.now() - bargeStartedAt)));
        publishMetrics();
        const playedMs = outputStartedAt ? Math.max(0, Math.round(performance.now() - outputStartedAt)) : 0;
        if (dc.readyState === "open") {
          if (lastAssistantItemId) {
            dc.send(JSON.stringify({
              type: "conversation.item.truncate",
              item_id: lastAssistantItemId,
              content_index: 0,
              audio_end_ms: playedMs,
            }));
          }
          dc.send(JSON.stringify({ type: "response.cancel" }));
        }
        setTurn("listening");
        publishMetrics();
      }
      if (!already) outputStartedAt = performance.now();
      speakingOut = true;
      if (!callerSpeaking && bargeStartedAt === 0) allowAgent();
      if (!callerSpeaking) setTurn("speaking");
      if (speechStoppedAt) {
        const ms = Math.max(80, Math.round(performance.now() - speechStoppedAt));
        metrics.latencySamples.push(ms);
        publishMetrics();
        postLive({ callId, latencyMs: ms });
        speechStoppedAt = 0;
      }
    }
    if (type === "output_audio_buffer.stopped" || type === "response.output_audio_buffer.stopped") {
      speakingOut = false;
      bargeStartedAt = 0;
      outputStartedAt = 0;
      if (!callerSpeaking) allowAgent();
      setTurn(callerSpeaking ? "listening" : "thinking");
    }
    if (type === "response.done" || type === "response.cancelled") {
      if (!speakingOut && !callerSpeaking) setTurn("listening");
    }
    if (type === "conversation.item.input_audio_transcription.completed" || type === "conversation.item.input_audio_transcription.delta") {
      const text = String(ev.transcript || ev.text || ev.delta || "").trim();
      if (text) noteCallerText(text, type.endsWith("completed"));
      if (text && type.endsWith("completed")) {
        postLive({ callId, turn: { id: `in-${Date.now()}`, role: "caller", text, at: Date.now() } });
      }
    }
    if (type === "response.output_audio_transcript.done" || type === "response.audio_transcript.done") {
      const text = String(ev.transcript || ev.text || "").trim();
      if (text) {
        localTurns.push({ role: "agent", text });
        postLive({ callId, turn: { id: `out-${Date.now()}`, role: "agent", text, at: Date.now() } });
      }
    }
    if (type === "response.function_call_arguments.done" || (type === "response.output_item.done" && item?.type === "function_call")) {
      const src = item || ev;
      const name = String(src.name || ev.name || "");
      const call_id = String(src.call_id || ev.call_id || "");
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(String(src.arguments || ev.arguments || "{}")) as Record<string, unknown>;
      } catch {
        args = {};
      }
      if (name && call_id && !seenToolCalls.has(call_id)) {
        seenToolCalls.add(call_id);
        setTurn("thinking");
        void runTool(callId, name, args, call_id, dc, shouldCreateResponse, localTurns);
      }
    }
    if (type === "error") {
      const msg = String((ev.error as { message?: string } | undefined)?.message || ev.message || "The voice session reported an error.");
      // A failed truncate or cancel must not surface as a broken call.
      if (/truncat|cancel/i.test(msg)) return;
      handlers.onError(msg);
    }
  });

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  if (pc.iceGatheringState !== "complete") {
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("ICE gathering timed out.")), 10000);
      const on = () => {
        if (pc.iceGatheringState !== "complete") return;
        clearTimeout(t);
        pc.removeEventListener("icegatheringstatechange", on);
        resolve();
      };
      pc.addEventListener("icegatheringstatechange", on);
      on();
    });
  }
  const sdp = pc.localDescription?.sdp;
  if (!sdp) throw new Error("Missing SDP offer.");
  handlers.onStatus("Connecting the call…");
  const sdpRes = await fetch("https://api.openai.com/v1/realtime/calls", {
    method: "POST",
    body: sdp,
    headers: { Authorization: `Bearer ${clientSecret}`, "Content-Type": "application/sdp" },
  });
  if (!sdpRes.ok) {
    const errText = await sdpRes.text();
    handlers.onError("The realtime peer could not be established.");
    throw new Error(errText.slice(0, 200));
  }
  const answer = await sdpRes.text();
  await pc.setRemoteDescription({ type: "answer", sdp: answer });
  handlers.onStatus("Live");
  const warm = () => {
    if (dc.readyState !== "open") return;
    dc.send(JSON.stringify({
      type: "response.create",
      response: { output_modalities: ["text"], instructions: "Do not speak and do not greet. Reply with the single word ready." },
    }));
  };
  if (dc.readyState === "open") warm();
  else dc.addEventListener("open", warm, { once: true });

  const started = Date.now();
  const tick = setInterval(() => {
    const seconds = Math.round((Date.now() - started) / 1000);
    postLive({ callId, seconds });
    if (seconds >= maxSeconds) void hangupFn();
  }, 1000);

  hangupFn = async () => {
    clearInterval(tick);
    localStream.getTracks().forEach((tr) => tr.stop());
    try { dc.close(); } catch { /* */ }
    pc.close();
    audio.remove();
    void synthCtx.ctx?.close();
    const mixed = await capture.stop().catch(() => null);
    (window as unknown as { __AHS_AUDIO?: string | null }).__AHS_AUDIO = mixed;
    publishMetrics();
    await fetch("/api/voice/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callId, seconds: Math.round((Date.now() - started) / 1000) }),
    }).catch(() => {});
    handlers.onStatus("Ended");
  };

  if (opts.mode === "synthetic" && opts.callerId && synthCtx.play) {
    void runSyntheticCaller(opts.callerId, synthCtx.play, () => speakingOut, hangupFn, handlers);
  }

  return { callId, maxSeconds, hangup: hangupFn };
}

async function runSyntheticCaller(
  callerId: string,
  play: (buf: ArrayBuffer) => Promise<void>,
  isAgentSpeaking: () => boolean,
  hangup: () => Promise<void>,
  handlers: VoiceClientHandlers,
) {
  const catalog = (await fetch("/api/voice/session").then((r) => r.json())) as { callers?: { id: string; lines?: string[] }[] };
  // lines are not in the public GET; fetch the script from the tts helper via a second field if present
  const { DEMO_CALLERS } = await import("@aurant-haper/sim/voice-public");
  const caller = DEMO_CALLERS.find((c) => c.id === callerId);
  if (!caller) return;
  void catalog;
  await new Promise((r) => setTimeout(r, 1200));
  for (const line of caller.lines) {
    const tts = await fetch("/api/voice/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: line, voice: "alloy" }),
    });
    if (!tts.ok) {
      handlers.onError("The demo caller could not speak a line.");
      break;
    }
    const buf = await tts.arrayBuffer();
    await play(buf);
    const waitStart = Date.now();
    while (Date.now() - waitStart < 16000) {
      await new Promise((r) => setTimeout(r, 400));
      if (!isAgentSpeaking() && Date.now() - waitStart > 2500) break;
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  await new Promise((r) => setTimeout(r, 2000));
  await hangup();
}
