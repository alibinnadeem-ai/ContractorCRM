// server/routes/scraper.js
const express = require("express");
const router = express.Router();
const { scrapeContractors } = require("../services/placesService");
const { DISASTER_INTEL, buildZipRecommendations } = require("../services/disasterService");
const db = require("../db");

// POST /api/scrape — scrape Google Places for contractors
router.post("/", async (req, res) => {
  try {
    const { zip, trade } = req.body;
    if (!zip || !trade) return res.status(400).json({ success: false, error: "zip and trade required" });

    // Get API key from request body (passed from frontend) OR from server env
    const apiKey = req.body.apiKey || process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey || apiKey === "your_google_places_api_key_here") {
      return res.status(400).json({ success: false, error: "Google Places API key not configured. Add it in Settings or set GOOGLE_PLACES_API_KEY in server/.env" });
    }

    const results = await scrapeContractors({ zip, trade, apiKey });
    await db.logScrape(zip, trade, results.length);

    res.json({ success: true, data: results, count: results.length, zip, trade });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/scrape/history — recent scrape log
router.get("/history", async (req, res) => {
  try {
    const history = await db.getScrapeHistory();
    res.json({ success: true, data: history });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/disaster — all disaster intel
router.get("/disaster", (req, res) => {
  res.json({ success: true, data: DISASTER_INTEL });
});

// GET /api/disaster/zip-recommendations — scored zip list
router.get("/zip-recommendations", (req, res) => {
  try {
    const recs = buildZipRecommendations();
    res.json({ success: true, data: recs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
