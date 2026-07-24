<template>
  <div>
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <h3 class="fw-bold mb-0">Contributions</h3>
        <div class="text-muted small">
          Manage contributions, missed payments, penalties, allocations, and reversals.
        </div>
      </div>

      <div class="d-flex gap-2 flex-wrap">
        <button
          class="btn btn-outline-success"
          :disabled="!isViewingActiveYear"
          @click="openJanMayImportModal"
        >
          <i class="bi bi-file-earmark-excel me-2"></i>Import Past Contributions
        </button>

        <button
          class="btn btn-primary"
          :disabled="!isViewingActiveYear"
          @click="openRecordModal"
        >
          <i class="bi bi-plus-lg me-2"></i>Record Contribution
        </button>

        <button
          class="btn btn-outline-danger"
          :disabled="!isViewingActiveYear"
          @click="openMissedModal"
        >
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

    <div
      v-if="selectedFinancialYear"
      class="card shadow-sm border-0 mb-3"
    >
      <div class="card-body py-3">
        <div
          class="d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <div>
            <div class="d-flex align-items-center flex-wrap gap-2">
              <strong>{{ selectedFinancialYear.year_key }}</strong>
              <span
                class="badge rounded-pill"
                :class="
                  isViewingActiveYear
                    ? 'text-bg-success'
                    : 'text-bg-secondary'
                "
              >
                {{ isViewingActiveYear ? "Active year" : "Past year" }}
              </span>
            </div>

            <div class="text-muted small mt-1">
              {{ niceDate(selectedFinancialYear.start_date) }}
              –
              {{ niceDate(selectedFinancialYear.end_date) }}
            </div>
          </div>

          <button
            v-if="!isViewingActiveYear"
            type="button"
            class="btn btn-sm btn-outline-primary"
            @click="goToActiveYear"
          >
            <i class="bi bi-calendar-check me-1"></i>
            Return to active year
          </button>
        </div>

        <div
          v-if="!isViewingActiveYear"
          class="alert alert-light border mt-3 mb-0 py-2"
        >
          <i class="bi bi-info-circle me-1"></i>
          This financial year is closed. Recording, importing, marking missed,
          reversing contributions, and reversing allocations are disabled.
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-6 col-lg-3">
            <label class="form-label small text-muted mb-1">Financial Year</label>
            <select
              v-model="filters.financial_year_rule_id"
              class="form-select form-select-sm"
              @change="onFyChanged"
              :disabled="loading"
            >
              <option v-for="fy in financialYears" :key="fy.id" :value="fy.id">
                {{ fy.year_key }} {{ fy.is_active ? "(active)" : "" }}
              </option>
            </select>
          </div>

          <div class="col-12 col-md-6 col-lg-3">
            <label class="form-label small text-muted mb-1">Member</label>
            <select
              v-model="filters.user_id"
              class="form-select form-select-sm"
              :disabled="loading"
            >
              <option value="">All members</option>
              <option v-for="m in members" :key="m.id" :value="m.id">
                {{ m.name }} ({{ m.phone || "-" }})
              </option>
            </select>
          </div>

          <div class="col-12 col-md-6 col-lg-2">
            <label class="form-label small text-muted mb-1">Status</label>
            <select
              v-model="filters.status"
              class="form-select form-select-sm"
              :disabled="loading"
            >
              <option value="">All</option>
              <option value="paid">Paid</option>
              <option value="late">Late</option>
              <option value="missed">Missed</option>
              <option value="pending">Pending</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>

          <div class="col-12 col-md-6 col-lg-2">
            <label class="form-label small text-muted mb-1">Period</label>
            <input
              ref="filterPeriodInput"
              type="text"
              class="form-control form-control-sm"
              placeholder="Pick month..."
              readonly
              :disabled="loading"
            />
          </div>

          <div class="col-12 col-md-6 col-lg-2">
            <label class="form-label small text-muted mb-1">From (expected)</label>
            <input
              ref="fromInput"
              type="text"
              class="form-control form-control-sm"
              placeholder="Pick date..."
              readonly
              :disabled="loading"
            />
          </div>

          <div class="col-12 col-md-6 col-lg-2">
            <label class="form-label small text-muted mb-1">To (expected)</label>
            <input
              ref="toInput"
              type="text"
              class="form-control form-control-sm"
              placeholder="Pick date..."
              readonly
              :disabled="loading"
            />
          </div>

          <div class="col-12 col-lg-4 d-grid d-lg-flex gap-2">
            <button
              class="btn btn-outline-secondary btn-sm flex-grow-1"
              @click="applyFilters"
              :disabled="loading"
            >
              <i class="bi bi-funnel me-1"></i>Apply
            </button>

            <button
              class="btn btn-outline-dark btn-sm"
              @click="resetFilters"
              :disabled="loading"
              title="Reset"
            >
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>

        <!-- Active filter chips -->
        <div
          v-if="activeFilterCount > 0"
          class="mt-3 d-flex flex-wrap gap-2 align-items-center"
        >
          <span v-if="selectedFyKey && selectedFyKey !== '-'" class="chip">
            FY: <strong class="ms-1">{{ selectedFyKey }}</strong>
          </span>

          <span v-if="filters.user_id" class="chip">
            Member:
            <strong class="ms-1">
              {{
                members.find((m) => String(m.id) === String(filters.user_id))
                  ?.name || "#" + filters.user_id
              }}
            </strong>
            <button
              class="chip-x"
              type="button"
              @click="
                filters.user_id = '';
                applyFilters();
              "
            >
              ×
            </button>
          </span>

          <span v-if="filters.status" class="chip">
            Status: <strong class="ms-1">{{ filters.status }}</strong>
            <button
              class="chip-x"
              type="button"
              @click="
                filters.status = '';
                applyFilters();
              "
            >
              ×
            </button>
          </span>

          <span v-if="filters.period" class="chip">
            Period: <strong class="ms-1">{{ filters.period }}</strong>
            <button
              class="chip-x"
              type="button"
              @click="
                filters.period = '';
                filterPeriodFp?.clear();
                applyFilters();
              "
            >
              ×
            </button>
          </span>

          <span v-if="filters.from" class="chip">
            From: <strong class="ms-1">{{ filters.from }}</strong>
            <button
              class="chip-x"
              type="button"
              @click="
                filters.from = '';
                fromFp?.clear();
                applyFilters();
              "
            >
              ×
            </button>
          </span>

          <span v-if="filters.to" class="chip">
            To: <strong class="ms-1">{{ filters.to }}</strong>
            <button
              class="chip-x"
              type="button"
              @click="
                filters.to = '';
                toFp?.clear();
                applyFilters();
              "
            >
              ×
            </button>
          </span>

          <button
            class="btn btn-sm btn-outline-secondary ms-auto"
            @click="resetFilters"
            :disabled="loading"
          >
            Clear all
          </button>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex justify-content-between align-items-center"
      >
        <div>
          <strong>Records</strong>
          <div class="text-muted small">
            FY: <strong>{{ selectedFyKey }}</strong> · Total:
            <strong>{{ pagination.total || 0 }}</strong>
          </div>
        </div>

        <div class="text-muted small">
          Page {{ pagination.current_page || 1 }} /
          {{ pagination.last_page || 1 }}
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
                <th class="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="c in rows"
                :key="c.id"
                :class="{ 'table-secondary': c.status === 'reversed' }"
              >
                <td class="text-muted">{{ c.id }}</td>

                <td>
                  <div class="fw-semibold">{{ c.user?.name || "-" }}</div>
                  <div class="text-muted small">
                    {{ c.user?.phone || c.user?.email || "-" }}
                  </div>
                </td>

                <td>
                  <span class="badge text-bg-light border">
                    {{ c.period_key || "-" }}
                  </span>
                </td>

                <td>{{ niceDate(c.expected_date) }}</td>
                <td>{{ c.paid_date ? niceDate(c.paid_date) : "-" }}</td>

                <td class="text-end fw-semibold">
                  <span v-if="c.status === 'reversed'" class="text-muted">
                    {{ fmt(c.amount) }}
                  </span>
                  <span v-else>{{ fmt(c.amount) }}</span>
                </td>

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

                <td class="text-end">
                  <div class="btn-group btn-group-sm">
                    <button
                      class="btn btn-outline-primary"
                      @click="openAllocationsModal(c)"
                      :disabled="loading || saving"
                      :title="
                        isViewingActiveYear
                          ? 'View and reverse selected allocations'
                          : 'View allocations'
                      "
                    >
                      <i class="bi bi-list-check"></i>
                    </button>

                    <button
                      class="btn btn-outline-danger"
                      @click="openReverseModal(c)"
                      :disabled="
                        loading ||
                        saving ||
                        !isViewingActiveYear ||
                        c.status === 'reversed' ||
                        Number(c.amount || 0) <= 0
                      "
                      title="Reverse entire contribution"
                    >
                      <i class="bi bi-arrow-counterclockwise"></i>
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="10" class="text-center text-muted py-4">
                  Loading...
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="10" class="text-center text-muted py-4">
                  No contributions found
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div
        class="card-footer bg-white d-flex justify-content-between align-items-center"
      >
        <div class="text-muted small">
          Total: <strong>{{ pagination.total || 0 }}</strong>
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
            <div class="alert alert-light border py-2">
              Financial year:
              <strong>{{ selectedFinancialYear?.year_key || "-" }}</strong>
            </div>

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
                <div class="text-muted small mt-1">
                  Tip: use <strong>Preview</strong> to verify allocation before saving.
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Period
                  <span class="text-muted small">(month being paid for)</span>
                </label>

                <input
                  v-model="recordForm.period"
                  type="month"
                  class="form-control"
                  :min="selectedYearStartPeriod || undefined"
                  :max="selectedYearEndPeriod || undefined"
                  @change="setRecordDatesFromPeriod"
                />

                <div class="text-muted small mt-1">
                  Selected: <strong>{{ recordForm.period || "—" }}</strong>
                </div>
                <div class="text-muted small mt-1">
                  Required. Extra will be carried forward automatically to following months.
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
                  :min="selectedFinancialYear?.start_date || undefined"
                  :max="selectedFinancialYear?.end_date || undefined"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Paid Date</label>
                <input
                  v-model="recordForm.paid_date"
                  type="date"
                  class="form-control"
                  :min="selectedFinancialYear?.start_date || undefined"
                  :max="selectedFinancialYear?.end_date || undefined"
                />
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Cancel
            </button>

            <button
              class="btn btn-outline-primary"
              :disabled="saving || previewLoading"
              @click="previewRecord"
            >
              {{ previewLoading ? "Previewing..." : "Preview" }}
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

    <!-- Preview Distribution Modal -->
    <div
      ref="previewModalEl"
      class="modal fade"
      id="previewDistributionModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Preview Distribution</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div class="text-muted small mb-2">
              Review allocation before saving.
            </div>

            <div v-if="previewLoading" class="text-center text-muted py-3">
              Previewing...
            </div>

            <div v-else-if="!previewData" class="text-muted">
              No preview loaded.
            </div>

            <div v-else>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <div>
                  <div class="fw-semibold">
                    FY: {{ previewData.year_key }} · Start:
                    {{ previewData.start_period_key }}
                  </div>
                  <div class="text-muted small">
                    Paid: <strong>{{ previewData.paid_date }}</strong> · Amount:
                    <strong>{{ fmt(previewData.amount) }}</strong>
                  </div>
                </div>

                <span class="badge text-bg-light border">
                  Months affected:
                  <strong>{{ previewData.months_affected }}</strong>
                </span>
              </div>

              <div class="table-responsive">
                <table class="table table-sm align-middle">
                  <thead class="table-light">
                    <tr>
                      <th>Period</th>
                      <th class="text-end">Before</th>
                      <th class="text-end">Allocated</th>
                      <th class="text-end">After</th>
                      <th>Status</th>
                      <th class="text-muted">Note</th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr v-for="(a, idx) in previewData.allocations" :key="idx">
                      <td>
                        <span class="badge text-bg-light border">
                          {{ a.period_key }}
                        </span>
                      </td>
                      <td class="text-end">{{ fmt(a.before_amount) }}</td>
                      <td class="text-end fw-semibold">{{ fmt(a.allocated) }}</td>
                      <td class="text-end">{{ fmt(a.after_amount) }}</td>
                      <td>
                        <span class="badge" :class="statusBadge(a.status)">
                          {{ a.status }}
                        </span>
                      </td>
                      <td class="text-muted small">{{ a.note }}</td>
                    </tr>

                    <tr v-if="!previewData.allocations?.length">
                      <td colspan="6" class="text-center text-muted py-3">
                        No allocations
                      </td>
                    </tr>
                  </tbody>

                  <tfoot>
                    <tr>
                      <th>Total</th>
                      <th></th>
                      <th class="text-end">{{ fmt(previewAllocatedTotal) }}</th>
                      <th colspan="3"></th>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div
                v-if="previewMismatchWarning"
                class="alert alert-warning mt-2 mb-0"
              >
                {{ previewMismatchWarning }}
              </div>

              <div
                v-if="previewMonthsWarning"
                class="alert alert-warning mt-2 mb-0"
              >
                {{ previewMonthsWarning }}
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Back
            </button>
            <button
              class="btn btn-primary"
              :disabled="saving || !previewData"
              @click="confirmPreviewAndSave"
            >
              {{ saving ? "Saving..." : "Confirm & Save" }}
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
                <label class="form-label">Period</label>
                <input
                  v-model="missedForm.period"
                  type="month"
                  class="form-control"
                  :min="selectedYearStartPeriod"
                  :max="selectedYearEndPeriod"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Expected Date
                  <span class="text-muted small">(optional)</span>
                </label>
                <input
                  v-model="missedForm.expected_date"
                  type="date"
                  class="form-control"
                  :min="selectedFinancialYear?.start_date || undefined"
                  :max="selectedFinancialYear?.end_date || undefined"
                />
              </div>
            </div>

            <div class="text-muted small mt-2">
              This will create a missed record and apply the missed contribution penalty automatically.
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

    <!-- View / Reverse Allocations Modal -->
    <div
      ref="allocationsModalEl"
      class="modal fade"
      id="viewContributionAllocationsModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-xl modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h5 class="modal-title">Contribution Allocations</h5>
              <div class="text-muted small" v-if="allocationTarget">
                Contribution #{{ allocationTarget.id }} ·
                {{ allocationTarget.user?.name || "-" }} ·
                Amount {{ fmt(allocationTarget.amount) }} RWF
              </div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="allocationError" class="alert alert-danger">
              {{ allocationError }}
            </div>

            <div v-if="allocationLoading" class="text-center text-muted py-4">
              Loading allocations...
            </div>

            <template v-else>
              <div class="table-responsive">
                <table class="table table-sm align-middle">
                  <thead class="table-light">
                    <tr>
                      <th style="width: 48px">
                        <input
                          class="form-check-input"
                          type="checkbox"
                          :checked="allReversibleSelected"
                          :disabled="reversibleAllocationRows.length === 0"
                          @change="toggleSelectAllAllocations($event)"
                        />
                      </th>
                      <th>ID</th>
                      <th>Period</th>
                      <th class="text-end">Allocated</th>
                      <th class="text-end">Before</th>
                      <th class="text-end">After</th>
                      <th>Before Status</th>
                      <th>After Status</th>
                      <th class="text-muted">Transaction</th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr
                      v-for="a in allocationRows"
                      :key="a.id"
                      :class="{
                        'table-secondary': a.after_status === 'reversed',
                        'table-warning': isSuspiciousAllocation(a),
                      }"
                    >
                      <td>
                        <input
                          class="form-check-input"
                          type="checkbox"
                          :value="a.id"
                          v-model="selectedAllocationIds"
                          :disabled="!isViewingActiveYear || !isReversibleAllocation(a)"
                        />
                      </td>

                      <td class="text-muted">{{ a.id }}</td>

                      <td>
                        <span class="badge text-bg-light border">
                          {{ a.period_key }}
                        </span>
                      </td>

                      <td class="text-end fw-semibold">
                        <span
                          :class="{
                            'text-danger': isSuspiciousAllocation(a),
                            'text-muted': a.after_status === 'reversed',
                          }"
                        >
                          {{ fmt(a.allocated_amount) }}
                        </span>
                      </td>

                      <td class="text-end">{{ fmt(a.before_amount) }}</td>
                      <td class="text-end">{{ fmt(a.after_amount) }}</td>

                      <td>
                        <span class="badge" :class="statusBadge(a.before_status)">
                          {{ a.before_status || "-" }}
                        </span>
                      </td>

                      <td>
                        <span class="badge" :class="statusBadge(a.after_status)">
                          {{ a.after_status || "-" }}
                        </span>
                      </td>

                      <td class="text-muted small">
                        {{ a.transaction_id || "-" }}
                      </td>
                    </tr>

                    <tr v-if="allocationRows.length === 0">
                      <td colspan="9" class="text-center text-muted py-4">
                        No allocations found for this contribution.
                      </td>
                    </tr>
                  </tbody>

                  <tfoot v-if="allocationRows.length">
                    <tr>
                      <th colspan="3">Total allocated</th>
                      <th class="text-end">{{ fmt(allocationTotalInModal) }}</th>
                      <th colspan="5"></th>
                    </tr>
                    <tr>
                      <th colspan="3">Selected to reverse</th>
                      <th class="text-end text-danger">
                        -{{ fmt(selectedAllocationTotal) }}
                      </th>
                      <th colspan="5"></th>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div class="mt-3">
                <label class="form-label small text-muted mb-1">Reason</label>
                <textarea
                  v-model.trim="allocationReverseReason"
                  rows="3"
                  class="form-control form-control-sm"
                  placeholder="Example: Invalid extra amount created from loan repayment auto-split."
                ></textarea>
              </div>

              <div
                v-if="selectedAllocationIds.length"
                class="alert alert-warning mt-3 mb-0 small"
              >
                The system will post a debit of
                <strong>{{ fmt(selectedAllocationTotal) }} RWF</strong>
                to cancel the selected allocation credit(s), set their
                allocated amount to <strong>0</strong>, mark them as
                <strong>reversed</strong>, and reduce the parent contribution
                amount by the same total.
              </div>
            </template>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary btn-sm"
              data-bs-dismiss="modal"
              :disabled="saving"
            >
              Close
            </button>

            <button
              class="btn btn-danger btn-sm"
              @click="submitReverseSelectedAllocations"
              :disabled="
                saving ||
                !isViewingActiveYear ||
                !canSubmitAllocationReverse
              "
            >
              <span v-if="saving">Reversing...</span>
              <span v-else>
                <i class="bi bi-arrow-counterclockwise me-1"></i>
                Reverse Selected Allocations
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Reverse Entire Contribution Modal -->
    <div
      ref="reverseModalEl"
      class="modal fade"
      id="reverseContributionModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-md modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h5 class="modal-title">Reverse Entire Contribution</h5>
              <div class="text-muted small" v-if="reverseTarget">
                Contribution #{{ reverseTarget.id }}
              </div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body" v-if="reverseTarget">
            <div v-if="reverseError" class="alert alert-danger py-2">
              {{ reverseError }}
            </div>

            <div class="border rounded p-2 bg-light small mb-3">
              <div>
                Member:
                <strong>{{ reverseTarget.user?.name || "-" }}</strong>
              </div>
              <div>
                Period:
                <strong>{{ reverseTarget.period_key || "-" }}</strong>
              </div>
              <div>
                Current amount:
                <strong>{{ fmt(reverseTarget.amount) }} RWF</strong>
              </div>
              <div>
                Financial effect:
                <strong class="text-danger">-{{ fmt(reverseTarget.amount) }} RWF</strong>
              </div>
              <div>
                New amount after reversal:
                <strong>0 RWF</strong>
              </div>
              <div>
                Status:
                <strong>{{ reverseTarget.status }}</strong>
                <span class="text-muted">→</span>
                <strong class="text-danger">reversed</strong>
              </div>
            </div>

            <label class="form-label small text-muted mb-1">Reason</label>
            <textarea
              v-model.trim="reverseForm.reason"
              rows="3"
              class="form-control form-control-sm"
              placeholder="Example: Entire contribution was recorded by mistake."
            ></textarea>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary btn-sm"
              data-bs-dismiss="modal"
              :disabled="saving"
            >
              Cancel
            </button>

            <button
              class="btn btn-danger btn-sm"
              @click="submitReverseContribution"
              :disabled="saving || !isViewingActiveYear || !canSubmitReverse"
            >
              <span v-if="saving">Reversing...</span>
              <span v-else>
                <i class="bi bi-arrow-counterclockwise me-1"></i>
                Reverse Entire Contribution
              </span>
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
              The payment was automatically allocated across periods until commitments were filled.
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
                      <span class="badge text-bg-light border">
                        {{ a.period_key }}
                      </span>
                    </td>
                    <td class="text-end fw-semibold">
                      {{ fmt(a.allocated || a.allocated_amount) }}
                    </td>
                    <td>
                      <span class="badge" :class="statusBadge(a.status || a.after_status)">
                        {{ a.status || a.after_status || "-" }}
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
            <button
              class="btn btn-outline-danger me-auto"
              :disabled="
                undoLoading ||
                !isViewingActiveYear ||
                !lastUndoPayload
              "
              @click="undoLastBatch"
            >
              <span v-if="undoLoading">Undoing...</span>
              <span v-else>
                <i class="bi bi-arrow-counterclockwise me-2"></i>Undo last
              </span>
            </button>

            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Jan-May Import Modal -->
    <div
      ref="janMayModalEl"
      class="modal fade"
      id="janMayImportModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-md modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Import Jan-May Contributions</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div v-if="janMayError" class="alert alert-danger">
              {{ janMayError }}
            </div>
            <div v-if="janMaySuccess" class="alert alert-success">
              {{ janMaySuccess }}
            </div>

            <div class="mb-3">
              <button
                class="btn btn-outline-primary w-100"
                @click="downloadJanMayTemplate"
                :disabled="janMayDownloading || !isViewingActiveYear"
              >
                <span v-if="janMayDownloading">Downloading...</span>
                <span v-else>
                  <i class="bi bi-download me-2"></i>Download Template
                </span>
              </button>
            </div>

            <div class="mb-3">
              <label class="form-label">Filled Excel File</label>
              <input
                type="file"
                class="form-control"
                accept=".xlsx,.xls,.csv"
                @change="onJanMayFileChange"
              />
            </div>

            <div v-if="janMayPreview" class="mt-3">
              <div class="border rounded p-2 bg-light small">
                <div>
                  Total rows:
                  <strong>{{ janMayPreview.summary?.total_rows || 0 }}</strong>
                </div>
                <div>
                  Valid:
                  <strong>{{ janMayPreview.summary?.valid_rows || 0 }}</strong>
                </div>
                <div>
                  Failed:
                  <strong>{{ janMayPreview.summary?.failed_count || 0 }}</strong>
                </div>
                <div>
                  Total amount:
                  <strong>{{ fmt(janMayPreview.summary?.total_amount || 0) }}</strong>
                </div>
              </div>

              <div class="table-responsive mt-2">
                <table class="table table-sm align-middle">
                  <thead class="table-light">
                    <tr>
                      <th>Row</th>
                      <th>Member</th>
                      <th>Period</th>
                      <th class="text-end">Amount</th>
                      <th class="text-end">Target</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(r, i) in janMayPreview.rows" :key="i">
                      <td>{{ r.row }}</td>
                      <td>{{ r.member_id }}</td>
                      <td>{{ r.period }}</td>
                      <td class="text-end">{{ fmt(r.amount) }}</td>
                      <td class="text-end">{{ fmt(r.monthly_target || 0) }}</td>
                      <td>
                        <span
                          class="badge"
                          :class="
                            r.status === 'valid'
                              ? 'text-bg-success'
                              : 'text-bg-danger'
                          "
                        >
                          {{ r.status }}
                        </span>
                        <div v-if="r.message" class="text-muted small">
                          {{ r.message }}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div v-if="janMayResult" class="small border rounded p-2 bg-light">
              <div>
                Imported:
                <strong>{{ janMayResult.summary?.imported_count || 0 }}</strong>
              </div>
              <div>
                Failed:
                <strong>{{ janMayResult.summary?.failed_count || 0 }}</strong>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Close
            </button>

            <button
              class="btn btn-outline-primary"
              @click="previewJanMayTemplate"
              :disabled="
                janMayPreviewing ||
                !isViewingActiveYear ||
                !janMayFile
              "
            >
              <span v-if="janMayPreviewing">Previewing...</span>
              <span v-else><i class="bi bi-search me-2"></i>Preview</span>
            </button>

            <button
              class="btn btn-success"
              @click="importJanMayTemplate"
              :disabled="
                janMayImporting ||
                !isViewingActiveYear ||
                !janMayFile ||
                !janMayPreview ||
                janMayPreview.can_import === false
              "
            >
              <span v-if="janMayImporting">Importing...</span>
              <span v-else><i class="bi bi-upload me-2"></i>Import</span>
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
      undoLoading: false,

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
        financial_year_rule_id: "",
        user_id: "",
        amount: "",
        period: "",
        expected_date: "",
        paid_date: "",
      },

      missedForm: {
        financial_year_rule_id: "",
        user_id: "",
        period: "",
        expected_date: "",
      },

      reverseTarget: null,
      reverseError: "",
      reverseForm: {
        reason: "",
      },

      allocationTarget: null,
      allocationRows: [],
      allocationLoading: false,
      allocationError: "",
      selectedAllocationIds: [],
      allocationReverseReason: "Invalid extra amount created from loan repayment auto-split.",

      lastAllocations: [],
      allocationWarning: "",
      lastUndoPayload: null,

      previewLoading: false,
      previewData: null,
      lastRecordPayload: null,

      recordModal: null,
      missedModal: null,
      allocModal: null,
      previewModal: null,
      reverseModal: null,
      allocationsModal: null,

      filterPeriodFp: null,
      fromFp: null,
      toFp: null,

      janMayModal: null,
      janMayFile: null,
      janMayPreviewing: false,
      janMayPreview: null,
      janMayDownloading: false,
      janMayImporting: false,
      janMayError: "",
      janMaySuccess: "",
      janMayResult: null,
    };
  },

  computed: {
    selectedFinancialYear() {
      return (
        this.financialYears.find(
          (fy) =>
            String(fy.id) ===
            String(this.filters.financial_year_rule_id)
        ) || null
      );
    },

    activeFinancialYear() {
      return (
        this.financialYears.find((fy) => Boolean(fy.is_active)) || null
      );
    },

    isViewingActiveYear() {
      return Boolean(this.selectedFinancialYear?.is_active);
    },

    selectedYearStartPeriod() {
      return this.selectedFinancialYear?.start_date
        ? String(this.selectedFinancialYear.start_date).slice(0, 7)
        : "";
    },

    selectedYearEndPeriod() {
      return this.selectedFinancialYear?.end_date
        ? String(this.selectedFinancialYear.end_date).slice(0, 7)
        : "";
    },

    selectedYearDefaultPeriod() {
      const today = this.monthKeyToday();

      if (!this.selectedYearStartPeriod || !this.selectedYearEndPeriod) {
        return today;
      }

      if (today < this.selectedYearStartPeriod) {
        return this.selectedYearStartPeriod;
      }

      if (today > this.selectedYearEndPeriod) {
        return this.selectedYearEndPeriod;
      }

      return today;
    },

    selectedYearDefaultDate() {
      const today = this.dateToday();
      const start = this.selectedFinancialYear?.start_date
        ? String(this.selectedFinancialYear.start_date).slice(0, 10)
        : "";
      const end = this.selectedFinancialYear?.end_date
        ? String(this.selectedFinancialYear.end_date).slice(0, 10)
        : "";

      if (!start || !end) return today;
      if (today < start) return start;
      if (today > end) return end;

      return today;
    },

    allocationTotal() {
      return this.lastAllocations.reduce(
        (sum, a) => sum + Number(a.allocated || a.allocated_amount || 0),
        0,
      );
    },

    allocationTotalInModal() {
      return this.allocationRows.reduce(
        (sum, a) => sum + Number(a.allocated_amount || 0),
        0,
      );
    },

    selectedAllocationTotal() {
      return this.allocationRows
        .filter((a) => this.selectedAllocationIds.includes(a.id))
        .reduce((sum, a) => sum + Number(a.allocated_amount || 0), 0);
    },

    reversibleAllocationRows() {
      return this.allocationRows.filter((a) => this.isReversibleAllocation(a));
    },

    allReversibleSelected() {
      if (!this.reversibleAllocationRows.length) return false;

      return this.reversibleAllocationRows.every((a) =>
        this.selectedAllocationIds.includes(a.id),
      );
    },

    canSubmitAllocationReverse() {
      return (
        this.selectedAllocationIds.length > 0 &&
        Number(this.selectedAllocationTotal || 0) > 0 &&
        this.allocationReverseReason &&
        this.allocationReverseReason.length >= 3
      );
    },

    previewAllocatedTotal() {
      return (this.previewData?.allocations || []).reduce(
        (sum, a) => sum + Number(a.allocated || a.allocated_amount || 0),
        0,
      );
    },

    previewMismatchWarning() {
      if (!this.previewData) return "";
      const input = Number(this.previewData.amount || 0);
      const total = Number(this.previewAllocatedTotal || 0);

      if (input && Math.abs(total - input) > 0.01) {
        return `Warning: preview total (${total}) does not match entered amount (${input}).`;
      }

      return "";
    },

    previewMonthsWarning() {
      const n = Number(this.previewData?.months_affected || 0);

      if (!n) return "";

      if (n >= 3) {
        return "This amount will distribute across many months. Please confirm it is correct.";
      }

      return "";
    },

    selectedFyId() {
      return this.filters.financial_year_rule_id || this.activeFyId || "";
    },

    selectedFyKey() {
      const fy = this.financialYears.find(
        (f) => String(f.id) === String(this.selectedFyId),
      );

      return fy?.year_key || "-";
    },

    activeFilterCount() {
      let n = 0;

      if (this.filters.user_id) n++;
      if (this.filters.status) n++;
      if (this.filters.period) n++;
      if (this.filters.from) n++;
      if (this.filters.to) n++;

      return n;
    },

    canSubmitReverse() {
      return (
        this.reverseTarget?.id &&
        this.reverseTarget.status !== "reversed" &&
        Number(this.reverseTarget.amount || 0) > 0 &&
        this.reverseForm.reason &&
        this.reverseForm.reason.length >= 3
      );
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

    this.previewModal = this.$refs.previewModalEl
      ? Modal.getOrCreateInstance(this.$refs.previewModalEl)
      : null;

    this.reverseModal = this.$refs.reverseModalEl
      ? Modal.getOrCreateInstance(this.$refs.reverseModalEl)
      : null;

    this.allocationsModal = this.$refs.allocationsModalEl
      ? Modal.getOrCreateInstance(this.$refs.allocationsModalEl)
      : null;

    await this.loadFinancialYears();
    await this.loadMembers();

    this.initFilterPickers();
    await this.loadContributions();

    this.janMayModal = this.$refs.janMayModalEl
      ? Modal.getOrCreateInstance(this.$refs.janMayModalEl)
      : null;
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString(undefined, {
        minimumFractionDigits: Number(n || 0) % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      });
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
          pending: "text-bg-info",
          reversed: "text-bg-dark",
        }[status] || "text-bg-secondary"
      );
    },

    isReversibleAllocation(a) {
      return (
        a &&
        a.after_status !== "reversed" &&
        Number(a.allocated_amount || 0) > 0
      );
    },

    isSuspiciousAllocation(a) {
      const amount = Number(a?.allocated_amount || 0);

      if (a?.after_status === "reversed") return false;

      return amount > 0 && amount < 1000;
    },

    monthKeyToday() {
      const t = new Date();
      const yyyy = t.getFullYear();
      const mm = String(t.getMonth() + 1).padStart(2, "0");

      return `${yyyy}-${mm}`;
    },

    dateToday() {
      const t = new Date();
      const yyyy = t.getFullYear();
      const mm = String(t.getMonth() + 1).padStart(2, "0");
      const dd = String(t.getDate()).padStart(2, "0");

      return `${yyyy}-${mm}-${dd}`;
    },

    lastDateOfPeriod(period) {
      const match = String(period || "").match(/^(\d{4})-(\d{2})$/);

      if (!match) return "";

      const year = Number(match[1]);
      const month = Number(match[2]);

      if (
        !Number.isInteger(year)
        || !Number.isInteger(month)
        || month < 1
        || month > 12
      ) {
        return "";
      }

      const lastDay = new Date(year, month, 0).getDate();

      return `${year}-${String(month).padStart(2, "0")}-${String(
        lastDay
      ).padStart(2, "0")}`;
    },

    setRecordDatesFromPeriod() {
      const lastDate = this.lastDateOfPeriod(
        this.recordForm.period
      );

      if (!lastDate) {
        this.recordForm.expected_date = "";
        this.recordForm.paid_date = "";
        return;
      }

      this.recordForm.expected_date = lastDate;
      this.recordForm.paid_date = lastDate;
    },

    fyStorageKey() {
      return "admin_contributions_fy";
    },

    initFilterPickers() {
      this.destroyFilterPeriodPicker();

      const perEl = this.$refs.filterPeriodInput;

      if (perEl) {
        this.filterPeriodFp = flatpickr(perEl, {
          plugins: [
            new monthSelectPlugin({
              shorthand: true,
              dateFormat: "Y-m",
              altFormat: "F Y",
              theme: "light",
            }),
          ],
          altInput: true,
          defaultDate: this.filters.period || null,
          minDate: this.selectedFinancialYear?.start_date || null,
          maxDate: this.selectedFinancialYear?.end_date || null,
          disableMobile: true,
          allowInput: false,
          onChange: (_, dateStr) => {
            this.filters.period = dateStr || "";
          },
        });

        if (this.filters.period) {
          this.filterPeriodFp.setDate(this.filters.period, true, "Y-m");
        }
      }

      this.destroyFromToPickers();

      const fromEl = this.$refs.fromInput;
      const toEl = this.$refs.toInput;

      if (fromEl) {
        this.fromFp = flatpickr(fromEl, {
          dateFormat: "Y-m-d",
          altInput: true,
          altFormat: "F j, Y",
          disableMobile: true,
          allowInput: false,
          defaultDate: this.filters.from || null,
          minDate: this.selectedFinancialYear?.start_date || null,
          maxDate: this.selectedFinancialYear?.end_date || null,
          onChange: (_, dateStr) => {
            this.filters.from = dateStr || "";
          },
        });

        if (this.filters.from) {
          this.fromFp.setDate(this.filters.from, true, "Y-m-d");
        }
      }

      if (toEl) {
        this.toFp = flatpickr(toEl, {
          dateFormat: "Y-m-d",
          altInput: true,
          altFormat: "F j, Y",
          disableMobile: true,
          allowInput: false,
          defaultDate: this.filters.to || null,
          minDate: this.selectedFinancialYear?.start_date || null,
          maxDate: this.selectedFinancialYear?.end_date || null,
          onChange: (_, dateStr) => {
            this.filters.to = dateStr || "";
          },
        });

        if (this.filters.to) {
          this.toFp.setDate(this.filters.to, true, "Y-m-d");
        }
      }
    },

    destroyFilterPeriodPicker() {
      if (this.filterPeriodFp) {
        this.filterPeriodFp.destroy();
        this.filterPeriodFp = null;
      }
    },

    destroyFromToPickers() {
      if (this.fromFp) {
        this.fromFp.destroy();
        this.fromFp = null;
      }

      if (this.toFp) {
        this.toFp.destroy();
        this.toFp = null;
      }
    },

    async loadMembers() {
      const res = await http.get("/members/dropdown");
      const raw = res.data?.data ?? res.data ?? [];

      this.members = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
    },

    async loadFinancialYears() {
      const res = await http.get("/financial-year-rules");

      const raw = res.data?.data ?? res.data ?? [];
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];

      this.financialYears = [...list].sort(
        (a, b) =>
          Number(Boolean(b.is_active)) -
            Number(Boolean(a.is_active)) ||
          String(b.start_date || "").localeCompare(
            String(a.start_date || "")
          )
      );

      const active =
        this.financialYears.find((x) => Boolean(x.is_active)) ||
        this.financialYears[0] ||
        null;
      this.activeFyId = active ? active.id : null;

      const saved = localStorage.getItem(this.fyStorageKey());
      const savedOk =
        saved &&
        this.financialYears.some(
          (x) => String(x.id) === String(saved)
        );

      if (savedOk) {
        this.filters.financial_year_rule_id = Number(saved);
      } else {
        this.filters.financial_year_rule_id = this.activeFyId || "";
      }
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
        const paginator = res.data?.data ?? res.data ?? {};

        this.rows = Array.isArray(paginator?.data)
          ? paginator.data
          : [];

        this.pagination = paginator;
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to load contributions.";
      } finally {
        this.loading = false;
      }
    },

    onFyChanged() {
      localStorage.setItem(
        this.fyStorageKey(),
        String(this.filters.financial_year_rule_id || ""),
      );

      this.filters.period = "";
      this.filters.from = "";
      this.filters.to = "";
      this.filters.page = 1;

      this.recordForm.period = this.selectedYearDefaultPeriod;
      this.setRecordDatesFromPeriod();
      this.missedForm.period = this.selectedYearDefaultPeriod;
      this.missedForm.expected_date = "";

      this.$nextTick(() => {
        this.initFilterPickers();
      });

      this.loadContributions();
    },

    goToActiveYear() {
      if (!this.activeFinancialYear) return;

      this.filters.financial_year_rule_id =
        this.activeFinancialYear.id;

      this.onFyChanged();
    },

    applyFilters() {
      this.filters.page = 1;
      this.loadContributions();
    },

    resetFilters() {
      const keepFy = this.selectedFyId;

      this.filters = {
        financial_year_rule_id: keepFy,
        user_id: "",
        status: "",
        period: "",
        from: "",
        to: "",
        page: 1,
      };

      this.filterPeriodFp?.clear();
      this.fromFp?.clear();
      this.toFp?.clear();

      this.loadContributions();
    },

    goPage(p) {
      if (!p || p < 1) return;

      this.filters.page = p;
      this.loadContributions();
    },

    openRecordModal() {
      if (!this.isViewingActiveYear) return;

      this.formError = "";
      this.success = "";

      this.recordForm = {
        financial_year_rule_id: this.selectedFyId,
        user_id: "",
        amount: "",
        period: this.selectedYearDefaultPeriod,
        expected_date: "",
        paid_date: "",
      };

      this.setRecordDatesFromPeriod();
      this.recordModal?.show();
    },

    openMissedModal() {
      if (!this.isViewingActiveYear) return;

      this.formError = "";
      this.success = "";

      this.missedForm = {
        financial_year_rule_id: this.selectedFyId,
        user_id: "",
        period: this.selectedYearDefaultPeriod,
        expected_date: "",
      };

      this.missedModal?.show();
    },

    openReverseModal(row) {
      if (!this.isViewingActiveYear) return;

      this.reverseError = "";
      this.reverseTarget = row;

      this.reverseForm = {
        reason: "Entire contribution was recorded by mistake.",
      };

      this.reverseModal?.show();
    },

    async openAllocationsModal(row) {
      this.allocationTarget = row;
      this.allocationRows = [];
      this.selectedAllocationIds = [];
      this.allocationError = "";
      this.allocationReverseReason =
        "Invalid extra amount created from loan repayment auto-split.";

      this.allocationsModal?.show();

      await this.loadContributionAllocations(row.id);
    },

    async loadContributionAllocations(contributionId) {
      this.allocationLoading = true;
      this.allocationError = "";

      try {
        const res = await http.get(`/contributions/${contributionId}/allocations`);

        const data = res.data?.data || res.data || [];

        this.allocationRows = Array.isArray(data) ? data : data.data || [];

        const suspiciousIds = this.isViewingActiveYear
          ? this.allocationRows
              .filter((a) => this.isSuspiciousAllocation(a))
              .map((a) => a.id)
          : [];

        this.selectedAllocationIds = suspiciousIds;
      } catch (e) {
        this.allocationError =
          e?.response?.data?.message || "Failed to load contribution allocations.";
      } finally {
        this.allocationLoading = false;
      }
    },

    toggleSelectAllAllocations(e) {
      if (!this.isViewingActiveYear) return;

      const checked = e.target.checked;

      if (!checked) {
        this.selectedAllocationIds = [];
        return;
      }

      this.selectedAllocationIds = this.reversibleAllocationRows.map((a) => a.id);
    },

    buildRecordPayload() {
      return {
        financial_year_rule_id:
          this.recordForm.financial_year_rule_id || this.selectedFyId,
        user_id: this.recordForm.user_id,
        amount: this.recordForm.amount,
        period: this.recordForm.period,
        expected_date: this.recordForm.expected_date || null,
        paid_date: this.recordForm.paid_date,
      };
    },

    async previewRecord() {
      if (!this.isViewingActiveYear) {
        this.formError =
          "Contributions can only be recorded in the active financial year.";
        return;
      }

      this.previewLoading = true;
      this.formError = "";
      this.previewData = null;

      try {
        const payload = this.buildRecordPayload();

        if (!payload.user_id) throw new Error("Select a member first.");
        if (!payload.amount || Number(payload.amount) <= 0) {
          throw new Error("Enter a valid amount.");
        }
        if (!payload.period) throw new Error("Select a period.");
        if (!payload.paid_date) throw new Error("Select paid date.");

        const res = await http.post("/contributions/preview", payload);

        this.previewData = res.data?.data || null;
        this.lastRecordPayload = payload;

        this.previewModal?.show();
      } catch (e) {
        this.formError =
          e?.response?.data?.message || e?.message || "Failed to preview.";
      } finally {
        this.previewLoading = false;
      }
    },

    async confirmPreviewAndSave() {
      this.previewModal?.hide();
      await this.submitRecord(true);
    },

    async submitRecord(fromPreview = false) {
      if (!this.isViewingActiveYear) {
        this.formError =
          "Contributions can only be recorded in the active financial year.";
        return;
      }

      this.saving = true;
      this.formError = "";
      this.success = "";
      this.lastAllocations = [];
      this.allocationWarning = "";
      this.lastUndoPayload = null;

      try {
        const payload =
          fromPreview && this.lastRecordPayload
            ? this.lastRecordPayload
            : this.buildRecordPayload();

        const res = await http.post("/contributions", payload);

        const allocations = res.data?.allocations || [];

        this.lastUndoPayload = res.data?.undo || null;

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

    async submitReverseSelectedAllocations() {
      if (!this.isViewingActiveYear) {
        this.allocationError =
          "Allocations cannot be reversed in a closed financial year.";
        return;
      }

      if (!this.canSubmitAllocationReverse) {
        this.allocationError =
          "Select at least one valid allocation and provide a reason.";
        return;
      }

      this.saving = true;
      this.allocationError = "";
      this.success = "";

      try {
        const res = await http.post("/contribution-allocations/reverse", {
          allocation_ids: this.selectedAllocationIds,
          reason: this.allocationReverseReason,
        });

        await this.loadContributionAllocations(this.allocationTarget.id);
        await this.loadContributions();

        this.selectedAllocationIds = [];

        this.success =
          res.data?.message || "Selected allocation(s) reversed successfully.";
      } catch (e) {
        const msg =
          e?.response?.data?.message || "Failed to reverse selected allocations.";
        const errs = e?.response?.data?.errors;

        if (errs) {
          const firstKey = Object.keys(errs)[0];
          this.allocationError = errs[firstKey]?.[0] || msg;
        } else {
          this.allocationError = msg;
        }
      } finally {
        this.saving = false;
      }
    },

    async submitReverseContribution() {
      if (!this.isViewingActiveYear) {
        this.reverseError =
          "Contributions cannot be reversed in a closed financial year.";
        return;
      }

      if (!this.canSubmitReverse) {
        this.reverseError = "Please provide a valid reversal reason.";
        return;
      }

      this.saving = true;
      this.reverseError = "";
      this.success = "";

      try {
        const res = await http.post(
          `/contributions/${this.reverseTarget.id}/reverse`,
          {
            reason: this.reverseForm.reason,
          },
        );

        this.reverseModal?.hide();

        await this.loadContributions();

        this.success =
          res.data?.message || "Contribution reversed successfully.";

        this.reverseTarget = null;
      } catch (e) {
        const msg =
          e?.response?.data?.message || "Failed to reverse contribution.";
        const errs = e?.response?.data?.errors;

        if (errs) {
          const firstKey = Object.keys(errs)[0];
          this.reverseError = errs[firstKey]?.[0] || msg;
        } else {
          this.reverseError = msg;
        }
      } finally {
        this.saving = false;
      }
    },

    async undoLastBatch() {
      if (!this.isViewingActiveYear || !this.lastUndoPayload) return;

      this.undoLoading = true;
      this.error = "";
      this.success = "";

      try {
        await http.post("/contributions/undo", { undo: this.lastUndoPayload });

        this.allocModal?.hide();

        await this.loadContributions();

        this.success = "Last contribution batch undone successfully.";
        this.lastUndoPayload = null;
        this.lastAllocations = [];
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to undo batch.";
      } finally {
        this.undoLoading = false;
      }
    },

    async submitMissed() {
      if (!this.isViewingActiveYear) {
        this.formError =
          "Missed contributions can only be recorded in the active financial year.";
        return;
      }

      this.saving = true;
      this.formError = "";
      this.success = "";

      try {
        await http.post("/contributions/missed", {
          financial_year_rule_id:
            this.missedForm.financial_year_rule_id || this.selectedFyId,
          user_id: this.missedForm.user_id,
          period: this.missedForm.period,
          expected_date: this.missedForm.expected_date || null,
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

    openJanMayImportModal() {
      if (!this.isViewingActiveYear) return;

      this.janMayError = "";
      this.janMaySuccess = "";
      this.janMayFile = null;
      this.janMayResult = null;
      this.janMayPreview = null;

      this.janMayModal?.show();
    },

    onJanMayFileChange(e) {
      this.janMayFile = e?.target?.files?.[0] || null;
      this.janMayError = "";
      this.janMaySuccess = "";
      this.janMayResult = null;
      this.janMayPreview = null;
    },

    async previewJanMayTemplate() {
      if (!this.isViewingActiveYear) {
        this.janMayError =
          "Past contributions can only be imported into the active financial year.";
        return;
      }

      if (!this.janMayFile) {
        this.janMayError = "Please select the filled Excel file first.";
        return;
      }

      this.janMayPreviewing = true;
      this.janMayError = "";
      this.janMaySuccess = "";
      this.janMayPreview = null;

      try {
        const fd = new FormData();

        fd.append("file", this.janMayFile);
        fd.append(
          "financial_year_rule_id",
          String(this.filters.financial_year_rule_id || this.selectedFyId),
        );

        const res = await http.post("/contributions/jan-may/preview", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        this.janMayPreview = res.data?.data || null;
      } catch (e) {
        this.janMayError =
          e?.response?.data?.message ||
          "Failed to preview Jan-May contributions.";
      } finally {
        this.janMayPreviewing = false;
      }
    },

    async downloadJanMayTemplate() {
      if (!this.isViewingActiveYear) return;

      this.janMayDownloading = true;
      this.janMayError = "";

      try {
        const res = await http.get("/contributions/jan-may/template", {
          responseType: "blob",
          params: {
            t: Date.now(),
            financial_year_rule_id: this.selectedFyId,
          },
        });

        const blob = new Blob([res.data], {
          type:
            res.headers["content-type"] ||
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `contribution_jan_may_template_${Date.now()}.xlsx`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        window.URL.revokeObjectURL(url);
      } catch (e) {
        this.janMayError =
          e?.response?.data?.message || "Failed to download Jan-May template.";
      } finally {
        this.janMayDownloading = false;
      }
    },

    async importJanMayTemplate() {
      if (!this.isViewingActiveYear) {
        this.janMayError =
          "Contributions can only be imported into the active financial year.";
        return;
      }

      if (!this.janMayFile) {
        this.janMayError = "Please select the filled Excel file first.";
        return;
      }

      this.janMayImporting = true;
      this.janMayError = "";
      this.janMaySuccess = "";
      this.janMayResult = null;

      try {
        const fd = new FormData();

        fd.append("file", this.janMayFile);
        fd.append(
          "financial_year_rule_id",
          String(this.filters.financial_year_rule_id || this.selectedFyId),
        );

        const res = await http.post("/contributions/jan-may/import", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        this.janMayResult = res.data?.data || null;
        this.janMaySuccess =
          res.data?.message || "Contributions imported.";

        await this.loadContributions();

        this.success = "Contributions imported successfully.";
      } catch (e) {
        this.janMayError =
          e?.response?.data?.message ||
          "Failed to import contributions.";
      } finally {
        this.janMayImporting = false;
      }
    },
  },

  beforeUnmount() {
    this.destroyFilterPeriodPicker();
    this.destroyFromToPickers();
  },
};
</script>

<style scoped>
.table th,
.table td {
  vertical-align: middle;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #fff;
  font-size: 13px;
  color: #0f172a;
}

.chip-x {
  border: 0;
  background: transparent;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  line-height: 1;
  display: grid;
  place-items: center;
  color: #64748b;
}

.chip-x:hover {
  background: rgba(15, 23, 42, 0.06);
  color: #0f172a;
}

.table-secondary td {
  color: #6c757d;
}

.btn-group .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
</style>