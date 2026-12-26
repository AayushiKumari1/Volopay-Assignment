import crypto from "node:crypto";
import path from "node:path";
import express from "express";
import { ZodError } from "zod";
import * as store from "./store.js";
import { handleMcp } from "./mcp.js";

const equal = (a, b) => {
  const hash = (v) => crypto.createHash("sha256").update(String(v)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
};

export function createApp({ adminKey, mcpKey, baseUrl }) {
  const app = express();
  app.use(express.json({ limit: "200kb" }));
  app.use((req, res, next) => {
    res.set("Referrer-Policy", "no-referrer");
    next();
  });

  // Claude connects here
  app.all("/mcp/:key", async (req, res) => {
    if (!equal(req.params.key, mcpKey)) return res.sendStatus(404);
    await handleMcp(req, res, baseUrl);
  });

  // Client page (only needs the secret link)
  const clientView = (d) => ({
    client: d.client, title: d.title, dueDate: d.dueDate, items: d.items, version: d.__v,
  });
  app.get("/api/share/:token", async (req, res) => {
    res.json(clientView(await store.findShared(req.params.token)));
  });
  app.post("/api/share/:token/items/:itemId", async (req, res) => {
    res.json(clientView(await store.decide(req.params.token, req.params.itemId, req.body)));
  });

  // Dashboard (needs the admin key)
  const owner = express.Router();
  owner.use((req, res, next) =>
    equal(req.get("x-admin-key"), adminKey) ? next() : res.status(401).json({ error: "Wrong admin key" }));
  owner.get("/", async (req, res) => res.json(await store.Request.find().sort("-updatedAt")));
  owner.post("/", async (req, res) => res.status(201).json(await store.createRequest(req.body, "you")));
  owner.get("/:id", async (req, res) => res.json(await store.findById(req.params.id)));
  owner.put("/:id", async (req, res) => res.json(await store.updateRequest(req.params.id, req.body)));
  owner.post("/:id/publish", async (req, res) => res.json(await store.publishRequest(req.params.id)));
  app.use("/api/requests", owner);

  app.use(express.static(path.join(import.meta.dirname, "../client/dist")));

  app.use((err, req, res, next) => {
    if (err instanceof ZodError)
      return res.status(400).json({ error: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ") });
    if (err.name === "VersionError")
      return res.status(409).json({ error: "Someone else just changed this. Reload and try again." });
    if (!err.status) console.error(err);
    res.status(err.status || 500).json({ error: err.status ? err.message : "Server error" });
  });
  return app;
}
