<template>
  <div class="container-fluid py-3 py-md-4">
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">Financial Year Closure</h3>
        <div class="text-muted small">
          Calculate year-end profit, review member balances and loans, save a
          draft, then carry closing balances into the next financial year.
        </div>
      </div>

      <button
        class="btn btn-outline-secondary"
        type="button"
        :disabled="busy"
        @click="refreshAll"
      >
        <i class="bi bi-arrow-clockwise me-1"></i>
        Refresh
      </button>
    </div>

    <div v-if="error" class="alert alert-danger alert-dismissible fade show">
      <div>{{ error }}</div>
      <button type="button" class="btn-close" @click="error = ''"></button>
    </div>

    <div v-if="success" class="alert alert-success alert-dismissible fade show">
      <div>{{ success }}</div>
      <button type="button" class="btn-close" @click="success = ''"></button>
    </div>

    <div class="card shadow-sm border-0 mb-3">
      <div class="card-header bg-white border-0 pb-0">
        <div class="fw-semibold">Prepare Closure</div>
        <div class="text-muted small">
          Choose the financial year, period range, and how year-end profit
          should be shared.
        </div>
      </div>

      <div class="card-body">
        <div class="row g-3">
          <div class="col-12 col-lg-6">
            <label class="form-label">
              Financial year to close <span class="text-danger">*</span>
            </label>
            <select
              v-model="form.financial_year_rule_id"
              class="form-select"
              :disabled="busy"
              @change="onFinancialYearChanged"
            >
              <option value="">Select financial year</option>
              <option v-for="fy in financialYears" :key="fy.id" :value="fy.id">
                {{ financialYearLabel(fy) }}
              </option>
            </select>
          </div>

          <div class="col-12 col-lg-6">
            <label class="form-label">Next financial year</label>
            <select
              v-model="form.next_financial_year_rule_id"
              class="form-select"
              :disabled="busy"
            >
              <option value="">Create or select automatically</option>
              <option
                v-for="fy in nextFinancialYearOptions"
                :key="fy.id"
                :value="fy.id"
              >
                {{ financialYearLabel(fy) }}
              </option>
            </select>
            <div class="form-text">
              Leave empty unless a valid next financial year already exists and
              must be used.
            </div>
          </div>

          <div class="col-12 col-md-4">
            <label class="form-label">Start period</label>
            <input
              v-model.trim="form.start_period"
              type="month"
              class="form-control"
              :disabled="busy"
            />
            <div class="form-text">
              May be left empty when the selected financial year already has a
              start date.
            </div>
          </div>

          <div class="col-12 col-md-4">
            <label class="form-label">
              Closing period <span class="text-danger">*</span>
            </label>
            <input
              v-model.trim="form.closing_period"
              type="month"
              class="form-control"
              :disabled="busy"
              @change="suggestNextOpeningPeriod"
            />
          </div>

          <div class="col-12 col-md-4">
            <label class="form-label">Next opening period</label>
            <input
              v-model.trim="form.next_opening_period"
              type="month"
              class="form-control"
              :disabled="busy"
            />
            <div class="form-text">
              Defaults to the month immediately after the closing period.
            </div>
          </div>

          <div class="col-12">
            <label class="form-label">
              Profit distribution basis <span class="text-danger">*</span>
            </label>

            <div class="row g-2">
              <div
                v-for="option in profitBasisOptions"
                :key="option.value"
                class="col-12 col-lg-4"
              >
                <label
                  class="profit-option"
                  :class="{
                    selected: form.profit_distribution_basis === option.value,
                  }"
                >
                  <input
                    v-model="form.profit_distribution_basis"
                    class="form-check-input mt-1"
                    type="radio"
                    :value="option.value"
                    :disabled="busy"
                  />

                  <span>
                    <span class="d-block fw-semibold">{{ option.label }}</span>
                    <span class="d-block text-muted small">
                      {{ option.help }}
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div class="col-12">
            <label class="form-label">Notes</label>
            <textarea
              v-model.trim="form.notes"
              rows="2"
              class="form-control"
              placeholder="Optional closure notes..."
              :disabled="busy"
            ></textarea>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2 mt-3">
          <button
            class="btn btn-primary"
            type="button"
            :disabled="!canPreview || busy"
            @click="previewClosure"
          >
            <span
              v-if="previewing"
              class="spinner-border spinner-border-sm me-2"
            ></span>
            <i v-else class="bi bi-eye me-1"></i>
            {{ previewing ? "Previewing..." : "Preview Closure" }}
          </button>

          <button
            class="btn btn-success"
            type="button"
            :disabled="!canSaveDraft || busy"
            @click="saveDraft"
          >
            <span
              v-if="savingDraft"
              class="spinner-border spinner-border-sm me-2"
            ></span>
            <i v-else class="bi bi-save me-1"></i>
            {{ savingDraft ? "Saving..." : "Save Draft" }}
          </button>

          <button
            v-if="currentClosure?.status === 'draft'"
            class="btn btn-warning"
            type="button"
            :disabled="busy"
            @click="postClosure(currentClosure)"
          >
            <span
              v-if="posting"
              class="spinner-border spinner-border-sm me-2"
            ></span>
            <i v-else class="bi bi-check2-circle me-1"></i>
            {{ posting ? "Posting..." : "Post Closure" }}
          </button>

          <button
            v-if="
              currentClosure &&
              ['posted', 'partially_reversed'].includes(currentClosure.status)
            "
            class="btn btn-danger"
            type="button"
            :disabled="busy"
            @click="rollbackWholeClosure(currentClosure)"
          >
            <span
              v-if="rollingBackClosure"
              class="spinner-border spinner-border-sm me-2"
            ></span>
            <i v-else class="bi bi-arrow-counterclockwise me-1"></i>
            {{ rollingBackClosure ? "Reversing..." : "Reverse Closure" }}
          </button>

          <button
            v-if="previewData || currentClosure"
            class="btn btn-outline-danger"
            type="button"
            :disabled="busy"
            @click="resetForm"
          >
            <i class="bi bi-x-circle me-1"></i>
            Clear
          </button>
        </div>

        <div
          v-if="currentClosure?.next_financial_year_rule_id"
          class="alert alert-light border mt-3 mb-0 small"
        >
          <strong>Next financial year:</strong>
          {{ selectedNextFinancialYearLabel }}
          <span v-if="currentClosure.status === 'draft'" class="text-muted">
            — it becomes active only after posting.
          </span>
        </div>
      </div>
    </div>

    <div v-if="previewData" class="card shadow-sm border-0 mb-3">
      <div class="card-header bg-white border-0">
        <div
          class="d-flex flex-wrap justify-content-between align-items-start gap-2"
        >
          <div>
            <div class="fw-semibold">
              {{ currentClosure ? "Closure Details" : "Closure Preview" }}
            </div>
            <div class="text-muted small">
              {{ previewData.start_period || "—" }}
              to
              {{ previewData.closing_period || "—" }}
              → next opening {{ previewData.next_opening_period || "—" }}
            </div>
          </div>

          <span
            v-if="currentClosure"
            class="badge rounded-pill text-uppercase"
            :class="statusClass(currentClosure.status)"
          >
            {{ currentClosure.status }}
          </span>
        </div>
      </div>

      <div class="card-body">
        <div class="row g-2 mb-3">
          <div
            v-for="stat in balanceStats"
            :key="stat.label"
            class="col-6 col-md-4 col-xl-2"
          >
            <div class="mini-stat">
              <div class="mini-label">{{ stat.label }}</div>
              <div class="mini-value">{{ stat.value }}</div>
            </div>
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-12 col-xl-7">
            <div class="card h-100 border">
              <div class="card-header bg-light fw-semibold">
                Profit Distribution
              </div>

              <div class="card-body">
                <div
                  class="d-flex flex-wrap justify-content-between gap-2 mb-3"
                >
                  <div>
                    <div class="text-muted small">Selected basis</div>
                    <div class="fw-semibold">
                      {{
                        profitDistribution.basis_label ||
                        selectedProfitBasisLabel
                      }}
                    </div>
                  </div>

                  <div class="text-end">
                    <div class="text-muted small">Distributed now</div>
                    <div class="fs-5 fw-bold">
                      {{ money(profitDistribution.profit_distributed_now) }}
                    </div>
                  </div>
                </div>

                <div class="row g-2">
                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Gross profit</span>
                      <strong>{{
                        money(profitDistribution.gross_distributable_profit)
                      }}</strong>
                    </div>
                  </div>

                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Already posted</span>
                      <strong>{{
                        money(profitDistribution.already_posted_profit_total)
                      }}</strong>
                    </div>
                  </div>

                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Available now</span>
                      <strong>
                        {{
                          money(
                            profitDistribution.profit_available_for_closure_distribution,
                          )
                        }}
                      </strong>
                    </div>
                  </div>

                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Total weight</span>
                      <strong>{{
                        money(profitDistribution.total_weight)
                      }}</strong>
                    </div>
                  </div>

                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Undistributed</span>
                      <strong>{{
                        money(profitDistribution.undistributed_balance)
                      }}</strong>
                    </div>
                  </div>

                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Total profit credited</span>
                      <strong>{{
                        money(previewSummary.total_profit_share)
                      }}</strong>
                    </div>
                  </div>

                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Profit withdrawn</span>
                      <strong class="text-danger">
                        {{ money(profitDistribution.profit_withdrawn) }}
                      </strong>
                    </div>
                  </div>

                  <div class="col-6 col-md-4">
                    <div class="detail-box">
                      <span>Profit carried forward</span>
                      <strong class="text-success">
                        {{ money(profitDistribution.profit_carried_forward) }}
                      </strong>
                    </div>
                  </div>
                </div>

                <div
                  v-if="form.profit_distribution_basis === 'none'"
                  class="alert alert-warning py-2 small mt-3 mb-0"
                >
                  No new year-end profit will be credited. Existing profit
                  transactions remain included in member closing balances.
                </div>

                <div
                  v-else-if="Number(profitDistribution.total_weight || 0) <= 0"
                  class="alert alert-warning py-2 small mt-3 mb-0"
                >
                  Profit cannot be distributed because the selected basis
                  produced no positive member weight.
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 col-xl-5">
            <div class="card h-100 border">
              <div class="card-header bg-light fw-semibold">
                Profit Components
              </div>

              <div class="card-body">
                <div
                  v-for="component in profitComponents"
                  :key="component.label"
                  class="component-row"
                >
                  <span>{{ component.label }}</span>
                  <strong :class="{ 'text-danger': component.negative }">
                    {{ component.negative ? "-" : ""
                    }}{{ money(component.amount) }}
                  </strong>
                </div>

                <hr />

                <div class="component-row fs-6">
                  <span class="fw-semibold">Net distributable profit</span>
                  <strong>{{
                    money(profitDistribution.gross_distributable_profit)
                  }}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="row g-2 mb-3">
          <div class="col-6 col-md-3">
            <div class="loan-stat">
              <div class="text-muted small">Active loans</div>
              <div class="fw-bold">
                {{ previewSummary.total_active_loans_count || 0 }}
              </div>
            </div>
          </div>

          <div class="col-6 col-md-3">
            <div class="loan-stat">
              <div class="text-muted small">Outstanding balance</div>
              <div class="fw-bold">
                {{ money(previewSummary.total_outstanding_loan_balance) }}
              </div>
            </div>
          </div>

          <div class="col-6 col-md-3">
            <div class="loan-stat">
              <div class="text-muted small">Outstanding principal</div>
              <div class="fw-bold">
                {{ money(previewSummary.total_outstanding_principal) }}
              </div>
            </div>
          </div>

          <div class="col-6 col-md-3">
            <div class="loan-stat">
              <div class="text-muted small">Outstanding interest</div>
              <div class="fw-bold">
                {{ money(previewSummary.total_outstanding_interest) }}
              </div>
            </div>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
          <div class="input-group input-group-sm member-search">
            <span class="input-group-text">
              <i class="bi bi-search"></i>
            </span>
            <input
              v-model.trim="memberSearch"
              type="search"
              class="form-control"
              placeholder="Search member..."
            />
          </div>

          <div class="form-check form-switch">
            <input
              id="loanOnly"
              v-model="showLoanMembersOnly"
              class="form-check-input"
              type="checkbox"
            />
            <label class="form-check-label small" for="loanOnly">
              Members with active loans only
            </label>
          </div>
        </div>

        <div class="member-list">
          <div
            v-for="row in filteredPreviewRows"
            :key="row.user_id"
            class="member-row"
          >
            <div class="member-identity">
              <div class="fw-semibold">
                {{ row.member_name || row.member?.name || "—" }}
              </div>
              <div class="text-muted small">
                {{
                  row.member_phone || row.member?.phone || `ID: ${row.user_id}`
                }}
              </div>
            </div>

            <div class="member-metric">
              <span class="metric-label">Savings</span>
              <strong>{{ money(row.current_year_savings_net) }}</strong>
              <small>
                Opening {{ money(row.opening_balance) }} · Contributions
                {{ money(row.contributions_total) }}
              </small>
            </div>

            <div class="member-metric">
              <span class="metric-label">Profit</span>
              <strong>{{ money(row.profit_share_total) }}</strong>
              <small>
                Existing {{ money(row.already_posted_profit) }} · Year-end
                {{ money(row.year_end_profit_share) }}
              </small>
            </div>

            <div class="member-metric profit-choice-cell">
              <span class="metric-label">Profit Choice</span>

              <select
                v-model="row.profit_disposition"
                class="form-select form-select-sm"
                :disabled="busy || currentClosure?.status === 'posted'"
                @change="applyProfitDisposition(row)"
              >
                <option value="carry_forward">Carry forward</option>
                <option value="withdraw">Take profit in cash</option>
              </select>

              <small
                v-if="row.profit_disposition === 'withdraw'"
                class="text-danger"
              >
                Withdraw {{ money(row.profit_withdrawal_amount) }}
              </small>

              <small v-else class="text-success">
                Carry {{ money(row.profit_carried_forward) }}
              </small>
            </div>

            <div class="member-metric">
              <span class="metric-label">Loans</span>
              <strong>{{ row.active_loans_count || 0 }} active</strong>
              <small
                :class="{
                  'text-danger fw-semibold':
                    Number(row.outstanding_loan_balance || 0) > 0,
                }"
              >
                {{ money(row.outstanding_loan_balance) }} outstanding
              </small>
            </div>

            <div class="member-closing">
              <span class="metric-label">Closing</span>
              <strong>{{ money(balanceValue(row)) }}</strong>
              <small>Next opening</small>

              <span
                v-if="row.status === 'reversed'"
                class="badge text-bg-danger mt-2"
              >
                Reversed
              </span>

              <button
                v-else-if="
                  currentClosure &&
                  ['posted', 'partially_reversed'].includes(
                    currentClosure.status,
                  )
                "
                class="btn btn-sm btn-outline-danger mt-2"
                type="button"
                :disabled="busy"
                @click="rollbackClosureMember(row)"
              >
                <span
                  v-if="rollingBackMemberId === row.id"
                  class="spinner-border spinner-border-sm me-1"
                ></span>
                Reverse member
              </button>

              <small
                v-if="row.status === 'reversed' && row.reversal_reason"
                class="text-danger mt-1"
              >
                {{ row.reversal_reason }}
              </small>
            </div>
          </div>

          <div
            v-if="filteredPreviewRows.length === 0"
            class="text-center text-muted py-4"
          >
            No matching members.
          </div>

          <div
            v-if="filteredPreviewRows.length"
            class="member-row member-total"
          >
            <div class="member-identity fw-semibold">Totals</div>

            <div class="member-metric">
              <span class="metric-label">Savings</span>
              <strong>{{ money(sumRows("current_year_savings_net")) }}</strong>
              <small>Opening {{ money(sumRows("opening_balance")) }}</small>
            </div>

            <div class="member-metric">
              <span class="metric-label">Profit</span>
              <strong>{{ money(sumRows("profit_share_total")) }}</strong>
              <small
                >Year-end {{ money(sumRows("year_end_profit_share")) }}</small
              >
            </div>

            <div class="member-metric">
              <span class="metric-label">Profit Choice</span>
              <strong class="text-danger">
                {{ money(sumRows("profit_withdrawal_amount")) }} withdrawn
              </strong>
              <small class="text-success">
                {{ money(sumRows("profit_carried_forward")) }} carried
              </small>
            </div>

            <div class="member-metric">
              <span class="metric-label">Loans</span>
              <strong>{{ sumRows("active_loans_count", false) }} active</strong>
              <small>
                {{ money(sumRows("outstanding_loan_balance")) }} outstanding
              </small>
            </div>

            <div class="member-closing">
              <span class="metric-label">Closing</span>
              <strong>{{ money(sumRows("closing_balance")) }}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="card shadow-sm border-0">
    <div class="card-header bg-white border-0">
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        <div>
          <div class="fw-semibold">Closure History</div>
          <div class="text-muted small">
            Previously prepared or posted financial year closures.
          </div>
        </div>

        <div class="d-flex gap-2">
          <select
            v-model="historyStatus"
            class="form-select form-select-sm"
            :disabled="loadingClosures"
            @change="loadClosures(1)"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="posted">Posted</option>
            <option value="partially_reversed">Partially reversed</option>
            <option value="reversed">Reversed</option>
          </select>

          <button
            class="btn btn-sm btn-outline-secondary"
            type="button"
            :disabled="loadingClosures"
            @click="loadClosures(closureMeta.current_page)"
          >
            <span
              v-if="loadingClosures"
              class="spinner-border spinner-border-sm me-1"
            ></span>
            Reload
          </button>
        </div>
      </div>
    </div>

    <div class="card-body p-0">
      <div v-if="loadingClosures" class="text-center text-muted py-4">
        <i class="bi bi-hourglass-split me-2"></i>
        Loading closures…
      </div>

      <div
        v-else-if="closures.length === 0"
        class="text-center text-muted py-4"
      >
        No financial year closures found.
      </div>

      <div v-else class="table-responsive">
        <table class="table table-hover align-middle mb-0 history-table">
          <thead class="table-light">
            <tr>
              <th>Financial Year</th>
              <th>Periods</th>
              <th class="history-profit-basis">Profit Basis</th>
              <th class="text-end history-profit">Profit</th>
              <th class="text-end">Closing Balance</th>
              <th>Status</th>
              <th class="history-posted">Posted</th>
              <th class="text-end"></th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="row in closures" :key="row.id">
              <td>
                <div class="fw-semibold">
                  {{
                    row.financial_year?.name ||
                    row.financial_year?.title ||
                    `FY #${row.financial_year_rule_id}`
                  }}
                </div>
                <div class="text-muted small">
                  Next:
                  {{
                    row.next_financial_year?.name ||
                    row.next_financial_year?.title ||
                    (row.next_financial_year_rule_id
                      ? `FY #${row.next_financial_year_rule_id}`
                      : "Automatic")
                  }}
                </div>
              </td>

              <td>
                <div>{{ row.closing_period || "—" }}</div>
                <div class="text-muted small">
                  Next opening: {{ row.next_opening_period || "—" }}
                </div>
              </td>

              <td class="history-profit-basis">
                {{
                  profitBasisLabel(
                    row.summary?.profit_distribution?.basis ||
                      row.summary?.profit_distribution_basis ||
                      "opening_plus_current_year",
                  )
                }}
              </td>

              <td class="text-end history-profit">
                {{ money(row.total_profit_share) }}
              </td>

              <td class="text-end fw-semibold">
                {{ money(row.total_closing_balance) }}
              </td>

              <td>
                <span
                  class="badge rounded-pill text-uppercase"
                  :class="statusClass(row.status)"
                >
                  {{ row.status }}
                </span>
              </td>

              <td class="history-posted">
                <div v-if="row.posted_at">{{ formatDate(row.posted_at) }}</div>
                <div v-else class="text-muted">—</div>
              </td>

              <td class="text-end">
                <div class="btn-group btn-group-sm">
                  <button
                    class="btn btn-outline-primary"
                    type="button"
                    :disabled="busy"
                    @click="openClosure(row)"
                  >
                    View
                  </button>

                  <button
                    v-if="row.status === 'draft'"
                    class="btn btn-outline-warning"
                    type="button"
                    :disabled="busy"
                    @click="postClosure(row)"
                  >
                    Post
                  </button>

                  <button
                    v-if="['posted', 'partially_reversed'].includes(row.status)"
                    class="btn btn-outline-danger"
                    type="button"
                    :disabled="busy"
                    @click="rollbackWholeClosure(row)"
                  >
                    Reverse
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="closureMeta.last_page > 1"
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 border-top"
      >
        <small class="text-muted">
          Page {{ closureMeta.current_page }} of {{ closureMeta.last_page }}
        </small>

        <div class="btn-group btn-group-sm">
          <button
            class="btn btn-outline-secondary"
            type="button"
            :disabled="closureMeta.current_page <= 1 || loadingClosures"
            @click="goClosures(closureMeta.current_page - 1)"
          >
            Previous
          </button>

          <button
            class="btn btn-outline-secondary"
            type="button"
            :disabled="
              closureMeta.current_page >= closureMeta.last_page ||
              loadingClosures
            "
            @click="goClosures(closureMeta.current_page + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import {
  listFinancialYearClosures,
  getFinancialYearClosure,
  previewFinancialYearClosure,
  saveFinancialYearClosureDraft,
  postFinancialYearClosure,
} from "@/services/financialYearClosures";

export default {
  name: "FinancialYearClosuresView",

  data() {
    return {
      error: "",
      success: "",

      loadingYears: false,
      loadingClosures: false,
      previewing: false,
      savingDraft: false,
      posting: false,
      rollingBackClosure: false,
      rollingBackMemberId: null,

      financialYears: [],
      closures: [],
      closureMeta: {
        current_page: 1,
        last_page: 1,
      },

      historyStatus: "",
      memberSearch: "",
      showLoanMembersOnly: false,

      profitBasisOptions: [
        {
          value: "current_year_savings",
          label: "Current-year savings only",
          help: "Profit is shared using only net savings made during the year being closed.",
        },
        {
          value: "opening_plus_current_year",
          label: "Opening balance + current-year savings",
          help: "Profit is shared using the amount each member had invested throughout the year.",
        },
        {
          value: "none",
          label: "Do not distribute profit now",
          help: "Carry balances forward without creating new year-end profit transactions.",
        },
      ],

      form: {
        financial_year_rule_id: "",
        next_financial_year_rule_id: "",
        start_period: "",
        closing_period: "",
        next_opening_period: "",
        profit_distribution_basis: "opening_plus_current_year",
        notes: "",
      },

      previewData: null,
      currentClosure: null,
    };
  },

  computed: {
    busy() {
      return (
        this.loadingYears ||
        this.previewing ||
        this.savingDraft ||
        this.posting ||
        this.rollingBackClosure ||
        this.rollingBackMemberId !== null
      );
    },

    canPreview() {
      return (
        !!this.form.financial_year_rule_id &&
        !!this.form.closing_period &&
        !!this.form.profit_distribution_basis
      );
    },

    canSaveDraft() {
      return (
        this.canPreview &&
        !!this.previewData &&
        !this.previewing &&
        !this.savingDraft &&
        !this.posting
      );
    },

    nextFinancialYearOptions() {
      const selectedId = Number(this.form.financial_year_rule_id || 0);

      return this.financialYears.filter((fy) => Number(fy.id) !== selectedId);
    },

    previewSummary() {
      return this.previewData?.summary || {};
    },

    profitDistribution() {
      return (
        this.previewData?.profit_distribution ||
        this.previewSummary?.profit_distribution ||
        {}
      );
    },

    profitComponents() {
      const components = this.profitDistribution?.components || {};

      return [
        {
          label: "Upfront loan interest",
          amount: Number(components.upfront_interest || 0),
          negative: false,
        },
        {
          label: "Normal loan interest",
          amount: Number(components.normal_loan_interest || 0),
          negative: false,
        },
        {
          label: "Penalties paid",
          amount: Number(components.penalties_paid || 0),
          negative: false,
        },
        {
          label: "Other income",
          amount: Number(components.other_income || 0),
          negative: false,
        },
        {
          label: "Expenses",
          amount: Math.abs(Number(components.expenses || 0)),
          negative: true,
        },
      ];
    },

    selectedProfitBasisLabel() {
      return this.profitBasisLabel(this.form.profit_distribution_basis);
    },

    previewRows() {
      if (!this.previewData) return [];

      const sourceRows = Array.isArray(this.previewData.rows)
        ? this.previewData.rows
        : Array.isArray(this.previewData.members)
        ? this.previewData.members
        : [];

      return sourceRows.map((row) => {
        const normalized = this.normalizePreviewRow(
          Array.isArray(this.previewData.members)
            ? {
                ...row,
                member_name: row.member?.name,
                member_phone: row.member?.phone,
              }
            : row,
        );

        Object.assign(row, normalized);

        return row;
      });
    },

    filteredPreviewRows() {
      const term = this.memberSearch.toLowerCase();

      return this.previewRows.filter((row) => {
        const matchesSearch =
          !term ||
          String(row.member_name || row.member?.name || "")
            .toLowerCase()
            .includes(term) ||
          String(row.member_phone || row.member?.phone || "")
            .toLowerCase()
            .includes(term);

        const matchesLoan =
          !this.showLoanMembersOnly || Number(row.active_loans_count || 0) > 0;

        return matchesSearch && matchesLoan;
      });
    },

    balanceStats() {
      return [
        {
          label: "Members",
          value: Number(
            this.previewSummary.members_count || 0,
          ).toLocaleString(),
        },
        {
          label: "Opening",
          value: this.money(this.previewSummary.total_opening_balance),
        },
        {
          label: "Contributions",
          value: this.money(this.previewSummary.total_contributions),
        },
        {
          label: "Year-end Profit",
          value: this.money(this.previewSummary.total_year_end_profit_share),
        },
        {
          label: "Profit Withdrawn",
          value: this.money(this.previewSummary.total_profit_withdrawn),
        },
        {
          label: "Profit Carried",
          value: this.money(this.previewSummary.total_profit_carried_forward),
        },
        {
          label: "Withdrawals",
          value: this.money(this.previewSummary.total_withdrawals),
        },
        {
          label: "Closing",
          value: this.money(this.previewSummary.total_closing_balance),
        },
      ];
    },

    selectedNextFinancialYearLabel() {
      const id = Number(
        this.currentClosure?.next_financial_year_rule_id ||
          this.form.next_financial_year_rule_id ||
          0,
      );

      const fy = this.financialYears.find((item) => Number(item.id) === id);

      if (fy) return this.financialYearLabel(fy);

      if (this.currentClosure?.next_financial_year) {
        return this.financialYearLabel(this.currentClosure.next_financial_year);
      }

      return id ? `Financial Year #${id}` : "Automatic";
    },
  },

  methods: {
    clearMessages() {
      this.error = "";
      this.success = "";
    },

    async refreshAll() {
      this.clearMessages();

      await Promise.all([
        this.loadFinancialYears(),
        this.loadClosures(this.closureMeta.current_page || 1),
      ]);
    },

    resetForm() {
      this.form = {
        financial_year_rule_id: "",
        next_financial_year_rule_id: "",
        start_period: "",
        closing_period: "",
        next_opening_period: "",
        profit_distribution_basis: "opening_plus_current_year",
        notes: "",
      };

      this.previewData = null;
      this.currentClosure = null;
      this.memberSearch = "";
      this.showLoanMembersOnly = false;
      this.clearMessages();
    },

    money(value) {
      return Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });
    },

    sumRows(field, round = true) {
      const total = this.filteredPreviewRows.reduce(
        (sum, row) => sum + Number(row?.[field] || 0),
        0,
      );

      return round ? Math.round(total * 100) / 100 : total;
    },

    balanceValue(row) {
      if (row.closing_balance !== null && row.closing_balance !== undefined) {
        return Number(row.closing_balance);
      }

      return Number(row.next_opening_balance || 0);
    },

    formatDate(value) {
      if (!value) return "—";

      const date = new Date(value);

      return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
    },

    statusClass(status) {
      if (status === "posted") return "text-bg-success";
      if (status === "reversed") return "text-bg-danger";
      if (status === "partially_reversed") return "text-bg-secondary";
      return "text-bg-warning";
    },

    profitBasisLabel(value) {
      return (
        this.profitBasisOptions.find((option) => option.value === value)
          ?.label ||
        value ||
        "—"
      );
    },

    periodFromDate(value) {
      if (!value) return "";

      const text = String(value);

      if (/^\d{4}-\d{2}$/.test(text)) return text;
      if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 7);

      return "";
    },

    nextPeriod(period) {
      if (!/^\d{4}-\d{2}$/.test(String(period || ""))) return "";

      const [year, month] = period.split("-").map(Number);
      const date = new Date(year, month - 1, 1);

      date.setMonth(date.getMonth() + 1);

      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0",
      )}`;
    },

    financialYearStart(fy) {
      return (
        this.periodFromDate(fy?.start_period) ||
        this.periodFromDate(fy?.start_period_key) ||
        this.periodFromDate(fy?.cycle_start_period) ||
        this.periodFromDate(fy?.from_period) ||
        this.periodFromDate(fy?.start_date)
      );
    },

    financialYearEnd(fy) {
      return (
        this.periodFromDate(fy?.end_period) ||
        this.periodFromDate(fy?.end_period_key) ||
        this.periodFromDate(fy?.closing_period) ||
        this.periodFromDate(fy?.to_period) ||
        this.periodFromDate(fy?.end_date)
      );
    },

    financialYearLabel(fy) {
      if (!fy) return "—";

      const name =
        fy.name ||
        fy.title ||
        fy.period_name ||
        (fy.year_key
          ? `Financial Year ${fy.year_key}`
          : `Financial Year #${fy.id}`);

      const start = this.financialYearStart(fy);
      const end = this.financialYearEnd(fy);

      if (start && end) return `${name} (${start} → ${end})`;
      if (start) return `${name} (${start})`;

      return name;
    },

    extractFinancialYears(payload) {
      const data = payload?.data;

      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.data)) return data.data;
      if (Array.isArray(data?.items)) return data.items;
      if (Array.isArray(payload?.data?.data?.data)) {
        return payload.data.data.data;
      }

      return [];
    },

    ensureFinancialYearInList(financialYear) {
      if (!financialYear?.id) return;

      const exists = this.financialYears.some(
        (item) => Number(item.id) === Number(financialYear.id),
      );

      if (!exists) {
        this.financialYears = [...this.financialYears, financialYear].sort(
          (a, b) => {
            const aStart = this.financialYearStart(a) || "";
            const bStart = this.financialYearStart(b) || "";
            return aStart.localeCompare(bStart);
          },
        );
      }
    },

    async loadFinancialYears() {
      this.loadingYears = true;

      try {
        const res = await http.get("/financial-year-rules", {
          params: { per_page: 100 },
        });

        this.financialYears = this.extractFinancialYears(res.data);

        if (!this.financialYears.length) {
          this.error = "No financial years were found.";
        }
      } catch (e) {
        this.financialYears = [];
        this.error = this.apiError(e, "Failed to load financial years.");
      } finally {
        this.loadingYears = false;
      }
    },

    async loadClosures(page = 1) {
      this.loadingClosures = true;

      try {
        const params = {
          page,
          per_page: 15,
        };

        if (this.historyStatus) {
          params.status = this.historyStatus;
        }

        const res = await listFinancialYearClosures(params);
        const paginator = res.data?.data || {};

        this.closures = Array.isArray(paginator.data) ? paginator.data : [];

        this.closureMeta = {
          current_page: Number(paginator.current_page || 1),
          last_page: Number(paginator.last_page || 1),
        };
      } catch (e) {
        this.error = this.apiError(
          e,
          "Failed to load financial year closures.",
        );
        this.closures = [];
      } finally {
        this.loadingClosures = false;
      }
    },

    goClosures(page) {
      if (!page || page < 1 || page === this.closureMeta.current_page) {
        return;
      }

      this.loadClosures(page);
    },

    onFinancialYearChanged() {
      this.previewData = null;
      this.currentClosure = null;
      this.form.next_financial_year_rule_id = "";

      const fy = this.financialYears.find(
        (item) => Number(item.id) === Number(this.form.financial_year_rule_id),
      );

      if (!fy) {
        this.form.start_period = "";
        this.form.closing_period = "";
        this.form.next_opening_period = "";
        return;
      }

      const start = this.financialYearStart(fy);
      const end = this.financialYearEnd(fy);

      this.form.start_period = start || "";
      this.form.closing_period = end || "";
      this.form.next_opening_period = end ? this.nextPeriod(end) : "";
    },

    suggestNextOpeningPeriod() {
      this.form.next_opening_period = this.form.closing_period
        ? this.nextPeriod(this.form.closing_period)
        : "";
    },

    payload() {
      const payload = {
        financial_year_rule_id: Number(this.form.financial_year_rule_id),
        next_financial_year_rule_id: this.form.next_financial_year_rule_id
          ? Number(this.form.next_financial_year_rule_id)
          : null,
        start_period: this.form.start_period || null,
        closing_period: this.form.closing_period,
        next_opening_period: this.form.next_opening_period || null,
        profit_distribution_basis: this.form.profit_distribution_basis,

        member_profit_dispositions: this.previewRows.map((row) => ({
          user_id: Number(row.user_id),
          profit_disposition: row.profit_disposition || "carry_forward",
        })),

        notes: this.form.notes || null,
      };

      return Object.fromEntries(
        Object.entries(payload).filter(
          ([, value]) => value !== null && value !== "",
        ),
      );
    },

    async previewClosure() {
      this.previewing = true;
      this.clearMessages();
      this.previewData = null;
      this.currentClosure = null;

      try {
        const res = await previewFinancialYearClosure(this.payload());

        this.previewData = res.data?.data || null;

        if (this.previewData?.profit_distribution?.basis) {
          this.form.profit_distribution_basis =
            this.previewData.profit_distribution.basis;
        }

        this.success = "Closure preview generated successfully.";
      } catch (e) {
        this.error = this.apiError(
          e,
          "Failed to preview financial year closure.",
        );
      } finally {
        this.previewing = false;
      }
    },

    async saveDraft() {
      this.savingDraft = true;
      this.clearMessages();

      try {
        const res = await saveFinancialYearClosureDraft(this.payload());

        this.currentClosure = res.data?.data || null;
        this.previewData = this.closureToPreviewData(this.currentClosure);

        if (this.currentClosure?.financial_year) {
          this.ensureFinancialYearInList(this.currentClosure.financial_year);
        }

        if (this.currentClosure?.next_financial_year) {
          this.ensureFinancialYearInList(
            this.currentClosure.next_financial_year,
          );
        }

        this.syncFormFromClosure(this.currentClosure);

        this.success =
          res.data?.message ||
          "Financial year closure draft saved successfully.";

        await Promise.all([this.loadClosures(1), this.loadFinancialYears()]);
      } catch (e) {
        this.error = this.apiError(
          e,
          "Failed to save financial year closure draft.",
        );
      } finally {
        this.savingDraft = false;
      }
    },

    async openClosure(row) {
      this.clearMessages();

      try {
        const res = await getFinancialYearClosure(row.id);

        this.currentClosure = res.data?.data || null;
        this.previewData = this.closureToPreviewData(this.currentClosure);

        if (this.currentClosure?.financial_year) {
          this.ensureFinancialYearInList(this.currentClosure.financial_year);
        }

        if (this.currentClosure?.next_financial_year) {
          this.ensureFinancialYearInList(
            this.currentClosure.next_financial_year,
          );
        }

        this.syncFormFromClosure(this.currentClosure);

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      } catch (e) {
        this.error = this.apiError(e, "Failed to load closure details.");
      }
    },

    syncFormFromClosure(closure) {
      if (!closure) return;

      const profitBasis =
        closure.summary?.profit_distribution?.basis ||
        closure.summary?.profit_distribution_basis ||
        "opening_plus_current_year";

      this.form.financial_year_rule_id = closure.financial_year_rule_id || "";

      this.form.next_financial_year_rule_id =
        closure.next_financial_year_rule_id || "";

      this.form.start_period =
        closure.summary?.start_period ||
        this.financialYearStart(closure.financial_year) ||
        "";

      this.form.closing_period = closure.closing_period || "";

      this.form.next_opening_period = closure.next_opening_period || "";

      this.form.profit_distribution_basis = profitBasis;
      this.form.notes = closure.notes || "";
    },

    normalizePreviewRow(row) {
      const details = row?.details || {};

      const loanSummary = row?.loan_summary || details?.loan_summary || {};

      const alreadyPostedProfit = Number(
        row?.already_posted_profit ?? details?.already_posted_profit ?? 0,
      );

      const yearEndProfitShare = Number(
        row?.year_end_profit_share ?? details?.year_end_profit_share ?? 0,
      );

      const profitDisposition =
        row?.profit_disposition ??
        details?.profit_disposition ??
        "carry_forward";

      const profitWithdrawalAmount = Number(
        row?.profit_withdrawal_amount ??
          details?.profit_withdrawal_amount ??
          (profitDisposition === "withdraw" ? yearEndProfitShare : 0),
      );

      const profitCarriedForward = Number(
        row?.profit_carried_forward ??
          details?.profit_carried_forward ??
          (profitDisposition === "withdraw" ? 0 : yearEndProfitShare),
      );

      return {
        ...row,

        member_name: row?.member_name || row?.member?.name || "",

        member_phone: row?.member_phone || row?.member?.phone || "",

        current_year_savings_net: Number(
          row?.current_year_savings_net ??
            details?.current_year_savings_net ??
            Number(row?.contributions_total || 0) +
              Number(row?.adjustments_total || 0) -
              Number(row?.withdrawals_total || 0),
        ),

        profit_weight: Number(
          row?.profit_weight ?? details?.profit_weight ?? 0,
        ),

        already_posted_profit: alreadyPostedProfit,

        year_end_profit_share: yearEndProfitShare,

        profit_share_total: Number(
          row?.profit_share_total ??
            details?.profit_share_total ??
            alreadyPostedProfit + yearEndProfitShare,
        ),

        profit_disposition: profitDisposition,

        profit_withdrawal_amount: profitWithdrawalAmount,

        profit_carried_forward: profitCarriedForward,

        status: row?.status || "posted",

        reversed_at: row?.reversed_at || null,

        reversed_by: row?.reversed_by || null,

        reversal_reason: row?.reversal_reason || "",

        active_loans_count: Number(
          row?.active_loans_count ?? loanSummary?.active_loans_count ?? 0,
        ),

        outstanding_loan_balance: Number(
          row?.outstanding_loan_balance ??
            loanSummary?.outstanding_loan_balance ??
            0,
        ),

        outstanding_principal: Number(
          row?.outstanding_principal ?? loanSummary?.outstanding_principal ?? 0,
        ),

        outstanding_interest: Number(
          row?.outstanding_interest ?? loanSummary?.outstanding_interest ?? 0,
        ),
      };
    },

    applyProfitDisposition(row) {
      const yearEndProfit = Number(row?.year_end_profit_share || 0);

      const alreadyPostedProfit = Number(row?.already_posted_profit || 0);

      if (row.profit_disposition === "withdraw") {
        row.profit_withdrawal_amount = yearEndProfit;

        row.profit_carried_forward = 0;
      } else {
        row.profit_withdrawal_amount = 0;

        row.profit_carried_forward = yearEndProfit;
      }

      row.profit_share_total = alreadyPostedProfit + yearEndProfit;

      row.closing_balance =
        Number(row?.opening_balance || 0) +
        Number(row?.contributions_total || 0) +
        alreadyPostedProfit +
        Number(row?.profit_carried_forward || 0) +
        Number(row?.adjustments_total || 0) -
        Number(row?.withdrawals_total || 0);

      row.next_opening_balance = row.closing_balance;

      this.refreshLocalProfitSummary();
    },

    refreshLocalProfitSummary() {
      if (!this.previewData) return;

      const rows = this.previewRows;

      const totalProfitWithdrawn = rows.reduce(
        (sum, row) => sum + Number(row?.profit_withdrawal_amount || 0),
        0,
      );

      const totalProfitCarried = rows.reduce(
        (sum, row) => sum + Number(row?.profit_carried_forward || 0),
        0,
      );

      const totalClosingBalance = rows.reduce(
        (sum, row) => sum + Number(row?.closing_balance || 0),
        0,
      );

      this.previewData.summary = {
        ...(this.previewData.summary || {}),
        total_profit_withdrawn: Math.round(totalProfitWithdrawn * 100) / 100,
        total_profit_carried_forward:
          Math.round(totalProfitCarried * 100) / 100,
        total_closing_balance: Math.round(totalClosingBalance * 100) / 100,
      };

      this.previewData.profit_distribution = {
        ...(this.previewData.profit_distribution || {}),
        profit_withdrawn: Math.round(totalProfitWithdrawn * 100) / 100,
        profit_carried_forward: Math.round(totalProfitCarried * 100) / 100,
      };
    },

    closureToPreviewData(closure) {
      if (!closure) return null;

      const members = Array.isArray(closure.members) ? closure.members : [];

      const summary = closure.summary || {};

      return {
        group_id: closure.group_id,
        financial_year_rule_id: closure.financial_year_rule_id,
        next_financial_year_rule_id: closure.next_financial_year_rule_id,
        start_period:
          summary.start_period ||
          this.financialYearStart(closure.financial_year) ||
          "—",
        closing_period: closure.closing_period,
        next_opening_period: closure.next_opening_period,
        profit_distribution: summary.profit_distribution || {},
        summary: {
          members_count: summary.members_count ?? members.length,
          total_opening_balance:
            summary.total_opening_balance ?? closure.total_opening_balance,
          total_contributions:
            summary.total_contributions ?? closure.total_contributions,
          total_already_posted_profit: summary.total_already_posted_profit ?? 0,
          total_year_end_profit_share: summary.total_year_end_profit_share ?? 0,
          total_profit_share:
            summary.total_profit_share ?? closure.total_profit_share,

          total_profit_withdrawn: summary.total_profit_withdrawn ?? 0,

          total_profit_carried_forward:
            summary.total_profit_carried_forward ?? 0,

          profit_disposition_counts: summary.profit_disposition_counts || {
            withdraw: 0,
            carry_forward: 0,
          },

          total_withdrawals:
            summary.total_withdrawals ?? closure.total_withdrawals,
          total_adjustments: summary.total_adjustments ?? 0,
          total_closing_balance:
            summary.total_closing_balance ?? closure.total_closing_balance,
          total_active_loans_count: summary.total_active_loans_count ?? 0,
          total_outstanding_loan_balance:
            summary.total_outstanding_loan_balance ?? 0,
          total_outstanding_principal: summary.total_outstanding_principal ?? 0,
          total_outstanding_interest: summary.total_outstanding_interest ?? 0,
          profit_distribution: summary.profit_distribution || {},

          rollback: summary.rollback || null,
        },
        members,
      };
    },

    async postClosure(row) {
      if (!row?.id) return;

      const confirmed = window.confirm(
        "Post this financial year closure?\n\n" +
          "This will post each member's year-end profit, record profit withdrawals for members marked to take cash, create next-year opening balances, deactivate the current financial year, and activate the next financial year.",
      );

      if (!confirmed) return;

      this.posting = true;
      this.clearMessages();

      try {
        const res = await postFinancialYearClosure(row.id);

        this.currentClosure = res.data?.data || null;
        this.previewData = this.closureToPreviewData(this.currentClosure);

        if (this.currentClosure?.financial_year) {
          this.ensureFinancialYearInList(this.currentClosure.financial_year);
        }

        if (this.currentClosure?.next_financial_year) {
          this.ensureFinancialYearInList(
            this.currentClosure.next_financial_year,
          );
        }

        this.syncFormFromClosure(this.currentClosure);

        this.success =
          res.data?.message || "Financial year closed successfully.";

        await Promise.all([
          this.loadClosures(this.closureMeta.current_page || 1),
          this.loadFinancialYears(),
        ]);
      } catch (e) {
        this.error = this.apiError(e, "Failed to post financial year closure.");
      } finally {
        this.posting = false;
      }
    },

    async rollbackWholeClosure(closure) {
      if (!closure?.id) return;

      const reason = window.prompt(
        "Enter the reason for reversing this financial year closure:",
      );

      if (reason === null) return;

      if (reason.trim().length < 5) {
        this.error = "The reversal reason must contain at least 5 characters.";
        return;
      }

      const confirmed = window.confirm(
        "Reverse the entire closure?\n\n" +
          "This will reverse remaining member profits and profit withdrawals, remove closure-generated opening balances, and reactivate the previous financial year.",
      );

      if (!confirmed) return;

      this.rollingBackClosure = true;
      this.clearMessages();

      try {
        const res = await http.post(
          `/admin/financial-year-closures/${closure.id}/rollback`,
          { reason: reason.trim() },
        );

        this.currentClosure = res.data?.data || null;
        this.previewData = this.closureToPreviewData(this.currentClosure);

        this.success =
          res.data?.message || "Financial year closure reversed successfully.";

        await Promise.all([
          this.loadClosures(this.closureMeta.current_page || 1),
          this.loadFinancialYears(),
        ]);
      } catch (e) {
        this.error = this.apiError(
          e,
          "Failed to reverse the financial year closure.",
        );
      } finally {
        this.rollingBackClosure = false;
      }
    },

    async rollbackClosureMember(row) {
      if (!this.currentClosure?.id || !row?.id) return;

      const reason = window.prompt(
        `Enter the reversal reason for ${row.member_name || "this member"}:`,
      );

      if (reason === null) return;

      if (reason.trim().length < 5) {
        this.error = "The reversal reason must contain at least 5 characters.";
        return;
      }

      const confirmed = window.confirm(
        "Reverse this member's closure result?\n\n" +
          "The system will create reversal transactions and remove the opening balance generated by this closure.",
      );

      if (!confirmed) return;

      this.rollingBackMemberId = row.id;
      this.clearMessages();

      try {
        const res = await http.post(
          `/admin/financial-year-closures/${this.currentClosure.id}/members/${row.id}/rollback`,
          { reason: reason.trim() },
        );

        this.currentClosure = res.data?.data || null;
        this.previewData = this.closureToPreviewData(this.currentClosure);

        this.success =
          res.data?.message || "Member closure reversed successfully.";

        await this.loadClosures(this.closureMeta.current_page || 1);
      } catch (e) {
        this.error = this.apiError(e, "Failed to reverse the member closure.");
      } finally {
        this.rollingBackMemberId = null;
      }
    },

    apiError(error, fallback) {
      const response = error?.response?.data;

      if (response?.message) {
        const validationErrors = response?.errors
          ? Object.values(response.errors).flat().filter(Boolean)
          : [];

        return validationErrors.length
          ? `${response.message} ${validationErrors.join(" ")}`
          : response.message;
      }

      return fallback;
    },
  },

  mounted() {
    this.refreshAll();
  },
};
</script>

<style scoped>
.mini-stat,
.loan-stat,
.detail-box {
  border: 1px solid #e5e7eb;
  background: #f8fafc;
  border-radius: 12px;
  padding: 12px;
}

.mini-stat {
  min-height: 78px;
}

.mini-label {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 4px;
}

.mini-value {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
  overflow-wrap: anywhere;
}

.profit-option {
  display: flex;
  gap: 10px;
  height: 100%;
  padding: 14px;
  border: 1px solid #dee2e6;
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.profit-option:hover {
  background: #f8f9fa;
}

.profit-option.selected {
  border-color: var(--bs-primary);
  background: rgba(var(--bs-primary-rgb), 0.06);
}

.detail-box {
  display: flex;
  flex-direction: column;
  min-height: 76px;
}

.detail-box span {
  color: #64748b;
  font-size: 12px;
  margin-bottom: 5px;
}

.component-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 0;
}

.member-search {
  width: min(100%, 320px);
}

.tiny {
  font-size: 11px;
}

.table td,
.table th {
  vertical-align: middle;
}

.container-fluid,
.card,
.card-body,
.row,
[class*="col-"] {
  min-width: 0;
  max-width: 100%;
}

.member-list {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  overflow: hidden;
}

.member-row {
  display: grid;
  grid-template-columns:
    minmax(0, 1.25fr)
    minmax(0, 1fr)
    minmax(0, 1fr)
    minmax(0, 1.15fr)
    minmax(0, 0.85fr)
    minmax(0, 0.95fr);
  gap: 12px;
  align-items: center;
  width: 100%;
  min-width: 0;
  padding: 11px 12px;
  border-bottom: 1px solid #e5e7eb;
}

.member-row:last-child {
  border-bottom: 0;
}

.member-row:hover {
  background: #f8fafc;
}

.member-identity,
.member-metric,
.member-closing {
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.member-metric,
.member-closing {
  text-align: right;
}

.member-metric strong,
.member-closing strong,
.profit-choice-cell .form-select {
  min-width: 150px;
}

.member-metric small,
.member-closing small {
  display: block;
  max-width: 100%;
  overflow-wrap: anywhere;
}

.member-metric small,
.member-closing small {
  color: #64748b;
  font-size: 11px;
  line-height: 1.35;
}

.metric-label {
  display: none;
  color: #64748b;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}

.member-total {
  background: #f8fafc;
}

.table-responsive {
  max-width: 100%;
}

@media (max-width: 991.98px) {
  .member-row {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  }
}

@media (max-width: 767.98px) {
  .mini-value {
    font-size: 14px;
  }

  .member-row {
    display: block;
    padding: 14px;
  }

  .member-identity {
    margin-bottom: 10px;
  }

  .member-metric,
  .member-closing {
    display: grid;
    grid-template-columns: 82px minmax(0, 1fr);
    gap: 4px 10px;
    text-align: left;
    padding: 6px 0;
    border-top: 1px dashed #e5e7eb;
  }

  .metric-label {
    display: block;
    grid-row: 1 / span 2;
  }

  .member-metric strong,
  .member-closing strong,
  .member-metric small,
  .member-closing small {
    grid-column: 2;
  }

  .history-table .history-profit-basis,
  .history-table .history-profit,
  .history-table .history-posted {
    display: none;
  }
}
</style>
