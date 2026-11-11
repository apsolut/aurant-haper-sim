// Archive build stub for the realtime voice client: no WebRTC, no OpenAI.
// next.config aliases "@/lib/voice/client" here when NEXT_PUBLIC_ARCHIVE=1.
export type VoiceTurnState = "listening" | "thinking" | "speaking";
export async function prewarmVoiceSession(): Promise<boolean> {
  return false;
}
export async function startVoiceCall(): Promise<{ replay: true; reason: string }> {
  return { replay: true, reason: "Archived demo: live AI disabled." };
}
