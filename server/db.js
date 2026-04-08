// server/db.js — PostgreSQL database layer using node-postgres (pg)
const { Pool } = require("pg");

const isServerless = process.env.VERCEL === "1" || process.env.VERCEL === "true";
const isDatabaseConfigured = Boolean(process.env.DATABASE_URL);
let connectionString = process.env.DATABASE_URL || "";

try {
  // Keep TLS via pg's ssl config and avoid sslmode parsing warnings.
  const parsed = new URL(connectionString);
  parsed.searchParams.delete("sslmode");
  parsed.searchParams.delete("channel_binding");
  connectionString = parsed.toString();
} catch (_) {
  // If URL parsing fails, fall back to the raw DATABASE_URL value.
}

const pool = isDatabaseConfigured
  ? new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    })
  : null;

function assertDatabaseConfigured() {
  if (!isDatabaseConfigured) {
    throw new Error("DATABASE_URL is required. Set it in your environment before starting the server.");
  }
}

if (pool) {
  pool.on("error", (err) => {
    console.error("❌ Unexpected DB pool error", err.message);
  });
}

// ─── SCHEMA INIT ──────────────────────────────────────────────────────────────
async function initSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS leads (
      id           SERIAL PRIMARY KEY,
      company      TEXT    NOT NULL,
      contact      TEXT    DEFAULT '',
      phone        TEXT    DEFAULT '',
      email        TEXT    DEFAULT '',
      address      TEXT    DEFAULT '',
      website      TEXT    DEFAULT '',
      rating       TEXT    DEFAULT '',
      trade        TEXT    NOT NULL DEFAULT 'General/Framing',
      region       TEXT    NOT NULL DEFAULT 'Sacramento',
      status       TEXT    NOT NULL DEFAULT 'New',
      source       TEXT    DEFAULT 'Other',
      notes        TEXT    DEFAULT '',
      last_contact TEXT    DEFAULT '',
      disaster_tag TEXT    DEFAULT '',
      place_id     TEXT    DEFAULT '',
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      updated_at   TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS scrape_log (
      id         SERIAL PRIMARY KEY,
      zip        TEXT,
      trade      TEXT,
      results    INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // Auto-update updated_at on leads change
  await pool.query(`
    CREATE OR REPLACE FUNCTION update_leads_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  // Create trigger only if it doesn't already exist
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'leads_updated_at_trigger'
      ) THEN
        CREATE TRIGGER leads_updated_at_trigger
          BEFORE UPDATE ON leads
          FOR EACH ROW EXECUTE FUNCTION update_leads_updated_at();
      END IF;
    END;
    $$;
  `);

  console.log("✅ Schema ready (Neon PostgreSQL)");
}

// ─── SEED DATA ────────────────────────────────────────────────────────────────
async function seedIfEmpty() {
  const { rows } = await pool.query("SELECT COUNT(*) AS cnt FROM leads");
  if (parseInt(rows[0].cnt, 10) > 0) return;

  const seedLeads = [
    { company: "Pacific Crest General Contractors", contact: "Mike Torres", phone: "916-555-0142", email: "mike@pacificcrestgc.com", address: "Sacramento, CA 95814", website: "", rating: "", trade: "General/Framing", region: "Sacramento", status: "New", source: "CSLB", notes: "Large commercial builder, active in Elk Grove", last_contact: "", disaster_tag: "" },
    { company: "Bay Electric Solutions", contact: "James Wu", phone: "510-555-0287", email: "james@bayelectric.com", address: "Fremont, CA 94538", website: "bayelectricsolutions.com", rating: "4.5", trade: "Electrical", region: "SF Bay Area", status: "Contacted", source: "Referral", notes: "Needs crews for Q3 residential in Fremont", last_contact: "2025-03-10", disaster_tag: "" },
    { company: "NorCal Roofing Pro", contact: "Carlos Mendez", phone: "916-555-0391", email: "c.mendez@norcalroof.com", address: "Sacramento, CA 95820", website: "", rating: "4.8", trade: "Roofing", region: "Sacramento", status: "Interested", source: "Yelp", notes: "Tear-off crew needed, 3-4 jobs/week", last_contact: "2025-03-15", disaster_tag: "" },
    { company: "GreenScape Bay Area", contact: "Ana Reyes", phone: "415-555-0176", email: "ana@greenscapeba.com", address: "San Jose, CA 95110", website: "greenscapeba.com", rating: "4.6", trade: "Landscaping", region: "SF Bay Area", status: "Proposal Sent", source: "Google Maps", notes: "HOA contracts in San Jose, ongoing", last_contact: "2025-03-18", disaster_tag: "" },
    { company: "Voltex Electrical Inc.", contact: "Sarah Nguyen", phone: "650-555-0219", email: "sarah@voltex.com", address: "Palo Alto, CA 94301", website: "voltex-electric.com", rating: "4.9", trade: "Electrical", region: "SF Bay Area", status: "Won", source: "Cold Outreach", notes: "2 crews placed, ongoing relationship", last_contact: "2025-03-20", disaster_tag: "" },
    { company: "Palisades Rebuild GC", contact: "Robert Hall", phone: "310-555-0567", email: "rhall@palisadesrebuild.com", address: "Pacific Palisades, CA 90272", website: "", rating: "", trade: "General/Framing", region: "Los Angeles", status: "Contacted", source: "Disaster Lead", notes: "Wildfire rebuild — looking for framing crews ASAP", last_contact: "2025-03-19", disaster_tag: "Wildfire" },
  ];

  for (const l of seedLeads) {
    await pool.query(
      `INSERT INTO leads (company, contact, phone, email, address, website, rating, trade, region, status, source, notes, last_contact, disaster_tag)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [l.company, l.contact, l.phone, l.email, l.address, l.website, l.rating, l.trade, l.region, l.status, l.source, l.notes, l.last_contact, l.disaster_tag]
    );
  }
  console.log("✅ Database seeded with demo leads (Neon)");
}

// Run schema + seed on startup
const initPromise = isDatabaseConfigured
  ? initSchema()
      .then(seedIfEmpty)
      .catch((err) => {
        console.error("❌ DB init failed:", err.message);
        if (!isServerless) process.exit(1);
        throw err;
      })
  : Promise.resolve();

// ─── QUERY HELPERS ────────────────────────────────────────────────────────────
module.exports = {
  pool,

  // Leads
  getAllLeads: async () => {
    assertDatabaseConfigured();
    await initPromise;
    const { rows } = await pool.query("SELECT * FROM leads ORDER BY created_at DESC");
    return rows;
  },

  getLeadById: async (id) => {
    assertDatabaseConfigured();
    await initPromise;
    const { rows } = await pool.query("SELECT * FROM leads WHERE id = $1", [id]);
    return rows[0] || null;
  },

  createLead: async (data) => {
    assertDatabaseConfigured();
    await initPromise;
    const { rows } = await pool.query(
      `INSERT INTO leads (company, contact, phone, email, address, website, rating, trade, region, status, source, notes, last_contact, disaster_tag, place_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [
        data.company || "",
        data.contact || "",
        data.phone || "",
        data.email || "",
        data.address || "",
        data.website || "",
        data.rating || "",
        data.trade || "General/Framing",
        data.region || "Sacramento",
        data.status || "New",
        data.source || "Other",
        data.notes || "",
        data.last_contact || data.lastContact || "",
        data.disaster_tag || data.disasterTag || "",
        data.place_id || data.placeId || "",
      ]
    );
    return rows[0];
  },

  updateLead: async (id, data) => {
    assertDatabaseConfigured();
    await initPromise;
    const { rows } = await pool.query(
      `UPDATE leads SET
        company=$1, contact=$2, phone=$3, email=$4, address=$5, website=$6,
        rating=$7, trade=$8, region=$9, status=$10, source=$11, notes=$12,
        last_contact=$13, disaster_tag=$14
       WHERE id=$15
       RETURNING *`,
      [
        data.company ?? "",
        data.contact ?? "",
        data.phone ?? "",
        data.email ?? "",
        data.address ?? "",
        data.website ?? "",
        data.rating ?? "",
        data.trade ?? "General/Framing",
        data.region ?? "Sacramento",
        data.status ?? "New",
        data.source ?? "Other",
        data.notes ?? "",
        data.last_contact ?? data.lastContact ?? "",
        data.disaster_tag ?? data.disasterTag ?? "",
        id,
      ]
    );
    return rows[0] || null;
  },

  deleteLead: async (id) => {
    assertDatabaseConfigured();
    await initPromise;
    await pool.query("DELETE FROM leads WHERE id = $1", [id]);
  },

  bulkCreateLeads: async (leads) => {
    assertDatabaseConfigured();
    await initPromise;
    const ids = [];
    for (const r of leads) {
      const { rows } = await pool.query(
        `INSERT INTO leads (company, contact, phone, email, address, website, rating, trade, region, status, source, notes, last_contact, disaster_tag, place_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         RETURNING id`,
        [
          r.company || "",
          r.contact || "",
          r.phone || "",
          r.email || "",
          r.address || "",
          r.website || "",
          r.rating || "",
          r.trade || "General/Framing",
          r.region || "Sacramento",
          r.status || "New",
          r.source || "Google Maps",
          r.notes || "",
          r.last_contact || "",
          r.disaster_tag || "",
          r.place_id || "",
        ]
      );
      ids.push(rows[0].id);
    }
    return ids;
  },

  // Settings
  getSetting: async (key) => {
    assertDatabaseConfigured();
    await initPromise;
    const { rows } = await pool.query("SELECT value FROM settings WHERE key = $1", [key]);
    return rows[0] ? rows[0].value : null;
  },

  setSetting: async (key, value) => {
    assertDatabaseConfigured();
    await initPromise;
    await pool.query(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
      [key, value]
    );
  },

  // Scrape log
  logScrape: async (zip, trade, results) => {
    assertDatabaseConfigured();
    await initPromise;
    await pool.query(
      "INSERT INTO scrape_log (zip, trade, results) VALUES ($1, $2, $3)",
      [zip, trade, results]
    );
  },

  getScrapeHistory: async () => {
    assertDatabaseConfigured();
    await initPromise;
    const { rows } = await pool.query("SELECT * FROM scrape_log ORDER BY created_at DESC LIMIT 50");
    return rows;
  },
};
