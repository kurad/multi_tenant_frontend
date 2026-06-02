<template>
  <div class="container-fluid py-3 py-md-4 statement-page">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <button class="btn btn-sm btn-outline-secondary mb-2" @click="$router.back()">
          <i class="bi bi-arrow-left me-1"></i>Back
        </button>

        <h3 class="fw-bold mb-1">Member Financial Statement</h3>
        <div class="text-muted small">
          {{ member.name || "-" }} · {{ member.phone || member.email || "-" }}
        </div>
      </div>

      <div class="d-flex gap-2 flex-wrap">
        <button class="btn btn-outline-secondary" @click="windowPrint">
          <i class="bi bi-printer me-2"></i>Print
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">From</label>
            <input v-model="filters.from" type="date" class="form-control" />
          </div>

          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">To</label>
            <input v-model="filters.to" type="date" class="form-control" />
          </div>

          <div class="col-md-4 d-grid">
            <button class="btn btn-primary" :disabled="loading" @click="load">
              <i class="bi bi-funnel me-1"></i>
              {{ loading ? "Loading..." : "Apply" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="loading" class="text-muted py-3">Loading statement...</div>

    <template v-else>
      <div class="row g-3 mb-3">
        <div class="col-md-6 col-xl-3" v-for="card in cards" :key="card.label">
          <div class="summary-card h-100">
            <div class="text-muted small">{{ card.label }}</div>
            <div class="summary-value" :class="card.class || ''">
              {{ fmt(card.value) }} RWF
            </div>
          </div>
        </div>
      </div>

      <div class="card shadow-sm border-0 mb-3">
        <div class="card-header bg-white">
          <strong>Balance Sheet Summary</strong>
        </div>

        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-4">
              <div class="mini-box">
                <div class="text-muted small">Cash Position</div>
                <strong class="text-success">{{ fmt(summary.cash_position) }} RWF</strong>
              </div>
            </div>

            <div class="col-md-4">
              <div class="mini-box">
                <div class="text-muted small">Outstanding Loan</div>
                <strong class="text-danger">{{ fmt(summary.outstanding_loan) }} RWF</strong>
              </div>
            </div>

            <div class="col-md-4">
              <div class="mini-box">
                <div class="text-muted small">Ledger Balance</div>
                <strong :class="Number(summary.ledger_balance) >= 0 ? 'text-success' : 'text-danger'">
                  {{ fmt(summary.ledger_balance) }} RWF
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card shadow-sm border-0">
        <div class="card-header bg-white d-flex justify-content-between align-items-center">
          <div>
            <strong>Transaction Timeline</strong>
            <div class="text-muted small">{{ timeline.length }} record(s)</div>
          </div>
        </div>

        <div class="card-body p-0">
          <div class="table-responsive statement-table-wrap">
            <table class="table table-hover align-middle mb-0 statement-table">
              <thead class="table-light">
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th class="text-end">Debit</th>
                  <th class="text-end">Credit</th>
                  <th class="text-end">Balance</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="t in timeline" :key="t.id">
                  <td class="text-muted">{{ niceDate(t.date || t.datetime) }}</td>
                  <td>
                    <span class="badge text-bg-light border">
                      {{ humanType(t.type) }}
                    </span>
                  </td>
                  <td>
                    <div class="desc-text">{{ t.description || "-" }}</div>
                    <div class="small text-muted" v-if="t.source_type">
                      {{ t.source_type }} #{{ t.source_id || "-" }}
                    </div>
                  </td>
                  <td class="text-end text-danger">
                    {{ Number(t.debit) > 0 ? fmt(t.debit) : "—" }}
                  </td>
                  <td class="text-end text-success">
                    {{ Number(t.credit) > 0 ? fmt(t.credit) : "—" }}
                  </td>
                  <td
                    class="text-end fw-semibold"
                    :class="Number(t.balance) >= 0 ? 'text-success' : 'text-danger'"
                  >
                    {{ fmt(t.balance) }}
                  </td>
                </tr>

                <tr v-if="timeline.length === 0">
                  <td colspan="6" class="text-center text-muted py-4">
                    No transactions found for this member.
                  </td>
                </tr>
              </tbody>

              <tfoot v-if="timeline.length">
                <tr>
                  <th colspan="3">Total</th>
                  <th class="text-end text-danger">{{ fmt(summary.total_debits) }}</th>
                  <th class="text-end text-success">{{ fmt(summary.total_credits) }}</th>
                  <th class="text-end">{{ fmt(summary.ledger_balance) }}</th>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import { getMemberFinancialStatement } from "@/services/memberFinancialStatement";

export default {
  name: "MemberFinancialStatementView",

  data() {
    const today = new Date().toISOString().slice(0, 10);
    const year = new Date().getFullYear();

    return {
      loading: false,
      error: "",
      member: {},
      summary: {},
      timeline: [],
      filters: {
        from: `${year}-01-01`,
        to: today,
      },
    };
  },

  computed: {
    cards() {
      return [
        { label: "Opening Balance", value: this.summary.opening_balance },
        { label: "Contributions", value: this.summary.contributions, class: "text-success" },
        { label: "Loan Repaid", value: this.summary.loan_repaid, class: "text-success" },
        { label: "Opening Loan Migrated", value: this.summary.opening_loan_migrated, class: "text-danger" },
        { label: "Loan Disbursed", value: this.summary.loan_disbursed, class: "text-danger" },
        { label: "Penalties Paid", value: this.summary.penalties_paid },
        { label: "Profit", value: this.summary.profit },
        { label: "Withdrawals", value: this.summary.withdrawals, class: "text-danger" },
      ];
    },
  },

  mounted() {
    this.load();
  },

  methods: {
    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await getMemberFinancialStatement(this.$route.params.id, this.filters);
        const data = res.data?.data || {};

        this.member = data.member || {};
        this.summary = data.summary || {};
        this.timeline = Array.isArray(data.timeline) ? data.timeline : [];
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to load member financial statement.";
        this.member = {};
        this.summary = {};
        this.timeline = [];
      } finally {
        this.loading = false;
      }
    },

    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    niceDate(dt) {
      if (!dt) return "-";
      return String(dt).slice(0, 10);
    },

    humanType(type) {
      const labels = {
        opening_balance: "Opening Balance",
        opening_loan: "Opening Loan",
        contribution: "Contribution",
        loan_disbursement: "Loan Disbursement",
        loan_repayment: "Loan Repayment",
        penalty_paid: "Penalty Payment",
        profit: "Profit",
        member_withdrawal: "Withdrawal",
        member_exit_withdrawal: "Exit Withdrawal",
      };

      return labels[type] || String(type || "-").replaceAll("_", " ");
    },

    windowPrint() {
      window.print();
    },
  },
};
</script>

<style scoped>
.statement-page {
  color: #0f172a;
}

.summary-card,
.mini-box {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 16px;
  background: #fff;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.summary-value {
  font-size: 1.15rem;
  font-weight: 800;
  margin-top: 4px;
  overflow-wrap: anywhere;
}

.statement-table {
  table-layout: fixed;
  width: 100%;
}

.statement-table th:nth-child(1),
.statement-table td:nth-child(1) {
  width: 12%;
}

.statement-table th:nth-child(2),
.statement-table td:nth-child(2) {
  width: 16%;
}

.statement-table th:nth-child(3),
.statement-table td:nth-child(3) {
  width: 36%;
}

.statement-table th:nth-child(4),
.statement-table td:nth-child(4),
.statement-table th:nth-child(5),
.statement-table td:nth-child(5),
.statement-table th:nth-child(6),
.statement-table td:nth-child(6) {
  width: 12%;
}

.desc-text {
  overflow-wrap: anywhere;
}

.form-control,
.btn,
.card {
  border-radius: 14px;
}

@media print {
  .btn,
  input,
  .card:first-of-type {
    display: none !important;
  }

  .container-fluid {
    padding: 0 !important;
  }

  .card {
    box-shadow: none !important;
    border: 1px solid #ddd !important;
  }
}

@media (max-width: 767.98px) {
  .statement-table-wrap {
    overflow-x: hidden;
  }

  .statement-table,
  .statement-table thead,
  .statement-table tbody,
  .statement-table th,
  .statement-table td,
  .statement-table tr {
    display: block;
    width: 100%;
  }

  .statement-table thead {
    display: none;
  }

  .statement-table tr {
    border-bottom: 1px solid #e2e8f0;
    padding: 12px;
  }

  .statement-table td {
    border: 0;
    padding: 6px 0;
    text-align: left !important;
  }
}
</style>