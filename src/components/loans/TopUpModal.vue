<template>
  <div class="modal fade" :id="modalId" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-lg">
      <div class="modal-content modal-rounded">
        <div class="modal-header">
          <div>
            <h5 class="modal-title">Top-up Loan</h5>
            <div class="text-muted small" v-if="loan">
              Base Loan #{{ loan.id }} — {{ loan.user?.name || "—" }}
            </div>
          </div>
          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            :disabled="saving"
          ></button>
        </div>

        <div class="modal-body">
          <div v-if="error" class="alert alert-danger py-2">
            <i class="bi bi-exclamation-triangle me-1"></i>{{ error }}
          </div>

          <div v-if="success" class="alert alert-success py-2">
            <i class="bi bi-check-circle me-1"></i>{{ success }}
          </div>

          <div v-if="loadingRules" class="alert alert-light border py-2 small">
            <span class="spinner-border spinner-border-sm me-2"></span>
            Loading group loan rules...
          </div>

          <div v-if="loadingPreview" class="text-center text-muted py-4">
            <span class="spinner-border spinner-border-sm me-2"></span>
            Loading top-up preview…
          </div>

          <template v-else-if="loan">
            <!-- Base loan summary -->
            <div class="row g-2 mb-3">
              <div class="col-md-4">
                <div class="border rounded-3 p-3 bg-light h-100">
                  <div class="text-muted small">Base outstanding</div>
                  <div class="fw-bold text-danger fs-5">
                    {{ fmt(baseOutstanding) }} RWF
                  </div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="border rounded-3 p-3 bg-light h-100">
                  <div class="text-muted small">Max new total allowed</div>
                  <div class="fw-bold fs-5">
                    {{ fmt(maxNewTotalAllowed) }} RWF
                  </div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="border rounded-3 p-3 bg-light h-100">
                  <div class="text-muted small">Cash-out headroom</div>
                  <div class="fw-bold text-primary fs-5">
                    {{ fmt(cashOutHeadroom) }} RWF
                  </div>
                </div>
              </div>
            </div>

            <!-- Eligibility rule -->
            <div
              v-if="topUpRule"
              class="alert py-2 small"
              :class="topUpRule.passed ? 'alert-success' : 'alert-warning'"
            >
              <div class="fw-semibold">
                2/3 repayment rule:
                {{ topUpRule.passed ? "Passed" : "Not yet passed" }}
              </div>
              <div>
                Repaid:
                <strong>{{ fmt(topUpRule.repaid_amount || 0) }}</strong> RWF
                /
                Required:
                <strong>{{ fmt(topUpRule.required_amount || 0) }}</strong> RWF
                —
                {{ topUpRule.repaid_percent || 0 }}%
                of base loan repaid.
              </div>
            </div>

            <!-- Form -->
            <div class="border rounded-3 p-3">
              <div class="fw-semibold mb-2">New refinanced loan</div>

              <div class="row g-2">
                <div class="col-md-6">
                  <label class="form-label small text-muted mb-1">
                    New loan total / Requested total
                  </label>
                  <input
                    v-model.number="form.requested_total"
                    type="number"
                    min="1"
                    step="1"
                    class="form-control form-control-sm"
                    placeholder="Example: 1807500"
                  />
                  <div class="form-text">
                    Must be greater than base outstanding.
                  </div>
                </div>

                <div class="col-md-6">
                  <label class="form-label small text-muted mb-1">
                    Duration months
                  </label>
                  <input
                    v-model.number="form.duration_months"
                    type="number"
                    min="1"
                    max="120"
                    class="form-control form-control-sm"
                  />
                  <div class="form-text">
                    {{ rateHelpText }}
                  </div>
                </div>
              </div>

              <div class="row g-2 mt-2">
                <div class="col-md-6">
                  <label class="form-label small text-muted mb-1">
                    Default interest rate
                  </label>
                  <input
                    :value="autoRate"
                    type="number"
                    class="form-control form-control-sm"
                    readonly
                  />
                  <div class="form-text">
                    Calculated from this group’s rules.
                  </div>
                </div>

                <div class="col-md-6">
                  <label class="form-label small text-muted mb-1">
                    Interest basis
                  </label>
                  <input
                    value="Once-off upfront"
                    type="text"
                    class="form-control form-control-sm"
                    readonly
                  />
                  <div class="form-text">
                    Backend confirms the final rate during creation.
                  </div>
                </div>
              </div>

              <div
                v-if="manualInterestAllowed"
                class="border rounded-3 p-3 mt-3 bg-light"
              >
                <div class="form-check form-switch">
                  <input
                    id="topUpCustomInterest"
                    v-model="form.use_custom_interest_rate"
                    class="form-check-input"
                    type="checkbox"
                  />
                  <label
                    class="form-check-label fw-semibold"
                    for="topUpCustomInterest"
                  >
                    Use custom interest rate for this top-up
                  </label>
                </div>

                <div class="small text-muted mt-1">
                  Leave this off to use the group rate automatically.
                </div>

                <div v-if="form.use_custom_interest_rate" class="row g-2 mt-2">
                  <div class="col-md-6">
                    <label class="form-label small text-muted mb-1">
                      Custom interest rate (%)
                    </label>
                    <input
                      v-model.number="form.custom_interest_rate"
                      type="number"
                      min="0.01"
                      max="100"
                      step="0.01"
                      class="form-control form-control-sm"
                      placeholder="Example: 7.5"
                    />
                  </div>

                  <div class="col-md-6">
                    <label class="form-label small text-muted mb-1">
                      Default group rate
                    </label>
                    <input
                      :value="`${autoRate}%`"
                      type="text"
                      class="form-control form-control-sm"
                      readonly
                    />
                  </div>
                </div>
              </div>

              <div
                v-else
                class="alert alert-light border py-2 small mt-3 mb-0"
              >
                <i class="bi bi-info-circle me-1"></i>
                Manual interest override is disabled in this group’s rules.
              </div>

              <div class="mt-2">
                <label class="form-label small text-muted mb-1">
                  Rate notes
                </label>
                <textarea
                  v-model="form.rate_notes"
                  class="form-control form-control-sm"
                  rows="2"
                  placeholder="Optional note..."
                ></textarea>
              </div>
            </div>

            <!-- Local calculation -->
            <div class="border rounded-3 p-3 bg-light mt-3 small">
              <div class="fw-semibold mb-2">Calculation Preview</div>

              <div class="row g-2">
                <div class="col-md-4">
                  <div class="text-muted">New loan total</div>
                  <div class="fw-bold">
                    {{ fmt(requestedTotal) }} RWF
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="text-muted">Base outstanding to close</div>
                  <div class="fw-bold text-danger">
                    {{ fmt(baseOutstanding) }} RWF
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="text-muted">Gross cash-out before interest</div>
                  <div class="fw-bold text-primary">
                    {{ fmt(grossCashOut) }} RWF
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="text-muted">Once-off interest</div>
                  <div class="fw-bold text-warning">
                    {{ fmt(interestAmount) }} RWF
                  </div>
                  <div class="text-muted mini-note">
                    Rate used: {{ effectiveRate }}%
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="text-muted">Net cash given to member</div>
                  <div class="fw-bold text-success">
                    {{ fmt(netCashOut) }} RWF
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="text-muted">Monthly installment</div>
                  <div class="fw-bold">
                    {{ fmt(monthlyInstallment) }} RWF
                  </div>
                </div>
              </div>

              <div class="alert alert-info py-2 mt-3 mb-0">
                Interest is estimated once:
                <strong>{{ fmt(requestedTotal) }} × {{ effectiveRate }}%</strong>
                =
                <strong>{{ fmt(interestAmount) }} RWF</strong>.
                It is not multiplied by number of years. Backend group rules confirm the final pricing.
              </div>
            </div>

            <!-- Exception -->
            <div
              v-if="canRequestException"
              class="border rounded-3 p-3 mt-3"
            >
              <div class="form-check">
                <input
                  v-model="form.override_top_up_rule"
                  class="form-check-input"
                  type="checkbox"
                  id="overrideTopUpRule"
                />
                <label class="form-check-label fw-semibold" for="overrideTopUpRule">
                  Approve exception to 2/3 repayment rule
                </label>
              </div>

              <div class="small text-muted mt-1">
                Use only when finance/committee has approved this top-up even
                though the base loan has not reached the repayment threshold.
              </div>

              <textarea
                v-if="form.override_top_up_rule"
                v-model="form.override_reason"
                class="form-control form-control-sm mt-2"
                rows="2"
                placeholder="Explain why this exception is approved..."
              ></textarea>
            </div>

            <div
              v-if="validationMessage"
              class="alert alert-warning py-2 mt-3 small"
            >
              <i class="bi bi-exclamation-triangle me-1"></i>
              {{ validationMessage }}
            </div>
          </template>

          <div v-else class="text-muted text-center py-4">
            No base loan selected.
          </div>
        </div>

        <div class="modal-footer">
          <button
            class="btn btn-outline-secondary btn-sm"
            data-bs-dismiss="modal"
            :disabled="saving"
          >
            Close
          </button>

          <button
            class="btn btn-primary btn-sm"
            @click="submit"
            :disabled="saving || !canSubmit"
          >
            <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
            <i v-else class="bi bi-plus-square me-1"></i>
            Create Top-up
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { loanService } from "@/services/loanService";
import { formatService } from "@/services/formatService";
import { uiService } from "@/services/uiService";
import { getGroupRules } from "@/services/groupRules";

export default {
  name: "TopUpModal",

  props: {
    modalId: {
      type: String,
      default: "topUpModal",
    },
  },

  emits: ["created"],

  data() {
    return {
      loan: null,
      preview: null,
      loadingPreview: false,
      loadingRules: false,
      rulesLoaded: false,
      saving: false,
      error: "",
      success: "",

      groupRules: {
        loan_duration_months: 12,
        loan_default_repayment_mode: "installment",
        loan_interest_policy: "duration_based",
        loan_allow_manual_interest_rate: false,
        loan_interest_rate_1_year: 5,
        loan_interest_rate_2_years: 6,
        loan_interest_rate_3_years: 9,
        loan_interest_default_rate: 9,
      },

      form: {
        requested_total: "",
        duration_months: 12,
        use_custom_interest_rate: false,
        custom_interest_rate: "",
        rate_notes: "",
        override_top_up_rule: false,
        override_reason: "",
      },
    };
  },

  computed: {
    previewData() {
      return this.preview?.data || this.preview || {};
    },

    previewEligibility() {
      return this.previewData?.eligibility || {};
    },

    topUpRule() {
      return this.previewEligibility?.top_up_repayment_rule || null;
    },

    baseOutstanding() {
      return Number(
        this.previewEligibility?.base_outstanding ??
          this.previewData?.loan?.outstanding_balance ??
          this.loan?.outstanding_balance ??
          this.loan?.outstanding?.total ??
          0
      );
    },

    maxNewTotalAllowed() {
      return Number(
        this.previewEligibility?.max_new_total_allowed ??
          this.previewEligibility?.headroom ??
          0
      );
    },

    cashOutHeadroom() {
      return Number(
        this.previewEligibility?.cash_out_headroom ??
          Math.max(0, this.maxNewTotalAllowed - this.baseOutstanding)
      );
    },

    canRequestException() {
      return !!this.previewEligibility?.can_request_exception;
    },

    requestedTotal() {
      return Number(this.form.requested_total || 0);
    },

    durationMonths() {
      return Math.max(1, Number(this.form.duration_months || 1));
    },

    autoRate() {
      return this.rateForDuration(this.durationMonths);
    },

    manualInterestAllowed() {
      const value = this.groupRules.loan_allow_manual_interest_rate;

      return value === true || value === 1 || value === "1" || value === "true";
    },

    usingCustomInterest() {
      return (
        this.manualInterestAllowed &&
        this.form.use_custom_interest_rate &&
        Number(this.form.custom_interest_rate || 0) > 0
      );
    },

    effectiveRate() {
      if (this.usingCustomInterest) {
        return Number(this.form.custom_interest_rate || 0);
      }

      return this.autoRate;
    },

    rateHelpText() {
      const r1 = Number(this.groupRules.loan_interest_rate_1_year || 0);
      const r2 = Number(this.groupRules.loan_interest_rate_2_years || 0);
      const r3 = Number(this.groupRules.loan_interest_rate_3_years || 0);
      const rd = Number(this.groupRules.loan_interest_default_rate || 0);

      return `Group rates: up to 12 months = ${r1}%, up to 24 months = ${r2}%, up to 36 months = ${r3}%, above 36 months = ${rd}%.`;
    },

    interestAmount() {
      if (this.requestedTotal <= 0 || this.effectiveRate <= 0) return 0;
      return Math.round(this.requestedTotal * (this.effectiveRate / 100) * 100) / 100;
    },

    grossCashOut() {
      return Math.max(
        0,
        Math.round((this.requestedTotal - this.baseOutstanding) * 100) / 100
      );
    },

    netCashOut() {
      return Math.max(
        0,
        Math.round((this.grossCashOut - this.interestAmount) * 100) / 100
      );
    },

    monthlyInstallment() {
      if (this.requestedTotal <= 0) return 0;
      return Math.round((this.requestedTotal / this.durationMonths) * 100) / 100;
    },

    validationMessage() {
      if (!this.loan?.id) return "No base loan selected.";
      if (this.requestedTotal <= 0) return "Enter the new loan total.";
      if (this.requestedTotal <= this.baseOutstanding) {
        return "New loan total must be greater than the base outstanding balance.";
      }
      if (this.maxNewTotalAllowed > 0 && this.requestedTotal > this.maxNewTotalAllowed) {
        return "Requested total exceeds the maximum new total allowed.";
      }
      if (this.durationMonths <= 0 || this.durationMonths > 120) {
        return "Duration must be between 1 and 120 months.";
      }
      if (
        this.manualInterestAllowed &&
        this.form.use_custom_interest_rate &&
        Number(this.form.custom_interest_rate || 0) <= 0
      ) {
        return "Enter a valid custom interest rate.";
      }
      if (this.effectiveRate <= 0) {
        return "No interest rate is available for this duration.";
      }
      if (this.canRequestException && !this.topUpRule?.passed) {
        if (!this.form.override_top_up_rule) {
          return "This top-up does not pass the 2/3 repayment rule. Approve an exception or reduce/change the request.";
        }

        if (String(this.form.override_reason || "").trim().length < 3) {
          return "Exception reason is required.";
        }
      }

      return "";
    },

    canSubmit() {
      return !this.validationMessage && !this.saving;
    },
  },

  watch: {
    "form.requested_total"() {
      this.loadPreviewDebounced();
    },

    "form.duration_months"() {
      this.form.requested_total = this.form.requested_total;
    },

    "form.use_custom_interest_rate"() {
      if (!this.form.use_custom_interest_rate) {
        this.form.custom_interest_rate = "";
      }
    },
  },

  methods: {
    fmt(value) {
      return formatService.money(value);
    },

    async loadRules() {
      if (this.loadingRules) return;

      this.loadingRules = true;

      try {
        const res = await getGroupRules();
        const rules = res.data?.data || {};

        this.groupRules = {
          ...this.groupRules,
          ...rules,
          loan_duration_months: Number(
            rules.loan_duration_months ||
              this.groupRules.loan_duration_months ||
              12,
          ),
          loan_default_repayment_mode:
            rules.loan_default_repayment_mode ||
            this.groupRules.loan_default_repayment_mode ||
            "installment",
          loan_allow_manual_interest_rate:
            rules.loan_allow_manual_interest_rate ??
            this.groupRules.loan_allow_manual_interest_rate,
          loan_interest_rate_1_year: Number(
            rules.loan_interest_rate_1_year || 0,
          ),
          loan_interest_rate_2_years: Number(
            rules.loan_interest_rate_2_years || 0,
          ),
          loan_interest_rate_3_years: Number(
            rules.loan_interest_rate_3_years || 0,
          ),
          loan_interest_default_rate: Number(
            rules.loan_interest_default_rate || 0,
          ),
        };

        this.rulesLoaded = true;
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          "Failed to load group loan rules. Defaults will be used.";
      } finally {
        this.loadingRules = false;
      }
    },

    rateForDuration(months) {
      const m = Number(months || 0);

      if (m <= 0) return 0;
      if (m <= 12)
        return Number(this.groupRules.loan_interest_rate_1_year || 0);
      if (m <= 24)
        return Number(this.groupRules.loan_interest_rate_2_years || 0);
      if (m <= 36)
        return Number(this.groupRules.loan_interest_rate_3_years || 0);

      return Number(this.groupRules.loan_interest_default_rate || 0);
    },

    async open(loan) {
      await this.loadRules();

      this.loan = loan;
      this.error = "";
      this.success = "";
      this.preview = null;
      this.saving = false;

      this.form = {
        requested_total: "",
        duration_months:
          Number(loan?.duration_months || this.groupRules.loan_duration_months || 12) ||
          12,
        use_custom_interest_rate: false,
        custom_interest_rate: "",
        rate_notes: "",
        override_top_up_rule: false,
        override_reason: "",
      };

      uiService.showModal(this.modalId);

      await this.loadPreview();

      /*
       * Helpful default:
       * base outstanding + available cash-out headroom, but not below base outstanding.
       */
      if (this.maxNewTotalAllowed > this.baseOutstanding) {
        this.form.requested_total = this.maxNewTotalAllowed;
        await this.loadPreview();
      }
    },

    loadPreviewDebounced() {
      clearTimeout(this.previewTimer);

      this.previewTimer = setTimeout(() => {
        this.loadPreview();
      }, 350);
    },

    async loadPreview() {
      if (!this.loan?.id) return;

      this.loadingPreview = true;

      try {
        const params = {};

        if (this.requestedTotal > 0) {
          params.requested_total = this.requestedTotal;
        }

        params.duration_months = this.durationMonths;

        if (this.usingCustomInterest) {
          params.interest_rate = Number(this.form.custom_interest_rate || 0);
          params.interest_basis = "per_term";
          params.interest_term_months = this.durationMonths;
        }

        this.preview = await loanService.topUpPreview(this.loan.id, params);
        this.error = "";
      } catch (e) {
        this.preview =
          e?.response?.data || {
            allowed: false,
            reason: e?.response?.data?.message || "Failed to load top-up preview.",
            data: {},
          };

        this.error = this.preview?.message || this.preview?.reason || "";
      } finally {
        this.loadingPreview = false;
      }
    },

    payload() {
      const payload = {
        requested_total: this.requestedTotal,
        duration_months: this.durationMonths,

        rate_notes: String(this.form.rate_notes || "").trim() || null,

        override_top_up_rule: !!this.form.override_top_up_rule,
        override_reason: this.form.override_top_up_rule
          ? String(this.form.override_reason || "").trim()
          : null,
      };

      if (this.usingCustomInterest) {
        payload.interest_rate = Number(this.form.custom_interest_rate || 0);
        payload.interest_basis = "per_term";
        payload.interest_term_months = this.durationMonths;
      }

      return payload;
    },

    async submit() {
      this.error = "";
      this.success = "";

      if (!this.canSubmit) {
        this.error = this.validationMessage;
        return;
      }

      this.saving = true;

      try {
        const result = await loanService.topUp(this.loan.id, this.payload());

        this.success = result?.message || "Top-up created successfully.";
        this.$emit("created", result);

        setTimeout(() => {
          uiService.hideModal(this.modalId);
        }, 500);
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          Object.values(e?.response?.data?.errors || {})?.flat()?.[0] ||
          "Failed to create top-up.";
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.modal-rounded {
  border-radius: 1rem;
  overflow: hidden;
}

.form-control,
.form-select,
.btn {
  border-radius: 0.65rem;
}
</style>