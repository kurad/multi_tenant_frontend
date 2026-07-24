<template>
  <div class="container-fluid py-3 py-md-4 statement-page">
    <!-- HEADER -->
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3 no-print"
    >
      <div>
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary mb-2"
          @click="$router.back()"
        >
          <i class="bi bi-arrow-left me-1"></i>
          Back
        </button>

        <h3 class="fw-bold mb-1">
          Member Financial Statement
        </h3>

        <div class="text-muted small">
          {{ member.name || "-" }}
          ·
          {{ member.phone || member.email || "-" }}
        </div>

        <div v-if="financialYear.id" class="mt-2">
          <span class="badge text-bg-light border">
            Financial Year:
            {{ financialYear.year_key || "-" }}
          </span>

          <span
            v-if="financialYear.is_active"
            class="badge text-bg-success ms-1"
          >
            Active
          </span>
        </div>
      </div>

      <div class="d-flex gap-2 flex-wrap">
        <button
          type="button"
          class="btn btn-outline-secondary"
          :disabled="loading"
          @click="windowPrint"
        >
          <i class="bi bi-printer me-2"></i>
          Print / Save PDF
        </button>
      </div>
    </div>

    <!-- PRINT HEADER -->
    <div class="print-header d-none d-print-block mb-3">
      <h3 class="fw-bold mb-1">
        Member Financial Statement
      </h3>

      <div class="text-muted">
        {{ member.name || "-" }}
        ·
        {{ member.phone || member.email || "-" }}
      </div>

      <div class="small text-muted mt-1">
        Financial Year:
        {{ financialYear.year_key || "-" }}
      </div>

      <div class="small text-muted mt-1">
        Period:
        {{ effectiveFrom || "Start" }}
        to
        {{ effectiveTo || "End" }}
      </div>
    </div>

    <!-- ERROR -->
    <div
      v-if="error"
      class="alert alert-danger alert-dismissible fade show"
    >
      {{ error }}

      <button
        type="button"
        class="btn-close"
        @click="error = ''"
      ></button>
    </div>

    <!-- FILTERS -->
    <div class="card shadow-sm border-0 mb-3 no-print">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">
              From
            </label>

            <input
              v-model="filters.from"
              type="date"
              class="form-control"
              :min="financialYear.start_date || undefined"
              :max="financialYear.end_date || undefined"
            />
          </div>

          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">
              To
            </label>

            <input
              v-model="filters.to"
              type="date"
              class="form-control"
              :min="financialYear.start_date || undefined"
              :max="financialYear.end_date || undefined"
            />
          </div>

          <div class="col-md-2 d-grid">
            <button
              type="button"
              class="btn btn-primary"
              :disabled="loading"
              @click="applyFilters"
            >
              <span
                v-if="loading"
                class="spinner-border spinner-border-sm me-1"
              ></span>

              <i v-else class="bi bi-funnel me-1"></i>

              {{ loading ? "Loading..." : "Apply" }}
            </button>
          </div>

          <div class="col-md-2 d-grid">
            <button
              type="button"
              class="btn btn-outline-secondary"
              :disabled="loading || !financialYear.id"
              @click="resetFilters"
            >
              <i class="bi bi-arrow-counterclockwise me-1"></i>
              Full Year
            </button>
          </div>
        </div>

        <div
          v-if="financialYear.start_date && financialYear.end_date"
          class="form-text mt-2"
        >
          Available period:
          {{ financialYear.start_date }}
          to
          {{ financialYear.end_date }}.
        </div>
      </div>
    </div>

    <!-- LOADING -->
    <div
      v-if="loading"
      class="card shadow-sm border-0"
    >
      <div class="card-body text-center py-5">
        <div class="spinner-border"></div>

        <div class="text-muted mt-3">
          Loading statement...
        </div>
      </div>
    </div>

    <template v-else>
      <!-- SUMMARY CARDS -->
      <div class="row g-3 mb-3">
        <div
          v-for="card in cards"
          :key="card.label"
          class="col-md-6 col-xl-3"
        >
          <div
            class="summary-card h-100"
            :class="{ 'info-card': card.info }"
          >
            <div class="text-muted small">
              {{ card.label }}
            </div>

            <div
              class="summary-value"
              :class="card.class || moneyClass(card.value)"
            >
              {{ fmt(card.value) }} RWF
            </div>

            <div
              v-if="card.note"
              class="small text-muted mt-1"
            >
              {{ card.note }}
            </div>
          </div>
        </div>
      </div>

      <!-- BALANCE SUMMARY -->
      <div class="card shadow-sm border-0 mb-3">
        <div class="card-header bg-white">
          <strong>Balance Summary</strong>
        </div>

        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-3">
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Opening Balance
                </div>

                <strong :class="moneyClass(summary.opening_balance)">
                  {{ fmt(summary.opening_balance) }} RWF
                </strong>

                <div
                  v-if="summary.opening_balance_period"
                  class="small text-muted mt-1"
                >
                  Period:
                  {{ summary.opening_balance_period }}
                </div>
              </div>
            </div>

            <div class="col-md-3">
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Closing Balance
                </div>

                <strong :class="moneyClass(summary.closing_balance)">
                  {{ fmt(summary.closing_balance) }} RWF
                </strong>
              </div>
            </div>

            <div class="col-md-3">
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Cash Position
                </div>

                <strong :class="moneyClass(summary.cash_position)">
                  {{ fmt(summary.cash_position) }} RWF
                </strong>
              </div>
            </div>

            <div class="col-md-3">
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Ledger Balance
                </div>

                <strong :class="moneyClass(summary.ledger_balance)">
                  {{ fmt(summary.ledger_balance) }} RWF
                </strong>

                <div class="small text-muted mt-1">
                  Transaction activity only
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- CURRENT OBLIGATIONS -->
      <div class="card shadow-sm border-0 mb-3">
        <div class="card-header bg-white">
          <strong>Current Obligations</strong>
        </div>

        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-4">
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Outstanding Loan
                </div>

                <strong
                  :class="{
                    'text-danger': number(summary.outstanding_loan) > 0,
                    'text-success': number(summary.outstanding_loan) <= 0,
                  }"
                >
                  {{ fmt(summary.outstanding_loan) }} RWF
                </strong>

                <div
                  v-if="hasOutstandingBreakdown"
                  class="small text-muted mt-1"
                >
                  Principal:
                  {{ fmt(summary.outstanding_principal) }} RWF
                  <br />
                  Interest:
                  {{ fmt(summary.outstanding_interest) }} RWF
                </div>

                <div
                  v-if="summary.outstanding_scope"
                  class="small text-muted mt-1"
                >
                  Scope:
                  {{ humanText(summary.outstanding_scope) }}
                </div>
              </div>
            </div>

            <div class="col-md-4">
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Unpaid Penalties
                </div>

                <strong
                  :class="{
                    'text-danger': number(summary.unpaid_penalties_now) > 0,
                    'text-success': number(summary.unpaid_penalties_now) <= 0,
                  }"
                >
                  {{ fmt(summary.unpaid_penalties_now) }} RWF
                </strong>

                <div
                  v-if="summary.unpaid_penalties_scope"
                  class="small text-muted mt-1"
                >
                  Scope:
                  {{ humanText(summary.unpaid_penalties_scope) }}
                </div>
              </div>
            </div>

            <div class="col-md-4">
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Active Loans
                </div>

                <strong>
                  {{ number(summary.active_loans_count) }}
                </strong>

                <div class="small text-muted mt-1">
                  Defaulted:
                  {{ number(summary.defaulted_loans_count) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ACTIVE LOANS -->
      <div
        v-if="activeLoans.length"
        class="card shadow-sm border-0 mb-3"
      >
        <div
          class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <div>
            <strong>Active Loan Details</strong>

            <div class="text-muted small">
              {{ activeLoans.length }} active loan(s)
            </div>
          </div>
        </div>

        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th>Loan</th>
                  <th>Mode</th>
                  <th class="text-end">Principal</th>
                  <th class="text-end">Interest</th>
                  <th class="text-end">Net Disbursed</th>
                  <th class="text-end">Monthly Installment</th>
                  <th class="text-end">Outstanding</th>
                  <th>Issued</th>
                  <th>Due</th>
                </tr>
              </thead>

              <tbody>
                <tr
                  v-for="loan in activeLoans"
                  :key="loan.id"
                >
                  <td>
                    <strong>#{{ loan.id }}</strong>

                    <div
                      v-if="loan.base_loan_id"
                      class="small text-muted"
                    >
                      Base loan #{{ loan.base_loan_id }}
                    </div>

                    <div class="small text-muted">
                      {{ humanText(loan.interest_collection_mode) }}
                      interest
                    </div>
                  </td>

                  <td>
                    {{ humanText(loan.repayment_mode) }}
                  </td>

                  <td class="text-end">
                    {{ fmt(loan.principal) }}
                  </td>

                  <td class="text-end">
                    {{ fmt(loan.interest_amount) }}
                  </td>

                  <td class="text-end">
                    {{ fmt(loan.net_disbursed) }}
                  </td>

                  <td class="text-end">
                    {{ fmt(loan.monthly_installment) }}
                  </td>

                  <td class="text-end text-danger fw-semibold">
                    {{ fmt(loan.outstanding_balance) }}
                  </td>

                  <td>
                    {{ niceDate(loan.issued_date) }}
                  </td>

                  <td>
                    {{ niceDate(loan.due_date) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- INFORMATIONAL ENTRIES -->
      <div
        v-if="hasInformationalSummary"
        class="card shadow-sm border-0 mb-3"
      >
        <div class="card-header bg-white">
          <strong>Informational Accounting Entries</strong>
        </div>

        <div class="card-body">
          <div class="row g-3">
            <div
              v-if="upfrontInterestAmount > 0"
              class="col-md-6"
            >
              <div class="mini-box info-card h-100">
                <div class="text-muted small">
                  Upfront Interest Deducted
                </div>

                <strong class="text-info">
                  {{ fmt(upfrontInterestAmount) }} RWF
                </strong>

                <div class="small text-muted mt-1">
                  {{
                    summary.upfront_interest?.note ||
                    "Informational only and excluded from the member ledger balance."
                  }}
                </div>
              </div>
            </div>

            <div
              v-if="loanCorrectionAmount > 0"
              class="col-md-6"
            >
              <div class="mini-box h-100">
                <div class="text-muted small">
                  Loan Corrections
                </div>

                <strong class="text-secondary">
                  {{ fmt(loanCorrectionAmount) }} RWF
                </strong>

                <div class="small text-muted mt-1">
                  {{
                    summary.loan_corrections?.note ||
                    "Loan corrections are non-cash accounting adjustments."
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TIMELINE -->
      <div class="card shadow-sm border-0">
        <div
          class="card-header bg-white d-flex justify-content-between align-items-center"
        >
          <div>
            <strong>Transaction Timeline</strong>

            <div class="text-muted small">
              {{ timeline.length }} record(s)
            </div>
          </div>
        </div>

        <div class="card-body p-0">
          <div class="table-responsive statement-table-wrap">
            <table
              class="table table-hover align-middle mb-0 statement-table"
            >
              <thead class="table-light">
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th class="text-end">Debit</th>
                  <th class="text-end">Credit</th>
                  <th class="text-end">Amount</th>
                  <th class="text-end">Balance</th>
                </tr>
              </thead>

              <tbody>
                <tr
                  v-for="transaction in timeline"
                  :key="transaction.id"
                  :class="{
                    'non-cash-row': isNonCash(transaction),
                    'upfront-row': isUpfrontInterest(transaction),
                    'correction-row': isLoanCorrection(transaction),
                    'opening-row': isOpeningBalance(transaction),
                  }"
                >
                  <td
                    class="text-muted"
                    data-label="Date"
                  >
                    {{
                      niceDate(
                        transaction.date ||
                          transaction.datetime
                      )
                    }}
                  </td>

                  <td data-label="Type">
                    <span
                      class="badge border"
                      :class="badgeClass(transaction)"
                    >
                      {{ displayType(transaction) }}
                    </span>
                  </td>

                  <td data-label="Description">
                    <div class="desc-text">
                      {{
                        transaction.description ||
                        transaction.title ||
                        "-"
                      }}
                    </div>

                    <div
                      v-if="isOpeningBalance(transaction)"
                      class="small text-primary fw-semibold mt-1"
                    >
                      Opening amount:
                      {{ fmt(transaction.amount) }} RWF
                    </div>

                    <div
                      v-if="isUpfrontInterest(transaction)"
                      class="small text-info fw-semibold mt-1"
                    >
                      Deducted amount:
                      {{ fmt(transaction.amount) }} RWF
                    </div>

                    <div
                      v-if="isLoanCorrection(transaction)"
                      class="small text-secondary fw-semibold mt-1"
                    >
                      Correction amount:
                      {{ fmt(transaction.amount) }} RWF
                    </div>

                    <div
                      v-if="isNonCash(transaction)"
                      class="small text-muted mt-1"
                    >
                      Non-cash / informational entry
                    </div>

                    <div
                      v-if="transaction.source_type"
                      class="small text-muted"
                    >
                      {{ humanText(transaction.source_type) }}
                      #{{ transaction.source_id || "-" }}
                    </div>
                  </td>

                  <td
                    class="text-end text-danger"
                    data-label="Debit"
                  >
                    {{ showMoneyCell(transaction.debit) }}
                  </td>

                  <td
                    class="text-end text-success"
                    data-label="Credit"
                  >
                    {{ showMoneyCell(transaction.credit) }}
                  </td>

                  <td
                    class="text-end"
                    data-label="Amount"
                  >
                    {{ showMoneyCell(transaction.amount) }}
                  </td>

                  <td
                    class="text-end fw-semibold"
                    data-label="Balance"
                    :class="moneyClass(transaction.balance)"
                  >
                    {{ fmt(transaction.balance) }}
                  </td>
                </tr>

                <tr v-if="timeline.length === 0">
                  <td
                    colspan="7"
                    class="text-center text-muted py-4"
                  >
                    No transactions were found for the selected period.
                  </td>
                </tr>
              </tbody>

              <tfoot v-if="timeline.length">
                <tr>
                  <th colspan="3">
                    Period totals
                  </th>

                  <th class="text-end text-danger">
                    {{ fmt(summary.total_debits) }}
                  </th>

                  <th class="text-end text-success">
                    {{ fmt(summary.total_credits) }}
                  </th>

                  <th></th>

                  <th class="text-end">
                    {{ fmt(summary.closing_balance) }}
                  </th>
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
import {
  getMemberFinancialStatement,
} from "@/services/memberFinancialStatement";

export default {
  name: "MemberFinancialStatementView",

  data() {
    return {
      loading: false,
      error: "",
      member: {},
      financialYear: {},
      responseFilters: {},
      summary: {},
      timeline: [],
      statementData: {},
      hasAutoPrinted: false,

      filters: {
        from: this.$route?.query?.from || "",
        to: this.$route?.query?.to || "",
      },
    };
  },

  computed: {
    activeLoans() {
      return Array.isArray(
        this.statementData?.active_loans
      )
        ? this.statementData.active_loans
        : [];
    },

    effectiveFrom() {
      return (
        this.responseFilters.from ||
        this.filters.from ||
        this.financialYear.start_date ||
        ""
      );
    },

    effectiveTo() {
      return (
        this.responseFilters.to ||
        this.filters.to ||
        this.financialYear.end_date ||
        ""
      );
    },

    hasOutstandingBreakdown() {
      return (
        this.number(
          this.summary.outstanding_principal
        ) > 0 ||
        this.number(
          this.summary.outstanding_interest
        ) > 0
      );
    },

    upfrontInterestAmount() {
      return this.number(
        this.summary?.upfront_interest
          ?.deducted_amount
      );
    },

    loanCorrectionAmount() {
      return (
        this.number(
          this.summary?.loan_corrections
            ?.wrong_loan_reversed
        ) +
        this.number(
          this.summary?.loan_corrections
            ?.corrected_loan_opened
        )
      );
    },

    hasInformationalSummary() {
      return (
        this.upfrontInterestAmount > 0 ||
        this.loanCorrectionAmount > 0
      );
    },

    cards() {
      return [
        {
          label: "Opening Balance",
          value: this.summary.opening_balance,
        },
        {
          label: "Contributions",
          value: this.summary.contributions,
          class: "text-success",
        },
        {
          label: "Loan Repaid",
          value: this.summary.loan_repaid,
          class: "text-success",
        },
        {
          label: "Opening Loan Migrated",
          value: this.summary.opening_loan_migrated,
          class: "text-danger",
        },
        {
          label: "Loan Disbursed",
          value: this.summary.loan_disbursed,
          class: "text-danger",
        },
        {
          label: "Penalties Paid",
          value: this.summary.penalties_paid,
        },
        {
          label: "Profit",
          value: this.summary.profit,
          class: "text-success",
        },
        {
          label: "Withdrawals",
          value: this.summary.withdrawals,
          class: "text-danger",
        },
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
        const params = {};

        if (this.filters.from) {
          params.from = this.filters.from;
        }

        if (this.filters.to) {
          params.to = this.filters.to;
        }

        const response =
          await getMemberFinancialStatement(
            this.$route.params.id,
            params
          );

        const payload =
          response.data?.data || {};

        this.member =
          payload.member || {};

        this.financialYear =
          payload.financial_year || {};

        this.responseFilters =
          payload.filters || {};

        this.summary =
          payload.summary || {};

        this.timeline =
          Array.isArray(payload.timeline)
            ? payload.timeline
            : [];

        this.statementData =
          payload.data || {};

        this.synchronizeFilters();

        this.autoPrintIfRequested();
      } catch (error) {
        this.error =
          error?.response?.data?.message ||
          this.firstValidationError(
            error?.response?.data?.errors
          ) ||
          "Failed to load member financial statement.";

        this.member = {};
        this.financialYear = {};
        this.responseFilters = {};
        this.summary = {};
        this.timeline = [];
        this.statementData = {};
      } finally {
        this.loading = false;
      }
    },

    synchronizeFilters() {
      const yearStart =
        this.financialYear.start_date || "";

      const yearEnd =
        this.financialYear.end_date || "";

      let from =
        this.responseFilters.from ||
        this.filters.from ||
        yearStart;

      let to =
        this.responseFilters.to ||
        this.filters.to ||
        yearEnd;

      /*
       * Protect against invalid backend or query combinations such as:
       * from = 2026-01-01 and to = 2025-12-31.
       */
      if (
        yearStart &&
        (!from || from < yearStart)
      ) {
        from = yearStart;
      }

      if (
        yearEnd &&
        (!to || to > yearEnd)
      ) {
        to = yearEnd;
      }

      if (from && to && from > to) {
        from = yearStart || to;
        to = yearEnd || from;
      }

      this.filters.from = from;
      this.filters.to = to;
    },

    applyFilters() {
      this.error = "";

      if (!this.validateFilters()) {
        return;
      }

      this.load();
    },

    resetFilters() {
      this.filters.from =
        this.financialYear.start_date || "";

      this.filters.to =
        this.financialYear.end_date || "";

      this.load();
    },

    validateFilters() {
      const from = this.filters.from;
      const to = this.filters.to;
      const yearStart =
        this.financialYear.start_date;
      const yearEnd =
        this.financialYear.end_date;

      if (!from || !to) {
        this.error =
          "Select both the start and end dates.";

        return false;
      }

      if (from > to) {
        this.error =
          "The start date cannot be after the end date.";

        return false;
      }

      if (
        yearStart &&
        (
          from < yearStart ||
          to < yearStart
        )
      ) {
        this.error =
          `The selected period cannot start before ${yearStart}.`;

        return false;
      }

      if (
        yearEnd &&
        (
          from > yearEnd ||
          to > yearEnd
        )
      ) {
        this.error =
          `The selected period cannot end after ${yearEnd}.`;

        return false;
      }

      return true;
    },

    autoPrintIfRequested() {
      if (this.hasAutoPrinted) {
        return;
      }

      if (
        String(
          this.$route?.query?.print || ""
        ) !== "1"
      ) {
        return;
      }

      this.hasAutoPrinted = true;

      this.$nextTick(() => {
        window.setTimeout(() => {
          window.print();
        }, 500);
      });
    },

    number(value) {
      const converted = Number(value);

      return Number.isFinite(converted)
        ? converted
        : 0;
    },

    fmt(value) {
      let amount = this.number(value);

      if (
        Object.is(amount, -0) ||
        Math.abs(amount) < 0.005
      ) {
        amount = 0;
      }

      return amount.toLocaleString(undefined, {
        minimumFractionDigits:
          amount % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      });
    },

    niceDate(value) {
      if (!value) {
        return "-";
      }

      return String(value).slice(0, 10);
    },

    moneyClass(value) {
      return this.number(value) >= 0
        ? "text-success"
        : "text-danger";
    },

    showMoneyCell(value) {
      return this.number(value) !== 0
        ? this.fmt(value)
        : "—";
    },

    humanText(value) {
      return String(value || "-")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (character) =>
          character.toUpperCase()
        );
    },

    displayType(transaction) {
      if (transaction?.title) {
        return transaction.title;
      }

      if (transaction?.category) {
        return this.humanType(
          transaction.category
        );
      }

      return this.humanType(
        transaction?.type
      );
    },

    humanType(type) {
      const labels = {
        opening_balance:
          "Opening Balance",

        opening_savings:
          "Opening Savings",

        opening_loan:
          "Opening Loan",

        contribution:
          "Contribution",

        loan_disbursement:
          "Loan Disbursement",

        loan_repayment:
          "Loan Repayment",

        upfront_interest_deduction:
          "Upfront Interest Deducted",

        loan_interest_deducted:
          "Upfront Interest Deducted",

        loan_correction:
          "Loan Correction",

        loan_correction_reversal:
          "Loan Correction Reversal",

        loan_correction_opening:
          "Corrected Loan Opening",

        penalty_paid:
          "Penalty Payment",

        penalty:
          "Penalty Charge",

        profit:
          "Profit",

        member_withdrawal:
          "Withdrawal",

        member_exit_withdrawal:
          "Exit Withdrawal",
      };

      return (
        labels[type] ||
        this.humanText(type)
      );
    },

    isOpeningBalance(transaction) {
      return (
        transaction?.type ===
          "opening_balance" ||
        transaction?.category ===
          "opening_balance"
      );
    },

    isUpfrontInterest(transaction) {
      const type = String(
        transaction?.type || ""
      ).toLowerCase();

      const category = String(
        transaction?.category || ""
      ).toLowerCase();

      return [
        "upfront_interest",
        "interest_upfront",
        "interest_deduction",
        "loan_interest_deducted",
        "upfront_interest_deduction",
      ].includes(type) ||
        category ===
          "upfront_interest_deduction" ||
        transaction?.meta
          ?.is_upfront_interest === true;
    },

    isLoanCorrection(transaction) {
      return (
        transaction?.category ===
          "loan_correction" ||
        transaction?.meta
          ?.is_correction === true ||
        transaction?.type ===
          "loan_correction_reversal" ||
        transaction?.type ===
          "loan_correction_opening"
      );
    },

    isNonCash(transaction) {
      return Boolean(
        transaction?.is_non_cash ||
          transaction?.direction ===
            "non_cash" ||
          this.isOpeningBalance(transaction) ||
          this.isUpfrontInterest(transaction) ||
          this.isLoanCorrection(transaction)
      );
    },

    badgeClass(transaction) {
      if (
        this.isOpeningBalance(transaction)
      ) {
        return "text-bg-primary-subtle text-primary-emphasis";
      }

      if (
        this.isUpfrontInterest(transaction)
      ) {
        return "text-bg-info-subtle text-info-emphasis";
      }

      if (
        this.isLoanCorrection(transaction)
      ) {
        return "text-bg-secondary-subtle text-secondary-emphasis";
      }

      if (
        transaction?.type ===
          "loan_disbursement" ||
        transaction?.type ===
          "opening_loan"
      ) {
        return "text-bg-danger-subtle text-danger-emphasis";
      }

      if (
        transaction?.type ===
          "loan_repayment" ||
        transaction?.type ===
          "contribution"
      ) {
        return "text-bg-success-subtle text-success-emphasis";
      }

      if (this.isNonCash(transaction)) {
        return "text-bg-secondary-subtle text-secondary-emphasis";
      }

      return "text-bg-light";
    },

    firstValidationError(errors) {
      if (!errors) {
        return null;
      }

      const firstKey =
        Object.keys(errors)[0];

      if (!firstKey) {
        return null;
      }

      const message = errors[firstKey];

      return Array.isArray(message)
        ? message[0]
        : message;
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

.info-card {
  background: #f0f9ff;
  border-color: #bae6fd;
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
  width: 10%;
}

.statement-table th:nth-child(2),
.statement-table td:nth-child(2) {
  width: 16%;
}

.statement-table th:nth-child(3),
.statement-table td:nth-child(3) {
  width: 30%;
}

.statement-table th:nth-child(4),
.statement-table td:nth-child(4),
.statement-table th:nth-child(5),
.statement-table td:nth-child(5),
.statement-table th:nth-child(6),
.statement-table td:nth-child(6),
.statement-table th:nth-child(7),
.statement-table td:nth-child(7) {
  width: 11%;
}

.desc-text {
  overflow-wrap: anywhere;
}

.form-control,
.btn,
.card {
  border-radius: 14px;
}

.non-cash-row {
  background: #f8fafc;
}

.opening-row {
  background: #eff6ff;
}

.upfront-row {
  background: #f0f9ff;
}

.correction-row {
  background: #f8fafc;
}

@media print {
  .no-print,
  .btn,
  input {
    display: none !important;
  }

  .d-print-block {
    display: block !important;
  }

  .container-fluid {
    padding: 0 !important;
  }

  .statement-page {
    font-size: 11px;
  }

  .card,
  .summary-card,
  .mini-box {
    box-shadow: none !important;
    border: 1px solid #ddd !important;
  }

  .summary-card,
  .mini-box {
    padding: 10px;
  }

  .summary-value {
    font-size: 1rem;
  }

  .statement-table {
    table-layout: fixed;
    font-size: 10px;
  }

  .statement-table th,
  .statement-table td {
    padding: 5px !important;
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

  .statement-table td::before {
    content: attr(data-label);
    display: block;
    font-size: 0.72rem;
    color: #64748b;
    margin-bottom: 2px;
    font-weight: 600;
  }

  .statement-table tfoot {
    display: block;
    padding: 12px;
  }

  .statement-table tfoot tr,
  .statement-table tfoot th {
    display: block;
    width: 100%;
    text-align: left !important;
  }
}
</style>