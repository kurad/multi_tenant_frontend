<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">My Penalties</h3>
        <div class="text-muted small">
          Track unpaid, paid, and waived penalties by financial year.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span v-if="selectedFinancialYear" class="badge text-bg-light border">
            <i class="bi bi-calendar-check me-1"></i>
            {{ selectedFinancialYear.year_key }}
          </span>

          <span v-if="loadingAny" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>
        </div>
      </div>

      <div class="d-flex gap-2">
        <button
          class="btn btn-outline-secondary btn-sm"
          :disabled="loadingAny"
          @click="reset"
        >
          <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
        </button>

        <button
          class="btn btn-dark btn-sm"
          :disabled="loadingAny || !filters.financial_year_rule_id"
          @click="refresh"
        >
          <i class="bi bi-arrow-repeat me-1"></i>Refresh
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <div class="row g-3 mb-3">
      <div class="col-12 col-md-4" v-for="card in summaryCards" :key="card.status">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small">{{ card.label }}</div>
                <div class="fs-4 fw-bold">{{ money(card.amount) }}</div>
                <div class="text-muted small">{{ card.count }} record(s)</div>
              </div>
              <span class="badge" :class="statusClass(card.status)">
                {{ card.status }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-4 col-lg-3">
            <label class="form-label small text-muted mb-1">Financial Year</label>
            <select
              v-model="filters.financial_year_rule_id"
              class="form-select form-select-sm"
              :disabled="loadingAny"
              @change="onFinancialYearChanged"
            >
              <option value="">Select financial year</option>
              <option v-for="fy in financialYears" :key="fy.id" :value="fy.id">
                {{ fy.year_key }} {{ fy.is_active ? "(active)" : "" }}
              </option>
            </select>
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select form-select-sm">
              <option :value="null">All</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="waived">Waived</option>
            </select>
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <label class="form-label small text-muted mb-1">Source</label>
            <select v-model="filters.source_type" class="form-select form-select-sm">
              <option :value="null">All</option>
              <option value="contribution">Contribution</option>
              <option value="loan">Loan</option>
              <option value="loan_installment">Loan installment</option>
              <option value="manual">Manual</option>
            </select>
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <label class="form-label small text-muted mb-1">From</label>
            <input
              v-model="filters.from"
              type="date"
              class="form-control form-control-sm"
              :min="selectedFinancialYearStart"
              :max="selectedFinancialYearEnd"
              :disabled="!selectedFinancialYear"
            />
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <label class="form-label small text-muted mb-1">To</label>
            <input
              v-model="filters.to"
              type="date"
              class="form-control form-control-sm"
              :min="selectedFinancialYearStart"
              :max="selectedFinancialYearEnd"
              :disabled="!selectedFinancialYear"
            />
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <label class="form-label small text-muted mb-1">Per page</label>
            <select v-model.number="filters.perPage" class="form-select form-select-sm">
              <option :value="10">10</option>
              <option :value="15">15</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <button
              class="btn btn-dark btn-sm w-100"
              :disabled="loadingAny || !filters.financial_year_rule_id"
              @click="applyFilters"
            >
              <i class="bi bi-funnel me-1"></i>Apply
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="card border-0 shadow-sm">
      <div class="table-responsive">
        <table class="table align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Reason</th>
              <th>Source</th>
              <th class="text-end">Amount</th>
              <th>Status</th>
              <th style="min-width: 210px">Dates</th>
            </tr>
          </thead>

          <tbody v-if="rows.length">
            <tr v-for="penalty in rows" :key="penalty.id">
              <td>
                <div class="fw-semibold">{{ penalty.reason }}</div>
                <div class="text-muted small">
                  #{{ penalty.id }}
                  <span v-if="penalty.financial_year_rule?.year_key">
                    · FY {{ penalty.financial_year_rule.year_key }}
                  </span>
                </div>
              </td>

              <td>
                <span class="badge text-bg-light border">
                  {{ formatSource(penalty.source_type) }}
                </span>
                <span v-if="penalty.source_id" class="text-muted small ms-2">
                  ref: {{ penalty.source_id }}
                </span>
              </td>

              <td class="text-end fw-bold">{{ money(penalty.amount) }}</td>

              <td>
                <span class="badge" :class="statusClass(penalty.status)">
                  {{ penalty.status }}
                </span>
              </td>

              <td class="small">
                <div>
                  <span class="text-muted">Penalty date:</span>
                  {{ dateOnly(penalty.penalty_date) }}
                </div>

                <div class="text-muted">
                  Recorded: {{ dt(penalty.created_at) }}
                </div>

                <div v-if="penalty.status === 'paid' && penalty.paid_at">
                  <span class="text-muted">Paid:</span>
                  {{ dt(penalty.paid_at) }}
                </div>

                <div v-if="penalty.status === 'waived' && penalty.waived_at">
                  <span class="text-muted">Waived:</span>
                  {{ dt(penalty.waived_at) }}
                </div>
              </td>
            </tr>
          </tbody>

          <tbody v-else>
            <tr>
              <td colspan="5" class="text-center py-5 text-muted">
                <i class="bi bi-inbox fs-3 d-block mb-2"></i>
                No penalties found.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card-footer bg-white border-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="small text-muted">
          Page {{ meta.current_page || 1 }} of {{ meta.last_page || 1 }}
          · Total {{ meta.total || 0 }}
        </div>

        <div class="d-flex gap-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="loadingAny || !meta.prev_page_url"
            @click="goPage((meta.current_page || 1) - 1)"
          >
            <i class="bi bi-chevron-left"></i>
          </button>

          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="loadingAny || !meta.next_page_url"
            @click="goPage((meta.current_page || 1) + 1)"
          >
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
  name: "MyPenaltiesView",

  data() {
    return {
      user: getUser(),
      loadingSummary: false,
      loadingList: false,
      error: "",
      financialYears: [],

      summary: {
        amounts: { unpaid: 0, paid: 0, waived: 0, total: 0 },
        counts: { unpaid: 0, paid: 0, waived: 0, total_records: 0 },
      },

      filters: {
        financial_year_rule_id: "",
        status: null,
        source_type: null,
        from: "",
        to: "",
        perPage: 15,
      },

      rows: [],
      meta: {
        current_page: 1,
        last_page: 1,
        next_page_url: null,
        prev_page_url: null,
        total: 0,
      },
      currentPage: 1,
    };
  },

  computed: {
    loadingAny() {
      return this.loadingSummary || this.loadingList;
    },

    summaryCards() {
      return [
        {
          label: "Unpaid",
          status: "unpaid",
          amount: this.summary.amounts.unpaid,
          count: this.summary.counts.unpaid,
        },
        {
          label: "Paid",
          status: "paid",
          amount: this.summary.amounts.paid,
          count: this.summary.counts.paid,
        },
        {
          label: "Waived",
          status: "waived",
          amount: this.summary.amounts.waived,
          count: this.summary.counts.waived,
        },
      ];
    },

    selectedFinancialYear() {
      return (
        this.financialYears.find(
          (fy) => String(fy.id) === String(this.filters.financial_year_rule_id),
        ) || null
      );
    },

    selectedFinancialYearStart() {
      return this.selectedFinancialYear?.start_date
        ? String(this.selectedFinancialYear.start_date).slice(0, 10)
        : "";
    },

    selectedFinancialYearEnd() {
      return this.selectedFinancialYear?.end_date
        ? String(this.selectedFinancialYear.end_date).slice(0, 10)
        : "";
    },
  },

  async mounted() {
    if (!this.user?.id) {
      this.error = "Unable to identify the logged-in member.";
      return;
    }

    await this.loadFinancialYears();

    if (this.filters.financial_year_rule_id) {
      await this.refresh();
    }
  },

  methods: {
    money(value) {
      return new Intl.NumberFormat("en-RW", {
        style: "currency",
        currency: "RWF",
        maximumFractionDigits: 0,
      }).format(Number(value || 0));
    },

    dt(value) {
      return value ? new Date(value).toLocaleString() : "—";
    },

    dateOnly(value) {
      return value ? String(value).slice(0, 10) : "—";
    },

    formatSource(source) {
      const labels = {
        contribution: "Contribution",
        loan: "Loan",
        loan_installment: "Loan installment",
        manual: "Manual",
      };

      return labels[source] || source || "—";
    },

    statusClass(status) {
      if (status === "unpaid") return "text-bg-danger";
      if (status === "paid") return "text-bg-success";
      if (status === "waived") return "text-bg-secondary";
      return "text-bg-light";
    },

    async loadFinancialYears() {
      this.error = "";

      try {
        const response = await http.get("/financial-year-rules");
        const raw = response.data?.data ?? response.data ?? [];
        const rows = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
            ? raw.data
            : [];

        this.financialYears = [...rows].sort(
          (a, b) =>
            Number(Boolean(b.is_active)) - Number(Boolean(a.is_active)) ||
            String(b.start_date || "").localeCompare(String(a.start_date || "")),
        );

        const saved = localStorage.getItem(
          "my_penalties_financial_year_rule_id",
        );

        const savedExists =
          saved &&
          this.financialYears.some((fy) => String(fy.id) === String(saved));

        const active =
          this.financialYears.find((fy) => Boolean(fy.is_active)) ||
          this.financialYears[0] ||
          null;

        this.filters.financial_year_rule_id = savedExists
          ? Number(saved)
          : active?.id || "";

        this.applySelectedFinancialYearRange();
      } catch (error) {
        this.error =
          error?.response?.data?.message || "Failed to load financial years.";
      }
    },

    applySelectedFinancialYearRange() {
      if (!this.selectedFinancialYear) {
        this.filters.from = "";
        this.filters.to = "";
        return;
      }

      this.filters.from = this.selectedFinancialYearStart;
      this.filters.to = this.selectedFinancialYearEnd;
    },

    async onFinancialYearChanged() {
      localStorage.setItem(
        "my_penalties_financial_year_rule_id",
        String(this.filters.financial_year_rule_id || ""),
      );

      this.applySelectedFinancialYearRange();
      await this.refresh();
    },

    validateFilters() {
      if (!this.selectedFinancialYear) {
        this.error = "Select a financial year.";
        return false;
      }

      const start = this.selectedFinancialYearStart;
      const end = this.selectedFinancialYearEnd;

      if (!this.filters.from || this.filters.from < start || this.filters.from > end) {
        this.filters.from = start;
      }

      if (!this.filters.to || this.filters.to < start || this.filters.to > end) {
        this.filters.to = end;
      }

      if (this.filters.from > this.filters.to) {
        this.error = "The From date cannot be later than the To date.";
        return false;
      }

      return true;
    },

    buildParams(page = 1) {
      const params = {
        page,
        perPage: this.filters.perPage,
        financial_year_rule_id: this.filters.financial_year_rule_id,
        from: this.filters.from,
        to: this.filters.to,
      };

      if (this.filters.status) params.status = this.filters.status;
      if (this.filters.source_type) params.source_type = this.filters.source_type;

      return params;
    },

    normalizePaginated(responseData) {
      const paginator =
        responseData?.data?.data && Array.isArray(responseData.data.data)
          ? responseData.data
          : responseData;

      return {
        rows: Array.isArray(paginator?.data) ? paginator.data : [],
        meta: {
          current_page: Number(paginator?.current_page || 1),
          last_page: Number(paginator?.last_page || 1),
          next_page_url: paginator?.next_page_url || null,
          prev_page_url: paginator?.prev_page_url || null,
          total: Number(paginator?.total || 0),
        },
      };
    },

    async refresh() {
      this.error = "";

      if (!this.validateFilters()) return;

      await Promise.all([this.fetchSummary(), this.fetchList(1)]);
    },

    applyFilters() {
      if (!this.validateFilters()) return;

      this.fetchSummary();
      this.fetchList(1);
    },

    reset() {
      this.filters.status = null;
      this.filters.source_type = null;
      this.filters.perPage = 15;
      this.applySelectedFinancialYearRange();
      this.refresh();
    },

    async fetchSummary() {
      this.loadingSummary = true;

      try {
        const response = await http.get(
          `/members/${this.user.id}/penalties/summary`,
          {
            params: {
              financial_year_rule_id: this.filters.financial_year_rule_id,
              from: this.filters.from,
              to: this.filters.to,
            },
          },
        );

        const payload = response.data?.data ?? response.data ?? {};
        const summary = payload.summary ?? payload.data?.summary ?? {};

        this.summary = {
          amounts: summary.amounts || {
            unpaid: 0,
            paid: 0,
            waived: 0,
            total: 0,
          },
          counts: summary.counts || {
            unpaid: 0,
            paid: 0,
            waived: 0,
            total_records: 0,
          },
        };
      } catch (error) {
        this.error =
          error?.response?.data?.message ||
          "Failed to load penalties summary.";
      } finally {
        this.loadingSummary = false;
      }
    },

    async fetchList(page = 1) {
      this.loadingList = true;

      try {
        const response = await http.get(
          `/members/${this.user.id}/penalties`,
          { params: this.buildParams(page) },
        );

        const { rows, meta } = this.normalizePaginated(response.data);
        this.rows = rows;
        this.meta = meta;
        this.currentPage = meta.current_page;
      } catch (error) {
        this.rows = [];
        this.error =
          error?.response?.data?.message || "Failed to load penalties.";
      } finally {
        this.loadingList = false;
      }
    },

    goPage(page) {
      if (page < 1 || page > Number(this.meta.last_page || 1)) return;
      this.fetchList(page);
    },
  },
};
</script>
