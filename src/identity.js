function parsePossibleJson(value) {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}
export function collectAgentIds(value, found = []) {
  value = parsePossibleJson(value);
  if (Array.isArray(value)) {
    for (const item of value) collectAgentIds(item, found);
  } else if (value && typeof value === "object") {
    if (value.agent && typeof value.agent === "object" && value.agent.id !== undefined) found.push(String(value.agent.id));
    for (const [key, item] of Object.entries(value)) {
      if (key === "agent_id" || key === "agentId") found.push(String(item));
      else if (key !== "agent") collectAgentIds(item, found);
    }
  }
  return found;
}
