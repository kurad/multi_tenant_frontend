<template>
  <div>
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <h3 class="fw-bold mb-0">Contribution Commitments</h3>
        <div class="text-muted small">
          Set fixed monthly contribution amounts per member (cycle-based).
        </div>
      </div>

      <div class="d-flex gap-2">
        <button class="btn btn-primary" @click="openSetModal">
          <i class="bi bi-plus-lg me-2"></i>Set Commitment
        </button>
        <button class="btn btn-outline-secondary" @click="openCheckModal">
          <i class="bi bi-search me-2"></i>Check Active (Period)
        </button>
      </div>
    </div>

    <div v-if="success" class="alert alert-success d-flex justify-content-between align-items-center">
      <div>{{ success }}</div>
      <button class="btn btn-sm btn-outline-success" @click="success = ''">OK</button>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- Filters -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">Member</label>
            <select v-model="filters.user_id" class="form-select">
              <option value="">All members</option>
              <option v-for="m in members" :key="m.id" :value="m.id">
                {{ m.name }} ({{ m.phone || "-" }})
              </option>
            </select>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select">
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div class="col-md-5 d-flex gap-2">
            <button class="btn btn-outline-secondary w-100" @click="applyFilters">
              <i class="bi bi-funnel me-2"></i>Apply
            </button>
            <button class="btn btn-outline-dark" @click="resetFilters" title="Reset">
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>

        <div class="text-muted small mt-3">
          Tip: Commitments are set for a whole cycle (e.g. 12 months). Members can contribute above their commitment,
          and extra will carry forward automatically during contribution recording.
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Commitments</strong>
        <div class="text-muted small">
          Total: <strong>{{ pagination.total || 0 }}</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>#</th>
                <th>Member</th>
                <th class="text-end">Amount / Month</th>
                <th>Cycle</th>
                <th>Status</th>
                <th>Activated</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in rows" :key="c.id">
                <td class="text-muted">{{ c.id }}</td>

                <td>
                  <div class="fw-semibold">{{ c.user?.name || "-" }}</div>
                  <div class="text-muted small">
                    {{ c.user?.phone || c.user?.email || "-" }}
                  </div>
                </td>

                <td class="text-end fw-semibold">{{ fmt(c.amount) }}</td>

                <td>
                  <span class="badge text-bg-light border me-1">
                    {{ c.cycle_start_period }}
                  </span>
                  →
                  <span class="badge text-bg-light border ms-1">
                    {{ c.cycle_end_period }}
                  </span>
                  <div class="text-muted small mt-1">
                    {{ c.cycle_months }} months
                  </div>
                </td>

                <td>
                  <span class="badge" :class="statusBadge(c.status)">
                    {{ c.status }}
                  </span>
                </td>

                <td class="text-muted small">
                  {{ c.activated_at ? niceDateTime(c.activated_at) : "-" }}
                </td>

                <td class="text-end">
                  <button
                    v-if="c.status === 'active'"
                    class="btn btn-sm btn-outline-danger"
                    :disabled="actionBusyId === c.id"
                    @click="expireCommitment(c)"
                  >
                    <i class="bi bi-ban me-1"></i>
                    {{ actionBusyId === c.id ? "..." : "Expire" }}
                  </button>

                  <button
                    class="btn btn-sm btn-outline-primary ms-2"
                    @click="openEditModal(c)"
                  >
                    <i class="bi bi-pencil-square me-1"></i>Edit
                  </button>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="7" class="text-center text-muted py-4">Loading...</td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="7" class="text-center text-muted py-4">
                  No commitments found
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div class="card-footer bg-white d-flex justify-content-between align-items-center">
        <div class="text-muted small">
          Page {{ pagination.current_page || 1 }} of {{ pagination.last_page || 1 }}
        </div>

        <div class="d-flex gap-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="!pagination.prev_page_url"
            @click="goPage((pagination.current_page || 1) - 1)"
          >
            Prev
          </button>
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="!pagination.next_page_url"
            @click="goPage((pagination.current_page || 1) + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Set / Edit Commitment Modal -->
    <div class="modal fade" id="setCommitmentModal" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{ setForm.id ? "Edit Commitment (Cycle)" : "Set Commitment (Cycle)" }}
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="alert alert-danger">{{ formError }}</div>

            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label">Member</label>
                <select v-model="setForm.user_id" class="form-select" :disabled="!!setForm.id">
                  <option value="">Select member</option>
                  <option v-for="m in members" :key="m.id" :value="m.id">
                    {{ m.name }} ({{ m.phone || "-" }})
                  </option>
                </select>
                <div v-if="setForm.id" class="text-muted small mt-1">
                  Member cannot be changed on edit. Create a new commitment for another member.
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">Amount per month</label>
                <input
                  v-model.number="setForm.amount"
                  type="number"
                  class="form-control"
                  min="0"
                />
                <div class="text-muted small mt-1">
                  Must be ≥ system minimum. This is the member’s fixed amount for the whole cycle.
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Start period <span class="text-muted small">(cycle start month)</span>
                </label>
                <input
                  v-model="setForm.start_period"
                  type="month"
                  class="form-control"
                  :disabled="!!setForm.id"
                />
                <div class="text-muted small mt-1">
                  Must be a cycle start month (backend enforces).
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">Notes</label>
                <input
                  v-model="setForm.note"
                  type="text"
                  class="form-control"
                  placeholder="Optional (frontend only)"
                />
              </div>
            </div>

            <div class="alert alert-warning mt-3 mb-0">
              <div class="fw-semibold mb-1">Important</div>
              <div class="small">
                Commitments can be changed only at cycle boundaries. If you set a wrong amount, edit it now.
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Cancel
            </button>
            <button class="btn btn-primary" :disabled="saving" @click="submitSet">
              {{ saving ? "Saving..." : "Save" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Check Active Commitment Modal -->
    <div class="modal fade" id="checkCommitmentModal" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Check Active Commitment</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="checkError" class="alert alert-danger">{{ checkError }}</div>

            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label">Member</label>
                <select v-model="checkForm.user_id" class="form-select">
                  <option value="">Select member</option>
                  <option v-for="m in members" :key="m.id" :value="m.id">
                    {{ m.name }} ({{ m.phone || "-" }})
                  </option>
                </select>
              </div>

              <div class="col-md-6">
                <label class="form-label">Period</label>
                <input v-model="checkForm.period" type="month" class="form-control" />
              </div>
            </div>

            <div class="mt-3">
              <button class="btn btn-outline-primary" :disabled="checking" @click="runCheck">
                <i class="bi bi-search me-2"></i>{{ checking ? "Checking..." : "Check" }}
              </button>
            </div>

            <div v-if="activeResult" class="card border-0 shadow-sm mt-3">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                  <div>
                    <div class="fw-semibold">Active Commitment Found</div>
                    <div class="text-muted small">
                      {{ activeResult.user?.name || "-" }} • Period {{ checkForm.period }}
                    </div>
                  </div>
                  <span class="badge text-bg-success">active</span>
                </div>

                <hr />

                <div class="row g-2">
                  <div class="col-md-4">
                    <div class="text-muted small">Amount / month</div>
                    <div class="fw-semibold">{{ fmt(activeResult.amount) }}</div>
                  </div>
                  <div class="col-md-4">
                    <div class="text-muted small">Cycle</div>
                    <div class="fw-semibold">
                      {{ activeResult.cycle_start_period }} → {{ activeResult.cycle_end_period }}
                    </div>
                  </div>
                  <div class="col-md-4">
                    <div class="text-muted small">Cycle months</div>
                    <div class="fw-semibold">{{ activeResult.cycle_months }}</div>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="checkedNoActive" class="alert alert-warning mt-3">
              No active commitment found for that member/period.
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import { Modal } from "bootstrap";

export default {
  data() {
    return {
      loading: false,
      saving: false,
      checking: false,
      actionBusyId: null,

      error: "",
      success: "",
      formError: "",
      checkError: "",

      members: [],

      filters: {
        user_id: "",
        status: "",
        page: 1,
      },

      rows: [],
      pagination: {},

      setForm: {
        id: null,          // frontend helper (not sent)
        user_id: "",
        amount: "",
        start_period: "",
        note: "",          // frontend only
      },

      checkForm: {
        user_id: "",
        period: "",
      },

      activeResult: null,
      checkedNoActive: false,

      setModal: null,
      checkModal: null,
    };
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    niceDateTime(dt) {
      if (!dt) return "-";
      const d = new Date(dt);
      if (isNaN(d.getTime())) return String(dt);
      return d.toLocaleString();
    },

    statusBadge(status) {
      return (
        {
          active: "text-bg-success",
          expired: "text-bg-secondary",
        }[status] || "text-bg-secondary"
      );
    },

    monthKeyToday() {
      const t = new Date();
      const yyyy = t.getFullYear();
      const mm = String(t.getMonth() + 1).padStart(2, "0");
      return `${yyyy}-${mm}`;
    },

    async loadMembers() {
      const res = await http.get("/members", { params: { per_page: 500 } });
      this.members = res.data.data || res.data || [];
    },

    async loadCommitments() {
      this.loading = true;
      this.error = "";
      try {
        const params = {
          user_id: this.filters.user_id || undefined,
          status: this.filters.status || undefined,
          page: this.filters.page || 1,
          per_page: 15,
        };

        const res = await http.get("/commitments", { params });
        this.rows = res.data.data || [];
        this.pagination = res.data;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load commitments.";
      } finally {
        this.loading = false;
      }
    },

    applyFilters() {
      this.filters.page = 1;
      this.loadCommitments();
    },

    resetFilters() {
      this.filters = { user_id: "", status: "", page: 1 };
      this.loadCommitments();
    },

    goPage(p) {
      this.filters.page = p;
      this.loadCommitments();
    },

    openSetModal() {
      this.formError = "";
      this.success = "";

      this.setForm = {
        id: null,
        user_id: "",
        amount: "",
        start_period: this.monthKeyToday(),
        note: "",
      };

      this.setModal.show();
    },

    openEditModal(row) {
      this.formError = "";
      this.success = "";

      // We can't change start_period/member on edit (backend rule),
      // so we keep them fixed from the record.
      this.setForm = {
        id: row.id,
        user_id: row.user_id,
        amount: Number(row.amount),
        start_period: row.cycle_start_period, // treat as cycle start
        note: "",
      };

      this.setModal.show();
    },

    async submitSet() {
      this.saving = true;
      this.formError = "";
      this.success = "";

      try {
        const payload = {
          user_id: this.setForm.user_id,
          amount: this.setForm.amount,
          start_period: this.setForm.start_period,
        };

        await http.post("/commitments", payload);

        this.setModal.hide();
        this.success = "Commitment saved successfully.";
        await this.loadCommitments();
      } catch (e) {
        // Laravel validation often returns { message, errors: { field: [] } }
        const msg = e?.response?.data?.message;
        const errs = e?.response?.data?.errors;

        if (errs) {
          const firstKey = Object.keys(errs)[0];
          this.formError = errs[firstKey]?.[0] || msg || "Failed to save commitment.";
        } else {
          this.formError = msg || "Failed to save commitment.";
        }
      } finally {
        this.saving = false;
      }
    },

    openCheckModal() {
      this.checkError = "";
      this.activeResult = null;
      this.checkedNoActive = false;

      this.checkForm = {
        user_id: "",
        period: this.monthKeyToday(),
      };

      this.checkModal.show();
    },

    async runCheck() {
      this.checking = true;
      this.checkError = "";
      this.activeResult = null;
      this.checkedNoActive = false;

      try {
        const params = {
          user_id: this.checkForm.user_id,
          period: this.checkForm.period,
        };

        const res = await http.get("/commitments/active", { params });

        const row = res.data?.data || null;
        if (row) {
          this.activeResult = row;
        } else {
          this.checkedNoActive = true;
        }
      } catch (e) {
        const msg = e?.response?.data?.message || "Failed to check active commitment.";
        this.checkError = msg;
      } finally {
        this.checking = false;
      }
    },

    async expireCommitment(row) {
      if (!row?.id) return;

      const ok = confirm("Expire this commitment? This will stop it from being used for future periods.");
      if (!ok) return;

      this.actionBusyId = row.id;
      this.error = "";
      this.success = "";

      try {
        await http.post(`/commitments/${row.id}/expire`);
        this.success = "Commitment expired.";
        await this.loadCommitments();
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to expire commitment.";
      } finally {
        this.actionBusyId = null;
      }
    },
  },

  async mounted() {
    this.setModal = new Modal(document.getElementById("setCommitmentModal"));
    this.checkModal = new Modal(document.getElementById("checkCommitmentModal"));

    await this.loadMembers();
    await this.loadCommitments();
  },
};
</script>

<style scoped>
/* keep your look clean; no special styles required */
</style>
