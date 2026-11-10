export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.AURANT_CLOCK === "external") {
      console.log("[web] AURANT_CLOCK=external — not starting an in-process simulation clock");
      return;
    }
    const { getRuntime } = await import("@aurant-haper/sim");
    getRuntime();
  }
}
