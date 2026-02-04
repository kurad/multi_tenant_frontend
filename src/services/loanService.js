import http from "@/services/http";

function normalizePagination(payload) {
  const p = payload || {};
  return {
    meta: {
      current_page: p.current_page || 1,
      last_page: p.last_page || 1,
      total: p.total || 0,
      from: p.from || 0,
      to: p.to || 0,
      next_page_url: p.next_page_url || null,
      prev_page_url: p.prev_page_url || null,
    },
    loans: Array.isArray(p.data) ? p.data : [],
  };
}

function normalizeInterestSnapshot(input = {}) {
  const basis = String(input.interest_basis || "").trim() || "per_year";
  const rate = Number(input.interest_rate || 0);

  return {
    interest_rate: rate > 0 ? rate : 0,
    interest_basis: basis,
    interest_term_months:
      basis === "per_term"
        ? Math.max(1, Number(input.interest_term_months || 1))
        : null,
    rate_notes: String(input.rate_notes || "").trim() || null,
  };
}

function normalizePreviewResponse(payload) {
  // supports either:
  // 1) {allowed, reason, data}
  // 2) {message, data:{...}} or other shapes
  if (!payload) {
    return { allowed: false, reason: "No preview returned.", data: {} };
  }

  const allowed = !!payload.allowed;
  const reason = payload.reason || payload.message || "";
  const data = payload.data || {};

  return { allowed, reason, data };
}

export const loanService = {
  async list(params = {}) {
    const res = await http.get("/loans", { params });
    return normalizePagination(res.data);
  },

  async insights(params = {}) {
    const res = await http.get("/loans/insights", { params });
    return res.data?.data || null;
  },

  /**
   * GET /loans/eligibility
   * ✅ uses query params
   * ✅ avoids sending rate_notes (preview-only; avoids validator mismatch)
   */
  async eligibility(params = {}) {
    const p = params || {};
    const interest = normalizeInterestSnapshot(p);

    const res = await http.get("/loans/eligibility", {
      params: {
        user_id: p.user_id,
        principal: p.principal,

        // optional repayment details
        repayment_mode: p.repayment_mode || undefined,
        duration_months: p.duration_months || undefined,

        // ✅ rate snapshot (preview)
        interest_rate: interest.interest_rate,
        interest_basis: interest.interest_basis,
        interest_term_months: interest.interest_term_months,
        // rate_notes intentionally omitted for eligibility preview
      },
    });

    return normalizePreviewResponse(res.data);
  },

  /**
   * Backward compatible alias for older UI
   * GET /loans/disburse/preview
   */
  async disbursePreview(params = {}) {
    const p = params || {};
    const interest = normalizeInterestSnapshot(p);

    const res = await http.get("/loans/disburse/preview", {
      params: {
        user_id: p.user_id,
        principal: p.principal,

        repayment_mode: p.repayment_mode || undefined,
        duration_months: p.duration_months || undefined,

        interest_rate: interest.interest_rate,
        interest_basis: interest.interest_basis,
        interest_term_months: interest.interest_term_months,
      },
    });

    return normalizePreviewResponse(res.data);
  },

  /**
   * POST /loans
   * ✅ includes interest snapshot in body
   */
  async disburse(payload = {}) {
    const p = payload || {};
    const interest = normalizeInterestSnapshot(p);

    const res = await http.post("/loans", {
      user_id: p.user_id,
      principal: p.principal,
      due_date: p.due_date,

      repayment_mode: p.repayment_mode || "once",
      duration_months: p.duration_months || null,

      interest_rate: interest.interest_rate,
      interest_basis: interest.interest_basis,
      interest_term_months: interest.interest_term_months,
      rate_notes: interest.rate_notes,

      guarantors: Array.isArray(p.guarantors) ? p.guarantors : [],
    });

    return res.data || null;
  },

  async repayPreview(loanId) {
    const res = await http.get(`/loans/${loanId}/repay/preview`);
    return res.data?.data || null;
  },

  async repay(loanId, payload = {}) {
    const res = await http.post(`/loans/${loanId}/repay`, payload);
    return res.data || null;
  },

  async topUpPreview(loanId) {
    const res = await http.get(`/loans/${loanId}/top-up/preview`);
    // controller returns {allowed, reason, data}
    return normalizePreviewResponse(res.data);
  },

  /**
   * POST /loans/{loanId}/top-up
   * ✅ includes interest snapshot in body
   */
  async topUp(loanId, payload = {}) {
    const p = payload || {};
    const interest = normalizeInterestSnapshot(p);

    const res = await http.post(`/loans/${loanId}/top-up`, {
      amount: p.amount,
      due_date: p.due_date,

      interest_rate: interest.interest_rate,
      interest_basis: interest.interest_basis,
      interest_term_months: interest.interest_term_months,
      rate_notes: interest.rate_notes,
    });

    return res.data || null;
  },
};
