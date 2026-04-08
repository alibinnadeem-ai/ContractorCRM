import { useState, useEffect, useCallback } from "react";
import { leadsApi } from "../lib/api";

export default function useLeads() {
  const [leads, setLeads]     = useState([]);
  const [stats, setStats]     = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const fetchLeads = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      const res = await leadsApi.getAll(filters);
      setLeads(res.data);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await leadsApi.stats();
      setStats(res.data);
    } catch (_) {}
  }, []);

  useEffect(() => {
    fetchLeads();
    fetchStats();
  }, []);

  const addLead = async (data) => {
    const res = await leadsApi.create(data);
    setLeads(p => [res.data, ...p]);
    setStats(s => ({ ...s, total: (s.total || 0) + 1, active: (s.active || 0) + 1 }));
    return res.data;
  };

  const bulkAdd = async (rows) => {
    const res = await leadsApi.bulkCreate(rows);
    await fetchLeads();
    await fetchStats();
    return res;
  };

  const updateLead = async (id, data) => {
    const res = await leadsApi.update(id, data);
    setLeads(p => p.map(l => l.id === id ? res.data : l));
    return res.data;
  };

  const patchLead = async (id, data) => {
    const res = await leadsApi.patch(id, data);
    setLeads(p => p.map(l => l.id === id ? res.data : l));
    return res.data;
  };

  const deleteLead = async (id) => {
    await leadsApi.delete(id);
    setLeads(p => p.filter(l => l.id !== id));
    setStats(s => ({ ...s, total: Math.max(0, (s.total || 1) - 1) }));
  };

  return {
    leads, stats, loading, error,
    fetchLeads, fetchStats,
    addLead, bulkAdd, updateLead, patchLead, deleteLead,
  };
}
