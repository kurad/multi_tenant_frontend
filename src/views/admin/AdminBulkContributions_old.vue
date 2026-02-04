<template>
  <div>
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <h3 class="fw-bold mb-0">Monthly Bulk Contributions</h3>
        <div class="text-muted small">
          Enter contributions for a selected period. Overpayments are automatically carried forward and returned as allocations.
        </div>
      </div>

      <div class="d-flex gap-2 align-items-end">
        <div>
          <label class="form-label small text-muted mb-1">Period</label>
          <input v-model="period" type="month" class="form-control form-control-sm" />
        </div>

        <button class="btn btn-outline-secondary btn-sm mt-4" @click="preview" :disabled="loading || !period">
          <i class="bi bi-eye me-1"></i>{{ loading ? "Loading..." : "Preview" }}
        </button>

        <button class="btn btn-primary btn-sm mt-4" @click="openConfirm" :disabled="saving || submitItems.length === 0">
          <i class="bi bi-upload me-1"></i>{{ saving ? "Processing..." : "Submit Bulk" }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- Batch Controls -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Default Expected Date (recommended)</label>
            <input v-model="defaults.expected_date" type="date" class="form-control" />
            <div class="text-muted small mt-1">
              Used for all rows unless you override per member.
            </div>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Default Paid Date (for paid rows)</label>
            <input v-model="defaults.paid_date" type="date" class="form-control" />
            <div class="text-muted small mt-1">
              Required if any row is marked paid.
            </div>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Search member</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-search"></i></span>
              <input v-model="q" class="form-control" placeholder="Name / phone / email" />
            </div>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Actions</label>
            <div class="d-flex gap-2">
              <button class="btn btn-outline-dark w-100" @click="fillCommitted" :disabled="rows.length === 0">
                Fill committed
              </button>
              <button class="btn btn-outline-secondary" @click="clearInputs" :disabled="rows.length === 0" title="Clear">
                <i class="bi bi-eraser"></i>
              </button>
            </div>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2 mt-3">
          <span class="badge text-bg-light border">
            Entries ready: <strong class="ms-1">{{ submitItems.length }}</strong>
          </span>
          <span class="badge text-bg-light border">
            Existing records: <strong class="ms-1">{{ existingCount }}</strong>
          </span>
          <span class="badge text-bg-light border">
            Missing commitments: <strong class="ms-1">{{ missingCommitmentCount }}</strong>
          </span>
        </div>

        <div class="text-muted small mt-2">
          Notes:
          <ul class="mb-0">
            <li>
              Existing record + new amount will top-up that period and carry extra forward.
            </li>
            <li>
              Members with <strong>no commitment</strong> may be rejected by backend depending on your rules.
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Preview Table -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Preview</strong>
        <div class="text-muted small">
          Showing <strong>{{ filteredRows.length }}</strong> members
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 30%;">Member</th>
                <th style="width: 12%;">Committed</th>
                <th style="width: 16%;">Existing</th>
                <th style="width: 14%;">Amount</th>
                <th style="width: 10%;">Missed</th>
                <th style="width: 18%;">Overrides</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="r in filteredRows" :key="r.user.id" :class="rowClass(r)">
                <td>
                  <div class="fw-semibold">{{ r.user.name }}</div>
                  <div class="text-muted small">
                    {{ r.user.phone || r.user.email || "-" }}
                  </div>

                  <div v-if="r.ui.warning" class="small text-warning mt-1">
                    <i class="bi bi-exclamation-triangle me-1"></i>{{ r.ui.warning }}
                  </div>
                  <div v-if="r.ui.error" class="small text-danger mt-1">
                    <i class="bi bi-x-circle me-1"></i>{{ r.ui.error }}
                  </div>
                </td>

                <td>
                  <span v-if="r.commitment_amount != null" class="badge text-bg-light border">
                    {{ fmt(r.commitment_amount) }}
                  </span>
                  <div v-else class="text-muted small">
                    — <span class="ms-1 badge text-bg-warning">No commitment</span>
                  </div>
                </td>

                <td>
                  <div v-if="r.existing" class="small">
                    <span class="badge" :class="statusBadge(r.existing.status)">
                      {{ r.existing.status }}
                    </span>
                    <div class="text-muted mt-1">
                      {{ fmt(r.existing.amount) }} RWF
                      <span v-if="r.existing.paid_date" class="ms-1">• {{ r.existing.paid_date }}</span>
                    </div>
                  </div>
                  <span v-else class="text-muted small">—</span>
                </td>

                <td>
                  <input
                    v-model.number="r.input.amount"
                    type="number"
                    min="0"
                    class="form-control form-control-sm"
                    :disabled="r.input.missed"
                    @input="validateRow(r)"
                    placeholder="0"
                  />
                </td>

                <td>
                  <div class="form-check">
                    <input
                      class="form-check-input"
                      type="checkbox"
                      v-model="r.input.missed"
                      :id="'missed_' + r.user.id"
                      @change="onToggleMissed(r)"
                    />
                    <label class="form-check-label small" :for="'missed_' + r.user.id">Missed</label>
                  </div>
                </td>

                <td>
                  <div class="d-flex gap-2 align-items-center">
                    <div class="form-check mb-0">
                      <input
                        class="form-check-input"
                        type="checkbox"
                        v-model="r.input.use_overrides"
                        :id="'ovr_' + r.user.id"
                        @change="validateRow(r)"
                      />
                      <label class="form-check-label small" :for="'ovr_' + r.user.id">Override</label>
                    </div>

                    <button
                      class="btn btn-outline-secondary btn-sm"
                      type="button"
                      :disabled="!r.input.use_overrides"
                      @click="r.ui.showOverrides = !r.ui.showOverrides"
                    >
                      <i class="bi bi-sliders"></i>
                    </button>
                  </div>

                  <div v-if="r.input.use_overrides && r.ui.showOverrides" class="mt-2 border rounded p-2 bg-light">
                    <div class="row g-2">
                      <div class="col-6">
                        <label class="form-label small text-muted mb-1">Paid date</label>
                        <input v-model="r.input.paid_date" type="date" class="form-control form-control-sm" :disabled="r.input.missed" @change="validateRow(r)" />
                      </div>
                      <div class="col-6">
                        <label class="form-label small text-muted mb-1">Expected date</label>
                        <input v-model="r.input.expected_date" type="date" class="form-control form-control-sm" @change="validateRow(r)" />
                      </div>
                    </div>
                    <div class="text-muted small mt-1">
                      If empty, defaults will apply.
                    </div>
                  </div>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="6" class="text-center text-muted py-4">Loading preview...</td>
              </tr>

              <tr v-if="!loading && filteredRows.length === 0">
                <td colspan="6" class="text-center text-muted py-4">No members found</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-footer bg-white d-flex justify-content-between align-items-center">
        <div class="text-muted small">
          Ready to submit: <strong>{{ submitItems.length }}</strong>
        </div>

        <button class="btn btn-primary btn-sm" @click="openConfirm" :disabled="saving || submitItems.length === 0">
          <i class="bi bi-upload me-1"></i>{{ saving ? "Processing..." : "Submit Bulk" }}
        </button>
      </div>
    </div>

    <!-- Confirmation Modal -->
    <div class="modal fade" id="bulkConfirmModal" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Confirm Bulk Submission</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div class="alert alert-info mb-3">
              <div class="fw-semibold">You are about to submit:</div>
              <ul class="mb-0">
                <li><strong>Period:</strong> {{ period }}</li>
                <li><strong>Rows:</strong> {{ submitItems.length }}</li>
                <li><strong>Paid rows:</strong> {{ submitPaidCount }} • <strong>Missed rows:</strong> {{ submitMissedCount }}</li>
                <li><strong>Default Paid Date:</strong> {{ defaults.paid_date || "—" }}</li>
                <li><strong>Default Expected Date:</strong> {{ defaults.expected_date || "—" }}</li>
              </ul>
              <div class="small text-muted mt-2">
                Overpayments will be allocated to future months automatically and returned as allocations.
              </div>
            </div>

            <div v-if="blockingIssues.length" class="alert alert-danger mt-3">
              <div class="fw-semibold">Fix these before submitting:</div>
              <ul class="mb-0">
                <li v-for="(b, idx) in blockingIssues" :key="idx">{{ b }}</li>
              </ul>
            </div>

            <div class="small text-muted mt-3">Sample (first 8 rows)</div>
            <div class="table-responsive">
              <table class="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>User</th>
                    <th class="text-end">Amount</th>
                    <th>Missed</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(it, idx) in submitItems.slice(0, 8)" :key="idx">
                    <td>#{{ it.user_id }}</td>
                    <td class="text-end">{{ fmt(it.amount) }}</td>
                    <td>{{ it.missed ? "Yes" : "No" }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
            <button class="btn btn-primary" :disabled="saving || blockingIssues.length > 0" @click="submit">
              {{ saving ? "Processing..." : "Confirm & Submit" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Results -->
    <div v-if="result" class="card shadow-sm border-0 mt-3">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Bulk Result</strong>
        <span class="badge text-bg-light border">Period: {{ result.period }}</span>
      </div>

      <div class="card-body">
        <div class="row g-2">
          <div class="col-md-3">
            <div class="text-muted small">Rows</div>
            <div class="fs-5 fw-bold">{{ result.totals.rows }}</div>
          </div>
          <div class="col-md-3">
            <div class="text-muted small">OK</div>
            <div class="fs-5 fw-bold text-success">{{ result.totals.ok }}</div>
          </div>
          <div class="col-md-3">
            <div class="text-muted small">Failed</div>
            <div class="fs-5 fw-bold text-danger">{{ result.totals.failed }}</div>
          </div>
          <div class="col-md-3">
            <div class="text-muted small">Amount Sum</div>
            <div class="fs-5 fw-bold">{{ fmt(result.totals.amount_sum) }} RWF</div>
          </div>
        </div>

        <div v-if="(result.errors || []).length" class="mt-3">
          <div class="fw-semibold mb-1">Errors</div>
          <ul class="mb-0">
            <li v-for="(e, idx) in result.errors" :key="idx">
              <span class="fw-semibold">User #{{ e.user_id }}:</span> {{ e.message }}
            </li>
          </ul>
        </div>

        <div v-if="paidSuccesses.length" class="mt-4">
          <div class="fw-semibold mb-2">Allocations returned (for paid rows)</div>

          <div v-for="(s, idx) in paidSuccesses" :key="idx" class="mb-3">
            <div class="d-flex justify-content-between align-items-center">
              <div class="fw-semibold">
                User #{{ s.user_id }} • Paid {{ fmt(s.amount) }} RWF
              </div>
              <span class="badge text-bg-light border">{{ s.period_key }}</span>
            </div>

            <div v-if="(s.allocations || []).length" class="table-responsive mt-2">
              <table class="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th class="text-end">Allocated</th>
                    <th>Status</th>
                    <th class="text-end">Penalty</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(a, j) in s.allocations" :key="j">
                    <td><span class="badge text-bg-light border">{{ a.period_key }}</span></td>
                    <td class="text-end fw-semibold">{{ fmt(a.amount) }} RWF</td>
                    <td><span class="badge" :class="statusBadge(a.status)">{{ a.status }}</span></td>
                    <td class="text-end">
                      <span v-if="Number(a.penalty_amount) > 0" class="text-danger fw-semibold">
                        {{ fmt(a.penalty_amount) }}
                      </span>
                      <span v-else class="text-muted">—</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-else class="text-muted small mt-1">No allocations returned.</div>

            <hr v-if="idx < paidSuccesses.length - 1" />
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
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");

    return {
      period: `${yyyy}-${mm}`,
      loading: false,
      saving: false,
      error: "",

      q: "",
      rows: [],

      defaults: {
        expected_date: "",          // will be filled from preview
        paid_date: `${yyyy}-${mm}-${dd}`,
      },

      confirmModal: null,
      result: null,
    };
  },

  computed: {
    filteredRows() {
      const q = (this.q || "").trim().toLowerCase();
      if (!q) return this.rows;

      return (this.rows || []).filter((r) => {
        const u = r.user || {};
        const hay = `${u.name || ""} ${u.phone || ""} ${u.email || ""}`.toLowerCase();
        return hay.includes(q);
      });
    },

    submitItems() {
      return (this.rows || [])
        .filter((r) => {
          const missed = !!r.input.missed;
          const amount = Number(r.input.amount || 0);
          return missed || amount > 0;
        })
        .map((r) => {
          const it = {
            user_id: r.user.id,
            amount: Number(r.input.amount || 0),
            missed: !!r.input.missed,
          };

          // only include overrides if enabled and filled
          if (r.input.use_overrides) {
            if (r.input.paid_date) it.paid_date = r.input.paid_date;
            if (r.input.expected_date) it.expected_date = r.input.expected_date;
          }

          return it;
        });
    },

    submitPaidCount() {
      return this.submitItems.filter((x) => !x.missed && Number(x.amount) > 0).length;
    },

    submitMissedCount() {
      return this.submitItems.filter((x) => x.missed || Number(x.amount) <= 0).length;
    },

    existingCount() {
      return (this.rows || []).filter((r) => !!r.existing).length;
    },

    missingCommitmentCount() {
      return (this.rows || []).filter((r) => r.commitment_amount == null).length;
    },

    paidSuccesses() {
      const s = this.result?.success || [];
      return s.filter((x) => x.action === "paid");
    },

    blockingIssues() {
      const issues = [];

      if (!this.period) issues.push("Select a period.");

      const anyRowErrors = (this.rows || []).some((r) => !!r.ui.error);
      if (anyRowErrors) issues.push("Fix rows highlighted with errors.");

      // If there is any paid row, default paid_date must exist OR overridden per row
      const missingPaid = this.submitItems.some((it) => {
        if (it.missed) return false;
        if (Number(it.amount) <= 0) return true;

        // paid_date can come from row override OR global default
        const paid = it.paid_date || this.defaults.paid_date;
        return !paid;
      });
      if (missingPaid) issues.push("Paid rows require a Paid Date (set Default Paid Date or override per member).");

      // expected_date is optional (backend can compute), but if you require it in request validation,
      // then this should be required:
      // if (!this.defaults.expected_date) issues.push("Default Expected Date is required.");

      return issues;
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    statusBadge(status) {
      return (
        {
          paid: "text-bg-success",
          late: "text-bg-warning",
          missed: "text-bg-danger",
          partial: "text-bg-info",
        }[status] || "text-bg-secondary"
      );
    },

    rowClass(r) {
      if (r.ui.error) return "table-danger";
      if (r.commitment_amount == null) return "table-warning";
      if (r.existing) return "table-light";
      return "";
    },

    validateRow(r) {
      r.ui.error = "";
      r.ui.warning = "";

      const missed = !!r.input.missed;
      const amount = Number(r.input.amount || 0);

      if (!missed && amount < 0) {
        r.ui.error = "Amount cannot be negative.";
        return;
      }

      if (!missed && amount > 0) {
        // paid date must exist from either override or defaults
        const paid = (r.input.use_overrides ? r.input.paid_date : null) || this.defaults.paid_date;
        if (!paid) {
          r.ui.error = "Paid Date is required for paid rows.";
          return;
        }
      }

      if (r.commitment_amount == null) {
        r.ui.warning = "No commitment found for this member in this period (backend may reject).";
      }

      if (r.existing && !missed && amount > 0) {
        r.ui.warning = "Existing record found — this entry will top-up and may carry extra forward.";
      }
    },

    onToggleMissed(r) {
      if (r.input.missed) {
        r.input.amount = 0;
      }
      this.validateRow(r);
    },

    fillCommitted() {
      (this.rows || []).forEach((r) => {
        if (r.input.missed) return;
        if (r.commitment_amount == null) return;

        if (Number(r.input.amount || 0) > 0) return;

        r.input.amount = Number(r.commitment_amount);
        this.validateRow(r);
      });
    },

    clearInputs() {
      (this.rows || []).forEach((r) => {
        r.input.amount = 0;
        r.input.missed = false;
        r.input.use_overrides = false;
        r.input.paid_date = "";
        r.input.expected_date = "";
        r.ui.error = "";
        r.ui.warning = "";
        r.ui.showOverrides = false;
      });
      this.result = null;
    },

    async preview() {
      this.loading = true;
      this.error = "";
      this.result = null;

      try {
        const res = await http.get("/contributions/bulk/preview", {
          params: { period: this.period },
        });

        // use backend default expected date for UI
        const expectedDefault = res.data.expected_date_default || "";
        if (!this.defaults.expected_date) {
          this.defaults.expected_date = expectedDefault;
        }

        this.rows = (res.data.rows || []).map((r) => {
          const row = {
            ...r,
            input: {
              amount: 0,
              missed: false,

              // overrides disabled by default
              use_overrides: false,
              paid_date: "",
              expected_date: "",
            },
            ui: { error: "", warning: "", showOverrides: false },
          };

          if (row.commitment_amount == null) {
            row.ui.warning = "No commitment found for this member in this period (backend may reject).";
          }

          return row;
        });
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load preview.";
      } finally {
        this.loading = false;
      }
    },

    openConfirm() {
      (this.rows || []).forEach((r) => this.validateRow(r));
      this.confirmModal.show();
    },

    async submit() {
      this.saving = true;
      this.error = "";
      this.result = null;

      try {
        const payload = {
          period: this.period,
          paid_date: this.defaults.paid_date || null,
          expected_date: this.defaults.expected_date || null,
          items: this.submitItems,
        };

        const res = await http.post("/contributions/bulk", payload);

        this.result = res.data.data || null;

        this.confirmModal.hide();

        // reload preview so existing reflects changes
        await this.preview();
      } catch (e) {
        this.error = e?.response?.data?.message || "Bulk processing failed.";
      } finally {
        this.saving = false;
      }
    },
  },

  mounted() {
    this.confirmModal = new Modal(document.getElementById("bulkConfirmModal"));
    this.preview();
  },
};
</script>

<style scoped>
.table td,
.table th {
  vertical-align: middle;
}
</style>
