<template>
  <div class="modal fade show d-block" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered modal-xl modal-dialog-scrollable">
      <div class="modal-content border-0 shadow-lg app-modal">
        <div class="modal-header border-0 pb-2">
          <div>
            <h4 class="modal-title fw-bold mb-1">
              {{ isEdit ? "Edit Loan Application" : "Apply for a Loan" }}
            </h4>
            <div class="text-muted">
              Complete your request and attach supporting documents.
            </div>
          </div>

          <button
            type="button"
            class="btn-close"
            @click="$emit('close')"
            aria-label="Close"
          ></button>
        </div>

        <div class="modal-body pt-2">
          <div v-if="error" class="alert alert-danger border-0 shadow-sm">
            <i class="bi bi-exclamation-triangle-fill me-2"></i>
            {{ error }}
          </div>

          <div v-if="successMessage" class="alert alert-success border-0 shadow-sm">
            <i class="bi bi-check-circle-fill me-2"></i>
            {{ successMessage }}
          </div>

          <div class="row g-4">
            <!-- Left side -->
            <div class="col-lg-7">
              <!-- Applicant card -->
              <div class="card border-0 shadow-sm soft-card mb-4">
                <div class="card-body">
                  <div class="d-flex align-items-center gap-3 mb-3">
                    <div class="user-avatar">
                      {{ initials(currentUser?.name) }}
                    </div>
                    <div>
                      <div class="fw-bold fs-6">{{ currentUser?.name || "Applicant" }}</div>
                      <div class="text-muted small">Loan applicant details</div>
                    </div>
                  </div>

                  <div class="row g-3 small">
                    <div class="col-md-4">
                      <div class="label-muted">Phone</div>
                      <div class="fw-semibold">{{ currentUser?.phone || "-" }}</div>
                    </div>
                    <div class="col-md-4">
                      <div class="label-muted">Email</div>
                      <div class="fw-semibold text-break">{{ currentUser?.email || "-" }}</div>
                    </div>
                    <div class="col-md-4">
                      <div class="label-muted">Role</div>
                      <div class="fw-semibold text-capitalize">{{ currentUser?.role || "-" }}</div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Form card -->
              <div class="card border-0 shadow-sm soft-card mb-4">
                <div class="card-body">
                  <div class="section-title mb-3">
                    <i class="bi bi-journal-text me-2"></i>
                    Application Details
                  </div>

                  <form @submit.prevent="submitApplication">
                    <div class="row g-3">
                      <div class="col-md-6">
                        <label class="form-label fw-semibold">Requested Amount</label>
                        <div class="input-group">
                          <span class="input-group-text">RWF</span>
                          <input
                            v-model.number="form.requested_amount"
                            type="number"
                            min="1"
                            step="0.01"
                            class="form-control"
                            placeholder="Enter amount"
                          />
                        </div>
                      </div>

                      <div class="col-md-6">
                        <label class="form-label fw-semibold">Duration</label>
                        <div class="input-group">
                          <input
                            v-model.number="form.requested_duration_months"
                            type="number"
                            min="1"
                            class="form-control"
                            placeholder="Months"
                          />
                          <span class="input-group-text">Months</span>
                        </div>
                      </div>

                      <div class="col-12">
                        <label class="form-label fw-semibold">Purpose</label>
                        <textarea
                          v-model="form.purpose"
                          rows="4"
                          class="form-control"
                          placeholder="Briefly explain why you are requesting this loan"
                        ></textarea>
                      </div>

                      <div class="col-12">
                        <label class="form-label fw-semibold">Additional Note</label>
                        <textarea
                          v-model="form.application_note"
                          rows="3"
                          class="form-control"
                          placeholder="Any extra information you want reviewers to know"
                        ></textarea>
                      </div>
                    </div>
                  </form>
                </div>
              </div>

              <!-- Supporting documents -->
              <div class="card border-0 shadow-sm soft-card">
                <div class="card-body">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div class="section-title mb-0">
                      <i class="bi bi-paperclip me-2"></i>
                      Supporting Documents
                    </div>

                    <span v-if="applicationId" class="badge rounded-pill text-bg-light border px-3 py-2">
                      Application #{{ applicationId }}
                    </span>
                  </div>

                  <div v-if="!applicationId" class="empty-state">
                    <i class="bi bi-info-circle me-2"></i>
                    Save the application first, then upload documents.
                  </div>

                  <template v-else>
                    <div class="row g-3 align-items-end">
                      <div class="col-md-4">
                        <label class="form-label fw-semibold">Document Type</label>
                        <input
                          v-model="documentType"
                          type="text"
                          class="form-control"
                          placeholder="e.g. ID, salary slip"
                        />
                      </div>

                      <div class="col-md-5">
                        <label class="form-label fw-semibold">Choose File</label>
                        <input
                          ref="fileInput"
                          type="file"
                          class="form-control"
                          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                          @change="onFileChange"
                        />
                      </div>

                      <div class="col-md-3 d-grid">
                        <button
                          type="button"
                          class="btn btn-outline-primary"
                          :disabled="uploading || !selectedFile"
                          @click="uploadDocument"
                        >
                          <span
                            v-if="uploading"
                            class="spinner-border spinner-border-sm me-2"
                          ></span>
                          <i v-else class="bi bi-upload me-2"></i>
                          {{ uploading ? "Uploading..." : "Upload" }}
                        </button>
                      </div>
                    </div>

                    <div v-if="documents.length" class="table-responsive mt-4">
                      <table class="table align-middle mb-0 docs-table">
                        <thead>
                          <tr>
                            <th>Type</th>
                            <th>File</th>
                            <th>Size</th>
                            <th class="text-end">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="doc in documents" :key="doc.id">
                            <td>
                              <span class="badge text-bg-light border">
                                {{ doc.document_type || "Document" }}
                              </span>
                            </td>
                            <td class="fw-semibold text-break">{{ doc.file_name }}</td>
                            <td class="text-muted">{{ prettySize(doc.file_size) }}</td>
                            <td class="text-end">
                              <button
                                type="button"
                                class="btn btn-sm btn-outline-danger"
                                @click="removeDocument(doc)"
                              >
                                <i class="bi bi-trash"></i>
                              </button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div v-else class="empty-state mt-3">
                      <i class="bi bi-folder2-open me-2"></i>
                      No supporting documents uploaded yet.
                    </div>
                  </template>
                </div>
              </div>
            </div>

            <!-- Right side -->
            <div class="col-lg-5">
              <div class="card border-0 shadow-sm soft-card sticky-box">
                <div class="card-body">
                  <div class="section-title mb-3">
                    <i class="bi bi-shield-check me-2"></i>
                    Eligibility Check
                  </div>

                  <p class="text-muted small mb-3">
                    Check your eligibility before submitting the application.
                  </p>

                  <div class="d-grid mb-3">
                    <button
                      type="button"
                      class="btn btn-primary"
                      :disabled="checkingEligibility || !canCheckEligibility"
                      @click="checkEligibility"
                    >
                      <span
                        v-if="checkingEligibility"
                        class="spinner-border spinner-border-sm me-2"
                      ></span>
                      <i v-else class="bi bi-search me-2"></i>
                      {{ checkingEligibility ? "Checking..." : "Check Eligibility" }}
                    </button>
                  </div>

                  <div v-if="eligibility" class="eligibility-box" :class="eligibilityStateClass">
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                      <div class="fw-bold">
                        {{
                          eligibility.blocked
                            ? "Not Eligible"
                            : eligibility.requires_guarantor
                            ? "Eligible with Guarantor"
                            : "Eligible"
                        }}
                      </div>

                      <span class="badge rounded-pill" :class="eligibilityBadgeClass">
                        {{
                          eligibility.blocked
                            ? "Blocked"
                            : eligibility.requires_guarantor
                            ? "Guarantor Needed"
                            : "Eligible"
                        }}
                      </span>
                    </div>

                    <div
                      v-if="eligibility.blocked && eligibility.blocked_reasons?.length"
                      class="mb-3"
                    >
                      <div class="small fw-semibold mb-2">Why?</div>
                      <div
                        v-for="(reason, i) in eligibility.blocked_reasons"
                        :key="i"
                        class="reason-chip"
                      >
                        <i class="bi bi-dot"></i>
                        <span>{{ reason }}</span>
                      </div>
                    </div>

                    <div class="info-grid">
                      <div class="info-item">
                        <div class="label-muted">Max Allowed</div>
                        <div class="fw-bold">{{ money(eligibility.max_allowed) }}</div>
                      </div>

                      <div class="info-item">
                        <div class="label-muted">Requested</div>
                        <div class="fw-bold">{{ money(eligibility.requested_principal) }}</div>
                      </div>

                      <div class="info-item">
                        <div class="label-muted">Shortfall</div>
                        <div class="fw-bold">{{ money(eligibility.shortfall) }}</div>
                      </div>

                      <div class="info-item">
                        <div class="label-muted">Contribution Months</div>
                        <div class="fw-bold">{{ eligibility.months_contributed ?? 0 }}</div>
                      </div>

                      <div class="info-item">
                        <div class="label-muted">Active Loan</div>
                        <div class="fw-bold">
                          {{ eligibility.has_active_loan ? "Yes" : "No" }}
                        </div>
                      </div>

                      <div class="info-item">
                        <div class="label-muted">Guarantor</div>
                        <div class="fw-bold">
                          {{ eligibility.requires_guarantor ? "Required" : "Not Required" }}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div v-else class="empty-state">
                    <i class="bi bi-lightbulb me-2"></i>
                    Enter amount and duration, then run the eligibility check.
                  </div>

                  <hr class="my-4" />

                  <div class="d-grid gap-2">
                    <button
                      v-if="applicationId"
                      type="button"
                      class="btn btn-success btn-lg"
                      :disabled="submitting || uploading"
                      @click="finish"
                    >
                      <i class="bi bi-check2-circle me-2"></i>
                      Done
                    </button>

                    <button
                      v-else
                      type="button"
                      class="btn btn-success btn-lg"
                      :disabled="submitting || !canSubmitApplication"
                      @click="submitApplication"
                    >
                      <span
                        v-if="submitting"
                        class="spinner-border spinner-border-sm me-2"
                      ></span>
                      <i v-else class="bi bi-send-check me-2"></i>
                      {{ submitting ? "Saving..." : (isEdit ? "Update Application" : "Save Application") }}
                    </button>

                    <button
                      type="button"
                      class="btn btn-light border"
                      :disabled="submitting || uploading || checkingEligibility"
                      @click="$emit('close')"
                    >
                      Cancel
                    </button>
                  </div>

                  <div class="small text-muted mt-3">
                    Your application will only be accepted if you meet the eligibility rules.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer border-0 pt-0"></div>
      </div>
    </div>
  </div>

  <div class="modal-backdrop fade show"></div>
</template>

<script>
import { getUser } from "@/services/auth";
import {
  createLoanApplication,
  updateLoanApplication,
  uploadLoanApplicationDocument,
  deleteLoanApplicationDocument,
  previewLoanApplicationEligibility,
} from "@/services/loanApplications";

export default {
  name: "LoanApplicationModal",
  props: {
    initial: {
      type: Object,
      default: null,
    },
  },
  emits: ["close", "saved"],

  data() {
    return {
      currentUser: null,
      submitting: false,
      uploading: false,
      checkingEligibility: false,
      error: "",
      successMessage: "",
      selectedFile: null,
      documentType: "",
      applicationId: this.initial?.id || null,
      documents: Array.isArray(this.initial?.documents) ? [...this.initial.documents] : [],
      eligibility: null,
      form: {
        requested_amount: this.initial?.requested_amount || "",
        requested_duration_months: this.initial?.requested_duration_months || "",
        purpose: this.initial?.purpose || "",
        application_note: this.initial?.application_note || "",
      },
    };
  },

  computed: {
    isEdit() {
      return !!this.initial?.id;
    },

    canCheckEligibility() {
      return (
        Number(this.form.requested_amount) > 0 &&
        Number(this.form.requested_duration_months) > 0
      );
    },

    canSubmitApplication() {
      return this.canCheckEligibility && this.eligibility && !this.eligibility.blocked;
    },

    eligibilityStateClass() {
      if (!this.eligibility) return "";
      if (this.eligibility.blocked) return "state-danger";
      if (this.eligibility.requires_guarantor) return "state-warning";
      return "state-success";
    },

    eligibilityBadgeClass() {
      if (!this.eligibility) return "text-bg-light";
      if (this.eligibility.blocked) return "text-bg-danger";
      if (this.eligibility.requires_guarantor) return "text-bg-warning";
      return "text-bg-success";
    },
  },

  watch: {
    "form.requested_amount"() {
      this.eligibility = null;
    },
    "form.requested_duration_months"() {
      this.eligibility = null;
    },
  },

  mounted() {
    this.currentUser = getUser();
  },

  methods: {
    initials(name) {
      const s = String(name || "").trim();
      if (!s) return "?";
      const parts = s.split(/\s+/).slice(0, 2);
      return parts.map((p) => p[0]?.toUpperCase()).join("");
    },

    onFileChange(e) {
      this.selectedFile = e.target.files?.[0] || null;
    },

    async checkEligibility() {
      if (!this.canCheckEligibility) {
        this.error = "Please enter requested amount and duration first.";
        return;
      }

      this.checkingEligibility = true;
      this.error = "";
      this.successMessage = "";

      try {
        const payload = {
          requested_amount: this.form.requested_amount,
          requested_duration_months: this.form.requested_duration_months,
        };

        const response = await previewLoanApplicationEligibility(payload);
        this.eligibility = response.data?.data || null;

        if (this.eligibility?.blocked) {
          this.error =
            this.eligibility?.blocked_reasons?.[0] || "Member is not eligible.";
        }
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to check eligibility.";
        this.eligibility = null;
      } finally {
        this.checkingEligibility = false;
      }
    },

    async submitApplication() {
      if (!this.eligibility) {
        this.error = "Please check eligibility before submitting.";
        return;
      }

      if (this.eligibility.blocked) {
        this.error =
          this.eligibility?.blocked_reasons?.[0] || "Member is not eligible.";
        return;
      }

      this.submitting = true;
      this.error = "";
      this.successMessage = "";

      try {
        let response;

        if (this.isEdit) {
          response = await updateLoanApplication(this.initial.id, this.form);
        } else {
          response = await createLoanApplication(this.form);
        }

        const app = response.data?.data || null;
        this.applicationId = app?.id || this.applicationId;
        this.documents = Array.isArray(app?.documents) ? app.documents : this.documents;

        this.successMessage =
          "Application saved successfully. You can now upload supporting documents.";

        this.$emit("saved");
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          e?.response?.data?.errors?.eligibility?.[0] ||
          e?.response?.data?.errors?.requested_amount?.[0] ||
          "Failed to save application.";
      } finally {
        this.submitting = false;
      }
    },

    async uploadDocument() {
      if (!this.applicationId || !this.selectedFile) return;

      this.uploading = true;
      this.error = "";

      try {
        const formData = new FormData();
        formData.append("file", this.selectedFile);

        if (this.documentType) {
          formData.append("document_type", this.documentType);
        }

        const response = await uploadLoanApplicationDocument(this.applicationId, formData);
        const doc = response.data?.data;

        if (doc) {
          this.documents.push(doc);
        }

        this.selectedFile = null;
        this.documentType = "";
        if (this.$refs.fileInput) {
          this.$refs.fileInput.value = "";
        }
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to upload document.";
      } finally {
        this.uploading = false;
      }
    },

    async removeDocument(doc) {
      if (!confirm(`Delete document "${doc.file_name}"?`)) return;

      try {
        await deleteLoanApplicationDocument(doc.id);
        this.documents = this.documents.filter((d) => d.id !== doc.id);
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to delete document.";
      }
    },

    prettySize(bytes) {
      const size = Number(bytes || 0);
      if (size < 1024) return `${size} B`;
      if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    },

    money(value) {
      return new Intl.NumberFormat().format(Number(value || 0));
    },

    finish() {
      this.$emit("saved");
      this.$emit("close");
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
  background: #ffffff;
}

.section-title {
  font-weight: 700;
  font-size: 1rem;
  color: #1f2937;
}

.label-muted {
  font-size: 0.78rem;
  color: #6b7280;
  margin-bottom: 2px;
}

.user-avatar {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  font-weight: 800;
  color: #0f172a;
  background: #eef2ff;
  border: 1px solid #dbe4ff;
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

.docs-table td,
.docs-table th {
  vertical-align: middle;
}

.eligibility-box {
  border-radius: 16px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
}

.state-success {
  background: #ecfdf3;
  border-color: #bbf7d0;
}

.state-warning {
  background: #fffbeb;
  border-color: #fde68a;
}

.state-danger {
  background: #fef2f2;
  border-color: #fecaca;
}

.reason-chip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 0.92rem;
  color: #374151;
  margin-bottom: 4px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.info-item {
  background: rgba(255, 255, 255, 0.65);
  border: 1px solid rgba(229, 231, 235, 0.9);
  border-radius: 12px;
  padding: 12px;
}

.sticky-box {
  position: sticky;
  top: 12px;
}

@media (max-width: 991.98px) {
  .sticky-box {
    position: static;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style>