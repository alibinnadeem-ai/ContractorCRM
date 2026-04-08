// server/services/placesService.js
// Wraps Google Places API — Geocoding + Nearby Search + Place Details
const axios = require("axios");

const BASE = "https://maps.googleapis.com/maps/api";

const TRADE_KEYWORDS = {
  "General/Framing":       ["general contractor", "construction company"],
  "Electrical":            ["electrician", "electrical contractor"],
  "Plumbing/Mechanical":  ["plumber", "plumbing contractor", "HVAC contractor"],
  "Landscaping":           ["landscaping", "lawn care"],
  "Roofing":               ["roofer", "roofing contractor"],
};

const REGION_MAP = [
  { words: ["sacramento","elk grove","roseville","folsom","citrus heights","rancho cordova","west sacramento","davis","woodland"], region: "Sacramento" },
  { words: ["san francisco","oakland","san jose","fremont","berkeley","alameda","marin","palo alto","redwood city","sunnyvale","santa clara","hayward","san mateo","daly city","richmond","concord","walnut creek"], region: "SF Bay Area" },
  { words: ["los angeles","pasadena","glendale","burbank","palisades","altadena","culver city","santa monica","torrance","long beach","pomona"], region: "Los Angeles" },
  { words: ["san diego","chula vista","el cajon","escondido","carlsbad","oceanside"], region: "San Diego" },
  { words: ["fresno","clovis","visalia","tulare","hanford"], region: "Fresno" },
];

function detectRegion(addressString) {
  const addr = (addressString || "").toLowerCase();
  for (const entry of REGION_MAP) {
    if (entry.words.some(w => addr.includes(w))) return entry.region;
  }
  return "Other";
}

async function geocodeZip(zip, apiKey) {
  const url = `${BASE}/geocode/json?address=${encodeURIComponent(zip + ",CA")}&key=${apiKey}`;
  const res = await axios.get(url, { timeout: 8000 });
  if (res.data.status === "REQUEST_DENIED") throw new Error("API key invalid or Geocoding API not enabled.");
  if (!res.data.results?.length) throw new Error(`Zip code ${zip} not found.`);
  const loc = res.data.results[0].geometry.location;
  const formatted = res.data.results[0].formatted_address;
  return { lat: loc.lat, lng: loc.lng, formatted };
}

async function nearbySearch(lat, lng, keyword, apiKey) {
  const url = `${BASE}/place/nearbysearch/json?location=${lat},${lng}&radius=12000&keyword=${encodeURIComponent(keyword)}&key=${apiKey}`;
  const res = await axios.get(url, { timeout: 10000 });
  if (res.data.status === "REQUEST_DENIED") throw new Error("API key invalid or Places API not enabled. Visit console.cloud.google.com to enable it.");
  if (res.data.status === "OVER_QUERY_LIMIT") throw new Error("Google API quota exceeded. Check your billing at console.cloud.google.com.");
  return res.data.results || [];
}

async function getPlaceDetails(placeId, apiKey) {
  const fields = "name,formatted_phone_number,website,rating,formatted_address";
  const url = `${BASE}/place/details/json?place_id=${placeId}&fields=${fields}&key=${apiKey}`;
  const res = await axios.get(url, { timeout: 8000 });
  return res.data.result || {};
}

async function scrapeContractors({ zip, trade, apiKey }) {
  if (!apiKey) throw new Error("Google Places API key is required.");
  if (!zip) throw new Error("Zip code is required.");

  const keywords = TRADE_KEYWORDS[trade] || [trade.toLowerCase()];
  const { lat, lng } = await geocodeZip(zip, apiKey);

  const seen = new Set();
  const results = [];

  for (const keyword of keywords.slice(0, 2)) {
    const places = await nearbySearch(lat, lng, keyword, apiKey);

    for (const place of places.slice(0, 10)) {
      if (seen.has(place.place_id)) continue;
      seen.add(place.place_id);

      try {
        const detail = await getPlaceDetails(place.place_id, apiKey);
        const address = detail.formatted_address || place.vicinity || "";
        results.push({
          place_id: place.place_id,
          company: detail.name || place.name,
          contact: "",
          phone: detail.formatted_phone_number || "",
          email: "",
          address,
          website: detail.website ? detail.website.replace(/^https?:\/\//, "").split("/")[0] : "",
          rating: detail.rating ? String(detail.rating) : "",
          trade,
          region: detectRegion(address),
          status: "New",
          source: "Google Maps",
          notes: `Google Maps: "${keyword}" near ${zip}`,
          last_contact: "",
          disaster_tag: "",
        });
      } catch (_) {
        // skip individual detail failures gracefully
      }
    }
  }

  return results;
}

module.exports = { scrapeContractors };
