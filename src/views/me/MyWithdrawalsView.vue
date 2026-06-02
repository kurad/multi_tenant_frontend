<template>
  <div class="container py-4">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">My Withdrawal Requests</h3>
        <div class="text-muted small">
          Request partial withdrawals or leave the group.
        </div>
      </div>

      <button class="btn btn-primary" @click="openCreate">
        <i class="bi bi-plus-circle me-2"></i>New Request
      </button>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <div class="card shadow-sm border-0">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>#</th>
                <th>Type</th>
                <th>Requested</th>
                <th>Status</th>
                <th>Date</th>
                <th class="text-end"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in rows" :key="item.id">
                <td>{{ item.id }}</td>
                <td class="text-capitalize">{{ item.type }}</td>
                <td>{{ money(item.requested_amount) }}</td>
                <td>
                  <span class="badge text-capitalize" :class="statusClass(item.status)">
                    {{ item.status.replaceAll("_", " ") }}
                  </span>
                </td>
                <td>{{ formatDate(item.created_at) }}</td>
                <td class="text-end">
                  <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-secondary" @click="openDetails(item)">
                      Details
                    </button>

                    <button
                      v-if="canCancel(item)"
                      class="btn btn-outline-danger"
                      @click="cancelItem(item)"
                    >
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="6" class="text-center py-4 text-muted">
                  No withdrawal requests found.
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="6" class="text-center py-4 text-muted">
                  Loading requests...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <WithdrawalRequestModal
      v-if="showCreate"
      @close="closeCreate"
      @saved="onSaved"
    />

    <WithdrawalDetailsModal
      v-if="showDetails"
      :withdrawal-id="selectedId"
      @close="closeDetails"
    />
  </div>
</template>

<script>
import { listWithdrawals, cancelWithdrawal } from "@/services/withdrawals";
import WithdrawalRequestModal from "@/components/withdrawals/WithdrawalRequestModal.vue";
import WithdrawalDetailsModal from "@/components/withdrawals/WithdrawalDetailsModal.vue";

export default {
  name: "MyWithdrawalsView",
  components: {
    WithdrawalRequestModal,
    WithdrawalDetailsModal,
  },

  data() {
    return {
      loading: false,
      error: "",
      rows: [],
      showCreate: false,
      showDetails: false,
      selectedId: null,
    };
  },

  methods: {
    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await listWithdrawals();
        this.rows = Array.isArray(res.data?.data) ? res.data.data : [];
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load requests.";
      } finally {
        this.loading = false;
      }
    },

    openCreate() {
      this.showCreate = true;
    },

    closeCreate() {
      this.showCreate = false;
    },

    openDetails(item) {
      this.selectedId = item.id;
      this.showDetails = true;
    },

    closeDetails() {
      this.showDetails = false;
      this.selectedId = null;
    },

    async onSaved() {
      await this.load();
    },

    canCancel(item) {
      return item.status === "pending";
    },

    async cancelItem(item) {
      if (!confirm(`Cancel withdrawal request #${item.id}?`)) return;

      try {
        await cancelWithdrawal(item.id);
        await this.load();
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to cancel request.";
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
  },

  mounted() {
    this.load();
  },
};
</script>