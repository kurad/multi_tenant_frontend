<template>
  <div class="modal fade show d-block" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered modal-xl modal-dialog-scrollable">
      <div class="modal-content border-0 shadow-lg app-modal">
        <div class="modal-header border-0">
          <div>
            <h4 class="modal-title fw-bold mb-1">Loan Application Details</h4>
            <div class="text-muted small">
              View full application information, supporting documents, and review comments.
            </div>
          </div>

          <button type="button" class="btn-close" @click="$emit('close')"></button>
        </div>

        <div class="modal-body">
          <div v-if="loading" class="text-center py-4 text-muted">
            <span class="spinner-border spinner-border-sm me-2"></span>
            Loading application details...
          </div>

          <div v-else-if="error" class="alert alert-danger">
            {{ error }}
          </div>

          <template v-else-if="application">
            <div class="row g-4">
              <!-- Left -->
              <div class="col-lg-7">
                <div class="card border-0 shadow-sm soft-card mb-4">
                  <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                      <div>
                        <h6 class="fw-bold mb-1">Application Summary</h6>
                        <div class="text-muted small">
                          Submitted on {{ formatDate(application.created_at) }}
                        </div>
                      </div>

                      <span class="badge text-capitalize" :class="statusClass(application.status)">
                        {{ application.status }}
                      </span>
                    </div>

                    <div class="row g-3">
                      <div class="col-md-6">
                        <div class="label-muted">Requested Amount</div>
                        <div class="fw-semibold">{{ money(application.requested_amount) }}</div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Requested Duration</div>
                        <div class="fw-semibold">
                          {{ application.requested_duration_months }} months
                        </div>
                      </div>

                      <div class="col-12">
                        <div class="label-muted">Purpose</div>
                        <div class="fw-semibold preserve-line">
                          {{ application.purpose || "-" }}
                        </div>
                      </div>

                      <div class="col-12">
                        <div class="label-muted">Application Note</div>
                        <div class="fw-semibold preserve-line">
                          {{ application.application_note || "-" }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="card border-0 shadow-sm soft-card mb-4">
                  <div class="card-body">
                    <h6 class="fw-bold mb-3">Supporting Documents</h6>

                    <div v-if="application.documents?.length" class="table-responsive">
                      <table class="table align-middle mb-0 docs-table">
                        <thead>
                          <tr>
                            <th>Type</th>
                            <th>File</th>
                            <th>Size</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="doc in application.documents" :key="doc.id">
                            <td>
                              <span class="badge text-bg-light border">
                                {{ doc.document_type || "Document" }}
                              </span>
                            </td>
                            <td class="fw-semibold text-break">{{ doc.file_name }}</td>
                            <td class="text-muted">{{ prettySize(doc.file_size) }}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div v-else class="empty-state">
                      No supporting documents were uploaded.
                    </div>
                  </div>
                </div>

                <div
                  v-if="application.loan"
                  class="card border-0 shadow-sm soft-card"
                >
                  <div class="card-body">
                    <h6 class="fw-bold mb-3">Approved Loan Record</h6>

                    <div class="row g-3">
                      <div class="col-md-6">
                        <div class="label-muted">Loan ID</div>
                        <div class="fw-semibold">#{{ application.loan.id }}</div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Status</div>
                        <div class="fw-semibold text-capitalize">
                          {{ application.loan.status || "-" }}
                        </div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Principal</div>
                        <div class="fw-semibold">{{ money(application.loan.principal) }}</div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Total Payable</div>
                        <div class="fw-semibold">{{ money(application.loan.total_payable) }}</div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Issued Date</div>
                        <div class="fw-semibold">{{ formatDate(application.loan.issued_date) }}</div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Due Date</div>
                        <div class="fw-semibold">{{ formatDate(application.loan.due_date) }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Right -->
              <div class="col-lg-5">
                <div class="card border-0 shadow-sm soft-card mb-4">
                  <div class="card-body">
                    <h6 class="fw-bold mb-3">Applicant</h6>

                    <div class="row g-3 small">
                      <div class="col-12">
                        <div class="label-muted">Name</div>
                        <div class="fw-semibold">{{ application.user?.name || "-" }}</div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Phone</div>
                        <div class="fw-semibold">{{ application.user?.phone || "-" }}</div>
                      </div>

                      <div class="col-md-6">
                        <div class="label-muted">Email</div>
                        <div class="fw-semibold text-break">{{ application.user?.email || "-" }}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="card border-0 shadow-sm soft-card">
                  <div class="card-body">
                    <h6 class="fw-bold mb-3">Review Information</h6>

                    <div class="mb-3">
                      <div class="label-muted">Reviewed By</div>
                      <div class="fw-semibold">
                        {{ application.reviewer?.name || "-" }}
                      </div>
                    </div>

                    <div class="mb-3">
                      <div class="label-muted">Reviewed At</div>
                      <div class="fw-semibold">
                        {{ formatDateTime(application.reviewed_at) }}
                      </div>
                    </div>

                    <div class="mb-3">
                      <div class="label-muted">Review Comment</div>
                      <div class="fw-semibold preserve-line">
                        {{ application.review_note || "-" }}
                      </div>
                    </div>

                    <div>
                      <div class="label-muted">Rejection Reason</div>
                      <div class="fw-semibold preserve-line text-danger">
                        {{ application.rejection_reason || "-" }}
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
import { getLoanApplication } from "@/services/loanApplications";

export default {
  name: "LoanApplicationDetailsModal",
  props: {
    applicationId: {
      type: [Number, String],
      required: true,
    },
  },
  emits: ["close"],

  data() {
    return {
      loading: false,
      error: "",
      application: null,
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
        const res = await getLoanApplication(this.applicationId);
        this.application = res.data?.data || null;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load application details.";
      } finally {
        this.loading = false;
      }
    },

    statusClass(status) {
      if (status === "approved") return "text-bg-success";
      if (status === "rejected") return "text-bg-danger";
      if (status === "needs_revision") return "text-bg-warning";
      if (status === "cancelled") return "text-bg-secondary";
      return "text-bg-primary";
    },

    money(value) {
      return new Intl.NumberFormat().format(Number(value || 0));
    },

    prettySize(bytes) {
      const size = Number(bytes || 0);
      if (size < 1024) return `${size} B`;
      if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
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
  background: #fff;
}

.label-muted {
  font-size: 0.78rem;
  color: #6b7280;
  margin-bottom: 4px;
}

.empty-state {
  border: 1px dashed #d1d5db;
  border-radius: 14px;
  padding: 14px 16px;
  color: #6b7280;
  background: #fafafa;
}

.docs-table thead th {
  font-size: 0.82rem;
  color: #6b7280;
  background: #f8fafc;
  border-bottom: 1px solid #e5e7eb;
}

.preserve-line {
  white-space: pre-line;
}
</style>