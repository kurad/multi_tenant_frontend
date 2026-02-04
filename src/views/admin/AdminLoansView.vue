<template>
  <div>
    <!-- Header -->
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">Admin Loans</h3>
        <div class="text-muted small">
          Disburse loans, record repayments (auto-split), create top-ups (new
          loan), and monitor overdue accounts.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Showing <strong class="ms-1">{{ meta.from || 0 }}</strong
            >–<strong>{{ meta.to || 0 }}</strong> of
            <strong>{{ meta.total || 0 }}</strong>
          </span>

          <span v-if="loadingAny" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>

          <span
            v-if="insightsLoading"
            class="badge text-bg-light border"
            title="Loading insights"
          >
            <span class="spinner-border spinner-border-sm me-1"></span>Insights…
          </span>
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2 align-items-end">
        <button
          class="btn btn-outline-secondary btn-sm"
          style="height: 31px; margin-top: 22px"
          @click="refreshAll()"
          :disabled="loadingLoans || insightsLoading"
        >
          <i class="bi bi-arrow-repeat me-1"></i
          >{{ loadingLoans || insightsLoading ? "Loading..." : "Refresh" }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger d-flex align-items-start gap-2">
      <i class="bi bi-exclamation-triangle mt-1"></i>
      <div>{{ error }}</div>
    </div>

    <!-- ✅ INSIGHTS KPI CARDS (from /loans/insights) -->
    <div class="row g-3 mb-3">
      <!-- Disbursed total -->
      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Principal disbursed</div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(insights?.totals?.principal_disbursed || 0) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="text-muted small mt-2">
                  Across all matching loans
                </div>
              </div>
              <div class="kpi-icon bg-light text-success">
                <i class="bi bi-cash-coin"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Interest total -->
      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Interest computed</div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(insights?.totals?.interest_computed || 0) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="text-muted small mt-2">
                  Expected interest across all matching loans
                </div>
              </div>
              <div class="kpi-icon bg-light text-warning">
                <i class="bi bi-percent"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Outstanding -->
      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Outstanding Loans</div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(insights?.totals?.outstanding_active || 0) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="text-muted small mt-2">Total outstanding loans</div>
              </div>
              <div class="kpi-icon bg-light text-primary">
                <i class="bi bi-bank"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Average installment -->
      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">
                  Avg installment (installment loans)
                </div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(insights?.averages?.avg_installment || 0) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="text-muted small mt-2">
                  Monthly installment average
                </div>
              </div>
              <div class="kpi-icon bg-light text-info">
                <i class="bi bi-calendar2-week"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Overdue + Due Soon -->
      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Risk signals (active loans)</div>
                <div class="d-flex flex-wrap gap-2 mt-2">
                  <span class="badge text-bg-danger">
                    Overdue: {{ insights?.counts?.overdue || 0 }}
                  </span>
                  <span class="badge text-bg-warning">
                    Due soon: {{ insights?.counts?.due_soon || 0 }}
                  </span>
                </div>
                <div class="text-muted small mt-2">Due soon = next 7 days</div>
              </div>
              <div class="kpi-icon bg-light text-danger">
                <i class="bi bi-exclamation-triangle"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Completion / Default rate -->
      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Outcome rates</div>

                <div class="mt-2">
                  <div class="d-flex justify-content-between small">
                    <span class="text-muted">Completion rate: </span>
                    <span class="fw-semibold"> {{ completionRatePct }}%</span>
                  </div>
                  <div class="progress mt-1" style="height: 8px">
                    <div
                      class="progress-bar"
                      role="progressbar"
                      :style="{ width: completionRatePct + '%' }"
                      :aria-valuenow="completionRatePct"
                      aria-valuemin="0"
                      aria-valuemax="100"
                    ></div>
                  </div>
                </div>

                <div class="mt-2">
                  <div class="d-flex justify-content-between small">
                    <span class="text-muted">Default rate: </span>
                    <span class="fw-semibold text-danger"
                      > {{ defaultRatePct }}%</span
                    >
                  </div>
                  <div class="progress mt-1" style="height: 8px">
                    <div
                      class="progress-bar bg-danger"
                      role="progressbar"
                      :style="{ width: defaultRatePct + '%' }"
                      :aria-valuenow="defaultRatePct"
                      aria-valuemin="0"
                      aria-valuemax="100"
                    ></div>
                  </div>
                </div>
              </div>

              <div class="kpi-icon bg-light text-secondary">
                <i class="bi bi-graph-up"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">Member</label>
            <select
              v-model="filters.user_id"
              class="form-select form-select-sm"
              @change="onMemberFilterChanged"
            >
              <option value="">All members</option>
              <option v-for="m in members" :key="m.id" :value="m.id">
                {{ m.name }} — {{ m.phone || m.email || "#" + m.id }}
              </option>
            </select>
            <div class="form-text" v-if="Number(filters.user_id)">
              Tip: You can disburse from this selected member.
            </div>
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select form-select-sm">
              <option value="">All</option>
              <option value="pending">pending</option>
              <option value="approved">approved</option>
              <option value="active">active</option>
              <option value="completed">completed</option>
              <option value="defaulted">defaulted</option>
            </select>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Search</label>
            <input
              v-model="filters.q"
              type="text"
              class="form-control form-control-sm"
              placeholder="Name, phone, email, loan id…"
              @keyup.enter="applyFilters"
            />
          </div>

          <div class="col-md-1">
            <label class="form-label small text-muted mb-1">Per page</label>
            <select
              v-model.number="filters.per_page"
              class="form-select form-select-sm"
              @change="applyFilters"
            >
              <option :value="10">10</option>
              <option :value="15">15</option>
              <option :value="25">25</option>
              <option :value="50">50</option>
            </select>
          </div>

          <div class="col-md-2 d-flex gap-2">
            <button
              class="btn btn-outline-primary btn-sm w-100"
              @click="applyFilters"
              :disabled="loadingLoans || insightsLoading"
            >
              <i class="bi bi-funnel me-1"></i>Apply
            </button>
            <button
              class="btn btn-outline-secondary btn-sm"
              @click="resetFilters"
              :disabled="loadingLoans || insightsLoading"
            >
              <i class="bi bi-x-circle me-1"></i>Reset
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Member Quick Card -->
    <div class="card shadow-sm border-0 mb-3" v-if="selectedMember">
      <div
        class="card-body d-flex flex-wrap justify-content-between align-items-center gap-3"
      >
        <div class="min-w-0">
          <div class="fw-semibold">{{ selectedMember.name }}</div>
          <div class="text-muted small">
            {{ selectedMember.phone || selectedMember.email || "" }}
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Selected member for disbursement
          </span>

          <button class="btn btn-primary btn-sm" @click="openDisburseDrawer">
            <i class="bi bi-plus-circle me-1"></i>Disburse to
            {{ selectedMember.name.split(" ")[0] || "member" }}
          </button>
        </div>
      </div>
    </div>

    <!-- Loans table -->
    <div class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        <div>
          <strong>Loans</strong>
          <div class="text-muted small">
            Repay (auto-split) or Top-Up (new loan)
          </div>
        </div>

        <div class="text-muted small">
          Page <strong>{{ meta.current_page || 1 }}</strong> /
          <strong>{{ meta.last_page || 1 }}</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive table-wrap">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light sticky-top">
              <tr>
                <th style="width: 8%">ID</th>
                <th style="width: 26%">Member</th>
                <th class="text-end" style="width: 12%">Principal</th>
                <th class="text-end" style="width: 14%">Outstanding</th>
                <th style="width: 14%">Due</th>
                <th style="width: 12%">Status</th>
                <th class="text-end" style="width: 14%">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="l in visibleLoans" :key="l.id">
                <td class="fw-semibold">#{{ l.id }}</td>

                <td>
                  <div class="fw-semibold">{{ l.user?.name || "—" }}</div>
                  <div class="small text-muted">
                    {{ l.user?.phone || l.user?.email || "" }}
                  </div>

                  <div class="small text-muted" v-if="l.repayment_mode">
                    Mode:
                    <span class="fw-semibold">{{ l.repayment_mode }}</span>
                    <span
                      v-if="
                        l.repayment_mode === 'installment' &&
                        Number(l.monthly_installment || 0) > 0
                      "
                    >
                      • Installment:
                      <span class="fw-semibold">{{
                        fmt(l.monthly_installment)
                      }}</span>
                    </span>
                  </div>
                </td>

                <td class="text-end fw-semibold">{{ fmt(l.principal) }}</td>

                <td class="text-end">
                  <div class="fw-semibold">{{ fmt(outstandingOf(l)) }}</div>
                  <div class="small text-muted">
                    Total payable: {{ fmt(l.total_payable) }}
                  </div>
                </td>

                <td>
                  <div class="fw-semibold">
                    {{ niceDate(l.due_date) || "—" }}
                  </div>
                  <div
                    class="small"
                    :class="isOverdue(l) ? 'text-danger' : 'text-muted'"
                  >
                    <span v-if="isOverdue(l)">Overdue</span>
                    <span v-else>On track</span>
                  </div>
                </td>

                <td>
                  <span class="badge pill" :class="statusBadge(l.status)">{{
                    l.status
                  }}</span>
                </td>

                <td class="text-end">
                  <div class="d-inline-flex gap-2">
                    <button
                      class="btn btn-outline-primary btn-sm"
                      @click="openRepay(l)"
                      :disabled="l.status !== 'active'"
                      title="Record repayment"
                    >
                      <i class="bi bi-box-arrow-in-down-left me-1"></i>Repay
                    </button>

                    <button
                      class="btn btn-outline-success btn-sm"
                      @click="openTopUp(l)"
                      :disabled="
                        l.status !== 'active' ||
                        (l.repayment_mode || 'once') !== 'installment'
                      "
                      title="Top-up (creates a new loan)"
                    >
                      <i class="bi bi-plus-square me-1"></i>Top up
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="loadingLoans">
                <td colspan="7" class="text-center text-muted py-4">
                  <span class="spinner-border spinner-border-sm me-2"></span
                  >Loading loans…
                </td>
              </tr>

              <tr v-if="!loadingLoans && visibleLoans.length === 0">
                <td colspan="7" class="text-center text-muted py-4">
                  No loans found
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div
        class="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        <div class="small text-muted">
          Tip: Overpayments during repayment are automatically recorded as
          contributions.
        </div>

        <div class="d-flex gap-2 align-items-center">
          <button
            class="btn btn-outline-secondary btn-sm"
            @click="goPage(meta.current_page - 1)"
            :disabled="!meta.prev_page_url || loadingLoans"
          >
            <i class="bi bi-chevron-left"></i>
          </button>
          <span class="small text-muted">
            Page <strong>{{ meta.current_page || 1 }}</strong> /
            <strong>{{ meta.last_page || 1 }}</strong>
          </span>
          <button
            class="btn btn-outline-secondary btn-sm"
            @click="goPage(meta.current_page + 1)"
            :disabled="!meta.next_page_url || loadingLoans"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- ✅ Disburse Offcanvas Drawer -->
    <div
      class="offcanvas offcanvas-end"
      tabindex="-1"
      id="disburseDrawer"
      aria-labelledby="disburseDrawerLabel"
    >
      <div class="offcanvas-header">
        <div>
          <h5 class="offcanvas-title" id="disburseDrawerLabel">
            Disburse Loan
          </h5>
          <div class="text-muted small">Step {{ disburseStep }} of 2</div>
        </div>
        <button
          type="button"
          class="btn-close"
          data-bs-dismiss="offcanvas"
        ></button>
      </div>

      <div class="offcanvas-body">
        <!-- Step indicator -->
        <div class="d-flex align-items-center gap-2 mb-3">
          <span
            class="badge pill"
            :class="
              disburseStep === 1 ? 'text-bg-primary' : 'text-bg-light border'
            "
            >1</span
          >
          <div class="small fw-semibold">Details</div>
          <div class="flex-grow-1 border-top"></div>
          <span
            class="badge pill"
            :class="
              disburseStep === 2 ? 'text-bg-primary' : 'text-bg-light border'
            "
            >2</span
          >
          <div class="small fw-semibold">Review</div>
        </div>

        <div v-if="drawerError" class="alert alert-danger py-2">
          {{ drawerError }}
        </div>

        <!-- Step 1 -->
        <div v-show="disburseStep === 1">
          <div class="mb-3">
            <label class="form-label small text-muted mb-1"
              >Member (from filter)</label
            >
            <div class="border rounded-3 p-2 bg-light">
              <div class="fw-semibold">
                {{ selectedMember?.name || "Select a member in filters" }}
              </div>
              <div class="small text-muted">
                {{ selectedMember?.phone || selectedMember?.email || "" }}
              </div>
            </div>
            <div class="form-text" v-if="!Number(filters.user_id)">
              Please select a member in the filters first.
            </div>
          </div>

          <div class="row g-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Principal (RWF)</label
              >
              <input
                v-model.number="disburseForm.principal"
                type="number"
                min="0"
                class="form-control form-control-sm"
              />
            </div>
            <div class="col-6">
              <label class="form-label small text-muted mb-1">Due date</label>
              <input
                v-model="disburseForm.due_date"
                type="date"
                class="form-control form-control-sm"
              />
            </div>
          </div>
          <div class="row g-2 mt-2">
            <div class="col-4">
              <label class="form-label small text-muted mb-1"
                >Interest rate (%)</label
              >
              <input
                v-model.number="disburseForm.interest_rate"
                type="number"
                min="0"
                step="0.01"
                class="form-control form-control-sm"
                placeholder="e.g. 10"
              />
            </div>

            <div class="col-4">
              <label class="form-label small text-muted mb-1"
                >Interest basis</label
              >
              <select
                v-model="disburseForm.interest_basis"
                class="form-select form-select-sm"
              >
                <option value="per_year">Per year</option>
                <option value="per_month">Per month</option>
                <option value="per_term">Per term</option>
              </select>
            </div>

            <div class="col-4">
              <label class="form-label small text-muted mb-1"
                >Term months</label
              >
              <input
                v-model.number="disburseForm.interest_term_months"
                type="number"
                min="1"
                class="form-control form-control-sm"
                :disabled="disburseForm.interest_basis !== 'per_term'"
              />
            </div>
          </div>

          <div class="mt-2">
            <label class="form-label small text-muted mb-1"
              >Rate notes (optional)</label
            >
            <textarea
              v-model="disburseForm.rate_notes"
              class="form-control form-control-sm"
              rows="2"
              placeholder="Why this rate? (optional)"
            ></textarea>
          </div>

          <div class="row g-2 mt-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Repayment mode</label
              >
              <select
                v-model="disburseForm.repayment_mode"
                class="form-select form-select-sm"
              >
                <option value="once">Once</option>
                <option value="installment">Installments</option>
              </select>
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Installments (months)</label
              >
              <input
                v-model.number="disburseForm.duration_months"
                type="number"
                min="1"
                class="form-control form-control-sm"
                :disabled="disburseForm.repayment_mode !== 'installment'"
              />
            </div>
          </div>
          <div class="mt-3 d-flex gap-2">
            <button
              class="btn btn-outline-primary btn-sm"
              @click="checkEligibility"
              :disabled="eligibilityLoading || !canCheckEligibility"
            >
              <span
                v-if="eligibilityLoading"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              <i v-else class="bi bi-shield-check me-1"></i>Check eligibility
            </button>

            <button
              class="btn btn-outline-secondary btn-sm"
              @click="resetDisburseDraft"
              :disabled="eligibilityLoading"
            >
              <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
            </button>
          </div>

          <div class="small text-muted mt-3">
            Eligibility will be shown only after clicking
            <strong>Check eligibility</strong>.
          </div>
        </div>

        <!-- Step 2 -->
        <!-- Step 2 -->
        <div v-show="disburseStep === 2">
          <div v-if="!disbursePreview" class="text-muted small">
            No eligibility result yet. Go back and click “Check eligibility”.
          </div>

          <div v-else class="border rounded-3 p-2 bg-light small">
            <div class="d-flex justify-content-between align-items-center">
              <div class="fw-semibold">Eligibility Result</div>
              <span
                class="badge"
                :class="
                  disbursePreview.allowed ? 'text-bg-success' : 'text-bg-danger'
                "
              >
                {{ disbursePreview.allowed ? "Eligible" : "Not eligible" }}
              </span>
            </div>

            <div
              class="mt-1"
              :class="disbursePreview.allowed ? 'text-muted' : 'text-danger'"
            >
              <span v-if="disbursePreview.allowed"
                >Member can receive this loan.</span
              >
              <span v-else>{{
                disbursePreview.reason || "Not eligible."
              }}</span>
            </div>

            <!-- ✅ Eligibility numbers -->
            <div class="row g-2 mt-2">
              <div class="col-6">
                <div class="text-muted">Savings base</div>
                <div class="fw-semibold">
                  {{
                    fmt(disbursePreview.data?.eligibility?.savings_base || 0)
                  }}
                  RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Max allowed</div>
                <div class="fw-semibold">
                  {{ fmt(disbursePreview.data?.eligibility?.max_allowed || 0) }}
                  RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Requested principal</div>
                <div class="fw-semibold">
                  {{
                    fmt(
                      disbursePreview.data?.eligibility?.requested_principal ||
                        0,
                    )
                  }}
                  RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Shortfall</div>
                <div
                  class="fw-semibold"
                  :class="requiresGuarantor ? 'text-danger' : ''"
                >
                  {{ fmt(disbursePreview.data?.eligibility?.shortfall || 0) }}
                  RWF
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Months contributed</div>
                <div class="fw-semibold">
                  {{
                    disbursePreview.data?.eligibility?.months_contributed || 0
                  }}
                </div>
              </div>

              <div class="col-6">
                <div class="text-muted">Has active loan</div>
                <div class="fw-semibold">
                  {{
                    disbursePreview.data?.eligibility?.has_active_loan
                      ? "Yes"
                      : "No"
                  }}
                </div>
              </div>
            </div>

            <!-- ✅ Loan pricing (interest + total payable) -->
            <div class="border rounded-3 p-2 bg-white mt-3">
              <div class="fw-semibold">Pricing Summary</div>

              <div class="row g-2 mt-1">
                <div class="col-6">
                  <div class="text-muted">Calculated interest</div>
                  <div class="fw-semibold">
                    {{ fmt(disbursePreview.data?.pricing?.interest || 0) }} RWF
                  </div>
                </div>

                <div class="col-6">
                  <div class="text-muted">Total payable</div>
                  <div class="fw-semibold">
                    {{ fmt(disbursePreview.data?.pricing?.total_payable || 0) }}
                    RWF
                  </div>
                </div>

                <div class="col-6">
                  <div class="text-muted">Repayment mode</div>
                  <div class="fw-semibold">{{ effectiveRepaymentMode }}</div>
                </div>

                <div class="col-6">
                  <div class="text-muted">Duration</div>
                  <div class="fw-semibold">
                    {{ effectiveDurationMonths }} month(s)
                  </div>
                </div>
                <div class="col-12" v-if="effectiveMonthlyInstallment > 0">
                  <div class="text-muted">Monthly installment</div>
                  <div class="fw-semibold">
                    {{
                      fmt(
                        disbursePreview.data?.pricing?.monthly_installment ||
                          effectiveMonthlyInstallment,
                      )
                    }}
                    RWF
                  </div>
                </div>
              </div>
            </div>

            <!-- ✅ Guarantors -->
            <div class="mt-3" v-if="requiresGuarantor">
              <div class="fw-semibold">Guarantors</div>
              <div class="text-muted">
                Shortfall must be covered by guarantor pledge(s).
              </div>

              <div class="mt-2 d-flex flex-column gap-2">
                <div
                  class="row g-2 align-items-end"
                  v-for="(g, idx) in guarantors"
                  :key="idx"
                >
                  <div class="col-7">
                    <label class="form-label small text-muted mb-1"
                      >Guarantor</label
                    >
                    <select
                      v-model="g.user_id"
                      class="form-select form-select-sm"
                    >
                      <option value="">Select guarantor…</option>
                      <option
                        v-for="m in guarantorOptions"
                        :key="m.id"
                        :value="m.id"
                      >
                        {{ m.name }} — {{ m.phone || m.email || "#" + m.id }}
                      </option>
                    </select>
                  </div>

                  <div class="col-4">
                    <label class="form-label small text-muted mb-1"
                      >Pledge amount</label
                    >
                    <input
                      v-model.number="g.amount"
                      type="number"
                      min="0"
                      class="form-control form-control-sm"
                    />
                  </div>

                  <div class="col-1 text-end">
                    <button
                      class="btn btn-outline-danger btn-sm"
                      @click="removeGuarantor(idx)"
                      :disabled="guarantors.length <= 1"
                    >
                      <i class="bi bi-trash"></i>
                    </button>
                  </div>
                </div>

                <div class="d-flex justify-content-between align-items-center">
                  <button
                    class="btn btn-outline-secondary btn-sm"
                    @click="addGuarantor"
                  >
                    <i class="bi bi-plus-lg me-1"></i>Add
                  </button>

                  <div class="small">
                    Pledged:
                    <strong>{{ fmt(guarantorPledgedTotal) }}</strong> RWF •
                    Need:
                    <strong>{{
                      fmt(disbursePreview.data?.eligibility?.shortfall || 0)
                    }}</strong>
                    RWF
                  </div>
                </div>

                <div
                  v-if="
                    guarantorPledgedTotal <
                    Number(disbursePreview.data?.eligibility?.shortfall || 0)
                  "
                  class="text-danger small"
                >
                  Not enough pledged to cover shortfall.
                </div>
              </div>
            </div>
          </div>

          <div class="mt-3 d-flex flex-wrap gap-2">
            <button
              class="btn btn-outline-secondary btn-sm"
              @click="disburseStep = 1"
              :disabled="disbursing"
            >
              <i class="bi bi-chevron-left me-1"></i>Back
            </button>

            <button
              v-if="disbursePreview?.allowed"
              class="btn btn-primary btn-sm ms-auto"
              @click="submitDisburse"
              :disabled="disbursing || !canSubmitDisburse"
            >
              <span
                v-if="disbursing"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              <i v-else class="bi bi-check2-circle me-1"></i>Disburse loan
            </button>

            <div
              v-else
              class="small text-danger ms-auto d-flex align-items-center"
            >
              <i class="bi bi-x-circle me-1"></i>Cannot disburse: not eligible
            </div>
          </div>
        </div>
      </div>

      <div class="offcanvas-footer border-top p-3 bg-white">
        <div class="small text-muted">
          Interest rate, limits and rules are computed from system rules.
        </div>
      </div>
    </div>

    <!-- Repay Modal -->
    <div class="modal fade" id="repayModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content modal-rounded">
          <div class="modal-header">
            <h5 class="modal-title">Record Repayment</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body" v-if="repayLoan">
            <div v-if="repayError" class="alert alert-danger py-2">
              {{ repayError }}
            </div>
            <div v-if="repaySuccess" class="alert alert-success py-2">
              {{ repaySuccess }}
            </div>

            <div class="mb-2">
              <div class="fw-semibold">
                Loan #{{ repayLoan.id }} — {{ repayLoan.user?.name }}
              </div>

              <div v-if="repayLoadingPreview" class="small text-muted mt-1">
                <span class="spinner-border spinner-border-sm me-2"></span
                >Loading preview…
              </div>

              <div v-else-if="repayPreview" class="small text-muted mt-1">
                <div>
                  Principal:
                  <strong>{{ fmt(repayPreview.loan.principal) }}</strong> •
                  Total payable:
                  <strong>{{ fmt(repayPreview.loan.total_payable) }}</strong>
                </div>

                <div class="mt-1">
                  Outstanding:
                  <strong class="text-dark">{{
                    fmt(repayPreview.outstanding.total)
                  }}</strong>
                  RWF
                  <span class="text-muted">
                    (P: {{ fmt(repayPreview.outstanding.principal) }}, I:
                    {{ fmt(repayPreview.outstanding.interest) }})
                  </span>
                </div>

                <div class="mt-2 p-2 rounded-3 bg-light border">
                  <div
                    class="d-flex justify-content-between align-items-center"
                  >
                    <div class="fw-semibold">
                      {{
                        repayPreview.loan.repayment_mode === "installment"
                          ? "Next installment"
                          : "Due date"
                      }}
                    </div>

                    <span class="badge text-bg-light border">
                      Due:
                      <strong class="ms-1">{{
                        repayPreview.display_due_date || "—"
                      }}</strong>
                    </span>
                  </div>

                  <div v-if="repayPreview.next_installment" class="mt-2">
                    <div class="d-flex justify-content-between">
                      <div class="text-muted">
                        Installment #{{
                          repayPreview.next_installment.installment_no
                        }}
                      </div>
                      <div class="fw-semibold">
                        {{ fmt(repayPreview.next_installment.amount_due) }} RWF
                      </div>
                    </div>

                    <div class="d-flex justify-content-between mt-1">
                      <div class="text-muted">Paid so far</div>
                      <div class="fw-semibold">
                        {{ fmt(repayPreview.next_installment.paid_amount) }} RWF
                      </div>
                    </div>

                    <div class="d-flex justify-content-between mt-1">
                      <div class="text-muted">
                        Remaining for this installment
                      </div>
                      <div class="fw-semibold text-danger">
                        {{ fmt(repayPreview.next_installment.remaining) }} RWF
                      </div>
                    </div>
                  </div>

                  <div v-else class="mt-2 text-muted">
                    This loan is not in installment mode (or no unpaid
                    installments found).
                  </div>
                </div>
              </div>

              <div v-else class="small text-muted mt-1">
                Principal: <strong>{{ fmt(repayLoan.principal) }}</strong> •
                Total payable:
                <strong>{{ fmt(repayLoan.total_payable) }}</strong> • Due:
                <strong>{{ niceDate(repayLoan.due_date) || "—" }}</strong>
              </div>
            </div>

            <div class="row g-2">
              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Amount (RWF)</label
                >
                <input
                  v-model.number="repayForm.amount"
                  type="number"
                  min="0"
                  class="form-control form-control-sm"
                />
              </div>
              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Paid date</label
                >
                <input
                  v-model="repayForm.paid_date"
                  type="date"
                  class="form-control form-control-sm"
                  :max="toYmd(new Date())"
                />
              </div>
            </div>

            <div v-if="repayResult" class="mt-3 small">
              <div class="border rounded-3 p-2 bg-light">
                <div class="fw-semibold">Result</div>
                <div class="text-muted">{{ repayResult.message }}</div>

                <div class="mt-2" v-if="repayResult.repayment">
                  <div>
                    Repayment recorded:
                    <strong>{{ fmt(repayResult.repayment.amount) }}</strong> RWF
                  </div>
                  <div class="text-muted">
                    Interest:
                    <strong>{{
                      fmt(repayResult.repayment.interest_component)
                    }}</strong>
                    • Principal:
                    <strong>{{
                      fmt(repayResult.repayment.principal_component)
                    }}</strong>
                  </div>
                </div>

                <div class="mt-2" v-if="repayResult.extra_contribution">
                  <div class="text-success fw-semibold">
                    Extra saved as contribution:
                    {{ fmt(repayResult.extra_contribution.amount) }} RWF
                  </div>
                </div>

                <div class="mt-2">
                  New outstanding:
                  <strong>{{
                    fmt(repayResult.loan?.outstanding_balance || 0)
                  }}</strong>
                  RWF
                </div>
              </div>
            </div>

            <div class="small text-muted mt-3">
              Note: If repayment exceeds outstanding, extra is saved as
              contribution automatically.
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary btn-sm"
              data-bs-dismiss="modal"
              :disabled="repaying"
            >
              Close
            </button>
            <button
              class="btn btn-primary btn-sm"
              @click="submitRepay"
              :disabled="repaying || !repayLoan"
            >
              <span
                v-if="repaying"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              Save Repayment
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Top-Up Modal -->
    <div class="modal fade" id="topUpModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content modal-rounded">
          <div class="modal-header">
            <h5 class="modal-title">Top-Up Loan (New Loan)</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body" v-if="topUpLoan">
            <div v-if="topUpError" class="alert alert-danger py-2">
              {{ topUpError }}
            </div>
            <div v-if="topUpSuccess" class="alert alert-success py-2">
              {{ topUpSuccess }}
            </div>

            <div class="mb-2">
              <div class="fw-semibold">
                Base Loan #{{ topUpLoan.id }} — {{ topUpLoan.user?.name }}
              </div>
              <div class="small text-muted">
                Outstanding:
                <strong>{{ fmt(outstandingOf(topUpLoan)) }}</strong> • Due:
                <strong>{{ niceDate(topUpLoan.due_date) || "—" }}</strong>
              </div>
            </div>

            <div
              v-if="topUpPreview"
              class="border rounded-3 p-2 bg-light small"
            >
              <div class="fw-semibold">Eligibility Preview</div>

              <div class="text-muted mt-1" v-if="topUpPreview.allowed">
                Eligible for top-up.
              </div>
              <div class="text-danger mt-1" v-else>
                Not eligible: {{ topUpPreview.reason || "—" }}
              </div>

              <div class="row g-2 mt-2">
                <div class="col-6">
                  <div class="text-muted">Installments paid</div>
                  <div class="fw-semibold">
                    {{
                      Number(topUpPreview?.data?.loan?.installments_paid || 0)
                    }}
                    /
                    {{
                      Number(
                        topUpPreview?.data?.rules
                          ?.min_installments_before_top_up || 0,
                      )
                    }}
                  </div>
                </div>
                <div class="col-6">
                  <div class="text-muted">Headroom (max top-up)</div>
                  <div class="fw-semibold">
                    {{ fmt(topUpPreview?.data?.eligibility?.headroom || 0) }}
                    RWF
                  </div>
                </div>
              </div>
            </div>

            <div class="row g-2 mt-3">
              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Top-up amount (RWF)</label
                >
                <input
                  v-model.number="topUpForm.amount"
                  type="number"
                  min="0"
                  class="form-control form-control-sm"
                  :max="
                    Number(topUpPreview?.data?.eligibility?.headroom || 0) ||
                    null
                  "
                />
                <div class="small text-muted mt-1" v-if="topUpPreview">
                  Max:
                  <strong>{{
                    fmt(topUpPreview?.data?.eligibility?.headroom || 0)
                  }}</strong>
                  RWF
                </div>
              </div>

              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >New loan due date</label
                >
                <input
                  v-model="topUpForm.due_date"
                  type="date"
                  class="form-control form-control-sm"
                />
              </div>
            </div>

            <div class="small text-muted mt-3">
              Top-up creates a <strong>new loan</strong> and is limited by
              contribution-based headroom.
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary btn-sm"
              data-bs-dismiss="modal"
              :disabled="topUpping"
            >
              Close
            </button>
            <button
              class="btn btn-success btn-sm"
              @click="submitTopUp"
              :disabled="topUpping || !topUpLoan || !topUpPreview?.allowed"
            >
              <span
                v-if="topUpping"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              Create Top-Up Loan
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getUser } from "@/services/auth";
import { memberService } from "@/services/memberService";
import { loanService } from "@/services/loanService";
import { formatService } from "@/services/formatService";
import { uiService } from "@/services/uiService";

export default {
  data() {
    const today = new Date();

    return {
      me: getUser(),
      error: "",

      members: [],
      loadingMembers: false,

      loans: [],
      meta: {
        current_page: 1,
        last_page: 1,
        total: 0,
        from: 0,
        to: 0,
        next_page_url: null,
        prev_page_url: null,
      },
      loadingLoans: false,

      insightsLoading: false,
      insights: null,

      filters: {
        user_id: "",
        status: "",
        q: "",
        per_page: 15,
        page: 1,
      },

      // Disburse
      disburseStep: 1,
      drawerError: "",
      eligibilityLoading: false,
      disbursePreview: null,
      disbursing: false,
      guarantors: [{ user_id: "", amount: "" }],

      disburseForm: {
        principal: "",
        due_date: formatService.ymd(today),
        repayment_mode: "once",
        duration_months: 1,
      },

      // Repay
      repayLoan: null,
      repaying: false,
      repayError: "",
      repaySuccess: "",
      repayResult: null,
      repayForm: {
        amount: "",
        paid_date: formatService.ymd(today),
      },
      repayPreview: null,
      repayLoadingPreview: false,

      // Top-up
      topUpLoan: null,
      topUpPreview: null,
      topUpping: false,
      topUpLoadingPreview: false,
      topUpError: "",
      topUpSuccess: "",
      interest_rate: "", // number
      interest_basis: "per_year", // per_month | per_year | per_term
      interest_term_months: 3, // required if per_term
      rate_notes: "", // optional
      topUpForm: {
        amount: "",
        due_date: formatService.ymd(today),
        interest_rate: "",
        interest_basis: "per_year",
        interest_term_months: 3,
        rate_notes: "",
      },
    };
  },

  computed: {
    loadingAny() {
      return (
        this.loadingMembers ||
        this.loadingLoans ||
        this.insightsLoading ||
        this.disbursing ||
        this.repaying ||
        this.topUpping ||
        this.topUpLoadingPreview ||
        this.eligibilityLoading
      );
    },

    selectedMember() {
      const id = Number(this.filters.user_id || 0);
      if (!id) return null;
      return this.members.find((m) => Number(m.id) === id) || null;
    },

    visibleLoans() {
      return this.filteredByQ(this.loans);
    },

    guarantorOptions() {
      const borrowerId = Number(this.filters.user_id || 0);
      return this.members.filter((m) => Number(m.id) !== borrowerId);
    },

    guarantorPledgedTotal() {
      return this.guarantors.reduce(
        (sum, g) => sum + Number(g?.amount || 0),
        0,
      );
    },

    requiresGuarantor() {
      const shortfall = Number(
        this.disbursePreview?.data?.eligibility?.shortfall ?? 0,
      );
      return shortfall > 0;
    },

    canCheckEligibility() {
      if (!Number(this.filters.user_id || 0)) return false;
      if (Number(this.disburseForm.principal || 0) <= 0) return false;
      if (!this.disburseForm.due_date) return false;

      if (Number(this.disburseForm.interest_rate || 0) <= 0) return false;
      if (!this.disburseForm.interest_basis) return false;
      if (
        this.disburseForm.interest_basis === "per_term" &&
        Number(this.disburseForm.interest_term_months || 0) <= 0
      )
        return false;

      return true;
    },

    canSubmitDisburse() {
      if (this.disbursing) return false;
      if (!this.disbursePreview?.allowed) return false;
      if (!Number(this.filters.user_id || 0)) return false;
      if (Number(this.disburseForm.principal || 0) <= 0) return false;
      if (!this.disburseForm.due_date) return false;

      if (Number(this.disburseForm.interest_rate || 0) <= 0) return false;
      if (!this.disburseForm.interest_basis) return false;
      if (
        this.disburseForm.interest_basis === "per_term" &&
        Number(this.disburseForm.interest_term_months || 0) <= 0
      )
        return false;

      if (this.requiresGuarantor) {
        const need = Number(
          this.disbursePreview?.data?.eligibility?.shortfall || 0,
        );
        if (this.guarantorPledgedTotal < need) return false;
      }
      return true;
    },

    effectiveRepaymentMode() {
      return this.disburseForm.repayment_mode || "once";
    },

    effectiveDurationMonths() {
      if (this.effectiveRepaymentMode !== "installment") return 1;
      return Math.max(1, Number(this.disburseForm.duration_months || 1));
    },

    effectiveMonthlyInstallment() {
      if (this.effectiveRepaymentMode !== "installment") return 0;

      const principal = Number(this.disburseForm.principal || 0);
      const rate = Number(this.disburseForm.interest_rate || 0);
      const basis = this.disburseForm.interest_basis || "per_year";
      const durationMonths = this.effectiveDurationMonths;
      const termMonths = Number(this.disburseForm.interest_term_months || 1);

      if (principal <= 0 || rate <= 0 || durationMonths <= 0) return 0;

      // Compute interest same as backend computeInterest()
      let interest = 0;

      if (basis === "per_month") {
        interest = principal * (rate / 100) * durationMonths;
      } else if (basis === "per_year") {
        const monthlyRate = rate / 12;
        interest = principal * (monthlyRate / 100) * durationMonths;
      } else if (basis === "per_term") {
        const t = termMonths > 0 ? termMonths : 1;
        const terms = durationMonths / t; // proration policy
        interest = principal * (rate / 100) * terms;
      } else {
        const monthlyRate = rate / 12;
        interest = principal * (monthlyRate / 100) * durationMonths;
      }

      interest = Math.round(interest * 100) / 100;

      const total = principal + interest;
      return Math.round((total / durationMonths) * 100) / 100;
    },
    completionRatePct() {
      const n = Number(this.insights?.rates?.completion_rate_pct ?? 0);
      if (!Number.isFinite(n)) return 0;
      return Math.max(0, Math.min(100, Math.round(n)));
    },

    defaultRatePct() {
      const n = Number(this.insights?.rates?.default_rate_pct ?? 0);
      if (!Number.isFinite(n)) return 0;
      return Math.max(0, Math.min(100, Math.round(n)));
    },
  },

  methods: {
    // --- UI helpers (delegated) ---
    showModal(id) {
      uiService.showModal(id);
    },

    // --- formatting (delegated) ---
    fmt(n) {
      return formatService.money(n);
    },
    toYmd(d) {
      return formatService.ymd(d);
    },
    niceDate(dt) {
      return formatService.niceDate(dt);
    },
    statusBadge(status) {
      return formatService.statusBadge(status);
    },
    isOverdue(loan) {
      return formatService.isOverdue(loan);
    },

    outstandingOf(loan) {
      const o = Number(loan?.outstanding?.total ?? 0);
      if (o > 0) return o;
      return Number(loan?.total_payable ?? 0);
    },

    filteredByQ(list) {
      const q = String(this.filters.q || "")
        .trim()
        .toLowerCase();
      if (!q) return list;

      return list.filter((l) => {
        const parts = [
          l?.id,
          l?.status,
          l?.user?.name,
          l?.user?.phone,
          l?.user?.email,
        ]
          .filter(Boolean)
          .map((x) => String(x).toLowerCase());
        return parts.some((p) => p.includes(q));
      });
    },

    // --- data loaders (service-based) ---
    async loadMembers() {
      this.loadingMembers = true;
      try {
        this.members = await memberService.listForSelect(200);
      } catch {
        this.members = [];
      } finally {
        this.loadingMembers = false;
      }
    },

    async loadInsights() {
      this.insightsLoading = true;
      try {
        const params = {
          user_id: this.filters.user_id || undefined,
          status: this.filters.status || undefined,
        };
        this.insights = await loanService.insights(params);
      } catch {
        this.insights = null;
      } finally {
        this.insightsLoading = false;
      }
    },

    async loadLoans(page = null) {
      this.error = "";
      this.loadingLoans = true;

      try {
        if (page != null) this.filters.page = page;

        const params = {
          user_id: this.filters.user_id || undefined,
          status: this.filters.status || undefined,
          per_page: this.filters.per_page || 15,
          page: this.filters.page || 1,
        };

        const { meta, loans } = await loanService.list(params);
        this.meta = meta;
        this.loans = loans;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load loans.";
        this.loans = [];
      } finally {
        this.loadingLoans = false;
      }
    },

    async refreshAll(page = null) {
      await Promise.all([this.loadLoans(page), this.loadInsights()]);
    },

    async applyFilters() {
      this.filters.page = 1;
      await this.refreshAll(1);
    },

    async resetFilters() {
      this.filters = { user_id: "", status: "", q: "", per_page: 15, page: 1 };
      this.resetDisburseDraft();
      await this.refreshAll(1);
    },

    async goPage(p) {
      if (!p || p < 1) return;
      await this.loadLoans(p);
    },

    async onMemberFilterChanged() {
      this.resetDisburseDraft(true);
      this.filters.page = 1;
      await this.refreshAll(1);
    },

    // --- Disburse drawer ---
    openDisburseDrawer() {
      this.drawerError = "";
      if (!Number(this.filters.user_id || 0)) {
        this.drawerError = "Please select a member in filters first.";
        return;
      }

      this.disburseStep = 1;
      this.disbursePreview = null;
      this.eligibilityLoading = false;
      this.guarantors = [{ user_id: "", amount: "" }];

      uiService.showOffcanvas("disburseDrawer");
    },

    closeDisburseDrawer() {
      uiService.hideOffcanvas("disburseDrawer");
    },

    resetDisburseDraft(keepPrincipal = false) {
      this.drawerError = "";
      this.disburseStep = 1;
      this.disbursePreview = null;
      this.eligibilityLoading = false;
      this.guarantors = [{ user_id: "", amount: "" }];

      if (!keepPrincipal) this.disburseForm.principal = "";
      this.disburseForm.due_date = this.toYmd(new Date());
      this.disburseForm.repayment_mode = "once";
      this.disburseForm.duration_months = 1;
    },

    addGuarantor() {
      this.guarantors.push({ user_id: "", amount: "" });
    },
    removeGuarantor(idx) {
      if (this.guarantors.length <= 1) return;
      this.guarantors.splice(idx, 1);
    },

    async checkEligibility() {
      this.drawerError = "";
      this.disbursePreview = null;

      const userId = Number(this.filters.user_id || 0);
      const principal = Number(this.disburseForm.principal || 0);

      if (!userId)
        return (this.drawerError = "Select a member in filters first.");
      if (principal <= 0)
        return (this.drawerError = "Principal must be greater than 0.");

      this.eligibilityLoading = true;
      try {
        this.disbursePreview = await loanService.eligibility({
          user_id: userId,
          principal,
          interest_rate: Number(this.disburseForm.interest_rate || 0),
          interest_basis: this.disburseForm.interest_basis,
          interest_term_months:
            this.disburseForm.interest_basis === "per_term"
              ? Number(this.disburseForm.interest_term_months || 1)
              : null,
          repayment_mode: this.disburseForm.repayment_mode,
          duration_months:
            this.disburseForm.repayment_mode === "installment"
              ? Number(this.disburseForm.duration_months || 1)
              : null,
        });

        if (!this.guarantors?.length)
          this.guarantors = [{ user_id: "", amount: "" }];
        this.disburseStep = 2;
      } catch (e) {
        this.disbursePreview = {
          allowed: false,
          reason:
            e?.response?.data?.message || "Failed to load eligibility preview.",
          data: {},
        };
        this.disburseStep = 2;
      } finally {
        this.eligibilityLoading = false;
      }
    },

    async submitDisburse() {
      this.drawerError = "";
      if (!this.canSubmitDisburse) {
        this.drawerError =
          "Please fix the details (or member is not eligible).";
        return;
      }

      const userId = Number(this.filters.user_id || 0);

      this.disbursing = true;
      try {
        await loanService.disburse({
          user_id: userId,
          principal: Number(this.disburseForm.principal),
          due_date: this.disburseForm.due_date,
          repayment_mode: this.disburseForm.repayment_mode || "once",
          duration_months:
            this.disburseForm.repayment_mode === "installment"
              ? Number(this.disburseForm.duration_months || 1)
              : null,
          interest_rate: Number(this.disburseForm.interest_rate || 0),
          interest_basis: this.disburseForm.interest_basis,
          interest_term_months:
            this.disburseForm.interest_basis === "per_term"
              ? Number(this.disburseForm.interest_term_months || 1)
              : null,
          rate_notes: (this.disburseForm.rate_notes || "").trim() || null,

          guarantors: this.requiresGuarantor
            ? this.guarantors
                .filter((g) => Number(g.user_id) && Number(g.amount) > 0)
                .map((g) => ({
                  user_id: Number(g.user_id),
                  amount: Number(g.amount),
                }))
            : [],
        });

        this.closeDisburseDrawer();
        this.resetDisburseDraft();
        await this.refreshAll(this.meta.current_page || 1);
      } catch (e) {
        this.drawerError =
          e?.response?.data?.message || "Failed to disburse loan.";
      } finally {
        this.disbursing = false;
      }
    },

    // --- Repay ---
    async openRepay(loan) {
      this.repayLoan = loan;
      this.repayError = "";
      this.repaySuccess = "";
      this.repayResult = null;
      this.repayPreview = null;

      this.repayForm.amount = "";
      this.repayForm.paid_date = this.toYmd(new Date());

      this.repayLoadingPreview = true;
      try {
        this.repayPreview = await loanService.repayPreview(loan.id);
      } catch (e) {
        this.repayPreview = null;
        this.repayError =
          e?.response?.data?.message || "Failed to load repayment preview.";
      } finally {
        this.repayLoadingPreview = false;
      }

      if (this.repayPreview?.next_installment?.remaining) {
        this.repayForm.amount = this.repayPreview.next_installment.remaining;
      }

      this.showModal("repayModal");
    },

    async submitRepay() {
      this.repayError = "";
      this.repaySuccess = "";
      this.repayResult = null;

      if (!this.repayLoan?.id) return;

      const amount = Number(this.repayForm.amount || 0);
      if (amount <= 0)
        return (this.repayError = "Amount must be greater than 0.");
      if (!this.repayForm.paid_date)
        return (this.repayError = "Repayment date is required.");

      this.repaying = true;
      try {
        this.repayResult = await loanService.repay(this.repayLoan.id, {
          amount,
          paid_date: this.repayForm.paid_date,
        });

        this.repaySuccess = this.repayResult?.message || "Repayment recorded.";
        await this.refreshAll(this.meta.current_page || 1);
      } catch (e) {
        this.repayError =
          e?.response?.data?.message || "Failed to record repayment.";
      } finally {
        this.repaying = false;
      }
    },

    // --- Top-up ---
    async openTopUp(loan) {
      this.topUpLoan = loan;
      this.topUpError = "";
      this.topUpSuccess = "";
      this.topUpPreview = null;

      this.topUpForm.amount = "";
      this.topUpForm.due_date = this.toYmd(new Date());

      this.topUpLoadingPreview = true;
      try {
        this.topUpPreview = await loanService.topUpPreview(loan.id);
      } catch (e) {
        this.topUpPreview = {
          allowed: false,
          reason: e?.response?.data?.message || "Failed to load preview.",
          data: null,
        };
      } finally {
        this.topUpLoadingPreview = false;
      }

      this.showModal("topUpModal");
    },

    async submitTopUp() {
      this.topUpError = "";
      this.topUpSuccess = "";

      if (!this.topUpLoan?.id) return;

      const amount = Number(this.topUpForm.amount || 0);
      if (amount <= 0)
        return (this.topUpError = "Top-up amount must be greater than 0.");
      if (!this.topUpForm.due_date)
        return (this.topUpError = "Due date is required.");

      const headroom = Number(
        this.topUpPreview?.data?.eligibility?.headroom ?? 0,
      );
      if (headroom > 0 && amount > headroom) {
        return (this.topUpError = `Amount exceeds headroom (${this.fmt(
          headroom,
        )} RWF).`);
      }
      if (Number(this.topUpForm.interest_rate || 0) <= 0)
        return (this.topUpError = "Interest rate is required.");
      if (!this.topUpForm.interest_basis)
        return (this.topUpError = "Interest basis is required.");
      if (
        this.topUpForm.interest_basis === "per_term" &&
        Number(this.topUpForm.interest_term_months || 0) <= 0
      ) {
        return (this.topUpError =
          "Term months is required for per_term basis.");
      }

      this.topUpping = true;
      try {
        const res = await loanService.topUp(this.topUpLoan.id, {
          amount,
          due_date: this.topUpForm.due_date,
          interest_rate: Number(this.topUpForm.interest_rate || 0),
          interest_basis: this.topUpForm.interest_basis,
          interest_term_months:
            this.topUpForm.interest_basis === "per_term"
              ? Number(this.topUpForm.interest_term_months || 1)
              : null,
          rate_notes: (this.topUpForm.rate_notes || "").trim() || null,
        });

        this.topUpSuccess = res?.message || "Top-up loan created.";
        await this.refreshAll(this.meta.current_page || 1);
        uiService.hideModal("topUpModal");
      } catch (e) {
        this.topUpError =
          e?.response?.data?.message || "Failed to create top-up loan.";
      } finally {
        this.topUpping = false;
      }
    },
  },

  async mounted() {
    await Promise.all([this.loadMembers(), this.refreshAll(1)]);
  },
};
</script>

<style scoped>
.kpi {
  border-radius: 16px;
}
.kpi-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 18px;
}
.pill {
  border-radius: 999px !important;
  padding: 0.35rem 0.6rem;
}
.table-wrap {
  max-height: 620px;
  overflow: auto;
}
.sticky-top {
  top: 0;
  z-index: 2;
}
.min-w-0 {
  min-width: 0;
}
.modal-rounded {
  border-radius: 16px;
}
.offcanvas-footer {
  position: sticky;
  bottom: 0;
}
</style>
