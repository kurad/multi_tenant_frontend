<template>
  <div class="modal fade" id="openProfitCycleModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content modal-rounded">
        <div class="modal-header">
          <h5 class="modal-title">Open Profit Cycle</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" />
        </div>

        <div class="modal-body">
          <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

          <div class="row g-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1">Start date</label>
              <input v-model="form.start_date" type="date" class="form-control form-control-sm" />
            </div>
            <div class="col-6">
              <label class="form-label small text-muted mb-1">End date</label>
              <input v-model="form.end_date" type="date" class="form-control form-control-sm" />
            </div>
          </div>

          <div class="small text-muted mt-2">
            Tip: Only one cycle can be open at a time.
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal" :disabled="saving">
            Close
          </button>
          <button class="btn btn-primary btn-sm" @click="submit" :disabled="saving || !canSubmit">
            <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
            Open cycle
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { uiService } from "@/services/uiService";
import { profitCycleService } from "@/services/profitCycleService";
import { formatService } from "@/services/formatService";

export default {
  name: "OpenCycleModal",
  data() {
    const today = new Date();
    const start = new Date(today);
    start.setDate(1);

    return {
      saving: false,
      error: "",
      form: {
        start_date: formatService.ymd(start),
        end_date: formatService.ymd(today),
      },
    };
  },
  computed: {
    canSubmit() {
      return !!this.form.start_date && !!this.form.end_date;
    },
  },
  methods: {
    open(defaults = null) {
      this.error = "";
      if (defaults?.start_date) this.form.start_date = defaults.start_date;
      if (defaults?.end_date) this.form.end_date = defaults.end_date;
      uiService.showModal("openProfitCycleModal");
    },

    async submit() {
      this.error = "";
      if (!this.canSubmit) return;

      this.saving = true;
      try {
        const res = await profitCycleService.open({
          start_date: this.form.start_date,
          end_date: this.form.end_date,
        });

        this.$emit("created", res);
        uiService.hideModal("openProfitCycleModal");
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to open profit cycle.";
      } finally {
        this.saving = false;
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
