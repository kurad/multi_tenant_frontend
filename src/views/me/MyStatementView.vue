<template>
  <div class="member-statement-view">
    <!-- Hero -->
    <section class="statement-hero mb-4">
      <div
        class="d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3"
      >
        <div>
          <div class="hero-eyebrow">My Statement</div>
          <h2 class="hero-title mb-1">Financial Statement</h2>
          <p class="hero-text mb-0">
            Review your contributions, loan disbursements, repayments,
            upfront interest deductions, installment-based interest,
            penalties, and non-cash loan corrections.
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
          <button
            class="btn btn-light quick-btn"
            @click="applyPreset('month')"
            :disabled="loading"
          >
            <i class="bi bi-calendar3 me-1"></i>This Month
          </button>

          <button
            class="btn btn-light quick-btn"
            @click="applyPreset('year')"
            :disabled="loading"
          >
            <i class="bi bi-calendar-check me-1"></i>Full Financial Year
          </button>

          <button
            class="btn btn-light quick-btn"
            @click="applyPreset('30')"
            :disabled="loading"
          >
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
            <label class="form-label small text-muted mb-1">
              Financial Year
            </label>
            <select
              v-model="filters.financial_year_rule_id"
              class="form-select"
              :disabled="loading || financialYears.length === 0"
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

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">From</label>
            <input
              v-model="filters.from"
              type="date"
              class="form-control"
              :min="financialYearStart"
              :max="financialYearEnd"
            />
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">To</label>
            <input
              v-model="filters.to"
              type="date"
              class="form-control"
              :min="financialYearStart"
              :max="financialYearEnd"
            />
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">Type</label>
            <select v-model="filters.type" class="form-select">
              <option value="">All</option>
              <option value="contribution">Contribution</option>
              <option value="opening_balance">Opening Balance</option>
              <option value="opening_savings">Opening Savings</option>
              <option value="opening_loan">Migrated Opening Loan</option>
              <option value="loan_disbursement">Loan Disbursement</option>
              <option value="loan_repayment">Loan Repayment</option>
              <option value="upfront_interest_deduction">
                Upfront Interest Deducted
              </option>
              <option value="loan_correction">Loan Correction</option>
              <option value="loan_correction_reversal">
                Loan Correction Reversal
              </option>
              <option value="loan_correction_opening">
                Corrected Loan Opening
              </option>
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
                @keyup.enter="load"
              />

              <button
                class="btn btn-outline-secondary"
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

            <span class="chip chip-noncash">
              <i class="bi bi-tools me-1"></i>
              Non-cash <strong>{{ fmt(chips.non_cash) }}</strong> RWF
            </span>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <button
              class="btn btn-outline-primary"
              disabled
              title="Coming soon"
            >
              <i class="bi bi-download me-1"></i>Export PDF
            </button>

            <button
              class="btn btn-outline-primary"
              disabled
              title="Coming soon"
            >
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
    <div
      class="card statement-card mb-3"
      v-if="statement.next_due && selectedFinancialYear"
    >
      <div class="card-header bg-white">
        <strong>Next Due</strong>
      </div>

      <div class="card-body">
        <div class="row g-3">
          <div class="col-md-3">
            <div class="small text-muted">Financial Year</div>
            <div class="fw-semibold">
              {{ statement.next_due.financial_year || "—" }}
            </div>
          </div>

          <div class="col-md-3">
            <div class="small text-muted">Next Due Period</div>
            <div class="fw-semibold">
              {{
                statement.next_due.next_due_period ||
                (statement.next_due.hint ===
                "future_financial_year"
                  ? "Not started"
                  : "—")
              }}
            </div>
          </div>

          <div class="col-md-3">
            <div class="small text-muted">Next Due Date</div>
            <div class="fw-semibold">
              {{
                statement.next_due.next_due_date ||
                (statement.next_due.hint ===
                "future_financial_year"
                  ? "Not available yet"
                  : "—")
              }}
            </div>
          </div>

          <div class="col-md-3">
            <div class="small text-muted">Status</div>
            <div>
              <span
                v-if="
                  statement.next_due.hint ===
                  'future_financial_year'
                "
                class="badge text-bg-info"
              >
                Future financial year
              </span>

              <span
                v-else-if="
                  statement.next_due.hint ===
                  'historical_financial_year'
                "
                class="badge text-bg-secondary"
              >
                Historical year
              </span>

              <span
                v-else-if="statement.next_due.hint === 'no_commitment'"
                class="badge text-bg-warning"
              >
                No commitment set
              </span>

              <span
                v-else-if="statement.next_due.is_overdue"
                class="badge text-bg-danger"
              >
                Overdue
              </span>

              <span v-else class="badge text-bg-success"> On track </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Summary -->
    <div class="row g-3 mb-3" v-if="statement.summary">
      <!-- Cash Flow -->
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Cash Flow from Ledger</strong>
          </div>

          <div class="card-body">
            <div class="summary-grid">
              <div class="summary-item">
                <div class="small text-muted">Opening Savings</div>
                <div class="summary-value">
                  {{
                    fmt(statement.summary.cashflow_from_ledger?.opening_savings)
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Contributions In</div>
                <div class="summary-value">
                  {{
                    fmt(
                      statement.summary.cashflow_from_ledger?.contributions_in
                    )
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Profit Credits</div>
                <div class="summary-value">
                  {{
                    fmt(statement.summary.cashflow_from_ledger?.profit_credits)
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Loan Disbursed Out</div>
                <div class="summary-value text-danger">
                  {{
                    fmt(
                      statement.summary.cashflow_from_ledger
                        ?.loan_disbursed_out
                    )
                  }}
                  RWF
                </div>
                <div class="small text-muted mt-1">
                  Upfront mode shows principal less withheld interest.
                  Installment mode shows the full principal.
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Opening Loan Migrated</div>
                <div class="summary-value">
                  {{
                    fmt(
                      statement.summary.cashflow_from_ledger
                        ?.opening_loan_migrated
                    )
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Normal Loan Repayments</div>
                <div class="summary-value text-success">
                  {{
                    fmt(
                      statement.summary.cashflow_from_ledger
                        ?.loan_repayment_cash_in
                    )
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Penalty Cash In</div>
                <div class="summary-value">
                  {{
                    fmt(statement.summary.cashflow_from_ledger?.penalty_cash_in)
                  }}
                  RWF
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Repayment Breakdown -->
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Repayment Breakdown</strong>
          </div>

          <div class="card-body">
            <div class="summary-grid summary-grid--compact">
              <div class="summary-item">
                <div class="small text-muted">Total Repaid</div>
                <div class="summary-value">
                  {{ fmt(statement.summary.repayment_breakdown?.total_repaid) }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Principal Repaid</div>
                <div class="summary-value">
                  {{
                    fmt(statement.summary.repayment_breakdown?.principal_repaid)
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Interest Paid</div>
                <div class="summary-value">
                  {{
                    fmt(statement.summary.repayment_breakdown?.interest_paid)
                  }}
                  RWF
                </div>
                <div class="small text-muted mt-1">
                  Includes interest collected through normal installments.
                  Upfront interest is shown separately below.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Interest Collection Modes -->
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Interest Collection Modes</strong>
          </div>

          <div class="card-body">
            <div class="summary-grid summary-grid--compact">
              <div class="summary-item">
                <div class="small text-muted">Upfront-Interest Loans</div>
                <div class="summary-value">
                  {{
                    statement.summary.interest_collection
                      ?.upfront_loans_count ?? 0
                  }}
                </div>
                <div class="small text-muted mt-1">
                  Interest was withheld before the loan cash was given.
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Installment-Interest Loans</div>
                <div class="summary-value">
                  {{
                    statement.summary.interest_collection
                      ?.installment_interest_loans_count ?? 0
                  }}
                </div>
                <div class="small text-muted mt-1">
                  Interest is collected gradually with loan repayments.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Upfront Interest -->
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Upfront Interest Information</strong>
          </div>

          <div class="card-body">
            <div class="summary-grid summary-grid--compact">
              <div class="summary-item">
                <div class="small text-muted">Interest Deducted Upfront</div>
                <div class="summary-value text-warning">
                  {{ fmt(statement.summary.upfront_interest?.deducted_amount) }}
                  RWF
                </div>
                <div class="small text-muted mt-1">
                  {{
                    statement.summary.upfront_interest?.note ||
                    "Interest deducted before cash is given to the member."
                  }}
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Ledger Credit</div>
                <div class="summary-value">
                  {{ fmt(statement.summary.upfront_interest?.ledger_credit) }}
                  RWF
                </div>
                <div class="small text-muted mt-1">
                  Informational ledger value. It is not an additional
                  outstanding obligation or a normal cash repayment.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Loan Corrections -->
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Loan Corrections</strong>
          </div>

          <div class="card-body">
            <div class="summary-grid summary-grid--compact">
              <div class="summary-item">
                <div class="small text-muted">Wrong Loan Reversed</div>
                <div class="summary-value text-success">
                  {{
                    fmt(statement.summary.loan_corrections?.wrong_loan_reversed)
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Corrected Loan Opened</div>
                <div class="summary-value text-danger">
                  {{
                    fmt(
                      statement.summary.loan_corrections?.corrected_loan_opened
                    )
                  }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Net Correction Effect</div>
                <div class="summary-value">
                  {{
                    fmt(
                      statement.summary.loan_corrections?.net_correction_effect
                    )
                  }}
                  RWF
                </div>
                <div class="small text-muted mt-1">
                  {{
                    statement.summary.loan_corrections?.note ||
                    "Corrections are non-cash accounting adjustments."
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Penalties -->
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Penalties</strong>
          </div>

          <div class="card-body">
            <div class="summary-grid">
              <div class="summary-item">
                <div class="small text-muted">Created Amount</div>
                <div class="summary-value">
                  {{ fmt(statement.summary.penalties?.created_amount) }} RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Unpaid Amount</div>
                <div class="summary-value text-danger">
                  {{ fmt(statement.summary.penalties?.unpaid_amount) }} RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Paid Amount</div>
                <div class="summary-value text-success">
                  {{ fmt(statement.summary.penalties?.paid_amount) }} RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Waived Amount</div>
                <div class="summary-value">
                  {{ fmt(statement.summary.penalties?.waived_amount) }} RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Unpaid Count</div>
                <div class="summary-value">
                  {{ statement.summary.penalties?.unpaid_count ?? 0 }}
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Paid Count</div>
                <div class="summary-value">
                  {{ statement.summary.penalties?.paid_count ?? 0 }}
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Waived Count</div>
                <div class="summary-value">
                  {{ statement.summary.penalties?.waived_count ?? 0 }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Outstanding -->
      <div class="col-xl-6">
        <div class="card statement-card h-100">
          <div class="card-header bg-white">
            <strong>Outstanding Loans Now</strong>
          </div>

          <div class="card-body">
            <div class="summary-grid summary-grid--compact">
              <div class="summary-item">
                <div class="small text-muted">Outstanding Total</div>
                <div class="summary-value">
                  {{ fmt(statement.summary.outstanding_loans_now?.total) }} RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Outstanding Principal</div>
                <div class="summary-value">
                  {{ fmt(statement.summary.outstanding_loans_now?.principal) }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Outstanding Interest</div>
                <div class="summary-value">
                  {{ fmt(statement.summary.outstanding_loans_now?.interest) }}
                  RWF
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Active Loans</div>
                <div class="summary-value">
                  {{
                    statement.summary.outstanding_loans_now?.active_count ?? 0
                  }}
                </div>
              </div>

              <div class="summary-item">
                <div class="small text-muted">Defaulted Loans</div>
                <div class="summary-value">
                  {{
                    statement.summary.outstanding_loans_now?.defaulted_count ??
                    0
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Timeline -->
    <div class="card statement-card">
      <div
        class="card-header bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2"
      >
        <div>
          <strong>Transaction Timeline</strong>
          <div class="text-muted small">
            Showing {{ rows.length }} record(s)
          </div>
        </div>

        <div class="text-muted small">Page {{ page }} of {{ totalPages }}</div>
      </div>

      <div class="card-body p-0">
        <div class="statement-table-wrap">
          <table class="table statement-table align-middle mb-0">
            <thead>
              <tr>
                <th class="col-date">Date</th>
                <th class="col-type">Type</th>
                <th class="col-ref">Reference</th>
                <th class="col-amount text-end">Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(t, idx) in pagedRows"
                :key="idx"
                :class="{
                  'row-opening': isOpeningType(t.category || t.type),
                  'row-noncash': isNonCash(t),
                }"
              >
                <td class="text-muted">
                  {{ fmtDateTime(t.date || t.created_at) }}
                </td>

                <td>
                  <span class="type-pill" :class="typeClass(t)">
                    {{ humanType(t) }}
                  </span>

                  <div
                    v-if="
                      isNonCash(t) &&
                      !isOpeningType(t.category || t.type)
                    "
                    class="small text-muted mt-1"
                  >
                    Non-cash
                  </div>

                  <span
                    v-if="isOpeningType(t.category || t.type)"
                    class="badge text-bg-info mt-1"
                  >
                    Opening
                  </span>
                </td>

                <td>
                  <div class="fw-semibold text-dark ref-title">
                    {{ t.title || t.reason || "Transaction" }}
                  </div>

                  <div class="small text-muted ref-text">
                    {{ cleanReference(t.reference) || "—" }}
                  </div>

                  <div
                    v-if="
                      (isLoanRepayment(t) || isUpfrontInterest(t)) &&
                      (t.meta || t.repayment_meta)
                    "
                    class="small text-muted mt-1"
                  >
                    <span
                      v-if="
                        Number(
                          repaymentMeta(t).principal_component || 0
                        ) > 0
                      "
                    >
                      Principal:
                      {{ fmt(repaymentMeta(t).principal_component) }} RWF
                    </span>

                    <span
                      v-if="
                        Number(repaymentMeta(t).interest_component || 0) > 0
                      "
                    >
                      <span
                        v-if="
                          Number(
                            repaymentMeta(t).principal_component || 0
                          ) > 0
                        "
                      >
                        |
                      </span>
                      Interest:
                      {{ fmt(repaymentMeta(t).interest_component) }} RWF
                    </span>

                    <span
                      v-if="isUpfrontInterest(t)"
                      class="badge text-bg-warning ms-2"
                    >
                      Upfront
                    </span>

                    <span
                      v-else-if="
                        isLoanRepayment(t) &&
                        Number(
                          repaymentMeta(t).interest_component || 0
                        ) > 0
                      "
                      class="badge text-bg-info ms-2"
                    >
                      Installment interest
                    </span>
                  </div>

                  <div
                    v-if="isCorrection(t)"
                    class="small text-muted mt-1"
                  >
                    Correction amount:
                    <strong>{{ fmt(nonCashAmount(t)) }} RWF</strong>
                  </div>
                </td>

                <td class="text-end">
                  <span
                    v-if="isOpeningType(t.category || t.type)"
                    class="amount-pill amount-pill--opening"
                  >
                    <i class="bi bi-wallet2 me-1"></i>
                    {{ openingSign(t) }}{{ fmt(absAmount(t)) }}
                    RWF
                  </span>

                  <span
                    v-else-if="isNonCash(t)"
                    class="amount-pill amount-pill--noncash"
                  >
                    {{ fmt(nonCashAmount(t)) }} RWF
                  </span>

                  <span
                    v-else-if="directionOf(t) === 'in'"
                    class="amount-pill amount-pill--in"
                  >
                    <i class="bi bi-arrow-down-circle me-1"></i>
                    +{{ fmt(absAmount(t)) }} RWF
                  </span>

                  <span v-else class="amount-pill amount-pill--out">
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
                  <i class="bi bi-hourglass-split me-2"></i>
                  Loading statement...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div
        class="card-footer bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2"
      >
        <div class="text-muted small">
          Tip: Upfront interest is non-cash information. Interest collected
          through installments appears within normal repayment entries.
        </div>

        <div class="d-flex gap-2 align-items-center">
          <button
            class="btn btn-outline-secondary btn-sm"
            @click="prevPage"
            :disabled="page <= 1 || loading"
          >
            <i class="bi bi-chevron-left"></i>
          </button>

          <span class="small text-muted">
            Page <strong>{{ page }}</strong> /
            <strong>{{ totalPages }}</strong>
          </span>

          <button
            class="btn btn-outline-secondary btn-sm"
            @click="nextPage"
            :disabled="page >= totalPages || loading"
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
  name: "MyStatementView",

  data() {
    return {
      me: getUser(),
      loading: false,
      error: "",

      financialYears: [],
      activeFinancialYearId: null,

      filters: {
        financial_year_rule_id: "",
        from: "",
        to: "",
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

    totalPages() {
      const n = Math.ceil((this.rows.length || 0) / this.perPage);
      return Math.max(n, 1);
    },

    pagedRows() {
      const start = (this.page - 1) * this.perPage;
      return this.rows.slice(start, start + this.perPage);
    },

    chips() {
      let inAmount = 0;
      let outAmount = 0;
      let nonCash = 0;

      for (const r of this.rows) {
        if (!r) continue;

        const amt = this.absAmount(r);

        if (this.isNonCash(r)) {
          nonCash += this.nonCashAmount(r);
          continue;
        }

        const dir = this.directionOf(r);

        if (dir === "in") inAmount += amt;
        else outAmount += amt;
      }

      return {
        in: inAmount,
        out: outAmount,
        net: inAmount - outAmount,
        non_cash: nonCash,
      };
    },
  },

  watch: {
    "filters.type"() {
      this.applyClientFilters();
    },

    "filters.q"() {
      this.applyClientFilters();
    },
  },

  methods: {
    fmt(n) {
      let value = Number(n || 0);

      if (Object.is(value, -0) || Math.abs(value) < 0.005) {
        value = 0;
      }

      return value.toLocaleString(undefined, {
        minimumFractionDigits: value % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      });
    },

    fmtDateTime(dt) {
      if (!dt) return "—";

      const s = String(dt);

      return s.includes("T")
        ? s.replace("T", " ").slice(0, 19)
        : s.slice(0, 19);
    },

    cleanReference(reference) {
      if (!reference) return "";
      return String(reference).replace(" - ", " — ");
    },

    repaymentMeta(t) {
      return t?.meta || t?.repayment_meta || {};
    },

    absAmount(t) {
      const displayAmount = Number(t?.display_amount || 0);
      if (displayAmount > 0) return displayAmount;

      const amount = Number(t?.amount || 0);
      if (amount !== 0) return Math.abs(amount);

      const credit = Number(t?.credit || 0);
      const debit = Number(t?.debit || 0);

      if (credit > 0 && debit <= 0) return credit;
      if (debit > 0 && credit <= 0) return debit;

      const actualCredit = Number(t?.actual_credit || 0);
      const actualDebit = Number(t?.actual_debit || 0);

      if (actualCredit > 0 && actualDebit <= 0) return actualCredit;
      if (actualDebit > 0 && actualCredit <= 0) return actualDebit;

      return 0;
    },

    nonCashAmount(t) {
      return Number(
        t?.display_amount ||
          t?.correction_meta?.correction_amount ||
          t?.meta?.correction_amount ||
          t?.repayment_meta?.interest_component ||
          t?.meta?.interest_component ||
          t?.amount ||
          t?.actual_credit ||
          t?.actual_debit ||
          0
      );
    },

    openingSign(t) {
      const balance = Number(
        t?.balance ?? t?.amount ?? 0,
      );

      return balance < 0 ? "-" : "+";
    },

    directionOf(t) {
      if (t?.direction === "in" || t?.direction === "out") {
        return t.direction;
      }

      if (t?.direction === "non_cash") {
        return "non_cash";
      }

      const amount = Number(t?.amount ?? 0);
      if (amount < 0) return "out";
      if (amount > 0) return "in";

      const credit = Number(t?.credit ?? 0);
      const debit = Number(t?.debit ?? 0);

      if (credit > 0 && debit <= 0) return "in";
      if (debit > 0 && credit <= 0) return "out";

      return "out";
    },

    isOpeningType(category) {
      return ["opening_balance", "opening_savings", "opening_loan"].includes(
        category
      );
    },

    isLoanRepayment(t) {
      return (t?.category || t?.type) === "loan_repayment";
    },

    isNonCash(t) {
      return (
        t?.is_non_cash === true ||
        t?.direction === "non_cash" ||
        this.isUpfrontInterest(t) ||
        this.isCorrection(t) ||
        ["opening_loan"].includes(t?.category || t?.type)
      );
    },

    isUpfrontInterest(t) {
      const category = String(t?.category || "").toLowerCase();
      const type = String(t?.type || "").toLowerCase();
      const repaymentKind = String(
        t?.meta?.repayment_kind || t?.repayment_meta?.repayment_kind || ""
      ).toLowerCase();
      const title = String(t?.title || "").toLowerCase();
      const reference = String(t?.reference || "").toLowerCase();

      /*
       * A loan disbursement may mention "interest withheld" in the reference,
       * but it is still the net disbursement row.
       */
      if (type === "loan_disbursement") {
        return false;
      }

      return (
        category === "upfront_interest_deduction" ||
        type === "upfront_interest_deduction" ||
        type === "loan_interest_deducted" ||
        t?.meta?.is_upfront_interest === true ||
        t?.repayment_meta?.is_upfront_interest === true ||
        [
          "upfront_interest",
          "interest_upfront",
          "interest_deduction",
          "loan_interest_deducted",
        ].includes(repaymentKind) ||
        title.includes("upfront interest deducted") ||
        reference.includes("upfront interest deducted") ||
        reference.includes("loan interest deducted")
      );
    },

    isCorrection(t) {
      const cat = String(t?.category || "").toLowerCase();
      const type = String(t?.type || "").toLowerCase();

      return (
        cat === "loan_correction" ||
        type === "loan_correction_reversal" ||
        type === "loan_correction_opening" ||
        Number(t?.correction_meta?.correction_amount || 0) > 0 ||
        t?.meta?.is_correction === true
      );
    },

    humanType(t) {
      const cat = t?.category || t?.type || "";

      if (cat === "opening_balance") return "Opening Balance";
      if (cat === "opening_savings") return "Opening Savings";
      if (cat === "opening_loan") return "Migrated Opening Loan";
      if (cat === "contribution") return "Contribution";
      if (cat === "loan_disbursement") return "Loan Disbursement";
      if (cat === "loan_repayment") return "Loan Repayment";
      if (this.isUpfrontInterest(t))
        return "Upfront Interest Deducted";
      if (cat === "loan_correction") return "Loan Correction";
      if (cat === "loan_correction_reversal") return "Loan Correction Reversal";
      if (cat === "loan_correction_opening") return "Corrected Loan Opening";
      if (cat === "penalty_paid") return "Penalty Payment";
      if (cat === "penalty") return "Penalty Charge";
      if (cat === "profit") return "Profit";

      return cat ? String(cat).replaceAll("_", " ") : "Other";
    },

    typeClass(t) {
      const cat = t?.category || t?.type || "";

      if (this.isUpfrontInterest(t)) {
        return "type-pill--interest";
      }

      if (
        cat === "loan_correction" ||
        ["loan_correction_reversal", "loan_correction_opening"].includes(cat)
      ) {
        return "type-pill--correction";
      }

      if (cat === "loan_disbursement") return "type-pill--loan-out";
      if (cat === "loan_repayment") return "type-pill--loan-in";
      if (cat === "contribution") return "type-pill--contribution";
      if (cat === "penalty_paid") return "type-pill--penalty";
      if (cat === "profit") return "type-pill--profit";

      return "";
    },

    applyPreset(which) {
      const fy = this.selectedFinancialYear;

      if (!fy) {
        this.error = "Select a financial year.";
        return;
      }

      const fyStart = new Date(
        `${this.financialYearStart}T00:00:00`,
      );

      const fyEnd = new Date(
        `${this.financialYearEnd}T00:00:00`,
      );

      const now = new Date();

      const effectiveEnd =
        now < fyStart
          ? new Date(fyStart)
          : now > fyEnd
            ? new Date(fyEnd)
            : now;

      if (which === "month") {
        let start = new Date(
          effectiveEnd.getFullYear(),
          effectiveEnd.getMonth(),
          1,
        );

        if (start < fyStart) {
          start = new Date(fyStart);
        }

        this.filters.from = this.localDateKey(start);
        this.filters.to =
          this.localDateKey(effectiveEnd);
      } else if (which === "year") {
        this.filters.from = this.financialYearStart;
        this.filters.to = this.financialYearEnd;
      } else if (which === "30") {
        const start = new Date(effectiveEnd);
        start.setDate(start.getDate() - 29);

        if (start < fyStart) {
          start.setTime(fyStart.getTime());
        }

        this.filters.from = this.localDateKey(start);
        this.filters.to =
          this.localDateKey(effectiveEnd);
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

    clearSearch() {
      this.filters.q = "";
      this.applyClientFilters();
    },

    buildParams() {
      const p = {
        financial_year_rule_id:
          this.filters.financial_year_rule_id || null,
        from: this.filters.from || null,
        to: this.filters.to || null,
      };

      Object.keys(p).forEach((k) => {
        if (p[k] === null || p[k] === "") delete p[k];
      });

      return p;
    },

    fyStorageKey() {
      return "member_statement_financial_year";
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
        this.filters.financial_year_rule_id = "";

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

      this.filters.from = this.dateKey(
        fy.start_date,
      );

      this.filters.to = this.dateKey(
        fy.end_date,
      );
    },

    async onFinancialYearChanged() {
      localStorage.setItem(
        this.fyStorageKey(),
        String(
          this.filters.financial_year_rule_id || "",
        ),
      );

      this.applySelectedFinancialYearRange();
      this.page = 1;
      await this.load();
    },

    normalizeDateRange() {
      const fy = this.selectedFinancialYear;

      if (!fy) {
        this.error = "Select a financial year.";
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

    normalizeRows(payload) {
      this.statement = payload?.data || payload || {};

      const resolvedFilters =
        this.statement?.filters || {};

      if (resolvedFilters.financial_year_rule_id) {
        this.filters.financial_year_rule_id =
          Number(
            resolvedFilters.financial_year_rule_id,
          );
      }

      this.filters.from =
        resolvedFilters.from || this.filters.from;

      this.filters.to =
        resolvedFilters.to || this.filters.to;

      const timeline = Array.isArray(this.statement?.timeline)
        ? this.statement.timeline
        : [];

      this.rows = [...timeline];
    },

    applyClientFilters() {
      let filtered = Array.isArray(this.statement?.timeline)
        ? [...this.statement.timeline]
        : [];

      if (this.filters.type) {
        const ty = String(this.filters.type).toLowerCase();

        filtered = filtered.filter((r) => {
          const category = String(r?.category || "").toLowerCase();
          const type = String(r?.type || "").toLowerCase();

          if (ty === "loan_correction") {
            return this.isCorrection(r);
          }

          if (ty === "upfront_interest_deduction") {
            return this.isUpfrontInterest(r);
          }

          return category === ty || type === ty;
        });
      }

      if (this.filters.q) {
        const q = String(this.filters.q).toLowerCase();

        filtered = filtered.filter((r) => {
          const hay = `${r?.title || ""} ${r?.reference || ""} ${
            r?.reason || ""
          } ${r?.category || ""} ${r?.type || ""}`.toLowerCase();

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

      this.error = "";

      if (!this.normalizeDateRange()) {
        return;
      }

      this.loading = true;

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
        const errors = e?.response?.data?.errors;

        const firstError = errors
          ? Object.values(errors)?.[0]?.[0]
          : null;

        const message =
          firstError ||
          e?.response?.data?.message ||
          e?.message ||
          "Failed to load statement";

        this.error = String(message).includes(
          "outside the selected financial year",
        )
          ? "The requested period does not belong to the selected financial year. The date range has been reset."
          : message;

        if (
          String(message).includes(
            "outside the selected financial year",
          )
        ) {
          this.applySelectedFinancialYearRange();
        }
      } finally {
        this.loading = false;
      }
    },
  },

  async mounted() {
    await this.loadFinancialYears();

    if (this.filters.financial_year_rule_id) {
      await this.load();
    }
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
  background: linear-gradient(
    135deg,
    rgba(59, 130, 246, 0.14),
    rgba(16, 185, 129, 0.12)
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
  font-weight: 800;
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

.chip-noncash {
  border-color: rgba(109, 40, 217, 0.25);
  background: rgba(109, 40, 217, 0.08);
}

.form-control,
.form-select,
.input-group-text,
.btn {
  border-radius: 12px;
}

/* Table: no horizontal scroll */
.statement-table-wrap {
  max-height: 68vh;
  overflow-y: auto;
  overflow-x: hidden;
}

.statement-table {
  width: 100%;
  table-layout: fixed;
}

.col-date {
  width: 120px;
}

.col-type {
  width: 185px;
}

.col-ref {
  width: auto;
}

.col-amount {
  width: 170px;
}

.statement-table thead {
  background: rgba(59, 130, 246, 0.08);
}

.statement-table thead th {
  border-bottom: 0;
  color: #1e40af;
  font-weight: 700;
  padding: 14px 16px;
  white-space: nowrap;
}

.statement-table tbody td {
  padding: 14px 16px;
  border-bottom: 1px solid #eef2f7;
  vertical-align: middle;
}

.statement-table tbody tr:hover {
  background: rgba(15, 23, 42, 0.03);
}

.row-opening {
  background: rgba(14, 165, 233, 0.05);
}

.row-noncash {
  background: rgba(100, 116, 139, 0.035);
}

.ref-title,
.ref-text {
  max-width: 100%;
  overflow-wrap: anywhere;
}

.type-pill {
  max-width: 100%;
  white-space: normal;
  line-height: 1.15;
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
  padding: 8px 9px;
  border-radius: 12px;
  font-weight: 800;
  min-width: 0;
  max-width: 100%;
  text-align: center;
  white-space: nowrap;
  font-size: 0.84rem;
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

.amount-pill--noncash {
  background: #f8fafc;
  color: #475569;
  border: 1px dashed #cbd5e1;
}

@media (max-width: 991.98px) {
  .col-date {
    width: 105px;
  }

  .col-type {
    width: 145px;
  }

  .col-amount {
    width: 130px;
  }

  .statement-table {
    font-size: 0.86rem;
  }

  .amount-pill {
    font-size: 0.76rem;
    padding: 6px 7px;
  }

  .type-pill {
    font-size: 0.76rem;
    padding: 6px 8px;
  }
}

@media (max-width: 767.98px) {
  .statement-hero,
  .statement-card {
    border-radius: 18px;
  }

  .summary-grid,
  .summary-grid--compact {
    grid-template-columns: 1fr;
  }

  .amount-pill {
    width: 100%;
  }
}
</style>