<template>
  <div class="modal fade" id="payProfitDistributionsModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content modal-rounded">
        <div class="modal-header">
          <h5 class="modal-title">Pay Distributions</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" />
        </div>

        <div class="modal-body" v-if="cycle">
          <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

          <div class="border rounded-3 p-2 bg-light small">
            <div class="fw-semibold">
              Cycle #{{ cycle.id }} • {{ cycle.start_date }} → {{ cycle.end_date }}
            </div>
            <div class="text-muted">
              This will pay all <strong>pending</strong> distributions for this cycle.
            </div>
          </div>

          <div class="small text-muted mt-3">
            If there are cash distributions, the system will check group balance.
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal" :disabled="saving">
            Cancel
          </button>
          <button class="btn btn-success btn-sm" @click="submit" :disabled="saving || !cycle">
            <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
            Pay now
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { uiService } from "@/services/uiService";
import { profitCycleService } from "@/services/profitCycleService";

export default {
  name: "PayDistributionsModal",
  data() {
    return {
      cycle: null,
      saving: false,
      error: "",
    };
  },
  methods: {
    open(cycle) {
      this.cycle = cycle || null;
      this.error = "";
      uiService.showModal("payProfitDistributionsModal");
    },

    async submit() {
      if (!this.cycle?.id) return;

      this.error = "";
      this.saving = true;
      try {
        const res = await profitCycleService.pay(this.cycle.id);
        this.$emit("paid", res);
        uiService.hideModal("payProfitDistributionsModal");
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to pay distributions.";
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
