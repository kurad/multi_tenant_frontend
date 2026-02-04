<template>
  <div class="modal fade" ref="modal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered" style="max-width: 520px;">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">Record manual penalty</h5>
          <button type="button" class="btn-close" @click="close"></button>
        </div>

        <div class="modal-body">
          <div v-if="error" class="alert alert-danger py-2">
            <i class="bi bi-exclamation-triangle me-1"></i>{{ error }}
          </div>

          <div class="mb-2">
            <label class="form-label small text-muted mb-1">Member ID</label>
            <input
              v-model.number="form.user_id"
              type="number"
              min="1"
              class="form-control form-control-sm"
              placeholder="Enter member ID (or select from penalties page filter)"
            />
            <div class="form-text">
              Tip: filter penalties by member first, then open this modal (it will prefill user_id).
            </div>
          </div>

          <div class="row g-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1">Amount (RWF)</label>
              <input v-model.number="form.amount" type="number" min="1" class="form-control form-control-sm" />
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1">Date (optional)</label>
              <input v-model="form.date" type="date" class="form-control form-control-sm" />
            </div>
          </div>

          <div class="mt-2">
            <label class="form-label small text-muted mb-1">Reason</label>
            <input v-model.trim="form.reason" type="text" class="form-control form-control-sm" placeholder="e.g. Meeting absence, misconduct…" />
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline-secondary btn-sm" @click="close" :disabled="loading">
            Cancel
          </button>
          <button class="btn btn-primary btn-sm" @click="save" :disabled="loading">
            <i class="bi bi-save me-1"></i>{{ loading ? "Saving…" : "Save penalty" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Modal } from "bootstrap";

import http from "@/services/http"; // adjust to your setup

export default {
  name: "ManualPenaltyModal",
  props: {
    preselectedUserId: { type: [Number, null], default: null },
  },

  data() {
    return {
      bsModal: null,
      loading: false,
      error: null,
      form: {
        user_id: null,
        amount: null,
        reason: "",
        date: null,
      },
    };
  },

  methods: {
    open() {
      this.error = null;
      this.form = {
        user_id: this.preselectedUserId || null,
        amount: null,
        reason: "",
        date: null,
      };

      if (!this.bsModal) {
        // Bootstrap modal instance
        // eslint-disable-next-line no-undef
        this.bsModal = new Modal(this.$refs.modal, { backdrop: "static" });
      }
      this.bsModal.show();
    },

    close() {
      this.error = null;
      if (this.bsModal) this.bsModal.hide();
    },

    async save() {
      this.error = null;

      // quick client validation
      if (!this.form.user_id) return (this.error = "Member ID is required.");
      if (!this.form.amount || this.form.amount <= 0) return (this.error = "Amount must be greater than 0.");
      if (!this.form.reason || this.form.reason.length < 3) return (this.error = "Reason is required (min 3 characters).");

      this.loading = true;

      try {
        const res = await http.post("/penalties/manual", this.form);
        this.$emit("saved", res.data?.data || null);
        this.close();
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to save penalty.";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
