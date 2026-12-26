// Database models and business rules. Used by both the REST API and MCP.
import crypto from "node:crypto";
import mongoose from "mongoose";
import { z } from "zod";

const item = new mongoose.Schema({
  title: String,
  description: String,
  priority: String,
  decision: { type: String, default: "pending" }, // pending | approved | rejected
  comment: { type: String, default: "" },
});

const schema = new mongoose.Schema({
  client: String,
  title: String,
  dueDate: String,
  items: [item],
  published: { type: Boolean, default: false },
  shareToken: { type: String, unique: true },
  history: [{ at: { type: Date, default: Date.now }, by: String, action: String }],
}, { timestamps: true, optimisticConcurrency: true });

export const Request = mongoose.model("Request", schema);

export const itemShape = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).default(""),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
});

export const requestShape = {
  client: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(200),
  dueDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Use YYYY-MM-DD").default(""),
  items: z.array(itemShape).min(1).max(30),
};

export class AppError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function findById(id) {
  const doc = mongoose.isValidObjectId(id) && (await Request.findById(id));
  if (!doc) throw new AppError(404, "Change request not found");
  return doc;
}

export async function createRequest(input, by) {
  const data = z.object(requestShape).parse(input);
  return Request.create({
    ...data,
    items: data.items.map(({ id, ...rest }) => rest),
    shareToken: crypto.randomBytes(24).toString("hex"),
    history: [{ by, action: "Created the request" }],
  });
}

// Editing goes back to draft. A changed item must be approved again.
export async function updateRequest(id, input) {
  const data = z.object(requestShape).parse(input);
  const doc = await findById(id);
  const items = data.items.map(({ id: itemId, ...next }) => {
    const old = itemId && doc.items.id(itemId);
    if (!old) return next;
    const same = old.title === next.title && old.description === next.description &&
      old.priority === next.priority;
    return {
      ...next, _id: old._id,
      decision: same ? old.decision : "pending",
      comment: same ? old.comment : "",
    };
  });
  doc.set({ ...data, items, published: false });
  doc.history.push({ by: "you", action: "Edited the request (back to draft)" });
  return doc.save();
}

export async function publishRequest(id) {
  const doc = await findById(id);
  doc.published = true;
  doc.history.push({ by: "you", action: "Published to client" });
  return doc.save();
}

export async function findShared(token) {
  const doc = await Request.findOne({ shareToken: String(token), published: true });
  if (!doc) throw new AppError(404, "This link is not available right now");
  return doc;
}

export async function decide(token, itemId, input) {
  const { decision, comment, version } = z.object({
    decision: z.enum(["approved", "rejected"]),
    comment: z.string().trim().max(500).default(""),
    version: z.number().int(),
  }).parse(input);
  const doc = await findShared(token);
  // Stops the client from approving text that changed after they opened the page
  if (doc.__v !== version)
    throw new AppError(409, "This request was updated. Please review it again.");
  const target = doc.items.id(itemId);
  if (!target) throw new AppError(404, "Item not found");
  target.decision = decision;
  target.comment = comment;
  doc.history.push({
    by: "client",
    action: `${decision === "approved" ? "Approved" : "Rejected"} "${target.title}"${comment ? `: ${comment}` : ""}`,
  });
  doc.increment();
  return doc.save();
}
