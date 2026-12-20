import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { randomUUID } from "node:crypto";
import { normalise } from "./results.mjs";
const endpoint = new URL("https://mcp.swiggy.com/food");
let session, pending;
const transport = (authProvider) =>
  new StreamableHTTPClientTransport(endpoint, {
    authProvider,
    fetch: (url, opt) =>
      fetch(url, { ...opt, signal: AbortSignal.timeout(12000) }),
  });
async function open(t) {
  const c = new Client({ name: "Campus Drop", version: "1.0.0" });
  await c.connect(t);
  const { tools } = await c.listTools();
  c.foodTools = tools.map((t) => t.name);
  if (!c.foodTools.includes("search_menu")) {
    await c.close();
    throw Error();
  }
  return c;
}
// Single local presenter. Keep the OAuth flow and tokens only in process memory.
export function mount(app, port) {
  app.get("/connect", async (req, res) => {
    const state = randomUUID(),
      redirectUrl = "http://localhost:" + port + "/callback";
    let target, info, tokens, verifier;
    const provider = {
      redirectUrl,
      state: () => state,
      clientMetadata: {
        client_name: "Campus Drop",
        redirect_uris: [redirectUrl],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      },
      clientInformation: () => info,
      saveClientInformation: (v) => (info = v),
      tokens: () => tokens,
      saveTokens: (v) => (tokens = v),
      saveCodeVerifier: (v) => (verifier = v),
      codeVerifier: () => verifier,
      redirectToAuthorization: (url) => (target = url),
    };
    try {
      session = await open(transport(provider));
      return res.redirect("/?mcp=ok");
    } catch {
      if (!target || target.protocol !== "https:")
        return res.redirect("/?mcp=failed");
      pending = { state, provider, until: Date.now() + 300000 };
      res.redirect(target.href);
    }
  });
  app.get("/callback", async (req, res) => {
    if (
      !pending ||
      Date.now() > pending.until ||
      req.query.state !== pending.state ||
      typeof req.query.code !== "string"
    )
      return res.redirect("/?mcp=failed");
    const t = transport(pending.provider);
    pending = null;
    try {
      await t.finishAuth(req.query.code);
      session = await open(t);
      res.redirect("/?mcp=ok");
    } catch {
      res.redirect("/?mcp=failed");
    }
  });
  app.post("/api/disconnect", async (req, res) => {
    const c = session;
    session = null;
    pending = null;
    await c?.close().catch(() => {});
    res.json({ ok: true });
  });
  app.get("/api/search", async (req, res) => {
    const start = Date.now(),
      query = String(req.query.q || "paneer roll")
        .trim()
        .slice(0, 60);
    const tool = {
      restaurants: "search_restaurants",
      menu: "get_restaurant_menu",
      dishes: "search_menu",
    }[req.query.mode || "dishes"];
    if (
      !["search_restaurants", "get_restaurant_menu", "search_menu"].includes(
        tool,
      )
    )
      return res.sendStatus(400);
    const args = { latitude: 20.2949, longitude: 85.7439 };
    if (tool === "get_restaurant_menu") {
      if (
        typeof req.query.id !== "string" ||
        !req.query.id.trim() ||
        req.query.id.length > 90
      )
        return res.sendStatus(400);
      args.restaurantId = req.query.id;
    } else args.query = query;
    let guest;
    const reply = (payload) =>
      res.json({ ...payload, tool, ms: Date.now() - start });
    try {
      const c = session || (guest = await open(transport()));
      if (!c.foodTools.includes(tool))
        return reply({
          live: false,
          reason: "Discovery tool unavailable",
          items: [],
        });
      const result = await c.callTool({ name: tool, arguments: args });
      reply(normalise(result, tool));
    } catch (e) {
      reply({
        live: false,
        reason: session
          ? "Swiggy request failed. Reconnect to retry."
          : "Sign in for live results.",
        items: [],
      });
    } finally {
      await guest?.close().catch(() => {});
    }
  });
}
export const connected = () => !!session;
