<template>
  <div class="modal fade show d-block" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered modal-xl modal-dialog-scrollable">
      <div class="modal-content border-0 shadow-lg app-modal">
        <div class="modal-header border-0">
          <div>
            <h4 class="modal-title fw-bold mb-1">Withdrawal Request Details</h4>
            <div class="text-muted small">View full request, review notes, and payment details.</div>
          </div>
          <button type="button" class="btn-close" @click="$emit('close')"></button>
        </div>

        <div class="modal-body">
          <div v-if="loading" class="text-center py-4 text-muted">
            <span class="spinner-border spinner-border-sm me-2"></span>
            Loading details...
          </div>

          <div v-else-if="error" class="alert alert-danger">{{ error }}</div>

          <template v-else-if="item">
            <div class="row g-4">
              <div class="col-lg-7">
                <div class="card border-0 shadow-sm soft-card mb-4">
                  <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                      <div>
                        <h6 class="fw-bold mb-1">Request Summary</h6>
                        <div class="text-muted small">
                          Submitted on {{ formatDate(item.created_at) }}
                        </div>
                      </div>

                      <span class="badge text-capitalize" :class="statusClass(item.status)">
                        {{ item.status }}
                      </span>
                    </div>

                    <div class="row g-3">
                      <div class="col-md-6">
                        <div class="label-muted">Type</div>
                        <div class="fw-semibold text-capitalize">{{ item.type }}</div>
                      </div>
                      <div class="col-md-6">
                        <div class="label-muted">Requested Amount</div>
                        <div class="fw-semibold">{{ money(item.requested_amount) }}</div>
                      </div>
                      <div class="col-md-6">
                        <div class="label-muted">Eligible Snapshot</div>
                        <div class="fw-semibold">{{ money(item.eligible_amount_snapshot) }}</div>
                      </div>
                      <div class="col-md-6">
                        <div class="label-muted">Max Allowed Snapshot</div>
                        <div class="fw-semibold">{{ money(item.max_allowed_snapshot) }}</div>
                      </div>
                      <div class="col-md-6">
                        <div class="label-muted">Account Balance Snapshot</div>
                        <div class="fw-semibold">{{ money(item.account_balance_snapshot) }}</div>
                      </div>
                      <div class="col-md-6">
                        <div class="label-muted">Outstanding Loan Snapshot</div>
                        <div class="fw-semibold">{{ money(item.outstanding_loan_snapshot) }}</div>
                      </div>
                      <div class="col-md-6">
                        <div class="label-muted">Loan Penalty Snapshot</div>
                        <div class="fw-semibold">{{ money(item.loan_penalty_snapshot) }}</div>
                      </div>
                      <div class="col-md-6">
                        <div class="label-muted">Contribution Penalty Snapshot</div>
                        <div class="fw-semibold">{{ money(item.contribution_penalty_snapshot) }}</div>
                      </div>
                      <div class="col-12">
                        <div class="label-muted">Reason</div>
                        <div class="fw-semibold preserve-line">{{ item.reason || "-" }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="col-lg-5">
                <div class="card border-0 shadow-sm soft-card mb-4">
                  <div class="card-body">
                    <h6 class="fw-bold mb-3">Member</h6>

                    <div class="mb-3">
                      <div class="label-muted">Name</div>
                      <div class="fw-semibold">{{ item.user?.name || "-" }}</div>
                    </div>

                    <div class="mb-3">
                      <div class="label-muted">Phone</div>
                      <div class="fw-semibold">{{ item.user?.phone || "-" }}</div>
                    </div>

                    <div>
                      <div class="label-muted">Email</div>
                      <div class="fw-semibold text-break">{{ item.user?.email || "-" }}</div>
                    </div>
                  </div>
                </div>

                <div class="card border-0 shadow-sm soft-card mb-4">
                  <div class="card-body">
                    <h6 class="fw-bold mb-3">Review</h6>

                    <div class="mb-3">
                      <div class="label-muted">Reviewed By</div>
                      <div class="fw-semibold">{{ item.reviewer?.name || "-" }}</div>
                    </div>

                    <div class="mb-3">
                      <div class="label-muted">Reviewed At</div>
                      <div class="fw-semibold">{{ formatDateTime(item.reviewed_at) }}</div>
                    </div>

                    <div class="mb-3">
                      <div class="label-muted">Review Note</div>
                      <div class="fw-semibold preserve-line">{{ item.review_note || "-" }}</div>
                    </div>

                    <div>
                      <div class="label-muted">Rejection Reason</div>
                      <div class="fw-semibold preserve-line text-danger">{{ item.rejection_reason || "-" }}</div>
                    </div>
                  </div>
                </div>

                <div class="card border-0 shadow-sm soft-card">
                  <div class="card-body">
                    <h6 class="fw-bold mb-3">Payment</h6>

                    <div class="mb-3">
                      <div class="label-muted">Paid By</div>
                      <div class="fw-semibold">{{ item.payer?.name || "-" }}</div>
                    </div>

                    <div class="mb-3">
                      <div class="label-muted">Paid At</div>
                      <div class="fw-semibold">{{ formatDateTime(item.paid_at) }}</div>
                    </div>

                    <div>
                      <div class="label-muted">Transaction</div>
                      <div class="fw-semibold">
                        {{ item.transaction ? `#${item.transaction.id}` : "-" }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>

        <div class="modal-footer border-0">
          <button type="button" class="btn btn-outline-secondary" @click="$emit('close')">
            Close
          </button>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-backdrop fade show"></div>
</template>

<script>
import { getWithdrawal } from "@/services/withdrawals";

export default {
  name: "WithdrawalDetailsModal",
  props: {
    withdrawalId: {
      type: [Number, String],
      required: true,
    },
  },
  emits: ["close"],

  data() {
    return {
      loading: false,
      error: "",
      item: null,
    };
  },

  mounted() {
    this.load();
  },

  methods: {
    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await getWithdrawal(this.withdrawalId);
        this.item = res.data?.data || null;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load details.";
      } finally {
        this.loading = false;
      }
    },

    money(value) {
      return new Intl.NumberFormat().format(Number(value || 0));
    },

    statusClass(status) {
      if (status === "paid") return "text-bg-success";
      if (status === "approved") return "text-bg-primary";
      if (status === "queued_for_fy_close") return "text-bg-warning";
      if (status === "rejected") return "text-bg-danger";
      if (status === "cancelled") return "text-bg-secondary";
      return "text-bg-light";
    },

    formatDate(value) {
      if (!value) return "-";
      return new Date(value).toLocaleDateString();
    },

    formatDateTime(value) {
      if (!value) return "-";
      return new Date(value).toLocaleString();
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

.preserve-line {
  white-space: pre-line;
}
</style>