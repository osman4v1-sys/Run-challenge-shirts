/**
 * ============================================================================
 *  THE RUN CHALLENGE — SHIRT PRE-ORDER SERVER
 *  Express + SQLite. NO payment processing anywhere — orders are pure
 *  reservations saved to preorders.db.
 *
 *  Routes
 *   GET  /                    -> storefront (public/index.html)
 *   GET  /admin               -> admin dashboard (public/admin.html, login gated)
 *   GET  /config.js           -> the shared editable config file
 *   POST /api/login           -> { password } -> { token }  (Mary's password)
 *   POST /api/orders          -> create a reservation order
 *   GET  /api/orders          -> list orders (Bearer token; supports filters)
 *   PATCH /api/orders/:id/status -> toggle fulfilled/pending (Bearer token)
 *   GET  /api/orders/export.csv  -> CSV export (Bearer token)
 * ============================================================================
 */
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const express = require("express");
const Database = require("better-sqlite3");

const CONFIG = require("./config.js");
const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "preorders.db");

/* ------------------------------- Database -------------------------------- */
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code    TEXT NOT NULL UNIQUE,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    customer_type TEXT NOT NULL CHECK (customer_type IN ('individual','team','company')),
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL,
    team_name     TEXT,
    company_name  TEXT,
    company_address TEXT,
    company_phone TEXT,
    pickup_point  TEXT NOT NULL,
    delivery_address TEXT,
    items         TEXT NOT NULL,          -- JSON: [{gender,size,qty}]
    status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','fulfilled')),
    notes         TEXT
  );
`);

/* ------------------------------ Auth (Mary) ------------------------------ */
// Simple in-memory bearer tokens. Tokens die when the server restarts —
// Mary just logs in again. No plaintext password ever leaves the server.
const tokens = new Map(); // token -> createdAt

function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (token && tokens.has(token)) return next();
  return res.status(401).json({ error: "Unauthorized. Please log in again." });
}

/* -------------------------------- Helpers -------------------------------- */
const GENDERS = ["mens", "womens"];
const SIZE_SETS = {
  mens: new Set(CONFIG.products.mens.sizes),
  womens: new Set(CONFIG.products.womens.sizes),
};

function makeOrderCode() {
  const year = new Date().getFullYear();
  const row = db.prepare("SELECT COUNT(*) AS c FROM orders").get();
  return `RUN-${year}-${String(row.c + 1).padStart(4, "0")}`;
}

function validateOrder(body) {
  const errs = [];
  const type = body.customer_type;
  if (!["individual", "team", "company"].includes(type))
    errs.push("Invalid customer type.");
  if (!body.full_name || !String(body.full_name).trim()) errs.push("Full name is required.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email || "")) errs.push("A valid email address is required.");
  if (type === "team" && !String(body.team_name || "").trim())
    errs.push("Team name is required for team orders.");
  if (type === "company" && !String(body.company_name || "").trim())
    errs.push("Company name is required for company orders.");

  // Items
  let items = body.items;
  if (typeof items === "string") { try { items = JSON.parse(items); } catch { items = null; } }
  if (!Array.isArray(items) || items.length === 0) errs.push("At least one shirt is required.");
  else {
    items.forEach((it, i) => {
      const g = String(it.gender || "").toLowerCase();
      const qty = Number(it.qty);
      if (!GENDERS.includes(g)) errs.push(`Line ${i + 1}: please choose Men's or Women's.`);
      else if (!SIZE_SETS[g].has(String(it.size || "").toUpperCase()))
        errs.push(`Line ${i + 1}: invalid size "${it.size}".`);
      if (!Number.isInteger(qty) || qty < 1 || qty > 500)
        errs.push(`Line ${i + 1}: quantity must be 1–500.`);
    });
  }

  // Pickup point must exist in config (or be courier with address)
  const pickup = CONFIG.pickupPoints.find(p => p.id === body.pickup_point);
  if (!pickup) errs.push("Please choose a pickup point / delivery option.");
  else if (pickup.needsAddress && !String(body.delivery_address || "").trim())
    errs.push("A delivery address is required for courier delivery.");

  if (body.terms !== true && body.terms !== "true")
    errs.push("You must acknowledge the pre-order terms.");
  return { errs, items };
}

/* --------------------------------- Routes -------------------------------- */
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/config.js", (req, res) => res.sendFile(path.join(__dirname, "config.js")));
app.get(["/admin", "/admin/*"], (req, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));

app.post("/api/login", (req, res) => {
  const { password } = req.body || {};
  const expected = String(CONFIG.adminPassword || "");
  if (expected.length < 8)
    return res.status(500).json({ error: "Admin password not configured correctly (min 8 chars). Edit config.js." });
  if (password && crypto.timingSafeEqual(
    Buffer.from(String(password).padEnd(64).slice(0, 64)),
    Buffer.from(expected.padEnd(64).slice(0, 64))
  )) {
    const token = crypto.randomBytes(24).toString("hex");
    tokens.set(token, Date.now());
    return res.json({ token });
  }
  return res.status(401).json({ error: "Incorrect password." });
});

app.post("/api/orders", (req, res) => {
  const { errs, items } = validateOrder(req.body || {});
  if (errs.length) return res.status(400).json({ errors: errs });

  const code = makeOrderCode();
  const info = db.prepare(`
    INSERT INTO orders
      (order_code, customer_type, full_name, email, team_name, company_name,
       company_address, company_phone, pickup_point, delivery_address, items, notes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    code,
    req.body.customer_type,
    String(req.body.full_name).trim(),
    String(req.body.email).trim().toLowerCase(),
    req.body.team_name ? String(req.body.team_name).trim() : null,
    req.body.company_name ? String(req.body.company_name).trim() : null,
    req.body.company_address ? String(req.body.company_address).trim() : null,
    req.body.company_phone ? String(req.body.company_phone).trim() : null,
    req.body.pickup_point,
    req.body.delivery_address ? String(req.body.delivery_address).trim() : null,
    JSON.stringify(items.map(i => ({ gender: i.gender.toLowerCase(), size: String(i.size).toUpperCase(), qty: Number(i.qty) }))),
    req.body.notes ? String(req.body.notes).slice(0, 500) : null
  );
  return res.status(201).json({ ok: true, orderId: code, dbId: info.lastInsertRowid });
});

app.get("/api/orders", requireAuth, (req, res) => {
  const { customer_type, company, pickup_point, size, status, q } = req.query;
  let sql = "SELECT * FROM orders WHERE 1=1";
  const params = {};
  if (customer_type && ["individual", "team", "company"].includes(customer_type)) {
    sql += " AND customer_type = @customer_type"; params.customer_type = customer_type;
  }
  if (status && ["pending", "fulfilled"].includes(status)) {
    sql += " AND status = @status"; params.status = status;
  }
  if (company) { sql += " AND company_name LIKE @company"; params.company = `%${company}%`; }
  if (pickup_point) { sql += " AND pickup_point = @pickup_point"; params.pickup_point = pickup_point; }
  if (q) {
    sql += " AND (full_name LIKE @q OR email LIKE @q OR order_code LIKE @q OR team_name LIKE @q)";
    params.q = `%${q}%`;
  }
  sql += " ORDER BY created_at DESC";
  let rows = db.prepare(sql).all(params);
  if (size) rows = rows.filter(r => JSON.parse(r.items).some(i => i.size === size));
  res.json({ orders: rows });
});

app.patch("/api/orders/:id/status", requireAuth, (req, res) => {
  const status = req.body && req.body.status;
  if (!["pending", "fulfilled"].includes(status))
    return res.status(400).json({ error: "Status must be 'pending' or 'fulfilled'." });
  const info = db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
  if (!info.changes) return res.status(404).json({ error: "Order not found." });
  res.json({ ok: true, id: Number(req.params.id), status });
});

app.get("/api/orders/export.csv", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
  const esc = v => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const header = ["Order ID", "Date (UTC)", "Customer Type", "Full Name", "Email", "Team",
    "Company", "Company Address", "Company Phone", "Pickup Point", "Delivery Address",
    "Gender", "Sizes & Quantities", "Total Shirts", "Fulfillment Status"];
  const lines = [header.map(esc).join(",")];
  for (const r of rows) {
    const items = JSON.parse(r.items);
    const genders = [...new Set(items.map(i => i.gender === "mens" ? "Men's" : "Women's"))].join(" | ");
    const sizes = items.map(i => `${i.size} x${i.qty} (${i.gender === "mens" ? "M" : "W"})`).join(" | ");
    const total = items.reduce((s, i) => s + i.qty, 0);
    lines.push([
      r.order_code, r.created_at, r.customer_type, r.full_name, r.email, r.team_name,
      r.company_name, r.company_address, r.company_phone, r.pickup_point, r.delivery_address,
      genders, sizes, total, r.status,
    ].map(esc).join(","));
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="run-preorders-${Date.now()}.csv"`);
  res.send("﻿" + lines.join("\r\n"));
});

app.listen(PORT, () => console.log(`RUN Challenge pre-order app running: http://localhost:${PORT}  (admin: /admin)`));
