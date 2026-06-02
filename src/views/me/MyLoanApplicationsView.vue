<template>
  <div class="container py-4">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">My Loan Applications</h3>
        <div class="text-muted small">
          Submit, track and manage your loan requests.
        </div>
      </div>

      <button class="btn btn-primary" @click="openCreate">
        <i class="bi bi-plus-circle me-2"></i>Apply for Loan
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
                <th>Amount</th>
                <th>Duration</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Documents</th>
                <th>Date</th>
                <th class="text-end"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="app in rows" :key="app.id">
                <td>{{ app.id }}</td>
                <td>{{ money(app.requested_amount) }}</td>
                <td>{{ app.requested_duration_months }} months</td>
                <td>{{ app.purpose }}</td>
                <td>
                  <span class="badge text-capitalize" :class="statusClass(app.status)">
                    {{ app.status }}
                  </span>
                </td>
                <td>{{ app.documents?.length || 0 }}</td>
                <td>{{ formatDate(app.created_at) }}</td>
                <td class="text-end">
                  <div class="btn-group btn-group-sm flex-wrap">
                    <button
                      class="btn btn-outline-secondary"
                      @click="openDetails(app)"
                    >
                      Details
                    </button>

                    <button
                      v-if="canEdit(app)"
                      class="btn btn-outline-primary"
                      @click="openEdit(app)"
                    >
                      Edit
                    </button>

                    <button
                      v-if="canCancel(app)"
                      class="btn btn-outline-danger"
                      @click="cancelApplication(app)"
                    >
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="8" class="text-center py-4 text-muted">
                  No loan applications found.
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

    <LoanApplicationModal
      v-if="showModal"
      :initial="editing"
      @close="closeModal"
      @saved="onSaved"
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
  cancelLoanApplication,
} from "@/services/loanApplications";
import LoanApplicationModal from "@/components/loans/LoanApplicationModal.vue";
import LoanApplicationDetailsModal from "@/components/loans/LoanApplicationDetailsModal.vue";

export default {
  name: "MyLoanApplicationsView",
  components: {
    LoanApplicationModal,
    LoanApplicationDetailsModal,
  },

  data() {
    return {
      loading: false,
      error: "",
      rows: [],
      showModal: false,
      editing: null,
      showDetails: false,
      selectedId: null,
    };
  },

  methods: {
    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await listLoanApplications();
        this.rows = Array.isArray(res.data?.data) ? res.data.data : [];
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load applications.";
      } finally {
        this.loading = false;
      }
    },

    openCreate() {
      this.editing = null;
      this.showModal = true;
    },

    openEdit(app) {
      this.editing = { ...app };
      this.showModal = true;
    },

    closeModal() {
      this.showModal = false;
      this.editing = null;
    },

    openDetails(app) {
      this.selectedId = app.id;
      this.showDetails = true;
    },

    closeDetails() {
      this.showDetails = false;
      this.selectedId = null;
    },

    async onSaved() {
      await this.load();
    },

    async cancelApplication(app) {
      if (!confirm(`Cancel loan application #${app.id}?`)) return;

      try {
        await cancelLoanApplication(app.id);
        await this.load();
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to cancel application.";
      }
    },

    canEdit(app) {
      return ["pending", "needs_revision"].includes(app.status);
    },

    canCancel(app) {
      return ["pending", "needs_revision"].includes(app.status);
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