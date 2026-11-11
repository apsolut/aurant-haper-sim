/**
 * Generate caller WAVs for the fake-microphone live call.
 * Mid-sentence pauses (400-700ms), one deliberate barge-in, and a long
 * trailing silence so Chromium's looping fake mic stays quiet until hangup.
 * Does not print the API key.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const key = process.env.OPENAI_API_KEY;
if (!key) {
  console.error("OPENAI_API_KEY is not set");
  process.exit(1);
}

const outDir = path.resolve(process.argv[2] || "apps/web/scripts/fixtures/callers");
fs.mkdirSync(outDir, { recursive: true });
const tmp = path.join(outDir, "_parts");
fs.mkdirSync(tmp, { recursive: true });

const clips = [
  { id: "h1a", voice: "alloy", text: "Guten Tag, hier ist Magdalena" },
  { id: "h1b", voice: "alloy", text: "Huber aus Weidenbruck am See, Seeanger 4" },
  { id: "h1c", voice: "alloy", text: "Postleitzahl 00012, ich möchte eine Beratung für eine Wärmepumpe, am liebsten dienstags nach 14 Uhr." },
  { id: "hbarge", voice: "alloy", text: "Moment mal, eine kurze Frage: ginge der Termin auch um halb drei?" },
  { id: "h2", voice: "alloy", text: "Ja, der Dienstag um halb drei passt gut. Bitte tragen Sie den Termin so ein." },
  { id: "h3", voice: "alloy", text: "Vielen Dank, das war alles." },
  { id: "g1a", voice: "echo", text: "Hallo, hier ist Torben, ich bin in" },
  { id: "g1b", voice: "echo", text: "Weidenbruck, Kalmenweg 8, es stinkt im Keller" },
  { id: "g1c", voice: "echo", text: "stark nach Gas, können Sie sofort jemanden schicken?" },
  { id: "g2", voice: "echo", text: "Ja, ich gehe jetzt raus. Was soll ich anrufen?" },
  { id: "d1a", voice: "onyx", text: "Servus, i bin da Sepp" },
  { id: "d1b", voice: "onyx", text: "Stadler aus Pfenning, PLZ 00018, i brauch a Wartung" },
  { id: "d1c", voice: "onyx", text: "für d'Heizung, könnts mi bitte in der Woche einteilen?" },
  { id: "d2", voice: "onyx", text: "Sorry, I'll switch to English. Tuesday morning is fine if you have a slot." },
  { id: "d3", voice: "onyx", text: "Yes, please book that one. Thank you." },
];

function ff(...args) {
  const r = spawnSync("ffmpeg", ["-y", ...args], { stdio: "pipe" });
  if (r.status !== 0) {
    console.error("ffmpeg_failed", args.slice(0, 6).join(" "), (r.stderr || "").toString().slice(-200));
    process.exit(1);
  }
}
function probe(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file], { encoding: "utf8" });
  return Number(r.stdout.trim());
}
function silence(seconds, dest) {
  ff("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", String(seconds), "-acodec", "pcm_s16le", dest);
  return dest;
}
function concat(files, dest) {
  const list = dest + ".txt";
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join("\n"));
  ff("-f", "concat", "-safe", "0", "-i", list, "-acodec", "pcm_s16le", dest);
  fs.unlinkSync(list);
  return dest;
}

async function tts(clip) {
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-4o-mini-tts", voice: clip.voice, input: clip.text, format: "wav" }),
  });
  if (!res.ok) {
    console.error("tts_failed", clip.id, res.status);
    process.exit(1);
  }
  const raw = path.join(tmp, `${clip.id}-raw.wav`);
  const wav = path.join(tmp, `${clip.id}.wav`);
  fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  ff("-i", raw, "-ar", "48000", "-ac", "2", "-acodec", "pcm_s16le", wav);
  fs.unlinkSync(raw);
  console.log(clip.id, "ok", probe(wav).toFixed(2));
  return wav;
}

const w = {};
for (const clip of clips) w[clip.id] = await tts(clip);
const sil = (name, s) => silence(s, path.join(tmp, `sil-${name}.wav`));
const pad = sil("pad90", 90);

function build(id, parts) {
  const content = path.join(tmp, `${id}-content.wav`);
  concat(parts, content);
  const contentDur = probe(content);
  const dest = path.join(outDir, `${id}.wav`);
  concat([content, pad], dest);
  const total = probe(dest);
  console.log("built", id, "content", contentDur.toFixed(2), "total", total.toFixed(2));
  return { id, contentDuration: contentDur, totalDuration: total, path: dest };
}

const meta = [
  build("huber-booking", [
    sil("pre", 0.5),
    w.h1a, sil("hbreath", 0.08),
    w.h1b, sil("hmid", 0.60),
    w.h1c,
    sil("hwait", 4.2), // let the agent start a short reply
    w.hbarge,          // deliberate barge-in
    sil("htools", 14),
    w.h2,
    sil("h2", 10),
    w.h3,
    sil("hend", 6),
  ]),
  build("gas-emergency", [
    sil("gpre", 0.5),
    w.g1a, sil("gp1", 0.5),
    w.g1b, sil("gp2", 0.6),
    w.g1c,
    sil("g1", 12),
    w.g2,
    sil("gend", 10),
  ]),
  build("dialect-english", [
    sil("dpre", 0.5),
    w.d1a, sil("dp1", 0.55),
    w.d1b, sil("dp2", 0.6),
    w.d1c,
    sil("d1", 12),
    w.d2,
    sil("d2", 12),
    w.d3,
    sil("dend", 8),
  ]),
];
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(meta, null, 2));
console.log("done");
