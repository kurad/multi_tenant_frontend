<template>
  <div
    class="offcanvas offcanvas-end loan-disburse-drawer"
    tabindex="-1"
    :id="drawerId"
    :aria-labelledby="`${drawerId}Label`"
  >
    <div class="offcanvas-header border-bottom">
      <div>
        <h5 class="offcanvas-title fw-bold" :id="`${drawerId}Label`">
          Disburse Loan
        </h5>
        <div class="text-muted small">
          Enter amount and months. The system uses this group’s loan rules to
          calculate rate, interest, and due date.
        </div>
      </div>

      <button
        type="button"
        class="btn-close"
        data-bs-dismiss="offcanvas"
        :disabled="saving"
      ></button>
    </div>

    <div class="offcanvas-body">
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

      <!-- Member -->
      <div class="mb-3">
        <label class="form-label small text-muted mb-1">Member</label>

        <div class="border rounded-3 p-2 bg-light">
          <div class="fw-semibold">
            {{ selectedMember?.name || "No member selected" }}
          </div>
          <div class="small text-muted">
            {{ selectedMember?.phone || selectedMember?.email || "" }}
          </div>
        </div>
      </div>

      <!-- Main fields -->
      <div class="row g-2">
        <div class="col-6">
          <label class="form-label small text-muted mb-1">
            Loan amount / Principal
          </label>
          <input
            v-model.number="form.principal"
            type="number"
            min="1"
            step="1"
            class="form-control form-control-sm"
            placeholder="Example: 500000"
          />
        </div>

        <div class="col-6">
          <label class="form-label small text-muted mb-1">
            Number of months
          </label>
          <input
            v-model.number="form.duration_months"
            type="number"
            min="1"
            max="120"
            class="form-control form-control-sm"
            placeholder="Example: 12"
          />
          <div class="form-text">
            Default from group rules:
            {{ groupRules.loan_duration_months || 12 }} months.
          </div>
        </div>
      </div>

      <div class="row g-2 mt-2">
        <div class="col-6">
          <label class="form-label small text-muted mb-1">
            Repayment mode
          </label>
          <select
            v-model="form.repayment_mode"
            class="form-select form-select-sm"
          >
            <option value="installment">Installments</option>
            <option value="once">Once</option>
          </select>
          <div class="form-text">
            Group default:
            {{ groupRules.loan_default_repayment_mode || "once" }}.
          </div>
        </div>

        <div class="col-6">
          <label class="form-label small text-muted mb-1">
            Auto due date
          </label>
          <input
            :value="autoDueDate"
            type="date"
            class="form-control form-control-sm"
            readonly
          />
        </div>
      </div>

      <!-- Custom interest rate -->
      <div
        v-if="manualInterestAllowed"
        class="border rounded-3 p-3 mt-3"
      >
        <div class="form-check form-switch">
          <input
            id="useCustomInterestRate"
            v-model="form.use_custom_interest_rate"
            class="form-check-input"
            type="checkbox"
          />
          <label class="form-check-label fw-semibold" for="useCustomInterestRate">
            Use custom interest rate for this loan
          </label>
        </div>

        <div class="small text-muted mt-1">
          Leave this off to use the group rate automatically.
        </div>

        <div v-if="form.use_custom_interest_rate" class="row g-2 mt-2">
          <div class="col-6">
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

          <div class="col-6">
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

          <div class="col-12">
            <div class="form-text">
              The custom rate will be sent to the backend only when this option
              is enabled and the rate is greater than zero.
            </div>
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

      <!-- Auto calculation -->
      <div class="border rounded-3 p-3 bg-light mt-3 small">
        <div
          class="d-flex justify-content-between align-items-center gap-2 mb-2"
        >
          <div class="fw-semibold">Estimated calculation</div>
          <span
            class="badge border"
            :class="usingCustomInterest ? 'text-bg-warning' : 'text-bg-light'"
          >
            {{ usingCustomInterest ? "Custom rate" : "Group rules" }}
          </span>
        </div>

        <div class="d-flex justify-content-between mb-1">
          <span class="text-muted">Estimated rate</span>
          <strong>{{ displayRate }}%</strong>
        </div>

        <div class="d-flex justify-content-between mb-1">
          <span class="text-muted">Interest</span>
          <strong>{{ fmt(displayInterest) }} RWF</strong>
        </div>

        <div class="d-flex justify-content-between mb-1">
          <span class="text-muted">Net disbursed</span>
          <strong>{{ fmt(displayNetDisbursed) }} RWF</strong>
        </div>

        <div
          v-if="form.repayment_mode === 'installment'"
          class="d-flex justify-content-between mb-1"
        >
          <span class="text-muted">Monthly installment</span>
          <strong>{{ fmt(displayMonthlyInstallment) }} RWF</strong>
        </div>

        <div class="d-flex justify-content-between">
          <span class="text-muted">Interest handling</span>
          <strong>Once-off upfront</strong>
        </div>

        <div class="form-text mt-2">
          {{ rateHelpText }}
        </div>

        <div class="form-text mt-1">
          Final pricing is confirmed by the backend during preview and
          disbursement.
        </div>
      </div>

      <!-- Notes -->
      <div class="mt-3">
        <label class="form-label small text-muted mb-1"> Notes </label>
        <textarea
          v-model="form.rate_notes"
          class="form-control form-control-sm"
          rows="2"
          placeholder="Optional approval note..."
        ></textarea>
      </div>

      <!-- Preview button -->
      <div class="mt-3 d-flex gap-2">
        <button
          class="btn btn-outline-primary btn-sm"
          @click="previewLoan"
          :disabled="loadingPreview || loadingRules || !canPreview"
        >
          <span
            v-if="loadingPreview"
            class="spinner-border spinner-border-sm me-2"
          ></span>
          <i v-else class="bi bi-shield-check me-1"></i>
          Check Eligibility
        </button>

        <button
          class="btn btn-outline-secondary btn-sm"
          @click="resetForm"
          :disabled="loadingPreview || saving"
        >
          <i class="bi bi-arrow-counterclockwise me-1"></i>
          Reset
        </button>
      </div>

      <!-- Preview result -->
      <div v-if="preview" class="border rounded-3 p-3 mt-3 small">
        <div class="d-flex justify-content-between align-items-center">
          <div class="fw-semibold">Preview Result</div>
          <span
            class="badge"
            :class="previewAllowed ? 'text-bg-success' : 'text-bg-danger'"
          >
            {{ previewAllowed ? "Eligible" : "Not eligible" }}
          </span>
        </div>

        <div
          class="mt-2"
          :class="previewAllowed ? 'text-muted' : 'text-danger'"
        >
          {{ previewMessage }}
        </div>

        <div
          v-if="hasPreviewPricing"
          class="border rounded-3 p-2 bg-light mt-2"
        >
          <div class="fw-semibold mb-1">Backend pricing</div>

          <div class="row g-2">
            <div class="col-6">
              <div class="text-muted">Rate</div>
              <div class="fw-semibold">
                {{ Number(previewPricing.interest_rate || 0) }}%
              </div>
            </div>

            <div class="col-6">
              <div class="text-muted">Interest</div>
              <div class="fw-semibold">
                {{ fmt(previewPricing.interest || 0) }} RWF
              </div>
            </div>

            <div class="col-6">
              <div class="text-muted">Net disbursed</div>
              <div class="fw-semibold">
                {{ fmt(previewPricing.net_disbursed || 0) }} RWF
              </div>
            </div>

            <div class="col-6" v-if="form.repayment_mode === 'installment'">
              <div class="text-muted">Monthly installment</div>
              <div class="fw-semibold">
                {{ fmt(previewPricing.monthly_installment || 0) }} RWF
              </div>
            </div>
          </div>
        </div>

        <div class="row g-2 mt-2">
          <div class="col-6">
            <div class="text-muted">Savings base</div>
            <div class="fw-semibold">
              {{
                fmt(
                  previewEligibility.savings_base ||
                    previewTotals.savings_base ||
                    0,
                )
              }}
              RWF
            </div>
          </div>

          <div class="col-6">
            <div class="text-muted">Contribution months</div>
            <div class="fw-semibold">
              {{
                previewEligibility.months_contributed ||
                previewTotals.contribution_months ||
                0
              }}
            </div>
          </div>

          <div class="col-6">
            <div class="text-muted">Max allowed</div>
            <div class="fw-semibold">
              {{ fmt(previewEligibility.max_allowed || 0) }} RWF
            </div>
          </div>

          <div class="col-6">
            <div class="text-muted">Requested principal</div>
            <div class="fw-semibold">
              {{
                fmt(
                  previewEligibility.requested_principal || form.principal || 0,
                )
              }}
              RWF
            </div>
          </div>

          <div class="col-6">
            <div class="text-muted">Shortfall</div>
            <div
              class="fw-semibold"
              :class="requiresGuarantor ? 'text-danger' : ''"
            >
              {{ fmt(shortfall) }} RWF
            </div>
          </div>
        </div>

        <!-- Guarantors -->
        <div v-if="requiresGuarantor" class="mt-3">
          <div class="fw-semibold">Guarantors</div>
          <div class="text-muted">
            The loan exceeds the member limit. Guarantor pledges must cover the
            shortfall.
          </div>

          <div class="mt-2 d-flex flex-column gap-2">
            <div
              class="row g-2 align-items-end"
              v-for="(g, index) in guarantors"
              :key="index"
            >
              <div class="col-7">
                <label class="form-label small text-muted mb-1">
                  Guarantor
                </label>
                <select v-model="g.user_id" class="form-select form-select-sm">
                  <option value="">Select guarantor...</option>
                  <option
                    v-for="m in guarantorOptions"
                    :key="m.id"
                    :value="m.id"
                  >
                    {{ m.name }} — {{ m.phone || m.email || "#" + m.id }}
                  </option>
                </select>
              </div>

              <div class="col-4">
                <label class="form-label small text-muted mb-1"> Pledge </label>
                <input
                  v-model.number="g.amount"
                  type="number"
                  min="1"
                  class="form-control form-control-sm"
                />
              </div>

              <div class="col-1 text-end">
                <button
                  class="btn btn-outline-danger btn-sm"
                  @click="removeGuarantor(index)"
                  :disabled="guarantors.length <= 1"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </div>

          <div class="d-flex justify-content-between align-items-center mt-2">
            <button
              class="btn btn-outline-secondary btn-sm"
              @click="addGuarantor"
            >
              <i class="bi bi-plus-lg me-1"></i>Add guarantor
            </button>

            <div class="small">
              Pledged:
              <strong>{{ fmt(guarantorPledgedTotal) }}</strong> RWF / Needed:
              <strong>{{ fmt(shortfall) }}</strong> RWF
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      class="offcanvas-footer border-top p-3 bg-white d-flex justify-content-between gap-2"
    >
      <button
        class="btn btn-outline-secondary btn-sm"
        type="button"
        data-bs-dismiss="offcanvas"
        :disabled="saving"
      >
        Close
      </button>

      <button
        class="btn btn-primary btn-sm"
        @click="submitLoan"
        :disabled="saving || !canSubmit"
      >
        <span
          v-if="saving"
          class="spinner-border spinner-border-sm me-2"
        ></span>
        <i v-else class="bi bi-check2-circle me-1"></i>
        Disburse Loan
      </button>
    </div>
  </div>
</template>

<script>
import { loanService } from "@/services/loanService";
import { formatService } from "@/services/formatService";
import { uiService } from "@/services/uiService";
import { getGroupRules } from "@/services/groupRules";

export default {
  name: "LoanDisburseDrawer",

  props: {
    drawerId: {
      type: String,
      default: "disburseDrawer",
    },

    selectedMember: {
      type: Object,
      default: null,
    },

    members: {
      type: Array,
      default: () => [],
    },
  },

  emits: ["created"],

  data() {
    return {
      error: "",
      success: "",
      preview: null,
      loadingPreview: false,
      saving: false,

      loadingRules: false,
      rulesLoaded: false,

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

      guarantors: [{ user_id: "", amount: "" }],

      form: {
        principal: "",
        duration_months: 12,
        repayment_mode: "installment",
        use_custom_interest_rate: false,
        custom_interest_rate: "",
        rate_notes: "",
      },
    };
  },

  computed: {
    memberId() {
      return Number(this.selectedMember?.id || 0);
    },

    principal() {
      return Number(this.form.principal || 0);
    },

    durationMonths() {
      const months = Number(this.form.duration_months || 0);
      return Math.max(1, months);
    },

    autoRate() {
      return this.rateForDuration(this.durationMonths);
    },

    displayRate() {
      if (this.hasPreviewPricing) {
        return Number(this.previewPricing.interest_rate || 0);
      }

      return this.effectiveRate;
    },

    autoDueDate() {
      return this.addMonthsYmd(new Date(), this.durationMonths);
    },

    autoInterest() {
      if (this.principal <= 0 || this.effectiveRate <= 0) return 0;

      return Math.round(this.principal * (this.effectiveRate / 100) * 100) / 100;
    },

    displayInterest() {
      if (this.hasPreviewPricing) {
        return Number(this.previewPricing.interest || 0);
      }

      return this.autoInterest;
    },

    autoNetDisbursed() {
      return Math.max(
        0,
        Math.round((this.principal - this.autoInterest) * 100) / 100,
      );
    },

    displayNetDisbursed() {
      if (this.hasPreviewPricing) {
        return Number(this.previewPricing.net_disbursed || 0);
      }

      return this.autoNetDisbursed;
    },

    autoMonthlyInstallment() {
      if (this.form.repayment_mode !== "installment") return 0;
      if (this.principal <= 0 || this.durationMonths <= 0) return 0;

      return Math.round((this.principal / this.durationMonths) * 100) / 100;
    },

    displayMonthlyInstallment() {
      if (this.hasPreviewPricing) {
        return Number(this.previewPricing.monthly_installment || 0);
      }

      return this.autoMonthlyInstallment;
    },

    rateHelpText() {
      const r1 = Number(this.groupRules.loan_interest_rate_1_year || 0);
      const r2 = Number(this.groupRules.loan_interest_rate_2_years || 0);
      const r3 = Number(this.groupRules.loan_interest_rate_3_years || 0);
      const rd = Number(this.groupRules.loan_interest_default_rate || 0);

      return `Group rates: up to 12 months = ${r1}%, up to 24 months = ${r2}%, up to 36 months = ${r3}%, above 36 months = ${rd}%.`;
    },

    previewData() {
      return this.preview?.data || {};
    },

    previewEligibility() {
      return this.previewData?.eligibility || {};
    },

    previewTotals() {
      return this.previewData?.totals || {};
    },

    previewPricing() {
      return (
        this.previewData?.pricing ||
        this.preview?.pricing ||
        this.previewData?.loan?.pricing ||
        {}
      );
    },

    hasPreviewPricing() {
      return Object.keys(this.previewPricing || {}).length > 0;
    },

    previewAllowed() {
      if (!this.preview) return false;

      if (this.previewEligibility.blocked === true) return false;
      if (this.previewEligibility.blocked === false) return true;

      return !!this.preview.allowed;
    },

    previewMessage() {
      const reasons = this.previewEligibility.blocked_reasons || [];

      if (Array.isArray(reasons) && reasons.length) {
        return reasons.join(" ");
      }

      if (this.previewAllowed) {
        return "Member can receive this loan.";
      }

      return this.preview?.reason || "Member is not eligible.";
    },

    shortfall() {
      return Number(this.previewEligibility.shortfall || 0);
    },

    requiresGuarantor() {
      return this.shortfall > 0;
    },

    guarantorOptions() {
      return this.members.filter((m) => Number(m.id) !== this.memberId);
    },

    guarantorPledgedTotal() {
      return this.guarantors.reduce((sum, g) => sum + Number(g.amount || 0), 0);
    },

    canPreview() {
      if (!this.memberId) return false;
      if (this.principal <= 0) return false;
      if (this.durationMonths <= 0 || this.durationMonths > 120) return false;
      if (!this.autoDueDate) return false;

      if (
        this.manualInterestAllowed &&
        this.form.use_custom_interest_rate &&
        Number(this.form.custom_interest_rate || 0) <= 0
      ) {
        return false;
      }

      return true;
    },

    canSubmit() {
      if (!this.canPreview) return false;
      if (!this.previewAllowed) return false;

      if (
        this.requiresGuarantor &&
        this.guarantorPledgedTotal < this.shortfall
      ) {
        return false;
      }

      return true;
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
  },

  watch: {
    "form.principal"() {
      this.clearPreviewState();
    },

    "form.duration_months"() {
      this.clearPreviewState();
    },

    "form.repayment_mode"() {
      this.clearPreviewState();
    },

    "form.use_custom_interest_rate"() {
      this.clearPreviewState();

      if (!this.form.use_custom_interest_rate) {
        this.form.custom_interest_rate = "";
      }
    },

    "form.custom_interest_rate"() {
      this.clearPreviewState();
    },
  },

  mounted() {
    this.loadRules();
  },

  methods: {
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

        this.form.duration_months = Number(
          this.groupRules.loan_duration_months || 12,
        );
        this.form.repayment_mode =
          this.groupRules.loan_default_repayment_mode || "installment";

        this.rulesLoaded = true;
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          "Failed to load group loan rules. Defaults will be used.";
      } finally {
        this.loadingRules = false;
      }
    },

    open() {
      this.error = "";
      this.success = "";
      this.preview = null;

      if (!this.memberId) {
        this.error = "Please select a member first.";
        return;
      }

      if (!this.rulesLoaded) {
        this.loadRules();
      }

      uiService.showOffcanvas(this.drawerId);
    },

    close() {
      uiService.hideOffcanvas(this.drawerId);
    },

    clearPreviewState() {
      this.preview = null;
      this.success = "";
      this.error = "";
    },

    resetForm() {
      this.error = "";
      this.success = "";
      this.preview = null;
      this.saving = false;
      this.loadingPreview = false;
      this.guarantors = [{ user_id: "", amount: "" }];

      this.form = {
        principal: "",
        duration_months: Number(this.groupRules.loan_duration_months || 12),
        repayment_mode:
          this.groupRules.loan_default_repayment_mode || "installment",
        use_custom_interest_rate: false,
        custom_interest_rate: "",
        rate_notes: "",
      };
    },

    rateForDuration(months) {
      const duration = Number(months || 0);

      if (duration <= 0) return 0;
      if (duration <= 12)
        return Number(this.groupRules.loan_interest_rate_1_year || 0);
      if (duration <= 24)
        return Number(this.groupRules.loan_interest_rate_2_years || 0);
      if (duration <= 36)
        return Number(this.groupRules.loan_interest_rate_3_years || 0);

      return Number(this.groupRules.loan_interest_default_rate || 0);
    },

    addMonthsYmd(date, months) {
      const d = new Date(date);
      const day = d.getDate();

      d.setMonth(d.getMonth() + Number(months || 0));

      /*
       * Prevent JS date overflow issues.
       * Example: Jan 31 + 1 month may become Mar 3.
       */
      if (d.getDate() !== day) {
        d.setDate(0);
      }

      return formatService.ymd(d);
    },

    cleanGuarantors() {
      return this.guarantors
        .map((g) => ({
          user_id: Number(g.user_id || 0),
          amount: Number(g.amount || 0),
        }))
        .filter((g) => g.user_id > 0 && g.amount > 0);
    },

    addGuarantor() {
      this.guarantors.push({ user_id: "", amount: "" });
    },

    removeGuarantor(index) {
      if (this.guarantors.length <= 1) return;
      this.guarantors.splice(index, 1);
    },

    payload() {
      const payload = {
        user_id: this.memberId,
        principal: this.principal,
        due_date: this.autoDueDate,

        repayment_mode: this.form.repayment_mode,
        duration_months: this.durationMonths,

        rate_notes: String(this.form.rate_notes || "").trim() || null,

        guarantors: this.cleanGuarantors(),
      };

      if (this.usingCustomInterest) {
        payload.interest_rate = Number(this.form.custom_interest_rate || 0);
        payload.interest_basis = "per_term";
        payload.interest_term_months = this.durationMonths;
      }

      return payload;
    },

    async previewLoan() {
      this.error = "";
      this.success = "";
      this.preview = null;

      if (!this.canPreview) {
        this.error = "Please enter a valid amount and number of months.";
        return;
      }

      this.loadingPreview = true;

      try {
        this.preview = await loanService.disbursePreview(this.payload());
      } catch (e) {
        this.preview = {
          allowed: false,
          reason:
            e?.response?.data?.message ||
            Object.values(e?.response?.data?.errors || {})?.flat()?.[0] ||
            "Failed to load preview.",
          data: {},
        };
      } finally {
        this.loadingPreview = false;
      }
    },

    async submitLoan() {
      this.error = "";
      this.success = "";

      if (!this.canSubmit) {
        this.error = this.requiresGuarantor
          ? "Guarantor pledges must cover the shortfall."
          : "Please check eligibility before disbursing.";
        return;
      }

      this.saving = true;

      try {
        const result = await loanService.disburse(this.payload());

        this.success = result?.message || "Loan disbursed successfully.";
        this.$emit("created", result);

        setTimeout(() => {
          this.close();
          this.resetForm();
        }, 500);
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          Object.values(e?.response?.data?.errors || {})?.flat()?.[0] ||
          "Failed to disburse loan.";
      } finally {
        this.saving = false;
      }
    },

    fmt(value) {
      return formatService.money(value);
    },
  },
};
</script>

<style scoped>
.loan-disburse-drawer {
  width: min(540px, 100vw);
}

.offcanvas-footer {
  font-size: 0.85rem;
}

.form-control,
.form-select,
.btn {
  border-radius: 0.65rem;
}
</style>
