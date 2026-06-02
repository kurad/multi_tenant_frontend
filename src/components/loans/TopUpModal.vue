<template>
  <div class="modal fade" id="topUpModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content modal-rounded">
        <div class="modal-header">
          <h5 class="modal-title">Top-Up (Refinance → New Loan)</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" />
        </div>

        <div class="modal-body" v-if="loan">
          <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>
          <div v-if="success" class="alert alert-success py-2">{{ success }}</div>

          <!-- Base loan summary -->
          <div class="mb-2">
            <div class="fw-semibold">
              Base Loan #{{ loan.id }} — {{ loan.user?.name || "—" }}
            </div>
            <div class="small text-muted">
              Outstanding:
              <strong>{{ fmt(outstandingOf(loan)) }}</strong>
              • Due:
              <strong>{{ niceDate(loan.due_date) || "—" }}</strong>
            </div>
          </div>

          <!-- Preview -->
          <div v-if="loadingPreview" class="small text-muted">
            <span class="spinner-border spinner-border-sm me-2"></span>
            Loading preview…
          </div>

          <div v-else-if="preview" class="border rounded-3 p-2 bg-light small">
            <div class="d-flex justify-content-between align-items-center">
              <div class="fw-semibold">Eligibility Preview</div>
              <span
                class="badge"
                :class="preview.allowed ? 'text-bg-success' : 'text-bg-danger'"
              >
                {{ preview.allowed ? "Eligible" : "Not eligible" }}
              </span>
            </div>

            <div
              class="mt-1"
              :class="preview.allowed ? 'text-muted' : 'text-danger'"
            >
              <span v-if="preview.allowed">Eligible for top-up refinance.</span>
              <span v-else>
                Not eligible: {{ preview.reason || "—" }}
              </span>
            </div>

            <div class="row g-2 mt-2">
              <div class="col-6">
                <div class="text-muted">Max new loan total allowed</div>
                <div class="fw-semibold">
                  {{ fmt(maxNewTotalAllowed) }} RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Base outstanding to clear</div>
                <div class="fw-semibold">
                  {{ fmt(baseOutstanding) }} RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Max cash-out</div>
                <div class="fw-semibold">
                  {{ fmt(maxCashOut) }} RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">New due date</div>
                <div class="fw-semibold">{{ dueDate || "—" }}</div>
              </div>

              <div class="col-6" v-if="Number(form.requested_total || 0) > 0">
                <div class="text-muted">Cash-out computed</div>
                <div class="fw-semibold">
                  {{ fmt(cashOut) }} RWF
                </div>
              </div>
            </div>
          </div>

          <!-- 2/3 repayment rule -->
          <div
            v-if="topUpRepaymentRule"
            class="border rounded-3 p-3 mt-3"
            :class="topUpRulePassed ? 'bg-success-subtle' : 'bg-warning-subtle'"
          >
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div class="fw-semibold">Top-up repayment rule</div>
                <div class="small text-muted">
                  Member must have repaid at least
                  <strong>{{ fmtPercent(topUpRequiredPercent) }}%</strong>
                  of the base loan.
                </div>
              </div>

              <span
                class="badge"
                :class="topUpRulePassed ? 'text-bg-success' : 'text-bg-warning'"
              >
                {{ topUpRulePassed ? "Passed" : "Exception required" }}
              </span>
            </div>

            <div class="row g-2 mt-2 small">
              <div class="col-6">
                <div class="text-muted">Required amount</div>
                <div class="fw-semibold">
                  {{ fmt(topUpRequiredAmount) }} RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Repaid so far</div>
                <div class="fw-semibold">
                  {{ fmt(topUpRepaidAmount) }} RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Required percent</div>
                <div class="fw-semibold">
                  {{ fmtPercent(topUpRequiredPercent) }}%
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Repaid percent</div>
                <div
                  class="fw-semibold"
                  :class="topUpRulePassed ? 'text-success' : 'text-danger'"
                >
                  {{ fmtPercent(topUpRepaidPercent) }}%
                </div>
              </div>
            </div>
          </div>

          <!-- Exception approval -->
          <div
            v-if="canRequestTopUpException"
            class="border rounded-3 p-3 mt-3 bg-light"
          >
            <div class="form-check">
              <input
                id="overrideTopUpRule"
                v-model="form.override_top_up_rule"
                class="form-check-input"
                type="checkbox"
              />

              <label class="form-check-label fw-semibold" for="overrideTopUpRule">
                Approve this top-up as an exception
              </label>
            </div>

            <div class="small text-muted mt-1">
              Use this only when the committee or admin approves a special case,
              even though the member has not repaid 2/3 of the base loan.
            </div>

            <div v-if="form.override_top_up_rule" class="mt-3">
              <label class="form-label small text-muted mb-1">
                Exception reason <span class="text-danger">*</span>
              </label>

              <textarea
                v-model.trim="form.override_reason"
                class="form-control form-control-sm"
                rows="3"
                placeholder="Example: Approved by committee due to emergency case."
              ></textarea>

              <div
                v-if="
                  String(form.override_reason || '').trim().length > 0 &&
                  String(form.override_reason || '').trim().length < 3
                "
                class="form-text text-danger"
              >
                Please provide a clear reason.
              </div>
            </div>
          </div>

          <!-- Form -->
          <div class="row g-2 mt-3">
            <div class="col-6">
              <label class="form-label small text-muted mb-1">
                New loan total (RWF)
              </label>
              <input
                v-model.number="form.requested_total"
                type="number"
                min="0"
                class="form-control form-control-sm"
                :max="maxNewTotalAllowed > 0 ? maxNewTotalAllowed : null"
              />

              <div class="small text-muted mt-1" v-if="preview">
                Must be &gt; outstanding
                (<strong>{{ fmt(baseOutstanding) }}</strong>) • Max:
                <strong>{{ fmt(maxNewTotalAllowed) }}</strong> RWF
              </div>

              <div
                class="small text-danger mt-1"
                v-if="
                  baseOutstanding > 0 &&
                  Number(form.requested_total || 0) > 0 &&
                  Number(form.requested_total || 0) <= baseOutstanding
                "
              >
                New loan total must be greater than outstanding.
              </div>

              <div
                class="small text-danger mt-1"
                v-if="
                  maxNewTotalAllowed > 0 &&
                  Number(form.requested_total || 0) > maxNewTotalAllowed
                "
              >
                New loan total exceeds allowed maximum.
              </div>
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1">
                Installments (months)
              </label>
              <input
                v-model.number="form.duration_months"
                type="number"
                min="1"
                max="36"
                class="form-control form-control-sm"
              />

              <div class="small text-muted mt-1">
                Due date will be: <strong>{{ dueDate || "—" }}</strong>
              </div>

              <div
                class="small text-danger mt-1"
                v-if="Number(form.duration_months || 0) > 36"
              >
                Maximum repayment period for top-up is 36 months.
              </div>
            </div>
          </div>

          <!-- Automatic interest -->
          <div class="border rounded-3 p-3 mt-3 bg-light">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div class="fw-semibold">Automatic interest rate</div>
                <div class="small text-muted">
                  The rate is based on the repayment period selected.
                </div>
              </div>

              <span class="badge text-bg-primary">
                {{ Number(form.interest_rate || 0) }}% per year
              </span>
            </div>

            <div class="row g-2 mt-2 small">
              <div class="col-6">
                <div class="text-muted">Repayment period</div>
                <div class="fw-semibold">
                  {{ Number(form.duration_months || 0) }} month(s)
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Rate category</div>
                <div class="fw-semibold">
                  {{ autoInterestYearLabel(form.duration_months) }}
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Interest basis</div>
                <div class="fw-semibold">Per year</div>
              </div>

              <div class="col-6">
                <div class="text-muted">Applied rate</div>
                <div class="fw-semibold">
                  {{ Number(form.interest_rate || 0) }}%
                </div>
              </div>
            </div>

            <div class="small text-muted mt-2">
              Rate rules: 1 year = 5%, 2 years = 6%, 3 years = 9%.
            </div>
          </div>

          <div class="mt-2">
            <label class="form-label small text-muted mb-1">
              Rate notes
            </label>
            <textarea
              v-model="form.rate_notes"
              class="form-control form-control-sm"
              rows="2"
              placeholder="Optional note. Automatic rate note will be added if left empty."
            />
          </div>

          <!-- Summary -->
          <div class="small text-muted mt-3">
            This creates a <strong>new loan</strong>
            (principal = <strong>New loan total</strong>).
            The system clears the base outstanding internally, and the member receives
            the difference as <strong>cash-out</strong>.
          </div>
        </div>

        <div class="modal-footer">
          <button
            class="btn btn-outline-secondary btn-sm"
            data-bs-dismiss="modal"
            :disabled="submitting"
          >
            Close
          </button>

          <button
            class="btn btn-success btn-sm"
            @click="submit"
            :disabled="submitting || !loan || !canSubmit"
          >
            <span
              v-if="submitting"
              class="spinner-border spinner-border-sm me-2"
            ></span>
            Create New Loan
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

export default {
  name: "TopUpModal",

  data() {
    return {
      loan: null,
      preview: null,
      loadingPreview: false,
      submitting: false,
      error: "",
      success: "",
      debounceT: null,

      form: {
        requested_total: "",
        duration_months: 12,

        interest_rate: 5,
        interest_basis: "per_year",
        interest_term_months: null,
        rate_notes: "",

        override_top_up_rule: false,
        override_reason: "",
      },
    };
  },

  computed: {
    baseOutstanding() {
      const v =
        this.preview?.data?.eligibility?.base_outstanding ??
        this.preview?.data?.loan?.outstanding_balance ??
        null;

      if (v == null) return Number(this.outstandingOf(this.loan) || 0);
      return Number(v || 0);
    },

    maxNewTotalAllowed() {
      return Number(this.preview?.data?.eligibility?.max_new_total_allowed ?? 0);
    },

    maxCashOut() {
      const maxTotal = this.maxNewTotalAllowed;
      const base = this.baseOutstanding;

      if (maxTotal <= 0 || base <= 0) return 0;

      return Math.max(0, Math.round((maxTotal - base) * 100) / 100);
    },

    cashOut() {
      const base = this.baseOutstanding;
      const total = Number(this.form.requested_total || 0);

      if (base <= 0 || total <= 0) return 0;

      return Math.max(0, Math.round((total - base) * 100) / 100);
    },

    dueDate() {
      const months = Math.max(1, Number(this.form.duration_months || 0));

      if (!months) return null;

      const d = new Date();
      d.setMonth(d.getMonth() + months);

      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");

      return `${y}-${m}-${day}`;
    },

    topUpRepaymentRule() {
      return (
        this.preview?.data?.eligibility?.top_up_repayment_rule ||
        this.preview?.eligibility?.top_up_repayment_rule ||
        null
      );
    },

    topUpRulePassed() {
      return !!this.topUpRepaymentRule?.passed;
    },

    canRequestTopUpException() {
      return !!this.topUpRepaymentRule && !this.topUpRulePassed;
    },

    topUpRequiredPercent() {
      return Number(this.topUpRepaymentRule?.required_percent || 66.67);
    },

    topUpRepaidPercent() {
      return Number(this.topUpRepaymentRule?.repaid_percent || 0);
    },

    topUpRequiredAmount() {
      return Number(this.topUpRepaymentRule?.required_amount || 0);
    },

    topUpRepaidAmount() {
      return Number(this.topUpRepaymentRule?.repaid_amount || 0);
    },

    canSubmit() {
      const total = Number(this.form.requested_total || 0);

      if (total <= 0) return false;

      const base = this.baseOutstanding;

      if (base > 0 && total <= base) return false;

      const maxTotal = this.maxNewTotalAllowed;

      if (maxTotal > 0 && total > maxTotal) return false;

      const months = Number(this.form.duration_months || 0);

      if (months <= 0) return false;
      if (months > 36) return false;

      const autoRate = this.autoInterestRateByDuration(months);

      if (autoRate <= 0) return false;

      /*
       * If preview is allowed, submit normally.
       * If preview is blocked only because of the 2/3 rule,
       * allow submit only when exception is checked and reason is provided.
       */
      if (this.preview?.allowed) {
        return true;
      }

      if (this.canRequestTopUpException) {
        if (!this.form.override_top_up_rule) return false;

        return String(this.form.override_reason || "").trim().length >= 3;
      }

      return false;
    },
  },

  watch: {
    "form.requested_total"() {
      this.debouncedPreview();
    },

    "form.duration_months"() {
      this.syncAutomaticInterest();
    },
  },

  methods: {
    fmt(n) {
      return formatService.money(n);
    },

    fmtPercent(n) {
      return Number(n || 0).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });
    },

    niceDate(dt) {
      return formatService.niceDate(dt);
    },

    outstandingOf(loan) {
      const o = Number(loan?.outstanding?.total ?? 0);

      if (o > 0) return o;

      if (loan?.outstanding_balance != null) {
        return Number(loan.outstanding_balance || 0);
      }

      return Number(loan?.total_payable ?? 0);
    },

    autoInterestRateByDuration(months) {
      const m = Math.max(1, Number(months || 1));
      const years = Math.ceil(m / 12);

      if (years <= 1) return 5;
      if (years === 2) return 6;

      return 9;
    },

    autoInterestYearLabel(months) {
      const m = Math.max(1, Number(months || 1));
      const years = Math.ceil(m / 12);

      if (years <= 1) return "1 year";
      if (years === 2) return "2 years";

      return "3 years";
    },

    syncAutomaticInterest() {
      const months = Number(this.form.duration_months || 1);

      this.form.interest_rate = this.autoInterestRateByDuration(months);
      this.form.interest_basis = "per_year";
      this.form.interest_term_months = null;
    },

    automaticRateNote() {
      return `Automatic rate based on repayment period: ${this.autoInterestYearLabel(
        this.form.duration_months
      )}.`;
    },

    debouncedPreview() {
      if (!this.loan?.id) return;

      if (this.debounceT) clearTimeout(this.debounceT);

      this.debounceT = setTimeout(() => {
        const requestedTotal = Number(this.form.requested_total || 0);

        this.fetchPreview({
          requested_total: requestedTotal > 0 ? requestedTotal : undefined,
        });
      }, 350);
    },

    async fetchPreview(params = {}) {
      this.loadingPreview = true;

      try {
        this.preview = await loanService.topUpPreview(this.loan.id, params);
      } catch (e) {
        this.preview = {
          allowed: false,
          reason: e?.response?.data?.message || "Failed to load preview.",
          data: null,
        };
      } finally {
        this.loadingPreview = false;
      }
    },

    async open(loan) {
      this.loan = loan;

      this.error = "";
      this.success = "";
      this.preview = null;

      this.form.requested_total = "";
      this.form.duration_months = Number(loan?.duration_months || 12);

      this.form.interest_basis = "per_year";
      this.form.interest_term_months = null;
      this.form.rate_notes = "";

      this.form.override_top_up_rule = false;
      this.form.override_reason = "";

      this.syncAutomaticInterest();

      await this.fetchPreview();

      uiService.showModal("topUpModal");
    },

    async submit() {
      this.error = "";
      this.success = "";

      if (!this.loan?.id) return;

      if (!this.canSubmit) {
        if (this.canRequestTopUpException && !this.form.override_top_up_rule) {
          this.error =
            "This member has not repaid 2/3 of the base loan. Approve as an exception or wait until the member qualifies.";
          return;
        }

        if (
          this.form.override_top_up_rule &&
          String(this.form.override_reason || "").trim().length < 3
        ) {
          this.error = "Exception reason is required.";
          return;
        }

        this.error = "Please fix the form values.";
        return;
      }

      this.syncAutomaticInterest();

      this.submitting = true;

      try {
        const customNote = String(this.form.rate_notes || "").trim();

        const res = await loanService.topUp(this.loan.id, {
          requested_total: Number(this.form.requested_total || 0),
          duration_months: Number(this.form.duration_months || 1),

          interest_rate: this.autoInterestRateByDuration(this.form.duration_months),
          interest_basis: "per_year",
          interest_term_months: null,
          rate_notes: customNote || this.automaticRateNote(),

          override_top_up_rule: !!this.form.override_top_up_rule,
          override_reason: this.form.override_top_up_rule
            ? String(this.form.override_reason || "").trim()
            : null,
        });

        this.success = res?.message || "Top-up refinance created.";
        this.$emit("created", res);

        uiService.hideModal("topUpModal");
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to create top-up refinance.";
      } finally {
        this.submitting = false;
      }
    },
  },
};
</script>

<style scoped>
.modal-rounded {
  border-radius: 16px;
}
</style>