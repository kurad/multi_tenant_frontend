<template>
  <div class="member-dashboard-view">
    <!-- Header -->
    <div class="page-hero mb-4">
      <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div>
          <div class="hero-eyebrow">Member Dashboard</div>
          
        </div>

        <div class="hero-filter-card">
          <div class="row g-2 align-items-end">
            <div class="col-12 col-sm-5">
              <label class="form-label small text-muted mb-1">From</label>
              <input
                v-model="filters.from"
                type="date"
                class="form-control"
              />
            </div>

            <div class="col-12 col-sm-5">
              <label class="form-label small text-muted mb-1">To</label>
              <input
                v-model="filters.to"
                type="date"
                class="form-control"
              />
            </div>

            <div class="col-12 col-sm-2 d-grid">
              <button
                class="btn btn-primary"
                @click="loadDashboard"
                :disabled="loading"
              >
                <span
                  v-if="loading"
                  class="spinner-border spinner-border-sm me-1"
                ></span>
                Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-3 d-flex flex-wrap gap-2">
        <span class="meta-pill">
          <i class="bi bi-envelope me-1"></i>
          {{ member.email || "No email" }}
        </span>

        <span class="meta-pill">
          <i class="bi bi-telephone me-1"></i>
          {{ member.phone || "No phone" }}
        </span>

        <span class="meta-pill">
          <i class="bi bi-calendar-range me-1"></i>
          {{ appliedFilters.from || "—" }} → {{ appliedFilters.to || "—" }}
        </span>

        <span v-if="loading" class="meta-pill">
          <i class="bi bi-hourglass-split me-1"></i>
          Loading...
        </span>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger shadow-sm">
      {{ error }}
    </div>

    <!-- Top KPIs -->
    <div class="row g-3 mb-4">
      <div class="col-md-6 col-xl-3">
        <div class="kpi-card kpi-card--amber h-100">
          <div class="d-flex justify-content-between align-items-start gap-3">
            <div>
              <div class="kpi-label">Opening Balance</div>
              <div class="kpi-value">{{ currency(openingBalance) }}</div>
              <div class="kpi-note">
                Starting balance found from your recent transactions.
              </div>
            </div>
            <div class="kpi-icon soft-amber">
              <i class="bi bi-archive"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="kpi-card kpi-card--blue h-100">
          <div class="d-flex justify-content-between align-items-start gap-3">
            <div>
              <div class="kpi-label">Current Balance</div>
              <div class="kpi-value">{{ currency(kpis.member_balance) }}</div>
              <div class="kpi-note">
                Your current net ledger balance.
              </div>
            </div>
            <div class="kpi-icon soft-blue">
              <i class="bi bi-wallet2"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="kpi-card kpi-card--indigo h-100">
          <div class="d-flex justify-content-between align-items-start gap-3">
            <div>
              <div class="kpi-label">Outstanding Loan</div>
              <div class="kpi-value">{{ currency(loans.outstanding_total) }}</div>
              <div class="kpi-note">
                Remaining unpaid loan amount.
              </div>
            </div>
            <div class="kpi-icon soft-indigo">
              <i class="bi bi-bank"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="kpi-card kpi-card--red h-100">
          <div class="d-flex justify-content-between align-items-start gap-3">
            <div>
              <div class="kpi-label">Unpaid Penalties</div>
              <div class="kpi-value">{{ currency(penalties.unpaid_amount) }}</div>
              <div class="kpi-note">
                {{ penalties.unpaid_count || 0 }} unpaid penalty item(s).
              </div>
            </div>
            <div class="kpi-icon soft-red">
              <i class="bi bi-exclamation-octagon"></i>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick flow stats -->
    <div class="row g-3 mb-4">
      <div class="col-md-6 col-xl-3">
        <div class="flow-card flow-card--in h-100">
          <div class="flow-label">Contributions In</div>
          <div class="flow-value">{{ currency(period.contributions_in) }}</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="flow-card flow-card--in h-100">
          <div class="flow-label">Loan Repayment In</div>
          <div class="flow-value">{{ currency(period.loan_repayment_cash_in) }}</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="flow-card flow-card--in h-100">
          <div class="flow-label">Penalty Payment In</div>
          <div class="flow-value">{{ currency(period.penalty_cash_in) }}</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="flow-card flow-card--out h-100">
          <div class="flow-label">Withdrawals Out</div>
          <div class="flow-value">{{ currency(withdrawalsTotal) }}</div>
        </div>
      </div>
    </div>

    <!-- Summary sections -->
    <div class="row g-3 mb-4">
      <div class="col-lg-4">
        <div class="summary-card h-100">
          <div class="summary-header">
            <i class="bi bi-cash-coin me-2 text-primary"></i>
            Loans
          </div>

          <div class="summary-list">
            <div class="summary-item">
              <span>Outstanding Total</span>
              <strong>{{ currency(loans.outstanding_total) }}</strong>
            </div>

            <div class="summary-item">
              <span>Outstanding Principal</span>
              <strong>{{ currency(loans.outstanding_principal) }}</strong>
            </div>

            <div class="summary-item">
              <span>Outstanding Interest</span>
              <strong>{{ currency(loans.outstanding_interest) }}</strong>
            </div>

            <div class="summary-item">
              <span>Active Loans</span>
              <strong>{{ loans.active_count || 0 }}</strong>
            </div>

            <div class="summary-item">
              <span>Overdue Loans</span>
              <strong :class="{ 'text-danger': (loans.overdue_count || 0) > 0 }">
                {{ loans.overdue_count || 0 }}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="summary-card h-100">
          <div class="summary-header">
            <i class="bi bi-shield-exclamation me-2 text-danger"></i>
            Penalties
          </div>

          <div class="summary-list">
            <div class="summary-item">
              <span>Unpaid Count</span>
              <strong>{{ penalties.unpaid_count || 0 }}</strong>
            </div>

            <div class="summary-item">
              <span>Unpaid Amount</span>
              <strong class="text-danger">{{ currency(penalties.unpaid_amount) }}</strong>
            </div>

            <div class="summary-item">
              <span>Created This Period</span>
              <strong>{{ period.penalties_created_count || 0 }}</strong>
            </div>

            <div class="summary-item">
              <span>Paid This Period</span>
              <strong class="text-success">{{ period.penalties_paid_count || 0 }}</strong>
            </div>

            <div class="summary-item">
              <span>Waived This Period</span>
              <strong>{{ period.penalties_waived_count || 0 }}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="summary-card h-100">
          <div class="summary-header">
            <i class="bi bi-cash-stack me-2 text-success"></i>
            Account Summary
          </div>

          <div class="summary-list">
            <div class="summary-item">
              <span>Opening Balance</span>
              <strong>{{ currency(openingBalance) }}</strong>
            </div>

            <div class="summary-item">
              <span>Total Contributions</span>
              <strong>{{ currency(period.contributions_in) }}</strong>
            </div>

            <div class="summary-item">
              <span>Total Withdrawals</span>
              <strong>{{ currency(withdrawalsTotal) }}</strong>
            </div>

            <div class="summary-item">
              <span>Current Balance</span>
              <strong>{{ currency(kpis.member_balance) }}</strong>
            </div>

            <div class="summary-item">
              <span>Transactions Shown</span>
              <strong>{{ recentTransactions.length }}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Extra details -->
    <div class="row g-3 mb-4">
      <div class="col-md-6 col-xl-3">
        <div class="mini-stat h-100">
          <div class="mini-stat-label">Loan Repaid Total</div>
          <div class="mini-stat-value">{{ currency(period.loan_repaid_total) }}</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="mini-stat h-100">
          <div class="mini-stat-label">Principal Recovered</div>
          <div class="mini-stat-value">{{ currency(period.principal_recovered) }}</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="mini-stat h-100">
          <div class="mini-stat-label">Interest Collected</div>
          <div class="mini-stat-value">{{ currency(period.interest_collected) }}</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="mini-stat h-100">
          <div class="mini-stat-label">Profit In</div>
          <div class="mini-stat-value">{{ currency(period.profit_in) }}</div>
        </div>
      </div>
    </div>

    <!-- Recent transactions -->
    <div class="transactions-card">
      <div class="transactions-card-header">
        <div>
          <h5 class="mb-1 fw-bold">Recent Transactions</h5>
          <div class="text-muted small">
            Latest records from your member ledger.
          </div>
        </div>

        <span class="tx-count-pill">
          {{ recentTransactions.length }} record(s)
        </span>
      </div>

      <div v-if="loading" class="empty-state">
        Loading dashboard...
      </div>

      <div v-else-if="recentTransactions.length === 0" class="empty-state">
        <i class="bi bi-inbox fs-3 d-block mb-2"></i>
        No recent transactions found.
      </div>

      <div v-else class="table-responsive">
        <table class="table align-middle mb-0 dashboard-table">
          <thead>
            <tr>
              <th style="width: 20%">Date</th>
              <th style="width: 18%">Type</th>
              <th>Reference</th>
              <th style="width: 20%" class="text-end">Amount</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="t in recentTransactions" :key="t.id">
              <td class="text-muted">
                {{ formatDateTime(t.created_at) }}
              </td>

              <td>
                <span class="type-badge">
                  {{ humanType(t.type) }}
                </span>
              </td>

              <td class="text-muted">
                {{ cleanReference(t.reference, t.type) }}
              </td>

              <td class="text-end">
                <span
                  v-if="Number(t.credit) > 0"
                  class="amount-badge amount-badge--in"
                >
                  +{{ fmt(t.credit) }}
                </span>

                <span
                  v-else
                  class="amount-badge amount-badge--out"
                >
                  -{{ fmt(t.debit) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";

export default {
  name: "MemberDashboardView",

  data() {
    const today = new Date();
    const to = today.toISOString().slice(0, 10);
    const fromDate = new Date(today.getFullYear(), 0, 1);
    const from = fromDate.toISOString().slice(0, 10);

    return {
      loading: false,
      error: "",

      member: {
        id: null,
        name: "",
        email: "",
        phone: "",
        role: "",
      },

      filters: {
        from,
        to,
      },

      appliedFilters: {
        from,
        to,
      },

      kpis: {
        member_balance: 0,
      },

      period: {
        contributions_in: 0,
        loan_repayment_cash_in: 0,
        loan_repaid_total: 0,
        principal_recovered: 0,
        interest_collected: 0,
        penalty_cash_in: 0,
        profit_in: 0,
        loan_disbursed_out: 0,
        opening_loan_migrated: 0,
        penalties_created_count: 0,
        penalties_created_amount: 0,
        penalties_paid_count: 0,
        penalties_paid_amount: 0,
        penalties_waived_count: 0,
        penalties_waived_amount: 0,
      },

      loans: {
        outstanding_total: 0,
        outstanding_principal: 0,
        outstanding_interest: 0,
        overdue_count: 0,
        active_count: 0,
      },

      penalties: {
        unpaid_count: 0,
        unpaid_amount: 0,
      },

      recentTransactions: [],
    };
  },

  computed: {
    openingBalance() {
      const openingTx = this.recentTransactions.find(
        (t) => t.type === "opening_balance"
      );

      return Number(openingTx?.credit || 0);
    },

    withdrawalsTotal() {
      return this.recentTransactions
        .filter((t) =>
          ["member_withdrawal", "member_exit_withdrawal"].includes(t.type)
        )
        .reduce((sum, t) => sum + Number(t.debit || 0), 0);
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    currency(n) {
      return `${this.fmt(n)} RWF`;
    },

    formatDateTime(dt) {
      if (!dt) return "—";

      try {
        return new Date(dt).toLocaleString("en-GB", {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch (e) {
        const s = String(dt);
        return s.includes("T")
          ? s.replace("T", " ").slice(0, 19)
          : s.slice(0, 19);
      }
    },

    humanType(type) {
      const labels = {
        contribution: "Contribution",
        contribution_reversal: "Contribution Reversal",
        contribution_undo: "Contribution Undo",
        loan_repayment: "Loan Repayment",
        loan_repayment_reversal: "Loan Repayment Reversal",
        loan_repayment_undo: "Loan Repayment Undo",
        profit: "Profit",
        profit_reversal: "Profit Reversal",
        profit_undo: "Profit Undo",
        penalty_paid: "Penalty Payment",
        penalty_paid_reversal: "Penalty Payment Reversal",
        penalty_paid_undo: "Penalty Payment Undo",
        loan_disbursement: "Loan Disbursement",
        opening_loan: "Migrated Opening Loan",
        opening_balance: "Opening Balance",
        member_withdrawal: "Partial Withdrawal",
        member_exit_withdrawal: "Exit Withdrawal",
      };

      return labels[type] || (type ? String(type).replaceAll("_", " ") : "Transaction");
    },

    cleanReference(reference, type) {
      if (!reference) return "—";

      if (type === "contribution") {
        return reference
          .replace(/\[BATCH:\d+\]\s*/i, "")
          .replace(/\s+ID\s+\d+$/i, "");
      }

      if (type === "member_withdrawal" || type === "member_exit_withdrawal") {
        return reference.replace(" - ", " — ");
      }

      return reference;
    },

    buildParams() {
      const p = {
        from: this.filters.from || undefined,
        to: this.filters.to || undefined,
      };

      Object.keys(p).forEach((k) => {
        if (p[k] === undefined || p[k] === "") delete p[k];
      });

      return p;
    },

    resetData() {
      this.member = {
        id: null,
        name: "",
        email: "",
        phone: "",
        role: "",
      };

      this.kpis = {
        member_balance: 0,
      };

      this.period = {
        contributions_in: 0,
        loan_repayment_cash_in: 0,
        loan_repaid_total: 0,
        principal_recovered: 0,
        interest_collected: 0,
        penalty_cash_in: 0,
        profit_in: 0,
        loan_disbursed_out: 0,
        opening_loan_migrated: 0,
        penalties_created_count: 0,
        penalties_created_amount: 0,
        penalties_paid_count: 0,
        penalties_paid_amount: 0,
        penalties_waived_count: 0,
        penalties_waived_amount: 0,
      };

      this.loans = {
        outstanding_total: 0,
        outstanding_principal: 0,
        outstanding_interest: 0,
        overdue_count: 0,
        active_count: 0,
      };

      this.penalties = {
        unpaid_count: 0,
        unpaid_amount: 0,
      };

      this.recentTransactions = [];
    },

    async loadDashboard() {
      this.loading = true;
      this.error = "";

      try {
        const res = await http.get("/me/dashboard", {
          params: this.buildParams(),
        });

        const payload = res?.data || {};

        this.member = {
          id: payload?.member?.id || null,
          name: payload?.member?.name || "",
          email: payload?.member?.email || "",
          phone: payload?.member?.phone || "",
          role: payload?.member?.role || "",
        };

        this.appliedFilters = {
          from: payload?.filters?.from || this.filters.from || "",
          to: payload?.filters?.to || this.filters.to || "",
        };

        this.kpis = {
          member_balance: Number(payload?.kpis?.member_balance || 0),
        };

        this.period = {
          contributions_in: Number(payload?.kpis?.period?.contributions_in || 0),
          loan_repayment_cash_in: Number(payload?.kpis?.period?.loan_repayment_cash_in || 0),
          loan_repaid_total: Number(payload?.kpis?.period?.loan_repaid_total || 0),
          principal_recovered: Number(payload?.kpis?.period?.principal_recovered || 0),
          interest_collected: Number(payload?.kpis?.period?.interest_collected || 0),
          penalty_cash_in: Number(payload?.kpis?.period?.penalty_cash_in || 0),
          profit_in: Number(payload?.kpis?.period?.profit_in || 0),
          loan_disbursed_out: Number(payload?.kpis?.period?.loan_disbursed_out || 0),
          opening_loan_migrated: Number(payload?.kpis?.period?.opening_loan_migrated || 0),
          penalties_created_count: Number(payload?.kpis?.period?.penalties_created_count || 0),
          penalties_created_amount: Number(payload?.kpis?.period?.penalties_created_amount || 0),
          penalties_paid_count: Number(payload?.kpis?.period?.penalties_paid_count || 0),
          penalties_paid_amount: Number(payload?.kpis?.period?.penalties_paid_amount || 0),
          penalties_waived_count: Number(payload?.kpis?.period?.penalties_waived_count || 0),
          penalties_waived_amount: Number(payload?.kpis?.period?.penalties_waived_amount || 0),
        };

        this.loans = {
          outstanding_total: Number(payload?.kpis?.loans?.outstanding_total || 0),
          outstanding_principal: Number(payload?.kpis?.loans?.outstanding_principal || 0),
          outstanding_interest: Number(payload?.kpis?.loans?.outstanding_interest || 0),
          overdue_count: Number(payload?.kpis?.loans?.overdue_count || 0),
          active_count: Number(payload?.kpis?.loans?.active_count || 0),
        };

        this.penalties = {
          unpaid_count: Number(payload?.kpis?.penalties?.unpaid_count || 0),
          unpaid_amount: Number(payload?.kpis?.penalties?.unpaid_amount || 0),
        };

        this.recentTransactions = Array.isArray(payload?.recent_transactions)
          ? payload.recent_transactions
          : [];
      } catch (e) {
        this.resetData();
        this.error =
          e?.response?.data?.message ||
          e?.message ||
          "Failed to load dashboard";
      } finally {
        this.loading = false;
      }
    },
  },

  mounted() {
    this.loadDashboard();
  },
};
</script>

<style scoped>
.member-dashboard-view {
  color: #0f172a;
}

.page-hero {
  padding: 24px;
  border-radius: 26px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(16, 185, 129, 0.10));
  border: 1px solid rgba(148, 163, 184, 0.18);
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.05);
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
  max-width: 700px;
}

.hero-filter-card {
  width: 100%;
  max-width: 520px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 14px;
}

.meta-pill {
  display: inline-flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid #e2e8f0;
  color: #475569;
  font-size: 0.9rem;
}

.kpi-card {
  position: relative;
  padding: 22px;
  border-radius: 22px;
  background: linear-gradient(180deg, #ffffff, #f8fafc);
  border: 1px solid #e2e8f0;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
  transition: all 0.2s ease;
}

.kpi-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 18px 34px rgba(15, 23, 42, 0.08);
}

.kpi-card::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 4px;
  border-top-left-radius: 22px;
  border-top-right-radius: 22px;
}

.kpi-card--amber::before {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
}

.kpi-card--blue::before {
  background: linear-gradient(90deg, #2563eb, #38bdf8);
}

.kpi-card--indigo::before {
  background: linear-gradient(90deg, #4f46e5, #2563eb);
}

.kpi-card--red::before {
  background: linear-gradient(90deg, #dc2626, #fb7185);
}

.kpi-label {
  font-size: 0.92rem;
  color: #64748b;
  margin-bottom: 8px;
}

.kpi-value {
  font-size: 1.6rem;
  font-weight: 800;
  line-height: 1.2;
  color: #0f172a;
}

.kpi-note {
  margin-top: 8px;
  font-size: 0.9rem;
  color: #64748b;
}

.kpi-icon {
  width: 54px;
  height: 54px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.soft-amber {
  background: rgba(245, 158, 11, 0.14);
  color: #d97706;
}

.soft-blue {
  background: rgba(37, 99, 235, 0.12);
  color: #2563eb;
}

.soft-indigo {
  background: rgba(79, 70, 229, 0.12);
  color: #4f46e5;
}

.soft-red {
  background: rgba(220, 38, 38, 0.12);
  color: #dc2626;
}

.flow-card {
  padding: 18px;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.flow-card--in {
  background: linear-gradient(135deg, rgba(22, 163, 74, 0.14), rgba(22, 163, 74, 0.05));
  border-color: rgba(22, 163, 74, 0.18);
}

.flow-card--out {
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.14), rgba(220, 38, 38, 0.05));
  border-color: rgba(220, 38, 38, 0.18);
}

.flow-label {
  font-size: 0.92rem;
  color: #475569;
  margin-bottom: 8px;
  font-weight: 600;
}

.flow-value {
  font-size: 1.2rem;
  font-weight: 800;
  color: #0f172a;
}

.summary-card {
  padding: 22px;
  border-radius: 22px;
  background: #fff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
}

.summary-header {
  font-size: 1rem;
  font-weight: 700;
  margin-bottom: 18px;
  color: #0f172a;
}

.summary-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px dashed #e2e8f0;
  color: #334155;
}

.summary-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.mini-stat {
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff, #f8fafc);
  border: 1px solid #e2e8f0;
  padding: 18px;
  text-align: center;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.mini-stat-label {
  color: #64748b;
  font-size: 0.88rem;
  margin-bottom: 8px;
}

.mini-stat-value {
  color: #0f172a;
  font-size: 1.15rem;
  font-weight: 800;
}

.transactions-card {
  border-radius: 24px;
  background: #fff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

.transactions-card-header {
  padding: 20px 22px;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #ffffff, #fbfdff);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.tx-count-pill {
  display: inline-flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 0.85rem;
  font-weight: 700;
}

.dashboard-table thead th {
  background: #f8fafc;
  color: #475569;
  font-weight: 700;
  border-bottom: 1px solid #e2e8f0;
  padding: 14px 16px;
}

.dashboard-table tbody td {
  padding: 16px;
  border-bottom: 1px solid #f1f5f9;
}

.dashboard-table tbody tr:hover {
  background: #fafcff;
}

.type-badge {
  display: inline-block;
  padding: 7px 12px;
  border-radius: 999px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 0.85rem;
  font-weight: 600;
  color: #334155;
}

.amount-badge {
  display: inline-block;
  padding: 8px 12px;
  border-radius: 12px;
  font-weight: 700;
  min-width: 110px;
  text-align: center;
}

.amount-badge--in {
  background: rgba(22, 163, 74, 0.12);
  color: #15803d;
}

.amount-badge--out {
  background: rgba(220, 38, 38, 0.12);
  color: #b91c1c;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: #64748b;
}

.footer-note {
  text-align: center;
  color: #64748b;
  font-size: 0.92rem;
}

@media (max-width: 767.98px) {
  .page-hero,
  .kpi-card,
  .summary-card,
  .transactions-card {
    border-radius: 18px;
  }

  .transactions-card-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .kpi-value {
    font-size: 1.35rem;
  }
}
</style>