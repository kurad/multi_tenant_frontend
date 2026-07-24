<template>
  <div class="container-fluid py-3 py-md-4 reconciliation-page">
    <!-- PAGE HEADER -->
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">Monthly Reconciliation</h3>

        <div class="text-muted small">
          Compare expected records with actual postings, investigate
          differences, review results, and close the selected period.
        </div>
      </div>

      <div class="d-flex gap-2 flex-wrap no-print">
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="!reconciliation || busy"
          @click="printPage"
        >
          <i class="bi bi-printer me-1"></i>
          Print
        </button>

        <button
          type="button"
          class="btn btn-outline-primary btn-sm"
          :disabled="loading || !selectedFinancialYearId || !periodKey"
          @click="load"
        >
          <span
            v-if="loading"
            class="spinner-border spinner-border-sm me-1"
          ></span>

          <i v-else class="bi bi-arrow-repeat me-1"></i>

          {{ loading ? "Loading..." : "Refresh" }}
        </button>
      </div>
    </div>

    <!-- ALERTS -->
    <div v-if="error" class="alert alert-danger alert-dismissible fade show">
      <div class="d-flex align-items-start gap-2">
        <i class="bi bi-exclamation-triangle mt-1"></i>
        <div>{{ error }}</div>
      </div>

      <button type="button" class="btn-close" @click="error = ''"></button>
    </div>

    <div v-if="success" class="alert alert-success alert-dismissible fade show">
      <div class="d-flex align-items-start gap-2">
        <i class="bi bi-check-circle mt-1"></i>
        <div>{{ success }}</div>
      </div>

      <button type="button" class="btn-close" @click="success = ''"></button>
    </div>

    <!-- CONTROLS -->
    <div class="card shadow-sm border-0 mb-3 no-print">
      <div class="card-body">
        <div class="row g-3 align-items-start">
          <!-- FINANCIAL YEAR -->
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">
              Financial Year
            </label>

            <select
              v-model.number="selectedFinancialYearId"
              class="form-select"
              :disabled="busy || loadingFinancialYears"
              @change="handleFinancialYearChange"
            >
              <option :value="null" disabled>Select financial year</option>

              <option
                v-for="year in financialYears"
                :key="year.id"
                :value="year.id"
              >
                {{ year.year_key }}
                {{ year.is_active ? "(Active)" : "" }}
              </option>
            </select>

            <div v-if="selectedFinancialYear" class="form-text">
              {{ niceDate(selectedFinancialYear.start_date) }}
              to
              {{ niceDate(selectedFinancialYear.end_date) }}
            </div>
          </div>

          <!-- PERIOD -->
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1"> Period </label>

            <input
              v-model="periodKey"
              type="month"
              class="form-control"
              :min="minimumPeriod"
              :max="maximumPeriod"
              :disabled="busy || !selectedFinancialYearId"
              @change="handlePeriodChange"
            />
          </div>

          <!-- REPLACE -->
          <div class="col-md-2">
            <label class="form-label small text-muted mb-1 d-block">
              Regeneration
            </label>

            <div class="form-check form-switch pt-2">
              <input
                id="replace"
                v-model="replace"
                type="checkbox"
                class="form-check-input"
                :disabled="!canReplace"
              />

              <label for="replace" class="form-check-label">
                Replace existing
              </label>
            </div>
          </div>

          <!-- ACTIONS -->
          <div class="col-md-4">
            <label class="form-label small text-muted mb-1 d-block">
              Actions
            </label>

            <div class="d-flex gap-2 flex-wrap">
              <button
                type="button"
                class="btn btn-primary"
                :disabled="!canGenerate"
                @click="generate"
              >
                <span
                  v-if="generating"
                  class="spinner-border spinner-border-sm me-1"
                ></span>

                <i v-else class="bi bi-magic me-1"></i>

                {{ generateButtonLabel }}
              </button>

              <button
                type="button"
                class="btn btn-outline-success"
                :disabled="!canReview"
                @click="openReview"
              >
                <span
                  v-if="reviewing"
                  class="spinner-border spinner-border-sm me-1"
                ></span>

                <i v-else class="bi bi-check2-circle me-1"></i>

                Review
              </button>

              <button
                type="button"
                class="btn btn-success"
                :disabled="!canClose"
                @click="openClose"
              >
                <span
                  v-if="closing"
                  class="spinner-border spinner-border-sm me-1"
                ></span>

                <i v-else class="bi bi-lock me-1"></i>

                Close
              </button>

              <button
                v-if="isClosed"
                type="button"
                class="btn btn-outline-warning"
                :disabled="reopening"
                @click="openReopen"
              >
                <span
                  v-if="reopening"
                  class="spinner-border spinner-border-sm me-1"
                ></span>

                <i v-else class="bi bi-unlock me-1"></i>

                Reopen
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="
            selectedFinancialYearId && periodKey && !isPeriodInsideFinancialYear
          "
          class="alert alert-danger small mt-3 mb-0"
        >
          <i class="bi bi-calendar-x me-1"></i>
          The selected period is outside the selected financial year.
        </div>

        <div
          v-else-if="isClosed"
          class="alert alert-light border small mt-3 mb-0"
        >
          <i class="bi bi-lock-fill me-1"></i>
          This reconciliation is closed. Reopen it before making changes.
        </div>

        <div
          v-else-if="isReviewed"
          class="alert alert-light border small mt-3 mb-0"
        >
          <i class="bi bi-check2-circle me-1"></i>
          This reconciliation has been reviewed and is ready to close.
        </div>

        <div v-else-if="isReopened" class="alert alert-warning small mt-3 mb-0">
          <i class="bi bi-unlock me-1"></i>
          This reconciliation was reopened. Regenerate it after correcting
          source records, then review it again.
        </div>
      </div>
    </div>

    <!-- LOADING -->
    <div v-if="pageLoading" class="card shadow-sm border-0">
      <div class="card-body text-center text-muted py-5">
        <div class="spinner-border"></div>

        <div class="mt-3">Loading reconciliation...</div>
      </div>
    </div>

    <!-- EMPTY -->
    <div v-else-if="!reconciliation" class="card shadow-sm border-0">
      <div class="card-body text-center py-5">
        <div class="empty-icon mb-3">
          <i class="bi bi-clipboard-check"></i>
        </div>

        <h5 class="fw-bold">No reconciliation generated</h5>

        <div class="text-muted">
          Select a financial year and period, then click
          <strong>Generate</strong>.
        </div>
      </div>
    </div>

    <template v-else>
      <!-- RECONCILIATION HEADER -->
      <div class="card shadow-sm border-0 mb-3">
        <div class="card-body">
          <div
            class="d-flex flex-wrap justify-content-between align-items-start gap-3"
          >
            <div>
              <div class="text-muted small">Financial Year</div>

              <h5 class="fw-bold mb-1">
                {{
                  reconciliation.financial_year?.year_key ||
                  selectedFinancialYear?.year_key ||
                  "-"
                }}
              </h5>

              <div class="text-muted small mt-2">Period</div>

              <h4 class="fw-bold mb-1">
                {{ reconciliation.period_key }}
              </h4>

              <span
                class="badge text-capitalize"
                :class="reconciliationStatusBadge(reconciliation.status)"
              >
                {{ humanText(reconciliation.status) }}
              </span>
            </div>

            <div class="text-md-end">
              <div class="text-muted small">Created by</div>

              <div class="fw-semibold">
                {{ reconciliation.creator?.name || "-" }}
              </div>

              <div class="small text-muted">
                {{ niceDateTime(reconciliation.created_at) }}
              </div>
            </div>

            <div class="text-md-end">
              <div class="text-muted small">Reviewed by</div>

              <div class="fw-semibold">
                {{ reconciliation.reviewer?.name || "-" }}
              </div>

              <div class="small text-muted">
                {{ niceDateTime(reconciliation.reviewed_at) }}
              </div>
            </div>

            <div class="text-md-end">
              <div class="text-muted small">Closed by</div>

              <div class="fw-semibold">
                {{ reconciliation.closer?.name || "-" }}
              </div>

              <div class="small text-muted">
                {{ niceDateTime(reconciliation.closed_at) }}
              </div>
            </div>
          </div>

          <div v-if="reconciliation.notes" class="border-top mt-3 pt-3">
            <div class="text-muted small mb-1">Reconciliation notes</div>

            <div class="notes-text">
              {{ reconciliation.notes }}
            </div>
          </div>
        </div>
      </div>

      <!-- SUMMARY -->
      <div class="row g-3 mb-3">
        <div class="col-md-4 col-xl-2">
          <div class="summary-card h-100">
            <div class="text-muted small">Checks</div>

            <div class="summary-value">
              {{ items.length }}
            </div>
          </div>
        </div>

        <div class="col-md-4 col-xl-2">
          <div class="summary-card h-100">
            <div class="text-muted small">Matched</div>

            <div class="summary-value text-success">
              {{ counts.matched }}
            </div>
          </div>
        </div>

        <div class="col-md-4 col-xl-2">
          <div class="summary-card h-100">
            <div class="text-muted small">Differences</div>

            <div class="summary-value text-danger">
              {{ counts.difference }}
            </div>
          </div>
        </div>

        <div class="col-md-4 col-xl-2">
          <div class="summary-card h-100">
            <div class="text-muted small">Explained</div>

            <div class="summary-value text-primary">
              {{ counts.explained }}
            </div>
          </div>
        </div>

        <div class="col-md-4 col-xl-2">
          <div class="summary-card h-100">
            <div class="text-muted small">Adjusted</div>

            <div class="summary-value text-info">
              {{ counts.adjusted }}
            </div>
          </div>
        </div>

        <div class="col-md-4 col-xl-2">
          <div class="summary-card h-100">
            <div class="text-muted small">Informational</div>

            <div class="summary-value text-secondary">
              {{ counts.informational }}
            </div>
          </div>
        </div>
      </div>

      <!-- UNRESOLVED WARNING -->
      <div v-if="unresolvedDifferences > 0" class="alert alert-warning">
        <i class="bi bi-exclamation-triangle me-1"></i>

        There
        {{ unresolvedDifferences === 1 ? "is" : "are" }}

        <strong>
          {{ unresolvedDifferences }}
        </strong>

        unresolved
        {{ unresolvedDifferences === 1 ? "difference" : "differences" }}.
        Explain or adjust them before review.
      </div>

      <!-- ITEMS -->
      <div class="card shadow-sm border-0">
        <div
          class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <div>
            <strong>Reconciliation Items</strong>

            <div class="text-muted small">
              Review differences and expand member details where available.
            </div>
          </div>

          <select
            v-model="statusFilter"
            class="form-select form-select-sm no-print"
            style="max-width: 190px"
          >
            <option value="">All statuses</option>

            <option value="matched">Matched</option>

            <option value="difference">Difference</option>

            <option value="explained">Explained</option>

            <option value="adjusted">Adjusted</option>

            <option value="informational">Informational</option>
          </select>
        </div>

        <div class="card-body p-0">
          <div class="table-responsive reconciliation-table-wrap">
            <table
              class="table table-hover align-middle mb-0 reconciliation-table"
            >
              <thead class="table-light">
                <tr>
                  <th>#</th>
                  <th>Check</th>
                  <th>Type</th>
                  <th class="text-end">Expected</th>
                  <th class="text-end">Actual</th>
                  <th class="text-end">Difference</th>
                  <th>Status</th>
                  <th class="text-end no-print">Action</th>
                </tr>
              </thead>

              <tbody>
                <template v-for="(item, index) in filteredItems" :key="item.id">
                  <tr
                    :class="{
                      'informational-row': item.status === 'informational',
                    }"
                  >
                    <td data-label="#">
                      {{ index + 1 }}
                    </td>

                    <td data-label="Check">
                      <div class="fw-semibold">
                        {{ item.title }}
                      </div>

                      <div class="small text-muted">
                        {{ item.description || "-" }}
                      </div>

                      <div
                        v-if="item.notes"
                        class="small text-primary mt-1 notes-text"
                      >
                        <i class="bi bi-chat-left-text me-1"></i>
                        {{ item.notes }}
                      </div>

                      <div
                        v-if="item.resolver?.name"
                        class="small text-muted mt-1"
                      >
                        Resolved by {{ item.resolver.name }}

                        <span v-if="item.resolved_at">
                          · {{ niceDateTime(item.resolved_at) }}
                        </span>
                      </div>
                    </td>

                    <td data-label="Type">
                      <span class="badge text-bg-light border">
                        {{ humanText(item.type) }}
                      </span>
                    </td>

                    <td class="text-end" data-label="Expected">
                      {{ displayAmount(item.expected_amount) }}
                    </td>

                    <td class="text-end" data-label="Actual">
                      {{ displayAmount(item.actual_amount) }}
                    </td>

                    <td
                      class="text-end fw-semibold"
                      data-label="Difference"
                      :class="differenceClass(item)"
                    >
                      {{ displayDifference(item) }}
                    </td>

                    <td data-label="Status">
                      <span
                        class="badge text-capitalize"
                        :class="itemStatusBadge(item.status)"
                      >
                        {{ humanText(item.status) }}
                      </span>
                    </td>

                    <td class="text-end no-print" data-label="Action">
                      <div class="btn-group btn-group-sm">
                        <button
                          v-if="hasDetails(item)"
                          type="button"
                          class="btn btn-outline-secondary"
                          @click="toggleDetails(item)"
                        >
                          {{ isExpanded(item) ? "Hide" : "Details" }}
                        </button>

                        <button
                          v-if="item.status === 'difference'"
                          type="button"
                          class="btn btn-outline-primary"
                          :disabled="!canEditItems"
                          @click="openResolution(item, 'explain')"
                        >
                          Explain
                        </button>

                        <button
                          v-if="item.status === 'difference'"
                          type="button"
                          class="btn btn-outline-info"
                          :disabled="!canEditItems"
                          @click="openResolution(item, 'adjust')"
                        >
                          Adjusted
                        </button>
                      </div>

                      <span
                        v-if="!hasDetails(item) && item.status !== 'difference'"
                        class="text-muted small"
                      >
                        —
                      </span>
                    </td>
                  </tr>

                  <!-- ITEM DETAILS -->
                  <tr v-if="isExpanded(item)" class="details-row">
                    <td colspan="8">
                      <div class="details-box">
                        <div
                          class="d-flex justify-content-between align-items-center mb-2"
                        >
                          <div class="fw-semibold">
                            <i class="bi bi-list-ul me-1"></i>
                            Details by Member
                          </div>

                          <span class="badge text-bg-light border">
                            {{ item.details?.length || 0 }}
                            member(s)
                          </span>
                        </div>

                        <div class="table-responsive">
                          <table
                            class="table table-sm align-middle mb-0 details-table"
                          >
                            <thead class="table-light">
                              <tr>
                                <th>#</th>
                                <th>Member</th>
                                <th class="text-end">Expected</th>
                                <th class="text-end">Actual</th>
                                <th class="text-end">Difference</th>
                                <th>Status</th>
                                <th class="text-end no-print">Records</th>
                              </tr>
                            </thead>

                            <tbody>
                              <template
                                v-for="(detail, detailIndex) in item.details ||
                                []"
                                :key="detailKey(item, detail, detailIndex)"
                              >
                                <tr>
                                  <td>
                                    {{ detailIndex + 1 }}
                                  </td>

                                  <td>
                                    <div class="fw-semibold">
                                      {{
                                        detail.member_name || "Unknown member"
                                      }}
                                    </div>

                                    <div class="small text-muted">
                                      {{ detail.phone || detail.email || "-" }}
                                    </div>
                                  </td>

                                  <td class="text-end">
                                    {{ fmt(detail.expected) }}
                                  </td>

                                  <td class="text-end">
                                    {{ fmt(detail.actual) }}
                                  </td>

                                  <td
                                    class="text-end fw-semibold"
                                    :class="
                                      number(detail.difference) === 0
                                        ? 'text-success'
                                        : 'text-danger'
                                    "
                                  >
                                    {{ fmt(detail.difference) }}
                                  </td>

                                  <td>
                                    <span
                                      class="badge text-capitalize"
                                      :class="itemStatusBadge(detail.status)"
                                    >
                                      {{ humanText(detail.status) }}
                                    </span>
                                  </td>

                                  <td class="text-end no-print">
                                    <button
                                      v-if="hasMemberRecords(detail)"
                                      type="button"
                                      class="btn btn-sm btn-outline-secondary"
                                      @click="toggleInstallments(item, detail)"
                                    >
                                      {{
                                        isInstallmentsExpanded(item, detail)
                                          ? "Hide"
                                          : "View"
                                      }}
                                    </button>

                                    <span v-else class="text-muted small">
                                      —
                                    </span>
                                  </td>
                                </tr>

                                <tr
                                  v-if="isInstallmentsExpanded(item, detail)"
                                  class="installment-row"
                                >
                                  <td colspan="7">
                                    <div class="installment-box">
                                      <!-- DUE INSTALLMENTS -->
                                      <div
                                        v-if="detail.due_installments?.length"
                                        class="mb-3"
                                      >
                                        <div class="fw-semibold mb-2">
                                          Installments Due in Period
                                        </div>

                                        <div class="table-responsive">
                                          <table class="table table-sm mb-0">
                                            <thead>
                                              <tr>
                                                <th>Loan</th>
                                                <th>Inst. No.</th>
                                                <th>Due Date</th>
                                                <th class="text-end">
                                                  Amount Due
                                                </th>
                                                <th class="text-end">
                                                  Paid Amount
                                                </th>
                                                <th>Status</th>
                                              </tr>
                                            </thead>

                                            <tbody>
                                              <tr
                                                v-for="record in detail.due_installments"
                                                :key="`due-${record.installment_id}`"
                                              >
                                                <td>#{{ record.loan_id }}</td>

                                                <td>
                                                  {{ record.installment_no }}
                                                </td>

                                                <td>
                                                  {{
                                                    niceDate(record.due_date)
                                                  }}
                                                </td>

                                                <td class="text-end">
                                                  {{ fmt(record.amount_due) }}
                                                </td>

                                                <td class="text-end">
                                                  {{ fmt(record.paid_amount) }}
                                                </td>

                                                <td>
                                                  <span
                                                    class="badge text-bg-light border text-capitalize"
                                                  >
                                                    {{
                                                      humanText(record.status)
                                                    }}
                                                  </span>
                                                </td>
                                              </tr>
                                            </tbody>
                                          </table>
                                        </div>
                                      </div>

                                      <!-- PAID INSTALLMENTS -->
                                      <div
                                        v-if="detail.paid_installments?.length"
                                        class="mb-3"
                                      >
                                        <div class="fw-semibold mb-2">
                                          Installments Paid in Period
                                        </div>

                                        <div class="table-responsive">
                                          <table class="table table-sm mb-0">
                                            <thead>
                                              <tr>
                                                <th>Loan</th>
                                                <th>Inst. No.</th>
                                                <th>Due Date</th>
                                                <th>Paid Date</th>
                                                <th class="text-end">
                                                  Amount Due
                                                </th>
                                                <th class="text-end">
                                                  Paid Amount
                                                </th>
                                                <th>Status</th>
                                              </tr>
                                            </thead>

                                            <tbody>
                                              <tr
                                                v-for="record in detail.paid_installments"
                                                :key="`paid-${record.installment_id}`"
                                              >
                                                <td>#{{ record.loan_id }}</td>

                                                <td>
                                                  {{ record.installment_no }}
                                                </td>

                                                <td>
                                                  {{
                                                    niceDate(record.due_date)
                                                  }}
                                                </td>

                                                <td>
                                                  {{
                                                    niceDate(record.paid_date)
                                                  }}
                                                </td>

                                                <td class="text-end">
                                                  {{ fmt(record.amount_due) }}
                                                </td>

                                                <td class="text-end">
                                                  {{ fmt(record.paid_amount) }}
                                                </td>

                                                <td>
                                                  <span
                                                    class="badge text-bg-light border text-capitalize"
                                                  >
                                                    {{
                                                      humanText(record.status)
                                                    }}
                                                  </span>
                                                </td>
                                              </tr>
                                            </tbody>
                                          </table>
                                        </div>
                                      </div>

                                      <!-- LEGACY INSTALLMENTS -->
                                      <div
                                        v-if="
                                          !detail.due_installments?.length &&
                                          !detail.paid_installments?.length &&
                                          detail.installments?.length
                                        "
                                      >
                                        <div class="fw-semibold mb-2">
                                          Installment Details
                                        </div>

                                        <div class="table-responsive">
                                          <table class="table table-sm mb-0">
                                            <thead>
                                              <tr>
                                                <th>Loan</th>
                                                <th>Inst. No.</th>
                                                <th>Due Date</th>
                                                <th class="text-end">
                                                  Expected
                                                </th>
                                                <th class="text-end">Actual</th>
                                                <th class="text-end">
                                                  Difference
                                                </th>
                                                <th>Status</th>
                                              </tr>
                                            </thead>

                                            <tbody>
                                              <tr
                                                v-for="record in detail.installments"
                                                :key="`legacy-${record.installment_id}`"
                                              >
                                                <td>#{{ record.loan_id }}</td>

                                                <td>
                                                  {{ record.installment_no }}
                                                </td>

                                                <td>
                                                  {{
                                                    niceDate(record.due_date)
                                                  }}
                                                </td>

                                                <td class="text-end">
                                                  {{ fmt(record.expected) }}
                                                </td>

                                                <td class="text-end">
                                                  {{ fmt(record.actual) }}
                                                </td>

                                                <td
                                                  class="text-end fw-semibold"
                                                  :class="
                                                    number(
                                                      record.difference,
                                                    ) === 0
                                                      ? 'text-success'
                                                      : 'text-danger'
                                                  "
                                                >
                                                  {{ fmt(record.difference) }}
                                                </td>

                                                <td>
                                                  <span
                                                    class="badge text-bg-light border text-capitalize"
                                                  >
                                                    {{
                                                      humanText(record.status)
                                                    }}
                                                  </span>
                                                </td>
                                              </tr>
                                            </tbody>
                                          </table>
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              </template>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>

                <tr v-if="filteredItems.length === 0">
                  <td colspan="8" class="text-center text-muted py-4">
                    No reconciliation items match the selected filter.
                  </td>
                </tr>
              </tbody>

              <tfoot v-if="financialFilteredItems.length">
                <tr>
                  <th colspan="3">Financial comparison total</th>

                  <th class="text-end">
                    {{ fmt(totalExpected) }}
                  </th>

                  <th class="text-end">
                    {{ fmt(totalActual) }}
                  </th>

                  <th
                    class="text-end"
                    :class="
                      totalDifference === 0 ? 'text-success' : 'text-danger'
                    "
                  >
                    {{ fmt(totalDifference) }}
                  </th>

                  <th colspan="2"></th>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </template>

    <!-- RESOLUTION MODAL -->
    <div ref="resolutionModalEl" class="modal fade" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{ resolutionModalTitle }}
            </h5>

            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div v-if="selectedItem" class="mb-3">
              <div class="fw-semibold">
                {{ selectedItem.title }}
              </div>

              <div class="small text-muted">
                {{ selectedItem.description }}
              </div>

              <div class="row g-2 mt-2">
                <div class="col-4">
                  <div class="mini-box">
                    <div class="small text-muted">Expected</div>

                    <strong>
                      {{ fmt(selectedItem.expected_amount) }}
                    </strong>
                  </div>
                </div>

                <div class="col-4">
                  <div class="mini-box">
                    <div class="small text-muted">Actual</div>

                    <strong>
                      {{ fmt(selectedItem.actual_amount) }}
                    </strong>
                  </div>
                </div>

                <div class="col-4">
                  <div class="mini-box">
                    <div class="small text-muted">Difference</div>

                    <strong class="text-danger">
                      {{ fmt(selectedItem.difference) }}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="resolutionAction === 'adjust'"
              class="alert alert-info small"
            >
              Use this only after the related accounting or source-record
              correction has already been completed.
            </div>

            <label class="form-label">
              {{ resolutionNotesLabel }}
            </label>

            <textarea
              v-model.trim="resolutionNotes"
              class="form-control"
              rows="4"
              maxlength="5000"
              :placeholder="resolutionPlaceholder"
            ></textarea>

            <div class="form-text">At least three characters are required.</div>
          </div>

          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-outline-secondary"
              data-bs-dismiss="modal"
              :disabled="resolving"
            >
              Cancel
            </button>

            <button
              type="button"
              class="btn"
              :class="
                resolutionAction === 'adjust' ? 'btn-info' : 'btn-primary'
              "
              :disabled="resolving || resolutionNotes.trim().length < 3"
              @click="submitResolution"
            >
              <span
                v-if="resolving"
                class="spinner-border spinner-border-sm me-1"
              ></span>

              {{ resolutionSubmitLabel }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- WORKFLOW NOTES MODAL -->
    <div ref="notesModalEl" class="modal fade" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{ notesActionTitle }}
            </h5>

            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div
              v-if="notesActionDescription"
              class="alert alert-light border small"
            >
              {{ notesActionDescription }}
            </div>

            <label class="form-label">
              Notes

              <span v-if="notesRequired" class="text-danger"> * </span>
            </label>

            <textarea
              v-model.trim="actionNotes"
              class="form-control"
              rows="4"
              maxlength="5000"
              :placeholder="actionNotesPlaceholder"
            ></textarea>

            <div v-if="notesRequired" class="form-text">
              A reason of at least three characters is required.
            </div>
          </div>

          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-outline-secondary"
              data-bs-dismiss="modal"
              :disabled="actionBusy"
            >
              Cancel
            </button>

            <button
              type="button"
              class="btn"
              :class="actionButtonClass"
              :disabled="!canSubmitNotesAction"
              @click="submitNotesAction"
            >
              <span
                v-if="actionBusy"
                class="spinner-border spinner-border-sm me-1"
              ></span>

              {{ actionButtonLabel }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Modal } from "bootstrap";

import {
  adjustReconciliationItem,
  closeReconciliation,
  explainReconciliationItem,
  generateReconciliation,
  getReconciliation,
  reopenReconciliation,
  reviewReconciliation,
} from "@/services/reconciliation";

import { listFinancialYearRules } from "@/services/financialYearRules";

export default {
  name: "ReconciliationView",

  data() {
    return {
      financialYears: [],
      selectedFinancialYearId:
        Number(this.$route?.query?.financial_year_rule_id) || null,

      periodKey: this.$route?.query?.period_key || "",

      replace: false,

      loadingFinancialYears: false,
      loading: false,
      generating: false,
      reviewing: false,
      closing: false,
      reopening: false,
      resolving: false,

      error: "",
      success: "",

      reconciliation: null,
      statusFilter: "",

      expandedItems: {},
      expandedInstallments: {},

      selectedItem: null,
      resolutionAction: "explain",
      resolutionNotes: "",
      resolutionModal: null,

      notesModal: null,
      notesAction: "",
      actionNotes: "",
    };
  },

  computed: {
    selectedFinancialYear() {
      return (
        this.financialYears.find(
          (year) => Number(year.id) === Number(this.selectedFinancialYearId),
        ) || null
      );
    },

    minimumPeriod() {
      return this.selectedFinancialYear?.start_date
        ? String(this.selectedFinancialYear.start_date).slice(0, 7)
        : undefined;
    },

    maximumPeriod() {
      return this.selectedFinancialYear?.end_date
        ? String(this.selectedFinancialYear.end_date).slice(0, 7)
        : undefined;
    },

    isPeriodInsideFinancialYear() {
      if (
        !this.selectedFinancialYear ||
        !this.periodKey ||
        !this.minimumPeriod ||
        !this.maximumPeriod
      ) {
        return false;
      }

      return (
        this.periodKey >= this.minimumPeriod &&
        this.periodKey <= this.maximumPeriod
      );
    },

    items() {
      return Array.isArray(this.reconciliation?.items)
        ? this.reconciliation.items
        : [];
    },

    filteredItems() {
      if (!this.statusFilter) {
        return this.items;
      }

      return this.items.filter((item) => item.status === this.statusFilter);
    },

    financialFilteredItems() {
      return this.filteredItems.filter(
        (item) => item.status !== "informational",
      );
    },

    currentStatus() {
      return this.reconciliation?.status || "";
    },

    isDraft() {
      return this.currentStatus === "draft";
    },

    isReviewed() {
      return this.currentStatus === "reviewed";
    },

    isClosed() {
      return this.currentStatus === "closed";
    },

    isReopened() {
      return this.currentStatus === "reopened";
    },

    pageLoading() {
      return this.loadingFinancialYears || this.loading;
    },

    busy() {
      return (
        this.pageLoading ||
        this.generating ||
        this.reviewing ||
        this.closing ||
        this.reopening ||
        this.resolving
      );
    },

    canReplace() {
      return (
        Boolean(this.reconciliation) &&
        !this.isClosed &&
        !this.isReviewed &&
        !this.busy
      );
    },

    canGenerate() {
      if (
        !this.selectedFinancialYearId ||
        !this.periodKey ||
        !this.isPeriodInsideFinancialYear ||
        this.busy
      ) {
        return false;
      }

      if (!this.reconciliation) {
        return true;
      }

      return !this.isClosed && !this.isReviewed;
    },

    generateButtonLabel() {
      if (this.generating) {
        return "Generating...";
      }

      if (this.reconciliation && this.replace) {
        return "Regenerate";
      }

      return "Generate";
    },

    counts() {
      return this.items.reduce(
        (counts, item) => {
          const status = item.status || "matched";

          if (Object.prototype.hasOwnProperty.call(counts, status)) {
            counts[status] += 1;
          }

          return counts;
        },
        {
          matched: 0,
          difference: 0,
          explained: 0,
          adjusted: 0,
          informational: 0,
        },
      );
    },

    unresolvedDifferences() {
      return this.counts.difference;
    },

    canEditItems() {
      return (
        Boolean(this.reconciliation) &&
        !this.isClosed &&
        !this.isReviewed &&
        !this.busy
      );
    },

    canReview() {
      return (
        Boolean(this.reconciliation) &&
        (this.isDraft || this.isReopened) &&
        this.unresolvedDifferences === 0 &&
        !this.busy
      );
    },

    canClose() {
      return (
        Boolean(this.reconciliation) &&
        this.isReviewed &&
        this.unresolvedDifferences === 0 &&
        !this.busy
      );
    },

    totalExpected() {
      return this.financialFilteredItems.reduce(
        (total, item) => total + this.number(item.expected_amount),
        0,
      );
    },

    totalActual() {
      return this.financialFilteredItems.reduce(
        (total, item) => total + this.number(item.actual_amount),
        0,
      );
    },

    totalDifference() {
      return Number((this.totalExpected - this.totalActual).toFixed(2));
    },

    resolutionModalTitle() {
      return this.resolutionAction === "adjust"
        ? "Mark Difference as Adjusted"
        : "Explain Difference";
    },

    resolutionNotesLabel() {
      return this.resolutionAction === "adjust"
        ? "Adjustment notes"
        : "Explanation notes";
    },

    resolutionPlaceholder() {
      return this.resolutionAction === "adjust"
        ? "Describe the accounting or source-record correction that was completed..."
        : "Explain why this difference is valid or how it will be handled...";
    },

    resolutionSubmitLabel() {
      return this.resolutionAction === "adjust"
        ? "Mark Adjusted"
        : "Save Explanation";
    },

    notesRequired() {
      return this.notesAction === "reopen";
    },

    notesActionTitle() {
      const titles = {
        review: "Mark Reconciliation as Reviewed",

        close: "Close Reconciliation",

        reopen: "Reopen Reconciliation",
      };

      return titles[this.notesAction] || "Reconciliation Action";
    },

    notesActionDescription() {
      const descriptions = {
        review:
          "Review confirms that all differences have been resolved or explained.",

        close:
          "Closing locks this reconciliation against regeneration and editing.",

        reopen:
          "Reopening allows this reconciliation to be investigated and generated again.",
      };

      return descriptions[this.notesAction] || "";
    },

    actionNotesPlaceholder() {
      return this.notesAction === "reopen"
        ? "Enter the reason for reopening this reconciliation..."
        : "Optional notes...";
    },

    actionBusy() {
      return this.reviewing || this.closing || this.reopening;
    },

    canSubmitNotesAction() {
      if (this.actionBusy) {
        return false;
      }

      if (this.notesRequired && this.actionNotes.trim().length < 3) {
        return false;
      }

      return true;
    },

    actionButtonClass() {
      const classes = {
        review: "btn-outline-success",

        close: "btn-success",

        reopen: "btn-warning",
      };

      return classes[this.notesAction] || "btn-primary";
    },

    actionButtonLabel() {
      const labels = {
        review: "Mark Reviewed",
        close: "Close Reconciliation",
        reopen: "Reopen Reconciliation",
      };

      return labels[this.notesAction] || "Continue";
    },
  },

  mounted() {
    this.resolutionModal = this.$refs.resolutionModalEl
      ? Modal.getOrCreateInstance(this.$refs.resolutionModalEl)
      : null;

    this.notesModal = this.$refs.notesModalEl
      ? Modal.getOrCreateInstance(this.$refs.notesModalEl)
      : null;

    this.initializePage();
  },

  beforeUnmount() {
    this.resolutionModal?.dispose();
    this.notesModal?.dispose();
  },

  methods: {
    async initializePage() {
      await this.loadFinancialYears();

      if (this.selectedFinancialYearId && this.periodKey) {
        await this.load();
      }
    },

    async loadFinancialYears() {
      this.loadingFinancialYears = true;
      this.error = "";

      try {
        const response = await listFinancialYearRules();

        const payload = response.data?.data;

        if (Array.isArray(payload)) {
          this.financialYears = payload;
        } else if (Array.isArray(payload?.data)) {
          this.financialYears = payload.data;
        } else {
          this.financialYears = [];
        }

        const queryYearId =
          Number(this.$route?.query?.financial_year_rule_id) || null;

        const requestedYear = this.financialYears.find(
          (year) => Number(year.id) === queryYearId,
        );

        const activeYear = this.financialYears.find((year) =>
          Boolean(year.is_active),
        );

        const selectedYear =
          requestedYear || activeYear || this.financialYears[0] || null;

        this.selectedFinancialYearId = selectedYear?.id || null;

        if (
          selectedYear &&
          (!this.periodKey ||
            !this.periodBelongsToYear(this.periodKey, selectedYear))
        ) {
          this.periodKey = this.defaultPeriodForYear(selectedYear);
        }

        await this.updateRouteQuery();
      } catch (error) {
        this.financialYears = [];
        this.selectedFinancialYearId = null;

        this.error = this.apiError(error, "Failed to load financial years.");
      } finally {
        this.loadingFinancialYears = false;
      }
    },

    async load() {
      if (
        !this.selectedFinancialYearId ||
        !this.periodKey ||
        !this.isPeriodInsideFinancialYear
      ) {
        this.setReconciliation(null);
        return;
      }

      this.loading = true;
      this.error = "";
      this.success = "";

      try {
        const response = await getReconciliation({
          financial_year_rule_id: this.selectedFinancialYearId,

          period_key: this.periodKey,
        });

        this.setReconciliation(response.data?.data || null);
      } catch (error) {
        if (error?.response?.status === 404) {
          this.setReconciliation(null);
          return;
        }

        this.error = this.apiError(error, "Failed to load reconciliation.");

        this.setReconciliation(null);
      } finally {
        this.loading = false;
      }
    },

    async handleFinancialYearChange() {
      this.error = "";
      this.success = "";
      this.replace = false;
      this.statusFilter = "";
      this.setReconciliation(null);

      if (this.selectedFinancialYear) {
        this.periodKey = this.defaultPeriodForYear(this.selectedFinancialYear);
      } else {
        this.periodKey = "";
      }

      await this.updateRouteQuery();
      await this.load();
    },

    async handlePeriodChange() {
      this.error = "";
      this.success = "";
      this.replace = false;
      this.statusFilter = "";
      this.setReconciliation(null);

      if (!this.isPeriodInsideFinancialYear) {
        this.error =
          "The selected period must stay within the selected financial year.";

        return;
      }

      await this.updateRouteQuery();
      await this.load();
    },

    async updateRouteQuery() {
      const query = {
        ...this.$route.query,
      };

      if (this.selectedFinancialYearId) {
        query.financial_year_rule_id = String(this.selectedFinancialYearId);
      } else {
        delete query.financial_year_rule_id;
      }

      if (this.periodKey) {
        query.period_key = this.periodKey;
      } else {
        delete query.period_key;
      }

      const currentYearId = String(
        this.$route.query?.financial_year_rule_id || "",
      );

      const currentPeriod = String(this.$route.query?.period_key || "");

      if (
        currentYearId === String(this.selectedFinancialYearId || "") &&
        currentPeriod === String(this.periodKey || "")
      ) {
        return;
      }

      await this.$router.replace({
        query,
      });
    },

    defaultPeriodForYear(year) {
      const startPeriod = String(year.start_date).slice(0, 7);

      const endPeriod = String(year.end_date).slice(0, 7);

      const now = new Date();

      const currentPeriod = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
      ].join("-");

      if (currentPeriod >= startPeriod && currentPeriod <= endPeriod) {
        return currentPeriod;
      }

      return endPeriod;
    },

    periodBelongsToYear(period, year) {
      if (!period || !year?.start_date || !year?.end_date) {
        return false;
      }

      const start = String(year.start_date).slice(0, 7);

      const end = String(year.end_date).slice(0, 7);

      return period >= start && period <= end;
    },

    async generate() {
      if (!this.canGenerate) {
        return;
      }

      this.generating = true;
      this.error = "";
      this.success = "";

      try {
        const response = await generateReconciliation({
          financial_year_rule_id: this.selectedFinancialYearId,

          period_key: this.periodKey,

          replace: this.replace,
        });

        this.setReconciliation(response.data?.data || null);

        this.success =
          response.data?.message || "Reconciliation generated successfully.";

        this.replace = false;
      } catch (error) {
        this.error = this.apiError(error, "Failed to generate reconciliation.");
      } finally {
        this.generating = false;
      }
    },

    setReconciliation(value) {
      this.reconciliation = value;
      this.expandedItems = {};
      this.expandedInstallments = {};
      this.selectedItem = null;
    },

    hasDetails(item) {
      return Array.isArray(item?.details) && item.details.length > 0;
    },

    isExpanded(item) {
      return Boolean(this.expandedItems[item.id]);
    },

    toggleDetails(item) {
      this.expandedItems = {
        ...this.expandedItems,

        [item.id]: !this.expandedItems[item.id],
      };
    },

    detailKey(item, detail, index) {
      return [
        item.id,
        detail.member_id || detail.member_name || "member",
        index,
      ].join("-");
    },

    installmentKey(item, detail) {
      return [item.id, detail.member_id || detail.member_name || "member"].join(
        "-",
      );
    },

    isInstallmentsExpanded(item, detail) {
      return Boolean(
        this.expandedInstallments[this.installmentKey(item, detail)],
      );
    },

    toggleInstallments(item, detail) {
      const key = this.installmentKey(item, detail);

      this.expandedInstallments = {
        ...this.expandedInstallments,

        [key]: !this.expandedInstallments[key],
      };
    },

    hasMemberRecords(detail) {
      return Boolean(
        detail?.due_installments?.length ||
          detail?.paid_installments?.length ||
          detail?.installments?.length,
      );
    },

    openResolution(item, action) {
      if (!this.canEditItems) {
        return;
      }

      this.selectedItem = item;
      this.resolutionAction = action;
      this.resolutionNotes = item.notes || "";

      this.resolutionModal?.show();
    },

    async submitResolution() {
      if (!this.selectedItem || this.resolutionNotes.trim().length < 3) {
        return;
      }

      this.resolving = true;
      this.error = "";
      this.success = "";

      try {
        let response;

        if (this.resolutionAction === "adjust") {
          response = await adjustReconciliationItem(
            this.selectedItem.id,
            this.resolutionNotes.trim(),
          );
        } else {
          response = await explainReconciliationItem(
            this.selectedItem.id,
            this.resolutionNotes.trim(),
          );
        }

        const updatedItem = response.data?.data;

        if (updatedItem) {
          this.replaceItem(updatedItem);
        } else {
          await this.load();
        }

        this.success =
          response.data?.message ||
          (this.resolutionAction === "adjust"
            ? "Difference marked as adjusted."
            : "Difference explained successfully.");

        this.resolutionModal?.hide();
        this.selectedItem = null;
        this.resolutionNotes = "";
      } catch (error) {
        this.error = this.apiError(
          error,
          this.resolutionAction === "adjust"
            ? "Failed to mark the difference as adjusted."
            : "Failed to save the explanation.",
        );
      } finally {
        this.resolving = false;
      }
    },

    replaceItem(updatedItem) {
      if (!this.reconciliation) {
        return;
      }

      this.reconciliation = {
        ...this.reconciliation,

        items: this.items.map((item) =>
          Number(item.id) === Number(updatedItem.id)
            ? {
                ...item,
                ...updatedItem,
              }
            : item,
        ),
      };
    },

    openReview() {
      if (!this.canReview) {
        return;
      }

      this.openNotesAction("review");
    },

    openClose() {
      if (!this.canClose) {
        return;
      }

      this.openNotesAction("close");
    },

    openReopen() {
      if (!this.isClosed) {
        return;
      }

      this.openNotesAction("reopen");
    },

    openNotesAction(action) {
      this.notesAction = action;
      this.actionNotes = "";
      this.notesModal?.show();
    },

    async submitNotesAction() {
      if (!this.reconciliation?.id || !this.canSubmitNotesAction) {
        return;
      }

      if (this.notesAction === "review") {
        await this.submitReview();
        return;
      }

      if (this.notesAction === "close") {
        await this.submitClose();
        return;
      }

      if (this.notesAction === "reopen") {
        await this.submitReopen();
      }
    },

    async submitReview() {
      this.reviewing = true;
      this.error = "";
      this.success = "";

      try {
        const response = await reviewReconciliation(this.reconciliation.id, {
          notes: this.actionNotes || null,
        });

        this.setReconciliation(response.data?.data || null);

        this.success =
          response.data?.message || "Reconciliation reviewed successfully.";

        this.notesModal?.hide();
      } catch (error) {
        this.error = this.apiError(error, "Failed to review reconciliation.");
      } finally {
        this.reviewing = false;
      }
    },

    async submitClose() {
      this.closing = true;
      this.error = "";
      this.success = "";

      try {
        const response = await closeReconciliation(this.reconciliation.id, {
          notes: this.actionNotes || null,
        });

        this.setReconciliation(response.data?.data || null);

        this.success =
          response.data?.message || "Reconciliation closed successfully.";

        this.notesModal?.hide();
      } catch (error) {
        this.error = this.apiError(error, "Failed to close reconciliation.");
      } finally {
        this.closing = false;
      }
    },

    async submitReopen() {
      this.reopening = true;
      this.error = "";
      this.success = "";

      try {
        const response = await reopenReconciliation(
          this.reconciliation.id,
          this.actionNotes.trim(),
        );

        this.setReconciliation(response.data?.data || null);

        this.success =
          response.data?.message || "Reconciliation reopened successfully.";

        this.notesModal?.hide();
      } catch (error) {
        this.error = this.apiError(error, "Failed to reopen reconciliation.");
      } finally {
        this.reopening = false;
      }
    },

    number(value) {
      const converted = Number(value);

      return Number.isFinite(converted) ? converted : 0;
    },

    fmt(value) {
      const amount = this.number(value);

      return amount.toLocaleString(undefined, {
        minimumFractionDigits: amount % 1 === 0 ? 0 : 2,

        maximumFractionDigits: 2,
      });
    },

    displayAmount(value) {
      return `${this.fmt(value)} RWF`;
    },

    displayDifference(item) {
      if (item.status === "informational") {
        return "Informational";
      }

      return `${this.fmt(item.difference)} RWF`;
    },

    differenceClass(item) {
      if (item.status === "informational") {
        return "text-secondary";
      }

      return this.number(item.difference) === 0
        ? "text-success"
        : "text-danger";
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

      return String(value).replace("T", " ").slice(0, 16);
    },

    humanText(value) {
      return String(value || "-")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
    },

    reconciliationStatusBadge(status) {
      const classes = {
        draft: "text-bg-warning",

        reviewed: "text-bg-primary",

        closed: "text-bg-success",

        reopened: "text-bg-secondary",
      };

      return classes[status] || "text-bg-light border";
    },

    itemStatusBadge(status) {
      const classes = {
        matched: "text-bg-success",

        difference: "text-bg-danger",

        explained: "text-bg-primary",

        adjusted: "text-bg-info",

        informational: "text-bg-secondary",
      };

      return classes[status] || "text-bg-light border";
    },

    apiError(error, fallback) {
      const validationErrors = error?.response?.data?.errors;

      if (validationErrors) {
        const firstKey = Object.keys(validationErrors)[0];

        if (firstKey) {
          const message = validationErrors[firstKey];

          return Array.isArray(message) ? message[0] : message;
        }
      }

      return error?.response?.data?.message || fallback;
    },

    printPage() {
      window.print();
    },
  },
};
</script>

<style scoped>
.reconciliation-page {
  color: #0f172a;
}

.summary-card,
.mini-box {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.summary-value {
  font-size: 1.2rem;
  font-weight: 800;
  overflow-wrap: anywhere;
}

.empty-icon {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: inline-grid;
  place-items: center;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 1.6rem;
  color: #2563eb;
}

.notes-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.reconciliation-table {
  table-layout: fixed;
  width: 100%;
}

.reconciliation-table th,
.reconciliation-table td,
.details-table th,
.details-table td {
  vertical-align: middle;
  white-space: normal;
  overflow-wrap: anywhere;
}

.reconciliation-table th:nth-child(1),
.reconciliation-table td:nth-child(1) {
  width: 4%;
}

.reconciliation-table th:nth-child(2),
.reconciliation-table td:nth-child(2) {
  width: 27%;
}

.reconciliation-table th:nth-child(3),
.reconciliation-table td:nth-child(3) {
  width: 10%;
}

.reconciliation-table th:nth-child(4),
.reconciliation-table td:nth-child(4),
.reconciliation-table th:nth-child(5),
.reconciliation-table td:nth-child(5),
.reconciliation-table th:nth-child(6),
.reconciliation-table td:nth-child(6) {
  width: 11%;
}

.reconciliation-table th:nth-child(7),
.reconciliation-table td:nth-child(7) {
  width: 10%;
}

.reconciliation-table th:nth-child(8),
.reconciliation-table td:nth-child(8) {
  width: 16%;
}

.details-row td {
  background: #f8fafc;
}

.details-box {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 16px;
  padding: 14px;
}

.installment-box {
  border: 1px dashed #cbd5e1;
  background: #fbfdff;
  border-radius: 14px;
  padding: 12px;
}

.informational-row {
  background: #f8fafc;
}

.form-control,
.form-select,
.btn,
.card,
.modal-content {
  border-radius: 14px;
}

@media print {
  .no-print,
  .btn,
  .alert,
  .modal {
    display: none !important;
  }

  .card,
  .summary-card,
  .mini-box,
  .details-box,
  .installment-box {
    box-shadow: none !important;
    border: 1px solid #ddd !important;
  }

  .container-fluid {
    padding: 0 !important;
  }

  .reconciliation-page {
    font-size: 11px;
  }

  .reconciliation-table {
    font-size: 10px;
  }

  .reconciliation-table th,
  .reconciliation-table td {
    padding: 5px !important;
  }

  .form-text {
    min-height: 20px;
    margin-top: 6px;
  }

  .form-check.form-switch {
    min-height: 38px;
  }

  @media (min-width: 768px) {
    .reconciliation-page .card-body > .row {
      align-items: flex-start;
    }
  }
}

@media (max-width: 767.98px) {
  .reconciliation-table-wrap {
    overflow-x: hidden;
  }

  .reconciliation-table,
  .reconciliation-table thead,
  .reconciliation-table tbody,
  .reconciliation-table th,
  .reconciliation-table td,
  .reconciliation-table tr {
    display: block;
    width: 100%;
  }

  .reconciliation-table thead {
    display: none;
  }

  .reconciliation-table tr {
    border-bottom: 1px solid #e2e8f0;
    padding: 12px;
  }

  .reconciliation-table td {
    border: 0;
    padding: 6px 0;
    text-align: left !important;
  }

  .reconciliation-table td::before {
    content: attr(data-label);
    display: block;
    font-size: 0.72rem;
    color: #64748b;
    margin-bottom: 2px;
    font-weight: 600;
  }

  .reconciliation-table tfoot {
    display: none;
  }

  .details-row td {
    padding: 10px 0 !important;
  }

  .details-row td::before {
    display: none;
  }

  .details-table {
    min-width: 720px;
  }
}
</style>
