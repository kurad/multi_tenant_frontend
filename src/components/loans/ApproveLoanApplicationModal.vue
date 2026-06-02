<template>
  <div class="modal fade show d-block" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content border-0 shadow">
        <div class="modal-header">
          <h5 class="modal-title">Approve Loan Application</h5>
          <button type="button" class="btn-close" @click="$emit('close')"></button>
        </div>

        <div class="modal-body">
          <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

          <div class="mb-3">
            <label class="form-label">Approved Amount</label>
            <input v-model.number="form.approved_amount" type="number" min="1" step="0.01" class="form-control" />
          </div>

          <div class="mb-3">
            <label class="form-label">Approved Duration (Months)</label>
            <input v-model.number="form.approved_duration_months" type="number" min="1" class="form-control" />
          </div>

          <div class="mb-3">
            <label class="form-label">Interest Rate (%)</label>
            <input v-model.number="form.approved_interest_rate" type="number" min="0" step="0.01" class="form-control" />
          </div>

          <div class="mb-3">
            <label class="form-label">Interest Basis</label>
            <select v-model="form.interest_basis" class="form-select">
              <option value="monthly">Monthly</option>
              <option value="once">Once</option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label">Repayment Mode</label>
            <select v-model="form.repayment_mode" class="form-select">
              <option value="installment">Installment</option>
              <option value="bullet">Bullet</option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label">Issued Date</label>
            <input v-model="form.issued_date" type="date" class="form-control" />
          </div>

          <div class="mb-3">
            <label class="form-label">Review Note</label>
            <textarea v-model="form.review_note" rows="2" class="form-control"></textarea>
          </div>

          <div>
            <label class="form-label">Rate Notes</label>
            <textarea v-model="form.rate_notes" rows="2" class="form-control"></textarea>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" :disabled="submitting" @click="$emit('close')">
            Close
          </button>
          <button type="button" class="btn btn-success" :disabled="submitting" @click="submit">
            <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
            Approve
          </button>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-backdrop fade show"></div>
</template>

<script>
import { approveLoanApplication } from "@/services/loanApplications";

export default {
  name: "ApproveLoanApplicationModal",
  props: {
    application: {
      type: Object,
      required: true,
    },
  },
  emits: ["close", "saved"],

  data() {
    return {
      submitting: false,
      error: "",
      form: {
        approved_amount: this.application?.requested_amount || "",
        approved_duration_months: this.application?.requested_duration_months || "",
        approved_interest_rate: this.application?.approved_interest_rate || 0,
        interest_basis: "monthly",
        repayment_mode: "installment",
        issued_date: "",
        review_note: "",
        rate_notes: "",
      },
    };
  },

  methods: {
    async submit() {
      this.submitting = true;
      this.error = "";

      try {
        await approveLoanApplication(this.application.id, this.form);
        this.$emit("saved");
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to approve application.";
      } finally {
        this.submitting = false;
      }
    },
  },
};
</script>