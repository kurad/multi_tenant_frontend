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
        <button class="btn btn-outline-primary" @click="openPayrollModal">
          <i class="bi bi-upload me-2"></i>Import Payroll
        </button>

        <button class="btn btn-primary" @click="openRecordModal">
          <i class="bi bi-plus-lg me-2"></i>Record Contribution
        </button>
        <button class="btn btn-outline-danger" @click="openMissedModal">
          <i class="bi bi-x-circle me-2"></i>Mark Missed
        </button>
      </div>
    </div>

    <div
      v-if="success"
      class="alert alert-success d-flex justify-content-between align-items-center"
    >
      <div>{{ success }}</div>
      <button class="btn btn-sm btn-outline-success" @click="success = ''">
        OK
      </button>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- Filters -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1"
              >Financial Year</label
            >
            <select
              v-model="filters.financial_year_rule_id"
              class="form-select"
              @change="onFyChanged"
            >
              <option v-for="fy in financialYears" :key="fy.id" :value="fy.id">
                {{ fy.year_key }} {{ fy.is_active ? "(active)" : "" }}
              </option>
            </select>
          </div>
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

          <!-- Period filter -->
          <!-- <div class="col-md-2">
            <label class="form-label small text-muted mb-1">Period</label>
            <input v-model="filters.period" type="month" class="form-control" />
          </div> -->

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1"
              >From (expected)</label
            >
            <input v-model="filters.from" type="date" class="form-control" />
          </div>

          <div class="col-md-3 d-flex gap-2">
            <button
              class="btn btn-outline-secondary w-100"
              @click="applyFilters"
            >
              <i class="bi bi-funnel me-2"></i>Apply
            </button>
            <button
              class="btn btn-outline-dark"
              @click="resetFilters"
              title="Reset"
            >
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>

        <div class="row g-2 mt-1">
          <div class="col-md-2">
            <label class="form-label small text-muted mb-1"
              >To (expected)</label
            >
            <input v-model="filters.to" type="date" class="form-control" />
          </div>
          
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex justify-content-between align-items-center"
      >
        <strong>Records</strong>
        <div class="text-muted small">
          Total: <strong>{{ pagination.total || 0 }}</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <div class="text-muted small">
                FY:
                <strong>
                  {{
                    financialYears.find(
                      (f) => f.id === filters.financial_year_rule_id,
                    )?.year_key || "-"
                  }}
                </strong>
                · Total: <strong>{{ pagination.total || 0 }}</strong>
              </div>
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
                  <span class="badge text-bg-light border">{{
                    c.period_key || "-"
                  }}</span>
                </td>

                <td>{{ niceDate(c.expected_date) }}</td>
                <td>{{ c.paid_date ? niceDate(c.paid_date) : "-" }}</td>
                <td class="text-end fw-semibold">{{ fmt(c.amount) }}</td>
                <td>
                  <span class="badge" :class="statusBadge(c.status)">
                    {{ c.status }}
                  </span>
                </td>
                <td class="text-end">
                  <span
                    v-if="Number(c.penalty_amount) > 0"
                    class="text-danger fw-semibold"
                  >
                    {{ fmt(c.penalty_amount) }}
                  </span>
                  <span v-else class="text-muted">—</span>
                </td>
                <td class="text-muted small">{{ niceDate(c.created_at) }}</td>
              </tr>

              <tr v-if="loading">
                <td colspan="9" class="text-center text-muted py-4">
                  Loading...
                </td>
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
      <div
        class="card-footer bg-white d-flex justify-content-between align-items-center"
      >
        <div class="text-muted small">
          Page {{ pagination.current_page || 1 }} of
          {{ pagination.last_page || 1 }}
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

    <!-- Payroll Import Modal -->
    <div
      ref="payrollModalEl"
      class="modal fade"
      id="payrollImportModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-md modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Import Payroll Deductions</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div v-if="payrollError" class="alert alert-danger mb-2">
              {{ payrollError }}
            </div>

            <div v-if="payrollSuccess" class="alert alert-success mb-2">
              {{ payrollSuccess }}
            </div>

            <div class="row g-2">
              <div class="col-6">
                <label class="form-label">Period</label>
                <input
                  v-model="payrollForm.period"
                  type="month"
                  class="form-control"
                />
                <div class="text-muted small mt-1">
                  Month being processed (YYYY-MM).
                </div>
              </div>

              <div class="col-6">
                <label class="form-label">Paid Date</label>
                <input
                  v-model="payrollForm.paid_date"
                  type="date"
                  class="form-control"
                />
                <div class="text-muted small mt-1">
                  Date HR deposited the deduction.
                </div>
              </div>

              <div class="col-12">
                <label class="form-label">CSV File</label>
                <input
                  type="file"
                  class="form-control"
                  accept=".csv,text/csv"
                  @change="onPayrollFileChange"
                />
                <div class="text-muted small mt-1">
                  Required header: <code>payroll_no,total_amount</code>
                </div>
              </div>
            </div>

            <div class="d-flex gap-2 mt-3">
              <button
                class="btn btn-outline-secondary"
                :disabled="payrollPreviewLoading || !canPreviewPayroll"
                @click="previewPayroll"
              >
                <span v-if="payrollPreviewLoading">Previewing...</span>
                <span v-else><i class="bi bi-search me-2"></i>Preview</span>
              </button>

              <button
                class="btn btn-primary"
                :disabled="payrollCommitLoading || !canCommitPayroll"
                @click="commitPayroll"
              >
                <span v-if="payrollCommitLoading">Posting...</span>
                <span v-else
                  ><i class="bi bi-check2-circle me-2"></i>Commit</span
                >
              </button>

              <button
                class="btn btn-outline-dark ms-auto"
                @click="resetPayrollPreview"
              >
                Reset
              </button>
            </div>

            <!-- Preview Summary -->
            <div v-if="payrollPreview" class="mt-3">
              <div class="card border-0 shadow-sm">
                <div class="card-body">
                  <div
                    class="d-flex justify-content-between align-items-center"
                  >
                    <div>
                      <div class="fw-semibold">Preview Summary</div>
                      <div class="text-muted small">
                        Period: <strong>{{ payrollPreview.period }}</strong> ·
                        Paid Date:
                        <strong>{{ payrollPreview.paid_date }}</strong>
                      </div>
                    </div>
                    <span class="badge text-bg-light border">
                      Expected:
                      {{ payrollPreview.expected_date_default || "-" }}
                    </span>
                  </div>

                  <div class="row g-2 mt-2 small">
                    <div class="col-6">
                      Rows:
                      <strong>{{ payrollPreview.totals?.rows ?? 0 }}</strong> ·
                      Matched:
                      <strong>{{ payrollPreview.totals?.matched ?? 0 }}</strong>
                      · Unmatched:
                      <strong>{{
                        payrollPreview.totals?.unmatched ?? 0
                      }}</strong>
                    </div>
                    <div class="col-6">
                      Underpaid:
                      <strong class="text-danger">{{
                        payrollPreview.totals?.underpaid ?? 0
                      }}</strong>
                      · Already processed:
                      <strong>{{
                        payrollPreview.totals?.already_processed ?? 0
                      }}</strong>
                    </div>
                    <div class="col-12 mt-1">
                      Total:
                      <strong>{{
                        fmt(payrollPreview.totals?.sum_total)
                      }}</strong>
                      · Penalty:
                      <strong>{{
                        fmt(payrollPreview.totals?.sum_penalty)
                      }}</strong>
                      · Loan:
                      <strong>{{
                        fmt(payrollPreview.totals?.sum_loan)
                      }}</strong>
                      · Contribution:
                      <strong>{{
                        fmt(payrollPreview.totals?.sum_contribution)
                      }}</strong>
                    </div>
                  </div>

                  <div
                    v-if="Number(payrollPreview.totals?.underpaid || 0) > 0"
                    class="alert alert-warning mt-3 mb-0"
                  >
                    Some rows are <strong>underpaid</strong>. They will not be
                    posted during commit. Please correct the payroll totals or
                    handle them manually.
                  </div>
                </div>
              </div>

              <!-- Preview Table -->
              <div class="table-responsive mt-2">
                <table class="table table-sm align-middle">
                  <thead class="table-light">
                    <tr>
                      <th>Payroll #</th>
                      <th>Member</th>
                      <th class="text-end">Total</th>
                      <th class="text-end">Penalty</th>
                      <th class="text-end">Loan</th>
                      <th class="text-end">Contribution</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(r, idx) in payrollPreview.rows" :key="idx">
                      <td class="text-muted">
                        {{ r.payroll_no || r.user?.payroll_no || "-" }}
                      </td>
                      <td>
                        <div class="fw-semibold">{{ r.user?.name || "-" }}</div>
                        <div class="text-muted small" v-if="r.user?.id">
                          ID: {{ r.user.id }}
                        </div>
                        <div class="text-muted small" v-if="r.message">
                          {{ r.message }}
                        </div>
                      </td>

                      <td class="text-end fw-semibold">
                        {{ fmt(r.total_amount) }}
                      </td>
                      <td class="text-end">{{ fmt(r.penalty_paid ?? 0) }}</td>
                      <td class="text-end">{{ fmt(r.loan_paid ?? 0) }}</td>
                      <td class="text-end">
                        {{ fmt(r.contribution_amount ?? 0) }}
                      </td>

                      <td>
                        <span
                          class="badge"
                          :class="payrollStatusBadge(r.status)"
                        >
                          {{ r.status || "-" }}
                        </span>
                      </td>
                    </tr>

                    <tr
                      v-if="
                        !payrollPreview.rows || payrollPreview.rows.length === 0
                      "
                    >
                      <td colspan="7" class="text-center text-muted py-3">
                        No preview rows
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Record Contribution Modal -->
    <div
      ref="recordModalEl"
      class="modal fade"
      id="recordContributionModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Record Contribution</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="alert alert-danger">
              {{ formError }}
            </div>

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

              <div class="col-md-6">
                <label class="form-label">Amount</label>
                <input
                  v-model.number="recordForm.amount"
                  type="number"
                  class="form-control"
                  min="0"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Period
                  <span class="text-muted small">(month being paid for)</span>
                </label>

                <input
                  ref="periodInput"
                  type="text"
                  class="form-control"
                  placeholder="Pick month..."
                  readonly
                />

                <div class="text-muted small mt-1">
                  Selected: <strong>{{ recordForm.period || "—" }}</strong>
                </div>

                <div class="text-muted small mt-1">
                  Required. Extra will be carried forward automatically to
                  following months.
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
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Paid Date</label>
                <input
                  v-model="recordForm.paid_date"
                  type="date"
                  class="form-control"
                />
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Cancel
            </button>
            <button
              class="btn btn-primary"
              :disabled="saving"
              @click="submitRecord"
            >
              {{ saving ? "Saving..." : "Save" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Mark Missed Modal -->
    <div
      ref="missedModalEl"
      class="modal fade"
      id="markMissedModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Mark Missed Contribution</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="alert alert-danger">
              {{ formError }}
            </div>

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
                <input
                  v-model="missedForm.expected_date"
                  type="date"
                  class="form-control"
                />
              </div>
            </div>

            <div class="text-muted small mt-2">
              This will create a "missed" record and apply the missed
              contribution penalty automatically.
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Cancel
            </button>
            <button
              class="btn btn-danger"
              :disabled="saving"
              @click="submitMissed"
            >
              {{ saving ? "Saving..." : "Mark Missed" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Distribution Summary Modal -->
    <div
      ref="allocModalEl"
      class="modal fade"
      id="allocationSummaryModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Distribution Summary</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div class="text-muted small mb-2">
              The payment was automatically allocated across periods until
              commitments were filled.
            </div>

            <div v-if="lastAllocations.length === 0" class="text-muted">
              No allocation details returned.
            </div>

            <div v-else class="table-responsive">
              <table class="table table-sm align-middle">
                <thead class="table-light">
                  <tr>
                    <th>Period</th>
                    <th class="text-end">Allocated</th>
                    <th>Status</th>
                    <th class="text-end">Penalty</th>
                    <th class="text-muted">Contribution ID</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(a, idx) in lastAllocations" :key="idx">
                    <td>
                      <span class="badge text-bg-light border">{{
                        a.period_key
                      }}</span>
                    </td>
                    <td class="text-end fw-semibold">{{ fmt(a.amount) }}</td>
                    <td>
                      <span class="badge" :class="statusBadge(a.status)">
                        {{ a.status || "-" }}
                      </span>
                    </td>
                    <td class="text-end">
                      <span
                        v-if="Number(a.penalty_amount) > 0"
                        class="text-danger fw-semibold"
                      >
                        {{ fmt(a.penalty_amount) }}
                      </span>
                      <span v-else class="text-muted">—</span>
                    </td>
                    <td class="text-muted small">
                      {{ a.contribution_id || "-" }}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <th>Total</th>
                    <th class="text-end">{{ fmt(allocationTotal) }}</th>
                    <th colspan="3"></th>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div class="alert alert-warning mt-2 mb-0" v-if="allocationWarning">
              {{ allocationWarning }}
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import { Modal } from "bootstrap";

import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";

import monthSelectPlugin from "flatpickr/dist/plugins/monthSelect";
import "flatpickr/dist/plugins/monthSelect/style.css";

export default {
  name: "AdminContributions",

  data() {
    return {
      loading: false,
      saving: false,
      error: "",
      success: "",
      formError: "",

      members: [],

      financialYears: [],
      activeFyId: null,

      filters: {
        financial_year_rule_id: "",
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

      // allocations modal
      lastAllocations: [],
      allocationWarning: "",

      // modals
      recordModal: null,
      missedModal: null,
      allocModal: null,
      payrollModal: null,

      // record period picker
      periodFp: null,

      // payroll import
      payrollForm: {
        period: "",
        paid_date: "",
      },
      payrollFile: null,
      payrollPreview: null,
      payrollPreviewLoading: false,
      payrollCommitLoading: false,
      payrollError: "",
      payrollSuccess: "",
    };
  },

  computed: {
    allocationTotal() {
      return this.lastAllocations.reduce(
        (sum, a) => sum + Number(a.amount || 0),
        0,
      );
    },

    canPreviewPayroll() {
      return (
        !!this.payrollForm.period &&
        !!this.payrollForm.paid_date &&
        !!this.payrollFile
      );
    },

    canCommitPayroll() {
      return this.canPreviewPayroll && !!this.payrollPreview;
    },
  },

  async mounted() {
    this.recordModal = this.$refs.recordModalEl
      ? Modal.getOrCreateInstance(this.$refs.recordModalEl)
      : null;
    this.missedModal = this.$refs.missedModalEl
      ? Modal.getOrCreateInstance(this.$refs.missedModalEl)
      : null;
    this.allocModal = this.$refs.allocModalEl
      ? Modal.getOrCreateInstance(this.$refs.allocModalEl)
      : null;
    this.payrollModal = this.$refs.payrollModalEl
      ? Modal.getOrCreateInstance(this.$refs.payrollModalEl)
      : null;

    this.$refs.recordModalEl?.addEventListener("shown.bs.modal", () => {
      this.initPeriodPicker();
    });

    this.$refs.recordModalEl?.addEventListener("hidden.bs.modal", () => {
      this.destroyPeriodPicker();
    });

    await this.loadFinancialYears();
    await this.loadMembers();
    await this.loadContributions();
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },
    onFyChanged() {
      localStorage.setItem(
        this.fyStorageKey(),
        String(this.filters.financial_year_rule_id || ""),
      );
      this.filters.page = 1;
      this.loadContributions();
    },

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

    payrollStatusBadge(status) {
      return (
        {
          ok: "text-bg-success",
          underpaid: "text-bg-danger",
          unmatched: "text-bg-secondary",
          invalid: "text-bg-secondary",
          already_processed: "text-bg-warning",
        }[status] || "text-bg-secondary"
      );
    },

    monthKeyToday() {
      const t = new Date();
      const yyyy = t.getFullYear();
      const mm = String(t.getMonth() + 1).padStart(2, "0");
      return `${yyyy}-${mm}`;
    },

    destroyPeriodPicker() {
      if (this.periodFp) {
        this.periodFp.destroy();
        this.periodFp = null;
      }
    },

    initPeriodPicker() {
      this.destroyPeriodPicker();

      const el = this.$refs.periodInput;
      if (!el) return;

      const initial = this.recordForm.period || this.monthKeyToday();

      this.periodFp = flatpickr(el, {
        plugins: [
          new monthSelectPlugin({
            shorthand: true,
            dateFormat: "Y-m",
            altFormat: "F Y",
            theme: "light",
          }),
        ],
        altInput: true,
        defaultDate: initial,
        disableMobile: true,
        allowInput: false,
        onReady: (_, dateStr) => {
          this.recordForm.period = dateStr || initial;
        },
        onChange: (_, dateStr) => {
          this.recordForm.period = dateStr;
        },
      });

      this.periodFp.setDate(initial, true, "Y-m");
    },

    async loadMembers() {
      const res = await http.get("/members", { params: { per_page: 200 } });
      this.members = res.data?.data || res.data || [];
    },

    async loadContributions() {
      this.loading = true;
      this.error = "";
      try {
        const params = {
          financial_year_rule_id:
            this.filters.financial_year_rule_id || undefined,
          user_id: this.filters.user_id || undefined,
          status: this.filters.status || undefined,
          period: this.filters.period || undefined,
          from: this.filters.from || undefined,
          to: this.filters.to || undefined,
          page: this.filters.page || 1,
        };

        const res = await http.get("/contributions", { params });
        this.rows = res.data?.data || [];
        this.pagination = res.data || {};
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to load contributions.";
      } finally {
        this.loading = false;
      }
    },

    async loadFinancialYears() {
      const res = await http.get("/financial-year-rules", {
        params: { per_page: 200 },
      });
      const list = res.data?.data || res.data || [];
      this.financialYears = list;

      const active = list.find((x) => x.is_active) || list[0] || null;
      this.activeFyId = active ? active.id : null;

      // Restore saved FY if exists and still valid
      const saved = localStorage.getItem(this.fyStorageKey());
      const savedOk = saved && list.some((x) => String(x.id) === String(saved));

      if (savedOk) {
        this.filters.financial_year_rule_id = Number(saved);
      } else if (!this.filters.financial_year_rule_id) {
        this.filters.financial_year_rule_id = this.activeFyId;
      }
    },
    applyFilters() {
      this.filters.page = 1;
      this.loadContributions();
    },

    resetFilters() {
      this.filters = {
        financial_year_rule_id: this.selectedFyId(), // ✅ keep FY
        user_id: "",
        status: "",
        period: "",
        from: "",
        to: "",
        page: 1,
      };
      this.loadContributions();
    },

    goPage(p) {
      if (!p || p < 1) return;
      this.filters.page = p;
      this.loadContributions();
    },

    openRecordModal() {
      this.formError = "";
      this.success = "";

      this.recordForm = {
        financial_year_rule_id: this.selectedFyId(),
        user_id: "",
        amount: "",
        period: this.monthKeyToday(),
        expected_date: "",
        paid_date: this.niceDate(new Date()),
      };

      this.recordModal?.show();
      this.$nextTick(() => this.initPeriodPicker());
    },

    openMissedModal() {
      this.formError = "";
      this.success = "";

      this.missedForm = {
        financial_year_rule_id: this.selectedFyId(),
        user_id: "",
        expected_date: this.niceDate(new Date()),
      };

      this.missedModal?.show();
    },

    // Payroll Modal
    openPayrollModal() {
      this.payrollError = "";
      this.payrollSuccess = "";
      this.payrollPreview = null;
      this.payrollFile = null;

      this.payrollForm = {
        financial_year_rule_id: this.selectedFyId(),
        period: this.monthKeyToday(),
        paid_date: this.niceDate(new Date()),
      };

      this.payrollModal?.show();
    },

    onPayrollFileChange(e) {
      const f = e?.target?.files?.[0] || null;
      this.payrollFile = f;
      // If they change the file after preview, invalidate preview
      this.payrollPreview = null;
      this.payrollError = "";
      this.payrollSuccess = "";
    },

    resetPayrollPreview() {
      this.payrollPreview = null;
      this.payrollError = "";
      this.payrollSuccess = "";
    },

    async previewPayroll() {
      this.payrollPreviewLoading = true;
      this.payrollError = "";
      this.payrollSuccess = "";
      this.payrollPreview = null;

      try {
        const fd = new FormData();
        fd.append(
          "financial_year_rule_id",
          String(
            this.payrollForm.financial_year_rule_id || this.selectedFyId(),
          ),
        ); // ✅ NEW
        fd.append("period", this.payrollForm.period);
        fd.append("paid_date", this.payrollForm.paid_date);
        fd.append("file", this.payrollFile);

        const res = await http.post("/contributions/payroll/preview", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        this.payrollPreview = res.data;
      } catch (e) {
        this.payrollError =
          e?.response?.data?.message || "Failed to preview payroll import.";
      } finally {
        this.payrollPreviewLoading = false;
      }
    },

    async commitPayroll() {
      this.payrollCommitLoading = true;
      this.payrollError = "";
      this.payrollSuccess = "";

      try {
        const fd = new FormData();
        fd.append(
          "financial_year_rule_id",
          String(
            this.payrollForm.financial_year_rule_id || this.selectedFyId(),
          ),
        ); // ✅ NEW
        fd.append("period", this.payrollForm.period);
        fd.append("paid_date", this.payrollForm.paid_date);

        // pass expected_date if preview returned it (backend accepts nullable)
        if (this.payrollPreview?.expected_date_default) {
          fd.append("expected_date", this.payrollPreview.expected_date_default);
        }

        fd.append("file", this.payrollFile);

        const res = await http.post("/contributions/payroll/commit", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        // Show a compact message
        const okCount = res.data?.ok?.length ?? res.data?.data?.ok?.length;
        this.payrollSuccess = "Payroll import posted successfully.";

        // Close + refresh main list
        this.payrollModal?.hide();
        await this.loadContributions();

        this.success =
          okCount != null
            ? `Payroll posted successfully. Posted rows: ${okCount}.`
            : "Payroll posted successfully.";
      } catch (e) {
        this.payrollError =
          e?.response?.data?.message || "Failed to commit payroll import.";
      } finally {
        this.payrollCommitLoading = false;
      }
    },

    async submitRecord() {
      this.saving = true;
      this.formError = "";
      this.success = "";
      this.lastAllocations = [];
      this.allocationWarning = "";

      try {
        const payload = {
          financial_year_rule_id:
            this.recordForm.financial_year_rule_id || this.selectedFyId(),
          user_id: this.recordForm.user_id,
          amount: this.recordForm.amount,
          period: this.recordForm.period,
          expected_date: this.recordForm.expected_date || null,
          paid_date: this.recordForm.paid_date,
        };

        const res = await http.post("/contributions", payload);

        const allocations = res.data?.allocations || [];

        this.recordModal?.hide();
        await this.loadContributions();

        if (allocations.length) {
          this.lastAllocations = allocations;

          const total = this.allocationTotal;
          const input = Number(payload.amount || 0);
          if (input && Math.abs(total - input) > 0.01) {
            this.allocationWarning = `Warning: allocation total (${total}) does not match entered amount (${input}).`;
          }

          this.allocModal?.show();
        } else {
          this.success = "Contribution saved.";
        }
      } catch (e) {
        const msg =
          e?.response?.data?.message || "Failed to save contribution.";
        const errs = e?.response?.data?.errors;

        if (errs) {
          const firstKey = Object.keys(errs)[0];
          this.formError = errs[firstKey]?.[0] || msg;
        } else {
          this.formError = msg;
        }
      } finally {
        this.saving = false;
      }
    },

    async submitMissed() {
      this.saving = true;
      this.formError = "";
      this.success = "";

      try {
        await http.post("/contributions/missed", {
          financial_year_rule_id:
            this.missedForm.financial_year_rule_id || this.selectedFyId(),
          user_id: this.missedForm.user_id,
          expected_date: this.missedForm.expected_date,
        });

        this.missedModal?.hide();
        await this.loadContributions();
        this.success = "Missed contribution recorded.";
      } catch (e) {
        const msg = e?.response?.data?.message || "Failed to mark missed.";
        const errs = e?.response?.data?.errors;

        if (errs) {
          const firstKey = Object.keys(errs)[0];
          this.formError = errs[firstKey]?.[0] || msg;
        } else {
          this.formError = msg;
        }
      } finally {
        this.saving = false;
      }
    },
    fyStorageKey() {
      return "admin_contributions_fy";
    },

    selectedFyId() {
      // Always use selected FY; fallback to active
      return this.filters.financial_year_rule_id || this.activeFyId || "";
    },
  },

  beforeUnmount() {
    this.destroyPeriodPicker();
  },
};
</script>

<style scoped>
/* keep clean */
</style>
