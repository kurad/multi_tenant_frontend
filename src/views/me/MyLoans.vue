<template>
  <div>
    <!-- Header -->
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">My Loans</h3>
        <div class="text-muted small">
          Outstanding balances, due dates, and your loan history (repayments
          recorded by admin/treasurer).
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Range:
            <strong class="ms-1">{{ filters.from }}</strong>
            <span class="mx-1">→</span>
            <strong>{{ filters.to }}</strong>
          </span>

          <span v-if="loadingAny" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2 align-items-end">
        <div>
          <label class="form-label small text-muted mb-1">From</label>
          <input
            v-model="filters.from"
            type="date"
            class="form-control form-control-sm"
          />
        </div>
        <div>
          <label class="form-label small text-muted mb-1">To</label>
          <input
            v-model="filters.to"
            type="date"
            class="form-control form-control-sm"
          />
        </div>

        <div class="d-flex gap-2" style="margin-top: 22px">
          <select
            v-model="statusFilter"
            class="form-select form-select-sm"
            style="width: 160px; height: 31px"
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="defaulted">Defaulted</option>
          </select>

          <button
            class="btn btn-outline-secondary btn-sm"
            style="height: 31px"
            @click="refreshAll"
            :disabled="loadingAny"
          >
            <i class="bi bi-arrow-repeat me-1"></i
            >{{ loadingAny ? "Loading..." : "Refresh" }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger d-flex align-items-start gap-2">
      <i class="bi bi-exclamation-triangle mt-1"></i>
      <div>{{ error }}</div>
    </div>

    <!-- KPIs -->
    <div class="row g-3 mb-3">
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Outstanding now</div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-2">
                    {{ fmt(summary.outstanding_now.total) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="small text-muted mt-2">
                  Principal:
                  <strong>{{ fmt(summary.outstanding_now.principal) }}</strong><br>
                  Interest:
                  <strong>{{ fmt(summary.outstanding_now.interest) }}</strong>
                </div>
              </div>
              <div class="kpi-icon bg-light text-warning">
                <i class="bi bi-bank"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Active loans</div>
                <div class="fs-3 fw-bold lh-1 mt-1">
                  {{ summary.counts_now.active_loans }}
                </div>
                <div class="text-muted small mt-2">Currently running</div>
              </div>
              <div class="kpi-icon bg-light text-primary">
                <i class="bi bi-lightning-charge"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Overdue loans</div>
                <div class="fs-3 fw-bold lh-1 mt-1">
                  {{ summary.counts_now.overdue_loans }}
                </div>
                <div class="text-muted small mt-2">Past due date</div>
              </div>
              <div class="kpi-icon bg-light text-danger">
                <i class="bi bi-exclamation-triangle"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Next due loan</div>
                <div v-if="nextDueFromLoans" class="mt-2">
                  <div class="fw-bold">
                    Loan #{{ nextDueFromLoans.loan_id }}
                    <span v-if="nextDueFromLoans.type === 'installment'">
                      <br>Inst #{{ nextDueFromLoans.installment_no }}
                    </span>
                  </div>
                  <div class="small text-muted mt-1">
                    Due <strong>{{ nextDueFromLoans.due_date }}</strong> <br>
                    <span v-if="nextDueFromLoans.type === 'installment'">
                      Amount
                      <strong>{{ fmt(nextDueFromLoans.remaining) }} </strong> RWF
                    </span>
                    <span v-else>
                      Outstanding
                      <strong>{{
                        fmt(nextDueFromLoans.outstanding_balance)
                      }} RWF</strong>
                      
                    </span>
                  </div>
                  <span
                    class="badge pill mt-2"
                    :class="dueBadge(nextDueFromLoans.due_date)"
                  >
                    {{ dueLabel(nextDueFromLoans.due_date) }}
                  </span>
                </div>
                <div v-else class="text-muted mt-2">—</div>
              </div>
              <div class="kpi-icon bg-light">
                <i class="bi bi-calendar2-check"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Loans table -->
    <div class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2"
      >
        <div>
          <strong>Loan List</strong>
          <div class="text-muted small">
            Progress = (Total payable - Outstanding) / Total payable
          </div>
        </div>

        <div class="text-muted small">
          Total: <strong>{{ loans.length }}</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive table-wrap">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light sticky-top">
              <tr>
                <th style="width: 8%">Loan</th>
                <th style="width: 10%">Issued</th>
                <th style="width: 14%">Mode</th>
                <th class="text-end" style="width: 12%">Principal</th>
                <th class="text-end" style="width: 10%">Interest</th>
                <th class="text-end" style="width: 12%">Total</th>
                <th style="width: 14%">Due</th>
                <th style="width: 10%">Status</th>
                <th style="width: 20%">Progress</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="l in loans" :key="l.id">
                <td class="fw-semibold">
                  <button
                    class="btn btn-link p-0 fw-semibold text-decoration-none"
                    @click="openDetails(l)"
                  >
                    #{{ l.id }}
                  </button>
                </td>

                <td class="text-muted">
                  {{ safeDate(l.issued_date) || safeDate(l.created_at) || "-" }}
                </td>

                <td>
                  <div class="fw-semibold text-capitalize">
                    {{ l.repayment_mode || "once" }}
                  </div>
                  <div
                    class="small text-muted"
                    v-if="(l.repayment_mode || 'once') === 'installment'"
                  >
                    
                    <span class="badge text-bg-light border">
                      <strong class="ms-1">{{ installmentsKpi.paid }}</strong> /
                      <strong>{{ installmentsKpi.total }} - Paid</strong>
                    </span>
                  </div>
                </td>

                <td class="text-end fw-semibold">{{ fmt(l.principal) }}</td>
                <td class="text-end">{{ fmt(interestOf(l)) }}</td>
                <td class="text-end fw-semibold">{{ fmt(l.total_payable) }}</td>

                <td>
                  <div class="fw-semibold">
                    {{ safeDate(l.due_date) || "—" }}
                  </div>
                  <div
                    class="small"
                    :class="
                      isOverdueDate(l.due_date) && l.status === 'active'
                        ? 'text-danger'
                        : 'text-muted'
                    "
                  >
                    {{
                      isOverdueDate(l.due_date) && l.status === "active"
                        ? "Overdue"
                        : "On track"
                    }}
                  </div>
                </td>

                <td>
                  <span class="badge pill" :class="loanStatusBadge(l.status)">{{
                    l.status
                  }}</span>
                </td>

                <td>
                  <div
                    class="d-flex justify-content-between small text-muted mb-1"
                  >
                    <span>Paid: </span>
                    <span class="fw-semibold"
                      >{{ fmt(paidAmount(l)) }} /
                      {{ fmt(l.total_payable) }}</span
                    >
                  </div>
                  <div
                    class="progress"
                    style="height: 10px; border-radius: 999px"
                  >
                    <div
                      class="progress-bar"
                      role="progressbar"
                      :style="{ width: progressPct(l) + '%' }"
                    ></div>
                  </div>
                  <div class="small text-muted mt-1">
                    Outstanding:
                    <strong>{{ fmt(l.outstanding?.total || 0) }}</strong> RWF
                  </div>
                </td>
              </tr>

              <tr v-if="loadingLoans">
                <td colspan="9" class="text-center text-muted py-4">
                  <span class="spinner-border spinner-border-sm me-2"></span
                  >Loading loans…
                </td>
              </tr>

              <tr v-if="!loadingLoans && loans.length === 0">
                <td colspan="9" class="text-center text-muted py-4">
                  No loans found
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-footer bg-white small text-muted">
        <i class="bi bi-info-circle me-1"></i>
        Repayments are recorded by <strong>admin/treasurer</strong>.
      </div>
    </div>

    <!-- Details modal (no extra API calls) -->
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

          <div class="modal-body" v-if="activeLoan">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div class="fw-semibold">Loan #{{ activeLoan.id }}</div>
                <div class="text-muted small">
                  Mode:
                  <strong class="text-capitalize">{{
                    activeLoan.repayment_mode || "once"
                  }}</strong>
                  <span
                    v-if="
                      (activeLoan.repayment_mode || 'once') === 'installment'
                    "
                  >
                    • Duration:
                    <strong>{{ activeLoan.duration_months || 1 }}</strong>
                    month(s) • Monthly:
                    <strong>{{
                      fmt(activeLoan.monthly_installment || 0)
                    }}</strong>
                    RWF
                  </span>
                </div>
              </div>
              <span
                class="badge pill"
                :class="loanStatusBadge(activeLoan.status)"
                >{{ activeLoan.status }}</span
              >
            </div>

            <hr class="my-3" />

            <div class="row g-2">
              <div class="col-md-4">
                <div class="text-muted small">Principal</div>
                <div class="fw-semibold">
                  {{ fmt(activeLoan.principal) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Interest</div>
                <div class="fw-semibold">
                  {{ fmt(interestOf(activeLoan)) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Total payable</div>
                <div class="fw-semibold">
                  {{ fmt(activeLoan.total_payable) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Outstanding</div>
                <div class="fw-semibold text-danger">
                  {{ fmt(activeLoan.outstanding?.total || 0) }} RWF
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Due date</div>
                <div class="fw-semibold">
                  {{ safeDate(activeLoan.due_date) || "—" }}
                </div>
              </div>
              <div class="col-md-4">
                <div class="text-muted small">Progress</div>
                <div class="fw-semibold">{{ progressPct(activeLoan) }}%</div>
              </div>
            </div>

            <div class="alert alert-info mt-3 mb-0">
              Installment breakdown is not available on member routes yet. If
              you want it, add a self route for installments (see suggestion
              below).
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
  </div>
</template>

<script>
import http from "@/services/http";
import { getUser } from "@/services/auth";
import { uiService } from "@/services/uiService";

export default {
  data() {
    const today = new Date();
    const start = new Date();
    start.setDate(1);

    return {
      me: getUser(),
      error: "",

      filters: {
        from: this.toYmd(start),
        to: this.toYmd(today),
      },

      statusFilter: "",

      loadingSummary: false,
      loadingLoans: false,

      summary: {
        outstanding_now: { total: 0, principal: 0, interest: 0 },
        counts_now: { active_loans: 0, completed_loans: 0, overdue_loans: 0 },
        next_due_loan: null,
      },

      loans: [],

      // details
      activeLoan: null,
    };
  },

  computed: {
    loadingAny() {
      return this.loadingSummary || this.loadingLoans;
    },
    nextDueFromLoans() {
      // choose earliest due among active loans
      const active = (this.loans || []).filter((l) => l.status === "active");

      let best = null;

      for (const l of active) {
        // if installment → use installments.next.due_date
        if (
          l.repayment_mode === "installment" &&
          l.installments?.next?.due_date
        ) {
          const due = String(l.installments.next.due_date).slice(0, 10);
          const candidate = {
            type: "installment",
            loan_id: l.id,
            due_date: due,
            remaining: Number(l.installments.next.remaining || 0),
            installment_no: l.installments.next.installment_no,
          };

          if (!best || new Date(candidate.due_date) < new Date(best.due_date))
            best = candidate;
        }

        // else once → use loan due_date
        if (l.repayment_mode !== "installment" && l.due_date) {
          const due = String(l.due_date).slice(0, 10);
          const candidate = {
            type: "loan",
            loan_id: l.id,
            due_date: due,
            outstanding_balance: Number(l.outstanding?.total || 0),
          };

          if (!best || new Date(candidate.due_date) < new Date(best.due_date))
            best = candidate;
        }
      }

      return best;
    },
    installmentsKpi() {
      const active = (this.loans || []).filter(
        (l) => l.status === "active" && l.repayment_mode === "installment",
      );

      const paid = active.reduce(
        (sum, l) => sum + Number(l.installments?.paid || 0),
        0,
      );
      const total = active.reduce(
        (sum, l) => sum + Number(l.installments?.total || 0),
        0,
      );

      return { paid, total };
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    toYmd(d) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    },

    safeDate(dt) {
      if (!dt) return null;
      const s = String(dt);
      return s.includes("T") ? s.slice(0, 10) : s.slice(0, 10);
    },

    isOverdueDate(dueDate) {
      if (!dueDate) return false;
      const due = new Date(String(dueDate).slice(0, 10));
      const today = new Date(this.toYmd(new Date()));
      return due < today;
    },

    dueBadge(dueDate) {
      if (!dueDate) return "text-bg-secondary";
      const due = new Date(String(dueDate).slice(0, 10));
      const today = new Date(this.toYmd(new Date()));
      const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
      if (diff < 0) return "text-bg-danger";
      if (diff <= 5) return "text-bg-warning";
      return "text-bg-success";
    },

    dueLabel(dueDate) {
      if (!dueDate) return "—";
      const due = new Date(String(dueDate).slice(0, 10));
      const today = new Date(this.toYmd(new Date()));
      const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
      if (diff < 0) return "Overdue";
      if (diff <= 5) return "Due soon";
      return "On track";
    },

    loanStatusBadge(status) {
      return (
        {
          active: "text-bg-primary",
          completed: "text-bg-success",
          defaulted: "text-bg-danger",
          pending: "text-bg-secondary",
          approved: "text-bg-info",
        }[status] || "text-bg-secondary"
      );
    },

    interestOf(loan) {
      const total = Number(loan?.total_payable || 0);
      const principal = Number(loan?.principal || 0);
      return Math.max(0, total - principal);
    },

    paidAmount(loan) {
      const total = Number(loan?.total_payable || 0);
      const outstanding = Number(loan?.outstanding?.total || 0);
      return Math.max(0, total - outstanding);
    },

    progressPct(loan) {
      const total = Number(loan?.total_payable || 0);
      if (total <= 0) return 0;
      const paid = this.paidAmount(loan);
      return Math.max(0, Math.min(100, Math.round((paid / total) * 100)));
    },

    async refreshAll() {
      this.error = "";
      await Promise.all([this.loadSummary(), this.loadLoans()]);
    },

    async loadSummary() {
      this.loadingSummary = true;
      try {
        const res = await http.get(`/members/${this.me.id}/loans/summary`, {
          params: { from: this.filters.from, to: this.filters.to },
        });
        this.summary = res.data?.data?.summary || this.summary;
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to load loan summary.";
      } finally {
        this.loadingSummary = false;
      }
    },

    async loadLoans() {
      this.loadingLoans = true;
      try {
        const res = await http.get(`/members/${this.me.id}/loans`, {
          params: {
            from: this.filters.from,
            to: this.filters.to,
            status: this.statusFilter || undefined,
          },
        });
        const list = res.data?.data || [];
        this.loans = Array.isArray(list) ? list : [];
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load loans.";
        this.loans = [];
      } finally {
        this.loadingLoans = false;
      }
    },

    openDetails(loan) {
      this.activeLoan = loan;
      uiService.showModal("loanDetailsModal");
    },
  },

  mounted() {
    this.refreshAll();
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
  max-height: 560px;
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
</style>
