<template>
  <div class="admin-statement-view">
    <!-- Hero -->
    <section class="statement-hero mb-4">
      <div
        class="d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3"
      >
        <div>
          <div class="hero-eyebrow">Admin Statement</div>
          <h2 class="hero-title mb-1">Transaction Ledger</h2>
          <p class="hero-text mb-0">
            Review cash movements, loan repayments, upfront interest
            deductions, installment-based interest, and correction entries.
          </p>

          <div class="mt-3 d-flex flex-wrap gap-2 align-items-center">
            <span v-if="selectedFinancialYear" class="hero-pill">
              <i class="bi bi-calendar-check me-1"></i>
              {{ selectedFinancialYear.year_key }}
            </span>

            <span class="hero-pill">
              <i class="bi bi-calendar-range me-1"></i>
              {{ filters.from || "—" }} → {{ filters.to || "—" }}
            </span>

            <span class="hero-pill">
              <i class="bi bi-list-ul me-1"></i>
              {{ pagination.total || 0 }} record(s)
            </span>

            <span v-if="selectedMemberName" class="hero-pill">
              <i class="bi bi-person-check me-1"></i>
              {{ selectedMemberName }}
            </span>

            <span v-if="loading" class="hero-pill">
              <i class="bi bi-hourglass-split me-1"></i>
              Loading...
            </span>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button
            class="btn btn-light quick-btn"
            type="button"
            @click="setThisMonth"
            :disabled="loading"
          >
            <i class="bi bi-calendar3 me-1"></i>This Month
          </button>

          <button
            class="btn btn-light quick-btn"
            type="button"
            @click="setLast30Days"
            :disabled="loading"
          >
            <i class="bi bi-clock-history me-1"></i>Last 30 Days
          </button>

          <button
            class="btn btn-light quick-btn"
            type="button"
            @click="setThisYear"
            :disabled="loading"
          >
            <i class="bi bi-calendar2-week me-1"></i>This Year
          </button>
        </div>
      </div>
    </section>

    <!-- Filters -->
    <div class="card ledger-card mb-3">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">
              Financial Year
            </label>
            <select
              v-model="filters.financial_year_rule_id"
              class="form-select"
              :disabled="loading || financialYears.length === 0"
              @change="onFyChanged"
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

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">From</label>
            <input
              ref="fromEl"
              type="text"
              class="form-control"
              placeholder="YYYY-MM-DD"
              readonly
            />
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">To</label>
            <input
              ref="toEl"
              type="text"
              class="form-control"
              placeholder="YYYY-MM-DD"
              readonly
            />
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Member</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-person-search"></i>
              </span>

              <input
                v-model="memberPick"
                list="membersList"
                class="form-control"
                placeholder="Search member by name or phone"
                @keyup.enter="applyFilters"
              />

              <button
                class="btn btn-outline-secondary"
                type="button"
                @click="clearMember"
                :disabled="!memberPick"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>

            <datalist id="membersList">
              <option
                v-for="m in members"
                :key="m.id"
                :value="memberOption(m)"
              />
            </datalist>
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">Search</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-search"></i>
              </span>

              <input
                v-model="filters.q"
                type="text"
                class="form-control"
                placeholder="Reference or keyword"
                @keyup.enter="applyFilters"
              />

              <button
                class="btn btn-outline-secondary"
                type="button"
                @click="clearSearch"
                :disabled="!filters.q"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>
        </div>

        <div
          class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mt-3"
        >
          <div class="d-flex flex-wrap gap-2">
            <button
              class="btn btn-outline-secondary btn-sm"
              type="button"
              @click="showAdvanced = !showAdvanced"
            >
              <i class="bi bi-sliders me-1"></i>
              {{ showAdvanced ? "Hide advanced" : "Advanced filters" }}
            </button>

            <button
              class="btn btn-outline-info btn-sm"
              type="button"
              @click="setType('loan_repayment')"
              :disabled="loading"
            >
              Repayments
            </button>

            <button
              class="btn btn-outline-warning btn-sm"
              type="button"
              @click="setType('loan_disbursement')"
              :disabled="loading"
            >
              Disbursements
            </button>

            <button
              class="btn btn-outline-dark btn-sm"
              type="button"
              @click="setCorrectionFilter"
              :disabled="loading"
            >
              Corrections
            </button>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <button
              class="btn btn-outline-dark"
              @click="resetFilters"
              :disabled="loading"
            >
              <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
            </button>

            <button
              class="btn btn-primary"
              @click="applyFilters"
              :disabled="loading"
            >
              <i class="bi bi-funnel me-1"></i>Apply Filters
            </button>
          </div>
        </div>

        <!-- Advanced -->
        <div v-show="showAdvanced" class="advanced-box mt-3">
          <div class="row g-3">
            <div class="col-md-12">
              <label class="form-label small text-muted mb-1">
                Transaction Type
              </label>
              <select
                v-model="filters.type"
                class="form-select"
                @change="applyFilters"
              >
                <option value="">All Transaction Types</option>
                <option v-for="t in typeOptions" :key="t" :value="t">
                  {{ humanType(t) }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <div v-if="error" class="alert alert-danger mt-3 mb-0">
          {{ error }}
        </div>
      </div>
    </div>

    <!-- Summary strip -->
    <div class="row g-3 mb-3">
      <div class="col-md-6 col-xl">
        <div class="summary-stat h-100">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Opening Position</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.opening_position) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-box-arrow-in-right"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-6 col-xl">
        <div class="summary-stat summary-stat--in h-100">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Selected Credits</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.credit) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-plus-circle"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-6 col-xl">
        <div class="summary-stat summary-stat--out h-100">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Selected Debits</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.debit) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-dash-circle"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-6 col-xl">
        <div
          class="summary-stat h-100"
          :class="
            summaryTotals.net >= 0 ? 'summary-stat--in' : 'summary-stat--out'
          "
        >
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Selected Net</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.net) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-graph-up-arrow"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-6 col-xl">
        <div
          class="summary-stat h-100"
          :class="
            summaryTotals.closing_position >= 0
              ? 'summary-stat--in'
              : 'summary-stat--out'
          "
        >
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Closing Position</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.closing_position) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-wallet2"></i>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Meaning helper -->
    <div class="row g-3 mb-3">
      <div class="col-md-3">
        <div class="mini-explain-card h-100">
          <div class="mini-title">
            <i class="bi bi-cash-coin me-1"></i> Loan disbursement
          </div>
          <div class="mini-text">
            For upfront interest, the debit is the net cash given after
            interest is withheld. For installment interest, the debit is the
            full principal.
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="mini-explain-card h-100">
          <div class="mini-title">
            <i class="bi bi-percent me-1"></i> Upfront interest
          </div>
          <div class="mini-text">
            Interest deducted before disbursement is shown as non-cash
            information and must not be treated as a normal repayment.
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="mini-explain-card h-100">
          <div class="mini-title">
            <i class="bi bi-calendar2-check me-1"></i> Installment interest
          </div>
          <div class="mini-text">
            Interest collected with installments appears inside normal loan
            repayment credits and is part of the outstanding loan balance.
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="mini-explain-card h-100">
          <div class="mini-title">
            <i class="bi bi-tools me-1"></i> Loan corrections
          </div>
          <div class="mini-text">
            Correction reversal/opening entries are non-cash accounting
            adjustments used to replace a wrong loan with a corrected one.
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card ledger-card">
      <div
        class="card-header bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2"
      >
        <div>
          <strong>Transactions</strong>
          <div class="text-muted small">
            Showing {{ pagination.from || 0 }}–{{ pagination.to || 0 }} of
            {{ pagination.total || 0 }}
          </div>
        </div>

        <div class="text-muted small">
          Page {{ pagination.current_page || 1 }} /
          {{ pagination.last_page || 1 }}
        </div>
      </div>

      <div class="card-body p-0">
        <div class="ledger-table-wrap">
          <table class="table ledger-table align-middle mb-0">
            <thead>
              <tr>
                <th class="col-date">Date</th>
                <th class="col-type">Type</th>
                <th class="col-member">Member</th>
                <th class="col-ref">Reference</th>
                <th class="col-amount text-end">Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="t in rows" :key="t.id">
                <td class="text-muted">
                  {{ fmtDateTime(t.created_at) }}
                </td>

                <td>
                  <span class="type-pill" :class="typeClass(t)">
                    {{ rowTitle(t) }}
                  </span>

                  <div v-if="isNonCash(t)" class="small text-muted mt-1">
                    Non-cash adjustment
                  </div>
                </td>

                <td class="member-cell">
                  <div class="fw-semibold text-dark text-truncate">
                    {{ t.user?.name || "—" }}
                  </div>
                  <div
                    v-if="t.user?.phone"
                    class="small text-muted text-truncate"
                  >
                    {{ t.user.phone }}
                  </div>
                </td>

                <td>
                  <div
                    class="truncate fw-medium text-dark"
                    :title="t.reference || ''"
                  >
                    {{ cleanReference(t.reference) || "-" }}
                  </div>

                  <div class="small text-muted mt-1">
                    <span v-if="t.source_type">
                      {{ t.source_type }}
                      <span v-if="t.source_id">#{{ t.source_id }}</span>
                    </span>
                  </div>
                </td>

                <td class="text-end fw-semibold">
                  <span
                    v-if="isNonCash(t)"
                    class="amount-pill amount-pill--muted"
                  >
                    {{ fmt(nonCashAmount(t)) }}
                  </span>

                  <span
                    v-else-if="Number(t.credit) > 0"
                    class="amount-pill amount-pill--in"
                  >
                    +{{ fmt(t.credit) }}
                  </span>

                  <span v-else class="amount-pill amount-pill--out">
                    -{{ fmt(t.debit) }}
                  </span>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="5" class="text-center text-muted py-5">
                  <span class="spinner-border spinner-border-sm me-2"></span>
                  Loading...
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="5" class="text-center text-muted py-5">
                  <div class="mb-2">
                    <i class="bi bi-inbox fs-2"></i>
                  </div>
                  No transactions found for this filter.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div
        class="card-footer bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2"
      >
        <div class="text-muted small">
          Showing {{ pagination.from || 0 }}–{{ pagination.to || 0 }} of
          {{ pagination.total || 0 }}
        </div>

        <div class="d-flex gap-2">
          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="loading || !pagination.prev_page_url"
            @click="goPage((pagination.current_page || 1) - 1)"
          >
            <i class="bi bi-chevron-left"></i>
          </button>

          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="loading || !pagination.next_page_url"
            @click="goPage((pagination.current_page || 1) + 1)"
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
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";

export default {
  name: "AdminStatementView",

  data() {
    return {
      loading: false,
      error: "",
      showAdvanced: false,

      financialYears: [],
      activeFyId: null,

      members: [],
      memberPick: "",

      filters: {
        financial_year_rule_id: "",
        from: "",
        to: "",
        type: "",
        user_id: "",
        q: "",
        page: 1,
      },

      rows: [],
      pagination: {},

      typeOptions: [
        "opening_balance",
        "opening_savings",
        "opening_loan",
        "contribution",
        "profit",
        "loan_disbursement",
        "loan_repayment",
        "loan_interest_deducted",
        "upfront_interest",
        "interest_upfront",
        "interest_deduction",
        "upfront_interest_deduction",
        "loan_correction_reversal",
        "loan_correction_opening",
        "penalty_paid",
        "penalty",
        "member_withdrawal",
        "member_exit_withdrawal",
      ],

      summaryTotals: {
        opening_position: 0,
        credit: 0,
        debit: 0,
        net: 0,
        closing_position: 0,
        normal_loan_repayment_credit: 0,
        upfront_interest_credit: 0,
        loan_correction_reversal: 0,
        loan_correction_opening: 0,
        loan_correction_net: 0,
      },

      fromFp: null,
      toFp: null,
      qTimer: null,
      memberTimer: null,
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

    selectedMemberName() {
      if (!this.filters.user_id) return "";

      const member = this.members.find(
        (m) => String(m.id) === String(this.filters.user_id),
      );

      return member?.name || "";
    },
  },

  watch: {
    "filters.q"() {
      clearTimeout(this.qTimer);
      this.qTimer = setTimeout(() => this.applyFilters(), 450);
    },

    memberPick(v) {
      clearTimeout(this.memberTimer);

      const value = String(v || "").trim();

      if (!value) {
        this.filters.user_id = "";
        this.memberTimer = setTimeout(() => this.applyFilters(), 350);
        return;
      }

      const idMatch = value.match(/#ID:\s*(\d+)/i);

      if (idMatch?.[1]) {
        this.filters.user_id = Number(idMatch[1]);
        this.memberTimer = setTimeout(() => this.applyFilters(), 350);
        return;
      }

      const typed = value.toLowerCase();

      const exactNameMatch = this.members.find(
        (m) => String(m.name || "").toLowerCase() === typed,
      );

      if (exactNameMatch) {
        this.filters.user_id = exactNameMatch.id;
        this.memberTimer = setTimeout(() => this.applyFilters(), 350);
      }
    },
  },

  async mounted() {
    await this.bootstrap();
  },

  beforeUnmount() {
    this.destroyDatePickers();
    clearTimeout(this.qTimer);
    clearTimeout(this.memberTimer);
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    fmtDateTime(dt) {
      if (!dt) return "-";

      const s = String(dt);

      return s.includes("T")
        ? s.replace("T", " ").slice(0, 19)
        : s.slice(0, 19);
    },

    humanType(type) {
      const labels = {
        opening_balance: "Opening Balance",
        opening_savings: "Opening Savings",
        opening_loan: "Migrated Opening Loan",
        contribution: "Contribution",
        profit: "Profit",
        loan_disbursement: "Loan Disbursement",
        loan_repayment: "Loan Repayment",
        loan_interest_deducted: "Upfront Interest Deducted",
        upfront_interest: "Upfront Interest Deducted",
        interest_upfront: "Upfront Interest Deducted",
        interest_deduction: "Upfront Interest Deducted",
        upfront_interest_deduction: "Upfront Interest Deducted",
        loan_correction_reversal: "Loan Correction Reversal",
        loan_correction_opening: "Corrected Loan Opening",
        penalty_paid: "Penalty Payment",
        penalty: "Penalty Charge",
        member_withdrawal: "Member Withdrawal",
        member_exit_withdrawal: "Member Exit Withdrawal",
      };

      return labels[type] || (type ? String(type).replaceAll("_", " ") : "-");
    },

    rowTitle(t) {
      return (
        t.display_title ||
        t.title ||
        this.humanType(t.type)
      );
    },

    isUpfrontInterestRow(t) {
      const upfrontTypes = [
        "loan_interest_deducted",
        "upfront_interest",
        "interest_upfront",
        "interest_deduction",
        "upfront_interest_deduction",
      ];

      return (
        t.display_category === "upfront_interest_deduction" ||
        t.repayment_meta?.is_upfront_interest === true ||
        t.meta?.is_upfront_interest === true ||
        upfrontTypes.includes(t.type)
      );
    },
    nonCashAmount(t) {
      return Number(
        t?.display_amount ||
          t?.correction_meta?.correction_amount ||
          t?.repayment_meta?.interest_component ||
          t?.meta?.interest_component ||
          t?.meta?.correction_amount ||
          t?.actual_credit ||
          t?.actual_debit ||
          0,
      );
    },

    isCorrectionRow(t) {
      return (
        t.display_category === "loan_correction" ||
        ["loan_correction_reversal", "loan_correction_opening"].includes(t.type)
      );
    },

    isNonCash(t) {
      return (
        !!t.is_non_cash ||
        this.isCorrectionRow(t) ||
        this.isUpfrontInterestRow(t)
      );
    },

    typeClass(t) {
      if (this.isUpfrontInterestRow(t)) return "type-pill--interest";
      if (this.isCorrectionRow(t)) return "type-pill--correction";
      if (t.type === "loan_disbursement") return "type-pill--loan-out";
      if (t.type === "loan_repayment") return "type-pill--loan-in";
      if (t.type === "contribution") return "type-pill--contribution";
      if (t.type === "penalty_paid") return "type-pill--penalty";
      if (t.type === "profit") return "type-pill--profit";

      return "";
    },

    cleanReference(reference) {
      if (!reference) return "";
      return String(reference).replace(" - ", " — ");
    },

    fyStorageKey() {
      return "admin_statement_fy";
    },

    memberOption(m) {
      const phone = m.phone ? ` — ${m.phone}` : "";
      return `${m.name || "Member"}${phone} (#ID: ${m.id})`;
    },

    initDatePickers() {
      this.destroyDatePickers();

      const fromEl = this.$refs.fromEl;
      const toEl = this.$refs.toEl;

      if (fromEl) {
        this.fromFp = flatpickr(fromEl, {
          dateFormat: "Y-m-d",
          defaultDate: this.filters.from || null,
          allowInput: false,
          disableMobile: true,
          minDate: this.selectedFinancialYear?.start_date || null,
          maxDate: this.selectedFinancialYear?.end_date || null,
          onChange: (_, dateStr) => {
            this.filters.from = dateStr || "";

            if (
              this.filters.to &&
              this.filters.from > this.filters.to
            ) {
              this.filters.to = this.filters.from;
              this.toFp?.setDate(
                this.filters.to,
                false,
                "Y-m-d",
              );
            }
          },
        });
      }

      if (toEl) {
        this.toFp = flatpickr(toEl, {
          dateFormat: "Y-m-d",
          defaultDate: this.filters.to || null,
          allowInput: false,
          disableMobile: true,
          minDate: this.selectedFinancialYear?.start_date || null,
          maxDate: this.selectedFinancialYear?.end_date || null,
          onChange: (_, dateStr) => {
            this.filters.to = dateStr || "";

            if (
              this.filters.from &&
              this.filters.to < this.filters.from
            ) {
              this.filters.from = this.filters.to;
              this.fromFp?.setDate(
                this.filters.from,
                false,
                "Y-m-d",
              );
            }
          },
        });
      }

      this.fromFp?.setDate(this.filters.from, false, "Y-m-d");
      this.toFp?.setDate(this.filters.to, false, "Y-m-d");
    },

    destroyDatePickers() {
      if (this.fromFp) {
        this.fromFp.destroy();
        this.fromFp = null;
      }

      if (this.toFp) {
        this.toFp.destroy();
        this.toFp = null;
      }
    },

    async bootstrap() {
      await this.loadFinancialYears();
      this.initDatePickers();
      await this.loadMembers();

      if (this.filters.financial_year_rule_id) {
        await this.fetch(1);
      }
    },

    async loadMembers() {
      try {
        const res = await http.get("/members/dropdown");
        const root = res.data?.data || res.data || {};

        this.members = Array.isArray(root?.data)
          ? root.data
          : Array.isArray(root)
          ? root
          : [];
      } catch (_) {
        this.members = [];
      }
    },

    async loadFinancialYears() {
      try {
        const res = await http.get("/financial-year-rules", {
          params: { per_page: 200 },
        });

        const root = res.data?.data || res.data || {};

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
          this.financialYears.find((x) => Boolean(x.is_active)) ||
          this.financialYears[0] ||
          null;

        this.activeFyId = active?.id || null;

        const saved = localStorage.getItem(this.fyStorageKey());

        const savedOk =
          saved &&
          this.financialYears.some(
            (x) => String(x.id) === String(saved),
          );

        this.filters.financial_year_rule_id = savedOk
          ? Number(saved)
          : this.activeFyId || "";

        this.applySelectedFinancialYearRange();
      } catch (_) {
        this.financialYears = [];
        this.activeFyId = null;
      }
    },

    async onFyChanged() {
      localStorage.setItem(
        this.fyStorageKey(),
        String(this.filters.financial_year_rule_id || ""),
      );

      this.applySelectedFinancialYearRange();
      this.updateDatePickerLimits();
      await this.fetch(1);
    },

    applySelectedFinancialYearRange() {
      const fy = this.selectedFinancialYear;

      if (!fy) {
        this.filters.from = "";
        this.filters.to = "";
        return;
      }

      this.filters.from = this.dateKey(fy.start_date);
      this.filters.to = this.dateKey(fy.end_date);

      this.fromFp?.setDate(
        this.filters.from,
        false,
        "Y-m-d",
      );

      this.toFp?.setDate(
        this.filters.to,
        false,
        "Y-m-d",
      );
    },

    updateDatePickerLimits() {
      const fy = this.selectedFinancialYear;

      if (!fy) return;

      const start = this.dateKey(fy.start_date);
      const end = this.dateKey(fy.end_date);

      this.fromFp?.set("minDate", start);
      this.fromFp?.set("maxDate", end);
      this.toFp?.set("minDate", start);
      this.toFp?.set("maxDate", end);
    },

    normalizeDateRange() {
      const fy = this.selectedFinancialYear;

      if (!fy) {
        this.error = "Select a financial year.";
        return false;
      }

      const start = this.dateKey(fy.start_date);
      const end = this.dateKey(fy.end_date);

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

      this.updateDatePickerLimits();

      this.fromFp?.setDate(
        this.filters.from,
        false,
        "Y-m-d",
      );

      this.toFp?.setDate(
        this.filters.to,
        false,
        "Y-m-d",
      );

      return true;
    },

    dateKey(value) {
      return value ? String(value).slice(0, 10) : "";
    },

    localDateKey(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    },

    buildParams(page = 1) {
      const p = {
        page,
        per_page: 15,
        financial_year_rule_id:
          this.filters.financial_year_rule_id,
        from: this.filters.from || undefined,
        to: this.filters.to || undefined,
        type: this.filters.type || undefined,
        user_id: this.filters.user_id || undefined,
        q: this.filters.q || undefined,
      };

      Object.keys(p).forEach((k) => {
        if (p[k] === undefined || p[k] === "") delete p[k];
      });

      return p;
    },

    async fetch(page = 1) {
      this.error = "";

      if (!this.normalizeDateRange()) {
        return;
      }

      this.loading = true;

      try {
        const res = await http.get("/statement", {
          params: this.buildParams(page),
        });

        const pag = res.data?.data || {};
        const resolvedFilters = res.data?.filters || {};

        this.filters.from =
          resolvedFilters.from || this.filters.from;

        this.filters.to =
          resolvedFilters.to || this.filters.to;

        if (resolvedFilters.financial_year_rule_id) {
          this.filters.financial_year_rule_id =
            Number(resolvedFilters.financial_year_rule_id);
        }

        this.fromFp?.setDate(
          this.filters.from,
          false,
          "Y-m-d",
        );

        this.toFp?.setDate(
          this.filters.to,
          false,
          "Y-m-d",
        );

        this.rows = Array.isArray(pag.data) ? pag.data : [];
        this.pagination = pag;

        this.summaryTotals = {
          opening_position: Number(
            res.data?.summary?.opening_position || 0,
          ),
          credit: Number(res.data?.summary?.credit || 0),
          debit: Number(res.data?.summary?.debit || 0),
          net: Number(res.data?.summary?.net || 0),
          closing_position: Number(
            res.data?.summary?.closing_position || 0,
          ),
          normal_loan_repayment_credit: Number(
            res.data?.summary?.normal_loan_repayment_credit || 0,
          ),
          upfront_interest_credit: Number(
            res.data?.summary?.upfront_interest_credit || 0,
          ),
          loan_correction_reversal: Number(
            res.data?.summary?.loan_correction_reversal || 0,
          ),
          loan_correction_opening: Number(
            res.data?.summary?.loan_correction_opening || 0,
          ),
          loan_correction_net: Number(
            res.data?.summary?.loan_correction_net || 0,
          ),
        };

        this.filters.page = pag.current_page || page || 1;
      } catch (e) {
        const errors = e?.response?.data?.errors;
        const firstError = errors
          ? Object.values(errors)?.[0]?.[0]
          : null;

        this.error =
          firstError ||
          e?.response?.data?.message ||
          e?.message ||
          "Failed to load statement";

        this.rows = [];
        this.pagination = {};
        this.summaryTotals = {
          opening_position: 0,
          credit: 0,
          debit: 0,
          net: 0,
          closing_position: 0,
          normal_loan_repayment_credit: 0,
          upfront_interest_credit: 0,
          loan_correction_reversal: 0,
          loan_correction_opening: 0,
          loan_correction_net: 0,
        };
      } finally {
        this.loading = false;
      }
    },

    applyFilters() {
      this.fetch(1);
    },

    setType(type) {
      this.filters.type = type;
      this.fetch(1);
    },

    setCorrectionFilter() {
      this.filters.type = "";
      this.filters.q = "correction";
      this.fetch(1);
    },

    clearMember() {
      this.memberPick = "";
      this.filters.user_id = "";
      this.fetch(1);
    },

    clearSearch() {
      this.filters.q = "";
      this.fetch(1);
    },

    resetFilters() {
      const fyId =
        this.filters.financial_year_rule_id ||
        this.activeFyId ||
        "";

      this.filters = {
        financial_year_rule_id: fyId,
        from: "",
        to: "",
        type: "",
        user_id: "",
        q: "",
        page: 1,
      };

      this.memberPick = "";
      this.applySelectedFinancialYearRange();
      this.updateDatePickerLimits();
      this.fetch(1);
    },

    goPage(page) {
      if (!page || page < 1) return;
      this.fetch(page);
    },

    setThisMonth() {
      const fy = this.selectedFinancialYear;
      if (!fy) return;

      const fyStart = new Date(
        `${this.dateKey(fy.start_date)}T00:00:00`,
      );
      const fyEnd = new Date(
        `${this.dateKey(fy.end_date)}T00:00:00`,
      );
      const now = new Date();

      const effective =
        now < fyStart
          ? new Date(fyStart)
          : now > fyEnd
            ? new Date(fyEnd)
            : now;

      let start = new Date(
        effective.getFullYear(),
        effective.getMonth(),
        1,
      );

      if (start < fyStart) {
        start = new Date(fyStart);
      }

      this.filters.from = this.localDateKey(start);
      this.filters.to = this.localDateKey(effective);

      this.fromFp?.setDate(
        this.filters.from,
        false,
        "Y-m-d",
      );
      this.toFp?.setDate(
        this.filters.to,
        false,
        "Y-m-d",
      );

      this.fetch(1);
    },

    setLast30Days() {
      const fy = this.selectedFinancialYear;
      if (!fy) return;

      const fyStart = new Date(
        `${this.dateKey(fy.start_date)}T00:00:00`,
      );
      const fyEnd = new Date(
        `${this.dateKey(fy.end_date)}T00:00:00`,
      );
      const now = new Date();

      const end =
        now < fyStart
          ? new Date(fyStart)
          : now > fyEnd
            ? new Date(fyEnd)
            : now;

      const start = new Date(end);
      start.setDate(start.getDate() - 29);

      if (start < fyStart) {
        start.setTime(fyStart.getTime());
      }

      this.filters.from = this.localDateKey(start);
      this.filters.to = this.localDateKey(end);

      this.fromFp?.setDate(
        this.filters.from,
        false,
        "Y-m-d",
      );
      this.toFp?.setDate(
        this.filters.to,
        false,
        "Y-m-d",
      );

      this.fetch(1);
    },

    setThisYear() {
      this.applySelectedFinancialYearRange();
      this.fetch(1);
    },
  },
};
</script>

<style scoped>
.admin-statement-view {
  color: #0f172a;
}

.statement-hero {
  padding: 24px;
  border-radius: 26px;
  background: linear-gradient(
    135deg,
    rgba(59, 130, 246, 0.14),
    rgba(16, 185, 129, 0.1)
  );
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
  background: rgba(255, 255, 255, 0.9);
}

.ledger-card {
  border: 0;
  border-radius: 22px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
  overflow: hidden;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.ledger-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.advanced-box {
  border: 1px dashed #dbe4ef;
  border-radius: 16px;
  padding: 16px;
  background: linear-gradient(180deg, #ffffff, #fbfdff);
}

.summary-stat {
  padding: 18px;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.summary-stat {
  background: linear-gradient(
    135deg,
    rgba(59, 130, 246, 0.08),
    rgba(255, 255, 255, 0.9)
  );
}

.summary-stat--in {
  background: linear-gradient(
    135deg,
    rgba(22, 163, 74, 0.14),
    rgba(22, 163, 74, 0.05)
  );
  border-color: rgba(22, 163, 74, 0.18);
}

.summary-stat--out {
  background: linear-gradient(
    135deg,
    rgba(220, 38, 38, 0.14),
    rgba(220, 38, 38, 0.05)
  );
  border-color: rgba(220, 38, 38, 0.18);
}

.summary-label {
  font-size: 0.92rem;
  color: #475569;
  margin-bottom: 8px;
  font-weight: 600;
}

.summary-value {
  font-size: 1.25rem;
  font-weight: 800;
  color: #0f172a;
}

.summary-value span {
  font-size: 0.95rem;
  color: #64748b;
  font-weight: 600;
}

.summary-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 1.1rem;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(15, 23, 42, 0.08);
}

.mini-explain-card {
  padding: 14px 16px;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.mini-title {
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 4px;
}

.mini-text {
  font-size: 0.86rem;
  color: #64748b;
}

.ledger-table-wrap {
  max-height: 68vh;
}

.ledger-table thead {
  background: rgba(59, 130, 246, 0.08);
}

.ledger-table thead th {
  border-bottom: 0;
  color: #1e40af;
  font-weight: 600;
  white-space: nowrap;
}

.ledger-table tbody tr:hover {
  background: rgba(15, 23, 42, 0.04);
}

.type-pill {
  display: inline-block;
  padding: 7px 12px;
  border-radius: 999px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 0.82rem;
  font-weight: 700;
  color: #334155;
}

.type-pill--interest {
  background: #fff7ed;
  border-color: #fed7aa;
  color: #c2410c;
}

.type-pill--correction {
  background: #f5f3ff;
  border-color: #ddd6fe;
  color: #6d28d9;
}

.type-pill--loan-out {
  background: #fef2f2;
  border-color: #fecaca;
  color: #b91c1c;
}

.type-pill--loan-in {
  background: #ecfdf5;
  border-color: #bbf7d0;
  color: #15803d;
}

.type-pill--contribution {
  background: #eff6ff;
  border-color: #bfdbfe;
  color: #1d4ed8;
}

.type-pill--penalty {
  background: #fff1f2;
  border-color: #fecdd3;
  color: #be123c;
}

.type-pill--profit {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #166534;
}

.amount-pill {
  display: inline-block;
  padding: 8px 12px;
  border-radius: 12px;
  min-width: 110px;
  text-align: center;
  font-weight: 800;
}

.amount-pill--in {
  background: rgba(22, 163, 74, 0.12);
  color: #15803d;
}

.amount-pill--out {
  background: rgba(220, 38, 38, 0.12);
  color: #b91c1c;
}

.amount-pill--muted {
  background: #f8fafc;
  color: #475569;
  border: 1px dashed #cbd5e1;
}

.truncate {
  max-width: 520px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.form-control,
.form-select,
.input-group-text,
.btn {
  border-radius: 12px;
}

@media (max-width: 767.98px) {
  .statement-hero,
  .ledger-card {
    border-radius: 18px;
  }

  .summary-value {
    font-size: 1.1rem;
  }

  .amount-pill {
    min-width: unset;
    width: 100%;
  }
}
.ledger-table-wrap {
  max-height: 68vh;
  overflow-y: auto;
  overflow-x: hidden;
}

.ledger-table {
  width: 100%;
  table-layout: fixed;
}

.ledger-table th,
.ledger-table td {
  vertical-align: middle;
}

.ledger-table thead th {
  border-bottom: 0;
  color: #1e40af;
  font-weight: 600;
  white-space: nowrap;
}

.col-date {
  width: 120px;
}

.col-type {
  width: 180px;
}

.col-member {
  width: 190px;
}

.col-ref {
  width: auto;
}

.col-amount {
  width: 145px;
}

.truncate {
  max-width: 100%;
  min-width: 0;
  white-space: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-box-orient: vertical;
}

.type-pill {
  max-width: 100%;
  white-space: normal;
  line-height: 1.15;
  text-align: left;
}

.amount-pill {
  min-width: 0;
  max-width: 100%;
  padding: 7px 9px;
  font-size: 0.86rem;
  white-space: nowrap;
}

@media (max-width: 991.98px) {
  .col-date {
    width: 105px;
  }

  .col-type {
    width: 145px;
  }

  .col-member {
    width: 150px;
  }

  .col-amount {
    width: 120px;
  }

  .ledger-table {
    font-size: 0.86rem;
  }

  .type-pill {
    padding: 6px 9px;
    font-size: 0.76rem;
  }

  .amount-pill {
    font-size: 0.78rem;
    padding: 6px 7px;
  }
}
.member-cell {
  min-width: 0;
}
</style>
