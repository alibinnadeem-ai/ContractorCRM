// server/index.js — Main Express server
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;
const isServerless = process.env.VERCEL === "1" || process.env.VERCEL === "true";

function getCorsOrigins() {
  const raw = process.env.CORS_ORIGIN;
  if (!raw) return ["http://localhost:5173", "http://localhost:3000"];
  return raw.split(",").map((x) => x.trim()).filter(Boolean);
}

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: getCorsOrigins(),
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300, message: "Too many requests" });
const scrapeLimiter = rateLimit({ windowMs: 60 * 1000, max: 10, message: "Scrape rate limit: max 10/minute" });
app.use("/api/", limiter);
app.use("/api/scrape", scrapeLimiter);

// ─── ROUTES ───────────────────────────────────────────────────────────────────
app.use("/api/leads",    require("./routes/leads"));
app.use("/api/scrape",   require("./routes/scraper"));
app.use("/api/settings", require("./routes/settings"));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), env: process.env.NODE_ENV });
});

// ─── SERVE BUILT FRONTEND (production) ────────────────────────────────────────
if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(__dirname, "../client/dist");
  app.use(express.static(clientDist));
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

// ─── ERROR HANDLER ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error("[ERROR]", err.message);
  res.status(err.status || 500).json({ success: false, error: err.message || "Internal server error" });
});

// ─── START ────────────────────────────────────────────────────────────────────
if (!isServerless) {
  app.listen(PORT, () => {
    console.log(`\n🏗️  Contractor CRM Server running on http://localhost:${PORT}`);
    console.log(`   ENV: ${process.env.NODE_ENV || "development"}`);
    console.log(`   API: http://localhost:${PORT}/api/health\n`);
  });
}

module.exports = app;
