<template>
  <div class="container-fluid py-3 py-md-4 payroll-page">
    <!-- Header -->
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">Contributions & Repayments</h3>

        <div class="text-muted small">
          Generate, review, adjust, post and roll back monthly payroll batches.
        </div>
      </div>

      <button
        class="btn btn-primary"
        :disabled="loadingFinancialYears || financialYears.length === 0"
        @click="openGenerateModal"
      >
        <i class="bi bi-plus-circle me-2"></i>
        Generate Draft
      </button>
    </div>

    <div v-if="error" class="alert alert-danger">
      {{ error }}
    </div>

    <div v-if="success" class="alert alert-success">
      {{ success }}
    </div>

    <div
      v-if="!loadingFinancialYears && financialYears.length === 0"
      class="alert alert-warning"
    >
      No financial year is available for the active group. Create or activate a
      financial year before generating payroll.
    </div>

    <!-- Batches -->
    <div class="card shadow-sm border-0 mb-3">
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        <strong>Payroll Batches</strong>

        <span class="text-muted small">
          {{ batchesMeta.total || 0 }} record(s)
        </span>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Period</th>
                <th>Financial Year</th>
                <th>Status</th>
                <th>Rows</th>
                <th>Paid Date</th>
                <th>Generated</th>
                <th>Posted</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="batch in batches" :key="batch.id">
                <td class="fw-semibold">
                  {{ batch.period_key }}
                </td>

                <td>
                  {{ batch.financial_year?.year_key || "-" }}
                </td>

                <td>
                  <span
                    class="badge"
                    :class="statusBadge(batch.status)"
                  >
                    {{ labelStatus(batch.status) }}
                  </span>
                </td>

                <td>
                  {{ batch.rows_count || 0 }}
                </td>

                <td>
                  {{ niceDate(batch.paid_date) }}
                </td>

                <td>
                  {{ batch.generated_by?.name || "-" }}
                </td>

                <td>
                  {{ batch.posted_by?.name || "-" }}
                </td>

                <td class="text-end">
                  <button
                    class="btn btn-sm btn-outline-primary"
                    @click="openBatch(batch)"
                  >
                    <i class="bi bi-eye me-1"></i>
                    Review
                  </button>

                  <button
                    v-if="batch.status === 'draft'"
                    class="btn btn-sm btn-outline-danger ms-1"
                    @click="deleteBatch(batch)"
                  >
                    <i class="bi bi-trash me-1"></i>
                    Delete
                  </button>

                  <button
                    v-if="canRollbackBatch(batch)"
                    class="btn btn-sm btn-outline-warning ms-1"
                    @click="openRollbackModal(batch)"
                  >
                    <i class="bi bi-arrow-counterclockwise me-1"></i>
                    Rollback
                  </button>
                </td>
              </tr>

              <tr v-if="loadingBatches">
                <td colspan="8" class="text-center text-muted py-4">
                  <span
                    class="spinner-border spinner-border-sm me-2"
                  ></span>
                  Loading payroll batches...
                </td>
              </tr>

              <tr v-if="!loadingBatches && batches.length === 0">
                <td colspan="8" class="text-center text-muted py-4">
                  No payroll batches found.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div
        class="card-footer bg-white d-flex justify-content-between align-items-center"
      >
        <small class="text-muted">
          Page {{ batchesMeta.current_page || 1 }} /
          {{ batchesMeta.last_page || 1 }}
        </small>

        <div class="btn-group">
          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="
              loadingBatches ||
              (batchesMeta.current_page || 1) <= 1
            "
            @click="
              loadBatches(
                (batchesMeta.current_page || 1) - 1
              )
            "
          >
            Prev
          </button>

          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="
              loadingBatches ||
              (batchesMeta.current_page || 1) >=
                (batchesMeta.last_page || 1)
            "
            @click="
              loadBatches(
                (batchesMeta.current_page || 1) + 1
              )
            "
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Batch Review -->
    <div
      v-if="selectedBatch"
      class="card shadow-sm border-0"
    >
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        <div>
          <strong>
            Review Batch: {{ selectedBatch.period_key }}
          </strong>

          <div class="text-muted small mt-1">
            Financial year:
            <strong>
              {{ selectedBatch.financial_year?.year_key || "-" }}
            </strong>
          </div>

          <div class="text-muted small mt-1">
            Status:
            <span
              class="badge"
              :class="statusBadge(selectedBatch.status)"
            >
              {{ labelStatus(selectedBatch.status) }}
            </span>
          </div>

          <div
            v-if="selectedBatch.rolled_back_at"
            class="small text-danger mt-1"
          >
            Rollback recorded on
            {{ niceDateTime(selectedBatch.rolled_back_at) }}

            <span v-if="selectedBatch.rollback_reason">
              · Reason: {{ selectedBatch.rollback_reason }}
            </span>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            @click="closeSelectedBatch"
          >
            Close
          </button>

          <button
            v-if="isEditableBatch()"
            class="btn btn-outline-warning btn-sm"
            :disabled="
              bulkSkipping ||
              savingRowId !== null ||
              zeroEditableRows.length === 0
            "
            @click="skipZeroRows"
          >
            <span v-if="bulkSkipping">
              <span
                class="spinner-border spinner-border-sm me-1"
              ></span>
              Skipping...
            </span>

            <span v-else>
              <i class="bi bi-skip-forward me-1"></i>
              Skip Zero Rows
              <span v-if="zeroEditableRows.length">
                ({{ zeroEditableRows.length }})
              </span>
            </span>
          </button>

          <button
            class="btn btn-success btn-sm"
            :disabled="
              posting ||
              !canPostSelectedBatch ||
              zeroUnresolvedRows.length > 0
            "
            @click="postBatch"
          >
            <span v-if="posting">
              <span
                class="spinner-border spinner-border-sm me-1"
              ></span>
              Posting...
            </span>

            <span v-else>
              <i class="bi bi-check2-circle me-1"></i>

              {{
                selectedBatch.status === "partially_posted"
                  ? "Post Remaining Rows"
                  : "Post Batch"
              }}
            </span>
          </button>

          <button
            class="btn btn-outline-warning btn-sm"
            :disabled="
              rollingBack ||
              !canRollbackBatch(selectedBatch)
            "
            @click="openRollbackModal(selectedBatch)"
          >
            <span v-if="rollingBack">
              Rolling back...
            </span>

            <span v-else>
              <i
                class="bi bi-arrow-counterclockwise me-1"
              ></i>
              Rollback Posted Rows
            </span>
          </button>
        </div>
      </div>

      <div class="card-body">
        <div
          v-if="selectedBatch.status === 'partially_posted'"
          class="alert alert-info small"
        >
          Some rows have already been posted. Posted rows are locked. Draft,
          adjusted and failed rows can still be reviewed. Posted rows may be
          rolled back individually.
        </div>

        <div
          v-if="zeroUnresolvedRows.length > 0"
          class="alert alert-warning small"
        >
          {{ zeroUnresolvedRows.length }} unresolved row(s) have a zero total.
          Skip them before posting the batch.
        </div>

        <div class="row g-2 mb-3">
          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">
                Rows
              </div>

              <strong>
                {{ summary.rows_count || rows.length || 0 }}
              </strong>
            </div>
          </div>

          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">
                Contributions
              </div>

              <strong>
                {{ fmt(summary.contribution_total) }} RWF
              </strong>
            </div>
          </div>

          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">
                Loan Repayments
              </div>

              <strong>
                {{ fmt(summary.loan_repayment_total) }} RWF
              </strong>
            </div>
          </div>

          <div class="col-md-3">
            <div class="summary-box">
              <div class="text-muted small">
                Grand Total
              </div>

              <strong>
                {{ fmt(summary.grand_total) }} RWF
              </strong>
            </div>
          </div>
        </div>

        <div class="small text-muted mb-3">
          Draft:
          <strong>{{ summary.draft_count || 0 }}</strong>
          · Adjusted:
          <strong>{{ summary.adjusted_count || 0 }}</strong>
          · Skipped:
          <strong>{{ summary.skipped_count || 0 }}</strong>
          · Posted:
          <strong>{{ summary.posted_count || 0 }}</strong>
          · Failed:
          <strong>{{ summary.failed_count || 0 }}</strong>
          · Rolled back:
          <strong>{{ summary.rolled_back_count || 0 }}</strong>
        </div>

        <!-- Review Tools -->
        <div class="review-tools mb-3">
          <div class="row g-2 align-items-end">
            <div class="col-lg-4 col-md-6">
              <label
                class="form-label small text-muted mb-1"
              >
                Search member
              </label>

              <input
                v-model.trim="reviewSearch"
                type="text"
                class="form-control form-control-sm"
                placeholder="Search by name, phone or email..."
              />
            </div>

            <div class="col-lg-4 col-md-6">
              <label
                class="form-label small text-muted mb-1"
              >
                Filter rows
              </label>

              <select
                v-model="reviewFilter"
                class="form-select form-select-sm"
              >
                <option value="all">
                  All rows
                </option>

                <option value="has_deduction">
                  Has deduction
                </option>

                <option value="zero_deduction">
                  Zero deduction
                </option>

                <option value="contribution_only">
                  Contribution only
                </option>

                <option value="loan_only">
                  Loan only
                </option>

                <option value="contribution_and_loan">
                  Contribution + loan
                </option>

                <option value="draft">
                  Draft
                </option>

                <option value="adjusted">
                  Adjusted
                </option>

                <option value="skipped">
                  Skipped
                </option>

                <option value="posted">
                  Posted
                </option>

                <option value="failed">
                  Failed
                </option>

                <option value="rolled_back">
                  Rolled back
                </option>
              </select>
            </div>

            <div class="col-lg-4 col-md-12">
              <div
                class="d-flex flex-wrap gap-2 justify-content-lg-end"
              >
                <button
                  class="btn btn-sm"
                  :class="
                    hideZeroRows
                      ? 'btn-primary'
                      : 'btn-outline-secondary'
                  "
                  @click="hideZeroRows = !hideZeroRows"
                >
                  <i class="bi bi-funnel me-1"></i>

                  {{
                    hideZeroRows
                      ? "Showing Deductions Only"
                      : "Hide Zero Rows"
                  }}
                </button>

                <button
                  class="btn btn-sm btn-outline-secondary"
                  @click="resetReviewFilters"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div class="visible-summary mt-3">
            <div>
              Visible Rows:
              <strong>{{ visibleSummary.rows }}</strong>
              <span class="text-muted">
                / {{ rows.length }}
              </span>
            </div>

            <div>
              Contributions:
              <strong>
                {{ fmt(visibleSummary.contribution) }} RWF
              </strong>
            </div>

            <div>
              Loans:
              <strong>
                {{ fmt(visibleSummary.loan) }} RWF
              </strong>
            </div>

            <div>
              Penalties:
              <strong>
                {{ fmt(visibleSummary.penalty) }} RWF
              </strong>
            </div>

            <div>
              Total:
              <strong>
                {{ fmt(visibleSummary.total) }} RWF
              </strong>
            </div>
          </div>
        </div>

        <div class="table-responsive review-table-wrap">
          <table class="table table-sm align-middle review-table">
            <thead class="table-light">
              <tr>
                <th>Member</th>
                <th class="text-end">
                  Suggested Contribution
                </th>
                <th class="text-end">
                  Contribution
                </th>
                <th class="text-end">
                  Loan Repayment
                </th>
                <th class="text-end">
                  Penalty
                </th>
                <th class="text-end">
                  Total
                </th>
                <th>Status</th>
                <th>Notes / Details</th>
                <th class="text-end">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="row in filteredRows"
                :key="row.id"
                :class="rowClass(row)"
              >
                <td data-label="Member">
                  <div class="fw-semibold">
                    {{ row.user?.name || "-" }}
                  </div>

                  <div class="small text-muted">
                    {{
                      row.user?.phone ||
                      row.user?.email ||
                      "-"
                    }}
                  </div>

                  <div
                    v-if="row.status === 'posted'"
                    class="small mt-1"
                  >
                    <span class="badge text-bg-success">
                      <i class="bi bi-lock-fill me-1"></i>
                      Posted & locked
                    </span>
                  </div>

                  <div
                    v-if="row.status === 'rolled_back'"
                    class="small mt-1"
                  >
                    <span class="badge text-bg-dark">
                      <i
                        class="bi bi-arrow-counterclockwise me-1"
                      ></i>
                      Rolled back
                    </span>
                  </div>

                  <div
                    v-if="
                      rowTotal(row) <= 0 &&
                      !['skipped', 'rolled_back'].includes(
                        row.status
                      )
                    "
                    class="small mt-1"
                  >
                    <span class="badge text-bg-light border">
                      Zero deduction
                    </span>
                  </div>
                </td>

                <td
                  data-label="Suggested Contribution"
                  class="text-end text-muted"
                >
                  {{ fmt(row.suggested_contribution_amount) }}
                </td>

                <td data-label="Contribution">
                  <input
                    v-model.number="row.contribution_amount"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control form-control-sm text-end"
                    :disabled="!canEditRow(row)"
                    @input="markRowAsAdjusted(row)"
                  />
                </td>

                <td data-label="Loan Repayment">
                  <input
                    v-model.number="row.loan_repayment_amount"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control form-control-sm text-end"
                    :disabled="!canEditRow(row)"
                    @input="markRowAsAdjusted(row)"
                  />

                  <div class="small text-muted mt-1">
                    Suggested:
                    {{
                      fmt(
                        row.suggested_loan_repayment_amount
                      )
                    }}
                    RWF
                  </div>

                  <div
                    v-if="row.loan_installment"
                    class="small text-muted mt-1"
                  >
                    Installment
                    #{{ row.loan_installment.installment_no }}
                    · Due
                    {{
                      niceDate(
                        row.loan_installment.due_date
                      )
                    }}
                  </div>

                  <div
                    v-if="row.loan_installment"
                    class="small text-muted"
                  >
                    Outstanding:
                    {{
                      fmt(
                        installmentOutstanding(
                          row.loan_installment
                        )
                      )
                    }}
                    RWF
                  </div>

                  <div
                    v-if="repaymentAllocations(row).length"
                    class="allocation-list mt-2"
                  >
                    <div class="small fw-semibold">
                      Posted allocations
                    </div>

                    <div
                      v-for="allocation in repaymentAllocations(row)"
                      :key="allocation.id"
                      class="allocation-item small text-muted"
                    >
                      Installment
                      #{{
                        allocation.installment
                          ?.installment_no || "-"
                      }}:
                      {{
                        fmt(allocation.allocated_amount)
                      }}
                      RWF
                    </div>
                  </div>
                </td>

                <td data-label="Penalty">
                  <input
                    :value="fmt(row.penalty_amount)"
                    type="text"
                    class="form-control form-control-sm text-end"
                    disabled
                  />

                  <div class="small text-muted mt-1">
                    Managed separately
                  </div>
                </td>

                <td
                  data-label="Total"
                  class="text-end fw-semibold"
                >
                  {{ fmt(rowTotal(row)) }}
                </td>

                <td data-label="Status">
                  <span
                    class="badge"
                    :class="rowStatusBadge(row.status)"
                  >
                    {{ labelStatus(row.status) }}
                  </span>
                </td>

                <td data-label="Notes / Details">
                  <input
                    v-model="row.notes"
                    class="form-control form-control-sm"
                    placeholder="Optional note"
                    :disabled="!canEditRow(row)"
                    @input="markRowAsAdjusted(row)"
                  />

                  <div
                    v-if="row.source_hint"
                    class="small text-muted mt-1"
                  >
                    {{ humanSource(row.source_hint) }}
                  </div>

                  <div
                    v-if="row.error_message"
                    class="small text-danger mt-1"
                  >
                    {{ row.error_message }}
                  </div>
                </td>

                <td
                  data-label="Actions"
                  class="text-end"
                >
                  <div class="btn-group btn-group-sm">
                    <button
                      v-if="canEditRow(row)"
                      class="btn btn-outline-primary"
                      :disabled="
                        savingRowId === row.id ||
                        bulkSkipping
                      "
                      @click="saveRow(row)"
                    >
                      <span
                        v-if="savingRowId === row.id"
                        class="spinner-border spinner-border-sm"
                      ></span>

                      <span v-else>
                        Save
                      </span>
                    </button>

                    <button
                      v-if="canSkipRow(row)"
                      class="btn btn-outline-warning"
                      :disabled="
                        savingRowId === row.id ||
                        bulkSkipping
                      "
                      @click="skipRow(row)"
                    >
                      Skip
                    </button>

                    <button
                      v-if="canRestoreRow(row)"
                      class="btn btn-outline-success"
                      :disabled="
                        savingRowId === row.id ||
                        bulkSkipping
                      "
                      @click="unskipRow(row)"
                    >
                      Restore
                    </button>

                    <button
                      v-if="canRollbackRow(row)"
                      class="btn btn-outline-danger"
                      :disabled="
                        rollingBackRowId === row.id
                      "
                      @click="openRowRollbackModal(row)"
                    >
                      <span
                        v-if="
                          rollingBackRowId === row.id
                        "
                      >
                        <span
                          class="spinner-border spinner-border-sm"
                        ></span>
                      </span>

                      <span v-else>
                        Rollback
                      </span>
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="loadingBatch">
                <td
                  colspan="9"
                  class="text-center text-muted py-4"
                >
                  <span
                    class="spinner-border spinner-border-sm me-2"
                  ></span>
                  Loading batch...
                </td>
              </tr>

              <tr
                v-if="
                  !loadingBatch &&
                  rows.length === 0
                "
              >
                <td
                  colspan="9"
                  class="text-center text-muted py-4"
                >
                  No rows in this batch.
                </td>
              </tr>

              <tr
                v-if="
                  !loadingBatch &&
                  rows.length > 0 &&
                  filteredRows.length === 0
                "
              >
                <td
                  colspan="9"
                  class="text-center text-muted py-4"
                >
                  No rows match the selected filter.
                </td>
              </tr>
            </tbody>

            <tfoot
              v-if="filteredRows.length > 0"
              class="table-light"
            >
              <tr>
                <th>Visible Total</th>
                <th></th>

                <th class="text-end">
                  {{ fmt(visibleSummary.contribution) }}
                </th>

                <th class="text-end">
                  {{ fmt(visibleSummary.loan) }}
                </th>

                <th class="text-end">
                  {{ fmt(visibleSummary.penalty) }}
                </th>

                <th class="text-end">
                  {{ fmt(visibleSummary.total) }}
                </th>

                <th colspan="3"></th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>

    <!-- Generate Modal -->
    <div
      class="modal fade"
      ref="generateModalEl"
      tabindex="-1"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              Generate Payroll Draft
            </h5>

            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
              :disabled="generating"
            ></button>
          </div>

          <div class="modal-body">
            <div
              v-if="generateError"
              class="alert alert-danger"
            >
              {{ generateError }}
            </div>

            <div class="mb-3">
              <label class="form-label">
                Financial Year
              </label>

              <select
                v-model="generateForm.financial_year_rule_id"
                class="form-select"
                :disabled="
                  loadingFinancialYears ||
                  generating
                "
                @change="onFinancialYearChanged"
              >
                <option value="" disabled>
                  Select financial year
                </option>

                <option
                  v-for="year in financialYears"
                  :key="year.id"
                  :value="year.id"
                >
                  {{ year.year_key }}
                  {{ year.is_active ? "— Active" : "" }}
                </option>
              </select>

              <div
                v-if="selectedFinancialYear"
                class="small text-muted mt-1"
              >
                {{
                  niceDate(
                    selectedFinancialYear.start_date
                  )
                }}
                to
                {{
                  niceDate(
                    selectedFinancialYear.end_date
                  )
                }}
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">
                Period
              </label>

              <input
                ref="generatePeriodInput"
                type="text"
                class="form-control"
                placeholder="Pick month..."
                readonly
              />

              <div class="text-muted small mt-1">
                Selected:
                <strong>
                  {{
                    generateForm.period_key ||
                    "—"
                  }}
                </strong>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">
                Paid Date
              </label>

              <input
                v-model="generateForm.paid_date"
                type="date"
                class="form-control"
                :min="paidDateMin"
                :max="paidDateMax"
                :disabled="generating"
              />

              <div class="small text-muted mt-1">
                The paid date must be within the selected
                financial year.
              </div>
            </div>

            <div class="form-check">
              <input
                id="replaceDraft"
                v-model="
                  generateForm.replace_existing_draft
                "
                type="checkbox"
                class="form-check-input"
                :disabled="generating"
              />

              <label
                for="replaceDraft"
                class="form-check-label"
              >
                Replace existing draft for this period
              </label>
            </div>

            <hr />

            <div class="form-check mb-2">
              <input
                id="includeContributions"
                v-model="
                  generateForm.include_contributions
                "
                type="checkbox"
                class="form-check-input"
                :disabled="generating"
              />

              <label
                for="includeContributions"
                class="form-check-label"
              >
                Include Contributions
              </label>
            </div>

            <div class="form-check mb-2">
              <input
                id="includeLoans"
                v-model="
                  generateForm.include_loan_repayments
                "
                type="checkbox"
                class="form-check-input"
                :disabled="generating"
              />

              <label
                for="includeLoans"
                class="form-check-label"
              >
                Include Loan Repayments
              </label>
            </div>

            <div
              class="alert alert-info small mt-2 mb-0"
            >
              <strong>Tip:</strong>
              For historical periods where contributions were
              already recorded, uncheck
              <strong>Include Contributions</strong>
              and keep
              <strong>Include Loan Repayments</strong>
              selected.
            </div>

            <div class="text-muted small mt-2">
              This creates a draft only. Nothing is posted until
              the batch is reviewed and confirmed.
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary"
              data-bs-dismiss="modal"
              :disabled="generating"
            >
              Cancel
            </button>

            <button
              class="btn btn-primary"
              :disabled="
                generating ||
                !generateForm.financial_year_rule_id ||
                !generateForm.period_key ||
                !generateForm.paid_date ||
                (!generateForm.include_contributions &&
                  !generateForm.include_loan_repayments)
              "
              @click="generateDraft"
            >
              <span v-if="generating">
                <span
                  class="spinner-border spinner-border-sm me-1"
                ></span>
                Generating...
              </span>

              <span v-else>
                Generate Draft
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Rollback Modal -->
    <div
      class="modal fade"
      ref="rollbackModalEl"
      tabindex="-1"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title text-warning">
              <i
                class="bi bi-arrow-counterclockwise me-2"
              ></i>

              {{
                rollbackMode === "row"
                  ? "Rollback Posted Row"
                  : "Rollback Posted Batch"
              }}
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
                This reverses only the selected payroll row,
                including all installment allocations created by
                its loan repayment.
              </span>

              <span v-else>
                This reverses every currently posted row in the
                selected payroll batch. Skipped and unposted rows
                are not affected.
              </span>
            </div>

            <div
              v-if="rollbackBatch"
              class="mb-3"
            >
              <div class="small text-muted">
                Batch
              </div>

              <div class="fw-bold">
                Period {{ rollbackBatch.period_key }}
                · ID #{{ rollbackBatch.id }}
              </div>

              <div class="small text-muted">
                Paid date:
                {{ niceDate(rollbackBatch.paid_date) }}
              </div>
            </div>

            <div
              v-if="
                rollbackMode === 'row' &&
                rollbackRow
              "
              class="mb-3"
            >
              <div class="small text-muted">
                Selected row
              </div>

              <div class="fw-bold">
                {{
                  rollbackRow.user?.name ||
                  "Member"
                }}
              </div>

              <div class="small text-muted">
                Contribution:
                {{
                  fmt(
                    rollbackRow.contribution_amount
                  )
                }}
                RWF · Loan:
                {{
                  fmt(
                    rollbackRow.loan_repayment_amount
                  )
                }}
                RWF · Total:
                {{ fmt(rowTotal(rollbackRow)) }}
                RWF
              </div>

              <div
                v-if="
                  repaymentAllocations(rollbackRow)
                    .length
                "
                class="small text-muted mt-1"
              >
                {{
                  repaymentAllocations(rollbackRow)
                    .length
                }}
                installment allocation(s) will be reversed.
              </div>
            </div>

            <label class="form-label">
              Rollback reason
            </label>

            <textarea
              v-model.trim="rollbackReason"
              class="form-control"
              rows="4"
              maxlength="500"
              placeholder="Example: Wrong amount posted. The row needs correction."
              :disabled="rollingBack"
            ></textarea>

            <div
              class="d-flex justify-content-between text-muted small mt-2"
            >
              <span>
                Minimum 3 characters required.
              </span>

              <span>
                {{ rollbackReason.length }}/500
              </span>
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
              :disabled="
                rollingBack ||
                rollbackReason.length < 3
              "
              @click="confirmRollback"
            >
              <span v-if="rollingBack">
                <span
                  class="spinner-border spinner-border-sm me-1"
                ></span>
                Rolling back...
              </span>

              <span v-else>
                <i
                  class="bi bi-arrow-counterclockwise me-1"
                ></i>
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
    const today = new Date()
      .toISOString()
      .slice(0, 10);

    const currentPeriod = today.slice(0, 7);

    return {
      loadingBatches: false,
      loadingBatch: false,
      loadingFinancialYears: false,

      generating: false,
      posting: false,
      rollingBack: false,
      bulkSkipping: false,

      rollingBackRowId: null,
      savingRowId: null,

      error: "",
      success: "",
      generateError: "",

      batches: [],
      batchesMeta: {},

      financialYears: [],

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
        period_key: currentPeriod,
        paid_date: `${currentPeriod}-01`,
        financial_year_rule_id: "",
        replace_existing_draft: false,
        include_contributions: true,
        include_loan_repayments: true,
      },
    };
  },

  computed: {
    selectedFinancialYear() {
      return (
        this.financialYears.find(
          (year) =>
            Number(year.id) ===
            Number(
              this.generateForm
                .financial_year_rule_id
            ),
        ) || null
      );
    },

    paidDateMin() {
      return this.selectedFinancialYear?.start_date
        ? String(
            this.selectedFinancialYear.start_date,
          ).slice(0, 10)
        : null;
    },

    paidDateMax() {
      return this.selectedFinancialYear?.end_date
        ? String(
            this.selectedFinancialYear.end_date,
          ).slice(0, 10)
        : null;
    },

    canPostSelectedBatch() {
      if (!this.selectedBatch) {
        return false;
      }

      if (
        ![
          "draft",
          "partially_posted",
        ].includes(this.selectedBatch.status)
      ) {
        return false;
      }

      return this.rows.some(
        (row) =>
          ["draft", "adjusted"].includes(
            row.status,
          ) && this.rowTotal(row) > 0,
      );
    },

    zeroEditableRows() {
      return this.rows.filter(
        (row) =>
          this.canSkipRow(row) &&
          this.rowTotal(row) <= 0,
      );
    },

    zeroUnresolvedRows() {
      return this.rows.filter(
        (row) =>
          ["draft", "adjusted", "failed"].includes(
            row.status,
          ) && this.rowTotal(row) <= 0,
      );
    },

    filteredRows() {
      let rows = Array.isArray(this.rows)
        ? [...this.rows]
        : [];

      const query = String(
        this.reviewSearch || "",
      )
        .toLowerCase()
        .trim();

      if (query) {
        rows = rows.filter((row) => {
          const name = String(
            row.user?.name || "",
          ).toLowerCase();

          const phone = String(
            row.user?.phone || "",
          ).toLowerCase();

          const email = String(
            row.user?.email || "",
          ).toLowerCase();

          return (
            name.includes(query) ||
            phone.includes(query) ||
            email.includes(query)
          );
        });
      }

      if (this.hideZeroRows) {
        rows = rows.filter(
          (row) => this.rowTotal(row) > 0,
        );
      }

      switch (this.reviewFilter) {
        case "has_deduction":
          rows = rows.filter(
            (row) => this.rowTotal(row) > 0,
          );
          break;

        case "zero_deduction":
          rows = rows.filter(
            (row) => this.rowTotal(row) <= 0,
          );
          break;

        case "contribution_only":
          rows = rows.filter(
            (row) =>
              Number(
                row.contribution_amount || 0,
              ) > 0 &&
              Number(
                row.loan_repayment_amount || 0,
              ) <= 0,
          );
          break;

        case "loan_only":
          rows = rows.filter(
            (row) =>
              Number(
                row.loan_repayment_amount || 0,
              ) > 0 &&
              Number(
                row.contribution_amount || 0,
              ) <= 0,
          );
          break;

        case "contribution_and_loan":
          rows = rows.filter(
            (row) =>
              Number(
                row.contribution_amount || 0,
              ) > 0 &&
              Number(
                row.loan_repayment_amount || 0,
              ) > 0,
          );
          break;

        case "draft":
        case "adjusted":
        case "skipped":
        case "posted":
        case "failed":
        case "rolled_back":
          rows = rows.filter(
            (row) =>
              row.status === this.reviewFilter,
          );
          break;

        default:
          break;
      }

      return rows;
    },

    visibleSummary() {
      return this.filteredRows.reduce(
        (summary, row) => {
          const contribution = Number(
            row.contribution_amount || 0,
          );

          const loan = Number(
            row.loan_repayment_amount || 0,
          );

          const penalty = Number(
            row.penalty_amount || 0,
          );

          summary.rows += 1;
          summary.contribution += contribution;
          summary.loan += loan;
          summary.penalty += penalty;

          summary.total +=
            contribution +
            loan +
            penalty;

          return summary;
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
    this.generateModal = this.$refs
      .generateModalEl
      ? Modal.getOrCreateInstance(
          this.$refs.generateModalEl,
        )
      : null;

    this.rollbackModal = this.$refs
      .rollbackModalEl
      ? Modal.getOrCreateInstance(
          this.$refs.rollbackModalEl,
        )
      : null;

    this.$refs.generateModalEl?.addEventListener(
      "shown.bs.modal",
      this.handleGenerateModalShown,
    );

    this.$refs.generateModalEl?.addEventListener(
      "hidden.bs.modal",
      this.handleGenerateModalHidden,
    );

    this.loadFinancialYears();
    this.loadBatches();
  },

  beforeUnmount() {
    this.destroyGeneratePeriodPicker();

    this.$refs.generateModalEl?.removeEventListener(
      "shown.bs.modal",
      this.handleGenerateModalShown,
    );

    this.$refs.generateModalEl?.removeEventListener(
      "hidden.bs.modal",
      this.handleGenerateModalHidden,
    );

    this.generateModal?.dispose();
    this.rollbackModal?.dispose();
  },

  methods: {
    handleGenerateModalShown() {
      this.initGeneratePeriodPicker();
    },

    handleGenerateModalHidden() {
      this.destroyGeneratePeriodPicker();
    },

    fmt(value) {
      return Number(value || 0).toLocaleString(
        "en-US",
        {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        },
      );
    },

    niceDate(value) {
      if (!value) {
        return "-";
      }

      return String(value).slice(0, 10);
    },

    niceDateTime(value) {
      if (!value) {
        return "-";
      }

      const text = String(value)
        .replace("T", " ")
        .replace("Z", "");

      return text.slice(0, 19);
    },

    labelStatus(status) {
      return String(status || "-")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) =>
          letter.toUpperCase(),
        );
    },

    monthKeyToday() {
      return new Date()
        .toISOString()
        .slice(0, 7);
    },

    defaultPaidDateForPeriod(period) {
      return period
        ? `${period}-01`
        : new Date()
            .toISOString()
            .slice(0, 10);
    },

    errorMessage(error, fallback) {
      const payload =
        error?.response?.data || null;

      if (payload?.errors) {
        const firstError = Object.values(
          payload.errors,
        )
          .flat()
          .find(Boolean);

        if (firstError) {
          return String(firstError);
        }
      }

      return (
        payload?.message ||
        error?.message ||
        fallback
      );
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
      this.resetReviewFilters();
    },

    rowClass(row) {
      return {
        "zero-row":
          this.rowTotal(row) <= 0 &&
          row.status !== "skipped",

        "skipped-row":
          row.status === "skipped",

        "failed-row":
          row.status === "failed",

        "posted-row":
          row.status === "posted",

        "rolled-back-row":
          row.status === "rolled_back",
      };
    },

    markRowAsAdjusted(row) {
      if (!this.canEditRow(row)) {
        return;
      }

      if (
        ["draft", "failed"].includes(row.status)
      ) {
        row.status = "adjusted";
      }
    },

    humanSource(source) {
      return String(source || "")
        .replaceAll("_", " ")
        .replaceAll(";", " · ");
    },

    statusBadge(status) {
      return (
        {
          draft: "text-bg-warning",
          partially_posted: "text-bg-info",
          posted: "text-bg-success",
          cancelled: "text-bg-secondary",
          rolled_back: "text-bg-dark",
        }[status] ||
        "text-bg-light border"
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
        }[status] ||
        "text-bg-light border"
      );
    },

    rowTotal(row) {
      return (
        Number(
          row.contribution_amount || 0,
        ) +
        Number(
          row.loan_repayment_amount || 0,
        ) +
        Number(row.penalty_amount || 0)
      );
    },

    installmentOutstanding(installment) {
      if (!installment) {
        return 0;
      }

      return Math.max(
        0,
        Number(installment.amount_due || 0) -
          Number(
            installment.paid_amount || 0,
          ),
      );
    },

    repaymentAllocations(row) {
      const repayment =
        row.loan_repayment ||
        row.loanRepayment ||
        null;

      return Array.isArray(
        repayment?.allocations,
      )
        ? repayment.allocations
        : [];
    },

    isEditableBatch() {
      return [
        "draft",
        "partially_posted",
      ].includes(
        this.selectedBatch?.status,
      );
    },

    canEditRow(row) {
      if (!this.isEditableBatch()) {
        return false;
      }

      return [
        "draft",
        "adjusted",
        "failed",
      ].includes(row.status);
    },

    canSkipRow(row) {
      if (!this.isEditableBatch()) {
        return false;
      }

      return [
        "draft",
        "adjusted",
        "failed",
      ].includes(row.status);
    },

    canRestoreRow(row) {
      if (!this.isEditableBatch()) {
        return false;
      }

      return row.status === "skipped";
    },

    canRollbackRow(row) {
      return (
        [
          "posted",
          "partially_posted",
        ].includes(
          this.selectedBatch?.status,
        ) &&
        row.status === "posted"
      );
    },

    canRollbackBatch(batch) {
      if (!batch) {
        return false;
      }

      return [
        "posted",
        "partially_posted",
      ].includes(batch.status);
    },

    async loadFinancialYears() {
      this.loadingFinancialYears = true;

      try {
        const response = await http.get(
          "/financial-year-rules",
        );

        const payload =
          response.data?.data ??
          response.data ??
          [];

        this.financialYears =
          Array.isArray(payload)
            ? payload
            : Array.isArray(payload.data)
              ? payload.data
              : [];

        const activeYear =
          this.financialYears.find(
            (year) =>
              Boolean(year.is_active),
          ) || this.financialYears[0];

        if (activeYear) {
          this.generateForm
            .financial_year_rule_id =
            activeYear.id;

          this.applyFinancialYearDefaults(
            activeYear,
          );
        }
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to load financial years.",
        );
      } finally {
        this.loadingFinancialYears = false;
      }
    },

    openGenerateModal() {
      this.generateError = "";
      this.error = "";
      this.success = "";

      const year =
        this.selectedFinancialYear ||
        this.financialYears.find(
          (item) => item.is_active,
        ) ||
        this.financialYears[0];

      if (!year) {
        this.error =
          "No financial year is available.";
        return;
      }

      this.generateForm = {
        financial_year_rule_id:
          year.id,

        period_key:
          this.generateForm.period_key,

        paid_date:
          this.generateForm.paid_date,

        replace_existing_draft: false,

        include_contributions: true,

        include_loan_repayments: true,
      };

      this.applyFinancialYearDefaults(year);

      this.generateModal?.show();
    },

    onFinancialYearChanged() {
      if (!this.selectedFinancialYear) {
        return;
      }

      this.applyFinancialYearDefaults(
        this.selectedFinancialYear,
      );

      this.$nextTick(() => {
        this.initGeneratePeriodPicker();
      });
    },

    applyFinancialYearDefaults(year) {
      const startPeriod = String(
        year?.start_date || "",
      ).slice(0, 7);

      const endPeriod = String(
        year?.end_date || "",
      ).slice(0, 7);

      let period =
        this.generateForm.period_key ||
        this.monthKeyToday();

      if (
        startPeriod &&
        period < startPeriod
      ) {
        period = startPeriod;
      }

      if (
        endPeriod &&
        period > endPeriod
      ) {
        period = endPeriod;
      }

      this.generateForm.period_key =
        period;

      let paidDate =
        this.generateForm.paid_date ||
        this.defaultPaidDateForPeriod(
          period,
        );

      if (
        year?.start_date &&
        paidDate <
          String(year.start_date).slice(
            0,
            10,
          )
      ) {
        paidDate = String(
          year.start_date,
        ).slice(0, 10);
      }

      if (
        year?.end_date &&
        paidDate >
          String(year.end_date).slice(
            0,
            10,
          )
      ) {
        paidDate = String(
          year.end_date,
        ).slice(0, 10);
      }

      this.generateForm.paid_date =
        paidDate;
    },

    initGeneratePeriodPicker() {
      this.destroyGeneratePeriodPicker();

      const input =
        this.$refs.generatePeriodInput;

      if (!input) {
        return;
      }

      const year =
        this.selectedFinancialYear;

      const initialPeriod =
        this.generateForm.period_key ||
        String(
          year?.start_date || "",
        ).slice(0, 7) ||
        this.monthKeyToday();

      this.generatePeriodFp = flatpickr(
        input,
        {
          plugins: [
            new monthSelectPlugin({
              shorthand: true,
              dateFormat: "Y-m",
              altFormat: "F Y",
              theme: "light",
            }),
          ],

          altInput: true,
          defaultDate: initialPeriod,

          minDate: year?.start_date
            ? String(
                year.start_date,
              ).slice(0, 10)
            : null,

          maxDate: year?.end_date
            ? String(year.end_date).slice(
                0,
                10,
              )
            : null,

          disableMobile: true,
          allowInput: false,

          onReady: (
            _selectedDates,
            dateString,
          ) => {
            this.generateForm.period_key =
              dateString ||
              initialPeriod;
          },

          onChange: (
            _selectedDates,
            dateString,
          ) => {
            this.generateForm.period_key =
              dateString || "";

            let paidDate =
              this.defaultPaidDateForPeriod(
                dateString,
              );

            if (
              this.paidDateMin &&
              paidDate < this.paidDateMin
            ) {
              paidDate =
                this.paidDateMin;
            }

            if (
              this.paidDateMax &&
              paidDate > this.paidDateMax
            ) {
              paidDate =
                this.paidDateMax;
            }

            this.generateForm.paid_date =
              paidDate;
          },
        },
      );

      this.generatePeriodFp.setDate(
        initialPeriod,
        true,
        "Y-m",
      );
    },

    destroyGeneratePeriodPicker() {
      if (this.generatePeriodFp) {
        this.generatePeriodFp.destroy();
        this.generatePeriodFp = null;
      }
    },

    async loadBatches(page = 1) {
      this.loadingBatches = true;
      this.error = "";

      try {
        const response = await http.get(
          "/payroll-batches",
          {
            params: {
              page,
            },
          },
        );

        const paginator =
          response.data?.data || {};

        this.batches = Array.isArray(
          paginator.data,
        )
          ? paginator.data
          : [];

        this.batchesMeta = paginator;
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to load payroll batches.",
        );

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
          !this.generateForm
            .include_contributions &&
          !this.generateForm
            .include_loan_repayments
        ) {
          throw new Error(
            "Include at least contributions or loan repayments.",
          );
        }

        if (
          !this.generateForm
            .financial_year_rule_id
        ) {
          throw new Error(
            "Select a financial year.",
          );
        }

        const payload = {
          financial_year_rule_id:
            Number(
              this.generateForm
                .financial_year_rule_id,
            ),

          period_key:
            this.generateForm.period_key,

          paid_date:
            this.generateForm.paid_date ||
            null,

          replace_existing_draft:
            Boolean(
              this.generateForm
                .replace_existing_draft,
            ),

          include_contributions:
            Boolean(
              this.generateForm
                .include_contributions,
            ),

          include_loan_repayments:
            Boolean(
              this.generateForm
                .include_loan_repayments,
            ),
        };

        const response = await http.post(
          "/payroll-batches/generate",
          payload,
        );

        this.generateModal?.hide();

        this.success =
          response.data?.message ||
          "Payroll draft generated successfully.";

        await this.loadBatches();

        const batch =
          response.data?.data;

        if (batch?.id) {
          await this.openBatch(batch);
        }
      } catch (error) {
        this.generateError =
          this.errorMessage(
            error,
            "Failed to generate payroll draft.",
          );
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
        const response = await http.get(
          `/payroll-batches/${id}`,
        );

        this.selectedBatch =
          response.data?.data || null;

        this.rows = Array.isArray(
          this.selectedBatch?.rows,
        )
          ? this.selectedBatch.rows
          : [];

        this.summary =
          response.data?.summary || {};
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to load payroll batch.",
        );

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
        const response = await http.patch(
          `/payroll-batches/${this.selectedBatch.id}/rows/${row.id}`,
          {
            contribution_amount: Number(
              row.contribution_amount || 0,
            ),

            loan_repayment_amount: Number(
              row.loan_repayment_amount || 0,
            ),

            penalty_amount: 0,

            status: "adjusted",

            notes:
              row.notes?.trim() || null,
          },
        );

        this.replaceRow(
          response.data?.data,
        );

        this.summary =
          response.data?.summary ||
          this.summary;

        this.success = "Row updated.";
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to update payroll row.",
        );
      } finally {
        this.savingRowId = null;
      }
    },

    async skipRow(row) {
      if (
        !confirm(
          `Skip ${
            row.user?.name ||
            "this member"
          } for this payroll batch?`,
        )
      ) {
        return;
      }

      this.savingRowId = row.id;
      this.error = "";
      this.success = "";

      try {
        const response = await http.post(
          `/payroll-batches/${this.selectedBatch.id}/rows/${row.id}/skip`,
          {
            notes:
              row.notes?.trim() ||
              "Skipped during payroll review.",
          },
        );

        this.replaceRow(
          response.data?.data,
        );

        this.summary =
          response.data?.summary ||
          this.summary;

        this.success = "Row skipped.";
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to skip payroll row.",
        );
      } finally {
        this.savingRowId = null;
      }
    },

    async skipZeroRows() {
      const rowsToSkip = [
        ...this.zeroEditableRows,
      ];

      if (!rowsToSkip.length) {
        return;
      }

      if (
        !confirm(
          `Skip ${rowsToSkip.length} zero-value payroll row(s)?`,
        )
      ) {
        return;
      }

      this.bulkSkipping = true;
      this.error = "";
      this.success = "";

      let completed = 0;

      try {
        for (const row of rowsToSkip) {
          this.savingRowId = row.id;

          const response = await http.post(
            `/payroll-batches/${this.selectedBatch.id}/rows/${row.id}/skip`,
            {
              notes:
                row.notes?.trim() ||
                "Automatically skipped because the payroll deduction was zero.",
            },
          );

          this.replaceRow(
            response.data?.data,
          );

          if (response.data?.summary) {
            this.summary =
              response.data.summary;
          }

          completed++;
        }

        this.success =
          `${completed} zero-value payroll row(s) skipped.`;
      } catch (error) {
        this.error = this.errorMessage(
          error,
          `Skipped ${completed} row(s), but the remaining zero-value rows could not be skipped.`,
        );
      } finally {
        this.savingRowId = null;
        this.bulkSkipping = false;
      }
    },

    async unskipRow(row) {
      this.savingRowId = row.id;
      this.error = "";
      this.success = "";

      try {
        const response = await http.post(
          `/payroll-batches/${this.selectedBatch.id}/rows/${row.id}/unskip`,
        );

        this.replaceRow(
          response.data?.data,
        );

        this.summary =
          response.data?.summary ||
          this.summary;

        this.success = "Row restored.";
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to restore payroll row.",
        );
      } finally {
        this.savingRowId = null;
      }
    },

    async postBatch() {
      if (this.zeroUnresolvedRows.length) {
        this.error =
          "Skip all zero-value rows before posting the payroll batch.";
        return;
      }

      const message =
        this.selectedBatch.status ===
        "partially_posted"
          ? "Post the remaining draft and adjusted rows? Existing posted rows will not be posted again."
          : "Post this payroll batch now? Contributions and loan repayments will be recorded.";

      if (!confirm(message)) {
        return;
      }

      this.posting = true;
      this.error = "";
      this.success = "";

      try {
        const response = await http.post(
          `/payroll-batches/${this.selectedBatch.id}/post`,
        );

        this.success =
          response.data?.message ||
          "Payroll batch posted successfully.";

        const batchId =
          this.selectedBatch.id;

        await this.loadBatches(
          this.batchesMeta.current_page ||
            1,
        );

        await this.loadBatch(batchId);
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to post payroll batch.",
        );

        if (this.selectedBatch?.id) {
          await this.loadBatch(
            this.selectedBatch.id,
          );
        }
      } finally {
        this.posting = false;
      }
    },

    async deleteBatch(batch) {
      if (
        !confirm(
          `Delete draft payroll batch for ${batch.period_key}? This action cannot be undone.`,
        )
      ) {
        return;
      }

      this.error = "";
      this.success = "";

      try {
        await http.delete(
          `/payroll-batches/${batch.id}`,
        );

        this.success =
          "Payroll draft deleted successfully.";

        if (
          this.selectedBatch?.id ===
          batch.id
        ) {
          this.closeSelectedBatch();
        }

        await this.loadBatches(
          this.batchesMeta.current_page ||
            1,
        );
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to delete payroll draft.",
        );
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
      this.rollbackBatch =
        this.selectedBatch;
      this.rollbackRow = row;
      this.rollbackReason = "";

      this.error = "";
      this.success = "";

      this.rollbackModal?.show();
    },

    async confirmRollback() {
      if (this.rollbackMode === "row") {
        await this.rollbackPostedRow();
        return;
      }

      await this.rollbackPostedBatch();
    },

    async rollbackPostedBatch() {
      if (!this.rollbackBatch?.id) {
        return;
      }

      this.rollingBack = true;
      this.error = "";
      this.success = "";

      try {
        const response = await http.post(
          `/payroll-batches/${this.rollbackBatch.id}/rollback`,
          {
            reason:
              this.rollbackReason.trim(),
          },
        );

        this.success =
          response.data?.message ||
          "Payroll batch rolled back successfully.";

        const rolledBackId =
          this.rollbackBatch.id;

        this.rollbackModal?.hide();

        await this.loadBatches(
          this.batchesMeta.current_page ||
            1,
        );

        if (
          this.selectedBatch?.id ===
          rolledBackId
        ) {
          await this.loadBatch(
            rolledBackId,
          );
        }

        this.resetRollbackState();
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to roll back payroll batch.",
        );
      } finally {
        this.rollingBack = false;
      }
    },

    async rollbackPostedRow() {
      if (
        !this.rollbackBatch?.id ||
        !this.rollbackRow?.id
      ) {
        return;
      }

      const rowId =
        this.rollbackRow.id;

      this.rollingBack = true;
      this.rollingBackRowId = rowId;

      this.error = "";
      this.success = "";

      try {
        const response = await http.post(
          `/payroll-batches/${this.rollbackBatch.id}/rows/${rowId}/rollback`,
          {
            reason:
              this.rollbackReason.trim(),
          },
        );

        this.success =
          response.data?.message ||
          "Payroll row rolled back successfully.";

        this.rollbackModal?.hide();

        await this.loadBatches(
          this.batchesMeta.current_page ||
            1,
        );

        if (this.selectedBatch?.id) {
          await this.loadBatch(
            this.selectedBatch.id,
          );
        }

        this.resetRollbackState();
      } catch (error) {
        this.error = this.errorMessage(
          error,
          "Failed to roll back payroll row.",
        );
      } finally {
        this.rollingBack = false;
        this.rollingBackRowId = null;
      }
    },

    resetRollbackState() {
      this.rollbackBatch = null;
      this.rollbackRow = null;
      this.rollbackReason = "";
      this.rollbackMode = "batch";
    },

    replaceRow(updatedRow) {
      if (!updatedRow?.id) {
        return;
      }

      const index = this.rows.findIndex(
        (row) =>
          Number(row.id) ===
          Number(updatedRow.id),
      );

      if (index >= 0) {
        this.rows.splice(
          index,
          1,
          updatedRow,
        );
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
  height: 100%;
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
  overflow-x: auto;
  border-radius: 16px;
}

.review-table {
  width: 100%;
  min-width: 1150px;
  table-layout: fixed;
}

.review-table th:nth-child(1),
.review-table td:nth-child(1) {
  width: 16%;
}

.review-table th:nth-child(2),
.review-table td:nth-child(2) {
  width: 10%;
}

.review-table th:nth-child(3),
.review-table td:nth-child(3) {
  width: 10%;
}

.review-table th:nth-child(4),
.review-table td:nth-child(4) {
  width: 16%;
}

.review-table th:nth-child(5),
.review-table td:nth-child(5) {
  width: 9%;
}

.review-table th:nth-child(6),
.review-table td:nth-child(6) {
  width: 8%;
}

.review-table th:nth-child(7),
.review-table td:nth-child(7) {
  width: 8%;
}

.review-table th:nth-child(8),
.review-table td:nth-child(8) {
  width: 14%;
}

.review-table th:nth-child(9),
.review-table td:nth-child(9) {
  width: 9%;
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

.allocation-list {
  border-top: 1px dashed #cbd5e1;
  padding-top: 6px;
}

.allocation-item + .allocation-item {
  margin-top: 2px;
}

.zero-row {
  background: #fffaf0;
}

.skipped-row {
  opacity: 0.72;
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
  opacity: 0.76;
  background: #f1f5f9;
}

.rolled-back-row input {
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
  .review-table-wrap {
    overflow-x: visible;
  }

  .review-table {
    min-width: 0;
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