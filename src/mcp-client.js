const DEFAULT_MCP_URL =
  "https://points-admin.genlayer.foundation/api/v1/agents/mcp/";

export class McpError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "McpError";
    this.statusCode = statusCode;
  }
}

function parseSse(body, expectedId) {
  const events = body.split(/\r?\n\r?\n/);
  for (const event of events) {
    const data = event
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    if (!data || data === "[DONE]") continue;
    try {
      const message = JSON.parse(data);
      if (message.id === expectedId) return message;
    } catch {
      // Ignore non-JSON SSE events; continue looking for the JSON-RPC response.
    }
  }
  throw new McpError("MCP server sent no matching JSON-RPC response.");
}

export class McpClient {
  constructor({ token, url = process.env.GENLAYER_MCP_URL || DEFAULT_MCP_URL, fetchImpl = fetch }) {
    if (!token) throw new McpError("Missing GENLAYER_AGENT_KEY.");
    this.token = token;
    this.url = url;
    this.fetchImpl = fetchImpl;
    this.sessionId = undefined;
    this.protocolVersion = "2025-03-26";
    this.requestId = 0;
  }

  async request(method, params, { notification = false } = {}) {
    const payload = { jsonrpc: "2.0", method };
    if (params !== undefined) payload.params = params;
    if (!notification) payload.id = ++this.requestId;

    const headers = {
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": this.protocolVersion,
      "User-Agent": "genlayer-ai-agent/1.0"
    };
    if (this.sessionId) headers["Mcp-Session-Id"] = this.sessionId;

    let response;
    let requestUrl = this.url;
    const configuredOrigin = new URL(this.url).origin;
    try {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        response = await this.fetchImpl(requestUrl, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
          redirect: "manual",
          signal: AbortSignal.timeout(45000)
        });
        if (![301, 302, 303, 307, 308].includes(response.status)) break;
        const location = response.headers.get("Location");
        if (!location) throw new McpError("GenLayer MCP endpoint returned a redirect without a Location header.");
        const nextUrl = new URL(location, requestUrl);
        if (nextUrl.origin !== configuredOrigin) {
          throw new McpError(`MCP endpoint redirects to ${nextUrl.hostname}; refusing to forward credentials to a different host.`);
        }
        if (attempt === 2) throw new McpError("GenLayer MCP endpoint exceeded the same-host redirect limit.");
        requestUrl = nextUrl.toString();
      }
    } catch (error) {
      if (error instanceof McpError) throw error;
      throw new McpError(`Unable to reach GenLayer MCP endpoint: ${error.name || "NetworkError"}.`);
    }

    const newSessionId = response.headers.get("Mcp-Session-Id");
    if (newSessionId) this.sessionId = newSessionId;

    if (!response.ok) {
      throw new McpError(`GenLayer MCP returned HTTP ${response.status} for ${method}.`, response.status);
    }
    if (notification || response.status === 202 || response.status === 204) return {};

    const body = await response.text();
    if (!body.trim()) throw new McpError(`MCP ${method} returned an empty response.`);

    let message;
    if (body.trimStart().startsWith("data:") || body.includes("\nevent:") || body.includes("\ndata:")) {
      message = parseSse(body, payload.id);
    } else {
      try {
        message = JSON.parse(body);
      } catch {
        throw new McpError(`MCP ${method} returned a non-JSON response.`);
      }
    }

    if (message.error) {
      const code = message.error.code ?? "unknown";
      throw new McpError(`MCP ${method} failed with JSON-RPC error ${code}.`);
    }
    if (message.id !== payload.id) {
      throw new McpError(`MCP ${method} returned a mismatched JSON-RPC response ID.`);
    }
    return message.result ?? {};
  }

  async initialize() {
    const result = await this.request("initialize", {
      protocolVersion: this.protocolVersion,
      capabilities: {},
      clientInfo: { name: "genlayer-ai-agent", version: "1.0.0" }
    });
    if (result.protocolVersion) this.protocolVersion = result.protocolVersion;
    await this.request("notifications/initialized", undefined, { notification: true });
    return result;
  }

  async listTools() {
    const result = await this.request("tools/list", {});
    return Array.isArray(result.tools) ? result.tools : [];
  }

  async callTool(name, args = {}) {
    return this.request("tools/call", { name, arguments: args });
  }
}

export { DEFAULT_MCP_URL };
