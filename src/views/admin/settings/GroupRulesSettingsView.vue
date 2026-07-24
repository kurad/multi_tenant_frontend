<template>
  <div class="container-fluid py-4">
    <!-- PAGE HEADER -->
    <div
      class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4"
    >
      <div>
        <h3 class="mb-1">Group Rules Settings</h3>

        <div class="text-muted">
          Configure contribution rules, loan limits, interest, penalties,
          top-up rules, profit sharing, and year-end distribution.
        </div>
      </div>

      <button
        class="btn btn-primary"
        type="button"
        :disabled="saving || loading"
        @click="saveRules"
      >
        <span
          v-if="saving"
          class="spinner-border spinner-border-sm me-2"
        ></span>

        <i v-else class="bi bi-check-circle me-2"></i>

        Save Changes
      </button>
    </div>

    <!-- LOADING -->
    <div v-if="loading" class="card border-0 shadow-sm">
      <div class="card-body text-center py-5">
        <div class="spinner-border"></div>

        <div class="mt-3 text-muted">
          Loading group rules...
        </div>
      </div>
    </div>

    <template v-else>
      <!-- ALERTS -->
      <div
        v-if="success"
        class="alert alert-success alert-dismissible fade show"
      >
        {{ success }}

        <button
          type="button"
          class="btn-close"
          @click="success = ''"
        ></button>
      </div>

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

      <!-- TABS -->
      <ul class="nav nav-tabs flex-nowrap overflow-auto mb-3">
        <li class="nav-item">
          <button
            type="button"
            class="nav-link"
            :class="{ active: activeTab === 'contributions' }"
            @click="activeTab = 'contributions'"
          >
            <i class="bi bi-piggy-bank me-1"></i>
            Contributions
          </button>
        </li>

        <li class="nav-item">
          <button
            type="button"
            class="nav-link"
            :class="{ active: activeTab === 'loans' }"
            @click="activeTab = 'loans'"
          >
            <i class="bi bi-cash-stack me-1"></i>
            Loans
          </button>
        </li>

        <li class="nav-item">
          <button
            type="button"
            class="nav-link"
            :class="{ active: activeTab === 'penalties' }"
            @click="activeTab = 'penalties'"
          >
            <i class="bi bi-exclamation-triangle me-1"></i>
            Penalties
          </button>
        </li>

        <li class="nav-item">
          <button
            type="button"
            class="nav-link"
            :class="{ active: activeTab === 'profit' }"
            @click="activeTab = 'profit'"
          >
            <i class="bi bi-graph-up-arrow me-1"></i>
            Profit & Year-End
          </button>
        </li>
      </ul>

      <form @submit.prevent="saveRules">
        <!-- ========================================================= -->
        <!-- CONTRIBUTIONS -->
        <!-- ========================================================= -->
        <div
          v-show="activeTab === 'contributions'"
          class="card border-0 shadow-sm"
        >
          <div class="card-header bg-white">
            <h5 class="mb-0">Contribution Rules</h5>
          </div>

          <div class="card-body">
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label">
                  Contribution Type
                </label>

                <select
                  v-model="form.contribution_type"
                  class="form-select"
                >
                  <option value="flexible">
                    Flexible
                  </option>

                  <option value="fixed">
                    Fixed
                  </option>
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Fixed Contribution Amount
                </label>

                <input
                  v-model.number="form.contribution_amount"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                  :disabled="form.contribution_type !== 'fixed'"
                />

                <div class="form-text">
                  Used only when contribution type is fixed.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Minimum Contribution Amount
                </label>

                <input
                  v-model.number="form.contribution_min_amount"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Contribution Frequency
                </label>

                <select
                  v-model="form.contribution_frequency"
                  class="form-select"
                >
                  <option value="monthly">
                    Monthly
                  </option>

                  <option value="weekly">
                    Weekly
                  </option>
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Default Contribution Due Day
                </label>

                <input
                  v-model.number="form.default_contribution_due_day"
                  type="number"
                  min="1"
                  max="31"
                  class="form-control"
                />

                <div class="form-text">
                  Financial-year rules may override this default.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Underpay Policy
                </label>

                <select
                  v-model="form.underpay_policy"
                  class="form-select"
                >
                  <option value="none">
                    None
                  </option>

                  <option value="warn">
                    Warn
                  </option>

                  <option value="penalize">
                    Penalize
                  </option>

                  <option value="carry_forward">
                    Carry Forward
                  </option>
                </select>
              </div>

              <div class="col-md-6">
                <div class="form-check form-switch">
                  <input
                    id="allow_overpay"
                    v-model="form.allow_overpay"
                    class="form-check-input"
                    type="checkbox"
                  />

                  <label
                    class="form-check-label"
                    for="allow_overpay"
                  >
                    Allow members to overpay contributions
                  </label>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-check form-switch">
                  <input
                    id="allow_underpay"
                    v-model="form.allow_underpay"
                    class="form-check-input"
                    type="checkbox"
                  />

                  <label
                    class="form-check-label"
                    for="allow_underpay"
                  >
                    Allow members to underpay contributions
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ========================================================= -->
        <!-- LOANS -->
        <!-- ========================================================= -->
        <div
          v-show="activeTab === 'loans'"
          class="card border-0 shadow-sm"
        >
          <div class="card-header bg-white">
            <h5 class="mb-0">Loan Rules</h5>
          </div>

          <div class="card-body">
            <!-- LOAN LIMIT -->
            <h6 class="section-title mb-3">
              Loan Eligibility and Limit
            </h6>

            <div class="row g-3 mb-4">
              <div class="col-md-4">
                <label class="form-label">
                  Loan Limit Type
                </label>

                <select
                  v-model="form.loan_limit_type"
                  class="form-select"
                  @change="handleLoanLimitTypeChange"
                >
                  <option value="multiple">
                    Multiple of Savings
                  </option>

                  <option value="equal">
                    Equal to Savings
                  </option>

                  <option value="fixed">
                    Fixed Amount
                  </option>
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  {{ loanLimitValueLabel }}
                </label>

                <input
                  v-model.number="form.loan_limit_value"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                  :disabled="form.loan_limit_type === 'equal'"
                />

                <div class="form-text">
                  <template
                    v-if="form.loan_limit_type === 'multiple'"
                  >
                    Use 0.50 for half, 1 for equal, or 3 for three
                    times the eligible savings.
                  </template>

                  <template
                    v-else-if="form.loan_limit_type === 'fixed'"
                  >
                    Enter the maximum fixed loan amount.
                  </template>

                  <template v-else>
                    The loan limit equals the eligible savings.
                  </template>
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Eligibility Basis
                </label>

                <select
                  v-model="form.loan_eligibility_basis"
                  class="form-select"
                >
                  <option value="total_contributions">
                    Total Contributions
                  </option>

                  <option value="net_contributions">
                    Net Contributions
                  </option>
                </select>

                <div class="form-text">
                  Net contributions may exclude paid withdrawals.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Minimum Contribution Months
                </label>

                <input
                  v-model.number="form.min_contribution_months"
                  type="number"
                  min="0"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Default Repayment Mode
                </label>

                <select
                  v-model="form.loan_default_repayment_mode"
                  class="form-select"
                >
                  <option value="once">
                    Once
                  </option>

                  <option value="installment">
                    Installment
                  </option>
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Default Loan Duration
                </label>

                <div class="input-group">
                  <input
                    v-model.number="form.loan_duration_months"
                    type="number"
                    min="1"
                    max="120"
                    class="form-control"
                  />

                  <span class="input-group-text">
                    Months
                  </span>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-check form-switch">
                  <input
                    id="allow_multiple_active_loans"
                    v-model="form.allow_multiple_active_loans"
                    class="form-check-input"
                    type="checkbox"
                  />

                  <label
                    class="form-check-label"
                    for="allow_multiple_active_loans"
                  >
                    Allow multiple active loans
                  </label>
                </div>
              </div>
            </div>

            <hr />

            <!-- INTEREST -->
            <h6 class="section-title mb-3">
              Loan Interest
            </h6>

            <div class="row g-3 mb-4">
              <div class="col-md-4">
                <label class="form-label">
                  Interest Policy
                </label>

                <select
                  v-model="form.loan_interest_policy"
                  class="form-select"
                >
                  <option value="duration_based">
                    Duration Based
                  </option>

                  <option value="manual">
                    Manual
                  </option>
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Interest Collection Mode
                </label>

                <select
                  v-model="form.loan_interest_collection_mode"
                  class="form-select"
                >
                  <option value="upfront">
                    Deduct Upfront
                  </option>

                  <option value="installment">
                    Collect With Installments
                  </option>
                </select>

                <div class="form-text">
                  Upfront deducts interest before disbursement.
                  Installment adds interest to the repayment schedule.
                </div>
              </div>

              <div class="col-md-4">
                <div class="form-check form-switch mt-md-4 pt-md-2">
                  <input
                    id="loan_allow_manual_interest_rate"
                    v-model="form.loan_allow_manual_interest_rate"
                    class="form-check-input"
                    type="checkbox"
                  />

                  <label
                    class="form-check-label"
                    for="loan_allow_manual_interest_rate"
                  >
                    Allow manual interest rate
                  </label>
                </div>
              </div>

              <div class="col-md-3">
                <label class="form-label">
                  Default Rate (%)
                </label>

                <input
                  v-model.number="form.loan_interest_default_rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-3">
                <label class="form-label">
                  1 Year Rate (%)
                </label>

                <input
                  v-model.number="form.loan_interest_rate_1_year"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-3">
                <label class="form-label">
                  2 Years Rate (%)
                </label>

                <input
                  v-model.number="form.loan_interest_rate_2_years"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-3">
                <label class="form-label">
                  3 Years Rate (%)
                </label>

                <input
                  v-model.number="form.loan_interest_rate_3_years"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  class="form-control"
                />
              </div>
            </div>

            <hr />

            <!-- TOP-UP -->
            <h6 class="section-title mb-3">
              Loan Top-Up
            </h6>

            <div class="row g-3">
              <div class="col-md-4">
                <div class="form-check form-switch mt-2">
                  <input
                    id="allow_loan_top_up"
                    v-model="form.allow_loan_top_up"
                    class="form-check-input"
                    type="checkbox"
                  />

                  <label
                    class="form-check-label"
                    for="allow_loan_top_up"
                  >
                    Allow loan top-up
                  </label>
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Minimum Installments Before Top-Up
                </label>

                <input
                  v-model.number="form.min_installments_before_top_up"
                  type="number"
                  min="0"
                  class="form-control"
                  :disabled="!form.allow_loan_top_up"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Minimum Repaid Ratio
                </label>

                <input
                  v-model.number="form.top_up_min_repaid_ratio"
                  type="number"
                  min="0"
                  max="1"
                  step="0.000001"
                  class="form-control"
                  :disabled="!form.allow_loan_top_up"
                />

                <div class="form-text">
                  Example: 0.666667 means two-thirds.
                </div>
              </div>

              <div class="col-md-4">
                <div class="form-check form-switch">
                  <input
                    id="allow_top_up_exceptions"
                    v-model="form.allow_top_up_exceptions"
                    class="form-check-input"
                    type="checkbox"
                    :disabled="!form.allow_loan_top_up"
                  />

                  <label
                    class="form-check-label"
                    for="allow_top_up_exceptions"
                  >
                    Allow top-up exceptions
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ========================================================= -->
        <!-- PENALTIES -->
        <!-- ========================================================= -->
        <div
          v-show="activeTab === 'penalties'"
          class="card border-0 shadow-sm"
        >
          <div class="card-header bg-white">
            <h5 class="mb-0">Penalty Rules</h5>
          </div>

          <div class="card-body">
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label">
                  Late Contribution Penalty
                </label>

                <input
                  v-model.number="form.late_contribution_penalty"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Missed Contribution Penalty
                </label>

                <input
                  v-model.number="form.missed_contribution_penalty"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Late Loan Penalty
                </label>

                <input
                  v-model.number="form.late_loan_penalty"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Late Loan Penalty Percent (%)
                </label>

                <input
                  v-model.number="form.late_loan_penalty_percent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Installment Penalty Type
                </label>

                <select
                  v-model="form.loan_installment_penalty_type"
                  class="form-select"
                >
                  <option value="fixed">
                    Fixed Amount
                  </option>

                  <option value="percent_of_installment">
                    Percent of Installment
                  </option>
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Installment Penalty Value
                </label>

                <input
                  v-model.number="form.loan_installment_penalty_value"
                  type="number"
                  min="0"
                  :max="
                    form.loan_installment_penalty_type ===
                    'percent_of_installment'
                      ? 100
                      : null
                  "
                  step="0.01"
                  class="form-control"
                />

                <div class="form-text">
                  <template
                    v-if="
                      form.loan_installment_penalty_type ===
                      'percent_of_installment'
                    "
                  >
                    Enter a percentage between 0 and 100.
                  </template>

                  <template v-else>
                    Enter the fixed penalty amount.
                  </template>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ========================================================= -->
        <!-- PROFIT AND YEAR-END -->
        <!-- ========================================================= -->
        <div
          v-show="activeTab === 'profit'"
          class="card border-0 shadow-sm"
        >
          <div class="card-header bg-white">
            <h5 class="mb-0">
              Profit Sharing, Year-End Distribution & Cycle
            </h5>
          </div>

          <div class="card-body">
            <!-- PROFIT -->
            <h6 class="section-title mb-3">
              Profit Allocation
            </h6>

            <div class="row g-3 mb-4">
              <div class="col-md-4">
                <label class="form-label">
                  Profit Share Method
                </label>

                <select
                  v-model="form.profit_share_method"
                  class="form-select"
                >
                  <option value="savings_ratio">
                    Based on Savings Ratio
                  </option>

                  <option value="equal">
                    Equal Distribution
                  </option>
                </select>

                <div class="form-text">
                  Determines how profit is allocated among members.
                </div>
              </div>
            </div>

            <hr />

            <!-- YEAR-END DISTRIBUTION -->
            <h6 class="section-title mb-3">
              Year-End Distribution
            </h6>

            <div class="row g-3 mb-4">
              <div class="col-md-4">
                <label class="form-label">
                  Distribution Percentage (%)
                </label>

                <input
                  v-model.number="form.year_end_distribution_percent"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  class="form-control"
                />

                <div class="form-text">
                  Example: 90 distributes 90% and retains 10%.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Distribution Balance Basis
                </label>

                <select
                  v-model="form.distribution_balance_basis"
                  class="form-select"
                >
                  <option value="current_year_savings">
                    Current-Year Savings
                  </option>

                  <option value="opening_plus_current_savings">
                    Opening Balance + Current-Year Savings
                  </option>

                  <option value="closing_member_balance">
                    Closing Member Balance
                  </option>
                </select>

                <div class="form-text">
                  Select the balance used before applying the
                  distribution percentage.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Retained Balance Treatment
                </label>

                <select
                  v-model="form.retained_balance_treatment"
                  class="form-select"
                >
                  <option value="carry_to_next_year">
                    Carry to Next Year
                  </option>

                  <option value="group_reserve">
                    Transfer to Group Reserve
                  </option>

                  <option value="member_reserve">
                    Keep as Member Reserve
                  </option>
                </select>

                <div class="form-text">
                  Determines what happens to the undistributed
                  percentage.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Outstanding Loan at Closure
                </label>

                <select
                  v-model="form.outstanding_loan_at_closure"
                  class="form-select"
                >
                  <option value="carry_forward">
                    Carry Loan Forward
                  </option>

                  <option value="deduct_from_distribution">
                    Deduct from Distribution
                  </option>

                  <option value="block_distribution">
                    Block Distribution
                  </option>
                </select>

                <div class="form-text">
                  Determines how an active loan is handled when the
                  financial year is closed.
                </div>
              </div>

              <div class="col-md-8">
                <div class="form-check form-switch mt-md-4 pt-md-2">
                  <input
                    id="include_profit_in_distribution"
                    v-model="form.include_profit_in_distribution"
                    class="form-check-input"
                    type="checkbox"
                  />

                  <label
                    class="form-check-label"
                    for="include_profit_in_distribution"
                  >
                    Include allocated profit in year-end distribution
                  </label>
                </div>
              </div>
            </div>

            <!-- DISTRIBUTION SUMMARY -->
            <div class="alert alert-light border mb-4">
              <div class="d-flex align-items-start gap-2">
                <i class="bi bi-info-circle mt-1"></i>

                <div>
                  <div class="fw-semibold mb-1">
                    Current Distribution Summary
                  </div>

                  <div class="small text-muted">
                    Members receive
                    <strong>
                      {{ formattedDistributionPercent }}%
                    </strong>
                    of
                    <strong>
                      {{ distributionBasisLabel }}
                    </strong>.

                    <span v-if="form.include_profit_in_distribution">
                      Allocated profit is included.
                    </span>

                    <span v-else>
                      Allocated profit is excluded.
                    </span>

                    <span v-if="retainedPercentage > 0">
                      The remaining
                      <strong>
                        {{ formattedRetainedPercentage }}%
                      </strong>
                      will be treated as
                      <strong>
                        {{ retainedTreatmentLabel }}
                      </strong>.
                    </span>

                    <span v-else>
                      No balance remains after distribution.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <hr />

            <!-- CONTRIBUTION CYCLE -->
            <h6 class="section-title mb-3">
              Contribution Cycle
            </h6>

            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label">
                  Contribution Cycle Months
                </label>

                <input
                  v-model.number="form.contribution_cycle_months"
                  type="number"
                  min="1"
                  max="120"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">
                  Cycle Anchor Period
                </label>

                <input
                  v-model="form.cycle_anchor_period"
                  type="month"
                  class="form-control"
                />

                <div class="form-text">
                  Example: 2026-01
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- BOTTOM SAVE BUTTON -->
        <div class="d-flex justify-content-end mt-4">
          <button
            class="btn btn-primary"
            type="submit"
            :disabled="saving || loading"
          >
            <span
              v-if="saving"
              class="spinner-border spinner-border-sm me-2"
            ></span>

            <i v-else class="bi bi-check-circle me-2"></i>

            Save Changes
          </button>
        </div>
      </form>
    </template>
  </div>
</template>

<script>
import {
  getGroupRules,
  updateGroupRules,
} from "@/services/groupRules";

export default {
  name: "GroupRulesSettingsView",

  data() {
    return {
      loading: false,
      saving: false,
      error: "",
      success: "",
      activeTab: "contributions",

      form: {
        // Contribution rules
        contribution_type: "flexible",
        contribution_amount: null,
        contribution_min_amount: 0,
        contribution_frequency: "monthly",
        default_contribution_due_day: 25,
        allow_overpay: true,
        allow_underpay: true,
        underpay_policy: "warn",

        // Loan eligibility and limit
        loan_limit_type: "multiple",
        loan_limit_value: 3,
        allow_multiple_active_loans: false,
        min_contribution_months: 0,
        loan_default_repayment_mode: "once",
        loan_eligibility_basis: "total_contributions",
        loan_duration_months: 12,

        // Loan interest
        loan_interest_policy: "duration_based",
        loan_interest_collection_mode: "upfront",
        loan_allow_manual_interest_rate: false,
        loan_interest_rate_1_year: 5,
        loan_interest_rate_2_years: 6,
        loan_interest_rate_3_years: 9,
        loan_interest_default_rate: 9,

        // Penalties
        late_contribution_penalty: 0,
        missed_contribution_penalty: 0,
        late_loan_penalty: 0,
        late_loan_penalty_percent: 0,
        loan_installment_penalty_type:
          "percent_of_installment",
        loan_installment_penalty_value: 0,

        // Top-up
        allow_loan_top_up: true,
        min_installments_before_top_up: 3,
        top_up_min_repaid_ratio: 0.666667,
        allow_top_up_exceptions: true,

        // Profit
        profit_share_method: "savings_ratio",

        // Year-end distribution
        year_end_distribution_percent: 100,
        include_profit_in_distribution: true,
        distribution_balance_basis:
          "closing_member_balance",
        retained_balance_treatment:
          "carry_to_next_year",
        outstanding_loan_at_closure:
          "carry_forward",

        // Contribution cycle
        contribution_cycle_months: 12,
        cycle_anchor_period: "2026-01",
      },
    };
  },

  computed: {
    loanLimitValueLabel() {
      if (this.form.loan_limit_type === "fixed") {
        return "Maximum Loan Amount";
      }

      if (this.form.loan_limit_type === "equal") {
        return "Loan Limit";
      }

      return "Loan Limit Multiplier";
    },

    formattedDistributionPercent() {
      return this.toNumber(
        this.form.year_end_distribution_percent
      ).toFixed(2);
    },

    retainedPercentage() {
      const distributed = this.toNumber(
        this.form.year_end_distribution_percent
      );

      return Math.max(0, 100 - distributed);
    },

    formattedRetainedPercentage() {
      return this.retainedPercentage.toFixed(2);
    },

    distributionBasisLabel() {
      const labels = {
        current_year_savings:
          "current-year savings",

        opening_plus_current_savings:
          "opening balance plus current-year savings",

        closing_member_balance:
          "the closing member balance",
      };

      return (
        labels[this.form.distribution_balance_basis] ||
        "the configured balance"
      );
    },

    retainedTreatmentLabel() {
      const labels = {
        carry_to_next_year:
          "an opening balance for the next year",

        group_reserve:
          "a group reserve",

        member_reserve:
          "a member reserve",
      };

      return (
        labels[this.form.retained_balance_treatment] ||
        "the configured retained balance"
      );
    },
  },

  mounted() {
    this.loadRules();
  },

  methods: {
    async loadRules() {
      this.loading = true;
      this.error = "";
      this.success = "";

      try {
        const res = await getGroupRules();
        const data = res.data?.data || {};

        this.form = {
          ...this.form,
          ...data,

          contribution_amount:
            data.contribution_amount === null ||
            data.contribution_amount === undefined
              ? null
              : this.toNumber(
                  data.contribution_amount
                ),

          contribution_min_amount: this.toNumber(
            data.contribution_min_amount ?? 0
          ),

          default_contribution_due_day:
            this.toInteger(
              data.default_contribution_due_day ??
                data.contribution_due_day ??
                25
            ),

          loan_limit_value: this.toNumber(
            data.loan_limit_value ??
              data.loan_limit_multiplier ??
              3
          ),

          min_contribution_months:
            this.toInteger(
              data.min_contribution_months ?? 0
            ),

          loan_duration_months:
            this.toInteger(
              data.loan_duration_months ?? 12
            ),

          loan_interest_collection_mode:
            ["upfront", "installment"].includes(
              data.loan_interest_collection_mode
            )
              ? data.loan_interest_collection_mode
              : "upfront",

          loan_interest_rate_1_year:
            this.toNumber(
              data.loan_interest_rate_1_year ?? 0
            ),

          loan_interest_rate_2_years:
            this.toNumber(
              data.loan_interest_rate_2_years ?? 0
            ),

          loan_interest_rate_3_years:
            this.toNumber(
              data.loan_interest_rate_3_years ?? 0
            ),

          loan_interest_default_rate:
            this.toNumber(
              data.loan_interest_default_rate ?? 0
            ),

          late_contribution_penalty:
            this.toNumber(
              data.late_contribution_penalty ?? 0
            ),

          missed_contribution_penalty:
            this.toNumber(
              data.missed_contribution_penalty ?? 0
            ),

          late_loan_penalty:
            this.toNumber(
              data.late_loan_penalty ?? 0
            ),

          late_loan_penalty_percent:
            this.toNumber(
              data.late_loan_penalty_percent ?? 0
            ),

          loan_installment_penalty_value:
            this.toNumber(
              data.loan_installment_penalty_value ??
                0
            ),

          min_installments_before_top_up:
            this.toInteger(
              data.min_installments_before_top_up ??
                0
            ),

          top_up_min_repaid_ratio:
            this.toNumber(
              data.top_up_min_repaid_ratio ?? 0
            ),

          year_end_distribution_percent:
            this.toNumber(
              data.year_end_distribution_percent ??
                100
            ),

          distribution_balance_basis:
            data.distribution_balance_basis ||
            "closing_member_balance",

          retained_balance_treatment:
            data.retained_balance_treatment ||
            "carry_to_next_year",

          outstanding_loan_at_closure:
            data.outstanding_loan_at_closure ||
            "carry_forward",

          contribution_cycle_months:
            this.toInteger(
              data.contribution_cycle_months ?? 12
            ),

          cycle_anchor_period:
            data.cycle_anchor_period ||
            "2026-01",

          allow_overpay:
            this.toBoolean(
              data.allow_overpay,
              true
            ),

          allow_underpay:
            this.toBoolean(
              data.allow_underpay,
              true
            ),

          allow_multiple_active_loans:
            this.toBoolean(
              data.allow_multiple_active_loans,
              false
            ),

          loan_allow_manual_interest_rate:
            this.toBoolean(
              data.loan_allow_manual_interest_rate,
              false
            ),

          allow_loan_top_up:
            this.toBoolean(
              data.allow_loan_top_up,
              true
            ),

          allow_top_up_exceptions:
            this.toBoolean(
              data.allow_top_up_exceptions,
              true
            ),

          include_profit_in_distribution:
            this.toBoolean(
              data.include_profit_in_distribution,
              true
            ),
        };

        this.handleLoanLimitTypeChange();
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to load group rules.";
      } finally {
        this.loading = false;
      }
    },

    handleLoanLimitTypeChange() {
      if (this.form.loan_limit_type === "equal") {
        this.form.loan_limit_value = 1;
      }
    },

    buildPayload() {
      const loanLimitValue =
        this.form.loan_limit_type === "equal"
          ? 1
          : this.toNumber(
              this.form.loan_limit_value
            );

      const contributionDueDay =
        this.toInteger(
          this.form.default_contribution_due_day
        );

      return {
        // Contribution rules
        contribution_type:
          this.form.contribution_type,

        contribution_amount:
          this.form.contribution_type === "fixed"
            ? this.toNumberOrNull(
                this.form.contribution_amount
              )
            : null,

        contribution_min_amount:
          this.toNumber(
            this.form.contribution_min_amount
          ),

        contribution_frequency:
          this.form.contribution_frequency,

        // Keep both database columns synchronized.
        default_contribution_due_day:
          contributionDueDay,

        contribution_due_day:
          contributionDueDay,

        allow_overpay:
          !!this.form.allow_overpay,

        allow_underpay:
          !!this.form.allow_underpay,

        underpay_policy:
          this.form.underpay_policy,

        // Loan eligibility and limit
        loan_limit_type:
          this.form.loan_limit_type,

        loan_limit_value:
          loanLimitValue,

        // Legacy compatibility.
        loan_limit_multiplier:
          this.form.loan_limit_type === "multiple"
            ? loanLimitValue
            : 1,

        allow_multiple_active_loans:
          !!this.form.allow_multiple_active_loans,

        min_contribution_months:
          this.toInteger(
            this.form.min_contribution_months
          ),

        loan_default_repayment_mode:
          this.form.loan_default_repayment_mode,

        loan_eligibility_basis:
          this.form.loan_eligibility_basis,

        loan_duration_months:
          this.toInteger(
            this.form.loan_duration_months
          ),

        // Loan interest
        loan_interest_policy:
          this.form.loan_interest_policy,

        loan_interest_collection_mode:
          this.form.loan_interest_collection_mode,

        loan_allow_manual_interest_rate:
          !!this.form.loan_allow_manual_interest_rate,

        loan_interest_rate_1_year:
          this.toNumber(
            this.form.loan_interest_rate_1_year
          ),

        loan_interest_rate_2_years:
          this.toNumber(
            this.form.loan_interest_rate_2_years
          ),

        loan_interest_rate_3_years:
          this.toNumber(
            this.form.loan_interest_rate_3_years
          ),

        loan_interest_default_rate:
          this.toNumber(
            this.form.loan_interest_default_rate
          ),

        // Penalties
        late_contribution_penalty:
          this.toNumber(
            this.form.late_contribution_penalty
          ),

        missed_contribution_penalty:
          this.toNumber(
            this.form.missed_contribution_penalty
          ),

        late_loan_penalty:
          this.toNumber(
            this.form.late_loan_penalty
          ),

        late_loan_penalty_percent:
          this.toNumber(
            this.form.late_loan_penalty_percent
          ),

        loan_installment_penalty_type:
          this.form.loan_installment_penalty_type,

        loan_installment_penalty_value:
          this.toNumber(
            this.form.loan_installment_penalty_value
          ),

        // Top-up
        allow_loan_top_up:
          !!this.form.allow_loan_top_up,

        min_installments_before_top_up:
          this.toInteger(
            this.form.min_installments_before_top_up
          ),

        top_up_min_repaid_ratio:
          this.toNumber(
            this.form.top_up_min_repaid_ratio
          ),

        allow_top_up_exceptions:
          !!this.form.allow_top_up_exceptions,

        // Profit
        profit_share_method:
          this.form.profit_share_method,

        // Year-end distribution
        year_end_distribution_percent:
          this.toNumber(
            this.form.year_end_distribution_percent
          ),

        include_profit_in_distribution:
          !!this.form.include_profit_in_distribution,

        distribution_balance_basis:
          this.form.distribution_balance_basis,

        retained_balance_treatment:
          this.form.retained_balance_treatment,

        outstanding_loan_at_closure:
          this.form.outstanding_loan_at_closure,

        // Contribution cycle
        contribution_cycle_months:
          this.toInteger(
            this.form.contribution_cycle_months
          ),

        cycle_anchor_period:
          this.form.cycle_anchor_period,
      };
    },

    validateForm() {
      this.error = "";

      if (
        this.form.contribution_type === "fixed"
      ) {
        const amount = this.toNumber(
          this.form.contribution_amount
        );

        if (amount <= 0) {
          this.activeTab = "contributions";
          this.error =
            "Fixed contribution amount must be greater than 0.";

          return false;
        }
      }

      const minimumContribution =
        this.toNumber(
          this.form.contribution_min_amount
        );

      if (minimumContribution < 0) {
        this.activeTab = "contributions";
        this.error =
          "Minimum contribution amount cannot be negative.";

        return false;
      }

      const dueDay = this.toInteger(
        this.form.default_contribution_due_day
      );

      if (dueDay < 1 || dueDay > 31) {
        this.activeTab = "contributions";
        this.error =
          "Default contribution due day must be between 1 and 31.";

        return false;
      }

      if (
        this.form.loan_limit_type === "multiple" &&
        this.toNumber(
          this.form.loan_limit_value
        ) <= 0
      ) {
        this.activeTab = "loans";
        this.error =
          "Loan limit multiplier must be greater than 0.";

        return false;
      }

      if (
        this.form.loan_limit_type === "fixed" &&
        this.toNumber(
          this.form.loan_limit_value
        ) <= 0
      ) {
        this.activeTab = "loans";
        this.error =
          "Fixed maximum loan amount must be greater than 0.";

        return false;
      }

      if (
        this.toInteger(
          this.form.loan_duration_months
        ) < 1
      ) {
        this.activeTab = "loans";
        this.error =
          "Loan duration must be at least one month.";

        return false;
      }

      if (
        !["upfront", "installment"].includes(
          this.form.loan_interest_collection_mode
        )
      ) {
        this.activeTab = "loans";
        this.error =
          "Select a valid interest collection mode.";

        return false;
      }

      const interestRates = [
        this.form.loan_interest_default_rate,
        this.form.loan_interest_rate_1_year,
        this.form.loan_interest_rate_2_years,
        this.form.loan_interest_rate_3_years,
      ];

      if (
        interestRates.some((rate) => {
          const value = this.toNumber(rate);
          return value < 0 || value > 100;
        })
      ) {
        this.activeTab = "loans";
        this.error =
          "Loan interest rates must be between 0 and 100.";

        return false;
      }

      const topUpRatio = this.toNumber(
        this.form.top_up_min_repaid_ratio
      );

      if (topUpRatio < 0 || topUpRatio > 1) {
        this.activeTab = "loans";
        this.error =
          "Top-up minimum repaid ratio must be between 0 and 1.";

        return false;
      }

      if (
        this.form.loan_installment_penalty_type ===
          "percent_of_installment" &&
        (
          this.toNumber(
            this.form.loan_installment_penalty_value
          ) < 0 ||
          this.toNumber(
            this.form.loan_installment_penalty_value
          ) > 100
        )
      ) {
        this.activeTab = "penalties";
        this.error =
          "Installment penalty percentage must be between 0 and 100.";

        return false;
      }

      const distributionPercent =
        this.toNumber(
          this.form.year_end_distribution_percent
        );

      if (
        distributionPercent < 0 ||
        distributionPercent > 100
      ) {
        this.activeTab = "profit";
        this.error =
          "Year-end distribution percentage must be between 0 and 100.";

        return false;
      }

      if (
        ![
          "current_year_savings",
          "opening_plus_current_savings",
          "closing_member_balance",
        ].includes(
          this.form.distribution_balance_basis
        )
      ) {
        this.activeTab = "profit";
        this.error =
          "Select a valid distribution balance basis.";

        return false;
      }

      if (
        ![
          "carry_to_next_year",
          "group_reserve",
          "member_reserve",
        ].includes(
          this.form.retained_balance_treatment
        )
      ) {
        this.activeTab = "profit";
        this.error =
          "Select a valid retained balance treatment.";

        return false;
      }

      if (
        ![
          "carry_forward",
          "deduct_from_distribution",
          "block_distribution",
        ].includes(
          this.form.outstanding_loan_at_closure
        )
      ) {
        this.activeTab = "profit";
        this.error =
          "Select a valid outstanding-loan treatment.";

        return false;
      }

      if (
        this.toInteger(
          this.form.contribution_cycle_months
        ) < 1
      ) {
        this.activeTab = "profit";
        this.error =
          "Contribution cycle must be at least one month.";

        return false;
      }

      if (
        !/^\d{4}-\d{2}$/.test(
          this.form.cycle_anchor_period || ""
        )
      ) {
        this.activeTab = "profit";
        this.error =
          "Cycle anchor period must be in YYYY-MM format.";

        return false;
      }

      return true;
    },

    async saveRules() {
      this.error = "";
      this.success = "";

      if (!this.validateForm()) {
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        return;
      }

      this.saving = true;

      try {
        const payload = this.buildPayload();

        const res = await updateGroupRules(
          payload
        );

        const data =
          res.data?.data || payload;

        this.form = {
          ...this.form,
          ...data,

          loan_limit_value:
            this.toNumber(
              data.loan_limit_value ??
                payload.loan_limit_value
            ),

          year_end_distribution_percent:
            this.toNumber(
              data.year_end_distribution_percent ??
                payload.year_end_distribution_percent
            ),

          include_profit_in_distribution:
            this.toBoolean(
              data.include_profit_in_distribution,
              payload.include_profit_in_distribution
            ),
        };

        this.success =
          "Group rules updated successfully.";

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      } catch (error) {
        this.error =
          this.firstValidationError(
            error.response?.data?.errors
          ) ||
          error.response?.data?.message ||
          "Failed to update group rules.";

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      } finally {
        this.saving = false;
      }
    },

    toNumber(value) {
      const number = Number(value);

      return Number.isFinite(number)
        ? number
        : 0;
    },

    toInteger(value) {
      const number = parseInt(value, 10);

      return Number.isFinite(number)
        ? number
        : 0;
    },

    toNumberOrNull(value) {
      if (
        value === "" ||
        value === null ||
        value === undefined
      ) {
        return null;
      }

      return this.toNumber(value);
    },

    toBoolean(value, fallback = false) {
      if (
        value === null ||
        value === undefined
      ) {
        return fallback;
      }

      if (typeof value === "boolean") {
        return value;
      }

      if (typeof value === "number") {
        return value === 1;
      }

      if (typeof value === "string") {
        return [
          "1",
          "true",
          "yes",
          "on",
        ].includes(
          value.trim().toLowerCase()
        );
      }

      return Boolean(value);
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

      const error = errors[firstKey];

      return Array.isArray(error)
        ? error[0]
        : error;
    },
  },
};
</script>

<style scoped>
.nav-tabs {
  scrollbar-width: thin;
}

.nav-tabs .nav-link {
  color: #495057;
  font-weight: 600;
  white-space: nowrap;
  border-radius: 0.75rem 0.75rem 0 0;
}

.nav-tabs .nav-link.active {
  color: #0d6efd;
}

.card {
  border-radius: 1rem;
}

.card-header {
  border-bottom: 1px solid #eef0f3;
  border-radius: 1rem 1rem 0 0;
  padding: 1rem 1.25rem;
}

.card-body {
  padding: 1.25rem;
}

.form-label {
  font-weight: 600;
}

.form-check-label {
  font-weight: 500;
}

.section-title {
  color: #343a40;
  font-weight: 700;
}

.alert-light {
  background-color: #f8f9fa;
}

@media (max-width: 767.98px) {
  .card-body {
    padding: 1rem;
  }

  .nav-tabs .nav-link {
    padding-left: 0.85rem;
    padding-right: 0.85rem;
  }
}
</style>