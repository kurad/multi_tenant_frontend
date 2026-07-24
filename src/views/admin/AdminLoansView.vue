<template>
  <div class="admin-loans-view">
    <!-- Header -->
    <div
      class="loans-hero d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4"
    >
      <div>
        <h3 class="fw-bold mb-1">Loans Management</h3>
        <div class="text-muted small">
          Disburse new loans, record repayments,
          loans top up, and monitor risk signals.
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
          <div class="col-12 col-md-6 col-lg-5">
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
          <div class="col-12 col-lg-5">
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
              <option :value="25">25</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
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
    <!-- Loan status tabs -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body py-2">
        <div
          class="d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <ul class="nav nav-pills compact-tabs">
            <li class="nav-item">
              <button
                class="nav-link"
                :class="{ active: activeLoanTab === 'active' }"
                type="button"
                @click="switchLoanTab('active')"
                :disabled="loadingLoans || insightsLoading"
              >
                <i class="bi bi-activity me-1"></i>
                Active Loans
                <span
                  class="badge ms-1"
                  :class="
                    activeLoanTab === 'active'
                      ? 'text-bg-light text-primary'
                      : 'text-bg-secondary'
                  "
                >
                  {{ insights?.counts?.active || 0 }}
                </span>
              </button>
            </li>

            <li class="nav-item">
              <button
                class="nav-link"
                :class="{ active: activeLoanTab === 'completed' }"
                type="button"
                @click="switchLoanTab('completed')"
                :disabled="loadingLoans || insightsLoading"
              >
                <i class="bi bi-check2-circle me-1"></i>
                Completed Loans
                <span
                  class="badge ms-1"
                  :class="
                    activeLoanTab === 'completed'
                      ? 'text-bg-light text-primary'
                      : 'text-bg-secondary'
                  "
                >
                  {{ insights?.counts?.completed || 0 }}
                </span>
              </button>
            </li>
          </ul>

          <div class="small text-muted">
            Current view:
            <strong class="text-capitalize">{{ activeLoanTab }}</strong>
          </div>
        </div>
      </div>
    </div>
    <!-- Loans table -->
    <div class="card shadow-sm border-0 loans-table-card">
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-2"
      >
        <div>
          <div class="fw-semibold">Loans</div>
          <div class="text-muted small">
            Showing <strong>{{ meta.from || 0 }}</strong
            >–<strong>{{ meta.to || 0 }}</strong> of
            <strong>{{ meta.total || 0 }}</strong>
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <span class="badge text-bg-light border">
            Page {{ meta.current_page || 1 }} / {{ meta.last_page || 1 }}
          </span>

          <button
            class="btn btn-outline-secondary btn-sm compact-btn"
            @click="goPage(meta.current_page - 1)"
            :disabled="!meta.prev_page_url || loadingLoans"
          >
            <i class="bi bi-chevron-left"></i>
          </button>

          <button
            class="btn btn-outline-secondary btn-sm compact-btn"
            @click="goPage(meta.current_page + 1)"
            :disabled="!meta.next_page_url || loadingLoans"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive loans-table-wrap">
          <table class="table table-hover align-middle mb-0 loans-table">
            <thead>
              <tr>
                <th>Loan</th>
                <th>Member</th>
                <th class="text-end">Principal</th>
                <th class="text-end">Outstanding</th>
                <th>Schedule</th>
                <th>Status</th>
                <th class="text-end">Action</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="l in visibleLoans" :key="l.id">
                <!-- Loan -->
                <td>
                  <div class="fw-bold">#{{ l.id }}</div>
                  <div class="d-flex flex-wrap gap-1 mt-1">
                    <span
                      class="badge rounded-pill text-bg-light border text-capitalize"
                    >
                      {{ l.repayment_mode || "once" }}
                    </span>

                    <span
                      v-if="l.is_migrated"
                      class="badge rounded-pill text-bg-warning"
                    >
                      Migrated
                    </span>

                    <span
                      v-if="l.is_top_up || l.base_loan_id"
                      class="badge rounded-pill text-bg-info"
                    >
                      Top-up
                    </span>
                  </div>
                </td>

                <!-- Member -->
                <td class="member-cell">
                  <div class="fw-semibold text-truncate member-name">
                    {{ l.user?.name || "—" }}
                  </div>
                  <div class="text-muted small text-truncate">
                    {{ l.user?.phone || l.user?.email || "No contact" }}
                  </div>
                </td>

                <!-- Principal -->
                <td class="text-end">
                  <div class="fw-semibold">{{ fmt(l.principal) }}</div>
                  <div class="text-muted mini-text">RWF</div>
                </td>

                <!-- Outstanding -->
                <td class="text-end">
                  <div
                    class="fw-bold"
                    :class="
                      outstandingOf(l) > 0 ? 'text-danger' : 'text-success'
                    "
                  >
                    {{ fmt(outstandingOf(l)) }}
                  </div>
                  <div class="text-muted mini-text">
                    of {{ fmt(l.total_payable) }}
                  </div>
                </td>

                <!-- Schedule -->
                <td>
                  <div class="fw-semibold">
                    {{ niceDate(l.due_date) || "—" }}
                  </div>

                  <div class="d-flex flex-wrap gap-1 mt-1">
                    <span
                      class="badge rounded-pill"
                      :class="
                        isOverdue(l) ? 'text-bg-danger' : 'text-bg-light border'
                      "
                    >
                      {{ isOverdue(l) ? "Overdue" : "On track" }}
                    </span>

                    <span
                      v-if="
                        l.repayment_mode === 'installment' &&
                        Number(l.monthly_installment || 0) > 0
                      "
                      class="badge rounded-pill text-bg-light border"
                    >
                      {{ fmt(l.monthly_installment) }}/mo
                    </span>
                  </div>
                </td>

                <!-- Status -->
                <td>
                  <span
                    class="badge rounded-pill status-pill"
                    :class="statusBadge(l.status)"
                  >
                    {{ l.status }}
                  </span>
                </td>

                <!-- Actions -->
                <td class="text-end action-cell">
                  <div class="action-menu-wrap">
                    <button
                      class="btn btn-light btn-sm border compact-action-btn"
                      type="button"
                      @click.stop="toggleActionMenu(l.id)"
                      title="Actions"
                    >
                      <i class="bi bi-three-dots-vertical"></i>
                    </button>

                    <div
                      v-if="actionMenuLoanId === l.id"
                      class="loan-action-menu shadow-sm"
                      @click.stop
                    >
                      <button
                        class="loan-action-item"
                        @click="handleAction('view', l)"
                      >
                        <i class="bi bi-eye me-2"></i>View details
                      </button>

                      <button
                        class="loan-action-item"
                        @click="handleAction('repay', l)"
                        :disabled="l.status !== 'active'"
                      >
                        <i class="bi bi-box-arrow-in-down-left me-2"></i>Record
                        repayment
                      </button>

                      <button
                        class="loan-action-item"
                        @click="handleAction('topup', l)"
                        :disabled="
                          l.status !== 'active' ||
                          (l.repayment_mode || 'once') !== 'installment'
                        "
                      >
                        <i class="bi bi-plus-square me-2"></i>Top up
                      </button>

                      <div class="loan-action-divider"></div>

                      <button
                        class="loan-action-item text-danger"
                        @click="handleAction('correct', l)"
                        :disabled="l.status !== 'active'"
                      >
                        <i class="bi bi-tools me-2"></i>Correct loan
                      </button>
                    </div>
                  </div>
                </td>
              </tr>

              <tr v-if="loadingLoans">
                <td colspan="7" class="text-center text-muted py-4">
                  <span class="spinner-border spinner-border-sm me-2"></span>
                  Loading loans…
                </td>
              </tr>

              <tr v-if="!loadingLoans && visibleLoans.length === 0">
                <td colspan="7" class="text-center text-muted py-4">
                  <div class="fw-semibold">No loans found</div>
                  <div class="small">
                    Try changing the filters or refreshing the page.
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div
        class="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-2"
      >
        <div class="small text-muted">
          Imported loans should reflect real existing balances, not new cash
          disbursements.
        </div>

        <div class="d-flex gap-2 align-items-center">
          <button
            class="btn btn-outline-secondary btn-sm compact-btn"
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
            class="btn btn-outline-secondary btn-sm compact-btn"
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
        </div>
        <button
          type="button"
          class="btn-close"
          data-bs-dismiss="offcanvas"
        ></button>
      </div>

      <div class="offcanvas-body">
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
                {{ rateHelpText }}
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

    <!-- Loan Correction Modal -->
    <div
      class="modal fade"
      id="loanCorrectionModal"
      tabindex="-1"
      aria-hidden="true"
    >
      <div class="modal-dialog modal-dialog-centered modal-xl">
        <div class="modal-content modal-rounded">
          <div class="modal-header">
            <div>
              <h5 class="modal-title">Correct Loan</h5>
              <div class="text-muted small" v-if="correctionLoan">
                Loan #{{ correctionLoan.id }} —
                {{ correctionLoan.user?.name || "—" }}
              </div>
            </div>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
              :disabled="correctionSaving"
            ></button>
          </div>

          <div class="modal-body">
            <div v-if="correctionError" class="alert alert-danger py-2">
              <i class="bi bi-exclamation-triangle me-1"></i
              >{{ correctionError }}
            </div>

            <div v-if="correctionSuccess" class="alert alert-success py-2">
              <i class="bi bi-check-circle me-1"></i>{{ correctionSuccess }}
            </div>

            <div
              v-if="correctionLoan"
              class="border rounded-3 p-3 bg-light mb-3"
            >
              <div
                class="d-flex flex-wrap justify-content-between gap-2 align-items-start mb-2"
              >
                <div>
                  <div class="fw-semibold">Current wrong loan</div>
                  <div class="text-muted small">
                    Status:
                    <strong class="text-capitalize">{{
                      correctionLoan.status
                    }}</strong>
                    <span
                      v-if="correctionLoan.is_migrated"
                      class="badge text-bg-warning ms-2"
                      >Migrated</span
                    >
                  </div>
                </div>
                <div class="text-end small">
                  <div class="text-muted">Outstanding</div>
                  <div class="fw-bold text-danger">
                    {{ fmt(outstandingOf(correctionLoan)) }} RWF
                  </div>
                </div>
              </div>

              <div class="row g-2 small">
                <div class="col-md-3">
                  <div class="text-muted">Principal</div>
                  <div class="fw-semibold">
                    {{ fmt(correctionLoan.principal) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">Interest</div>
                  <div class="fw-semibold">
                    {{ fmt(loanInterest(correctionLoan)) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">Total payable</div>
                  <div class="fw-semibold">
                    {{ fmt(correctionLoan.total_payable) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">Mode</div>
                  <div class="fw-semibold text-capitalize">
                    {{ correctionLoan.repayment_mode || "once" }}
                  </div>
                </div>
              </div>
            </div>

            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label small text-muted mb-1"
                  >Correct principal</label
                >
                <input
                  v-model.number="correctionForm.principal"
                  type="number"
                  min="1"
                  step="0.01"
                  class="form-control form-control-sm"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label small text-muted mb-1"
                  >Duration months</label
                >
                <input
                  v-model.number="correctionForm.duration_months"
                  type="number"
                  min="1"
                  max="36"
                  class="form-control form-control-sm"
                />
                <div class="form-text">
                  Auto rate from group rules: {{ rateHelpText }}
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label small text-muted mb-1"
                  >Interest rate (%)</label
                >
                <input
                  v-model.number="correctionForm.interest_rate"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control form-control-sm"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label small text-muted mb-1"
                  >Interest basis</label
                >
                <select
                  v-model="correctionForm.interest_basis"
                  class="form-select form-select-sm"
                >
                  <option value="flat_upfront">Once-off upfront</option>
                  <option value="per_year">Per year</option>
                  <option value="per_month">Per month</option>
                  <option value="per_term">Per term</option>
                </select>
              </div>

              <div
                class="col-md-4"
                v-if="correctionForm.interest_basis === 'per_term'"
              >
                <label class="form-label small text-muted mb-1"
                  >Interest term months</label
                >
                <input
                  v-model.number="correctionForm.interest_term_months"
                  type="number"
                  min="1"
                  class="form-control form-control-sm"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label small text-muted mb-1"
                  >Repayment mode</label
                >
                <select
                  v-model="correctionForm.repayment_mode"
                  class="form-select form-select-sm"
                >
                  <option value="once">Once</option>
                  <option value="installment">Installment</option>
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label small text-muted mb-1"
                  >Issued date</label
                >
                <input
                  v-model="correctionForm.issued_date"
                  type="date"
                  class="form-control form-control-sm"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label small text-muted mb-1">Due date</label>
                <input
                  v-model="correctionForm.due_date"
                  type="date"
                  class="form-control form-control-sm"
                />
              </div>

              <div
                class="col-md-4"
                v-if="correctionForm.repayment_mode === 'installment'"
              >
                <label class="form-label small text-muted mb-1"
                  >Paid installments count</label
                >
                <input
                  v-model.number="correctionForm.paid_installments_count"
                  type="number"
                  min="0"
                  class="form-control form-control-sm"
                />
                <div class="form-text">
                  Use 0 for new wrong loans. For imported loans, enter already
                  paid count if applicable.
                </div>
              </div>

              <div class="col-md-12" v-if="correctionLoan?.is_migrated">
                <label class="form-label small text-muted mb-1"
                  >Migration reference</label
                >
                <input
                  v-model="correctionForm.migration_reference"
                  type="text"
                  class="form-control form-control-sm"
                />
              </div>

              <div class="col-md-12">
                <label class="form-label small text-muted mb-1"
                  >Correction reason</label
                >
                <textarea
                  v-model="correctionForm.reason"
                  rows="3"
                  class="form-control form-control-sm"
                  placeholder="Example: Wrong principal was entered during loan creation."
                ></textarea>
              </div>

              <div class="col-md-12" v-if="correctionLoan?.is_migrated">
                <label class="form-label small text-muted mb-1"
                  >Additional migration notes</label
                >
                <textarea
                  v-model="correctionForm.migration_notes"
                  rows="2"
                  class="form-control form-control-sm"
                ></textarea>
              </div>
            </div>

            <div
              v-if="correctionPreview"
              class="border rounded-3 bg-light p-3 mt-3 small"
            >
              <div
                class="d-flex justify-content-between flex-wrap gap-2 align-items-center mb-2"
              >
                <div class="fw-semibold">Correction Preview</div>
                <span class="badge text-bg-light border"
                  >Cash impact:
                  {{ correctionPreview.cash_impact ? "Yes" : "No" }}</span
                >
              </div>

              <div class="row g-2">
                <div class="col-md-3">
                  <div class="text-muted">Old outstanding</div>
                  <div class="fw-bold text-danger">
                    {{ fmt(correctionPreview.old?.outstanding || 0) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">New principal</div>
                  <div class="fw-bold">
                    {{ fmt(correctionPreview.new?.principal || 0) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">New interest</div>
                  <div class="fw-bold">
                    {{ fmt(correctionPreview.new?.interest_amount || 0) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">New total payable</div>
                  <div class="fw-bold text-primary">
                    {{ fmt(correctionPreview.new?.total_payable || 0) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">Difference</div>
                  <div
                    class="fw-bold"
                    :class="
                      Number(correctionPreview.difference || 0) >= 0
                        ? 'text-danger'
                        : 'text-success'
                    "
                  >
                    {{ fmt(correctionPreview.difference || 0) }} RWF
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">Repayment mode</div>
                  <div class="fw-semibold text-capitalize">
                    {{ correctionPreview.new?.repayment_mode || "once" }}
                  </div>
                </div>
                <div
                  class="col-md-3"
                  v-if="correctionPreview.new?.monthly_installment"
                >
                  <div class="text-muted">Monthly installment</div>
                  <div class="fw-semibold">
                    {{ fmt(correctionPreview.new.monthly_installment) }} RWF
                  </div>
                </div>
                <div
                  class="col-md-3"
                  v-if="correctionPreview.new?.remaining_installments_count"
                >
                  <div class="text-muted">Remaining installments</div>
                  <div class="fw-semibold">
                    {{ correctionPreview.new.remaining_installments_count }}
                  </div>
                </div>
                <div class="col-md-3">
                  <div class="text-muted">Net disbursed</div>
                  <div class="fw-bold text-success">
                    {{ fmt(correctionPreview.new?.net_disbursed || 0) }} RWF
                  </div>
                </div>
              </div>

              <div class="alert alert-info mt-3 mb-0 py-2">
                {{
                  correctionPreview.message ||
                  "This correction will not create a real repayment."
                }}
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary btn-sm"
              data-bs-dismiss="modal"
              :disabled="correctionSaving"
            >
              Cancel
            </button>

            <button
              class="btn btn-outline-primary btn-sm"
              @click="previewCorrection"
              :disabled="
                correctionLoading || correctionSaving || !canPreviewCorrection
              "
            >
              <span
                v-if="correctionLoading"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              <i v-else class="bi bi-eye me-1"></i>Preview
            </button>

            <button
              class="btn btn-danger btn-sm"
              @click="submitCorrection"
              :disabled="correctionSaving || !correctionPreview"
            >
              <span
                v-if="correctionSaving"
                class="spinner-border spinner-border-sm me-2"
              ></span>
              <i v-else class="bi bi-check2-circle me-1"></i>Confirm Correction
            </button>
          </div>
        </div>
      </div>
    </div>

    <LoanDisburseDrawer
      ref="disburseDrawer"
      :selected-member="selectedMember"
      :members="members"
      @created="onDisbursementCreated"
    />

    <TopUpModal ref="topUpModal" @created="onTopUpModalCreated" />
    <LoanRepayModal ref="repayModal" @saved="onRepaymentSaved" />
  </div>
</template>

<script>
import { getUser } from "@/services/auth";
import { memberService } from "@/services/memberService";
import { loanService } from "@/services/loanService";
import { formatService } from "@/services/formatService";
import { uiService } from "@/services/uiService";
import { getGroupRules } from "@/services/groupRules";
import TopUpModal from "@/components/loans/TopUpModal.vue";
import LoanRepayModal from "@/components/loans/LoanRepayModal.vue";
import LoanDisburseDrawer from "@/components/loans/LoanDisburseDrawer.vue";
export default {
  name: "AdminLoans",
  components: { TopUpModal, LoanRepayModal, LoanDisburseDrawer },

  data() {
    const today = new Date();

    return {
      me: getUser(),
      error: "",
      pageSuccess: "",

      loadingGroupRules: false,
      groupRules: {
        loan_interest_rate_1_year: 5,
        loan_interest_rate_2_years: 6,
        loan_interest_rate_3_years: 9,
        loan_interest_default_rate: 9,
        loan_allow_manual_interest_rate: false,
        loan_interest_policy: "duration_based",
      },

      actionMenuLoanId: null,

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

      activeLoanTab: "active",

      filters: {
        user_id: "",
        status: "active",
        q: "",
        per_page: 25,
        page: 1,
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
      // Loan Correction
      correctionLoan: null,
      correctionLoading: false,
      correctionSaving: false,
      correctionError: "",
      correctionSuccess: "",
      correctionPreview: null,
      correctionForm: {
        principal: "",
        interest_rate: 5,
        interest_basis: "flat_upfront",
        interest_term_months: null,
        repayment_mode: "once",
        issued_date: formatService.ymd(today),
        due_date: formatService.ymd(today),
        duration_months: 12,
        paid_installments_count: 0,
        migration_reference: "",
        migration_notes: "",
        reason: "",
      },

      // Details
      detailLoan: null,
    };
  },

  computed: {
    loadingAny() {
      return (
        this.loadingGroupRules ||
        this.loadingMembers ||
        this.loadingLoans ||
        this.insightsLoading ||
        this.migrationPreviewLoading ||
        this.migrating ||
        this.correctionLoading ||
        this.correctionSaving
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

    rateHelpText() {
      return `1 year = ${this.rateForDuration(12)}%, 2 years = ${this.rateForDuration(24)}%, 3 years = ${this.rateForDuration(36)}%, above 3 years = ${this.rateForDuration(48)}%.`;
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
    previewEligibility() {
      return this.previewData?.eligibility || {};
    },

    previewTotals() {
      return this.previewData?.totals || {};
    },

    canSubmitMigration() {
      return (
        !!Number(this.filters.user_id || 0) &&
        !!this.migrationPreview &&
        !!this.migrationPreview.is_balanced &&
        !this.migrating
      );
    },

    canPreviewCorrection() {
      if (!this.correctionLoan?.id) return false;
      if (Number(this.correctionForm.principal || 0) <= 0) return false;

      const duration = Number(this.correctionForm.duration_months || 0);
      if (duration <= 0 || duration > 36) return false;
      if (!this.correctionForm.repayment_mode) return false;
      if (!this.correctionForm.issued_date) return false;
      if (!this.correctionForm.due_date) return false;

      if (this.correctionForm.repayment_mode === "installment") {
        const paid = Number(this.correctionForm.paid_installments_count || 0);
        if (paid < 0 || paid >= duration) return false;
      }

      return true;
    },
  },

  watch: {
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

    "correctionForm.duration_months"() {
      this.syncCorrectionRateFromDuration();
      this.correctionPreview = null;
    },

    "correctionForm.principal"() {
      this.correctionPreview = null;
    },

    "correctionForm.interest_rate"() {
      this.correctionPreview = null;
    },

    "correctionForm.interest_basis"() {
      this.correctionPreview = null;
    },

    "correctionForm.repayment_mode"() {
      this.correctionPreview = null;
    },

    "correctionForm.paid_installments_count"() {
      this.correctionPreview = null;
    },
  },

  methods: {
    showModal(id) {
      uiService.showModal(id);
    },
    async onRepaymentSaved(result) {
      this.pageSuccess = result?.message || "Repayment recorded successfully.";
      await this.refreshAll(this.meta.current_page || 1);
    },

    syncCorrectionRateFromDuration() {
      const duration = Number(this.correctionForm.duration_months || 0);
      if (duration > 36) {
        this.correctionForm.interest_rate = "";
        this.correctionError = "Maximum loan duration is 36 months.";
        return;
      }

      this.correctionError = "";
      this.correctionForm.interest_rate = this.rateForDuration(duration);
      if (!this.correctionForm.interest_basis) {
        this.correctionForm.interest_basis = "flat_upfront";
      }
    },

    resetCorrectionForm() {
      this.correctionError = "";
      this.correctionSuccess = "";
      this.correctionPreview = null;
      this.correctionLoading = false;
      this.correctionSaving = false;

      this.correctionForm = {
        principal: "",
        interest_rate: this.rateForDuration(12),
        interest_basis: "flat_upfront",
        interest_term_months: null,
        repayment_mode: "once",
        issued_date: this.toYmd(new Date()),
        due_date: this.toYmd(new Date()),
        duration_months: 12,
        paid_installments_count: 0,
        migration_reference: "",
        migration_notes: "",
        reason: "",
      };
    },
    async onDisbursementCreated(result) {
      this.pageSuccess = result?.message || "Loan disbursed successfully.";
      await this.refreshAll(1);
    },
    switchLoanTab(tab) {
      if (!["active", "completed"].includes(tab)) return;

      this.activeLoanTab = tab;
      this.filters.status = tab;
      this.filters.page = 1;

      this.applyFilters();
    },

    openCorrection(loan) {
      this.correctionLoan = loan;
      this.resetCorrectionForm();

      const duration = Number(loan?.duration_months || 12);

      this.correctionForm = {
        principal: Number(loan?.principal || 0) || "",
        interest_rate:
          Number(loan?.interest_rate ?? this.rateForDuration(duration)) ||
          this.rateForDuration(duration),
        interest_basis: loan?.interest_basis || "flat_upfront",
        interest_term_months: loan?.interest_term_months || null,
        repayment_mode: loan?.repayment_mode || "once",
        issued_date: loan?.issued_date || this.toYmd(new Date()),
        due_date: loan?.due_date || this.toYmd(new Date()),
        duration_months: duration,
        paid_installments_count: 0,
        migration_reference: loan?.is_migrated
          ? `Correction of migrated Loan #${loan.id}`
          : "",
        migration_notes: "",
        reason: "Wrong loan figures were entered and need correction.",
      };

      this.showModal("loanCorrectionModal");
    },

    cleanedCorrectionPayload() {
      return {
        principal: Number(this.correctionForm.principal || 0),
        interest_rate: Number(this.correctionForm.interest_rate || 0),
        interest_basis: this.correctionForm.interest_basis || "flat_upfront",
        interest_term_months:
          this.correctionForm.interest_basis === "per_term"
            ? Number(this.correctionForm.interest_term_months || 1)
            : null,
        repayment_mode: this.correctionForm.repayment_mode || "once",
        issued_date: this.correctionForm.issued_date || null,
        due_date: this.correctionForm.due_date || null,
        duration_months: Number(this.correctionForm.duration_months || 1),
        paid_installments_count: Number(
          this.correctionForm.paid_installments_count || 0,
        ),
        migration_reference:
          (this.correctionForm.migration_reference || "").trim() || null,
        migration_notes:
          (this.correctionForm.migration_notes || "").trim() || null,
        reason: (this.correctionForm.reason || "").trim(),
      };
    },
    toggleActionMenu(loanId) {
      this.actionMenuLoanId = this.actionMenuLoanId === loanId ? null : loanId;
    },

    closeActionMenu() {
      this.actionMenuLoanId = null;
    },

    handleAction(action, loan) {
      this.closeActionMenu();

      if (action === "view") {
        this.openLoanDetails(loan);
        return;
      }

      if (action === "repay") {
        this.openRepay(loan);
        return;
      }

      if (action === "topup") {
        this.openTopUp(loan);
        return;
      }

      if (action === "correct") {
        this.openCorrection(loan);
      }
    },

    async previewCorrection() {
      this.correctionError = "";
      this.correctionSuccess = "";
      this.correctionPreview = null;

      if (!this.canPreviewCorrection) {
        this.correctionError = "Please complete the correction fields first.";
        return;
      }

      this.correctionLoading = true;
      try {
        this.correctionPreview = await loanService.correctionPreview(
          this.correctionLoan.id,
          this.cleanedCorrectionPayload(),
        );
      } catch (e) {
        this.correctionError =
          e?.response?.data?.message ||
          Object.values(e?.response?.data?.errors || {})?.flat()?.[0] ||
          "Failed to preview loan correction.";
      } finally {
        this.correctionLoading = false;
      }
    },

    async submitCorrection() {
      this.correctionError = "";
      this.correctionSuccess = "";

      if (!this.correctionLoan?.id) return;
      if (!this.correctionPreview) {
        this.correctionError = "Please preview the correction before saving.";
        return;
      }
      if (
        !this.correctionForm.reason ||
        this.correctionForm.reason.trim().length < 5
      ) {
        this.correctionError = "Correction reason is required.";
        return;
      }

      this.correctionSaving = true;
      try {
        const result = await loanService.correctLoan(
          this.correctionLoan.id,
          this.cleanedCorrectionPayload(),
        );

        this.correctionSuccess =
          result?.message || "Loan corrected successfully.";
        this.pageSuccess = this.correctionSuccess;

        await this.refreshAll(this.meta.current_page || 1);

        setTimeout(() => {
          uiService.hideModal("loanCorrectionModal");
        }, 600);
      } catch (e) {
        this.correctionError =
          e?.response?.data?.message ||
          Object.values(e?.response?.data?.errors || {})?.flat()?.[0] ||
          "Failed to correct loan.";
      } finally {
        this.correctionSaving = false;
      }
    },

    rateForDuration(months) {
      const duration = Number(months || 0);

      if (duration <= 0) return "";

      const rules = this.groupRules || {};

      const rateValue = (value, fallback) => {
        const n = Number(value);
        return Number.isFinite(n) ? n : fallback;
      };

      if (duration <= 12) {
        return rateValue(
          rules.loan_interest_rate_1_year ?? rules.loan_interest_rate,
          5,
        );
      }

      if (duration <= 24) {
        return rateValue(rules.loan_interest_rate_2_years, 6);
      }

      if (duration <= 36) {
        return rateValue(rules.loan_interest_rate_3_years, 9);
      }

      return rateValue(rules.loan_interest_default_rate, 9);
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

    async loadGroupRules() {
      this.loadingGroupRules = true;

      try {
        const res = await getGroupRules();
        const data = res.data?.data || {};

        this.groupRules = {
          ...this.groupRules,
          ...data,
          loan_interest_rate_1_year: Number(
            data.loan_interest_rate_1_year ?? this.groupRules.loan_interest_rate_1_year,
          ),
          loan_interest_rate_2_years: Number(
            data.loan_interest_rate_2_years ?? this.groupRules.loan_interest_rate_2_years,
          ),
          loan_interest_rate_3_years: Number(
            data.loan_interest_rate_3_years ?? this.groupRules.loan_interest_rate_3_years,
          ),
          loan_interest_default_rate: Number(
            data.loan_interest_default_rate ?? this.groupRules.loan_interest_default_rate,
          ),
          loan_allow_manual_interest_rate: Boolean(
            data.loan_allow_manual_interest_rate,
          ),
        };

        this.syncMigrationRateFromDuration();
        this.syncCorrectionRateFromDuration();
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          "Failed to load group loan rules. Default rates are being shown.";
      } finally {
        this.loadingGroupRules = false;
      }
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

    resetFilters() {
      this.filters = {
        user_id: "",
        status: this.activeLoanTab,
        q: "",
        per_page: 25,
        page: 1,
      };

      this.refreshAll();
    },

    async goPage(p) {
      if (!p || p < 1) return;
      await this.loadLoans(p);
    },

    async onMemberFilterChanged() {
      this.error = "";
      this.pageSuccess = "";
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
      if (!this.selectedMember) {
        this.error = "Please select a member in filters first.";
        return;
      }

      this.$refs.disburseDrawer?.open();
    },
    async onDisbursementCreated(result) {
      this.pageSuccess = result?.message || "Loan disbursed successfully.";
      await this.refreshAll(1);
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
        interest_rate: this.rateForDuration(12),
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
      this.$refs.repayModal?.open(loan);
    },
  },
  async mounted() {
    document.addEventListener("click", this.closeActionMenu);
    await this.loadGroupRules();
    await this.loadMembers();
    await this.refreshAll();
  },

  beforeUnmount() {
    document.removeEventListener("click", this.closeActionMenu);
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

.repay-option.selected,
.correction-option.selected {
  border-color: rgba(13, 110, 253, 0.55) !important;
  background: rgba(13, 110, 253, 0.06);
}
.loans-table-card {
  border-radius: 1rem;
  overflow: hidden;
}

.loans-table-wrap {
  max-height: 68vh;
  overflow: auto;
}

.loans-table {
  font-size: 0.875rem;
}

.loans-table thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f8fafc;
  color: #64748b;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  font-weight: 700;
  border-bottom: 1px solid #e5e7eb;
  padding: 0.6rem 0.75rem;
  white-space: nowrap;
}

.loans-table tbody td {
  padding: 0.55rem 0.75rem;
  vertical-align: middle;
  border-bottom: 1px solid #f1f5f9;
}

.loans-table tbody tr:hover {
  background: #f8fafc;
}

.member-cell {
  min-width: 210px;
  max-width: 280px;
}

.member-name {
  max-width: 250px;
}

.mini-text {
  font-size: 0.72rem;
  line-height: 1.1;
}

.status-pill {
  min-width: 78px;
  text-transform: capitalize;
}

.compact-btn,
.compact-action-btn {
  border-radius: 0.65rem;
  min-width: 34px;
  min-height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.dropdown-menu {
  border-radius: 0.8rem;
  border: 1px solid #e5e7eb;
}

.dropdown-item {
  font-size: 0.85rem;
  padding: 0.5rem 0.85rem;
}

.dropdown-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.badge {
  font-weight: 600;
}
.compact-tabs {
  gap: 0.4rem;
}

.compact-tabs .nav-link {
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 700;
  color: #475569;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  padding: 0.45rem 0.8rem;
}

.compact-tabs .nav-link.active {
  color: #fff;
  background: #0d6efd;
  border-color: #0d6efd;
}

.compact-tabs .nav-link:disabled {
  opacity: 0.6;
}
.action-cell {
  position: relative;
  overflow: visible;
}

.action-menu-wrap {
  position: relative;
  display: inline-block;
}

.loan-action-menu {
  position: absolute;
  right: 0;
  top: 110%;
  z-index: 5000;
  min-width: 210px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 0.85rem;
  padding: 0.35rem;
}

.loan-action-item {
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  padding: 0.55rem 0.75rem;
  border-radius: 0.65rem;
  font-size: 0.85rem;
  color: #334155;
  display: flex;
  align-items: center;
}

.loan-action-item:hover:not(:disabled) {
  background: #f8fafc;
}

.loan-action-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.loan-action-divider {
  height: 1px;
  background: #e5e7eb;
  margin: 0.35rem 0;
}
</style>
