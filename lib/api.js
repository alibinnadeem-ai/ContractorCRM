// Central API client — all calls go through here

const BASE = "/api";

async function request(method, path, body = null) {
  const opts = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();

  if (!res.ok || !data.success) {
    throw new Error(data.error || `Request failed: ${res.status}`);
  }
  return data;
}

// ── Leads ──────────────────────────────────────────────────────────────────
export const leadsApi = {
  getAll:    (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request("GET", `/leads${qs ? "?" + qs : ""}`);
  },
  getById:   (id)   => request("GET",    `/leads/${id}`),
  create:    (data) => request("POST",   "/leads", data),
  bulkCreate:(data) => request("POST",   "/leads/bulk", { leads: data }),
  update:    (id, data) => request("PUT",   `/leads/${id}`, data),
  patch:     (id, data) => request("PATCH", `/leads/${id}`, data),
  delete:    (id)   => request("DELETE", `/leads/${id}`),
  stats:     ()     => request("GET",    "/leads/stats"),
  exportCsv: ()     => { window.open(`${BASE}/leads/export/csv`, "_blank"); },
};

// ── Scraper ────────────────────────────────────────────────────────────────
export const scraperApi = {
  scrape:           (zip, trade, apiKey) => request("POST", "/scrape", { zip, trade, apiKey }),
  history:          ()                   => request("GET",  "/scrape/history"),
  disaster:         ()                   => request("GET",  "/scrape/disaster"),
  zipRecommendations: ()                 => request("GET",  "/scrape/zip-recommendations"),
};

// ── Settings ───────────────────────────────────────────────────────────────
export const settingsApi = {
  get:       ()    => request("GET",    "/settings"),
  saveApiKey:(key) => request("POST",   "/settings/api-key", { key }),
  clearApiKey:()   => request("DELETE", "/settings/api-key"),
};

// ── Health ─────────────────────────────────────────────────────────────────
export const healthApi = {
  check: () => request("GET", "/health"),
};
