<template>
  <div class="member-statement-view">
    <!-- Hero -->
    <section class="statement-hero mb-4">
      <div class="d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3">
        <div>
          <div class="hero-eyebrow">My Statement</div>
          <h2 class="hero-title mb-1">Financial Statement</h2>
          <p class="hero-text mb-0">
            Review your transactions, contributions, repayments, penalties, and account movement for the selected period.
          </p>

          <div class="mt-3 d-flex flex-wrap gap-2 align-items-center">
            <span class="hero-pill">
              <i class="bi bi-calendar-range me-1"></i>
              {{ filters.from || "—" }} → {{ filters.to || "—" }}
            </span>

            <span v-if="loading" class="hero-pill">
              <i class="bi bi-hourglass-split me-1"></i>
              Loading...
            </span>

            <span class="hero-pill">
              <i class="bi bi-list-ul me-1"></i>
              {{ rows.length }} record(s)
            </span>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button class="btn btn-light quick-btn" @click="applyPreset('month')" :disabled="loading">
            <i class="bi bi-calendar3 me-1"></i>This Month
          </button>
          <button class="btn btn-light quick-btn" @click="applyPreset('year')" :disabled="loading">
            <i class="bi bi-calendar-check me-1"></i>This Year
          </button>
          <button class="btn btn-light quick-btn" @click="applyPreset('30')" :disabled="loading">
            <i class="bi bi-clock-history me-1"></i>Last 30 Days
          </button>
        </div>
      </div>
    </section>

    <!-- Filters -->
    <div class="card statement-card mb-3">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">From</label>
            <input v-model="filters.from" type="date" class="form-control" />
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">To</label>
            <input v-model="filters.to" type="date" class="form-control" />
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Type</label>
            <select v-model="filters.type" class="form-select">
              <option value="">All</option>
              <option value="contribution">Contribution</option>
              <option value="opening_balance">Opening Balance</option>
              <option value="opening_savings">Opening Savings</option>
              <option value="opening_loan">Migrated Opening Loan</option>
              <option value="loan_disbursement">Loan Disbursement</option>
              <option value="loan_repayment">Loan Repayment</option>
              <option value="penalty_paid">Penalty Payment</option>
              <option value="penalty">Penalty Charge</option>
              <option value="profit">Profit</option>
            </select>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Search</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-search"></i>
              </span>
              <input
                v-model="filters.q"
                type="text"
                class="form-control"
                placeholder="Reference, title, reason..."
              />
              <button class="btn btn-outline-secondary" @click="filters.q = ''" :disabled="!filters.q">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>
        </div>

        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mt-3">
          <div class="d-flex flex-wrap gap-2">
            <span class="chip chip-in">
              <i class="bi bi-arrow-down-circle me-1"></i>
              In <strong>{{ fmt(chips.in) }}</strong> RWF
            </span>
            <span class="chip chip-out">
              <i class="bi bi-arrow-up-circle me-1"></i>
              Out <strong>{{ fmt(chips.out) }}</strong> RWF
            </span>
            <span class="chip chip-net">
              <i class="bi bi-calculator me-1"></i>
              Net <strong>{{ fmt(chips.net) }}</strong> RWF
            </span>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <button class="btn btn-outline-primary" disabled title="Coming soon">
              <i class="bi bi-download me-1"></i>Export PDF
            </button>
            <button class="btn btn-outline-primary" disabled title="Coming soon">
              <i class="bi bi-file-earmark-spreadsheet me-1"></i>Export Excel
            </button>
            <button class="btn btn-primary" @click="load()" :disabled="loading">
              <i class="bi bi-arrow-repeat me-1"></i>Apply Filters
            </button>
          </div>
        </div>

        <div v-if="error" class="alert alert-danger mt-3 mb-0">
          {{ error }}
        </div>
      </div>
    </div>

    <!-- Next Due -->
    <div class="card statement-card mb-3" v-if="statement.next_due">
      <div class="card-header bg-white">
        <strong>Next Due</strong>
      </div>
      <div class="card-body">
        <div class="row g-3">
          <div class="col-md-3">
            <div class="small text-muted">Financial Year</div>
            <div class="fw-semibold">{{ statement.next_due.financial_year || "—" }}</div>
          </div>
          <div class="col-md-3">
            <div class="small text-muted">Next Due Period</div>
            <div class="fw-semibold">{{ statement.next_due.next_due_period || "—" }}</div>
          </div>
          <div class="col-md-3">
            <div class="small text-muted">Next Due Date</div>
            <div class="fw-semibold">{{ statement.next_due.next_due_date || "—" }}</div>
          </div>
          <div class="col-md-3">
            <div class="small text-muted">Status</div>
            <div>
              <span v-if="statement.next_due.hint === 'no_commitment'" class="badge text-bg-warning">
                No commitment set
              </span>
              <span v-else-if="statement.next_due.is_overdue" class="badge text-bg-danger">
                Overdue
              </span>
              <span v-else class="badge text-bg-success">
                On track
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Summary -->
    <div class="row g-3 mb-3" v-if="statement.summary">
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Cash Flow from Ledger</strong>
          </div>
          <div class="card-body">
            <div class="summary-grid">
              <div class="summary-item">
                <div class="small text-muted">Opening Savings</div>
                <div class="summary-value">{{ fmt(statement.summary.cashflow_from_ledger?.opening_savings) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Contributions In</div>
                <div class="summary-value">{{ fmt(statement.summary.cashflow_from_ledger?.contributions_in) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Profit Credits</div>
                <div class="summary-value">{{ fmt(statement.summary.cashflow_from_ledger?.profit_credits) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Loan Disbursed Out</div>
                <div class="summary-value">{{ fmt(statement.summary.cashflow_from_ledger?.loan_disbursed_out) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Opening Loan Migrated</div>
                <div class="summary-value">{{ fmt(statement.summary.cashflow_from_ledger?.opening_loan_migrated) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Loan Repayment Cash In</div>
                <div class="summary-value">{{ fmt(statement.summary.cashflow_from_ledger?.loan_repayment_cash_in) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Penalty Cash In</div>
                <div class="summary-value">{{ fmt(statement.summary.cashflow_from_ledger?.penalty_cash_in) }} RWF</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Repayment Breakdown</strong>
          </div>
          <div class="card-body">
            <div class="summary-grid summary-grid--compact">
              <div class="summary-item">
                <div class="small text-muted">Total Repaid</div>
                <div class="summary-value">{{ fmt(statement.summary.repayment_breakdown?.total_repaid) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Principal Repaid</div>
                <div class="summary-value">{{ fmt(statement.summary.repayment_breakdown?.principal_repaid) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Interest Paid</div>
                <div class="summary-value">{{ fmt(statement.summary.repayment_breakdown?.interest_paid) }} RWF</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Penalties</strong>
          </div>
          <div class="card-body">
            <div class="summary-grid">
              <div class="summary-item">
                <div class="small text-muted">Created Amount</div>
                <div class="summary-value">{{ fmt(statement.summary.penalties?.created_amount) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Unpaid Amount</div>
                <div class="summary-value text-danger">{{ fmt(statement.summary.penalties?.unpaid_amount) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Paid Amount</div>
                <div class="summary-value text-success">{{ fmt(statement.summary.penalties?.paid_amount) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Waived Amount</div>
                <div class="summary-value">{{ fmt(statement.summary.penalties?.waived_amount) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Unpaid Count</div>
                <div class="summary-value">{{ statement.summary.penalties?.unpaid_count ?? 0 }}</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Paid Count</div>
                <div class="summary-value">{{ statement.summary.penalties?.paid_count ?? 0 }}</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Waived Count</div>
                <div class="summary-value">{{ statement.summary.penalties?.waived_count ?? 0 }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Outstanding Loans Now</strong>
          </div>
          <div class="card-body">
            <div class="summary-grid summary-grid--compact">
              <div class="summary-item">
                <div class="small text-muted">Outstanding Total</div>
                <div class="summary-value">{{ fmt(statement.summary.outstanding_loans_now?.total) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Outstanding Principal</div>
                <div class="summary-value">{{ fmt(statement.summary.outstanding_loans_now?.principal) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Outstanding Interest</div>
                <div class="summary-value">{{ fmt(statement.summary.outstanding_loans_now?.interest) }} RWF</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Active Loans</div>
                <div class="summary-value">{{ statement.summary.outstanding_loans_now?.active_count ?? 0 }}</div>
              </div>
              <div class="summary-item">
                <div class="small text-muted">Defaulted Loans</div>
                <div class="summary-value">{{ statement.summary.outstanding_loans_now?.defaulted_count ?? 0 }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Timeline -->
    <div class="card statement-card">
      <div class="card-header bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
        <div>
          <strong>Transaction Timeline</strong>
          <div class="text-muted small">Showing {{ rows.length }} record(s)</div>
        </div>

        <div class="text-muted small">
          Page {{ page }} of {{ totalPages }}
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table statement-table align-middle mb-0">
            <thead>
              <tr>
                <th style="width: 16%">Date</th>
                <th style="width: 18%">Type</th>
                <th>Reference</th>
                <th style="width: 18%" class="text-end">Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(t, idx) in pagedRows"
                :key="idx"
                :class="{ 'row-opening': isOpeningType(t.category) }"
              >
                <td class="text-muted">
                  {{ fmtDateTime(t.date || t.created_at) }}
                </td>

                <td>
                  <span class="type-pill">
                    {{ humanType(t) }}
                  </span>

                  <span
                    v-if="isOpeningType(t.category)"
                    class="badge text-bg-info ms-2"
                  >
                    Opening
                  </span>
                </td>

                <td>
                  <div class="fw-semibold text-dark">
                    {{ t.title || t.reason || "Transaction" }}
                  </div>
                  <div class="small text-muted">
                    {{ t.reference || "—" }}
                  </div>

                  <div
                    v-if="t.category === 'loan_repayment' && t.meta"
                    class="small text-muted mt-1"
                  >
                    Principal: {{ fmt(t.meta.principal_component) }} RWF |
                    Interest: {{ fmt(t.meta.interest_component) }} RWF
                  </div>
                </td>

                <td class="text-end">
                  <span
                    v-if="isOpeningType(t.category)"
                    class="amount-pill amount-pill--opening"
                  >
                    <i class="bi bi-wallet2 me-1"></i>
                    {{ directionOf(t) === "in" ? "+" : "-" }}{{ fmt(absAmount(t)) }} RWF
                  </span>

                  <span
                    v-else-if="directionOf(t) === 'in'"
                    class="amount-pill amount-pill--in"
                  >
                    <i class="bi bi-arrow-down-circle me-1"></i>
                    +{{ fmt(absAmount(t)) }} RWF
                  </span>

                  <span
                    v-else
                    class="amount-pill amount-pill--out"
                  >
                    <i class="bi bi-arrow-up-circle me-1"></i>
                    -{{ fmt(absAmount(t)) }} RWF
                  </span>
                </td>
              </tr>

              <tr v-if="!loading && pagedRows.length === 0">
                <td colspan="4" class="text-center text-muted py-5">
                  <div class="mb-2">
                    <i class="bi bi-inbox fs-2"></i>
                  </div>
                  No transactions found for this filter.
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="4" class="text-center text-muted py-5">
                  <i class="bi bi-hourglass-split me-2"></i>Loading statement...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-footer bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
        <div class="text-muted small">
          Tip: Use search to find a specific reference or transaction quickly.
        </div>

        <div class="d-flex gap-2 align-items-center">
          <button class="btn btn-outline-secondary btn-sm" @click="prevPage" :disabled="page <= 1 || loading">
            <i class="bi bi-chevron-left"></i>
          </button>

          <span class="small text-muted">
            Page <strong>{{ page }}</strong> / <strong>{{ totalPages }}</strong>
          </span>

          <button class="btn btn-outline-secondary btn-sm" @click="nextPage" :disabled="page >= totalPages || loading">
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import { getUser } from "@/services/auth";

export default {
  name: "MyStatementView",

  data() {
    const today = new Date();
    const to = today.toISOString().slice(0, 10);
    const fromDate = new Date(today.getFullYear(), 0, 1);
    const from = fromDate.toISOString().slice(0, 10);

    return {
      me: getUser(),
      loading: false,
      error: "",

      filters: {
        from,
        to,
        type: "",
        q: "",
      },

      statement: {},
      rows: [],
      page: 1,
      perPage: 15,
    };
  },

  computed: {
    totalPages() {
      const n = Math.ceil((this.rows.length || 0) / this.perPage);
      return Math.max(n, 1);
    },

    pagedRows() {
      const start = (this.page - 1) * this.perPage;
      return this.rows.slice(start, start + this.perPage);
    },

    chips() {
      let _in = 0;
      let _out = 0;

      for (const r of this.rows) {
        if (!r) continue;

        const dir = this.directionOf(r);
        const amt = this.absAmount(r);

        if (dir === "in") _in += amt;
        else _out += amt;
      }

      return {
        in: _in,
        out: _out,
        net: _in - _out,
      };
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    fmtDateTime(dt) {
      if (!dt) return "—";
      const s = String(dt);
      return s.includes("T") ? s.replace("T", " ").slice(0, 19) : s.slice(0, 19);
    },

    absAmount(t) {
      const amount = Number(t.amount ?? 0);
      if (amount > 0) return amount;

      const credit = Number(t.credit ?? 0);
      const debit = Number(t.debit ?? 0);

      if (credit > 0 && debit <= 0) return credit;
      if (debit > 0 && credit <= 0) return debit;

      return Math.abs(amount);
    },

    directionOf(t) {
      if (t.direction === "in" || t.direction === "out") return t.direction;

      const amount = Number(t.amount ?? 0);
      if (amount < 0) return "out";
      if (amount > 0) return "in";

      const credit = Number(t.credit ?? 0);
      const debit = Number(t.debit ?? 0);

      if (credit > 0 && debit <= 0) return "in";
      if (debit > 0 && credit <= 0) return "out";

      return "out";
    },

    isOpeningType(category) {
      return ["opening_balance", "opening_savings", "opening_loan"].includes(category);
    },

    humanType(t) {
      const cat = t.category || t.type || "";

      if (cat === "opening_balance") return "Opening Balance";
      if (cat === "opening_savings") return "Opening Savings";
      if (cat === "opening_loan") return "Migrated Opening Loan";
      if (cat === "contribution") return "Contribution";
      if (cat === "loan_disbursement") return "Loan Disbursement";
      if (cat === "loan_repayment") return "Loan Repayment";
      if (cat === "penalty_paid") return "Penalty Payment";
      if (cat === "penalty") return "Penalty Charge";
      if (cat === "profit") return "Profit";

      return cat ? String(cat).replaceAll("_", " ") : "Other";
    },

    applyPreset(which) {
      const now = new Date();
      const to = now.toISOString().slice(0, 10);

      if (which === "month") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        this.filters.from = start.toISOString().slice(0, 10);
        this.filters.to = to;
      } else if (which === "year") {
        const start = new Date(now.getFullYear(), 0, 1);
        this.filters.from = start.toISOString().slice(0, 10);
        this.filters.to = to;
      } else if (which === "30") {
        const start = new Date(now);
        start.setDate(start.getDate() - 30);
        this.filters.from = start.toISOString().slice(0, 10);
        this.filters.to = to;
      }

      this.page = 1;
      this.load();
    },

    prevPage() {
      if (this.page > 1) this.page -= 1;
    },

    nextPage() {
      if (this.page < this.totalPages) this.page += 1;
    },

    buildParams() {
      const p = {
        from: this.filters.from || null,
        to: this.filters.to || null,
      };

      Object.keys(p).forEach((k) => {
        if (p[k] === null || p[k] === "") delete p[k];
      });

      return p;
    },

    normalizeRows(payload) {
      this.statement = payload?.data || payload || {};
      const timeline = Array.isArray(this.statement?.timeline) ? this.statement.timeline : [];
      this.rows = [...timeline];
    },

    applyClientFilters() {
      let filtered = Array.isArray(this.statement?.timeline) ? [...this.statement.timeline] : [];

      if (this.filters.type) {
        const ty = String(this.filters.type).toLowerCase();
        filtered = filtered.filter((r) =>
          String(r.category || r.type || "").toLowerCase() === ty
        );
      }

      if (this.filters.q) {
        const q = String(this.filters.q).toLowerCase();
        filtered = filtered.filter((r) => {
          const hay = `${r.title || ""} ${r.reference || ""} ${r.reason || ""}`.toLowerCase();
          return hay.includes(q);
        });
      }

      this.rows = filtered;
      this.page = 1;
    },

    async load() {
      if (!this.me?.id) {
        this.error = "Unable to identify current user.";
        return;
      }

      this.loading = true;
      this.error = "";

      try {
        const res = await http.get(`/members/${this.me.id}/statement`, {
          params: this.buildParams(),
        });

        const payload = res?.data || {};
        this.normalizeRows(payload);
        this.applyClientFilters();
      } catch (e) {
        this.statement = {};
        this.rows = [];
        this.error = e?.response?.data?.message || e?.message || "Failed to load statement";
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
.member-statement-view {
  color: #0f172a;
}

.statement-hero {
  padding: 24px;
  border-radius: 26px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.14), rgba(16, 185, 129, 0.12));
  border: 1px solid rgba(148, 163, 184, 0.18);
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.05);
}

.hero-eyebrow {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #2563eb;
  font-weight: 700;
  margin-bottom: 6px;
}

.hero-title {
  font-weight: 800;
  color: #0f172a;
}

.hero-text {
  color: #475569;
  max-width: 760px;
}

.hero-pill {
  display: inline-flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid #e2e8f0;
  color: #475569;
  font-size: 0.9rem;
}

.quick-btn {
  border-radius: 14px;
  border: 1px solid #e2e8f0;
  background: rgba(255, 255, 255, 0.88);
}

.statement-card {
  border: 0;
  border-radius: 22px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
  overflow: hidden;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.statement-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.statement-card .card-header {
  border-bottom: 1px solid #e2e8f0;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
}

.summary-grid--compact {
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
}

.summary-item {
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  background: linear-gradient(180deg, #ffffff, #fbfdff);
  box-shadow: inset 0 0 0 1px rgba(99, 102, 241, 0.05);
}

.summary-value {
  font-weight: 700;
  color: #0f172a;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 999px;
  font-size: 13px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #0f172a;
}

.chip strong {
  margin-left: 4px;
}

.chip-in {
  border-color: rgba(25, 135, 84, 0.25);
  background: rgba(25, 135, 84, 0.08);
}

.chip-out {
  border-color: rgba(220, 38, 38, 0.25);
  background: rgba(220, 38, 38, 0.08);
}

.chip-net {
  border-color: rgba(59, 130, 246, 0.25);
  background: rgba(59, 130, 246, 0.08);
}

.form-control,
.form-select,
.input-group-text,
.btn {
  border-radius: 12px;
}

.table-responsive {
  border-radius: 20px;
  overflow: hidden;
}

.statement-table thead {
  background: rgba(59, 130, 246, 0.08);
}

.statement-table thead th {
  border-bottom: 0;
  color: #1e40af;
  font-weight: 700;
  padding: 14px 16px;
}

.statement-table tbody td {
  padding: 16px;
  border-bottom: 1px solid #eef2f7;
}

.statement-table tbody tr:hover {
  background: rgba(15, 23, 42, 0.03);
}

.row-opening {
  background: rgba(14, 165, 233, 0.05);
}

.type-pill {
  display: inline-block;
  padding: 7px 12px;
  border-radius: 999px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 0.85rem;
  font-weight: 600;
  color: #334155;
}

.amount-pill {
  display: inline-block;
  padding: 9px 12px;
  border-radius: 12px;
  font-weight: 700;
  min-width: 120px;
  text-align: center;
}

.amount-pill--in {
  background: rgba(22, 163, 74, 0.12);
  color: #15803d;
}

.amount-pill--out {
  background: rgba(220, 38, 38, 0.12);
  color: #b91c1c;
}

.amount-pill--opening {
  background: rgba(14, 165, 233, 0.12);
  color: #0369a1;
}

@media (max-width: 767.98px) {
  .statement-hero,
  .statement-card {
    border-radius: 18px;
  }

  .amount-pill {
    min-width: unset;
    width: 100%;
  }
}
</style>