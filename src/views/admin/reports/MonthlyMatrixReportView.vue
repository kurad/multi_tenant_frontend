<template>
  <div class="container-fluid py-3 py-md-4 matrix-page">
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">Monthly Financial Matrix</h3>
        <div class="text-muted small">
          Excel-like view of contributions and loan repayments by month.
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2">
        <button
          class="btn btn-outline-success"
          :disabled="exporting || loading || !filters.to"
          @click="exportExcel"
        >
          <span v-if="exporting">
            <span class="spinner-border spinner-border-sm me-1"></span>
            Exporting...
          </span>
          <span v-else>
            <i class="bi bi-file-earmark-excel me-1"></i>
            Export Excel
          </span>
        </button>

        <button class="btn btn-primary" :disabled="loading" @click="loadReport">
          <span v-if="loading">
            <span class="spinner-border spinner-border-sm me-1"></span>
            Loading...
          </span>
          <span v-else>
            <i class="bi bi-arrow-clockwise me-1"></i>
            Refresh
          </span>
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- Filters -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label">From</label>
            <input v-model="filters.from" type="month" class="form-control" />
          </div>

          <div class="col-md-3">
            <label class="form-label">To</label>
            <input v-model="filters.to" type="month" class="form-control" />
          </div>

          <div class="col-md-4">
            <label class="form-label">Search member</label>
            <input
              v-model.trim="search"
              type="text"
              class="form-control"
              placeholder="Search by name, phone or email..."
            />
          </div>

          <div class="col-md-2 d-grid">
            <button
              class="btn btn-outline-primary"
              :disabled="loading"
              @click="loadReport"
            >
              Apply
            </button>
          </div>
        </div>

        <div class="text-muted small mt-3">
          Period: <strong>{{ filters.from || "-" }}</strong> to
          <strong>{{ filters.to || "-" }}</strong>
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <ul class="nav nav-pills mb-3">
      <li class="nav-item">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'contributions' }"
          @click="activeTab = 'contributions'"
        >
          Contributions
          <span class="badge text-bg-light ms-1">
            {{ filteredContributions.length }}
          </span>
        </button>
      </li>

      <li class="nav-item">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'loans' }"
          @click="activeTab = 'loans'"
        >
          Loan Repayments
          <span class="badge text-bg-light ms-1">
            {{ filteredLoans.length }}
          </span>
        </button>
      </li>
    </ul>

    <!-- Contributions Tab -->
    <div v-if="activeTab === 'contributions'" class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between gap-2"
      >
        <div>
          <strong>Contributions Matrix</strong>
          <div class="text-muted small">
            Monthly contributed amount, selected-period total, and contribution
            balance.
          </div>
        </div>

        <div class="small text-muted">
          Total visible:
          <strong>{{ fmt(contributionVisibleTotal) }} RWF</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="matrix-wrap">
          <table class="table table-sm table-bordered matrix-table mb-0">
            <thead>
              <tr>
                <th class="member-col">Member</th>

                <th
                  v-for="month in months"
                  :key="month"
                  class="text-end month-col"
                >
                  {{ monthLabel(month) }}
                </th>

                <th class="text-end total-col">Total</th>
                <th class="text-end total-col">Balance</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="row in filteredContributions" :key="row.member_id">
                <td class="member-col">
                  <div class="fw-semibold member-name">
                    {{ row.member_name || "-" }}
                  </div>
                  <div class="small text-muted member-contact">
                    {{ row.phone || row.email || "-" }}
                  </div>
                </td>

                <td
                  v-for="month in months"
                  :key="month"
                  class="text-end"
                  :class="{ 'zero-cell': amount(row.months?.[month]) <= 0 }"
                >
                  {{ fmt(row.months?.[month]) }}
                </td>

                <td class="text-end fw-semibold">
                  {{ fmt(row.total) }}
                </td>

                <td class="text-end fw-bold">
                  {{ fmt(row.balance) }}
                </td>
              </tr>

              <tr v-if="loading">
                <td
                  :colspan="months.length + 3"
                  class="text-center text-muted py-4"
                >
                  Loading report...
                </td>
              </tr>

              <tr v-if="!loading && filteredContributions.length === 0">
                <td
                  :colspan="months.length + 3"
                  class="text-center text-muted py-4"
                >
                  No contribution records found.
                </td>
              </tr>
            </tbody>

            <tfoot v-if="filteredContributions.length > 0">
              <tr>
                <th>Visible Total</th>

                <th v-for="month in months" :key="month" class="text-end">
                  {{ fmt(contributionMonthTotal(month)) }}
                </th>

                <th class="text-end">
                  {{ fmt(contributionVisibleTotal) }}
                </th>

                <th class="text-end">
                  {{ fmt(contributionVisibleBalance) }}
                </th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>

    <!-- Loans Tab -->
    <div v-if="activeTab === 'loans'" class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between gap-2"
      >
        <div>
          <strong>Loan Repayments Matrix</strong>
          <div class="text-muted small">
            Each month shows installment, paid amount, and penalty.
          </div>
        </div>

        <div class="small text-muted">
          Total repaid visible:
          <strong>{{ fmt(loanVisibleRepaidTotal) }} RWF</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="matrix-wrap">
          <table class="table table-sm table-bordered matrix-table mb-0">
            <thead>
              <tr>
                <th class="member-col">Member</th>

                <th
                  v-for="month in months"
                  :key="month"
                  class="text-end loan-month-col"
                >
                  {{ monthLabel(month) }}
                  <div class="small text-muted fw-normal">I/P/Pen</div>
                </th>

                <th class="text-end total-col">Inst.</th>
                <th class="text-end total-col">Repaid</th>
                <th class="text-end total-col">Pen.</th>
                <th class="text-end total-col">Outstanding</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="row in filteredLoans" :key="row.loan_id">
                <td class="member-col">
                  <div class="fw-semibold member-name">
                    {{ row.member_name || "-" }}
                  </div>

                  <div class="small text-muted member-contact">
                    {{ row.phone || row.email || "-" }}
                  </div>

                  <div class="small mt-1">
                    <span class="badge text-bg-light border">
                      {{ row.loan_status || "-" }}
                    </span>
                  </div>
                </td>

                <td v-for="month in months" :key="month" class="text-end">
                  <div class="loan-cell">
                    <div>
                      <span class="text-muted">I:</span>
                      {{ fmt(row.months?.[month]?.installment) }}
                    </div>

                    <div>
                      <span class="text-muted">P:</span>
                      <strong>{{ fmt(row.months?.[month]?.repaid) }}</strong>
                    </div>

                    <div
                      :class="{
                        'text-danger fw-semibold':
                          amount(row.months?.[month]?.penalty) > 0,
                        'text-muted': amount(row.months?.[month]?.penalty) <= 0,
                      }"
                    >
                      <span>Pen:</span>
                      {{ fmt(row.months?.[month]?.penalty) }}
                    </div>
                  </div>
                </td>

                <td class="text-end fw-semibold">
                  {{ fmt(row.installment_total) }}
                </td>

                <td class="text-end fw-bold">
                  {{ fmt(row.repaid_total) }}
                </td>

                <td
                  class="text-end"
                  :class="{
                    'text-danger fw-bold': amount(row.penalty_total) > 0,
                  }"
                >
                  {{ fmt(row.penalty_total) }}
                </td>

                <td class="text-end fw-bold">
                  {{ fmt(row.outstanding_balance) }}
                </td>
              </tr>

              <tr v-if="loading">
                <td
                  :colspan="months.length + 5"
                  class="text-center text-muted py-4"
                >
                  Loading report...
                </td>
              </tr>

              <tr v-if="!loading && filteredLoans.length === 0">
                <td
                  :colspan="months.length + 5"
                  class="text-center text-muted py-4"
                >
                  No loan repayment records found.
                </td>
              </tr>
            </tbody>

            <tfoot v-if="filteredLoans.length > 0">
              <tr>
                <th>Visible Total</th>

                <th v-for="month in months" :key="month" class="text-end">
                  <div class="loan-cell">
                    <div>
                      <span class="text-muted">I:</span>
                      {{ fmt(loanMonthTotal(month, "installment")) }}
                    </div>

                    <div>
                      <span class="text-muted">P:</span>
                      {{ fmt(loanMonthTotal(month, "repaid")) }}
                    </div>

                    <div>
                      <span class="text-muted">Pen:</span>
                      {{ fmt(loanMonthTotal(month, "penalty")) }}
                    </div>
                  </div>
                </th>

                <th class="text-end">
                  {{ fmt(loanVisibleInstallmentTotal) }}
                </th>

                <th class="text-end">
                  {{ fmt(loanVisibleRepaidTotal) }}
                </th>

                <th class="text-end">
                  {{ fmt(loanVisiblePenaltyTotal) }}
                </th>

                <th class="text-end">
                  {{ fmt(loanVisibleOutstandingTotal) }}
                </th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";

export default {
  name: "MonthlyMatrixReportView",

  data() {
    const today = new Date();
    const year = today.getFullYear();
    const ym = today.toISOString().slice(0, 7);
    const january = `${year}-01`;

    return {
      loading: false,
      exporting: false,
      error: "",

      activeTab: "contributions",
      search: "",

      filters: {
        from: january,
        to: ym,
      },

      months: [],
      contributions: [],
      loans: [],
    };
  },

  computed: {
    filteredContributions() {
      return this.filterBySearch(this.contributions);
    },

    filteredLoans() {
      return this.filterBySearch(this.loans);
    },

    contributionVisibleTotal() {
      return this.filteredContributions.reduce(
        (sum, row) => sum + this.amount(row.total),
        0,
      );
    },

    contributionVisibleBalance() {
      return this.filteredContributions.reduce(
        (sum, row) => sum + this.amount(row.balance),
        0,
      );
    },

    loanVisibleInstallmentTotal() {
      return this.filteredLoans.reduce(
        (sum, row) => sum + this.amount(row.installment_total),
        0,
      );
    },

    loanVisibleRepaidTotal() {
      return this.filteredLoans.reduce(
        (sum, row) => sum + this.amount(row.repaid_total),
        0,
      );
    },

    loanVisiblePenaltyTotal() {
      return this.filteredLoans.reduce(
        (sum, row) => sum + this.amount(row.penalty_total),
        0,
      );
    },

    loanVisibleOutstandingTotal() {
      return this.filteredLoans.reduce(
        (sum, row) => sum + this.amount(row.outstanding_balance),
        0,
      );
    },
  },

  mounted() {
    this.loadReport();
  },

  methods: {
    amount(n) {
      return Number(n || 0);
    },

    fmt(n) {
      return this.amount(n).toLocaleString();
    },

    monthLabel(month) {
      const [year, m] = String(month).split("-");
      const date = new Date(Number(year), Number(m) - 1, 1);

      return date.toLocaleDateString(undefined, {
        month: "short",
      });
    },

    filterBySearch(rows) {
      const q = String(this.search || "")
        .toLowerCase()
        .trim();

      if (!q) return rows;

      return rows.filter((row) => {
        const name = String(row.member_name || "").toLowerCase();
        const phone = String(row.phone || "").toLowerCase();
        const email = String(row.email || "").toLowerCase();

        return name.includes(q) || phone.includes(q) || email.includes(q);
      });
    },

    contributionMonthTotal(month) {
      return this.filteredContributions.reduce(
        (sum, row) => sum + this.amount(row.months?.[month]),
        0,
      );
    },

    loanMonthTotal(month, key) {
      return this.filteredLoans.reduce(
        (sum, row) => sum + this.amount(row.months?.[month]?.[key]),
        0,
      );
    },

    async loadReport() {
      this.loading = true;
      this.error = "";

      try {
        const res = await http.get("/reports/monthly-matrix", {
          params: {
            from: this.filters.from,
            to: this.filters.to,
          },
        });

        const data = res.data?.data || {};

        this.filters.from = data.from || this.filters.from;
        this.filters.to = data.to || this.filters.to;

        this.months = Array.isArray(data.months) ? data.months : [];

        this.contributions = Array.isArray(data.contributions)
          ? data.contributions
          : [];

        this.loans = Array.isArray(data.loans) ? data.loans : [];
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to load monthly matrix report.";

        this.months = [];
        this.contributions = [];
        this.loans = [];
      } finally {
        this.loading = false;
      }
    },

    async exportExcel() {
      this.exporting = true;
      this.error = "";

      try {
        const res = await http.get("/reports/monthly-matrix/export", {
          params: {
            from: this.filters.from,
            to: this.filters.to,
          },
          responseType: "blob",
        });

        const blob = new Blob([res.data], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `monthly_matrix_report_${this.filters.from}_to_${this.filters.to}.xlsx`;

        document.body.appendChild(link);
        link.click();

        link.remove();
        window.URL.revokeObjectURL(url);
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          "Failed to export monthly matrix report.";
      } finally {
        this.exporting = false;
      }
    },
  },
};
</script>

<style scoped>
.matrix-page {
  color: #0f172a;
}

.card,
.btn,
.form-control,
.nav-link {
  border-radius: 14px;
}

.matrix-wrap {
  width: 100%;
  overflow-x: hidden;
  overflow-y: visible;
  max-height: none;
}

.matrix-table {
  width: 100%;
  table-layout: fixed;
  font-size: 0.76rem;
  white-space: normal;
}

.matrix-table th,
.matrix-table td {
  padding: 0.35rem 0.25rem;
  vertical-align: middle;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.matrix-table thead th {
  position: sticky;
  top: 0;
  z-index: 5;
  background: #f8fafc;
  vertical-align: middle;
}

.matrix-table tfoot th {
  position: sticky;
  bottom: 0;
  z-index: 5;
  background: #f8fafc;
}

.member-col {
  width: 16%;
  min-width: 0;
  max-width: none;
}

.month-col,
.loan-month-col {
  width: auto;
  min-width: 0;
}

.total-col {
  width: 9%;
  min-width: 0;
}

.member-name {
  line-height: 1.2;
}

.member-contact {
  line-height: 1.15;
}

.zero-cell {
  color: #94a3b8;
  background: #f8fafc;
}

.loan-cell {
  line-height: 1.25;
  font-size: 0.72rem;
}

.loan-cell div {
  white-space: normal;
}

.nav-pills .nav-link {
  color: #334155;
}

.nav-pills .nav-link.active {
  color: #fff;
}

@media (max-width: 1199px) {
  .matrix-table {
    font-size: 0.68rem;
  }

  .loan-cell {
    font-size: 0.65rem;
  }

  .matrix-table th,
  .matrix-table td {
    padding: 0.3rem 0.2rem;
  }
}

@media (max-width: 767.98px) {
  .matrix-table {
    font-size: 0.62rem;
  }

  .loan-cell {
    font-size: 0.6rem;
  }

  .member-col {
    width: 18%;
  }

  .total-col {
    width: 10%;
  }

  .nav-pills {
    gap: 6px;
  }

  .nav-pills .nav-link {
    padding: 0.45rem 0.65rem;
  }
}
</style>
