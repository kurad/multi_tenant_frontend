<template>
  <div>
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <h3 class="fw-bold mb-0">Contributions</h3>
        <div class="text-muted small">
          Manage contributions, missed payments and penalties.
        </div>
      </div>

      <div class="d-flex gap-2">
        <button class="btn btn-primary" @click="openRecordModal">
          <i class="bi bi-plus-lg me-2"></i>Record Contribution
        </button>
        <button class="btn btn-outline-danger" @click="openMissedModal">
          <i class="bi bi-x-circle me-2"></i>Mark Missed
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
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Member</label>
            <select v-model="filters.user_id" class="form-select">
              <option value="">All members</option>
              <option v-for="m in members" :key="m.id" :value="m.id">
                {{ m.name }} ({{ m.phone || "-" }})
              </option>
            </select>
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select">
              <option value="">All</option>
              <option value="paid">Paid</option>
              <option value="late">Late</option>
              <option value="missed">Missed</option>
            </select>
          </div>

          <div class="col-md-3 d-flex gap-2">
            <button class="btn btn-outline-secondary w-100" @click="applyFilters">
              <i class="bi bi-funnel me-2"></i>Apply
            </button>
            <button class="btn btn-outline-dark" @click="resetFilters" title="Reset">
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>

        <div class="row g-2 mt-1">
          <div class="col-md-10">
            <div class="text-muted small mt-4">
              Tip: Use <strong>Period</strong> when someone pays late but it is for a previous month.
              If a payment is large, backend will automatically carry the extra forward to next months.
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Records</strong>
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
                <th>Period</th>
                <th>Expected</th>
                <th>Paid</th>
                <th class="text-end">Amount</th>
                <th>Status</th>
                <th class="text-end">Penalty</th>
                <th class="text-muted">Recorded</th>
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

                <td>
                  <span class="badge text-bg-light border">{{ c.period_key || "-" }}</span>
                </td>

                <td>{{ niceDate(c.expected_date) }}</td>
                <td>{{ c.paid_date ? niceDate(c.paid_date) : "-" }}</td>
                <td class="text-end fw-semibold">{{ fmt(c.amount) }}</td>
                <td>
                  <span class="badge" :class="statusBadge(c.status)">{{ c.status }}</span>
                </td>
                <td class="text-end">
                  <span v-if="Number(c.penalty_amount) > 0" class="text-danger fw-semibold">
                    {{ fmt(c.penalty_amount) }}
                  </span>
                  <span v-else class="text-muted">—</span>
                </td>
                <td class="text-muted small">{{ niceDate(c.created_at) }}</td>
              </tr>

              <tr v-if="loading">
                <td colspan="9" class="text-center text-muted py-4">Loading...</td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="9" class="text-center text-muted py-4">
                  No contributions found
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

    <!-- Record Contribution Modal -->
    <div class="modal fade" id="recordContributionModal" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Record Contribution</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="alert alert-danger">{{ formError }}</div>

            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label">Member</label>
                <select v-model="recordForm.user_id" class="form-select">
                  <option value="">Select member</option>
                  <option v-for="m in members" :key="m.id" :value="m.id">
                    {{ m.name }} ({{ m.phone || "-" }})
                  </option>
                </select>
              </div>

              <!-- ✅ Opening balance gate -->
              <div v-if="recordForm.user_id && !selectedHasOpening" class="col-12">
                <div class="alert alert-warning py-2 mb-0">
                  <div class="fw-semibold">Opening balance not set for this member.</div>
                  <div class="small text-muted">
                    Set opening balance first, then you can record contributions.
                  </div>
                  <button class="btn btn-outline-primary btn-sm mt-2" type="button" @click="openOpeningForSelectedMember">
                    <i class="bi bi-wallet2 me-2"></i>Set Opening Balance
                  </button>
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">Amount</label>
                <input
                  v-model.number="recordForm.amount"
                  type="number"
                  class="form-control"
                  min="0"
                  :disabled="recordForm.user_id && !selectedHasOpening"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Period <span class="text-muted small">(required)</span>
                </label>
                <input
                  v-model="recordForm.period"
                  type="month"
                  class="form-control"
                  :disabled="recordForm.user_id && !selectedHasOpening"
                />
                <div class="text-muted small mt-1">
                  Month being paid for. If amount is large, extra will carry forward automatically.
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Expected Date <span class="text-muted small">(optional)</span>
                </label>
                <input
                  v-model="recordForm.expected_date"
                  type="date"
                  class="form-control"
                  :disabled="recordForm.user_id && !selectedHasOpening"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Paid Date</label>
                <input
                  v-model="recordForm.paid_date"
                  type="date"
                  class="form-control"
                  :disabled="recordForm.user_id && !selectedHasOpening"
                />
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
            <button
              class="btn btn-primary"
              :disabled="saving || (recordForm.user_id && !selectedHasOpening)"
              @click="submitRecord"
            >
              {{ saving ? "Saving..." : "Save" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Mark Missed Modal -->
    <div class="modal fade" id="markMissedModal" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Mark Missed Contribution</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="alert alert-danger">{{ formError }}</div>

            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label">Member</label>
                <select v-model="missedForm.user_id" class="form-select">
                  <option value="">Select member</option>
                  <option v-for="m in members" :key="m.id" :value="m.id">
                    {{ m.name }} ({{ m.phone || "-" }})
                  </option>
                </select>
              </div>

              <div class="col-md-6">
                <label class="form-label">Expected Date</label>
                <input v-model="missedForm.expected_date" type="date" class="form-control" />
                <div class="text-muted small mt-1">
                  Use the expected date of that month (usually due day). Period_key will be derived from this date.
                </div>
              </div>
            </div>

            <div class="text-muted small mt-2">
              This will create a "missed" record and apply the missed contribution penalty automatically.
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
            <button class="btn btn-danger" :disabled="saving" @click="submitMissed">
              {{ saving ? "Saving..." : "Mark Missed" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ✅ Opening Balance Modal (Existing Component) -->
    <OpeningBalanceModal
      ref="openingModal"
      :members="members"
      @saved="onOpeningSaved"
    />
  </div>
</template>

<script>
import http from "@/services/http";
import { Modal } from "bootstrap";
import OpeningBalanceModal from "@/components/OpeningBalanceModal.vue";

export default {
  name: "AdminContributions",
  components: { OpeningBalanceModal },

  data() {
    return {
      loading: false,
      saving: false,
      error: "",
      success: "",
      formError: "",

      members: [],

      // ✅ map: { [user_id]: true }
      openingByUserId: {},

      filters: {
        user_id: "",
        status: "",
        period: "",
        from: "",
        to: "",
        page: 1,
      },

      rows: [],
      pagination: {},

      recordForm: {
        user_id: "",
        amount: "",
        period: "",
        expected_date: "",
        paid_date: "",
      },

      missedForm: {
        user_id: "",
        expected_date: "",
      },

      recordModal: null,
      missedModal: null,
    };
  },

  computed: {
    selectedHasOpening() {
      const uid = Number(this.recordForm.user_id || 0);
      if (!uid) return true; // no member selected yet -> don't block
      return !!this.openingByUserId[uid];
    },
  },

  watch: {
    "recordForm.user_id"(newVal, oldVal) {
      if (!newVal || newVal === oldVal) return;
      // prevent accidental old inputs for a different member
      this.recordForm.amount = "";
      this.recordForm.expected_date = "";
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    // safer date formatting (avoids UTC shift)
    niceDate(dt) {
      if (!dt) return "-";
      const d = new Date(dt);
      if (isNaN(d.getTime())) return String(dt);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    },

    statusBadge(status) {
      return (
        {
          paid: "text-bg-success",
          late: "text-bg-warning",
          missed: "text-bg-danger",
        }[status] || "text-bg-secondary"
      );
    },

    monthKeyToday() {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, "0");
      return `${yyyy}-${mm}`;
    },

    async loadMembers() {
      const res = await http.get("/members", { params: { per_page: 200 } });
      this.members = res.data.data || res.data || [];
    },

    /**
     * ✅ Minimal openings loader: expects endpoint returns list of opening balances
     * If your endpoint name differs, change it here.
     * Output should include at least { user_id }.
     */
    async loadOpenings() {
      try {
        const res = await http.get("/opening-balances", { params: { per_page: 500 } });
        const rows = res.data.data || res.data || [];
        const map = {};
        (rows || []).forEach((r) => {
          const uid = Number(r.user_id || r.user?.id || 0);
          if (uid) map[uid] = true;
        });
        this.openingByUserId = map;
      } catch (e) {
        // If endpoint isn't available yet, just don't block (or keep empty to block—your choice)
        console.warn("Opening balances endpoint not available yet:", e?.response?.data?.message || e?.message);
        this.openingByUserId = {};
      }
    },

    async loadContributions() {
      this.loading = true;
      this.error = "";
      try {
        const params = {
          user_id: this.filters.user_id || undefined,
          status: this.filters.status || undefined,
          period: this.filters.period || undefined,
          from: this.filters.from || undefined,
          to: this.filters.to || undefined,
          page: this.filters.page || 1,
        };

        const res = await http.get("/contributions", { params });
        this.rows = res.data.data || [];
        this.pagination = res.data;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load contributions.";
      } finally {
        this.loading = false;
      }
    },

    applyFilters() {
      this.filters.page = 1;
      this.loadContributions();
    },

    resetFilters() {
      this.filters = { user_id: "", status: "", period: "", from: "", to: "", page: 1 };
      this.loadContributions();
    },

    goPage(p) {
      this.filters.page = p;
      this.loadContributions();
    },

    openRecordModal() {
      this.formError = "";
      const today = new Date();

      this.recordForm = {
        user_id: "",
        amount: "",
        period: this.monthKeyToday(),
        expected_date: "",
        paid_date: this.niceDate(today),
      };

      this.recordModal.show();
    },

    openMissedModal() {
      this.formError = "";

      // default expected date = today (admin can change to due day)
      this.missedForm = {
        user_id: "",
        expected_date: this.niceDate(new Date()),
      };

      this.missedModal.show();
    },

    // ✅ opens existing OpeningBalanceModal for the selected member
    openOpeningForSelectedMember() {
      const uid = Number(this.recordForm.user_id || 0);
      if (!uid) return;

      const member = this.members.find((m) => Number(m.id) === uid) || null;
      // call your modal API; adjust if your modal uses different method names
      // expected: openForMember(member, asOfPeriod?)
      if (this.$refs.openingModal?.openForMember) {
        this.$refs.openingModal.openForMember(member, this.recordForm.period || this.monthKeyToday());
      } else if (this.$refs.openingModal?.open) {
        // fallback generic open
        this.$refs.openingModal.open({ member, as_of_period: this.recordForm.period || this.monthKeyToday() });
      } else {
        console.warn("OpeningBalanceModal: expected method openForMember() or open()");
      }
    },

    // ✅ after saving opening, refresh openings and keep record modal open
    async onOpeningSaved() {
      await this.loadOpenings();
      this.success = "Opening balance saved. You can now record the contribution.";
    },

    async submitRecord() {
      this.saving = true;
      this.formError = "";
      this.success = "";

      try {
        const payload = {
          user_id: this.recordForm.user_id,
          amount: this.recordForm.amount,
          period: this.recordForm.period, // ✅ required
          expected_date: this.recordForm.expected_date || undefined,
          paid_date: this.recordForm.paid_date,
        };

        await http.post("/contributions", payload);

        this.recordModal.hide();
        this.success = "Contribution saved. Any extra amount is carried forward automatically.";
        await this.loadContributions();
      } catch (e) {
        this.formError = e?.response?.data?.message || "Failed to save contribution.";
      } finally {
        this.saving = false;
      }
    },

    async submitMissed() {
      this.saving = true;
      this.formError = "";
      this.success = "";

      try {
        const payload = {
          user_id: this.missedForm.user_id,
          expected_date: this.missedForm.expected_date,
        };

        await http.post("/contributions/missed", payload);

        this.missedModal.hide();
        this.success = "Missed contribution recorded successfully.";
        await this.loadContributions();
      } catch (e) {
        this.formError = e?.response?.data?.message || "Failed to mark missed.";
      } finally {
        this.saving = false;
      }
    },
  },

  async mounted() {
    this.recordModal = new Modal(document.getElementById("recordContributionModal"));
    this.missedModal = new Modal(document.getElementById("markMissedModal"));

    await this.loadMembers();
    await this.loadOpenings(); // ✅ important: enables the gating
    await this.loadContributions();
  },
};
</script>

<style scoped>
.kpi {
  border-radius: 14px;
}
</style>
