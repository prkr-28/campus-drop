import "dotenv/config";
import { fileURLToPath } from "node:url";
import express from "express";
import { MongoClient } from "mongodb";
import { z } from "zod";
import { init, apply, partners, partner } from "./model.mjs";
import { mount, connected } from "./food.mjs";
const app = express(),
  port = Number(process.env.PORT || 4173);
const uri = process.env.MONGODB_URI;
let runs,
  studies,
  temp = new Map(partners.map((p) => [p.id, init(p.id)])),
  answers = [];
const key = (restaurant) => "dinner-v2-" + restaurant;
const restaurantId = (req) => req.query.restaurant ?? partners[0].id;
if (uri) {
  try {
    if (
      !uri.startsWith("mongodb+srv://") ||
      !new URL(uri).hostname.endsWith(".mongodb.net")
    )
      throw Error();
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    const db = client.db();
    runs = db.collection("campus_drop_sessions");
    studies = db.collection("campus_drop_validation");
    for (const p of partners)
      await runs.updateOne(
        { _id: key(p.id) },
        { $setOnInsert: init(p.id) },
        { upsert: true },
      );
  } catch {
    console.error(
      "Atlas unavailable. Check the URI, credentials, IP access and network.",
    );
    process.exit(1);
  }
}
const read = async (restaurant) =>
  runs
    ? runs.findOne({ _id: key(restaurant) })
    : structuredClone(temp.get(restaurant));
const view = (s) => ({
  ...s,
  connected: connected(),
  db: runs ? "MongoDB Atlas" : "Temporary session",
});
app.use((req, res, next) => {
  if (
    !["127.0.0.1", "localhost"].includes(req.hostname) ||
    (req.headers.origin &&
      !["http://localhost:" + port, "http://127.0.0.1:" + port].includes(
        req.headers.origin,
      ))
  )
    return res.sendStatus(403);
  if (req.method === "POST" && !req.is("application/json"))
    return res.sendStatus(415);
  res.set("Cache-Control", "no-store");
  res.set("Referrer-Policy", "no-referrer");
  next();
});
app.use(express.json({ limit: "6kb" }));
mount(app, port);
app.use("/api", (req, res, next) =>
  partner(restaurantId(req))
    ? next()
    : res.status(400).json({ error: "Unknown restaurant." }),
);
app.get("/api/state", async (req, res) =>
  res.json(view(await read(restaurantId(req)))),
);
app.post("/api/action", async (req, res) => {
  const restaurant = restaurantId(req),
    id = key(restaurant),
    s = await read(restaurant),
    v = s.version;
  if (req.body.version !== v)
    return res
      .status(409)
      .json({ error: "The pool changed. Check the new total and retry." });
  let next;
  try {
    next = apply(s, req.body);
  } catch (e) {
    return res.status(400).json({
      error:
        e instanceof z.ZodError ? "Check the fields and try again." : e.message,
    });
  }
  if (runs) {
    const r = await runs.replaceOne(
      { _id: id, version: v },
      { ...next, _id: id },
    );
    if (!r.modifiedCount)
      return res
        .status(409)
        .json({ error: "Please retry with the latest pool." });
  } else temp.set(restaurant, next);
  res.json(view(next));
});
app.post("/api/study", async (req, res) => {
  const doc = z
    .object({
      choice: z.enum(["Solo", "Drop", "Runner", "None"]),
      reason: z.enum(["Price", "Timing", "Distance", "Trust", "Mess"]),
    })
    .safeParse(req.body);
  if (!doc.success)
    return res.status(400).json({ error: "Select both answers." });
  const pool = await read(restaurantId(req));
  const row = {
    ...doc.data,
    restaurant: pool.restaurant,
    minimum: pool.minimum,
    capacity: pool.capacity,
    date: new Date().toISOString().slice(0, 10),
  };
  if (studies) await studies.insertOne(row);
  else answers.push(row);
  res.json({ ok: true });
});
app.get("/api/results", async (req, res) =>
  res.json(
    studies
      ? await studies
          .find(
            {},
            {
              projection: {
                _id: 0,
                choice: 1,
                reason: 1,
                date: 1,
                restaurant: 1,
                minimum: 1,
                capacity: 1,
              },
            },
          )
          .toArray()
      : answers,
  ),
);
// Shortlists are proposals only. No write calls to Swiggy.
const proposals = new Map();
app.get("/api/plans", async (req, res) =>
  res.json(
    runs
      ? await runs
          .find(
            { kind: "plan" },
            {
              projection: {
                _id: 0,
                shop: 1,
                dish: 1,
                minimum: 1,
                capacity: 1,
                source: 1,
              },
            },
          )
          .limit(50)
          .toArray()
      : Array.from(proposals.values()),
  ),
);
app.post("/api/plans", async (req, res) => {
  const number = z.number().int().positive();
  const parsed = z
    .object({
      shop: z.string().trim().min(1).max(140),
      dish: z.string().trim().min(1).max(140),
      source: z.enum(["sample", "Swiggy Food"]),
      minimum: number,
      capacity: number,
    })
    .safeParse(req.body);
  if (!parsed.success || parsed.data.minimum > parsed.data.capacity)
    return res
      .status(400)
      .json({ error: "Check your proposed minimum and capacity." });
  const doc = parsed.data,
    id = "plan:" + doc.shop;
  if (runs)
    await runs.updateOne(
      { _id: id },
      { $set: { kind: "plan", ...doc } },
      { upsert: true },
    );
  else proposals.set(id, doc);
  res.json({ ok: true });
});
for (const [route, name] of Object.entries({
  video: "Campus-Drop.mp4",
  source: "Campus-Drop-Source.zip",
  case: "Campus-Drop-Case.pdf",
})) {
  app.get("/materials/" + route, (req, res) =>
    res.sendFile(
      fileURLToPath(new URL("../deliverables/" + name, import.meta.url)),
      (err) => {
        if (err && !res.headersSent)
          res
            .status(404)
            .send(
              "Keep the deliverables folder next to the app folder to open this file.",
            );
      },
    ),
  );
}
app.use(express.static("dist"));
app.use((error, req, res, next) =>
  res
    .status(500)
    .json({ error: "Request failed. Check the local server and retry." }),
);
app.listen(port, "127.0.0.1", () =>
  console.log("Campus Drop at http://localhost:" + port + " | " + view({}).db),
);
