import { bindTools, TOOL_NAMES } from "../agent/tools.js";
import type { Crm } from "../crm.js";
import type { ToolName } from "../types.js";

export function invokeIntegrationTool(
  crm: Crm,
  name: string,
  args: Record<string, unknown> = {},
  ctx: { ticketId?: string; simTime?: string } = {},
): { ok: true; name: ToolName; result: unknown } | { ok: false; error: string } {
  if (!(TOOL_NAMES as string[]).includes(name)) {
    return { ok: false, error: `unknown tool: ${name}` };
  }
  const tools = bindTools(crm, {
    ticketId: String(ctx.ticketId || args.ticketId || ""),
    simTime: ctx.simTime || new Date().toISOString(),
  });
  const fn = tools[name as ToolName];
  const result = fn(args);
  return { ok: true, name: name as ToolName, result };
}
