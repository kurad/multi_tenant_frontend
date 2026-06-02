<template>
  <div class="modal fade show d-block" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered modal-lg">
      <div class="modal-content border-0 shadow-lg app-modal">
        <div class="modal-header border-0">
          <div>
            <h4 class="modal-title fw-bold mb-1">Request Withdrawal</h4>
            <div class="text-muted small">
              Choose the withdrawal type and let the system calculate the allowed amount.
            </div>
          </div>
          <button type="button" class="btn-close" @click="$emit('close')"></button>
        </div>

        <div class="modal-body">
          <div v-if="error" class="alert alert-danger">{{ error }}</div>
          <div v-if="successMessage" class="alert alert-success">{{ successMessage }}</div>

          <div class="card border-0 shadow-sm soft-card mb-4">
            <div class="card-body">
              <h6 class="fw-bold mb-3">Applicant</h6>
              <div class="row g-3 small">
                <div class="col-md-4">
                  <div class="label-muted">Name</div>
                  <div class="fw-semibold">{{ currentUser?.name || "-" }}</div>
                </div>
                <div class="col-md-4">
                  <div class="label-muted">Phone</div>
                  <div class="fw-semibold">{{ currentUser?.phone || "-" }}</div>
                </div>
                <div class="col-md-4">
                  <div class="label-muted">Email</div>
                  <div class="fw-semibold text-break">{{ currentUser?.email || "-" }}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="card border-0 shadow-sm soft-card mb-4">
            <div class="card-body">
              <h6 class="fw-bold mb-3">Withdrawal Type</h6>

              <div class="row g-3">
                <div class="col-md-6">
                  <label class="choice-card" :class="{ active: form.type === 'partial' }">
                    <input
                      v-model="form.type"
                      type="radio"
                      value="partial"
                      class="d-none"
                    />
                    <div class="fw-semibold mb-1">Partial Withdrawal</div>
                    <div class="text-muted small">
                      The system calculates up to 70% of the eligible withdrawable amount.
                    </div>
                  </label>
                </div>

                <div class="col-md-6">
                  <label class="choice-card" :class="{ active: form.type === 'exit' }">
                    <input
                      v-model="form.type"
                      type="radio"
                      value="exit"
                      class="d-none"
                    />
                    <div class="fw-semibold mb-1">Leave Group</div>
                    <div class="text-muted small">
                      Exit payout waits until financial year closing.
                    </div>
                  </label>
                </div>

                <div class="col-12">
                  <label class="form-label fw-semibold">Reason</label>
                  <textarea
                    v-model="form.reason"
                    rows="3"
                    class="form-control"
                    placeholder="Optional explanation for this request"
                  ></textarea>
                </div>
              </div>
            </div>
          </div>

          <div class="card border-0 shadow-sm soft-card">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                <h6 class="fw-bold mb-0">Eligibility Preview</h6>

                <button
                  type="button"
                  class="btn btn-outline-primary btn-sm"
                  :disabled="checking || !form.type"
                  @click="checkPreview"
                >
                  <span v-if="checking" class="spinner-border spinner-border-sm me-2"></span>
                  {{ checking ? "Checking..." : "Preview" }}
                </button>
              </div>

              <div v-if="preview" class="preview-box" :class="previewClass">
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <div class="fw-bold">
                    {{
                      preview.blocked
                        ? "Not Allowed"
                        : form.type === "exit"
                        ? "Exit Request Allowed"
                        : "Withdrawal Allowed"
                    }}
                  </div>

                  <span class="badge" :class="previewBadgeClass">
                    {{ preview.blocked ? "Blocked" : "Allowed" }}
                  </span>
                </div>

                <div v-if="preview.blocked && preview.blocked_reasons?.length" class="mb-3">
                  <div class="small fw-semibold mb-2">Reasons</div>
                  <ul class="mb-0 ps-3 small">
                    <li v-for="(reason, i) in preview.blocked_reasons" :key="i">
                      {{ reason }}
                    </li>
                  </ul>
                </div>

                <div class="row g-3 small">
                  <div class="col-md-6">
                    <div class="label-muted">Account Balance</div>
                    <div class="fw-bold">{{ money(preview.account_balance) }}</div>
                  </div>
                  <div class="col-md-6">
                    <div class="label-muted">Outstanding Loan</div>
                    <div class="fw-bold">{{ money(preview.outstanding_loan) }}</div>
                  </div>
                  <div class="col-md-6">
                    <div class="label-muted">Loan Penalties</div>
                    <div class="fw-bold">{{ money(preview.loan_penalties) }}</div>
                  </div>
                  <div class="col-md-6">
                    <div class="label-muted">Contribution Penalties</div>
                    <div class="fw-bold">{{ money(preview.contribution_penalties) }}</div>
                  </div>
                  <div class="col-md-6">
                    <div class="label-muted">Eligible Amount</div>
                    <div class="fw-bold">{{ money(preview.eligible_amount) }}</div>
                  </div>
                  <div class="col-md-6">
                    <div class="label-muted">Allowed Request Amount</div>
                    <div class="fw-bold text-success">{{ money(preview.max_allowed) }}</div>
                  </div>
                </div>

                <div
                  v-if="form.type === 'exit' && !preview.blocked"
                  class="alert alert-warning mt-3 mb-0 py-2"
                >
                  Exit requests are paid only after financial year closing.
                </div>
              </div>

              <div v-else class="empty-state">
                Choose a type and preview the allowed amount.
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer border-0">
          <button type="button" class="btn btn-light border" :disabled="submitting || checking" @click="$emit('close')">
            Cancel
          </button>

          <button
            type="button"
            class="btn btn-success"
            :disabled="submitting || !canSubmit"
            @click="submitRequest"
          >
            <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
            {{ submitting ? "Submitting..." : "Submit Request" }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-backdrop fade show"></div>
</template>

<script>
import { getUser } from "@/services/auth";
import { previewWithdrawal, createWithdrawal } from "@/services/withdrawals";

export default {
  name: "WithdrawalRequestModal",
  emits: ["close", "saved"],

  data() {
    return {
      currentUser: null,
      checking: false,
      submitting: false,
      error: "",
      successMessage: "",
      preview: null,
      form: {
        type: "",
        reason: "",
      },
    };
  },

  computed: {
    canSubmit() {
      return this.form.type && this.preview && !this.preview.blocked;
    },

    previewClass() {
      if (!this.preview) return "";
      return this.preview.blocked ? "state-danger" : "state-success";
    },

    previewBadgeClass() {
      if (!this.preview) return "text-bg-light";
      return this.preview.blocked ? "text-bg-danger" : "text-bg-success";
    },
  },

  watch: {
    "form.type"() {
      this.preview = null;
    },
  },

  mounted() {
    this.currentUser = getUser();
  },

  methods: {
    async checkPreview() {
      if (!this.form.type) {
        this.error = "Please choose the withdrawal type first.";
        return;
      }

      this.checking = true;
      this.error = "";
      this.successMessage = "";

      try {
        const res = await previewWithdrawal({ type: this.form.type });
        this.preview = res.data?.data || null;

        if (this.preview?.blocked) {
          this.error = this.preview.blocked_reasons?.[0] || "Request is not allowed.";
        }
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to preview withdrawal.";
        this.preview = null;
      } finally {
        this.checking = false;
      }
    },

    async submitRequest() {
      if (!this.canSubmit) {
        this.error = "Please preview and confirm eligibility first.";
        return;
      }

      this.submitting = true;
      this.error = "";
      this.successMessage = "";

      try {
        await createWithdrawal({
          type: this.form.type,
          reason: this.form.reason || null,
        });

        this.$emit("saved");
        this.$emit("close");
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          e?.response?.data?.errors?.eligibility?.[0] ||
          "Failed to submit withdrawal request.";
      } finally {
        this.submitting = false;
      }
    },

    money(value) {
      return new Intl.NumberFormat().format(Number(value || 0));
    },
  },
};
</script>

<style scoped>
.app-modal {
  border-radius: 20px;
}

.soft-card {
  border-radius: 18px;
}

.label-muted {
  font-size: 0.78rem;
  color: #6b7280;
  margin-bottom: 4px;
}

.choice-card {
  display: block;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 16px;
  background: #fff;
  cursor: pointer;
  transition: 0.2s ease;
}

.choice-card:hover {
  border-color: #cbd5e1;
  background: #f8fafc;
}

.choice-card.active {
  border-color: #86b7fe;
  background: #eff6ff;
}

.preview-box {
  border-radius: 16px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
}

.state-success {
  background: #ecfdf3;
  border-color: #bbf7d0;
}

.state-danger {
  background: #fef2f2;
  border-color: #fecaca;
}

.empty-state {
  border: 1px dashed #d1d5db;
  border-radius: 14px;
  padding: 14px 16px;
  color: #6b7280;
  background: #fafafa;
}
</style>