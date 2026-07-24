<template>
  <div class="modal fade" :id="modalId" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-lg">
      <div class="modal-content modal-rounded">
        <div class="modal-header">
          <div>
            <h5 class="modal-title">Record Repayment</h5>
            <div class="text-muted small" v-if="loan">
              Loan #{{ loan.id }} — {{ loan.user?.name || "—" }}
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

          <div v-if="loadingPreview" class="text-muted small py-4 text-center">
            <span class="spinner-border spinner-border-sm me-2"></span>
            Loading repayment preview…
          </div>

          <template v-else-if="loan">
            <!-- Loan summary -->
            <div class="row g-2 mb-3">
              <div class="col-md-4">
                <div class="border rounded-3 p-3 bg-light h-100">
                  <div class="text-muted small">Principal</div>
                  <div class="fw-bold fs-5">{{ fmt(principal) }} RWF</div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="border rounded-3 p-3 bg-light h-100">
                  <div class="text-muted small">Outstanding loan</div>
                  <div class="fw-bold fs-5 text-danger">
                    {{ fmt(outstanding) }} RWF
                  </div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="border rounded-3 p-3 bg-light h-100">
                  <div class="text-muted small">Repayment mode</div>
                  <div class="fw-bold fs-5 text-capitalize">
                    {{ repaymentMode }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Payment form -->
            <div class="row g-2">
              <div class="col-md-5">
                <label class="form-label small text-muted mb-1">
                  Paid date
                </label>
                <input
                  v-model="form.paid_date"
                  type="date"
                  class="form-control form-control-sm"
                  :max="toYmd(new Date())"
                />
              </div>

              <div class="col-md-7">
                <label class="form-label small text-muted mb-1">
                  Amount paid (RWF)
                </label>
                <input
                  v-model.number="form.amount"
                  type="number"
                  min="1"
                  step="1"
                  class="form-control form-control-sm"
                  placeholder="Enter any amount paid"
                />
              </div>
            </div>

            <!-- Quick buttons -->
            <div class="mt-3" v-if="quickOptions.length">
              <div class="small text-muted mb-2">Quick options</div>

              <div class="d-flex flex-wrap gap-2">
                <button
                  v-for="option in quickOptions"
                  :key="option.key"
                  type="button"
                  class="btn btn-outline-secondary btn-sm"
                  @click="form.amount = option.amount"
                >
                  {{ option.label }}
                  <span class="fw-semibold ms-1">
                    {{ fmt(option.amount) }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Allocation preview -->
            <div class="border rounded-3 p-3 bg-light mt-3">
              <div class="fw-semibold mb-2">
                Allocation Preview
              </div>

              <div class="row g-2 small">
                <div class="col-md-4">
                  <div class="text-muted">Loan repayment</div>
                  <div class="fw-bold text-primary">
                    {{ fmt(loanRepaymentPart) }} RWF
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="text-muted">Extra contribution</div>
                  <div
                    class="fw-bold"
                    :class="extraContributionPart > 0 ? 'text-success' : ''"
                  >
                    {{ fmt(extraContributionPart) }} RWF
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="text-muted">Loan status after payment</div>
                  <div class="fw-bold text-capitalize">
                    {{ statusAfterPayment }}
                  </div>
                </div>
              </div>

              <div
                v-if="isInstallmentLoan"
                class="alert alert-info py-2 mt-3 mb-0 small"
              >
                For installment loans, the amount will be allocated from the
                oldest unpaid installment to the next one automatically. If one
                installment is overpaid, the balance moves to the next
                installment.
              </div>

              <div
                v-if="extraContributionPart > 0"
                class="alert alert-success py-2 mt-3 mb-0 small"
              >
                The member has paid more than the loan outstanding balance.
                The extra {{ fmt(extraContributionPart) }} RWF will be saved as
                contribution, not as loan repayment.
              </div>
            </div>

            <div
              v-if="validationMessage"
              class="alert alert-warning py-2 mt-3 small"
            >
              <i class="bi bi-exclamation-triangle me-1"></i>
              {{ validationMessage }}
            </div>

            <!-- Backend result -->
            <div v-if="result" class="border rounded-3 p-3 mt-3 small">
              <div class="fw-semibold">Saved Result</div>

              <div class="mt-2" v-if="result.repayment">
                Loan repayment:
                <strong>{{ fmt(result.repayment.amount) }}</strong> RWF
              </div>

              <div class="text-muted" v-if="result.repayment">
                Principal:
                <strong>{{ fmt(result.repayment.principal_component) }}</strong>
                • Interest:
                <strong>{{ fmt(result.repayment.interest_component) }}</strong>
              </div>

              <div class="mt-2" v-if="Number(result.extra_contribution_total || 0) > 0">
                Extra contribution:
                <strong class="text-success">
                  {{ fmt(result.extra_contribution_total) }}
                </strong>
                RWF
              </div>

              <div class="mt-2 text-muted" v-if="result.loan">
                Loan outstanding now:
                <strong>{{ fmt(result.loan.outstanding_balance || 0) }}</strong>
                RWF
              </div>
            </div>
          </template>

          <div v-else class="text-muted small py-4 text-center">
            No loan selected.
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
            <span
              v-if="saving"
              class="spinner-border spinner-border-sm me-2"
            ></span>
            <i v-else class="bi bi-check2-circle me-1"></i>
            Save Repayment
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
  name: "LoanRepayModal",

  props: {
    modalId: {
      type: String,
      default: "repayModal",
    },
  },

  emits: ["saved"],

  data() {
    return {
      loan: null,
      preview: null,
      result: null,

      loadingPreview: false,
      saving: false,

      error: "",
      success: "",

      form: {
        amount: "",
        paid_date: formatService.ymd(new Date()),
      },
    };
  },

  computed: {
    repaymentMode() {
      return (
        this.preview?.loan?.repayment_mode ||
        this.loan?.repayment_mode ||
        "once"
      );
    },

    isInstallmentLoan() {
      return this.repaymentMode === "installment";
    },

    principal() {
      return Number(this.preview?.loan?.principal ?? this.loan?.principal ?? 0);
    },

    outstanding() {
      return Number(
        this.preview?.outstanding?.total ??
          this.preview?.loan?.outstanding_balance ??
          this.loan?.outstanding?.total ??
          this.loan?.outstanding_balance ??
          0
      );
    },

    amountPaid() {
      return Number(this.form.amount || 0);
    },

    loanRepaymentPart() {
      return Math.min(this.amountPaid, this.outstanding);
    },

    extraContributionPart() {
      return Math.max(0, this.amountPaid - this.outstanding);
    },

    statusAfterPayment() {
      if (this.outstanding <= 0) return "completed";
      if (this.loanRepaymentPart >= this.outstanding) return "completed";
      return "active";
    },

    quickOptions() {
      const options = [];

      const next =
        this.preview?.next_installment ||
        this.preview?.installments_meta?.next ||
        this.loan?.installments_meta?.next ||
        null;

      const nextRemaining = Number(next?.remaining || next?.amount_due || 0);

      if (this.isInstallmentLoan && nextRemaining > 0) {
        options.push({
          key: "next",
          label: `Next installment${next?.installment_no ? " #" + next.installment_no : ""}`,
          amount: nextRemaining,
        });
      }

      if (this.outstanding > 0) {
        options.push({
          key: "full",
          label: "Full loan",
          amount: this.outstanding,
        });
      }

      return options;
    },

    validationMessage() {
      if (!this.loan?.id) return "No loan selected.";
      if (!this.form.paid_date) return "Paid date is required.";
      if (this.amountPaid <= 0) return "Enter the amount paid by the member.";

      return "";
    },

    canSubmit() {
      return !this.validationMessage && !this.saving;
    },
  },

  methods: {
    fmt(value) {
      return formatService.money(value);
    },

    toYmd(date) {
      return formatService.ymd(date);
    },

    async open(loan) {
      this.loan = loan;
      this.preview = null;
      this.result = null;
      this.error = "";
      this.success = "";

      this.form = {
        amount: "",
        paid_date: this.toYmd(new Date()),
      };

      uiService.showModal(this.modalId);

      await this.loadPreview();

      /*
       * Default amount:
       * - installment loan: next installment if available
       * - once loan: full outstanding
       */
      if (this.quickOptions.length) {
        this.form.amount = this.quickOptions[0].amount;
      } else if (this.outstanding > 0) {
        this.form.amount = this.outstanding;
      }
    },

    async loadPreview() {
      if (!this.loan?.id) return;

      this.loadingPreview = true;

      try {
        this.preview = await loanService.repayPreview(this.loan.id);
      } catch (e) {
        /*
         * Not fatal. The modal can still work from the loan list data.
         */
        this.preview = null;
      } finally {
        this.loadingPreview = false;
      }
    },

    async submit() {
      this.error = "";
      this.success = "";
      this.result = null;

      if (!this.canSubmit) {
        this.error = this.validationMessage;
        return;
      }

      this.saving = true;

      try {
        /*
         * This should call the backend method that now uses repayWithAutoSplit().
         * If your existing loanService.repay() already points to that endpoint,
         * keep this as loanService.repay().
         */
        this.result = await loanService.repay(this.loan.id, {
          amount: this.amountPaid,
          paid_date: this.form.paid_date,
        });

        this.success = this.result?.message || "Repayment recorded.";

        this.$emit("saved", this.result);

        await this.loadPreview();

        if (this.result?.loan) {
          this.loan = {
            ...this.loan,
            status: this.result.loan.status,
            outstanding_balance: this.result.loan.outstanding_balance,
            outstanding: {
              ...(this.loan.outstanding || {}),
              total: this.result.loan.outstanding_balance,
              principal: this.result.loan.outstanding_principal,
              interest: this.result.loan.outstanding_interest,
            },
          };
        }
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to record repayment.";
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
.btn {
  border-radius: 0.65rem;
}
</style>