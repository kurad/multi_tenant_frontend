<template>
  <div class="container-fluid py-4">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Withdrawal Requests</h3>
        <div class="text-muted small">Review, approve, reject, and pay withdrawal requests.</div>
      </div>
    </div>

    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2">
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select" @change="load">
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="queued_for_fy_close">Queued for FY Close</option>
              <option value="paid">Paid</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Type</label>
            <select v-model="filters.type" class="form-select" @change="load">
              <option value="">All</option>
              <option value="partial">Partial</option>
              <option value="exit">Exit</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <div class="card shadow-sm border-0">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>#</th>
                <th>Member</th>
                <th>Type</th>
                <th>Requested</th>
                <th>Status</th>
                <th>Reviewed By</th>
                <th class="text-end"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in rows" :key="item.id">
                <td>{{ item.id }}</td>
                <td>
                  {{ item.user?.name || "-" }}
                  <div v-if="item.user_id === currentUser?.id" class="small text-muted">
                    Your request
                  </div>
                </td>
                <td class="text-capitalize">{{ item.type }}</td>
                <td>{{ money(item.requested_amount) }}</td>
                <td>
                  <span class="badge text-capitalize" :class="statusClass(item.status)">
                    {{ item.status.replaceAll("_", " ") }}
                  </span>
                </td>
                <td>{{ item.reviewer?.name || "-" }}</td>
                <td class="text-end">
                  <div class="btn-group btn-group-sm flex-wrap">
                    <button class="btn btn-outline-secondary" @click="openDetails(item)">
                      Details
                    </button>

                    <button
                      v-if="canApprove(item)"
                      class="btn btn-outline-success"
                      @click="approveItem(item)"
                    >
                      Approve
                    </button>

                    <button
                      v-if="canReject(item)"
                      class="btn btn-outline-danger"
                      @click="rejectItem(item)"
                    >
                      Reject
                    </button>

                    <button
                      v-if="canPay(item)"
                      class="btn btn-outline-primary"
                      @click="payItem(item)"
                    >
                      Pay
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="7" class="text-center py-4 text-muted">
                  No withdrawal requests found.
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="7" class="text-center py-4 text-muted">
                  Loading requests...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <WithdrawalDetailsModal
      v-if="showDetails"
      :withdrawal-id="selectedId"
      @close="closeDetails"
    />
  </div>
</template>

<script>
import { getUser } from "@/services/auth";
import {
  listWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  payWithdrawal,
} from "@/services/withdrawals";
import WithdrawalDetailsModal from "@/components/withdrawals/WithdrawalDetailsModal.vue";

export default {
  name: "WithdrawalReviewView",
  components: {
    WithdrawalDetailsModal,
  },

  data() {
    return {
      currentUser: getUser(),
      loading: false,
      error: "",
      rows: [],
      filters: {
        status: "pending",
        type: "",
      },
      showDetails: false,
      selectedId: null,
    };
  },

  methods: {
    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await listWithdrawals(this.filters);
        this.rows = Array.isArray(res.data?.data) ? res.data.data : [];
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load requests.";
      } finally {
        this.loading = false;
      }
    },

    openDetails(item) {
      this.selectedId = item.id;
      this.showDetails = true;
    },

    closeDetails() {
      this.showDetails = false;
      this.selectedId = null;
    },

    canApprove(item) {
      if (item.user_id === this.currentUser?.id) return false;
      return item.status === "pending";
    },

    canReject(item) {
      if (item.user_id === this.currentUser?.id) return false;
      return ["pending", "approved", "queued_for_fy_close"].includes(item.status);
    },

    canPay(item) {
      if (item.user_id === this.currentUser?.id) return false;
      if (item.type === "partial") return item.status === "approved";
      if (item.type === "exit") return item.status === "queued_for_fy_close";
      return false;
    },

    async approveItem(item) {
      const note = prompt(`Optional review note for request #${item.id}`) || "";

      try {
        await approveWithdrawal(item.id, { note });
        await this.load();
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to approve request.";
      }
    },

    async rejectItem(item) {
      const reason = prompt(`Enter rejection reason for request #${item.id}`);
      if (!reason) return;

      try {
        await rejectWithdrawal(item.id, { reason });
        await this.load();
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to reject request.";
      }
    },

    async payItem(item) {
      const note = prompt(`Optional payment note for request #${item.id}`) || "";

      try {
        await payWithdrawal(item.id, { note });
        await this.load();
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to pay request.";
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
  },

  mounted() {
    this.load();
  },
};
</script>