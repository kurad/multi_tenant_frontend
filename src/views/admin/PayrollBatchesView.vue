<template>
  <div class="container-fluid py-3 py-md-4 payroll-page">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Contributions & Repayments</h3>
        <div class="text-muted small">
          Generate, review, adjust, post and rollback monthly payroll contribution batches.
        </div>
      </div>

      <button class="btn btn-primary" @click="openGenerateModal">
        <i class="bi bi-plus-circle me-2"></i>Generate Draft
      </button>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <div v-if="success" class="alert alert-success">{{ success }}</div>

    <!-- Batches -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-header bg-white d-flex justify-content-between">
        <strong>Payroll Batches</strong>
        <span class="text-muted small">{{ batchesMeta.total || 0 }} record(s)</span>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Period</th>
                <th>Status</th>
                <th>Rows</th>
                <th>Paid Date</th>
                <th>Generated</th>
                <th>Posted</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="b in batches" :key="b.id">
                <td class="fw-semibold">{{ b.period_key }}</td>

                <td>
                  <span class="badge" :class="statusBadge(b.status)">
                    {{ labelStatus(b.status) }}
                  </span>
                </td>

                <td>{{ b.rows_count || 0 }}</td>
                <td>{{ niceDate(b.paid_date) }}</td>
                <td>{{ b.generated_by?.name || "-" }}</td>
                <td>{{ b.posted_by?.name || "-" }}</td>

                <td class="text-end">
                  <button class="btn btn-sm btn-outline-primary" @click="openBatch(b)">
                    <i class="bi bi-eye me-1"></i>Review
                  </button>

                  <button
                    v-if="b.status === 'draft'"
                    class="btn btn-sm btn-outline-danger ms-1"
                    @click="deleteBatch(b)"
                  >
                    <i class="bi bi-trash me-1"></i>Delete
                  </button>

                  <button
                    v-if="canRollbackBatch(b)"
                    class="btn btn-sm btn-outline-warning ms-1"
                    @click="openRollbackModal(b)"
                  >
                    <i class="bi bi-arrow-counterclockwise me-1"></i>Rollback
                  </button>
                </td>
              </tr>

              <tr v-if="loadingBatches">
                <td colspan="7" class="text-center text-muted py-4">Loading...</td>
              </tr>

              <tr v-if="!loadingBatches && batches.length === 0">
                <td colspan="7" class="text-center text-muted py-4">
                  No payroll batches found.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-footer bg-white d-flex justify-content-between align-items-center">
        <small class="text-muted">
          Page {{ batchesMeta.current_page || 1 }} /
          {{ batchesMeta.last_page || 1 }}
        </small>

        <div class="btn-group">
          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="loadingBatches || (batchesMeta.current_page || 1) <= 1"
            @click="loadBatches((batchesMeta.current_page || 1) - 1)"
          >
            Prev
          </button>

          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="
              loadingBatches ||
              (batchesMeta.current_page || 1) >= (batchesMeta.last_page || 1)
            "
            @click="loadBatches((batchesMeta.current_page || 1) + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Batch Review -->
    <div v-if="selectedBatch" class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <strong>Review Batch: {{ selectedBatch.period_key }}</strong>

          <div class="text-muted small">
            Status:
            <span class="badge" :class="statusBadge(selectedBatch.status)">
              {{ labelStatus(selectedBatch.status) }}
            </span>
          </div>

          <div v-if="selectedBatch.status === 'rolled_back'" class="small text-danger mt-1">
            Rolled back on {{ niceDate(selectedBatch.rolled_back_at) }}
            <span v-if="selectedBatch.rollback_reason">
              · Reason: {{ selectedBatch.rollback_reason }}
            </span>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button class="btn btn-outline-secondary btn-sm" @click="closeSelectedBatch">
            Close
          </button>

          <button
            class="btn btn-success btn-sm"
            :disabled="posting || !canPostSelectedBatch"
            @click="postBatch"
          >
            <span v-if="posting">Posting...</span>
            <span v-else>
              <i class="bi bi-check2-circle me-1"></i>
              {{ selectedBatch.status === "partially_posted" ? "Post Remaining Rows" : "Post Batch" }}
            </span>
          </button>

          <button
            class="btn btn-outline-warning btn-sm"
            :disabled="rollingBack || !canRollbackBatch(selectedBatch)"
            @click="openRollbackModal(selectedBatch)"
          >
            <span v-if="rollingBack">Rolling back...</span>
            <span v-else>
              <i class="bi bi-arrow-counterclockwise me-1"></i>Rollback Posted Rows
            </span>
          </button>
        </div>
      </div>

      <div class="card-body">
        <div v-if="selectedBatch.status === 'partially_posted'" class="alert alert-info small">
          Some rows have already been posted. Posted rows are locked, but they can be rolled back individually.
          Draft, adjusted, failed, and skipped rows can still be reviewed.
        </div>

        <div class="row g-2 mb-3">
          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">Rows</div>
              <strong>{{ summary.rows_count || rows.length || 0 }}</strong>
            </div>
          </div>

          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">Contributions</div>
              <strong>{{ fmt(summary.contribution_total) }} RWF</strong>
            </div>
          </div>

          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">Loan Repayments</div>
              <strong>{{ fmt(summary.loan_repayment_total) }} RWF</strong>
            </div>
          </div>

          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">Grand Total</div>
              <strong>{{ fmt(summary.grand_total) }} RWF</strong>
            </div>
          </div>
        </div>

        <div class="small text-muted mb-3">
          Draft: <strong>{{ summary.draft_count || 0 }}</strong> ·
          Adjusted: <strong>{{ summary.adjusted_count || 0 }}</strong> ·
          Skipped: <strong>{{ summary.skipped_count || 0 }}</strong> ·
          Posted: <strong>{{ summary.posted_count || 0 }}</strong> ·
          Failed: <strong>{{ summary.failed_count || 0 }}</strong> ·
          Rolled back: <strong>{{ summary.rolled_back_count || 0 }}</strong>
        </div>

        <!-- Review Tools -->
        <div class="review-tools mb-3">
          <div class="row g-2 align-items-end">
            <div class="col-lg-4 col-md-6">
              <label class="form-label small text-muted mb-1">Search member</label>
              <input
                v-model.trim="reviewSearch"
                type="text"
                class="form-control form-control-sm"
                placeholder="Search by name, phone or email..."
              />
            </div>

            <div class="col-lg-4 col-md-6">
              <label class="form-label small text-muted mb-1">Filter rows</label>
              <select v-model="reviewFilter" class="form-select form-select-sm">
                <option value="all">All rows</option>
                <option value="has_deduction">Has deduction</option>
                <option value="zero_deduction">Zero deduction</option>
                <option value="contribution_only">Contribution only</option>
                <option value="loan_only">Loan only</option>
                <option value="contribution_and_loan">Contribution + loan</option>
                <option value="draft">Draft</option>
                <option value="adjusted">Adjusted</option>
                <option value="skipped">Skipped</option>
                <option value="posted">Posted</option>
                <option value="failed">Failed</option>
                <option value="rolled_back">Rolled back</option>
              </select>
            </div>

            <div class="col-lg-4 col-md-12">
              <div class="d-flex flex-wrap gap-2 justify-content-lg-end">
                <button
                  class="btn btn-sm"
                  :class="hideZeroRows ? 'btn-primary' : 'btn-outline-secondary'"
                  @click="hideZeroRows = !hideZeroRows"
                >
                  <i class="bi bi-funnel me-1"></i>
                  {{ hideZeroRows ? "Showing Deductions Only" : "Hide Zero Rows" }}
                </button>

                <button class="btn btn-sm btn-outline-secondary" @click="resetReviewFilters">
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div class="visible-summary mt-3">
            <div>
              Visible Rows:
              <strong>{{ visibleSummary.rows }}</strong>
              <span class="text-muted">/ {{ rows.length }}</span>
            </div>
            <div>
              Contributions:
              <strong>{{ fmt(visibleSummary.contribution) }} RWF</strong>
            </div>
            <div>
              Loans:
              <strong>{{ fmt(visibleSummary.loan) }} RWF</strong>
            </div>
            <div>
              Penalties:
              <strong>{{ fmt(visibleSummary.penalty) }} RWF</strong>
            </div>
            <div>
              Total:
              <strong>{{ fmt(visibleSummary.total) }} RWF</strong>
            </div>
          </div>
        </div>

        <div class="table-responsive review-table-wrap">
          <table class="table table-sm align-middle review-table">
            <thead class="table-light">
              <tr>
                <th>Member</th>
                <th class="text-end">Suggested Contribution</th>
                <th class="text-end">Contribution</th>
                <th class="text-end">Loan</th>
                <th class="text-end">Penalty</th>
                <th class="text-end">Total</th>
                <th>Status</th>
                <th>Notes/Error</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="row in filteredRows"
                :key="row.id"
                :class="rowClass(row)"
              >
                <td data-label="Member">
                  <div class="fw-semibold">{{ row.user?.name || "-" }}</div>
                  <div class="small text-muted">
                    {{ row.user?.phone || row.user?.email || "-" }}
                  </div>

                  <div v-if="row.status === 'posted'" class="small mt-1">
                    <span class="badge text-bg-success">
                      <i class="bi bi-lock-fill me-1"></i>Posted & locked
                    </span>
                  </div>

                  <div v-if="row.status === 'rolled_back'" class="small mt-1">
                    <span class="badge text-bg-dark">
                      <i class="bi bi-arrow-counterclockwise me-1"></i>Rolled back
                    </span>
                  </div>

                  <div v-if="rowTotal(row) <= 0 && !['skipped', 'rolled_back'].includes(row.status)" class="small mt-1">
                    <span class="badge text-bg-light border">Zero deduction</span>
                  </div>
                </td>

                <td data-label="Suggested Contribution" class="text-end text-muted">
                  {{ fmt(row.suggested_contribution_amount) }}
                </td>

                <td data-label="Contribution">
                  <input
                    v-model.number="row.contribution_amount"
                    type="number"
                    min="0"
                    class="form-control form-control-sm text-end"
                    :disabled="!canEditRow(row)"
                    @input="markRowAsAdjusted(row)"
                  />
                </td>

                <td data-label="Loan">
                  <input
                    v-model.number="row.loan_repayment_amount"
                    type="number"
                    min="0"
                    class="form-control form-control-sm text-end"
                    :disabled="!canEditRow(row)"
                    @input="markRowAsAdjusted(row)"
                  />
                </td>

                <td data-label="Penalty">
                  <input
                    v-model.number="row.penalty_amount"
                    type="number"
                    min="0"
                    class="form-control form-control-sm text-end"
                    :disabled="!canEditRow(row)"
                    @input="markRowAsAdjusted(row)"
                  />
                </td>

                <td data-label="Total" class="text-end fw-semibold">
                  {{ fmt(rowTotal(row)) }}
                </td>

                <td data-label="Status">
                  <span class="badge" :class="rowStatusBadge(row.status)">
                    {{ labelStatus(row.status) }}
                  </span>
                </td>

                <td data-label="Notes/Error">
                  <input
                    v-model="row.notes"
                    class="form-control form-control-sm"
                    placeholder="Optional note"
                    :disabled="!canEditRow(row)"
                  />

                  <div v-if="row.source_hint" class="small text-muted mt-1">
                    {{ humanSource(row.source_hint) }}
                  </div>

                  <div v-if="row.error_message" class="small text-danger mt-1">
                    {{ row.error_message }}
                  </div>

                  <div v-if="row.rollback_reason" class="small text-warning mt-1">
                    Rollback reason: {{ row.rollback_reason }}
                  </div>
                </td>

                <td data-label="Actions" class="text-end">
                  <div class="btn-group btn-group-sm">
                    <button
                      v-if="canEditRow(row)"
                      class="btn btn-outline-primary"
                      :disabled="savingRowId === row.id"
                      @click="saveRow(row)"
                    >
                      Save
                    </button>

                    <button
                      v-if="canSkipRow(row)"
                      class="btn btn-outline-warning"
                      :disabled="savingRowId === row.id"
                      @click="skipRow(row)"
                    >
                      Skip
                    </button>

                    <button
                      v-if="canRestoreRow(row)"
                      class="btn btn-outline-success"
                      :disabled="savingRowId === row.id"
                      @click="unskipRow(row)"
                    >
                      Restore
                    </button>

                    <button
                      v-if="canRollbackRow(row)"
                      class="btn btn-outline-danger"
                      :disabled="rollingBackRowId === row.id"
                      @click="openRowRollbackModal(row)"
                    >
                      <span v-if="rollingBackRowId === row.id">
                        <span class="spinner-border spinner-border-sm"></span>
                      </span>
                      <span v-else>
                        Rollback
                      </span>
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="loadingBatch">
                <td colspan="9" class="text-center text-muted py-4">
                  Loading batch...
                </td>
              </tr>

              <tr v-if="!loadingBatch && rows.length === 0">
                <td colspan="9" class="text-center text-muted py-4">
                  No rows in this batch.
                </td>
              </tr>

              <tr v-if="!loadingBatch && rows.length > 0 && filteredRows.length === 0">
                <td colspan="9" class="text-center text-muted py-4">
                  No rows match the selected filter.
                </td>
              </tr>
            </tbody>

            <tfoot v-if="filteredRows.length > 0" class="table-light">
              <tr>
                <th>Visible Total</th>
                <th></th>
                <th class="text-end">{{ fmt(visibleSummary.contribution) }}</th>
                <th class="text-end">{{ fmt(visibleSummary.loan) }}</th>
                <th class="text-end">{{ fmt(visibleSummary.penalty) }}</th>
                <th class="text-end">{{ fmt(visibleSummary.total) }}</th>
                <th colspan="3"></th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>

    <!-- Generate Modal -->
    <div class="modal fade" ref="generateModalEl" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Generate Payroll Contribution Draft</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="generateError" class="alert alert-danger">
              {{ generateError }}
            </div>

            <div class="mb-3">
              <label class="form-label">Period</label>
              <input
                ref="generatePeriodInput"
                type="text"
                class="form-control"
                placeholder="Pick month..."
                readonly
              />
              <div class="text-muted small mt-1">
                Selected: <strong>{{ generateForm.period_key || "—" }}</strong>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Paid Date</label>
              <input v-model="generateForm.paid_date" type="date" class="form-control" />
            </div>

            <div class="form-check">
              <input
                id="replaceDraft"
                v-model="generateForm.replace_existing_draft"
                type="checkbox"
                class="form-check-input"
              />
              <label for="replaceDraft" class="form-check-label">
                Replace existing draft for this period
              </label>
            </div>

            <hr />

            <div class="form-check mb-2">
              <input
                id="includeContributions"
                v-model="generateForm.include_contributions"
                type="checkbox"
                class="form-check-input"
              />
              <label for="includeContributions" class="form-check-label">
                Include Contributions
              </label>
            </div>

            <div class="form-check mb-2">
              <input
                id="includeLoans"
                v-model="generateForm.include_loan_repayments"
                type="checkbox"
                class="form-check-input"
              />
              <label for="includeLoans" class="form-check-label">
                Include Loan Repayments
              </label>
            </div>

            <div class="alert alert-info small mt-2 mb-0">
              <strong>Tip:</strong>
              For historical processing where contributions were already recorded,
              uncheck <strong>Include Contributions</strong> and keep
              <strong>Include Loan Repayments</strong> checked.
            </div>

            <div class="text-muted small mt-2">
              This creates a draft only. It will not post contributions or loan repayments
              until reviewed and confirmed.
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Cancel
            </button>

            <button
              class="btn btn-primary"
              :disabled="
                generating ||
                !generateForm.period_key ||
                (!generateForm.include_contributions &&
                  !generateForm.include_loan_repayments)
              "
              @click="generateDraft"
            >
              <span v-if="generating">Generating...</span>
              <span v-else>Generate Draft</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Rollback Modal -->
    <div class="modal fade" ref="rollbackModalEl" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title text-warning">
              <i class="bi bi-arrow-counterclockwise me-2"></i>
              {{ rollbackMode === "row" ? "Rollback Posted Row" : "Rollback Posted Batch" }}
            </h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
              :disabled="rollingBack"
            ></button>
          </div>

          <div class="modal-body">
            <div class="alert alert-warning small">
              <strong>Important:</strong>
              <span v-if="rollbackMode === 'row'">
                This will reverse only this posted payroll row. Other posted rows in the batch will not be affected.
              </span>
              <span v-else>
                This will reverse posted records created by this payroll batch.
                Skipped rows will not need reversal.
              </span>
            </div>

            <div v-if="rollbackBatch" class="mb-3">
              <div class="small text-muted">Batch</div>
              <div class="fw-bold">
                Period {{ rollbackBatch.period_key }} · ID #{{ rollbackBatch.id }}
              </div>
              <div class="small text-muted">
                Paid date: {{ niceDate(rollbackBatch.paid_date) }}
              </div>
            </div>

            <div v-if="rollbackMode === 'row' && rollbackRow" class="mb-3">
              <div class="small text-muted">Selected row</div>
              <div class="fw-bold">
                {{ rollbackRow.user?.name || "Member" }}
              </div>
              <div class="small text-muted">
                Contribution: {{ fmt(rollbackRow.contribution_amount) }} RWF ·
                Loan: {{ fmt(rollbackRow.loan_repayment_amount) }} RWF ·
                Penalty: {{ fmt(rollbackRow.penalty_amount) }} RWF ·
                Total: {{ fmt(rowTotal(rollbackRow)) }} RWF
              </div>
            </div>

            <label class="form-label">Rollback reason</label>
            <textarea
              v-model.trim="rollbackReason"
              class="form-control"
              rows="4"
              placeholder="Example: Wrong amount posted. Need to correct this row."
              :disabled="rollingBack"
            ></textarea>

            <div class="text-muted small mt-2">
              Minimum 3 characters required.
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary"
              data-bs-dismiss="modal"
              :disabled="rollingBack"
            >
              Cancel
            </button>

            <button
              class="btn btn-warning"
              :disabled="rollingBack || rollbackReason.length < 3"
              @click="confirmRollback"
            >
              <span v-if="rollingBack">
                <span class="spinner-border spinner-border-sm me-1"></span>
                Rolling back...
              </span>
              <span v-else>
                <i class="bi bi-arrow-counterclockwise me-1"></i>
                Confirm Rollback
              </span>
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
  name: "PayrollBatchesView",

  data() {
    const today = new Date().toISOString().slice(0, 10);
    const ym = today.slice(0, 7);

    return {
      loadingBatches: false,
      loadingBatch: false,
      generating: false,
      posting: false,
      rollingBack: false,
      rollingBackRowId: null,
      savingRowId: null,

      error: "",
      success: "",
      generateError: "",

      batches: [],
      batchesMeta: {},

      selectedBatch: null,
      rows: [],
      summary: {},

      reviewSearch: "",
      reviewFilter: "all",
      hideZeroRows: false,

      generateModal: null,
      generatePeriodFp: null,

      rollbackModal: null,
      rollbackBatch: null,
      rollbackRow: null,
      rollbackMode: "batch",
      rollbackReason: "",

      generateForm: {
        period_key: ym,
        paid_date: `${ym}-01`,
        financial_year_rule_id: "",
        replace_existing_draft: false,
        include_contributions: true,
        include_loan_repayments: true,
      },
    };
  },

  computed: {
    canPostSelectedBatch() {
      if (!this.selectedBatch) return false;

      if (!["draft", "partially_posted"].includes(this.selectedBatch.status)) {
        return false;
      }

      return this.rows.some((row) => ["draft", "adjusted"].includes(row.status));
    },

    filteredRows() {
      let rows = Array.isArray(this.rows) ? [...this.rows] : [];

      const q = String(this.reviewSearch || "").toLowerCase().trim();

      if (q) {
        rows = rows.filter((row) => {
          const name = String(row.user?.name || "").toLowerCase();
          const phone = String(row.user?.phone || "").toLowerCase();
          const email = String(row.user?.email || "").toLowerCase();

          return name.includes(q) || phone.includes(q) || email.includes(q);
        });
      }

      if (this.hideZeroRows) {
        rows = rows.filter((row) => this.rowTotal(row) > 0);
      }

      switch (this.reviewFilter) {
        case "has_deduction":
          rows = rows.filter((row) => this.rowTotal(row) > 0);
          break;

        case "zero_deduction":
          rows = rows.filter((row) => this.rowTotal(row) <= 0);
          break;

        case "contribution_only":
          rows = rows.filter(
            (row) =>
              Number(row.contribution_amount || 0) > 0 &&
              Number(row.loan_repayment_amount || 0) <= 0,
          );
          break;

        case "loan_only":
          rows = rows.filter(
            (row) =>
              Number(row.loan_repayment_amount || 0) > 0 &&
              Number(row.contribution_amount || 0) <= 0,
          );
          break;

        case "contribution_and_loan":
          rows = rows.filter(
            (row) =>
              Number(row.contribution_amount || 0) > 0 &&
              Number(row.loan_repayment_amount || 0) > 0,
          );
          break;

        case "draft":
        case "adjusted":
        case "skipped":
        case "posted":
        case "failed":
        case "rolled_back":
          rows = rows.filter((row) => row.status === this.reviewFilter);
          break;

        default:
          break;
      }

      return rows;
    },

    visibleSummary() {
      return this.filteredRows.reduce(
        (acc, row) => {
          const contribution = Number(row.contribution_amount || 0);
          const loan = Number(row.loan_repayment_amount || 0);
          const penalty = Number(row.penalty_amount || 0);

          acc.rows += 1;
          acc.contribution += contribution;
          acc.loan += loan;
          acc.penalty += penalty;
          acc.total += contribution + loan + penalty;

          return acc;
        },
        {
          rows: 0,
          contribution: 0,
          loan: 0,
          penalty: 0,
          total: 0,
        },
      );
    },
  },

  mounted() {
    this.generateModal = this.$refs.generateModalEl
      ? Modal.getOrCreateInstance(this.$refs.generateModalEl)
      : null;

    this.rollbackModal = this.$refs.rollbackModalEl
      ? Modal.getOrCreateInstance(this.$refs.rollbackModalEl)
      : null;

    this.$refs.generateModalEl?.addEventListener("shown.bs.modal", () => {
      this.initGeneratePeriodPicker();
    });

    this.$refs.generateModalEl?.addEventListener("hidden.bs.modal", () => {
      this.destroyGeneratePeriodPicker();
    });

    this.loadBatches();
  },

  beforeUnmount() {
    this.destroyGeneratePeriodPicker();
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    niceDate(v) {
      if (!v) return "-";
      return String(v).slice(0, 10);
    },

    labelStatus(status) {
      return String(status || "-").replaceAll("_", " ");
    },

    monthKeyToday() {
      return new Date().toISOString().slice(0, 7);
    },

    defaultPaidDateForPeriod(period) {
      return period ? `${period}-01` : new Date().toISOString().slice(0, 10);
    },

    resetReviewFilters() {
      this.reviewSearch = "";
      this.reviewFilter = "all";
      this.hideZeroRows = false;
    },

    closeSelectedBatch() {
      this.selectedBatch = null;
      this.rows = [];
      this.summary = {};
    },

    rowClass(row) {
      return {
        "zero-row": this.rowTotal(row) <= 0 && row.status !== "skipped",
        "skipped-row": row.status === "skipped",
        "failed-row": row.status === "failed",
        "posted-row": row.status === "posted",
        "rolled-back-row": row.status === "rolled_back",
      };
    },

    markRowAsAdjusted(row) {
      if (!this.canEditRow(row)) return;

      if (["draft", "failed"].includes(row.status)) {
        row.status = "adjusted";
      }
    },

    humanSource(source) {
      return String(source || "")
        .replaceAll("_", " ")
        .replaceAll(";", " · ");
    },

    initGeneratePeriodPicker() {
      this.destroyGeneratePeriodPicker();

      const el = this.$refs.generatePeriodInput;
      if (!el) return;

      const initial = this.generateForm.period_key || this.monthKeyToday();

      this.generatePeriodFp = flatpickr(el, {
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
          this.generateForm.period_key = dateStr || initial;
        },
        onChange: (_, dateStr) => {
          this.generateForm.period_key = dateStr || "";
          this.generateForm.paid_date = this.defaultPaidDateForPeriod(dateStr);
        },
      });

      this.generatePeriodFp.setDate(initial, true, "Y-m");
    },

    destroyGeneratePeriodPicker() {
      if (this.generatePeriodFp) {
        this.generatePeriodFp.destroy();
        this.generatePeriodFp = null;
      }
    },

    statusBadge(status) {
      return (
        {
          draft: "text-bg-warning",
          partially_posted: "text-bg-info",
          posted: "text-bg-success",
          cancelled: "text-bg-secondary",
          rolled_back: "text-bg-secondary",
        }[status] || "text-bg-light border"
      );
    },

    rowStatusBadge(status) {
      return (
        {
          draft: "text-bg-light border",
          adjusted: "text-bg-primary",
          skipped: "text-bg-secondary",
          posted: "text-bg-success",
          failed: "text-bg-danger",
          rolled_back: "text-bg-dark",
        }[status] || "text-bg-light border"
      );
    },

    rowTotal(row) {
      return (
        Number(row.contribution_amount || 0) +
        Number(row.loan_repayment_amount || 0) +
        Number(row.penalty_amount || 0)
      );
    },

    isEditableBatch() {
      return ["draft", "partially_posted"].includes(this.selectedBatch?.status);
    },

    canEditRow(row) {
      if (!this.isEditableBatch()) return false;

      return ["draft", "adjusted", "failed"].includes(row.status);
    },

    canSkipRow(row) {
      if (!this.isEditableBatch()) return false;

      return ["draft", "adjusted", "failed"].includes(row.status);
    },

    canRestoreRow(row) {
      if (!this.isEditableBatch()) return false;

      return row.status === "skipped";
    },

    canRollbackRow(row) {
      return (
        ["posted", "partially_posted"].includes(this.selectedBatch?.status) &&
        row.status === "posted"
      );
    },

    canRollbackBatch(batch) {
      if (!batch) return false;

      return ["posted", "partially_posted"].includes(batch.status);
    },

    openGenerateModal() {
      const ym = this.monthKeyToday();

      this.generateError = "";

      this.generateForm = {
        ...this.generateForm,
        period_key: this.generateForm.period_key || ym,
        paid_date:
          this.generateForm.paid_date ||
          this.defaultPaidDateForPeriod(this.generateForm.period_key || ym),
        replace_existing_draft: false,
        include_contributions: true,
        include_loan_repayments: true,
      };

      this.generateModal?.show();
    },

    async loadBatches(page = 1) {
      this.loadingBatches = true;
      this.error = "";

      try {
        const res = await http.get("/payroll-batches", {
          params: { page },
        });

        const pag = res.data?.data || {};
        this.batches = Array.isArray(pag.data) ? pag.data : [];
        this.batchesMeta = pag;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load payroll batches.";
        this.batches = [];
        this.batchesMeta = {};
      } finally {
        this.loadingBatches = false;
      }
    },

    async generateDraft() {
      this.generating = true;
      this.generateError = "";
      this.success = "";

      try {
        if (
          !this.generateForm.include_contributions &&
          !this.generateForm.include_loan_repayments
        ) {
          throw new Error("Please include at least contributions or loan repayments.");
        }

        const payload = {
          period_key: this.generateForm.period_key,
          paid_date: this.generateForm.paid_date || null,
          replace_existing_draft: this.generateForm.replace_existing_draft,
          include_contributions: this.generateForm.include_contributions,
          include_loan_repayments: this.generateForm.include_loan_repayments,
        };

        if (this.generateForm.financial_year_rule_id) {
          payload.financial_year_rule_id = this.generateForm.financial_year_rule_id;
        }

        const res = await http.post("/payroll-batches/generate", payload);

        this.generateModal?.hide();
        this.success = res.data?.message || "Payroll draft generated successfully.";

        await this.loadBatches();

        const batch = res.data?.data;
        if (batch?.id) await this.openBatch(batch);
      } catch (e) {
        this.generateError =
          e?.response?.data?.message ||
          e?.message ||
          "Failed to generate payroll draft.";
      } finally {
        this.generating = false;
      }
    },

    async openBatch(batch) {
      this.selectedBatch = batch;
      this.resetReviewFilters();
      await this.loadBatch(batch.id);
    },

    async loadBatch(id) {
      this.loadingBatch = true;
      this.error = "";

      try {
        const res = await http.get(`/payroll-batches/${id}`);

        this.selectedBatch = res.data?.data || null;
        this.rows = Array.isArray(this.selectedBatch?.rows)
          ? this.selectedBatch.rows
          : [];
        this.summary = res.data?.summary || {};
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load payroll batch.";
        this.selectedBatch = null;
        this.rows = [];
        this.summary = {};
      } finally {
        this.loadingBatch = false;
      }
    },

    async saveRow(row) {
      this.savingRowId = row.id;
      this.error = "";
      this.success = "";

      try {
        const res = await http.patch(
          `/payroll-batches/${this.selectedBatch.id}/rows/${row.id}`,
          {
            contribution_amount: Number(row.contribution_amount || 0),
            loan_repayment_amount: Number(row.loan_repayment_amount || 0),
            penalty_amount: Number(row.penalty_amount || 0),
            status: "adjusted",
            notes: row.notes || null,
          },
        );

        this.replaceRow(res.data?.data);
        this.summary = res.data?.summary || this.summary;
        this.success = "Row updated.";
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to update row.";
      } finally {
        this.savingRowId = null;
      }
    },

    async skipRow(row) {
      if (!confirm(`Skip ${row.user?.name || "this member"} for this batch?`)) {
        return;
      }

      this.savingRowId = row.id;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post(
          `/payroll-batches/${this.selectedBatch.id}/rows/${row.id}/skip`,
          { notes: row.notes || "Skipped during review." },
        );

        this.replaceRow(res.data?.data);
        this.summary = res.data?.summary || this.summary;
        this.success = "Row skipped.";
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to skip row.";
      } finally {
        this.savingRowId = null;
      }
    },

    async unskipRow(row) {
      this.savingRowId = row.id;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post(
          `/payroll-batches/${this.selectedBatch.id}/rows/${row.id}/unskip`,
        );

        this.replaceRow(res.data?.data);
        this.summary = res.data?.summary || this.summary;
        this.success = "Row restored.";
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to restore row.";
      } finally {
        this.savingRowId = null;
      }
    },

    async postBatch() {
      const message =
        this.selectedBatch.status === "partially_posted"
          ? "Post remaining draft/adjusted rows now? Already posted rows will not be affected."
          : "Post this payroll contribution batch now? Members will be notified by email.";

      if (!confirm(message)) {
        return;
      }

      this.posting = true;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post(`/payroll-batches/${this.selectedBatch.id}/post`);

        this.success =
          res.data?.message || "Payroll contributions posted successfully.";

        const id = this.selectedBatch.id;

        await this.loadBatches();
        await this.loadBatch(id);
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to post payroll batch.";
        if (this.selectedBatch?.id) await this.loadBatch(this.selectedBatch.id);
      } finally {
        this.posting = false;
      }
    },

    async deleteBatch(batch) {
      if (
        !confirm(
          `Delete draft payroll batch for ${batch.period_key}? This cannot be undone.`,
        )
      ) {
        return;
      }

      this.error = "";
      this.success = "";

      try {
        await http.delete(`/payroll-batches/${batch.id}`);

        this.success = "Payroll draft deleted successfully.";

        if (this.selectedBatch?.id === batch.id) {
          this.closeSelectedBatch();
        }

        await this.loadBatches(this.batchesMeta.current_page || 1);
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to delete payroll draft.";
      }
    },

    openRollbackModal(batch) {
      this.rollbackMode = "batch";
      this.rollbackBatch = batch;
      this.rollbackRow = null;
      this.rollbackReason = "";
      this.error = "";
      this.success = "";
      this.rollbackModal?.show();
    },

    openRowRollbackModal(row) {
      this.rollbackMode = "row";
      this.rollbackBatch = this.selectedBatch;
      this.rollbackRow = row;
      this.rollbackReason = "";
      this.error = "";
      this.success = "";
      this.rollbackModal?.show();
    },

    async confirmRollback() {
      if (this.rollbackMode === "row") {
        await this.rollbackPostedRow();
      } else {
        await this.rollbackPostedBatch();
      }
    },

    async rollbackPostedBatch() {
      if (!this.rollbackBatch?.id) return;

      this.rollingBack = true;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post(
          `/payroll-batches/${this.rollbackBatch.id}/rollback`,
          {
            reason: this.rollbackReason,
          },
        );

        this.success =
          res.data?.message ||
          "Payroll batch rolled back successfully.";

        this.rollbackModal?.hide();

        const currentPage = this.batchesMeta.current_page || 1;
        const rolledBackId = this.rollbackBatch.id;

        await this.loadBatches(currentPage);

        if (this.selectedBatch?.id === rolledBackId) {
          await this.loadBatch(rolledBackId);
        }

        this.rollbackBatch = null;
        this.rollbackRow = null;
        this.rollbackReason = "";
        this.rollbackMode = "batch";
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to rollback payroll batch.";
      } finally {
        this.rollingBack = false;
      }
    },

    async rollbackPostedRow() {
      if (!this.rollbackBatch?.id || !this.rollbackRow?.id) return;

      const rowId = this.rollbackRow.id;

      this.rollingBack = true;
      this.rollingBackRowId = rowId;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post(
          `/payroll-batches/${this.rollbackBatch.id}/rows/${rowId}/rollback`,
          {
            reason: this.rollbackReason,
          },
        );

        this.success =
          res.data?.message ||
          "Payroll row rolled back successfully.";

        this.rollbackModal?.hide();

        await this.loadBatches(this.batchesMeta.current_page || 1);

        if (this.selectedBatch?.id) {
          await this.loadBatch(this.selectedBatch.id);
        }

        this.rollbackBatch = null;
        this.rollbackRow = null;
        this.rollbackReason = "";
        this.rollbackMode = "batch";
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to rollback payroll row.";
      } finally {
        this.rollingBack = false;
        this.rollingBackRowId = null;
      }
    },

    replaceRow(updated) {
      if (!updated?.id) return;

      const idx = this.rows.findIndex((r) => Number(r.id) === Number(updated.id));

      if (idx >= 0) {
        this.rows.splice(idx, 1, updated);
      }
    },
  },
};
</script>

<style scoped>
.payroll-page {
  color: #0f172a;
}

.summary-box {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 16px;
  padding: 14px;
}

.review-tools {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 16px;
  padding: 14px;
}

.visible-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.85rem;
}

.visible-summary > div {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  padding: 6px 12px;
}

.review-table-wrap {
  overflow-x: hidden;
  border-radius: 16px;
}

.review-table {
  width: 100%;
  table-layout: fixed;
}

.review-table th:nth-child(1),
.review-table td:nth-child(1) {
  width: 17%;
}

.review-table th:nth-child(2),
.review-table td:nth-child(2) {
  width: 11%;
}

.review-table th:nth-child(3),
.review-table td:nth-child(3),
.review-table th:nth-child(4),
.review-table td:nth-child(4),
.review-table th:nth-child(5),
.review-table td:nth-child(5) {
  width: 10%;
}

.review-table th:nth-child(6),
.review-table td:nth-child(6) {
  width: 9%;
}

.review-table th:nth-child(7),
.review-table td:nth-child(7) {
  width: 9%;
}

.review-table th:nth-child(8),
.review-table td:nth-child(8) {
  width: 14%;
}

.review-table th:nth-child(9),
.review-table td:nth-child(9) {
  width: 10%;
}

.review-table th,
.review-table td {
  vertical-align: middle;
  white-space: normal;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.review-table .form-control-sm {
  min-width: 0;
  width: 100%;
}

.review-table .btn-group {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
}

.zero-row {
  background: #fffaf0;
}

.skipped-row {
  opacity: 0.7;
  background: #f8fafc;
}

.failed-row {
  background: #fff1f2;
}

.posted-row {
  background: #f0fdf4;
}

.posted-row input,
.posted-row textarea {
  background: #f8fafc;
  cursor: not-allowed;
}

.rolled-back-row {
  opacity: 0.7;
  background: #f1f5f9;
  text-decoration: line-through;
}

.review-table td:first-child {
  min-width: 0;
}

.review-table td:first-child .fw-semibold {
  overflow-wrap: anywhere;
}

.table td:last-child .btn {
  margin-bottom: 4px;
}

.table td:last-child {
  white-space: nowrap;
}

.form-control,
.form-select,
.btn,
.card,
.modal-content {
  border-radius: 14px;
}

@media (max-width: 1199px) {
  .review-table {
    font-size: 0.92rem;
  }

  .review-table .btn {
    font-size: 0.75rem;
    padding: 0.3rem 0.45rem;
  }
}

@media (max-width: 767.98px) {
  .table-responsive {
    overflow-x: visible !important;
  }

  .review-table,
  .review-table thead,
  .review-table tbody,
  .review-table th,
  .review-table td,
  .review-table tr {
    display: block;
    width: 100%;
  }

  .review-table thead {
    display: none;
  }

  .review-table tfoot {
    display: none;
  }

  .review-table tr {
    margin-bottom: 14px;
    border: 1px solid #e2e8f0;
    border-radius: 14px;
    background: #fff;
    padding: 12px;
  }

  .review-table td {
    border: 0;
    padding: 8px 0;
    text-align: left !important;
  }

  .review-table td::before {
    content: attr(data-label);
    display: block;
    font-size: 0.78rem;
    font-weight: 700;
    color: #64748b;
    margin-bottom: 4px;
  }

  .review-table .btn-group {
    justify-content: flex-start;
  }

  .visible-summary > div {
    width: 100%;
    border-radius: 12px;
  }
}
</style>