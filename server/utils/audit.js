import crypto from "node:crypto";

import mongoose from "mongoose";

import AuditLog from "../models/AuditLog.js";

/**
 * Append an entry to the user's audit trail.
 *
 * Entries are hash-chained per user: each hash covers the previous entry's
 * hash plus the entry's own fields, so an edited or removed record breaks the
 * chain and is detectable with verifyAuditChain().
 *
 * Never pass secrets (passwords, tokens, card numbers) in `metadata`.
 * Logging must never break the request that triggered it, so failures are
 * swallowed after being reported.
 */

const GENESIS = "GENESIS";

const retentionDays = () => {
  const value = Number(process.env.AUDIT_RETENTION_DAYS);
  return Number.isFinite(value) && value > 0 ? value : 365;
};

// Deterministic JSON (sorted object keys) so a stored entry re-hashes exactly.
const canonical = (value) => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = canonical(value[key]);
        return acc;
      }, {});
  }
  return value;
};

export const computeAuditHash = (entry) =>
  crypto
    .createHash("sha256")
    .update(
      JSON.stringify(
        canonical({
          prevHash: entry.prevHash,
          user: String(entry.user),
          action: entry.action,
          category: entry.category,
          description: entry.description,
          ip: entry.ip,
          userAgent: entry.userAgent,
          metadata: entry.metadata,
          createdAt: new Date(entry.createdAt).toISOString(),
        })
      )
    )
    .digest("hex");

export const recordAudit = async ({
  userId,
  action,
  category = "auth",
  description = "",
  req,
  metadata = {},
}) => {
  if (!userId) return null;

  try {
    const previous = await AuditLog.findOne({
      user: userId,
      hash: { $ne: "" },
    })
      .sort({ createdAt: -1, _id: -1 })
      .select("hash")
      .lean();

    const createdAt = new Date();
    const entry = {
      user: userId,
      action,
      category,
      description,
      ip: req?.ip || "",
      userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 300),
      metadata,
      prevHash: previous?.hash || GENESIS,
      createdAt,
    };

    entry.hash = computeAuditHash(entry);

    // Insert the exact hashed document: Mongoose's timestamps would otherwise
    // rewrite createdAt and break the chain.
    const document = {
      _id: new mongoose.Types.ObjectId(),
      ...entry,
      expiresAt: new Date(createdAt.getTime() + retentionDays() * 86_400_000),
      updatedAt: createdAt,
    };

    await AuditLog.collection.insertOne(document);

    return document;
  } catch (error) {
    console.error("Audit log failed:", error.message);
    return null;
  }
};

/**
 * Recomputes a user's chain. Entries created before hash chaining existed
 * (empty hash) are not part of the chain and are skipped.
 */
export const verifyAuditChain = async (userId) => {
  const entries = await AuditLog.find({
    user: userId,
    hash: { $ne: "" },
  })
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  let prevHash = GENESIS;

  for (const [index, entry] of entries.entries()) {
    if (entry.prevHash !== prevHash) {
      return { valid: false, reason: "broken_link", index, entryId: entry._id };
    }

    if (computeAuditHash({ ...entry, prevHash }) !== entry.hash) {
      return { valid: false, reason: "hash_mismatch", index, entryId: entry._id };
    }

    prevHash = entry.hash;
  }

  return { valid: true, entries: entries.length };
};
