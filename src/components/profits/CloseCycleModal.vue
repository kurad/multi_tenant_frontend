<template>
  <div class="modal fade" id="closeProfitCycleModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content modal-rounded">
        <div class="modal-header">
          <h5 class="modal-title">Close Profit Cycle</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" />
        </div>

        <div class="modal-body" v-if="cycle">
          <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

          <div class="border rounded-3 p-2 bg-light small">
            <div class="fw-semibold">
              Cycle #{{ cycle.id }} • {{ cycle.start_date }} → {{ cycle.end_date }}
            </div>
            <div class="text-muted">
              Status: <span class="fw-semibold">{{ cycle.status }}</span>
              <span v-if="cycle.total_profit != null">
                • Profit: <span class="fw-semibold">{{ fmt(cycle.total_profit) }}</span> RWF
              </span>
            </div>
          </div>

          <div class="row g-2 mt-3">
            <div class="col-6">
              <label class="form-label small text-muted mb-1">Distribution type</label>
              <select v-model="form.distribution_type" class="form-select form-select-sm">
                <option value="cash">Cash</option>
                <option value="savings">Savings</option>
              </select>
              <div class="form-text">
                Cash = payout (requires group cash). Savings = credited to member savings.
              </div>
            </div>

            <div class="col-6 d-flex align-items-end">
              <div class="form-check">
                <input id="autoPay" class="form-check-input" type="checkbox" v-model="form.auto_pay" />
                <label class="form-check-label" for="autoPay">Auto-pay immediately</label>
              </div>
            </div>
          </div>

          <div class="small text-muted mt-3">
            Closing computes profit, generates distributions, and optionally pays them.
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal" :disabled="saving">
            Cancel
          </button>
          <button class="btn btn-danger btn-sm" @click="submit" :disabled="saving || !cycle">
            <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
            Close cycle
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
  name: "CloseCycleModal",
  data() {
    return {
      cycle: null,
      saving: false,
      error: "",
      form: {
        distribution_type: "savings",
        auto_pay: false,
      },
    };
  },
  methods: {
    fmt(n) {
      return formatService.money(n);
    },

    open(cycle, defaults = null) {
      this.cycle = cycle || null;
      this.error = "";
      if (defaults?.distribution_type) this.form.distribution_type = defaults.distribution_type;
      if (typeof defaults?.auto_pay === "boolean") this.form.auto_pay = defaults.auto_pay;

      uiService.showModal("closeProfitCycleModal");
    },

    async submit() {
      if (!this.cycle?.id) return;

      this.error = "";
      this.saving = true;
      try {
        const res = await profitCycleService.close(this.cycle.id, {
          distribution_type: this.form.distribution_type,
          auto_pay: this.form.auto_pay,
        });

        this.$emit("closed", res);
        uiService.hideModal("closeProfitCycleModal");
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to close cycle.";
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
