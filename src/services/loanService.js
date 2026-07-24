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
  let basis = String(input.interest_basis || "").trim() || "per_year";
  const rate = Number(input.interest_rate || 0);
  const duration = Math.max(1, Number(input.duration_months || 1));

  if (basis === "flat_upfront") {
    basis = "per_term";
  }

  return {
    interest_rate: rate > 0 ? rate : 0,
    interest_basis: basis,
    interest_term_months:
      basis === "per_term"
        ? Math.max(1, Number(input.interest_term_months || duration))
        : null,
    rate_notes: String(input.rate_notes || "").trim() || null,
  };
}

function normalizePreviewResponse(payload) {
  if (!payload) {
    return { allowed: false, reason: "No preview returned.", data: {} };
  }

  if (
    typeof payload === "object" &&
    payload !== null &&
    "allowed" in payload &&
    "data" in payload
  ) {
    return {
      allowed: !!payload.allowed,
      reason: payload.reason || "",
      data: payload.data || {},
    };
  }

  if (payload.data && typeof payload.data === "object") {
    const inner = payload.data;

    if ("allowed" in inner && "data" in inner) {
      return {
        allowed: !!inner.allowed,
        reason: inner.reason || payload.message || "",
        data: inner.data || {},
      };
    }

    return {
      allowed: !!inner.allowed,
      reason: payload.message || inner.reason || "",
      data: inner,
    };
  }

  return {
    allowed: !!payload.allowed,
    reason: payload.reason || payload.message || "",
    data: {},
  };
}

function normalizePlainData(payload, fallback = {}) {
  if (!payload) return fallback;
  if (payload.data && typeof payload.data === "object") return payload.data;
  return payload;
}

export const loanService = {
  async list(params = {}) {
    const res = await http.get("/loans", { params });
    return normalizePagination(res.data);
  },

  async insights(params = {}) {
    const res = await http.get("/loans/insights", { params });
    return normalizePlainData(res.data, {
      totals: {},
      averages: {},
      counts: {},
      rates: {},
    });
  },

  /**
   * GET /loans/eligibility
   */
  async eligibility(params = {}) {
    const p = params || {};
    const interest = normalizeInterestSnapshot(p);

    const res = await http.get("/loans/eligibility", {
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
        due_date: p.due_date || undefined,
        interest_rate: interest.interest_rate,
        interest_basis: interest.interest_basis,
        interest_term_months: interest.interest_term_months,
      },
    });

    return normalizePreviewResponse(res.data);
  },

  /**
   * POST /loans
   */
  async disburse(payload = {}) {
    const p = payload || {};
    const interest = normalizeInterestSnapshot(p);

    const res = await http.post("/loans", {
      user_id: p.user_id,
      principal: p.principal,
      due_date: p.due_date || null,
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

    const data = normalizePlainData(res.data, null);

    return (
      data || {
        loan: null,
        outstanding: {
          total: 0,
          principal: 0,
          interest: 0,
        },
        next_installment: null,
        installments_meta: null,
      }
    );
  },
  async correctionPreview(loanId, payload) {
    const res = await http.post(`/loans/${loanId}/correction-preview`, payload);
    return res.data;
  },

  async correctLoan(loanId, payload) {
    const res = await http.post(`/loans/${loanId}/correct`, payload);
    return res.data;
  },

  async repay(loanId, payload = {}) {
    const p = payload || {};

    const res = await http.post(`/loans/${loanId}/repay`, {
      amount: p.amount,
      paid_date: p.paid_date,
    });

    return normalizePlainData(res.data, {
      message: "Repayment recorded successfully.",
      loan: null,
      repayment: null,
      extra_contribution: null,
      extra_contribution_total: 0,
      financial_year_rule_id_used: null,
    });
  },

  async topUpPreview(loanId, params = {}) {
    const res = await http.get(`/loans/${loanId}/top-up/preview`, { params });
    return normalizePreviewResponse(res.data);
  },

  /**
   * POST /loans/{loanId}/top-up
   */
  async topUp(loanId, payload = {}) {
    const p = payload || {};
    const interest = normalizeInterestSnapshot(p);

    const res = await http.post(`/loans/${loanId}/top-up`, {
      requested_total: p.requested_total,
      duration_months: p.duration_months,

      interest_rate: interest.interest_rate,
      interest_basis: interest.interest_basis,
      interest_term_months: interest.interest_term_months,
      rate_notes: interest.rate_notes,

      override_top_up_rule: !!p.override_top_up_rule,
      override_reason: p.override_top_up_rule
        ? String(p.override_reason || "").trim()
        : null,
    });

    return res.data || null;
  },

  /**
   * POST /loans/migration/preview
   */
  async migrationPreview(payload = {}) {
    const res = await http.post("/loans/migration/preview", payload);
    return normalizePlainData(res.data, {
      original: {},
      historical_paid: {},
      opening_outstanding: {},
      status_if_imported: "active",
      is_balanced: false,
    });
  },

  /**
   * POST /loans/migration
   */
  async migrateLoan(payload = {}) {
    const res = await http.post("/loans/migration", payload);
    return res.data || null;
  },

  /**
   * POST /loans/migration/bulk/preview
   */
  async bulkMigratePreview(file) {
    const formData = new FormData();
    formData.append("file", file);

    const res = await http.post("/loans/migration/bulk/preview", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return normalizePlainData(res.data, {
      summary: { total_rows: 0, valid_rows: 0, invalid_rows: 0 },
      results: [],
      valid_rows: [],
      invalid_rows: [],
    });
  },

  /**
   * POST /loans/migration/bulk
   */
  async bulkMigrate(rows = []) {
    const res = await http.post("/loans/migration/bulk", { rows });
    return normalizePlainData(res.data, {
      summary: { total_rows: 0, imported_rows: 0, failed_rows: 0 },
      imported: [],
      failed: [],
    });
  },

  /**
   * GET /loans/migration/bulk/template
   */
  async downloadBulkTemplate() {
    const res = await http.get("/loans/migration/bulk/template", {
      responseType: "blob",
    });

    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");

    link.href = url;
    link.setAttribute(
      "download",
      `loan-migration-template-${new Date().toISOString().split("T")[0]}.xlsx`,
    );

    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};
