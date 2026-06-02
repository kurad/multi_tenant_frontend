<template>
  <div class="container-fluid py-4">
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">Loan Applications</h3>
        <div class="text-muted small">
          Review member loan requests and take action.
        </div>
      </div>
    </div>

    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2">
          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select" @change="load">
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="needs_revision">Needs revision</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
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
                <th>Requested Amount</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Documents</th>
                <th>Reviewed By</th>
                <th class="text-end"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="app in rows" :key="app.id">
                <td>{{ app.id }}</td>
                <td>{{ app.user?.name || "-" }}</td>
                <td>{{ money(app.requested_amount) }}</td>
                <td>{{ app.requested_duration_months }} months</td>
                <td>
                  <span
                    class="badge text-capitalize"
                    :class="statusClass(app.status)"
                  >
                    {{ app.status }}
                  </span>
                </td>
                <td>{{ app.documents?.length || 0 }}</td>
                <td>{{ app.reviewer?.name || "-" }}</td>
                <td class="text-end">
                  <div class="btn-group btn-group-sm flex-wrap">
                    <button
                      class="btn btn-outline-secondary"
                      @click="openDetails(app)"
                    >
                      Details
                    </button>

                    <button
                      v-if="canReview(app)"
                      class="btn btn-outline-success"
                      @click="openApprove(app)"
                    >
                      Approve
                    </button>

                    <button
                      v-if="canReview(app)"
                      class="btn btn-outline-warning"
                      @click="requestRevisionAction(app)"
                    >
                      Revision
                    </button>

                    <button
                      v-if="canReview(app)"
                      class="btn btn-outline-danger"
                      @click="rejectAction(app)"
                    >
                      Reject
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="8" class="text-center py-4 text-muted">
                  No applications found.
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="8" class="text-center py-4 text-muted">
                  Loading applications...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <ApproveLoanApplicationModal
      v-if="showApprove"
      :application="selected"
      @close="closeApprove"
      @saved="onReviewed"
    />

    <LoanApplicationDetailsModal
      v-if="showDetails"
      :application-id="selectedId"
      @close="closeDetails"
    />
  </div>
</template>

<script>
import {
  listLoanApplications,
  rejectLoanApplication,
  requestLoanApplicationRevision,
} from "@/services/loanApplications";
import ApproveLoanApplicationModal from "@/components/loans/ApproveLoanApplicationModal.vue";
import LoanApplicationDetailsModal from "@/components/loans/LoanApplicationDetailsModal.vue";
import { getUser } from "@/services/auth";
export default {
  name: "LoanApplicationsReviewView",
  components: {
    ApproveLoanApplicationModal,
    LoanApplicationDetailsModal,
  },

  data() {
    return {
      currentUser: getUser(),
      loading: false,
      error: "",
      rows: [],
      filters: {
        status: "pending",
      },
      showApprove: false,
      selected: null,
      showDetails: false,
      selectedId: null,
    };
  },

  methods: {
    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await listLoanApplications(this.filters);
        this.rows = Array.isArray(res.data?.data) ? res.data.data : [];
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to load applications.";
      } finally {
        this.loading = false;
      }
    },

    canReview(app) {
      if (!["pending", "needs_revision"].includes(app.status)) return false;
      if (app.user_id === this.currentUser.id) return false;
      return true;
    },

    openApprove(app) {
      this.selected = app;
      this.showApprove = true;
    },

    closeApprove() {
      this.showApprove = false;
      this.selected = null;
    },

    openDetails(app) {
      this.selectedId = app.id;
      this.showDetails = true;
    },

    closeDetails() {
      this.showDetails = false;
      this.selectedId = null;
    },

    async onReviewed() {
      this.closeApprove();
      await this.load();
    },

    async rejectAction(app) {
      const reason = prompt(
        `Enter rejection reason for application #${app.id}`,
      );
      if (!reason) return;

      try {
        await rejectLoanApplication(app.id, { reason });
        await this.load();
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to reject application.";
      }
    },

    async requestRevisionAction(app) {
      const note = prompt(`Enter revision note for application #${app.id}`);
      if (!note) return;

      try {
        await requestLoanApplicationRevision(app.id, { note });
        await this.load();
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to request revision.";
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
  },

  mounted() {
    this.load();
  },
};
</script>
