<template>
  <div class="admin-loans-view">
    <!-- Header -->
    <div
      class="loans-hero d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4"
    >
      <div>
        <h3 class="fw-bold mb-1">Admin Loans</h3>
        <div class="text-muted small">
          Disburse new loans, migrate existing live loans, record repayments,
          top up installment loans, and monitor risk signals.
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
          class="btn btn-outline-primary btn-sm"
          @click="openDisburseDrawer"
          :disabled="!selectedMember || loadingAny"
        >
          <i class="bi bi-plus-circle me-1"></i>Disburse New Loan
        </button>

        <button
          class="btn btn-outline-warning btn-sm"
          @click="openMigrateDrawer"
          :disabled="!selectedMember || loadingAny"
        >
          <i class="bi bi-box-arrow-in-down me-1"></i>Migrate Existing Loan
        </button>

        <button
          class="btn btn-outline-secondary btn-sm"
          @click="refreshAll()"
          :disabled="loadingAny"
        >
          <i class="bi bi-arrow-repeat me-1"></i
          >{{ loadingAny ? "Loading..." : "Refresh" }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger d-flex align-items-start gap-2">
      <i class="bi bi-exclamation-triangle mt-1"></i>
      <div>{{ error }}</div>
    </div>

    <div
      v-if="pageSuccess"
      class="alert alert-success d-flex align-items-start gap-2"
    >
      <i class="bi bi-check-circle mt-1"></i>
      <div>{{ pageSuccess }}</div>
    </div>

    <!-- Insights -->
    <div class="row g-3 mb-3">
      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi kpi-card kpi-card--amber h-100">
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
                <div class="text-muted small mt-2">Across matching loans</div>
              </div>
              <div class="kpi-icon bg-light text-success">
                <i class="bi bi-cash-coin"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div
          class="card shadow-sm border-0 kpi kpi-card kpi-card--yellow h-100"
        >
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
                <div class="text-muted small mt-2">Expected interest</div>
              </div>
              <div class="kpi-icon bg-light text-warning">
                <i class="bi bi-percent"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div class="card shadow-sm border-0 kpi kpi-card kpi-card--blue h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Outstanding active loans</div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(insights?.totals?.outstanding_active || 0) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="text-muted small mt-2">Current exposure</div>
              </div>
              <div class="kpi-icon bg-light text-primary">
                <i class="bi bi-bank"></i>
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
          <div class="col-12 col-md-6 col-lg-4">
            <label class="form-label small text-muted mb-1">Member</label>
            <select
              v-model="filters.user_id"
              class="form-select form-select-sm"
              @change="onMemberFilterChanged"
              :disabled="loadingLoans || insightsLoading"
            >
              <option value="">All members</option>
              <option v-for="m in members" :key="m.id" :value="m.id">
                {{ m.name }} — {{ m.phone || m.email || "#" + m.id }}
              </option>
            </select>
            <div class="form-text" v-if="Number(filters.user_id)">
              Selected member can be used for disbursement or migration.
            </div>
          </div>

          <div class="col-12 col-md-6 col-lg-2">
            <label class="form-label small text-muted mb-1">Status</label>
            <select
              v-model="filters.status"
              class="form-select form-select-sm"
              :disabled="loadingLoans || insightsLoading"
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="defaulted">Defaulted</option>
            </select>
          </div>

          <div class="col-12 col-lg-4">
            <label class="form-label small text-muted mb-1">Search</label>
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-white"
                ><i class="bi bi-search"></i
              ></span>
              <input
                v-model.trim="filters.q"
                type="text"
                class="form-control"
                placeholder="Name, phone, email, loan id…"
                @keyup.enter="applyFilters"
                :disabled="loadingLoans || insightsLoading"
              />
              <button
                class="btn btn-outline-secondary"
                type="button"
                @click="applyFilters"
                :disabled="loadingLoans || insightsLoading"
              >
                Apply
              </button>
            </div>
          </div>

          <div class="col-6 col-md-4 col-lg-1">
            <label class="form-label small text-muted mb-1">Per page</label>
            <select
              v-model.number="filters.per_page"
              class="form-select form-select-sm"
              @change="applyFilters"
              :disabled="loadingLoans || insightsLoading"
            >
              <option :value="10">10</option>
              <option :value="15">15</option>
              <option :value="25">25</option>
              <option :value="50">50</option>
            </select>
          </div>

          <div class="col-6 col-md-8 col-lg-1 d-grid d-lg-flex gap-2">
            <button
              class="btn btn-outline-primary btn-sm flex-grow-1"
              @click="applyFilters"
              :disabled="loadingLoans || insightsLoading"
            >
              <i class="bi bi-funnel me-1"></i>Apply
            </button>
            <button
              class="btn btn-outline-dark btn-sm"
              @click="resetFilters"
              :disabled="loadingLoans || insightsLoading"
              title="Reset"
            >
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Member quick card -->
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
          <span class="badge text-bg-light border">Selected member</span>

          <button class="btn btn-primary btn-sm" @click="openDisburseDrawer">
            <i class="bi bi-plus-circle me-1"></i>Disburse New Loan
          </button>

          <button
            class="btn btn-outline-warning btn-sm"
            @click="openMigrateDrawer"
          >
            <i class="bi bi-box-arrow-in-down me-1"></i>Migrate Existing Loan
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
            Repay, top up, view, and monitor imported vs newly disbursed loans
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
                <th style="width: 28%">Member</th>
                <th class="text-end" style="width: 12%">Principal</th>
                <th class="text-end" style="width: 14%">Outstanding</th>
                <th style="width: 14%">Due</th>
                <th style="width: 10%">Status</th>
                <th class="text-end" style="width: 14%">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="l in visibleLoans" :key="l.id">
                <td class="fw-semibold">#{{ l.id }}</td>

                <td>
                  <div
                    class="fw-semibold d-flex flex-wrap gap-2 align-items-center"
                  >
                    <span>{{ l.user?.name || "—" }}</span>
                    <span v-if="l.is_migrated" class="badge text-bg-warning"
                      >Migrated</span
                    >
                  </div>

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
                  <span class="badge pill" :class="statusBadge(l.status)">
                    {{ l.status }}
                  </span>
                </td>

                <td class="text-end">
                  <div
                    class="d-inline-flex gap-2 flex-wrap justify-content-end"
                  >
                    <button
                      class="btn btn-outline-dark btn-sm"
                      @click="openLoanDetails(l)"
                    >
                      <i class="bi bi-eye me-1"></i>View
                    </button>

                    <button
                      class="btn btn-outline-primary btn-sm"
                      @click="openRepay(l)"
                      :disabled="l.status !== 'active'"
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

      <div
        class="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        <div class="small text-muted">
          Imported loans should reflect real existing balances, not new cash
          disbursements.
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

    <!-- Loan details modal -->
    <div
      class="modal fade"
      id="loanDetailsModal"
      tabindex="-1"
      aria-hidden="true"
    >
      <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content modal-rounded">
          <div class="modal-header">
            <h5 class="modal-title">Loan Details</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body" v-if="detailLoan">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div class="fw-semibold">Loan #{{ detailLoan.id }}</div>
                <div class="text-muted small">
                  {{ detailLoan.user?.name || "—" }}
                  <span
                    v-if="detailLoan.is_migrated"
                    class="ms-2 badge text-bg-warning"
                    >Migrated</span
                  >
                </div>
              </div>
              <span class="badge pill" :class="statusBadge(detailLoan.status)">
                {{ detailLoan.status }}
              </span>
            </div>

            <hr class="my-3" />

            <div class="row g-3">
              <div class="col-md-4">
                <div class="text-muted small">Principal</div>
                <div class="fw-semibold">
                  {{ fmt(detailLoan.principal) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Interest</div>
                <div class="fw-semibold">
                  {{ fmt(loanInterest(detailLoan)) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Total payable</div>
                <div class="fw-semibold">
                  {{ fmt(detailLoan.total_payable) }} RWF
                </div>
              </div>

              <div class="col-md-4">
                <div class="text-muted small">Outstanding total</div>
                <div class="fw-semibold text-danger">
                  {{ fmt(detailLoan.outstanding?.total || 0) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Outstanding principal</div>
                <div class="fw-semibold">
                  {{ fmt(detailLoan.outstanding?.principal || 0) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Outstanding interest</div>
                <div class="fw-semibold">
                  {{ fmt(detailLoan.outstanding?.interest || 0) }} RWF
                </div>
              </div>

              <div class="col-md-4">
                <div class="text-muted small">Issued date</div>
                <div class="fw-semibold">
                  {{ niceDate(detailLoan.issued_date) || "—" }}
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Due date</div>
                <div class="fw-semibold">
                  {{ niceDate(detailLoan.due_date) || "—" }}
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Repayment mode</div>
                <div class="fw-semibold text-capitalize">
                  {{ detailLoan.repayment_mode || "once" }}
                </div>
              </div>
            </div>

            <div
              v-if="detailLoan.is_migrated"
              class="alert alert-warning mt-3 mb-0"
            >
              This loan was migrated as an existing live loan. It should not be
              interpreted as a fresh disbursement made today.
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary btn-sm"
              data-bs-dismiss="modal"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Disburse Drawer -->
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
                :disabled="disburseForm.repayment_mode === 'installment'"
              />
            </div>
          </div>

          <div class="row g-2 mt-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Interest rate (%)</label
              >
              <input
                :value="disburseForm.interest_rate"
                type="number"
                class="form-control form-control-sm"
                readonly
              />
              <div class="form-text">
                Auto: 1 year = 5%, 2 years = 6%, 3 years = 9%.
              </div>
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Interest basis</label
              >
              <input
                value="Once-off upfront"
                type="text"
                class="form-control form-control-sm"
                readonly
              />
              <div class="form-text">
                Interest is charged once only, not yearly.
              </div>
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
            />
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
                >Duration months</label
              >
              <input
                v-model.number="disburseForm.duration_months"
                type="number"
                min="1"
                max="36"
                class="form-control form-control-sm"
              />
              <div class="form-text">Maximum 36 months.</div>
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
        </div>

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
            </div>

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
                  <div class="text-muted">Net disbursed</div>
                  <div class="fw-semibold">
                    {{ fmt(disbursePreview.data?.pricing?.net_disbursed ?? 0) }}
                    RWF
                  </div>
                </div>
              </div>
            </div>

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
          </div>
        </div>
      </div>

      <div class="offcanvas-footer border-top p-3 bg-white">
        <div class="small text-muted">
          Use this only for new loans that are being issued now.
        </div>
      </div>
    </div>

    <!-- Simplified Migrate Drawer -->
    <div
      class="offcanvas offcanvas-end"
      tabindex="-1"
      id="migrateDrawer"
      aria-labelledby="migrateDrawerLabel"
    >
      <div class="offcanvas-header">
        <div>
          <h5 class="offcanvas-title" id="migrateDrawerLabel">
            Migrate Existing Loan
          </h5>
          <div class="text-muted small">
            Import a loan that already existed before this system started
          </div>
        </div>
        <button
          type="button"
          class="btn-close"
          data-bs-dismiss="offcanvas"
        ></button>
      </div>

      <div class="offcanvas-body">
        <div class="alert alert-light border small">
          <div class="fw-semibold mb-1">Migration guide</div>
          <div>
            Use this for a loan that was already live before go-live. Do not use
            it for a new loan being issued today.
          </div>
          <div class="mt-1">
            Interest is charged once-off upfront based on duration, so
            outstanding interest will usually be <strong>0</strong>.
          </div>
        </div>

        <div v-if="migrationError" class="alert alert-danger py-2">
          {{ migrationError }}
        </div>
        <div v-if="migrationSuccess" class="alert alert-success py-2">
          {{ migrationSuccess }}
        </div>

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
        </div>

        <div class="border rounded-3 p-3 mb-3">
          <div class="fw-semibold mb-2">A. Loan setup</div>

          <div class="row g-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Issued date</label
              >
              <input
                v-model="migrationForm.issued_date"
                type="date"
                class="form-control form-control-sm"
              />
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1">Due date</label>
              <input
                v-model="migrationForm.due_date"
                type="date"
                class="form-control form-control-sm"
              />
            </div>
          </div>

          <div class="row g-2 mt-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Repayment mode</label
              >
              <select
                v-model="migrationForm.repayment_mode"
                class="form-select form-select-sm"
              >
                <option value="once">Once</option>
                <option value="installment">Installment</option>
              </select>
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Duration months</label
              >
              <input
                v-model.number="migrationForm.duration_months"
                type="number"
                min="1"
                max="36"
                class="form-control form-control-sm"
              />
              <div class="form-text">Maximum 36 months.</div>
            </div>
          </div>
        </div>

        <div class="border rounded-3 p-3 mb-3">
          <div class="fw-semibold mb-2">B. Original loan terms</div>

          <div class="row g-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Original principal</label
              >
              <input
                v-model.number="migrationForm.original_principal"
                type="number"
                min="0"
                class="form-control form-control-sm"
              />
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Interest rate (%)</label
              >
              <input
                v-model.number="migrationForm.interest_rate"
                type="number"
                min="0"
                step="0.01"
                class="form-control form-control-sm"
              />
            </div>
          </div>

          <div class="row g-2 mt-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Interest basis</label
              >
              <input
                value="Once-off upfront"
                type="text"
                class="form-control form-control-sm"
                readonly
              />
              <div class="form-text">
                Migration uses the same once-off interest rule as new loans.
              </div>
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Interest rate (%)</label
              >
              <input
                :value="migrationForm.interest_rate"
                type="number"
                class="form-control form-control-sm"
                readonly
              />
              <div class="form-text">
                Auto: 1 year = 5%, 2 years = 6%, 3 years = 9%.
              </div>
            </div>
          </div>

          <div class="row g-2 mt-2">
            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Original interest</label
              >
              <input
                :value="fmtInput(autoOriginalInterest)"
                type="number"
                class="form-control form-control-sm"
                readonly
              />
              <div class="form-text">
                Calculated automatically from the principal and rate.
              </div>
            </div>

            <div class="col-6">
              <label class="form-label small text-muted mb-1"
                >Original total payable</label
              >
              <input
                :value="fmtInput(autoOriginalTotalPayable)"
                type="number"
                class="form-control form-control-sm"
                readonly
              />
            </div>
          </div>
        </div>

        <div class="border rounded-3 p-3 mb-3">
          <div class="fw-semibold mb-2">C. Interest handling</div>

          <div class="form-check">
            <input
              class="form-check-input"
              type="checkbox"
              id="interestUpfront"
              v-model="migrationForm.interest_deducted_upfront"
            />
            <label class="form-check-label" for="interestUpfront">
              Interest was deducted upfront when the loan was issued
            </label>
          </div>

          <div class="small text-muted mt-2">
            For your group, this is usually true. When checked, outstanding
            interest is treated as 0.
          </div>
        </div>

        <div class="border rounded-3 p-3 mb-3">
          <div class="fw-semibold mb-2">D. Migration position</div>

          <div v-if="migrationForm.repayment_mode === 'installment'">
            <div class="row g-2">
              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Monthly installment</label
                >
                <input
                  v-model.number="migrationForm.monthly_installment"
                  type="number"
                  min="0"
                  class="form-control form-control-sm"
                />
              </div>

              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Paid installments count</label
                >
                <input
                  v-model.number="migrationForm.paid_installments_count"
                  type="number"
                  min="0"
                  class="form-control form-control-sm"
                />
              </div>
            </div>

            <div class="row g-2 mt-2">
              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Remaining installments</label
                >
                <input
                  :value="remainingInstallmentsCount"
                  type="number"
                  class="form-control form-control-sm"
                  readonly
                />
              </div>

              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Opening outstanding total (optional override)</label
                >
                <input
                  v-model.number="migrationForm.opening_outstanding_total"
                  type="number"
                  min="0"
                  class="form-control form-control-sm"
                  placeholder="Leave blank to auto-calculate"
                />
              </div>
            </div>

            <div class="small text-muted mt-2">
              The system will create only the remaining installments, starting
              from the next unpaid installment.
            </div>
          </div>

          <div v-else>
            <div class="row g-2">
              <div class="col-6">
                <label class="form-label small text-muted mb-1"
                  >Opening outstanding total</label
                >
                <input
                  v-model.number="migrationForm.opening_outstanding_total"
                  type="number"
                  min="0"
                  class="form-control form-control-sm"
                />
              </div>
            </div>

            <div class="small text-muted mt-2">
              For one-time loans, enter the current outstanding amount.
            </div>
          </div>
        </div>

        <div class="border rounded-3 p-3 mb-3 bg-light small">
          <div class="fw-semibold mb-2">Live calculation</div>
          <div>
            Original interest:
            <strong>{{ fmt(autoOriginalInterest) }}</strong> RWF
          </div>
          <div>
            Original total payable:
            <strong>{{ fmt(autoOriginalTotalPayable) }}</strong> RWF
          </div>

          <template v-if="migrationForm.repayment_mode === 'installment'">
            <div>
              Paid installments:
              <strong>{{ migrationForm.paid_installments_count || 0 }}</strong>
            </div>
            <div>
              Remaining installments:
              <strong>{{ remainingInstallmentsCount }}</strong>
            </div>
            <div>
              Monthly installment:
              <strong>{{ fmt(migrationForm.monthly_installment || 0) }}</strong>
              RWF
            </div>
          </template>

          <div>
            Already paid principal:
            <strong>{{ fmt(autoAlreadyPaidPrincipal) }}</strong> RWF
          </div>
          <div>
            Already paid interest:
            <strong>{{ fmt(autoAlreadyPaidInterest) }}</strong> RWF
          </div>
          <div>
            Already paid total:
            <strong>{{ fmt(autoAlreadyPaidTotal) }}</strong> RWF
          </div>
          <div>
            Outstanding principal:
            <strong>{{ fmt(autoOutstandingPrincipal) }}</strong> RWF
          </div>
          <div>
            Outstanding interest:
            <strong>{{ fmt(autoOutstandingInterest) }}</strong> RWF
          </div>
          <div>
            Outstanding total:
            <strong>{{ fmt(autoOutstandingTotal) }}</strong> RWF
          </div>
        </div>

        <div class="border rounded-3 p-3 mb-3">
          <div class="fw-semibold mb-2">E. Notes</div>

          <div class="mt-2">
            <label class="form-label small text-muted mb-1"
              >Migration reference</label
            >
            <input
              v-model="migrationForm.migration_reference"
              type="text"
              class="form-control form-control-sm"
              placeholder="e.g. opening-balance-001"
            />
          </div>

          <div class="mt-2">
            <label class="form-label small text-muted mb-1">Notes</label>
            <textarea
              v-model="migrationForm.migration_notes"
              class="form-control form-control-sm"
              rows="3"
              placeholder="Imported from paper ledger / previous records..."
            />
          </div>
        </div>

        <div class="mt-3 d-flex gap-2">
          <button
            class="btn btn-outline-primary btn-sm"
            @click="previewMigration"
            :disabled="migrationPreviewLoading || !canPreviewMigration"
          >
            <span
              v-if="migrationPreviewLoading"
              class="spinner-border spinner-border-sm me-2"
            ></span>
            <i v-else class="bi bi-eye me-1"></i>Preview
          </button>

          <button
            class="btn btn-outline-secondary btn-sm"
            @click="resetMigrationDraft()"
            :disabled="migrationPreviewLoading || migrating"
          >
            <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
          </button>
        </div>

        <div
          v-if="migrationPreview"
          class="border rounded-3 bg-light p-3 mt-3 small"
        >
          <div class="fw-semibold">Migration Preview</div>

          <div class="row g-2 mt-1">
            <div class="col-4">
              <div class="text-muted">Original total</div>
              <div class="fw-semibold">
                {{ fmt(migrationPreview.original?.total_payable || 0) }} RWF
              </div>
            </div>

            <div class="col-4">
              <div class="text-muted">Already paid</div>
              <div class="fw-semibold">
                {{ fmt(migrationPreview.historical_paid?.total || 0) }} RWF
              </div>
            </div>

            <div class="col-4">
              <div class="text-muted">Outstanding total</div>
              <div class="fw-semibold text-danger">
                {{ fmt(migrationPreview.opening_outstanding?.total || 0) }} RWF
              </div>
            </div>

            <div class="col-6">
              <div class="text-muted">Status if imported</div>
              <div class="fw-semibold text-capitalize">
                {{ migrationPreview.status_if_imported || "—" }}
              </div>
            </div>

            <div class="col-6">
              <div class="text-muted">Balanced</div>
              <div
                class="fw-semibold"
                :class="
                  migrationPreview.is_balanced ? 'text-success' : 'text-danger'
                "
              >
                {{ migrationPreview.is_balanced ? "Yes" : "No" }}
              </div>
            </div>
          </div>

          <div class="row g-2 mt-2" v-if="migrationPreview?.installment_plan">
            <div class="col-3">
              <div class="text-muted">Duration</div>
              <div class="fw-semibold">
                {{ migrationPreview.installment_plan.duration_months }}
              </div>
            </div>

            <div class="col-3">
              <div class="text-muted">Paid installments</div>
              <div class="fw-semibold">
                {{ migrationPreview.installment_plan.paid_installments_count }}
              </div>
            </div>

            <div class="col-3">
              <div class="text-muted">Remaining installments</div>
              <div class="fw-semibold">
                {{
                  migrationPreview.installment_plan.remaining_installments_count
                }}
              </div>
            </div>

            <div class="col-3">
              <div class="text-muted">Monthly installment</div>
              <div class="fw-semibold">
                {{ fmt(migrationPreview.installment_plan.monthly_installment) }}
                RWF
              </div>
            </div>
          </div>

          <div
            v-if="!migrationPreview.is_balanced"
            class="alert alert-warning mt-3 mb-0 py-2"
          >
            The imported totals do not balance. Please review the figures before
            importing.
          </div>
        </div>
      </div>

      <div
        class="offcanvas-footer border-top p-3 bg-white d-flex justify-content-between align-items-center gap-2"
      >
        <div class="small text-muted">
          Use migration only for loans that already existed before this system
          started.
        </div>

        <button
          class="btn btn-warning btn-sm"
          @click="submitMigration"
          :disabled="migrating || !canSubmitMigration"
        >
          <span
            v-if="migrating"
            class="spinner-border spinner-border-sm me-2"
          ></span>
          <i v-else class="bi bi-box-arrow-in-down me-1"></i>Import Loan
        </button>
      </div>
    </div>

    <!-- Repay Modal -->
    <div class="modal fade" id="repayModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content modal-rounded">
          <div class="modal-header">
            <div>
              <h5 class="modal-title">Record Repayment</h5>
              <div class="text-muted small" v-if="repayLoan">
                Loan #{{ repayLoan.id }} — {{ repayLoan.user?.name || "—" }}
              </div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal" />
          </div>

          <div class="modal-body" v-if="repayLoan">
            <div v-if="repayError" class="alert alert-danger py-2">
              <i class="bi bi-exclamation-triangle me-1"></i>{{ repayError }}
            </div>

            <div v-if="repaySuccess" class="alert alert-success py-2">
              <i class="bi bi-check-circle me-1"></i>{{ repaySuccess }}
            </div>

            <div v-if="repayLoadingPreview" class="text-muted small py-3">
              <span class="spinner-border spinner-border-sm me-2"></span>
              Loading repayment preview…
            </div>

            <template v-else>
              <!-- Summary -->
              <div class="row g-2 mb-3">
                <div class="col-md-4">
                  <div class="border rounded-3 p-3 h-100 bg-light">
                    <div class="text-muted small">Principal</div>
                    <div class="fw-bold fs-5">
                      {{ fmt(repayPrincipal) }} RWF
                    </div>
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="border rounded-3 p-3 h-100 bg-light">
                    <div class="text-muted small">Total payable</div>
                    <div class="fw-bold fs-5">
                      {{ fmt(repayTotalPayable) }} RWF
                    </div>
                  </div>
                </div>

                <div class="col-md-4">
                  <div class="border rounded-3 p-3 h-100 bg-light">
                    <div class="text-muted small">Outstanding balance</div>
                    <div class="fw-bold fs-5 text-danger">
                      {{ fmt(repayOutstandingTotal) }} RWF
                    </div>
                  </div>
                </div>
              </div>

              <!-- Paid date -->
              <div class="row g-2 mb-3">
                <div class="col-md-6">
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

              <!-- Installment repayment options -->
              <div v-if="isInstallmentRepayLoan">
                <label class="form-label small text-muted mb-1">
                  Choose repayment option
                </label>

                <div
                  v-if="repayOptions.length"
                  class="d-flex flex-column gap-2"
                >
                  <label
                    v-for="option in repayOptions"
                    :key="option.key"
                    class="border rounded-3 p-3 repay-option"
                    :class="{
                      selected:
                        String(repayForm.selected_option) ===
                        String(option.key),
                    }"
                  >
                    <div class="d-flex gap-2 align-items-start">
                      <input
                        class="form-check-input mt-1"
                        type="radio"
                        :value="option.key"
                        v-model="repayForm.selected_option"
                        @change="applyRepayOption(option)"
                      />

                      <div class="flex-grow-1">
                        <div
                          class="d-flex flex-wrap justify-content-between gap-2"
                        >
                          <div class="fw-semibold">{{ option.label }}</div>
                          <div class="fw-bold">
                            {{ fmt(option.amount) }} RWF
                          </div>
                        </div>

                        <div
                          class="small text-muted mt-1"
                          v-if="option.description"
                        >
                          {{ option.description }}
                        </div>
                      </div>
                    </div>
                  </label>
                </div>

                <div v-else class="alert alert-warning py-2 small">
                  No valid installment repayment option was found. Please
                  refresh or check the loan installment schedule.
                </div>

                <div class="mt-3">
                  <label class="form-label small text-muted mb-1">
                    Amount to be recorded
                  </label>
                  <input
                    :value="fmtInput(repayForm.amount)"
                    type="number"
                    class="form-control form-control-sm"
                    readonly
                  />
                </div>
              </div>

              <!-- Once loan repayment -->
              <div v-else>
                <label class="form-label small text-muted mb-1"
                  >Repayment action</label
                >

                <div class="d-flex flex-column gap-2">
                  <label
                    class="border rounded-3 p-3 repay-option"
                    :class="{ selected: repayForm.repay_action === 'full' }"
                  >
                    <div class="d-flex gap-2 align-items-start">
                      <input
                        class="form-check-input mt-1"
                        type="radio"
                        value="full"
                        v-model="repayForm.repay_action"
                        @change="setFullRepaymentAmount"
                      />
                      <div class="flex-grow-1">
                        <div class="d-flex justify-content-between gap-2">
                          <div class="fw-semibold">Fully repay loan</div>
                          <div class="fw-bold">
                            {{ fmt(repayOutstandingTotal) }} RWF
                          </div>
                        </div>
                        <div class="small text-muted mt-1">
                          Close the remaining outstanding balance.
                        </div>
                      </div>
                    </div>
                  </label>

                  <label
                    class="border rounded-3 p-3 repay-option"
                    :class="{ selected: repayForm.repay_action === 'custom' }"
                  >
                    <div class="d-flex gap-2 align-items-start">
                      <input
                        class="form-check-input mt-1"
                        type="radio"
                        value="custom"
                        v-model="repayForm.repay_action"
                        @change="repayForm.amount = ''"
                      />
                      <div class="flex-grow-1">
                        <div class="fw-semibold">Repay a specific amount</div>
                        <div class="small text-muted mt-1">
                          Amount must not exceed the outstanding balance.
                        </div>
                      </div>
                    </div>
                  </label>
                </div>

                <div class="mt-3" v-if="repayForm.repay_action === 'custom'">
                  <label class="form-label small text-muted mb-1"
                    >Amount (RWF)</label
                  >
                  <input
                    v-model.number="repayForm.amount"
                    type="number"
                    min="0"
                    :max="repayOutstandingTotal"
                    step="1"
                    class="form-control form-control-sm"
                  />
                </div>
              </div>

              <div
                v-if="repayValidationMessage"
                class="alert alert-warning py-2 mt-3 small"
              >
                <i class="bi bi-exclamation-triangle me-1"></i>
                {{ repayValidationMessage }}
              </div>

              <div v-if="repayResult" class="mt-3 small">
                <div class="border rounded-3 p-2 bg-light">
                  <div class="fw-semibold">Result</div>
                  <div class="text-muted">{{ repayResult.message }}</div>

                  <div class="mt-2" v-if="repayResult.repayment">
                    <div>
                      Repayment recorded:
                      <strong>{{ fmt(repayResult.repayment.amount) }}</strong>
                      RWF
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
                </div>
              </div>
            </template>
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
              :disabled="repaying || !repayLoan || !canSubmitRepay"
            >
              <span
                v-if="repaying"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              <i v-else class="bi bi-check2-circle me-1"></i>
              Save Repayment
            </button>
          </div>
        </div>
      </div>
    </div>

    <TopUpModal ref="topUpModal" @created="onTopUpModalCreated" />
  </div>
</template>

<script>
import { getUser } from "@/services/auth";
import { memberService } from "@/services/memberService";
import { loanService } from "@/services/loanService";
import { formatService } from "@/services/formatService";
import { uiService } from "@/services/uiService";
import TopUpModal from "@/components/loans/TopUpModal.vue";

export default {
  name: "AdminLoans",
  components: { TopUpModal },

  data() {
    const today = new Date();

    return {
      me: getUser(),
      error: "",
      pageSuccess: "",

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
      insights: {
        totals: {},
        averages: {},
        counts: {},
        rates: {},
      },

      filters: { user_id: "", status: "", q: "", per_page: 15, page: 1 },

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
        interest_rate: 5,
        interest_basis: "flat_upfront",
        interest_term_months: null,
        rate_notes: "",
        repayment_mode: "once",
        duration_months: 12,
      },

      // Migration
      migrationError: "",
      migrationSuccess: "",
      migrationPreview: null,
      migrationPreviewLoading: false,
      migrating: false,
      migrationForm: {
        issued_date: formatService.ymd(today),
        due_date: formatService.ymd(today),
        repayment_mode: "once",
        duration_months: 12,

        original_principal: "",
        interest_rate: 5,
        interest_basis: "flat_upfront",
        interest_term_months: null,

        interest_deducted_upfront: true,

        monthly_installment: "",
        paid_installments_count: 0,
        opening_outstanding_total: "",

        migration_reference: "",
        migration_notes: "",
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
        repay_action: "full",
        selected_option: "",
      },
      repayPreview: null,
      repayLoadingPreview: false,

      // Details
      detailLoan: null,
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
        this.eligibilityLoading ||
        this.migrationPreviewLoading ||
        this.migrating
      );
    },
    isInstallmentRepayLoan() {
      const mode =
        this.repayPreview?.loan?.repayment_mode ||
        this.repayLoan?.repayment_mode ||
        "once";

      return mode === "installment";
    },

    repayPrincipal() {
      return Number(
        this.repayPreview?.loan?.principal ?? this.repayLoan?.principal ?? 0,
      );
    },

    repayTotalPayable() {
      return Number(
        this.repayPreview?.loan?.total_payable ??
          this.repayLoan?.total_payable ??
          0,
      );
    },

    repayOutstandingTotal() {
      return Number(
        this.repayPreview?.outstanding?.total ??
          this.repayPreview?.loan?.outstanding_balance ??
          this.repayLoan?.outstanding?.total ??
          this.repayLoan?.outstanding_balance ??
          0,
      );
    },

    repayOptions() {
      if (!this.isInstallmentRepayLoan) return [];

      /**
       * Preferred backend shape:
       * repayPreview.repayment_options = [
       *   { key, label, amount, description }
       * ]
       */
      const fromBackend =
        this.repayPreview?.repayment_options ||
        this.repayPreview?.allowed_repayment_options ||
        [];

      if (Array.isArray(fromBackend) && fromBackend.length) {
        return fromBackend
          .map((o, index) => ({
            key: o.key || o.value || `option-${index}`,
            label: o.label || `Pay ${index + 1} installment(s)`,
            amount: Number(o.amount || 0),
            description: o.description || "",
          }))
          .filter((o) => o.amount > 0);
      }

      /**
       * Fallback using list endpoint data.
       * This gives at least:
       * - next installment
       * - full settlement
       *
       * For multiple installment options, backend preview should return
       * repayment_options because the UI needs the full remaining schedule.
       */
      const options = [];
      const next = this.repayLoan?.installments_meta?.next || null;
      const nextAmount = Number(next?.remaining || next?.amount_due || 0);
      const outstanding = Number(this.repayOutstandingTotal || 0);

      if (nextAmount > 0 && nextAmount < outstanding) {
        options.push({
          key: "next",
          label: `Pay next installment #${next.installment_no || ""}`,
          amount: nextAmount,
          description: next?.due_date
            ? `Due date: ${this.niceDate(next.due_date)}`
            : "",
        });
      }

      if (outstanding > 0) {
        options.push({
          key: "full",
          label: "Fully repay loan",
          amount: outstanding,
          description: "Close all remaining installments.",
        });
      }

      return options;
    },

    repayValidationMessage() {
      const amount = Number(this.repayForm.amount || 0);
      const outstanding = Number(this.repayOutstandingTotal || 0);

      if (!this.repayLoan) return "";
      if (!this.repayForm.paid_date) return "Repayment date is required.";
      if (amount <= 0) return "Choose or enter a repayment amount.";

      if (amount > outstanding) {
        return `Amount exceeds outstanding balance of ${this.fmt(
          outstanding,
        )} RWF. Extra amount is not allowed.`;
      }

      if (this.isInstallmentRepayLoan) {
        const valid = this.repayOptions.some(
          (o) => Math.abs(Number(o.amount) - amount) <= 0.0001,
        );

        if (!valid) {
          return "Invalid installment amount. Choose one of the allowed installment repayment options.";
        }
      }

      return "";
    },

    canSubmitRepay() {
      if (this.repaying || !this.repayLoan?.id) return false;
      return !this.repayValidationMessage;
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
      const userId = Number(this.filters.user_id || 0);
      const principal = Number(this.disburseForm.principal || 0);
      const duration = Number(this.disburseForm.duration_months || 0);

      if (!userId || principal <= 0) return false;
      if (!duration || duration <= 0 || duration > 36) return false;
      if (
        (this.disburseForm.repayment_mode || "once") === "once" &&
        !this.disburseForm.due_date
      )
        return false;
      if (Number(this.disburseForm.interest_rate || 0) <= 0) return false;

      return true;
    },

    canSubmitDisburse() {
      if (this.disbursing) return false;
      if (!this.disbursePreview?.allowed) return false;
      if (!this.canCheckEligibility) return false;

      if (this.requiresGuarantor) {
        const need = Number(
          this.disbursePreview?.data?.eligibility?.shortfall || 0,
        );
        if (this.guarantorPledgedTotal < need) return false;
      }

      return true;
    },

    autoOriginalInterest() {
      const principal = Number(this.migrationForm.original_principal || 0);
      const rate = Number(this.migrationForm.interest_rate || 0);

      if (principal <= 0 || rate <= 0) return 0;

      return Math.round(principal * (rate / 100) * 100) / 100;
    },

    autoOriginalTotalPayable() {
      return (
        Math.round(
          (Number(this.migrationForm.original_principal || 0) +
            this.autoOriginalInterest) *
            100,
        ) / 100
      );
    },

    remainingInstallmentsCount() {
      if (this.migrationForm.repayment_mode !== "installment") return 0;

      const duration = Math.max(
        1,
        Number(this.migrationForm.duration_months || 1),
      );
      const paid = Math.max(
        0,
        Number(this.migrationForm.paid_installments_count || 0),
      );

      return Math.max(0, duration - paid);
    },

    autoOutstandingInterest() {
      if (this.migrationForm.interest_deducted_upfront) {
        return 0;
      }

      const explicit = Number(
        this.migrationForm.opening_outstanding_total || 0,
      );
      if (explicit > 0) {
        const principalPart = Math.min(
          explicit,
          Number(this.migrationForm.original_principal || 0),
        );
        return Math.max(0, Math.round((explicit - principalPart) * 100) / 100);
      }

      return this.migrationForm.repayment_mode === "installment"
        ? 0
        : this.autoOriginalInterest;
    },

    autoOutstandingTotal() {
      if (this.migrationForm.repayment_mode === "installment") {
        const manual = Number(
          this.migrationForm.opening_outstanding_total || 0,
        );
        if (manual > 0) return Math.round(manual * 100) / 100;

        const monthly = Number(this.migrationForm.monthly_installment || 0);
        return (
          Math.round(this.remainingInstallmentsCount * monthly * 100) / 100
        );
      }

      const manual = Number(this.migrationForm.opening_outstanding_total || 0);
      if (manual > 0) return Math.round(manual * 100) / 100;

      return this.autoOriginalTotalPayable;
    },

    autoAlreadyPaidTotal() {
      return Math.max(
        0,
        Math.round(
          (this.autoOriginalTotalPayable - this.autoOutstandingTotal) * 100,
        ) / 100,
      );
    },

    autoOutstandingPrincipal() {
      return Math.min(
        Number(this.migrationForm.original_principal || 0),
        this.autoOutstandingTotal,
      );
    },

    autoAlreadyPaidPrincipal() {
      return Math.max(
        0,
        Math.round(
          (Number(this.migrationForm.original_principal || 0) -
            this.autoOutstandingPrincipal) *
            100,
        ) / 100,
      );
    },

    autoAlreadyPaidInterest() {
      return Math.max(
        0,
        Math.round(
          (this.autoOriginalInterest - this.autoOutstandingInterest) * 100,
        ) / 100,
      );
    },

    canPreviewMigration() {
      if (!Number(this.filters.user_id || 0)) return false;
      if (!this.migrationForm.issued_date) return false;
      if (!this.migrationForm.due_date) return false;

      const duration = Number(this.migrationForm.duration_months || 0);
      const principal = Number(this.migrationForm.original_principal || 0);

      if (duration <= 0 || duration > 36) return false;
      if (principal <= 0) return false;
      if (Number(this.migrationForm.interest_rate || 0) <= 0) return false;

      if (this.migrationForm.repayment_mode === "installment") {
        if (Number(this.migrationForm.monthly_installment || 0) <= 0)
          return false;
        if (Number(this.migrationForm.paid_installments_count || 0) < 0)
          return false;
        if (
          Number(this.migrationForm.paid_installments_count || 0) >
          Number(this.migrationForm.duration_months || 0)
        ) {
          return false;
        }
      }

      return true;
    },

    canSubmitMigration() {
      return (
        !!Number(this.filters.user_id || 0) &&
        !!this.migrationPreview &&
        !!this.migrationPreview.is_balanced &&
        !this.migrating
      );
    },
  },

  watch: {
    "disburseForm.duration_months"() {
      this.syncDisburseRateFromDuration();
      this.disbursePreview = null;
    },

    "disburseForm.principal"() {
      this.disbursePreview = null;
    },

    "disburseForm.repayment_mode"() {
      this.syncDisburseRateFromDuration();
      this.disbursePreview = null;
    },

    "migrationForm.duration_months"() {
      this.syncMigrationRateFromDuration();
      this.migrationPreview = null;
    },

    "migrationForm.original_principal"() {
      this.migrationPreview = null;
    },

    "migrationForm.monthly_installment"() {
      this.migrationPreview = null;
    },

    "migrationForm.paid_installments_count"() {
      this.migrationPreview = null;
    },

    "migrationForm.opening_outstanding_total"() {
      this.migrationPreview = null;
    },
  },

  methods: {
    showModal(id) {
      uiService.showModal(id);
    },
    applyRepayOption(option) {
  this.repayForm.amount = Number(option?.amount || 0);
},

setFullRepaymentAmount() {
  this.repayForm.amount = Number(this.repayOutstandingTotal || 0);
},

resetRepayForm() {
  this.repayError = "";
  this.repaySuccess = "";
  this.repayResult = null;
  this.repayPreview = null;

  this.repayForm = {
    amount: "",
    paid_date: this.toYmd(new Date()),
    repay_action: "full",
    selected_option: "",
  };
},

selectDefaultRepayOption() {
  if (this.isInstallmentRepayLoan) {
    const first = this.repayOptions[0] || null;

    if (first) {
      this.repayForm.selected_option = first.key;
      this.repayForm.amount = Number(first.amount || 0);
    }

    return;
  }

  this.repayForm.repay_action = "full";
  this.repayForm.amount = Number(this.repayOutstandingTotal || 0);
},

    rateForDuration(months) {
      const duration = Number(months || 0);

      if (duration <= 0) return "";
      if (duration <= 12) return 5;
      if (duration <= 24) return 6;
      if (duration <= 36) return 9;

      return "";
    },

    syncDisburseRateFromDuration() {
      const duration = Number(this.disburseForm.duration_months || 0);

      if (duration > 36) {
        this.disburseForm.interest_rate = "";
        this.drawerError = "Maximum loan duration is 36 months.";
        return;
      }

      this.drawerError = "";
      this.disburseForm.interest_rate = this.rateForDuration(duration);
      this.disburseForm.interest_basis = "flat_upfront";
      this.disburseForm.interest_term_months = null;
    },

    syncMigrationRateFromDuration() {
      const duration = Number(this.migrationForm.duration_months || 0);

      if (duration > 36) {
        this.migrationForm.interest_rate = "";
        this.migrationError = "Maximum loan duration is 36 months.";
        return;
      }

      this.migrationError = "";
      this.migrationForm.interest_rate = this.rateForDuration(duration);
      this.migrationForm.interest_basis = "flat_upfront";
      this.migrationForm.interest_term_months = null;
    },

    openTopUp(loan) {
      this.$refs.topUpModal?.open(loan);
    },

    async onTopUpModalCreated() {
      await this.refreshAll(this.meta.current_page || 1);
    },

    fmt(n) {
      return formatService.money(n);
    },

    fmtInput(n) {
      return Number(n || 0);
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
      if (loan?.outstanding_balance != null)
        return Number(loan.outstanding_balance) || 0;
      if (loan?.outstanding?.total != null)
        return Number(loan.outstanding.total) || 0;
      return Number(loan?.total_payable ?? 0) || 0;
    },

    loanInterest(loan) {
      const explicit = Number(loan?.interest_amount ?? 0);
      if (explicit > 0) return explicit;
      const total = Number(loan?.total_payable || 0);
      const principal = Number(loan?.principal || 0);
      return Math.max(0, total - principal);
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

    async loadMembers() {
      this.loadingMembers = true;
      try {
        this.members = await memberService.listForSelect();
      } catch {
        this.members = [];
      } finally {
        this.loadingMembers = false;
      }
    },

    async loadInsights() {
      this.insightsLoading = true;
      try {
        const allowed = new Set(["active", "completed", "defaulted"]);
        const status = allowed.has(String(this.filters.status || ""))
          ? this.filters.status
          : undefined;

        this.insights = await loanService.insights({
          user_id: this.filters.user_id || undefined,
          status,
        });
      } catch {
        this.insights = {
          totals: {},
          averages: {},
          counts: {},
          rates: {},
        };
      } finally {
        this.insightsLoading = false;
      }
    },

    async loadLoans(page = null) {
      this.error = "";
      this.pageSuccess = "";
      this.loadingLoans = true;

      try {
        if (page != null) this.filters.page = page;

        const { meta, loans } = await loanService.list({
          user_id: this.filters.user_id || undefined,
          status: this.filters.status || undefined,
          per_page: this.filters.per_page || 15,
          page: this.filters.page || 1,
        });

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
      this.error = "";
      this.pageSuccess = "";
      this.filters = { user_id: "", status: "", q: "", per_page: 15, page: 1 };
      this.resetDisburseDraft();
      this.resetMigrationDraft();
      await this.refreshAll(1);
    },

    async goPage(p) {
      if (!p || p < 1) return;
      await this.loadLoans(p);
    },

    async onMemberFilterChanged() {
      this.error = "";
      this.pageSuccess = "";
      this.resetDisburseDraft(true);
      this.resetMigrationDraft();
      this.filters.page = 1;
      await this.refreshAll(1);
    },

    openLoanDetails(loan) {
      this.detailLoan = loan;
      this.showModal("loanDetailsModal");
    },

    // Disburse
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
      this.disburseForm.interest_rate = 5;
      this.disburseForm.interest_basis = "flat_upfront";
      this.disburseForm.interest_term_months = null;
      this.disburseForm.rate_notes = "";
      this.disburseForm.repayment_mode = "once";
      this.disburseForm.duration_months = 12;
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

      if (!this.canCheckEligibility) {
        this.drawerError = "Please fill the required fields first.";
        return;
      }

      const repaymentMode = this.disburseForm.repayment_mode || "once";
      this.eligibilityLoading = true;

      try {
        this.disbursePreview = await loanService.disbursePreview({
          user_id: Number(this.filters.user_id || 0),
          principal: Number(this.disburseForm.principal || 0),
          interest_rate: Number(this.disburseForm.interest_rate || 0),
          interest_basis: "flat_upfront",
          interest_term_months: null,
          repayment_mode: repaymentMode,
          duration_months: Number(this.disburseForm.duration_months || 1),
          due_date:
            repaymentMode === "once" ? this.disburseForm.due_date : null,
        });

        this.disburseStep = 2;
      } catch (e) {
        this.disbursePreview = {
          allowed: false,
          reason:
            e?.response?.data?.message || "Failed to load disburse preview.",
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

      const repaymentMode = this.disburseForm.repayment_mode || "once";
      this.disbursing = true;

      try {
        const result = await loanService.disburse({
          user_id: Number(this.filters.user_id || 0),
          principal: Number(this.disburseForm.principal),
          due_date:
            repaymentMode === "once" ? this.disburseForm.due_date : null,
          repayment_mode: repaymentMode,
          duration_months: Number(this.disburseForm.duration_months || 1),
          interest_rate: Number(this.disburseForm.interest_rate || 0),
          interest_basis: "flat_upfront",
          interest_term_months: null,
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

        this.pageSuccess = result?.message || "Loan disbursed successfully.";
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

    // Migration
    openMigrateDrawer() {
      this.migrationError = "";
      this.migrationSuccess = "";
      this.migrationPreview = null;

      if (!Number(this.filters.user_id || 0)) {
        this.migrationError = "Please select a member in filters first.";
        return;
      }

      uiService.showOffcanvas("migrateDrawer");
    },

    resetMigrationDraft({ keepMessages = false } = {}) {
      if (!keepMessages) {
        this.migrationError = "";
        this.migrationSuccess = "";
      }

      this.migrationPreview = null;

      this.migrationForm = {
        issued_date: formatService.ymd(new Date()),
        due_date: formatService.ymd(new Date()),
        repayment_mode: "once",
        duration_months: 12,

        original_principal: "",
        interest_rate: 5,
        interest_basis: "flat_upfront",
        interest_term_months: null,

        interest_deducted_upfront: true,

        monthly_installment: "",
        paid_installments_count: 0,
        opening_outstanding_total: "",

        migration_reference: "",
        migration_notes: "",
      };
    },

    cleanedMigrationPayload() {
      const repaymentMode = this.migrationForm.repayment_mode || "once";
      const payload = {
        issued_date: this.migrationForm.issued_date || null,
        due_date: this.migrationForm.due_date || null,
        repayment_mode: repaymentMode,
        duration_months: Number(this.migrationForm.duration_months || 1),

        original_principal: Number(this.migrationForm.original_principal || 0),
        original_interest_amount: this.autoOriginalInterest,
        original_total_payable: this.autoOriginalTotalPayable,

        interest_rate: Number(this.migrationForm.interest_rate || 0),
        interest_basis: "flat_upfront",
        interest_term_months: null,

        migration_reference:
          (this.migrationForm.migration_reference || "").trim() || null,
        migration_notes:
          (this.migrationForm.migration_notes || "").trim() || null,
      };

      if (repaymentMode === "installment") {
        payload.monthly_installment = Number(
          this.migrationForm.monthly_installment || 0,
        );
        payload.paid_installments_count = Number(
          this.migrationForm.paid_installments_count || 0,
        );
        payload.already_paid_interest = this.autoOriginalInterest;
        payload.outstanding_interest = 0;

        if (Number(this.migrationForm.opening_outstanding_total || 0) > 0) {
          payload.opening_outstanding_total = Number(
            this.migrationForm.opening_outstanding_total || 0,
          );
        }
      } else {
        payload.already_paid_principal = this.autoAlreadyPaidPrincipal;
        payload.already_paid_interest = this.autoAlreadyPaidInterest;
        payload.already_paid_total = this.autoAlreadyPaidTotal;
        payload.outstanding_principal = this.autoOutstandingPrincipal;
        payload.outstanding_interest = this.autoOutstandingInterest;

        if (Number(this.migrationForm.opening_outstanding_total || 0) > 0) {
          payload.opening_outstanding_total = Number(
            this.migrationForm.opening_outstanding_total || 0,
          );
        }
      }

      return payload;
    },

    async previewMigration() {
      this.migrationError = "";
      this.migrationSuccess = "";
      this.migrationPreview = null;

      if (!this.canPreviewMigration) {
        this.migrationError =
          "Please fill the required migration fields first.";
        return;
      }

      this.migrationPreviewLoading = true;
      try {
        this.migrationPreview = await loanService.migrationPreview({
          member_id: Number(this.filters.user_id || 0),
          ...this.cleanedMigrationPayload(),
        });
      } catch (e) {
        this.migrationError =
          e?.response?.data?.message || "Failed to preview migration.";
      } finally {
        this.migrationPreviewLoading = false;
      }
    },

    async submitMigration() {
      this.migrationError = "";
      this.migrationSuccess = "";

      if (!this.canSubmitMigration) {
        this.migrationError =
          "Preview and balanced figures are required before import.";
        return;
      }

      this.migrating = true;
      try {
        const result = await loanService.migrateLoan({
          member_id: Number(this.filters.user_id || 0),
          ...this.cleanedMigrationPayload(),
        });

        this.pageSuccess = result?.message || "Loan imported successfully.";
        this.migrationSuccess = this.pageSuccess;

        uiService.hideOffcanvas("migrateDrawer");
        this.resetMigrationDraft({ keepMessages: true });
        await this.refreshAll(this.meta.current_page || 1);
      } catch (e) {
        this.migrationError =
          e?.response?.data?.message || "Failed to import loan.";
      } finally {
        this.migrating = false;
      }
    },

    // Repay
    async openRepay(loan) {
  this.repayLoan = loan;
  this.resetRepayForm();

  this.repayLoadingPreview = true;

  try {
    this.repayPreview = await loanService.repayPreview(loan.id);
    this.selectDefaultRepayOption();
  } catch (e) {
    this.repayPreview = null;
    this.repayError =
      e?.response?.data?.message || "Failed to load repayment preview.";

    // Fallback from loan list data
    this.selectDefaultRepayOption();
  } finally {
    this.repayLoadingPreview = false;
  }

  this.showModal("repayModal");
},

    async submitRepay() {
  this.repayError = "";
  this.repaySuccess = "";
  this.repayResult = null;

  if (!this.repayLoan?.id) return;

  const amount = Number(this.repayForm.amount || 0);
  const outstanding = Number(this.repayOutstandingTotal || 0);

  if (this.repayValidationMessage) {
    this.repayError = this.repayValidationMessage;
    return;
  }

  if (amount > outstanding) {
    this.repayError = "Extra repayment amount is not allowed. Record contribution separately.";
    return;
  }

  if (this.isInstallmentRepayLoan) {
    const valid = this.repayOptions.some(
      (o) => Math.abs(Number(o.amount) - amount) <= 0.0001
    );

    if (!valid) {
      this.repayError =
        "Invalid installment repayment amount. Please choose one of the allowed options.";
      return;
    }
  }

  this.repaying = true;

  try {
    this.repayResult = await loanService.repay(this.repayLoan.id, {
      amount,
      paid_date: this.repayForm.paid_date,
    });

    this.repaySuccess = this.repayResult?.message || "Repayment recorded.";

    await this.refreshAll(this.meta.current_page || 1);

    // Refresh preview after successful repayment
    try {
      this.repayPreview = await loanService.repayPreview(this.repayLoan.id);
      this.selectDefaultRepayOption();
    } catch {
      // If loan is completed, preview may no longer be available. Safe to ignore.
    }
  } catch (e) {
    this.repayError =
      e?.response?.data?.message || "Failed to record repayment.";
  } finally {
    this.repaying = false;
  }
},
  },

  async mounted() {
    await this.loadMembers();
    await this.refreshAll(1);
  },
};
</script>

<style scoped>
.admin-loans-view {
  color: #0f172a;
}

.loans-hero {
  padding: 24px 22px;
  border-radius: 24px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: linear-gradient(
    135deg,
    rgba(59, 130, 246, 0.14),
    rgba(16, 185, 129, 0.1)
  );
}

.loans-hero h3 {
  color: #0f172a;
}

.loans-hero .text-muted {
  color: #475569;
}

.kpi-card {
  position: relative;
  border-radius: 20px;
  background: linear-gradient(180deg, #ffffff, #f8fafc);
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 22px 45px rgba(15, 23, 42, 0.08);
}

.kpi-card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 5px;
  background: linear-gradient(90deg, #3b82f6, #14b8a6);
}

.kpi-card--amber::before,
.kpi-card--yellow::before {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
}

.kpi-card--blue::before {
  background: linear-gradient(90deg, #3b82f6, #38bdf8);
}

.kpi-card--green::before {
  background: linear-gradient(90deg, #10b981, #34d399);
}

.kpi-icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  font-size: 20px;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
}

.kpi-icon.bg-light {
  background: rgba(248, 250, 252, 0.95);
}

.kpi-icon.text-success {
  background: rgba(22, 163, 74, 0.12);
}

.kpi-icon.text-warning {
  background: rgba(249, 115, 22, 0.12);
}

.kpi-icon.text-primary {
  background: rgba(37, 99, 235, 0.12);
}

.card.shadow-sm.border-0 {
  border-radius: 20px;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.card.shadow-sm.border-0:hover {
  transform: translateY(-1px);
  box-shadow: 0 18px 34px rgba(15, 23, 42, 0.08);
}

.card-header.bg-white {
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}

.table-wrap {
  max-height: 70vh;
}

.table-responsive {
  border-radius: 20px;
  overflow: hidden;
}

.table thead {
  background: rgba(59, 130, 246, 0.08);
}

.table thead th {
  border-bottom: 0;
  color: #1e40af;
  font-weight: 600;
}

.table tbody tr:hover {
  background: rgba(15, 23, 42, 0.04);
}

.modal-rounded {
  border-radius: 20px;
}

.pill {
  text-transform: capitalize;
}

.input-group-text,
.form-control,
.form-select,
.btn-outline-primary,
.btn-outline-warning,
.btn-outline-secondary,
.btn-primary,
.btn-outline-dark {
  border-radius: 14px;
}

.offcanvas {
  border-radius: 24px 0 0 24px;
}
.repay-option {
  cursor: pointer;
  background: #ffffff;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.repay-option:hover {
  border-color: rgba(13, 110, 253, 0.45) !important;
  background: #f8fbff;
}

.repay-option.selected {
  border-color: rgba(13, 110, 253, 0.85) !important;
  background: #eef6ff;
  box-shadow: 0 0 0 3px rgba(13, 110, 253, 0.08);
}
</style>
