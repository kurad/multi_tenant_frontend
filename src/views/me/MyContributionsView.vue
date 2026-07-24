<template>
  <div class="page">
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">My Contributions</h3>
        <div class="text-muted small">
          Track your payments, how they are allocated, and your compliance history.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span v-if="selectedFinancialYear" class="badge text-bg-light border">
            <i class="bi bi-calendar-check me-1"></i>
            {{ selectedFinancialYear.year_key }}
          </span>

          <span class="badge text-bg-light border">
            Range:
            <strong class="ms-1">{{ filters.from }}</strong>
            <span class="mx-1">→</span>
            <strong>{{ filters.to }}</strong>
          </span>

          <span v-if="loadingAny" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>

          <span v-else class="badge text-bg-light border">
            <i class="bi bi-check2-circle me-1"></i>Updated
          </span>

          <span v-if="rangeError" class="badge text-bg-warning border text-dark">
            <i class="bi bi-exclamation-circle me-1"></i>{{ rangeError }}
          </span>
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2 align-items-end">
        <div style="min-width: 180px">
          <label class="form-label small text-muted mb-1">
            Financial Year
          </label>
          <select
            v-model="filters.financial_year_rule_id"
            class="form-select form-select-sm"
            :disabled="loadingAny || financialYears.length === 0"
            @change="onFinancialYearChanged"
          >
            <option
              v-for="fy in financialYears"
              :key="fy.id"
              :value="fy.id"
            >
              {{ fy.year_key }} {{ fy.is_active ? "(active)" : "" }}
            </option>
          </select>
        </div>

        <div>
          <label class="form-label small text-muted mb-1">From</label>
          <input
            v-model="filters.from"
            type="date"
            class="form-control form-control-sm"
            :min="financialYearStart"
            :max="financialYearEnd"
            :disabled="loadingAny"
          />
        </div>
        <div>
          <label class="form-label small text-muted mb-1">To</label>
          <input
            v-model="filters.to"
            type="date"
            class="form-control form-control-sm"
            :min="financialYearStart"
            :max="financialYearEnd"
            :disabled="loadingAny"
          />
        </div>

        <button
          class="btn btn-outline-secondary btn-sm"
          style="height: 31px; margin-top: 22px"
          @click="refreshAll"
          :disabled="loadingAny || !!rangeError"
        >
          <i class="bi bi-arrow-repeat me-1"></i>{{ loadingAny ? "Loading..." : "Refresh" }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger d-flex align-items-start gap-2">
      <i class="bi bi-exclamation-triangle mt-1"></i>
      <div>{{ error }}</div>
    </div>

    <!-- KPIs -->
    <div class="row g-3 mb-3">
      <!-- Next Payment -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Next payment</div>

                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ nextDue ? money(nextDue.amount_due) : "—" }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>

                <div class="small text-muted mt-2" v-if="nextDue">
                  <template v-if="isCurrentFinancialYear">
                    Due <strong>{{ nextDue.next_due_date || "—" }}</strong> • Period
                    <strong>{{ nextDue.next_due_period || "—" }}</strong>
                  </template>

                  <template v-else-if="isFutureFinancialYear">
                    This financial year has not started yet.
                  </template>

                  <template v-else>
                    Historical financial year.
                  </template>
                </div>

                <div class="d-flex flex-wrap gap-2 mt-2" v-if="nextDue">
                  <span class="badge pill" :class="dueBadge(nextDue.hint)">
                    {{ dueLabel(nextDue.hint) }}
                  </span>
                  <span class="badge text-bg-light border">
                    Commitment:
                    <strong class="ms-1">{{ money(nextDue.commitment_amount || 0) }}</strong>
                  </span>
                </div>

                <div v-if="nextDueError" class="small text-muted mt-2">
                  {{ nextDueError }}
                </div>
              </div>

              <div class="kpi-icon bg-light">
                <i class="bi bi-calendar-check"></i>
              </div>
            </div>

            <div class="kpi-divider my-3"></div>

            <div class="small text-muted">
              Tip: Paying early reduces late penalties and keeps your record clean.
            </div>
          </div>
        </div>
      </div>

      <!-- Funding & Credit -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Funding & credit</div>

                <div class="mt-2 d-grid gap-2" v-if="nextDue && isCurrentFinancialYear">
                  <div class="kpi-mini">
                    <div class="text-muted small">Funded for {{ nextDue.next_due_period }}</div>
                    <div class="fw-bold">
                      {{ money(nextDue.already_funded || 0) }}
                      <span class="text-muted fw-semibold">RWF</span>
                    </div>
                  </div>

                  <div class="kpi-mini">
                    <div class="text-muted small">Credit balance (carry-forward)</div>
                    <div class="fw-bold">
                      {{ money(nextDue.credit_balance || 0) }}
                      <span class="text-muted fw-semibold">RWF</span>
                    </div>
                  </div>
                </div>

                <div v-else class="text-muted mt-2">
                  {{
                    isFutureFinancialYear
                      ? "Available when this year starts."
                      : isHistoricalFinancialYear
                        ? "Historical year selected."
                        : "—"
                  }}
                </div>
              </div>

              <div class="kpi-icon bg-light text-primary">
                <i class="bi bi-piggy-bank"></i>
              </div>
            </div>

            <div class="kpi-divider my-3"></div>

            <div class="d-flex flex-wrap gap-2 small">
              <span class="badge text-bg-light border">
                Paid through:
                <strong class="ms-1">{{ paidThroughPeriod || "—" }}</strong>
              </span>
              <span class="badge text-bg-light border">
                Range credit:
                <strong class="ms-1">{{ money(allocMeta.credit_balance || 0) }}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Total contributed -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Total contributed</div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">{{ money(summary.total_contributed) }}</div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="text-muted small mt-2">In selected range</div>

                <div class="kpi-divider my-3"></div>

                <div class="small text-muted">
                  Average per record:
                  <strong class="ms-1">{{ money(summary.average_contribution) }}</strong> RWF
                </div>
              </div>

              <div class="kpi-icon bg-light text-success">
                <i class="bi bi-cash-coin"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Records -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Records</div>
                <div class="fs-3 fw-bold lh-1 mt-1">{{ summary.counts.total_records }}</div>
                <div class="text-muted small mt-2">
                  Paid <strong>{{ summary.counts.paid }}</strong> •
                  Late <strong>{{ summary.counts.late }}</strong> •
                  Missed <strong>{{ summary.counts.missed }}</strong>
                </div>

                <div class="kpi-divider my-3"></div>

                <div class="small text-muted">
                  Last payment:
                  <strong class="ms-1">
                    {{ summary.last_contribution?.amount ? money(summary.last_contribution.amount) : "—" }}
                  </strong>
                  <span class="text-muted">RWF</span>
                  <span class="ms-2 text-muted">
                    {{ niceDate(summary.last_contribution?.paid_date) || "" }}
                  </span>
                </div>
              </div>

              <div class="kpi-icon bg-light text-info">
                <i class="bi bi-journal-text"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <strong>Details</strong>
            <div class="text-muted small">Allocation and payment history</div>
          </div>

          <ul class="nav nav-pills small">
            <li class="nav-item">
              <button
                class="nav-link"
                :class="{ active: activeTab === 'allocation' }"
                @click="activeTab = 'allocation'"
                type="button"
              >
                <i class="bi bi-diagram-3 me-1"></i>Allocation
              </button>
            </li>
            <li class="nav-item">
              <button
                class="nav-link"
                :class="{ active: activeTab === 'records' }"
                @click="activeTab = 'records'"
                type="button"
              >
                <i class="bi bi-list-check me-1"></i>Records
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div class="card-body p-0">
        <!-- Allocation tab -->
        <div v-show="activeTab === 'allocation'">
          <div class="px-3 py-3 border-bottom bg-light-subtle">
            <div class="d-flex flex-wrap justify-content-between gap-2">
              <div class="small text-muted">
                Posted = amount recorded in that period • Forward In = carried credit from previous periods
              </div>
              <div class="small text-muted">
                Commitment: <strong>{{ money(allocMeta.commitment_amount || 0) }}</strong> RWF •
                End credit: <strong>{{ money(allocMeta.credit_balance || 0) }}</strong> RWF
              </div>
            </div>
            <div v-if="allocError" class="small text-danger mt-2">
              <i class="bi bi-exclamation-triangle me-1"></i>{{ allocError }}
            </div>
          </div>

          <div class="table-responsive table-wrap">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light sticky-top">
                <tr>
                  <th style="width: 14%">Period</th>
                  <th class="text-end" style="width: 14%">Required</th>
                  <th class="text-end" style="width: 14%">Posted</th>
                  <th class="text-end" style="width: 14%">Forward In</th>
                  <th class="text-end" style="width: 14%">Credited</th>
                  <th style="width: 14%">Status</th>
                  <th class="text-end" style="width: 16%">Carry Out</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="r in allocationRows" :key="r.period_key">
                  <td>
                    <span class="badge text-bg-light border">{{ r.period_key }}</span>
                  </td>
                  <td class="text-end fw-semibold">{{ money(r.required) }}</td>
                  <td class="text-end">{{ money(r.posted) }}</td>
                  <td class="text-end">{{ money(r.forward_in) }}</td>
                  <td class="text-end fw-semibold">{{ money(r.credited) }}</td>
                  <td>
                    <span class="badge pill" :class="allocBadge(r.status)">{{ r.status }}</span>
                  </td>
                  <td class="text-end fw-semibold">{{ money(r.carry_out) }}</td>
                </tr>

                <tr v-if="loadingAllocation">
                  <td colspan="7" class="text-center text-muted py-4">
                    <span class="spinner-border spinner-border-sm me-2"></span>Loading allocation...
                  </td>
                </tr>

                <tr v-if="!loadingAllocation && allocationRows.length === 0">
                  <td colspan="7" class="text-center text-muted py-4">
                    No allocation found for the selected range
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Records tab -->
        <div v-show="activeTab === 'records'">
          <div class="px-3 py-3 border-bottom bg-light-subtle">
            <div class="d-flex flex-wrap justify-content-between gap-2">
              <div class="small text-muted">Compliance history for the selected date range</div>
              <div class="small text-muted">Total: <strong>{{ rows.length }}</strong></div>
            </div>
            <div v-if="recordsError" class="small text-danger mt-2">
              <i class="bi bi-exclamation-triangle me-1"></i>{{ recordsError }}
            </div>
          </div>

          <div class="table-responsive table-wrap">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light sticky-top">
                <tr>
                  <th style="width: 12%">Period</th>
                  <th style="width: 18%">Expected Date</th>
                  <th style="width: 18%">Paid Date</th>
                  <th class="text-end" style="width: 16%">Amount (RWF)</th>
                  <th style="width: 14%">Status</th>
                  <th class="text-end" style="width: 14%">Penalty</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="c in rows" :key="c.id">
                  <td>
                    <span class="badge text-bg-light border">
                      {{ periodOf(c) }}
                    </span>
                  </td>

                  <td>{{ niceDate(c.expected_date) || "—" }}</td>
                  <td>{{ c.paid_date ? niceDate(c.paid_date) : "—" }}</td>

                  <td class="text-end fw-semibold">{{ money(c.amount) }}</td>

                  <td>
                    <span class="badge pill" :class="statusBadge(c.status)">
                      {{ c.status }}
                    </span>
                  </td>

                  <td class="text-end">
                    <span v-if="Number(c.penalty_amount) > 0" class="text-danger fw-semibold">
                      {{ money(c.penalty_amount) }}
                    </span>
                    <span v-else class="text-muted">—</span>
                  </td>
                </tr>

                <tr v-if="loadingRecords">
                  <td colspan="6" class="text-center text-muted py-4">
                    <span class="spinner-border spinner-border-sm me-2"></span>Loading records...
                  </td>
                </tr>

                <tr v-if="!loadingRecords && rows.length === 0">
                  <td colspan="6" class="text-center text-muted py-4">
                    No contribution records found
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card-footer bg-white small text-muted">
        <i class="bi bi-info-circle me-1"></i>
        If you pay more than the monthly commitment, the extra becomes <strong>credit</strong> and is carried forward automatically.
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import { getUser } from "@/services/auth";

export default {
  data() {
    return {
      me: getUser(),
      activeTab: "allocation",

      financialYears: [],
      activeFinancialYearId: null,

      filters: {
        financial_year_rule_id: "",
        from: "",
        to: "",
      },

      rangeError: "",
      debounceT: null,

      // global + section errors
      error: "",
      recordsError: "",
      allocError: "",
      nextDueError: "",

      // records + summary
      loadingRecords: false,
      summary: {
        total_contributed: 0,
        average_contribution: 0,
        last_contribution: null,
        counts: { paid: 0, late: 0, missed: 0, total_records: 0 },
      },
      rows: [],

      // allocation
      loadingAllocation: false,
      allocMeta: {
        from: "",
        to: "",
        commitment_amount: 0,
        paid_through_period: null,
        credit_balance: 0,
      },
      allocationRows: [],

      // next due
      loadingNextDue: false,
      nextDue: null,
    };
  },

  computed: {
    selectedFinancialYear() {
      return (
        this.financialYears.find(
          (fy) =>
            String(fy.id) ===
            String(this.filters.financial_year_rule_id),
        ) || null
      );
    },

    financialYearStart() {
      return this.dateKey(
        this.selectedFinancialYear?.start_date,
      );
    },

    financialYearEnd() {
      return this.dateKey(
        this.selectedFinancialYear?.end_date,
      );
    },

    isCurrentFinancialYear() {
      const fy = this.selectedFinancialYear;
      if (!fy) return false;

      const today = this.toYmd(new Date());

      return (
        Boolean(fy.is_active) &&
        today >= this.financialYearStart &&
        today <= this.financialYearEnd
      );
    },

    isFutureFinancialYear() {
      const start = this.financialYearStart;
      if (!start) return false;

      return this.toYmd(new Date()) < start;
    },

    isHistoricalFinancialYear() {
      const end = this.financialYearEnd;
      if (!end) return false;

      return this.toYmd(new Date()) > end;
    },

    loadingAny() {
      return this.loadingRecords || this.loadingAllocation || this.loadingNextDue;
    },

    paidThroughPeriod() {
      return this.nextDue?.paid_through_period || this.allocMeta?.paid_through_period || null;
    },
  },

  watch: {
    "filters.from"() {
      this.onRangeChange();
    },
    "filters.to"() {
      this.onRangeChange();
    },
  },

  methods: {
    // ---- formatting ----
    money(n) {
      const x = Number(n || 0);
      if (!Number.isFinite(x)) return "0";
      return x.toLocaleString();
    },

    toYmd(d) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    },

    niceDate(dt) {
      if (!dt) return "";
      const d = new Date(dt);
      if (isNaN(d.getTime())) return String(dt).slice(0, 10);
      return this.toYmd(d);
    },

    periodFromExpected(expectedDate) {
      const s = this.niceDate(expectedDate);
      return s ? s.slice(0, 7) : "";
    },

    periodOf(c) {
      return c?.period_key || this.periodFromExpected(c?.expected_date) || "-";
    },

    // ---- badges ----
    statusBadge(status) {
      return (
        { paid: "text-bg-success", late: "text-bg-warning", missed: "text-bg-danger", pending: "text-bg-light border" }[status] ||
        "text-bg-secondary"
      );
    },

    allocBadge(status) {
      return (
        { funded: "text-bg-success", partial: "text-bg-warning", missed: "text-bg-danger" }[status] ||
        "text-bg-secondary"
      );
    },

    dueBadge(hint) {
      return (
        {
          overdue: "text-bg-danger",
          due_soon: "text-bg-warning",
          ok: "text-bg-success",
          future_financial_year: "text-bg-info",
          historical_financial_year: "text-bg-secondary",
          no_commitment: "text-bg-warning",
        }[hint] || "text-bg-secondary"
      );
    },

    dueLabel(hint) {
      if (hint === "overdue") return "Overdue";
      if (hint === "due_soon") return "Due soon";
      if (hint === "future_financial_year") return "Future year";
      if (hint === "historical_financial_year") return "Historical year";
      if (hint === "no_commitment") return "No commitment";
      return "On track";
    },

    fyStorageKey() {
      return "my_contributions_financial_year";
    },

    dateKey(value) {
      return value ? String(value).slice(0, 10) : "";
    },

    async loadFinancialYears() {
      try {
        const response = await http.get(
          "/financial-year-rules",
          {
            params: { per_page: 200 },
          },
        );

        const root =
          response.data?.data ?? response.data ?? [];

        const list = Array.isArray(root?.data)
          ? root.data
          : Array.isArray(root)
            ? root
            : [];

        this.financialYears = [...list].sort(
          (a, b) =>
            Number(Boolean(b.is_active)) -
              Number(Boolean(a.is_active)) ||
            String(b.start_date || "").localeCompare(
              String(a.start_date || ""),
            ),
        );

        const active =
          this.financialYears.find(
            (fy) => Boolean(fy.is_active),
          ) ||
          this.financialYears[0] ||
          null;

        this.activeFinancialYearId =
          active?.id || null;

        const saved = localStorage.getItem(
          this.fyStorageKey(),
        );

        const savedExists =
          saved &&
          this.financialYears.some(
            (fy) => String(fy.id) === String(saved),
          );

        this.filters.financial_year_rule_id =
          savedExists
            ? Number(saved)
            : this.activeFinancialYearId || "";

        this.applySelectedFinancialYearRange();
      } catch (error) {
        this.financialYears = [];
        this.activeFinancialYearId = null;

        this.error =
          error?.response?.data?.message ||
          "Failed to load financial years.";
      }
    },

    applySelectedFinancialYearRange() {
      const fy = this.selectedFinancialYear;

      if (!fy) {
        this.filters.from = "";
        this.filters.to = "";
        return;
      }

      this.filters.from = this.financialYearStart;
      this.filters.to = this.financialYearEnd;
    },

    async onFinancialYearChanged() {
      localStorage.setItem(
        this.fyStorageKey(),
        String(
          this.filters.financial_year_rule_id || "",
        ),
      );

      this.applySelectedFinancialYearRange();
      await this.refreshAll();
    },

    normalizeDateRange() {
      const fy = this.selectedFinancialYear;

      if (!fy) {
        this.rangeError = "Select a financial year.";
        return false;
      }

      const start = this.financialYearStart;
      const end = this.financialYearEnd;

      if (
        !this.filters.from ||
        this.filters.from < start ||
        this.filters.from > end
      ) {
        this.filters.from = start;
      }

      if (
        !this.filters.to ||
        this.filters.to < start ||
        this.filters.to > end
      ) {
        this.filters.to = end;
      }

      if (this.filters.from > this.filters.to) {
        this.filters.from = start;
        this.filters.to = end;
      }

      return true;
    },

    // ---- range handling ----
    validateRange() {
      this.rangeError = "";

      if (!this.normalizeDateRange()) {
        return false;
      }

      if (!this.filters.from || !this.filters.to) return true;

      const a = new Date(this.filters.from);
      const b = new Date(this.filters.to);
      if (isNaN(a.getTime()) || isNaN(b.getTime())) return true;

      if (a.getTime() > b.getTime()) {
        this.rangeError = "From date must be before To date.";
        return false;
      }
      return true;
    },

    onRangeChange() {
      if (!this.validateRange()) return;

      if (this.debounceT) clearTimeout(this.debounceT);
      this.debounceT = setTimeout(() => {
        this.refreshAll();
      }, 450);
    },

    // ---- loaders ----
    async refreshAll() {
      if (!this.validateRange()) return;

      this.error = "";
      this.recordsError = "";
      this.allocError = "";
      this.nextDueError = "";

      await Promise.all([this.loadRecords(), this.loadAllocation(), this.loadNextDue()]);
    },

    async loadNextDue() {
      this.loadingNextDue = true;

      if (!this.isCurrentFinancialYear) {
        this.nextDue = {
          financial_year:
            this.selectedFinancialYear?.year_key || null,
          next_due_period: null,
          next_due_date: null,
          amount_due: 0,
          commitment_amount: 0,
          already_funded: 0,
          credit_balance: 0,
          hint: this.isFutureFinancialYear
            ? "future_financial_year"
            : "historical_financial_year",
        };

        this.loadingNextDue = false;
        return;
      }

      try {
        const res = await http.get("/me/next-due");
        this.nextDue = res.data?.data || null;
      } catch (e) {
        this.nextDue = null;
        this.nextDueError =
          e?.response?.data?.message ||
          "Failed to load next due.";
      } finally {
        this.loadingNextDue = false;
      }
    },

    async loadRecords() {
      this.loadingRecords = true;
      try {
        if (!this.me?.id) {
          this.error = "Unable to identify user.";
          return;
        }

        const res = await http.get(`/members/${this.me.id}/contributions/summary`, {
          params: {
            financial_year_rule_id:
              this.filters.financial_year_rule_id,
            from: this.filters.from,
            to: this.filters.to,
          },
        });

        this.summary = res.data?.summary || this.summary;

        const list = Array.isArray(res.data?.contributions) ? res.data.contributions : [];
        this.rows = [...list].sort((a, b) => {
          const ap = a.period_key || this.periodFromExpected(a.expected_date) || "";
          const bp = b.period_key || this.periodFromExpected(b.expected_date) || "";
          if (bp !== ap) return bp.localeCompare(ap);
          return String(b.expected_date || "").localeCompare(String(a.expected_date || ""));
        });
      } catch (e) {
        const message =
          e?.response?.data?.message ||
          "Failed to load contribution records.";

        this.recordsError = String(message).includes(
          "outside the selected financial year",
        )
          ? "The requested range is outside the selected financial year."
          : message;
        if (!this.error) this.error = this.recordsError;
      } finally {
        this.loadingRecords = false;
      }
    },

    async loadAllocation() {
      this.loadingAllocation = true;
      try {
        const fromMonth = String(this.filters.from || "").slice(0, 7);
        const toMonth = String(this.filters.to || "").slice(0, 7);

        const res = await http.get(`/me/contributions/allocation`, {
          params: {
            financial_year_rule_id:
              this.filters.financial_year_rule_id,
            from: fromMonth,
            to: toMonth,
          },
        });

        const data = res.data?.data || res.data || {};
        this.allocMeta = data.meta || this.allocMeta;
        this.allocationRows = Array.isArray(data.allocation) ? data.allocation : [];
      } catch (e) {
        this.allocationRows = [];
        const message =
          e?.response?.data?.message ||
          "Failed to load allocation.";

        this.allocError = String(message).includes(
          "outside the selected financial year",
        )
          ? "The allocation range is outside the selected financial year."
          : message;
        // don't override global error if records loaded fine
        if (!this.error) this.error = this.allocError;
      } finally {
        this.loadingAllocation = false;
      }
    },
  },

  async mounted() {
    await this.loadFinancialYears();

    if (this.filters.financial_year_rule_id) {
      await this.refreshAll();
    }
  },

  beforeUnmount() {
    if (this.debounceT) {
      clearTimeout(this.debounceT);
    }
  },
};
</script>

<style scoped>
.page {
  max-width: 1400px;
}

.kpi {
  border-radius: 16px;
}

.kpi-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 18px;
}

.kpi-divider {
  height: 1px;
  background: #eef2f7;
}

.kpi-mini {
  border: 1px solid #eef2f7;
  border-radius: 14px;
  padding: 10px 12px;
  background: #fff;
}

.pill {
  border-radius: 999px !important;
  padding: 0.35rem 0.6rem;
}

.table-wrap {
  max-height: 520px;
  overflow: auto;
}

.sticky-top {
  top: 0;
  z-index: 2;
}
</style>
