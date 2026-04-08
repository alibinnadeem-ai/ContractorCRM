"use client";

import { useState, useEffect } from "react";
import useLeads from "../hooks/useLeads";
import { scraperApi, settingsApi } from "../lib/api";
import { TRADES, REGIONS, STATUSES, SOURCES, TRADE_ICONS, STATUS_META, TEMPLATES, blankLead } from "../lib/constants";

// ─── SHARED UI ATOMS ──────────────────────────────────────────────────────────
const L = ({ c }) => <div style={{ fontSize: 9, color: "#4a7a44", letterSpacing: 2, fontWeight: 700, marginBottom: 5, textTransform: "uppercase" }}>{c}</div>;
const Pill = ({ status }) => {
  const s = STATUS_META[status] || STATUS_META.New;
  return <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 10, fontWeight: 700, letterSpacing: 1, border: `1px solid ${s.br}`, background: s.bg, color: s.tx, whiteSpace: "nowrap" }}>{status}</span>;
};
const Spinner = () => <span style={{ display: "inline-block", width: 14, height: 14, border: "2px solid #4de87a", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite" }} />;
const OV = { position: "fixed", inset: 0, background: "rgba(2,6,2,0.92)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, padding: 16 };
const MW = { background: "#090f09", border: "1px solid #2d5a27", borderRadius: 12, padding: 24, width: "100%", maxWidth: 560, maxHeight: "92vh", overflowY: "auto" };
const IB = { background: "transparent", border: "1px solid #1e3a1e", color: "#3a6b35", borderRadius: 5, width: 28, height: 28, cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 };

function FormModal({ title, mode, form, setForm, saving, onSave, onClose }) {
  return (
    <div style={OV}>
      <div style={MW}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <span style={{ fontSize: 17, fontWeight: 800, color: "#7ecb6b", letterSpacing: 2 }}>{title}</span>
          <button style={IB} onClick={onClose}>✕</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11 }}>
          {[["company","Company Name *","full"],["contact","Contact",""],["phone","Phone",""],["email","Email",""],["address","Address","full"],["website","Website",""],["rating","Rating (e.g. 4.5)",""]].map(([f, lbl, span]) => (
            <div key={f} style={span === "full" ? { gridColumn: "1/-1" } : {}}>
              <L c={lbl} /><input className="ci" value={form[f] || ""} onChange={e => setForm(p => ({ ...p, [f]: e.target.value }))} placeholder={lbl} />
            </div>
          ))}
          {[["trade","Trade",TRADES],["region","Region",REGIONS],["status","Status",STATUSES],["source","Source",SOURCES]].map(([f, lbl, opts]) => (
            <div key={f}><L c={lbl} /><select className="cs" value={form[f] || ""} onChange={e => setForm(p => ({ ...p, [f]: e.target.value }))}>{opts.map(o => <option key={o}>{o}</option>)}</select></div>
          ))}
          <div><L c="Last Contact" /><input type="date" className="ci" value={form.last_contact || ""} onChange={e => setForm(p => ({ ...p, last_contact: e.target.value }))} /></div>
          <div style={{ gridColumn: "1/-1" }}><L c="Notes" /><textarea className="ci" rows={3} value={form.notes || ""} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Notes..." /></div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button className="cb primary" style={{ flex: 1 }} onClick={onSave} disabled={saving}>{saving ? <Spinner /> : mode === "add" ? "✅ ADD LEAD" : "💾 SAVE"}</button>
          <button className="cb" onClick={onClose}>CANCEL</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { leads, stats, loading, error, addLead, bulkAdd, updateLead, patchLead, deleteLead, fetchLeads, fetchStats } = useLeads();

  const [tab, setTab] = useState("leads");
  const [fTrade, setFTrade] = useState("All");
  const [fRegion, setFRegion] = useState("All");
  const [fStatus, setFStatus] = useState("All");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(blankLead());
  const [tmpl, setTmpl] = useState(TEMPLATES[0]);
  const [tmplFilter, setTmplFilter] = useState("All");
  const [delTarget, setDelTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);

  // Scraper state
  const [scrapeZip, setScrapeZip] = useState("");
  const [scrapeTrade, setScrapeTrade] = useState("General/Framing");
  const [scraping, setScraping] = useState(false);
  const [scrapeResults, setScrapeResults] = useState([]);
  const [scrapeErr, setScrapeErr] = useState("");
  const [scrapeMsg, setScrapeMsg] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [apiKeySet, setApiKeySet] = useState(false);

  // Disaster & Zip state
  const [disasters, setDisasters] = useState([]);
  const [zipRecs, setZipRecs] = useState([]);
  const [expandedDisaster, setExpandedDisaster] = useState(null);
  const [disZip, setDisZip] = useState("");
  const [disTrade, setDisTrade] = useState("General/Framing");
  const [disFilter, setDisFilter] = useState("All");

  useEffect(() => {
    settingsApi.get().then(r => setApiKeySet(r.data.google_api_key_set)).catch(() => {});
    scraperApi.disaster().then(r => setDisasters(r.data)).catch(() => {});
    scraperApi.zipRecommendations().then(r => setZipRecs(r.data)).catch(() => {});
  }, []);

  const showToast = (msg, t = "ok") => { setToast({ msg, t }); setTimeout(() => setToast(null), 3200); };

  // ── CRUD handlers ──────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!form.company.trim()) { showToast("Company name required", "err"); return; }
    try { setSaving(true); await addLead(form); setModal(null); setForm(blankLead()); showToast(`✅ "${form.company}" added!`); }
    catch (e) { showToast(e.message, "err"); }
    finally { setSaving(false); }
  };

  const handleSave = async () => {
    if (!form.company.trim()) { showToast("Company name required", "err"); return; }
    try { setSaving(true); const updated = await updateLead(form.id, form); setSel(updated); setModal(null); showToast(`💾 "${form.company}" saved`); }
    catch (e) { showToast(e.message, "err"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    const name = leads.find(l => l.id === id)?.company;
    try { await deleteLead(id); if (sel?.id === id) setSel(null); setDelTarget(null); showToast(`🗑️ "${name}" deleted`, "err"); }
    catch (e) { showToast(e.message, "err"); }
  };

  const handleFieldChange = async (id, field, value) => {
    try { const updated = await patchLead(id, { [field]: value }); if (sel?.id === id) setSel(updated); }
    catch (e) { showToast(e.message, "err"); }
  };

  // ── Settings ───────────────────────────────────────────────────────────────
  const saveApiKey = async () => {
    if (!apiKeyInput.trim()) { showToast("Enter a valid key", "err"); return; }
    try { await settingsApi.saveApiKey(apiKeyInput); setApiKeySet(true); showToast("✅ API key saved on server!"); setModal(null); }
    catch (e) { showToast(e.message, "err"); }
  };

  const clearApiKey = async () => {
    try { await settingsApi.clearApiKey(); setApiKeySet(false); setApiKeyInput(""); showToast("Key cleared", "err"); }
    catch (e) { showToast(e.message, "err"); }
  };

  // ── Scraper ────────────────────────────────────────────────────────────────
  const handleScrape = async () => {
    if (!scrapeZip.trim()) { setScrapeErr("Enter a zip code"); return; }
    setScraping(true); setScrapeResults([]); setScrapeErr(""); setScrapeMsg(`Searching "${scrapeTrade}" near ${scrapeZip}…`);
    try {
      const res = await scraperApi.scrape(scrapeZip, scrapeTrade, apiKeyInput);
      setScrapeResults(res.data);
      setScrapeMsg(`✅ ${res.data.length} contractors found near ${scrapeZip}`);
    } catch (e) { setScrapeErr(e.message); setScrapeMsg(""); }
    finally { setScraping(false); }
  };

  const importOne = async (r, idx) => {
    try { await addLead({ ...r }); setScrapeResults(p => p.filter((_, i) => i !== idx)); showToast(`✅ "${r.company}" added!`); }
    catch (e) { showToast(e.message, "err"); }
  };

  const importAll = async () => {
    try { await bulkAdd(scrapeResults); showToast(`🗺️ ${scrapeResults.length} leads imported!`); setScrapeResults([]); }
    catch (e) { showToast(e.message, "err"); }
  };

  // ── Disaster lead add ──────────────────────────────────────────────────────
  const addDisasterLead = async (disaster) => {
    const zip = disZip.trim() || disaster.zips[0];
    try {
      await addLead({ ...blankLead(), company: `[Lead] ${disaster.type} Recovery — ${zip}`, address: `${zip}, CA`, trade: disTrade, region: disaster.region, status: "New", source: "Disaster Lead", notes: disaster.description.slice(0, 140) + "...", disaster_tag: disaster.type });
      showToast(`🚨 Disaster lead added — ${disaster.type} / ${zip}`);
      setDisZip("");
    } catch (e) { showToast(e.message, "err"); }
  };

  // ── Filtered leads ─────────────────────────────────────────────────────────
  const filtered = leads.filter(l => {
    if (fTrade !== "All" && l.trade !== fTrade) return false;
    if (fRegion !== "All" && l.region !== fRegion) return false;
    if (fStatus !== "All" && l.status !== fStatus) return false;
    if (q) { const lq = q.toLowerCase(); if (!l.company?.toLowerCase().includes(lq) && !l.contact?.toLowerCase().includes(lq)) return false; }
    return true;
  });

  return (
    <div style={{ fontFamily: "'Barlow Condensed','Oswald',sans-serif", background: "#060c06", minHeight: "100vh", color: "#c8dfc0" }}>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800&family=Barlow:wght@300;400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:5px;background:#060c06}::-webkit-scrollbar-thumb{background:#2d5a27;border-radius:3px}
        .ci{background:#0c1a0c;border:1px solid #1e3a1e;color:#c8dfc0;padding:7px 11px;border-radius:5px;font-family:'Barlow',sans-serif;font-size:13px;width:100%;transition:border .15s}
        .ci:focus{outline:none;border-color:#4de87a} textarea.ci{resize:vertical}
        .cs{background:#0c1a0c;border:1px solid #1e3a1e;color:#c8dfc0;padding:7px 11px;border-radius:5px;font-family:'Barlow Condensed',sans-serif;font-size:13px;width:100%;cursor:pointer}
        .cs:focus{outline:none;border-color:#4de87a}
        .cb{background:#0c1a0c;border:1px solid #2d5a27;color:#7ecb6b;padding:7px 15px;border-radius:5px;cursor:pointer;font-family:'Barlow Condensed',sans-serif;font-size:12px;font-weight:700;letter-spacing:1.5px;transition:all .15s;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}
        .cb:hover:not(:disabled){background:#152a15;border-color:#7ecb6b} .cb:disabled{opacity:.5;cursor:not-allowed}
        .cb.primary{background:#152a15;border-color:#4de87a;color:#4de87a}.cb.primary:hover:not(:disabled){background:#1c3a1c}
        .cb.danger{border-color:#703020;color:#e87a5a}.cb.danger:hover{background:#2a1010}
        .cb.info{border-color:#205a8a;color:#5ab4e0}.cb.info:hover{background:#0f1e2a}
        .cb.warn{border-color:#8a6b20;color:#e0c05a}.cb.warn:hover{background:#2a2210}
        .tb{background:transparent;border:none;border-bottom:2px solid transparent;cursor:pointer;font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:12px;letter-spacing:2px;text-transform:uppercase;padding:10px 18px;color:#3a6b35;transition:all .2s}
        .tb.a{color:#7ecb6b;border-bottom-color:#4de87a}.tb:hover{color:#a3d98f}
        .lr{border:1px solid #111a11;border-radius:6px;padding:10px 13px;margin-bottom:6px;cursor:pointer;transition:all .15s;background:#090f09;display:flex;align-items:center;gap:11px}
        .lr:hover{border-color:#2d5a27;background:#0c1a0c} .lr.sel{border-color:#4de87a;background:#0c1a0c}
        .pc{background:#090f09;border:1px solid #111a11;border-radius:6px;padding:9px 11px;margin-bottom:6px;font-size:12px;cursor:pointer;transition:all .15s}
        .pc:hover{border-color:#2d5a27}
        .rc{background:#0c1a0c;border:1px solid #1e3a1e;border-radius:8px;padding:14px;margin-bottom:8px}
        .dc{border-radius:8px;padding:16px;margin-bottom:10px;border:1px solid;cursor:pointer;transition:all .15s}
        .dc:hover{transform:translateY(-1px)}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fi{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        @keyframes si{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}
        .fi{animation:fi .22s ease}.si{animation:si .2s ease}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
        .pulsing{animation:pulse 1.4s ease infinite}
      ` }} />

      {/* TOAST */}
      {toast && <div style={{ position: "fixed", top: 14, right: 14, zIndex: 999, background: toast.t === "err" ? "#2a1010" : "#0f2a12", border: `1px solid ${toast.t === "err" ? "#703020" : "#2d7a27"}`, borderRadius: 8, padding: "10px 16px", fontSize: 13, fontWeight: 700, color: toast.t === "err" ? "#e87a5a" : "#7ecb6b", letterSpacing: .5, boxShadow: "0 4px 20px rgba(0,0,0,.7)", maxWidth: 320 }}>{toast.msg}</div>}

      {/* CONFIRM DELETE */}
      {delTarget && <div style={OV}><div style={{ ...MW, maxWidth: 360 }}>
        <div style={{ fontSize: 16, fontWeight: 800, color: "#e87a5a", marginBottom: 10 }}>🗑️ Delete Lead</div>
        <div style={{ fontSize: 13, color: "#a3d98f", marginBottom: 18, lineHeight: 1.7 }}>Delete <strong style={{ color: "#c8dfc0" }}>{leads.find(l => l.id === delTarget)?.company}</strong>? Cannot be undone.</div>
        <div style={{ display: "flex", gap: 10 }}><button className="cb danger" style={{ flex: 1 }} onClick={() => handleDelete(delTarget)}>DELETE</button><button className="cb" onClick={() => setDelTarget(null)}>CANCEL</button></div>
      </div></div>}

      {/* FORM MODALS */}
      {modal === "add" && <FormModal title="+ NEW LEAD" mode="add" form={form} setForm={setForm} saving={saving} onSave={handleAdd} onClose={() => setModal(null)} />}
      {modal === "edit" && <FormModal title="EDIT LEAD" mode="edit" form={form} setForm={setForm} saving={saving} onSave={handleSave} onClose={() => setModal(null)} />}

      {/* SETTINGS MODAL */}
      {modal === "settings" && <div style={OV}><div style={{ ...MW, maxWidth: 460 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <span style={{ fontSize: 17, fontWeight: 800, color: "#7ecb6b", letterSpacing: 2 }}>⚙️ SETTINGS</span>
          <button style={IB} onClick={() => setModal(null)}>✕</button>
        </div>
        <div style={{ background: "#0c1a0c", border: "1px solid #1e3a1e", borderRadius: 8, padding: 16, marginBottom: 14 }}>
          <L c="Google Places API Key" />
          <div style={{ fontSize: 11, color: "#3a6b35", marginBottom: 8, lineHeight: 1.7 }}>
            Get a free key at <span style={{ color: "#5ab4e0" }}>console.cloud.google.com</span> → Enable <strong style={{ color: "#c8dfc0" }}>Places API</strong> + <strong style={{ color: "#c8dfc0" }}>Geocoding API</strong>. Free tier = ~$200/month credit.
          </div>
          <input className="ci" type="password" value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)} placeholder="AIza..." style={{ marginBottom: 10 }} />
          <div style={{ display: "flex", gap: 8 }}>
            <button className="cb primary" style={{ flex: 1 }} onClick={saveApiKey}>SAVE KEY TO SERVER</button>
            {apiKeySet && <button className="cb danger" onClick={clearApiKey}>CLEAR</button>}
          </div>
          {apiKeySet && <div style={{ fontSize: 11, color: "#4de87a", marginTop: 8 }}>✅ API key is set on the server</div>}
        </div>
        <div style={{ background: "#0c1a0c", border: "1px solid #1e3a1e", borderRadius: 8, padding: 14 }}>
          <L c="Export Data" />
          <button className="cb" onClick={() => { window.open("/api/leads/export/csv", "_blank"); showToast("📊 CSV download started"); }}>📊 EXPORT ALL LEADS TO CSV</button>
        </div>
      </div></div>}

      {/* HEADER */}
      <div style={{ background: "linear-gradient(135deg,#060c06,#0b160b)", borderBottom: "2px solid #1e3a1e", padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div style={{ width: 40, height: 40, background: "linear-gradient(135deg,#183818,#2d6b27)", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19 }}>🏗️</div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: 3, color: "#7ecb6b", lineHeight: 1 }}>CONTRACTOR CRM</div>
            <div style={{ fontSize: 9, color: "#3a6b35", letterSpacing: 4, fontWeight: 600, marginTop: 2 }}>CALIFORNIA LEAD INTELLIGENCE PLATFORM</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {loading && <span style={{ fontSize: 11, color: "#3a6b35" }}><Spinner /> Loading…</span>}
          <div style={{ display: "flex", gap: 12, padding: "7px 14px", background: "#090f09", border: "1px solid #1e3a1e", borderRadius: 7 }}>
            {[["LEADS", stats.total || leads.length, "#7ecb6b"], ["ACTIVE", stats.active || 0, "#4dc8e8"], ["WON", stats.won || 0, "#4de87a"], ["DISASTER", stats.disaster || 0, "#e85a2a"]].map(([k, v, c]) => (
              <div key={k} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: c, lineHeight: 1 }}>{v}</div>
                <div style={{ fontSize: 8, color: "#3a6b35", letterSpacing: 2 }}>{k}</div>
              </div>
            ))}
          </div>
          <button className="cb primary" onClick={() => { setForm(blankLead()); setModal("add"); }}>+ NEW LEAD</button>
          <button className="cb" style={{ padding: "7px 10px" }} onClick={() => { setApiKeyInput(""); setModal("settings"); }}>⚙️</button>
        </div>
      </div>

      {/* TABS */}
      <div style={{ borderBottom: "1px solid #111a11", paddingLeft: 20, display: "flex", gap: 2, background: "#060c06", overflowX: "auto" }}>
        {[["leads","📋 LEADS"],["pipeline","📊 PIPELINE"],["scraper","🗺️ MAP SCRAPER"],["disaster","🚨 DISASTER INTEL"],["zipguide","🎯 ZIP GUIDE"],["templates","✉️ TEMPLATES"]].map(([id, label]) => (
          <button key={id} className={`tb${tab === id ? " a" : ""}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      <div style={{ padding: "16px 20px" }}>

        {/* ── LEADS ── */}
        {tab === "leads" && (
          <div style={{ display: "flex", gap: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", gap: 7, marginBottom: 11, flexWrap: "wrap", alignItems: "center" }}>
                <input className="ci" placeholder="🔍 Search..." value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 190 }} />
                {[["Trade", TRADES, fTrade, setFTrade], ["Region", REGIONS, fRegion, setFRegion], ["Status", STATUSES, fStatus, setFStatus]].map(([lbl, opts, val, set]) => (
                  <select key={lbl} className="cs" style={{ maxWidth: 145 }} value={val} onChange={e => set(e.target.value)}>
                    <option value="All">All {lbl}s</option>{opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                ))}
                <span style={{ fontSize: 10, color: "#3a6b35", letterSpacing: 1 }}>{filtered.length} LEADS</span>
              </div>
              {error && <div style={{ padding: 12, background: "#1a0a0a", border: "1px solid #703020", borderRadius: 6, color: "#e87a5a", fontSize: 12, marginBottom: 10 }}>⚠️ {error} — <button onClick={fetchLeads} style={{ background: "none", border: "none", color: "#5ab4e0", cursor: "pointer" }}>Retry</button></div>}
              {filtered.length === 0 && !loading && <div style={{ textAlign: "center", padding: "40px", color: "#2d5a27", fontSize: 13 }}>No leads match filters.</div>}
              {filtered.map(l => {
                const s = STATUS_META[l.status] || STATUS_META.New;
                return (
                  <div key={l.id} className={`lr fi${sel?.id === l.id ? " sel" : ""}`} onClick={() => setSel(l)}>
                    <div style={{ fontSize: 19, width: 24, flexShrink: 0 }}>{TRADE_ICONS[l.trade]}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: "#c8dfc0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 220 }}>{l.company}</span>
                        {l.disaster_tag && <span style={{ fontSize: 9, background: "#2a1010", border: "1px solid #703020", color: "#e87a5a", padding: "2px 7px", borderRadius: 20, letterSpacing: 1, flexShrink: 0 }}>🚨 {l.disaster_tag.toUpperCase()}</span>}
                      </div>
                      <div style={{ fontSize: 11, color: "#3a6b35", marginTop: 2 }}>{l.contact || "—"} · {l.region}{l.rating && <span style={{ color: "#e0c05a", marginLeft: 5 }}>★{l.rating}</span>}</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5, flexShrink: 0 }}>
                      <Pill status={l.status} />
                      <div style={{ display: "flex", gap: 4 }}>
                        <button className="cb info" style={{ padding: "2px 8px", fontSize: 10 }} onClick={e => { e.stopPropagation(); setForm({ ...l }); setModal("edit"); }}>✏️</button>
                        <button className="cb danger" style={{ padding: "2px 8px", fontSize: 10 }} onClick={e => { e.stopPropagation(); setDelTarget(l.id); }}>🗑</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Detail Panel */}
            {sel && (
              <div style={{ width: 285, flexShrink: 0 }} className="si">
                <div style={{ background: "#090f09", border: "1px solid #1e3a1e", borderRadius: 10, padding: 15, position: "sticky", top: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 800, color: "#7ecb6b", lineHeight: 1.2 }}>{sel.company}</div>
                      <div style={{ fontSize: 10, color: "#3a6b35", marginTop: 3 }}>{TRADE_ICONS[sel.trade]} {sel.trade} · {sel.region}</div>
                      {sel.disaster_tag && <div style={{ fontSize: 9, color: "#e87a5a", marginTop: 2 }}>🚨 {sel.disaster_tag}</div>}
                    </div>
                    <button style={IB} onClick={() => setSel(null)}>✕</button>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    {[["Contact", sel.contact], ["Phone", sel.phone], ["Email", sel.email], ["Address", sel.address], ["Website", sel.website], ["Rating", sel.rating ? `★ ${sel.rating}` : ""], ["Source", sel.source], ["Last Contact", sel.last_contact]].filter(([, v]) => v).map(([k, v]) => (
                      <div key={k} style={{ display: "flex", gap: 7, marginBottom: 4 }}>
                        <span style={{ fontSize: 9, color: "#3a6b35", letterSpacing: 1, width: 64, flexShrink: 0, paddingTop: 1 }}>{k.toUpperCase()}</span>
                        <span style={{ fontSize: 11, color: "#c8dfc0", wordBreak: "break-word", flex: 1 }}>{v}</span>
                      </div>
                    ))}
                  </div>
                  <L c="Status" />
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
                    {STATUSES.map(s => { const sm = STATUS_META[s]; return <button key={s} onClick={() => handleFieldChange(sel.id, "status", s)} style={{ padding: "3px 8px", borderRadius: 20, border: `1px solid ${sm.br}`, background: sel.status === s ? sm.bg : "transparent", color: sm.tx, cursor: "pointer", fontSize: 10, fontFamily: "'Barlow Condensed',sans-serif", fontWeight: 700 }}>{s}</button>; })}
                  </div>
                  <L c="Notes" />
                  <textarea className="ci" rows={3} value={sel.notes || ""} onChange={e => handleFieldChange(sel.id, "notes", e.target.value)} style={{ marginBottom: 8 }} placeholder="Notes..." />
                  <L c="Last Contact" />
                  <input type="date" className="ci" value={sel.last_contact || ""} onChange={e => handleFieldChange(sel.id, "last_contact", e.target.value)} style={{ marginBottom: 12 }} />
                  <div style={{ display: "flex", gap: 7 }}>
                    <button className="cb info" style={{ flex: 1 }} onClick={() => { setForm({ ...sel }); setModal("edit"); }}>✏️ EDIT</button>
                    <button className="cb" style={{ padding: "7px 8px" }} onClick={() => { setTmpl(TEMPLATES.find(t => t.trade === sel.trade) || TEMPLATES[0]); setTab("templates"); }}>✉️</button>
                    <button className="cb danger" style={{ padding: "7px 8px" }} onClick={() => setDelTarget(sel.id)}>🗑</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── PIPELINE ── */}
        {tab === "pipeline" && (
          <div>
            <div style={{ fontSize: 9, color: "#3a6b35", marginBottom: 10, letterSpacing: 2 }}>KANBAN PIPELINE — CLICK CARD TO OPEN LEAD</div>
            <div style={{ display: "flex", gap: 9, overflowX: "auto", paddingBottom: 10 }}>
              {STATUSES.map(status => {
                const sm = STATUS_META[status];
                const sl = leads.filter(l => l.status === status);
                return (
                  <div key={status} style={{ minWidth: 165, flex: 1 }}>
                    <div style={{ padding: "7px 11px", borderRadius: 6, marginBottom: 7, background: sm.bg, border: `1px solid ${sm.br}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color: sm.tx, letterSpacing: 1 }}>{status.toUpperCase()}</span>
                      <span style={{ background: sm.br, color: sm.tx, borderRadius: 20, padding: "1px 7px", fontSize: 11, fontWeight: 800 }}>{sl.length}</span>
                    </div>
                    {sl.map(l => (
                      <div key={l.id} className="pc" onClick={() => { setSel(l); setTab("leads"); }}>
                        <div style={{ fontWeight: 700, color: "#c8dfc0", fontSize: 12, marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.company}</div>
                        <div style={{ color: "#3a6b35", fontSize: 10 }}>{TRADE_ICONS[l.trade]} {l.trade}</div>
                        <div style={{ color: "#3a6b35", fontSize: 10, marginTop: 1 }}>{l.region}{l.rating && <span style={{ color: "#e0c05a", marginLeft: 3 }}>★{l.rating}</span>}</div>
                        {l.disaster_tag && <div style={{ fontSize: 9, color: "#e87a5a", marginTop: 2 }}>🚨 {l.disaster_tag}</div>}
                        <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
                          <button className="cb info" style={{ padding: "2px 6px", fontSize: 10 }} onClick={e => { e.stopPropagation(); setForm({ ...l }); setModal("edit"); }}>✏️</button>
                          <button className="cb danger" style={{ padding: "2px 6px", fontSize: 10 }} onClick={e => { e.stopPropagation(); setDelTarget(l.id); }}>🗑</button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SCRAPER ── */}
        {tab === "scraper" && (
          <div style={{ maxWidth: 820 }}>
            {!apiKeySet && (
              <div style={{ background: "#1e1a08", border: "1px solid #8a6b20", borderRadius: 8, padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 18 }}>⚠️</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#e0c05a", marginBottom: 2 }}>Google Places API Key Required</div>
                  <div style={{ fontSize: 11, color: "#c8a040", lineHeight: 1.6 }}>Add your key in ⚙️ Settings. Get free key at <span style={{ color: "#5ab4e0" }}>console.cloud.google.com</span> → Enable Places API + Geocoding API.</div>
                </div>
                <button className="cb warn" style={{ flexShrink: 0 }} onClick={() => { setApiKeyInput(""); setModal("settings"); }}>⚙️ ADD KEY</button>
              </div>
            )}
            <div style={{ background: "#090f09", border: "1px solid #1e3a1e", borderRadius: 10, padding: 20, marginBottom: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#7ecb6b", letterSpacing: 2, marginBottom: 4 }}>🗺️ GOOGLE MAPS CONTRACTOR SCRAPER</div>
              <div style={{ fontSize: 11, color: "#3a6b35", marginBottom: 16, lineHeight: 1.7 }}>Enter a California zip code + trade. Pulls real businesses from Google Places API with phone, address, website, and ratings — saved to database automatically.</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
                <div><L c="Zip Code" /><input className="ci" value={scrapeZip} onChange={e => setScrapeZip(e.target.value)} placeholder="e.g. 95814" style={{ width: 120 }} onKeyDown={e => e.key === "Enter" && handleScrape()} /></div>
                <div><L c="Trade" /><select className="cs" style={{ width: 195 }} value={scrapeTrade} onChange={e => setScrapeTrade(e.target.value)}>{TRADES.map(t => <option key={t}>{t}</option>)}</select></div>
                <button className="cb primary" style={{ height: 34 }} onClick={handleScrape} disabled={scraping}>{scraping ? <><Spinner /> SEARCHING…</> : "🔍 FIND LEADS"}</button>
              </div>
              {scrapeMsg && <div style={{ marginTop: 12, fontSize: 12, color: scrapeResults.length ? "#4de87a" : "#7ecb6b", padding: "9px 12px", background: "#0c1a0c", border: "1px solid #1e3a1e", borderRadius: 6 }} className={scraping ? "pulsing" : ""}>{scrapeMsg}</div>}
              {scrapeErr && <div style={{ marginTop: 12, padding: "11px 14px", background: "#1a0a0a", border: "1px solid #703020", borderRadius: 8, fontSize: 12, color: "#e87a5a", lineHeight: 1.6 }}>⚠️ {scrapeErr}</div>}
            </div>
            {scrapeResults.length > 0 && (
              <div className="fi">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 7 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#7ecb6b" }}>✅ {scrapeResults.length} CONTRACTORS — ZIP {scrapeZip}</div>
                  <div style={{ display: "flex", gap: 7 }}>
                    <button className="cb primary" onClick={importAll}>⬇️ IMPORT ALL ({scrapeResults.length})</button>
                    <button className="cb" onClick={() => setScrapeResults([])}>CLEAR</button>
                  </div>
                </div>
                {scrapeResults.map((r, i) => (
                  <div key={r.place_id || i} className="rc fi">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 14, fontWeight: 800, color: "#c8dfc0" }}>{TRADE_ICONS[r.trade] || "🏗️"} {r.company}</span>
                          {r.rating && <span style={{ fontSize: 12, color: "#e0c05a", fontWeight: 700 }}>★ {r.rating}</span>}
                        </div>
                        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                          {r.phone && <span style={{ fontSize: 11, color: "#a3d98f" }}>📞 {r.phone}</span>}
                          {r.address && <span style={{ fontSize: 11, color: "#3a6b35" }}>📍 {r.address}</span>}
                          {r.website && <span style={{ fontSize: 11, color: "#5ab4e0" }}>🌐 {r.website}</span>}
                        </div>
                      </div>
                      <button className="cb primary" style={{ flexShrink: 0, padding: "5px 12px", fontSize: 11 }} onClick={() => importOne(r, i)}>+ ADD</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── DISASTER INTEL ── */}
        {tab === "disaster" && (
          <div style={{ maxWidth: 860 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#e87a5a", letterSpacing: 2 }}>🚨 DISASTER LEAD INTELLIGENCE</div>
                <div style={{ fontSize: 9, color: "#3a6b35", marginTop: 2, letterSpacing: 1 }}>ACTIVE DISTRESS ZONES — HIGH-DEMAND CONTRACTOR OPPORTUNITIES</div>
              </div>
              <select className="cs" style={{ maxWidth: 160 }} value={disFilter} onChange={e => setDisFilter(e.target.value)}>
                <option value="All">All Types</option>
                {[...new Set(disasters.map(d => d.type))].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            {disasters.filter(d => disFilter === "All" || d.type === disFilter).map(d => (
              <div key={d.id} className="dc" style={{ background: `${d.color}10`, borderColor: `${d.color}40` }} onClick={() => setExpandedDisaster(expandedDisaster?.id === d.id ? null : d)}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 18 }}>{d.icon}</span>
                      <span style={{ fontSize: 14, fontWeight: 800, color: "#c8dfc0" }}>{d.title}</span>
                      <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: 1, padding: "2px 8px", borderRadius: 20, background: `${d.color}25`, border: `1px solid ${d.color}60`, color: d.color }}>{d.severity}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "#a3d98f", lineHeight: 1.6, marginBottom: 8 }}>{d.description}</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontSize: 10, color: "#3a6b35" }}>📍 {d.region}</span>
                      <span style={{ fontSize: 10, color: "#3a6b35" }}>💼 {d.leads_potential} potential leads</span>
                      {d.trades.map(t => <span key={t} style={{ fontSize: 9, background: "#0c1a0c", border: "1px solid #1e3a1e", color: "#7ecb6b", padding: "2px 7px", borderRadius: 20 }}>{TRADE_ICONS[t]} {t}</span>)}
                    </div>
                  </div>
                  <div style={{ flexShrink: 0, textAlign: "right" }}>
                    <div style={{ fontSize: 10, color: "#3a6b35", marginBottom: 4 }}>ZIP CODES</div>
                    {d.zips.map(z => <div key={z} style={{ fontSize: 11, color: "#c8dfc0", marginBottom: 2 }}>{z}</div>)}
                  </div>
                </div>
                {expandedDisaster?.id === d.id && (
                  <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${d.color}30` }} className="fi" onClick={e => e.stopPropagation()}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#c8dfc0", marginBottom: 10 }}>⚡ ADD LEAD FROM THIS ZONE</div>
                    <div style={{ display: "flex", gap: 9, flexWrap: "wrap", alignItems: "flex-end" }}>
                      <div><L c="Zip Code" /><input className="ci" value={disZip} onChange={e => setDisZip(e.target.value)} placeholder={d.zips[0]} style={{ width: 110 }} /></div>
                      <div><L c="Trade" /><select className="cs" style={{ width: 190 }} value={disTrade} onChange={e => setDisTrade(e.target.value)}>{d.trades.map(t => <option key={t}>{t}</option>)}</select></div>
                      <button className="cb" style={{ height: 33, borderColor: d.color, color: d.color, background: `${d.color}15` }} onClick={() => addDisasterLead(d)}>🚨 ADD DISASTER LEAD</button>
                      <button className="cb primary" style={{ height: 33 }} onClick={() => { setScrapeZip(disZip || d.zips[0]); setScrapeTrade(disTrade); setTab("scraper"); }}>🗺️ SCRAPE THIS ZIP</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── ZIP GUIDE ── */}
        {tab === "zipguide" && (
          <div style={{ maxWidth: 820 }}>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#7ecb6b", letterSpacing: 2, marginBottom: 3 }}>🎯 SMART ZIP RECOMMENDATIONS</div>
              <div style={{ fontSize: 9, color: "#3a6b35", letterSpacing: 1 }}>RANKED BY OPPORTUNITY SCORE — DISASTER INTEL + MARKET DATA</div>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
              {[["90–100","🔥 CRITICAL","#e85a2a"],["80–89","⚡ HIGH","#e0c05a"],["70–79","🌊 ACTIVE","#5ab4e0"],["60–69","🌲 GROWING","#7ecb6b"]].map(([range, label, c]) => (
                <div key={range} style={{ display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", background: "#090f09", border: `1px solid ${c}40`, borderRadius: 20 }}>
                  <span style={{ fontSize: 11 }}>{label}</span><span style={{ fontSize: 9, color: "#3a6b35" }}>{range}</span>
                </div>
              ))}
            </div>
            {zipRecs.map(z => (
              <div key={z.zip} className="rc fi" style={{ borderColor: z.score >= 90 ? "#e85a2a40" : z.score >= 80 ? "#e0c05a30" : "#1e3a1e" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 8, background: z.score >= 90 ? "#2a1008" : z.score >= 80 ? "#2a2208" : "#0c1a0c", border: `2px solid ${z.score >= 90 ? "#e85a2a" : z.score >= 80 ? "#e0c05a" : "#2d5a27"}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: z.score >= 90 ? "#e87a5a" : z.score >= 80 ? "#e0c05a" : "#7ecb6b", lineHeight: 1 }}>{z.score}</div>
                    <div style={{ fontSize: 7, color: "#3a6b35" }}>SCORE</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: "#c8dfc0" }}>{z.zip}</span>
                      <span style={{ fontSize: 12, color: "#a3d98f" }}>{z.city}</span>
                      <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: 1, padding: "2px 8px", borderRadius: 20, background: z.score >= 90 ? "#2a1008" : z.score >= 80 ? "#2a2208" : "#0c1a0c", border: `1px solid ${z.score >= 90 ? "#e85a2a60" : z.score >= 80 ? "#e0c05a60" : "#2d5a2760"}`, color: z.score >= 90 ? "#e87a5a" : z.score >= 80 ? "#e0c05a" : "#7ecb6b" }}>{z.tag}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "#a3d98f", marginBottom: 5, lineHeight: 1.5 }}>{z.reason}</div>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>{z.trades.map(t => <span key={t} style={{ fontSize: 9, background: "#0c1a0c", border: "1px solid #1e3a1e", color: "#7ecb6b", padding: "2px 7px", borderRadius: 20 }}>{TRADE_ICONS[t]} {t}</span>)}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5, flexShrink: 0 }}>
                    <button className="cb primary" style={{ fontSize: 10, padding: "5px 10px" }} onClick={() => { setScrapeZip(z.zip); setScrapeTrade(z.trades[0]); setTab("scraper"); }}>🗺️ SCRAPE</button>
                    <button className="cb" style={{ fontSize: 10, padding: "5px 10px" }} onClick={() => { setForm({ ...blankLead(), address: `${z.zip}, CA`, region: z.city.includes("Sacramento") || z.city.includes("Citrus") || z.city.includes("El Dorado") ? "Sacramento" : z.city.includes("Bay") || z.city.includes("Francisco") || z.city.includes("Fremont") || z.city.includes("Alameda") || z.city.includes("Marin") ? "SF Bay Area" : z.city.includes("LA") || z.city.includes("Pasadena") || z.city.includes("Palisades") || z.city.includes("Altadena") ? "Los Angeles" : "Other", trade: z.trades[0], notes: `Recommended zip — ${z.reason}` }); setModal("add"); }}>+ ADD LEAD</button>
                  </div>
                </div>
              </div>
            ))}
            <div style={{ marginTop: 14, background: "#090f09", border: "1px dashed #2d5a27", borderRadius: 8, padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#7ecb6b", marginBottom: 7 }}>💡 HOW SCORES ARE CALCULATED</div>
              <div style={{ fontSize: 11, color: "#a3d98f", lineHeight: 1.9 }}>
                <strong style={{ color: "#c8dfc0" }}>Disaster urgency</strong> (40%) · <strong style={{ color: "#c8dfc0" }}>Contractor density</strong> from Google Maps (30%) · <strong style={{ color: "#c8dfc0" }}>Market income level</strong> (20%) · <strong style={{ color: "#c8dfc0" }}>Competition saturation</strong> (10%)
              </div>
            </div>
          </div>
        )}

        {/* ── TEMPLATES ── */}
        {tab === "templates" && (
          <div style={{ display: "flex", gap: 14 }}>
            <div style={{ width: 220, flexShrink: 0 }}>
              <L c="Filter by Trade" />
              <select className="cs" value={tmplFilter} onChange={e => setTmplFilter(e.target.value)} style={{ marginBottom: 10 }}>
                <option value="All">All Trades</option>{TRADES.map(t => <option key={t}>{t}</option>)}
              </select>
              {TEMPLATES.filter(t => tmplFilter === "All" || t.trade === tmplFilter).map(t => (
                <div key={t.id} onClick={() => setTmpl(t)} style={{ background: tmpl?.id === t.id ? "#0f2a0f" : "#090f09", border: `1px solid ${tmpl?.id === t.id ? "#4de87a" : "#111a11"}`, borderRadius: 7, padding: "10px 13px", marginBottom: 7, cursor: "pointer", transition: "all .15s" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#c8dfc0" }}>{TRADE_ICONS[t.trade]} {t.title}</div>
                  <div style={{ fontSize: 10, color: "#3a6b35", marginTop: 2 }}>{t.trade}</div>
                </div>
              ))}
            </div>
            {tmpl ? (
              <div style={{ flex: 1, background: "#090f09", border: "1px solid #1e3a1e", borderRadius: 10, padding: 20 }} className="fi">
                <div style={{ fontSize: 16, fontWeight: 800, color: "#7ecb6b", marginBottom: 3 }}>{tmpl.title}</div>
                <div style={{ fontSize: 9, color: "#3a6b35", letterSpacing: 2, marginBottom: 14 }}>{tmpl.trade.toUpperCase()} · OUTREACH EMAIL</div>
                <L c="Subject Line" />
                <div style={{ background: "#0c1a0c", border: "1px solid #1e3a1e", borderRadius: 5, padding: "9px 12px", fontSize: 12, color: "#c8dfc0", marginBottom: 12, fontFamily: "'Barlow',sans-serif" }}>{tmpl.subject}</div>
                <L c="Message Body" />
                <pre style={{ background: "#0c1a0c", border: "1px solid #1e3a1e", borderRadius: 7, padding: 14, fontSize: 11, color: "#c8dfc0", fontFamily: "'Barlow',sans-serif", whiteSpace: "pre-wrap", lineHeight: 1.8, marginBottom: 12 }}>{tmpl.body}</pre>
                <div style={{ background: "#0c1a0c", border: "1px dashed #2d5a27", borderRadius: 7, padding: 12, marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#7ecb6b", marginBottom: 5 }}>💡 PRO TIPS</div>
                  <div style={{ fontSize: 11, color: "#a3d98f", lineHeight: 1.9 }}>• Replace <span style={{ color: "#7ecb6b", fontWeight: 700 }}>[bracketed fields]</span> before sending<br />• Best times: Mon–Thu 7–9am<br />• Follow up by phone 48–72hrs after email</div>
                </div>
                <button className="cb primary" onClick={() => { navigator.clipboard?.writeText(`Subject: ${tmpl.subject}\n\n${tmpl.body}`); showToast("📋 Copied to clipboard!"); }}>📋 COPY TO CLIPBOARD</button>
              </div>
            ) : <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#2d5a27", fontSize: 12 }}>← Select a template</div>}
          </div>
        )}

      </div>
    </div>
  );
}
