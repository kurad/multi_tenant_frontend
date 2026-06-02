import http from "@/services/http";

function normalizePaginator(resData) {
  const d = resData || {};
  return {
    cycles: Array.isArray(d.data) ? d.data : [],
    meta: {
      current_page: d.current_page || 1,
      last_page: d.last_page || 1,
      total: d.total || 0,
      from: d.from || 0,
      to: d.to || 0,
      next_page_url: d.next_page_url || null,
      prev_page_url: d.prev_page_url || null,
      per_page: d.per_page || 15,
    },
  };
}

export const profitCycleService = {
  async list(params = {}) {
    const res = await http.get("/profit-cycles", { params });
    return normalizePaginator(res.data);
  },

  async open(payload = {}) {
    const res = await http.post("/profit-cycles", payload);
    return res.data || null;
  },

  async preview(cycleId) {
    const res = await http.post(`/profit-cycles/${cycleId}/preview`);
    return res.data || null;
  },

  async close(cycleId, payload = {}) {
    const res = await http.post(`/profit-cycles/${cycleId}/close`, payload);
    return res.data || null;
  },

  async pay(cycleId, payload = {}) {
    const res = await http.post(`/profit-cycles/${cycleId}/pay`, payload);
    return res.data || null;
  },
};
