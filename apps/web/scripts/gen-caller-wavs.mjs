/**
 * Generate caller WAV files for the fake-microphone live call.
 * Does not print the API key or response bodies that could contain secrets.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const key = process.env.OPENAI_API_KEY;
if (!key) {
  console.error("OPENAI_API_KEY is not set");
  process.exit(1);
}

const outDir = path.resolve(process.argv[2] || "apps/web/public/voice/callers");
fs.mkdirSync(outDir, { recursive: true });

const lines = [
  { id: "huber-1", voice: "alloy", text: "Guten Tag, hier ist Magdalena Huber aus Weidenbruck am See, Seeanger 4, Postleitzahl 00012. Ich möchte eine Beratung für eine Wärmepumpe, am liebsten dienstags nach 14 Uhr." },
  { id: "huber-barge", voice: "alloy", text: "Moment mal, eine kurze Frage: ginge der Termin auch um halb drei?" },
  { id: "huber-2", voice: "alloy", text: "Ja, der Dienstag um halb drei passt gut. Bitte tragen Sie den Termin so ein." },
  { id: "huber-3", voice: "alloy", text: "Vielen Dank, das war alles." },
  { id: "gas-1", voice: "echo", text: "Hallo, hier ist Torben, ich bin in Weidenbruck, Kalmenweg 8. Es stinkt im Keller stark nach Gas. Können Sie sofort jemanden schicken?" },
  { id: "gas-2", voice: "echo", text: "Ja, ich gehe jetzt raus. Was soll ich anrufen?" },
  { id: "dialect-1", voice: "onyx", text: "Servus, i bin da Sepp Stadler aus Pfenning, PLZ 00018. I brauch a Wartung für d'Heizung, könnts mi bitte in der Woche einteilen?" },
  { id: "dialect-2", voice: "onyx", text: "Sorry, I'll switch to English. Tuesday morning is fine if you have a slot." },
  { id: "dialect-3", voice: "onyx", text: "Yes, please book that one. Thank you." },
];

async function tts(line) {
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-4o-mini-tts", voice: line.voice, input: line.text, format: "wav" }),
  });
  if (!res.ok) {
    console.error("tts_failed", line.id, res.status);
    process.exit(1);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const raw = path.join(outDir, `${line.id}-raw.wav`);
  const wav = path.join(outDir, `${line.id}.wav`);
  fs.writeFileSync(raw, buf);
  const ff = spawnSync("ffmpeg", ["-y", "-i", raw, "-ar", "48000", "-ac", "2", "-acodec", "pcm_s16le", wav], { stdio: "pipe" });
  if (ff.status !== 0) {
    console.error("ffmpeg_failed", line.id);
    process.exit(1);
  }
  fs.unlinkSync(raw);
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", wav], { encoding: "utf8" });
  const dur = Number(probe.stdout.trim());
  console.log(line.id, "ok", "dur", dur.toFixed(2), "bytes", fs.statSync(wav).size);
  return { ...line, wav, dur };
}

function silenceFixed(seconds, dest) {
  const ff = spawnSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", String(seconds), "-acodec", "pcm_s16le", dest], { stdio: "pipe" });
  if (ff.status !== 0) {
    console.error("silence_failed", seconds, ff.stderr?.toString().slice(0, 200));
    process.exit(1);
  }
}

function concat(files, dest) {
  const list = dest + ".txt";
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join("\n"));
  const ff = spawnSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-acodec", "pcm_s16le", dest], { stdio: "pipe" });
  fs.unlinkSync(list);
  if (ff.status !== 0) {
    console.error("concat_failed", dest, ff.stderr?.toString().slice(0, 300));
    process.exit(1);
  }
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", dest], { encoding: "utf8" });
  console.log("concat", path.basename(dest), "dur", Number(probe.stdout.trim()).toFixed(2));
}

const parts = [];
for (const line of lines) parts.push(await tts(line));
const byId = Object.fromEntries(parts.map((p) => [p.id, p]));

const sil = (name, s) => {
  const f = path.join(outDir, `sil-${name}.wav`);
  silenceFixed(s, f);
  return f;
};

// Booking + barge-in (~50-55s)
concat([
  sil("pre", 0.6),
  byId["huber-1"].wav,
  sil("h1", 2.2), // agent starts
  byId["huber-barge"].wav, // interrupt mid-answer
  sil("hb", 10.0),
  byId["huber-2"].wav,
  sil("h2", 9.0),
  byId["huber-3"].wav,
  sil("h3", 6.0),
], path.join(outDir, "huber-booking.wav"));

concat([
  sil("gpre", 0.6),
  byId["gas-1"].wav,
  sil("g1", 9.0),
  byId["gas-2"].wav,
  sil("g2", 10.0),
], path.join(outDir, "gas-emergency.wav"));

concat([
  sil("dpre", 0.6),
  byId["dialect-1"].wav,
  sil("d1", 9.0),
  byId["dialect-2"].wav,
  sil("d2", 9.0),
  byId["dialect-3"].wav,
  sil("d3", 8.0),
], path.join(outDir, "dialect-english.wav"));

console.log("done", outDir);
