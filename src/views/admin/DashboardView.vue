<template>
  <div>
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Dashboard</h3>
        <div class="text-muted small">Overview of group finances</div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Range:
            <strong class="ms-1">{{ filters.from }}</strong>
            <span class="mx-1">→</span>
            <strong>{{ filters.to }}</strong>
          </span>

          <span v-if="loading" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2 align-items-end">
        <div>
          <label class="form-label small text-muted mb-1">From</label>
          <input v-model="filters.from" type="date" class="form-control form-control-sm" />
        </div>
        <div>
          <label class="form-label small text-muted mb-1">To</label>
          <input v-model="filters.to" type="date" class="form-control form-control-sm" />
        </div>
        <button class="btn btn-outline-secondary btn-sm mt-4" @click="load" :disabled="loading">
          <i class="bi bi-arrow-repeat me-1"></i>{{ loading ? "Refreshing..." : "Refresh" }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- KPI Cards -->
    <div class="row g-3 mb-3">
      <div class="col-md-3">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Cash Balance</div>
                <div class="fs-4 fw-bold lh-1 mt-1">
                  {{ fmt(kpis.cash_balance) }} <span class="fs-6 text-muted">RWF</span>
                </div>
                <div class="small text-muted mt-2">All-time net cash</div>
              </div>
              <div class="kpi-icon bg-primary-subtle text-primary">
                <i class="bi bi-wallet2"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Contributions</div>
                <div class="fs-4 fw-bold lh-1 mt-1">
                  {{ fmt(kpis.period.contributions_in) }} <span class="fs-6 text-muted">RWF</span>
                </div>
                <div class="small text-muted mt-2">In selected period</div>
              </div>
              <div class="kpi-icon bg-success-subtle text-success">
                <i class="bi bi-cash-coin"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Loans Outstanding</div>
                <div class="fs-4 fw-bold lh-1 mt-1">
                  {{ fmt(kpis.loans.outstanding_total) }} <span class="fs-6 text-muted">RWF</span>
                </div>

                <div class="mt-2 d-flex flex-wrap gap-2">
                  <span class="badge text-bg-light border">
                    Active: <strong class="ms-1">{{ kpis.loans.active_count ?? "—" }}</strong>
                  </span>
                  <span class="badge" :class="kpis.loans.overdue_count > 0 ? 'text-bg-danger' : 'text-bg-success'">
                    Overdue: <strong class="ms-1">{{ kpis.loans.overdue_count }}</strong>
                  </span>
                </div>
              </div>
              <div class="kpi-icon bg-warning-subtle text-warning">
                <i class="bi bi-bank"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Unpaid Penalties</div>
                <div class="fs-4 fw-bold lh-1 mt-1">
                  {{ fmt(kpis.penalties.unpaid_amount) }} <span class="fs-6 text-muted">RWF</span>
                </div>
                <div class="small text-muted mt-2">
                  {{ kpis.penalties.unpaid_count }} unpaid penalties
                </div>
              </div>
              <div class="kpi-icon bg-danger-subtle text-danger">
                <i class="bi bi-exclamation-triangle"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Period Summary + Alerts/Health -->
    <div class="row g-3 mb-3">
      <div class="col-md-8">
        <div class="card shadow-sm border-0 h-100">
          <div class="card-header bg-white d-flex justify-content-between align-items-center">
            <strong>Period Summary</strong>
            <span class="text-muted small">{{ filters.from }} → {{ filters.to }}</span>
          </div>

          <div class="card-body">
            <div class="row g-3">
              <div class="col-md-4">
                <div class="stat">
                  <div class="text-muted small">Loan Repayments</div>
                  <div class="fw-bold">{{ fmt(kpis.period.loan_repayments_in) }} RWF</div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="stat">
                  <div class="text-muted small">Loan Disbursed</div>
                  <div class="fw-bold">{{ fmt(kpis.period.loan_disbursed_out) }} RWF</div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="stat">
                  <div class="text-muted small">Expenses</div>
                  <div class="fw-bold">{{ fmt(kpis.period.expenses_out) }} RWF</div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="stat">
                  <div class="text-muted small">Penalties Collected</div>
                  <div class="fw-bold">{{ fmt(kpis.period.penalties_in) }} RWF</div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="stat">
                  <div class="text-muted small">Profit Credits</div>
                  <div class="fw-bold">{{ fmt(kpis.period.profit_in) }} RWF</div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="stat">
                  <div class="text-muted small">Net Inflow</div>
                  <div class="fw-bold" :class="netInflow >= 0 ? 'text-success' : 'text-danger'">
                    {{ netInflow >= 0 ? "+" : "-" }}{{ fmt(Math.abs(netInflow)) }} RWF
                  </div>
                </div>
              </div>
            </div>

            <div class="text-muted small mt-3">
              Net inflow = (Contributions + Repayments + Penalties + Profit) − (Disbursed + Expenses)
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div class="card shadow-sm border-0 h-100">
          <div class="card-header bg-white d-flex justify-content-between align-items-center">
            <strong>Alerts & Health</strong>
            <span
              class="badge"
              :class="kpis.profit_cycle.status === 'open' ? 'text-bg-success' : 'text-bg-secondary'"
            >
              {{ kpis.profit_cycle.status === "open" ? "Profit cycle open" : "No open cycle" }}
            </span>
          </div>

          <div class="card-body">
            <div class="d-grid gap-2">
              <div class="health-row">
                <div class="text-muted small">Overdue Loans</div>
                <div class="fw-semibold" :class="kpis.loans.overdue_count > 0 ? 'text-danger' : 'text-success'">
                  {{ kpis.loans.overdue_count }}
                </div>
              </div>

              <div class="health-row">
                <div class="text-muted small">Unpaid Penalties</div>
                <div class="fw-semibold" :class="kpis.penalties.unpaid_count > 0 ? 'text-danger' : 'text-success'">
                  {{ kpis.penalties.unpaid_count }}
                </div>
              </div>

              <div class="health-row">
                <div class="text-muted small">Cash Balance</div>
                <div class="fw-semibold">{{ fmt(kpis.cash_balance) }} RWF</div>
              </div>

              <hr class="my-2" />

              <div v-if="kpis.profit_cycle.status === 'open'">
                <div class="text-muted small">Open Cycle Period</div>
                <div class="fw-semibold">
                  {{ kpis.profit_cycle.open_cycle_start }} → {{ kpis.profit_cycle.open_cycle_end }}
                </div>
                <router-link to="/profit" class="btn btn-sm btn-primary mt-3">
                  Manage Profit Cycle
                </router-link>
              </div>

              <div v-else class="text-muted">
                No open profit cycle.
                <router-link to="/profit" class="d-block mt-2">Open a cycle</router-link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent transactions -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Recent Activity</strong>
        <span class="text-muted small">Latest 10 transactions</span>
      </div>

      <div class="card-body">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style="width: 18%">Date</th>
                <th style="width: 14%">Direction</th>
                <th style="width: 18%">Type</th>
                <th>Reference</th>
                <th style="width: 16%" class="text-end">Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="t in recent" :key="t.id">
                <td class="text-muted">{{ fmtDateTime(t.created_at) }}</td>

                <td>
                  <span v-if="Number(t.credit) > 0" class="badge text-bg-success">
                    <i class="bi bi-plus-circle me-1"></i>IN
                  </span>
                  <span v-else class="badge text-bg-danger">
                    <i class="bi bi-dash-circle me-1"></i>OUT
                  </span>
                </td>

                <td>
                  <span class="badge text-bg-light border text-uppercase">{{ t.type }}</span>
                </td>

                <td class="text-muted">{{ t.reference || "-" }}</td>

                <td class="text-end fw-semibold">
                  <span v-if="Number(t.credit) > 0" class="text-success">
                    +{{ fmt(t.credit) }}
                  </span>
                  <span v-else class="text-danger">
                    -{{ fmt(t.debit) }}
                  </span>
                  <span class="text-muted"> RWF</span>
                </td>
              </tr>

              <tr v-if="recent.length === 0">
                <td colspan="5" class="text-center text-muted py-4">No activity yet</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="small text-muted mt-3">
          Tip: Use the Admin Statement for full ledger search and export-ready review.
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getDashboard } from "@/services/dashboard";

export default {
  name: "DashboardView",

  data() {
    const today = new Date().toISOString().slice(0, 10);
    const y = new Date().getFullYear();
    const fyStart = `${y}-01-01`;

    return {
      loading: false,
      filters: { from: fyStart, to: today },
      error: "",

      kpis: {
        cash_balance: 0,
        period: {
          contributions_in: 0,
          loan_repayments_in: 0,
          profit_in: 0,
          penalties_in: 0,
          loan_disbursed_out: 0,
          expenses_out: 0,
        },
        loans: { outstanding_total: 0, overdue_count: 0, active_count: null },
        penalties: { unpaid_count: 0, unpaid_amount: 0 },
        profit_cycle: { status: "none" },
      },

      recent: [],
    };
  },

  computed: {
    netInflow() {
      const p = this.kpis.period;
      return (
        Number(p.contributions_in || 0) +
        Number(p.loan_repayments_in || 0) +
        Number(p.penalties_in || 0) +
        Number(p.profit_in || 0) -
        Number(p.loan_disbursed_out || 0) -
        Number(p.expenses_out || 0)
      );
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    fmtDateTime(dt) {
      if (!dt) return "-";
      const s = String(dt);
      return s.includes("T") ? s.replace("T", " ").slice(0, 19) : s.slice(0, 19);
    },

    async load() {
  this.error = "";
  this.loading = true;

  // defaults (same shape always)
  const defaults = {
    cash_balance: 0,
    period: {
      contributions_in: 0,
      loan_repayments_in: 0,
      profit_in: 0,
      penalties_in: 0,
      loan_disbursed_out: 0,
      expenses_out: 0,
    },
    loans: { outstanding_total: 0, overdue_count: 0, active_count: null },
    penalties: { unpaid_count: 0, unpaid_amount: 0 },
    profit_cycle: { status: "none" },
  };

  try {
    const res = await getDashboard(this.filters);

    const incoming = res.data?.kpis || {};

    this.kpis = {
      ...defaults,
      ...incoming,
      period: { ...defaults.period, ...(incoming.period || {}) },
      loans: { ...defaults.loans, ...(incoming.loans || {}) },
      penalties: { ...defaults.penalties, ...(incoming.penalties || {}) },
      profit_cycle: { ...defaults.profit_cycle, ...(incoming.profit_cycle || {}) },
    };

    this.recent = res.data?.recent_transactions || [];
  } catch (e) {
    this.error = e?.response?.data?.message || "Failed to load dashboard";
  } finally {
    this.loading = false;
  }
},

  },

  mounted() {
    this.load();
  },
};
</script>

<style scoped>
.kpi-card {
  border-radius: 14px;
}
.kpi-icon {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 18px;
}
.stat {
  padding: 10px 12px;
  border: 1px solid #eef2f7;
  border-radius: 12px;
  background: #fff;
}
.min-w-0 {
  min-width: 0;
}
.health-row{
  display:flex;
  align-items:center;
  justify-content:space-between;
  padding:10px 12px;
  border: 1px solid #eef2f7;
  border-radius: 12px;
  background:#fff;
}
</style>
