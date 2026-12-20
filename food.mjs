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
// Local demos share one presenter's account. Hosted OAuth is scoped to
// each browser's encrypted, HttpOnly session and survives a cold start.
function credentials(data) {
  const { redirectUrl, state } = data;
  return {
    redirectUrl,
    state: () => state,
    clientMetadata: {
      client_name: "Campus Drop",
      redirect_uris: [redirectUrl],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    clientInformation: () => data.info,
    saveClientInformation: (v) => {
      data.info = v;
    },
    tokens: () => data.tokens,
    saveTokens: (v) => {
      data.tokens = v;
    },
    saveCodeVerifier: (v) => {
      data.verifier = v;
    },
    codeVerifier: () => data.verifier,
    redirectToAuthorization: (url) => {
      data.target = url.href;
    },
  };
}
export function mount(app, port) {
  app.get("/connect", async (req, res) => {
    const data = {
      state: randomUUID(),
      until: Date.now() + 300000,
      redirectUrl:
        (req.review ? "https://" + req.hostname : "http://localhost:" + port) +
        "/callback",
    };
    try {
      const c = await open(transport(credentials(data)));
      if (req.review) {
        req.review.food = data;
        await req.review.save();
        await c.close();
      } else session = c;
      return res.redirect("/?mcp=ok");
    } catch {
      if (!data.target || new URL(data.target).protocol !== "https:")
        return res.redirect("/?mcp=failed");
      const target = data.target;
      delete data.target;
      if (req.review) {
        req.review.pending = data;
        await req.review.save();
      } else pending = data;
      res.redirect(target);
    }
  });
  app.get("/callback", async (req, res) => {
    const data = req.review ? req.review.pending : pending;
    if (
      !data ||
      Date.now() > data.until ||
      req.query.state !== data.state ||
      typeof req.query.code !== "string"
    )
      return res.redirect("/?mcp=failed");
    const t = transport(credentials(data));
    if (req.review) delete req.review.pending;
    else pending = null;
    try {
      await t.finishAuth(req.query.code);
      const c = await open(t);
      if (req.review) {
        delete data.state;
        delete data.until;
        delete data.verifier;
        req.review.food = data;
        await req.review.save();
        await c.close();
      } else session = c;
      res.redirect("/?mcp=ok");
    } catch {
      res.redirect("/?mcp=failed");
    }
  });
  app.post("/api/disconnect", async (req, res) => {
    if (req.review) {
      delete req.review.food;
      delete req.review.pending;
      await req.review.save();
    } else {
      const c = session;
      session = pending = null;
      await c?.close().catch(() => {});
    }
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
      const auth = req.review?.food;
      const oldToken = auth?.tokens?.access_token;
      const c =
        (!req.review && session) ||
        (guest = await open(transport(auth ? credentials(auth) : undefined)));
      if (!c.foodTools.includes(tool))
        return reply({
          live: false,
          reason: "Discovery tool unavailable",
          items: [],
        });
      const result = await c.callTool({ name: tool, arguments: args });
      if (auth && oldToken !== auth.tokens?.access_token)
        await req.review.save();
      reply(normalise(result, tool));
    } catch (e) {
      reply({
        live: false,
        reason: connected(req)
          ? "Swiggy request failed. Reconnect to retry."
          : "Sign in for live results.",
        items: [],
      });
    } finally {
      await guest?.close().catch(() => {});
    }
  });
}
export const connected = (req) =>
  req.review ? !!req.review.food?.tokens : !!session;
