<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <h3 class="fw-bold mb-0">My Dashboard</h3>
        <div class="text-muted small">
          Opening balance, contributions, loans, penalties and timeline
        </div>
      </div>

      <div class="d-flex gap-2 align-items-end">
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
        <button
          class="btn btn-outline-secondary btn-sm mt-4"
          @click="refreshAll"
        >
          <i class="bi bi-arrow-repeat me-1"></i>Refresh
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- KPI Cards -->
    <div class="row g-3 mb-3">
      <!-- Next due -->
      <div class="col-md-4">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Next Payment</div>

                <div v-if="nextDue" class="mt-1">
                  <!-- Primary: exact amount user should pay next (after forward credit) -->
                  <div class="d-flex align-items-end flex-wrap gap-2">
                    <div class="fs-3 fw-bold lh-1">
                      {{ fmt(nextPayAmount) }}
                    </div>
                    <div class="text-muted fw-semibold">RWF</div>

                    <span class="badge ms-1" :class="dueBadge(nextDue.hint)">
                      {{ dueLabel(nextDue.hint) }}
                    </span>
                  </div>

                  <!-- Secondary: due info -->
                  <div class="small text-muted mt-2">
                    Due on <strong>{{ nextDue.next_due_date }}</strong> • Period
                    <strong>{{ nextDue.next_due_period }}</strong>
                  </div>

                  <!-- Breakdown -->
                  <div class="d-flex flex-wrap gap-2 mt-2">
                    <span class="badge text-bg-light border">
                      Commitment:
                      <strong class="ms-1">{{ fmt(nextDueCommitment) }}</strong>
                    </span>

                    <span class="badge text-bg-light border">
                      Funded this period:
                      <strong class="ms-1">{{ fmt(nextDueFunded) }}</strong>
                    </span>

                    <span
                      class="badge text-bg-light border"
                      v-if="nextDueCredit > 0"
                    >
                      Forward credit:
                      <strong class="ms-1">{{ fmt(nextDueCredit) }}</strong>
                    </span>

                    <span class="badge text-bg-light border">
                      Days remaining:
                      <strong class="ms-1">{{ nextDue.days_remaining }}</strong>
                    </span>
                  </div>

                  <!-- Friendly messages -->
                  <div
                    v-if="nextPayAmount <= 0"
                    class="small text-success mt-2 fw-semibold"
                  >
                    <i class="bi bi-check-circle me-1"></i>
                    Fully funded (including any forward credit)
                    <span v-if="nextDue.paid_through_period">
                      • Covered through
                      <strong>{{ nextDue.paid_through_period }}</strong>
                    </span>
                  </div>

                  <div
                    v-else-if="nextDueCredit > 0"
                    class="small text-muted mt-2"
                  >
                    <i class="bi bi-info-circle me-1"></i>
                    Your forward credit reduced what you need to pay next.
                  </div>

                  <div
                    v-else-if="nextDueFunded > 0"
                    class="small text-muted mt-2"
                  >
                    <i class="bi bi-info-circle me-1"></i>
                    You already have
                    <strong>{{ fmt(nextDueFunded) }} RWF</strong> credited for
                    this period.
                  </div>
                </div>

                <div v-else class="text-muted mt-2">
                  —
                  <div v-if="nextDueError" class="small text-muted mt-1">
                    {{ nextDueError }}
                  </div>
                </div>
              </div>

              <div class="kpi-icon bg-light">
                <i class="bi bi-calendar-check"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Opening balance -->
      <div class="col-md-4">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Opening Balance</div>

                <div class="d-flex align-items-end flex-wrap gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ opening.set ? fmt(opening.amount) : "—" }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>

                <div class="small text-muted mt-2">
                  <span v-if="opening.set && opening.as_of_period">
                    As of <strong>{{ opening.as_of_period }}</strong>
                  </span>
                  <span v-else-if="opening.set">Recorded</span>
                  <span v-else>Not set yet</span>
                </div>
              </div>

              <div class="kpi-icon bg-light text-info">
                <i class="bi bi-wallet2"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Total contributions (all time) -->
      <div class="col-md-4">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Total Contributions</div>

                <div class="d-flex align-items-end flex-wrap gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(totalsAllTime.total_contributed) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>

                <div class="small text-muted mt-2">All-time total</div>
              </div>

              <div class="kpi-icon bg-light text-success">
                <i class="bi bi-pie-chart"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Profit credits -->
      <div class="col-md-4">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Profit Credits</div>

                <div class="d-flex align-items-end flex-wrap gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(summary.profit_credits) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>

                <div class="small text-muted mt-2">Profit allocated to you</div>
              </div>

              <div class="kpi-icon bg-light text-primary">
                <i class="bi bi-graph-up-arrow"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Loan outstanding -->
      <div class="col-md-4">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Loan Outstanding</div>

                <div class="d-flex align-items-end flex-wrap gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(outstanding.total) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>

                <div class="small text-muted mt-2">
                  Principal:
                  <span class="fw-semibold">{{
                    fmt(outstanding.principal)
                  }}</span>
                  <br> Interest:
                  <span class="fw-semibold">{{
                    fmt(outstanding.interest)
                  }}</span>
                </div>
                <div v-if="nextLoanDue?.due_date" class="small text-muted mt-2">
                  Next installment:
                  <strong>{{ nextLoanDue.due_date }}</strong>
                  <br>
                  Amount:
                  <strong>{{ fmt(nextLoanDue.amount_due) }}</strong> RWF
                </div>

                <div v-else class="small text-muted mt-2">
                  No upcoming installment found.
                </div>
              </div>

              <div class="kpi-icon bg-light text-warning">
                <i class="bi bi-bank"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- Unpaid penalties -->
      <div class="col-md-4">
        <div class="card kpi-card shadow-sm border-0 h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Unpaid Penalties</div>

                <div class="d-flex align-items-end flex-wrap gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">
                    {{ fmt(penaltiesSummary.unpaid_amount) }}
                  </div>
                  <div class="text-muted fw-semibold">RWF</div>

                  <span class="badge text-bg-danger ms-1">
                    {{ penaltiesSummary.unpaid_count }} unpaid
                  </span>
                </div>

                <div class="small text-muted mt-2">
                  All unpaid penalities.
                </div>
              </div>

              <div class="kpi-icon bg-light text-danger">
                <i class="bi bi-exclamation-octagon"></i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick links -->
    <div class="row g-3 mb-3">
      <div class="col-md-4">
        <div class="card shadow-sm border-0">
          <div class="card-header bg-white"><strong>Quick Links</strong></div>
          <div class="card-body">
            <div class="d-grid gap-2">
              <router-link to="/me/statement" class="btn btn-outline-primary">
                <i class="bi bi-file-earmark-text me-2"></i>My Statement
              </router-link>

              <router-link
                to="/me/contributions"
                class="btn btn-outline-success"
              >
                <i class="bi bi-cash-coin me-2"></i>My Contributions
              </router-link>

              <router-link to="/me/loans" class="btn btn-outline-warning">
                <i class="bi bi-bank me-2"></i>My Loans
              </router-link>

              <router-link to="/me/penalties" class="btn btn-outline-danger">
                <i class="bi bi-exclamation-triangle me-2"></i>My Penalties
              </router-link>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-8">
        <div class="card shadow-sm border-0">
          <div
            class="card-header bg-white d-flex justify-content-between align-items-center"
          >
            <strong>Repayment Breakdown (Period)</strong>
            <span class="text-muted small">Principal vs Interest</span>
          </div>
          <div class="text-muted small mt-2 m-1">
            Period: <strong>{{ filters.from }}</strong> →
            <strong>{{ filters.to }}</strong>
          </div>

          <div class="card-body">
            <div class="row g-3">
              <div class="col-md-6">
                <div class="stat">
                  <div class="text-muted small">Principal Repaid</div>

                  <div class="fw-bold fs-5">
                    {{ fmt(repay.principal_repaid) }}
                    <span class="text-muted fs-6">RWF</span>
                  </div>
                </div>
              </div>
              <div class="col-md-6">
                <div class="stat">
                  <div class="text-muted small">Interest Paid</div>
                  <div class="fw-bold fs-5">
                    {{ fmt(repay.interest_paid) }}
                    <span class="text-muted fs-6">RWF</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="col-md-12">
              <div class="stat mt-2">
                <div class="text-muted small">Total Repaid</div>
                <div class="fw-bold fs-5">
                  {{ fmt(loanTotals.total_repaid) }}
                  <span class="text-muted fs-6">RWF</span>
                </div>
              </div>
            </div>

            <div class="text-muted small mt-3">
              Tip: Paying earlier reduces late penalties and keeps your record
              clean.
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Timeline -->
    <div class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex justify-content-between align-items-center"
      >
        <strong>My Timeline</strong>
        <span class="text-muted small"
          >Latest transactions (period filter)</span
        >
      </div>

      <div class="card-body">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th style="width: 18%">Date</th>
                <th style="width: 22%">Title</th>
                <th>Reference</th>
                <th style="width: 16%" class="text-end">Amount(RWF)</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(t, idx) in timeline"
                :key="idx"
                :class="{
          'table-info': t.category === 'opening_balance',
        }"
              >
                <td class="text-muted">{{ fmtDateTime(t.date) }}</td>

                <td class="fw-semibold">
                  {{
                    t.category === "opening_balance"
                      ? "Opening Balance"
                      : t.title || "Transaction"
                  }}
                  <span
                    v-if="t.category === 'opening_balance'"
                    class="badge text-bg-info ms-2"
                    >Opening</span
                  >
                </td>

                <td class="text-muted">{{ t.reference || "-" }}</td>

                <td class="text-end">
                  
                  <span v-if="t.direction === 'in'" 
                  class="badge text-bg-success px-3 py-2">
                  <i class="bi bi-arrow-down-circle me-1"></i>
                  +{{ fmt(t.amount) }}</span>
                  <span v-else class="badge text-bg-danger px-3 py-2">
                    <i class="bi bi-arrow-up-circle me-1"></i>
                    -{{ fmt(t.amount) }}</span>
                </td>
              </tr>

              <tr v-if="timeline.length === 0">
                <td colspan="4" class="text-center text-muted py-4">
                  No records in this period
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import { getUser } from "@/services/auth";

export default {
  data() {
    const today = new Date();
    const to = today.toISOString().slice(0, 10);
    const fromDate = new Date(today.getFullYear(), 0, 1); // Jan 1
    const from = fromDate.toISOString().slice(0, 10);

    return {
      me: getUser(),
      filters: { from, to },
      error: "",

      opening: { set: false, amount: 0, as_of_period: null },

      // period totals from statement ledger
      summary: {
        contributions: 0,
        profit_credits: 0,
        loan_disbursed: 0,
        loan_repayments: 0,
        penalties_charged: 0,
      },
      nextLoanDue: {
        loan_id: null,
        installment_id: null,
        installment_no: null,
        due_date: null,
        amount_due: 0,
        remaining: 0,
        status: null,
      },

      // from loan summary
      repay: { principal_repaid: 0, interest_paid: 0 },
      outstanding: { total: 0, principal: 0, interest: 0 },
      loanTotals: { total_repaid: 0 },
      nextLoanDue: { loan_id: null, due_date: null, outstanding_balance: 0 },

      timeline: [],

      nextDue: null,
      nextDueError: "",

      // all-time penalties summary
      penaltiesSummary: {
        unpaid_amount: 0,
        unpaid_count: 0,
        total_amount: 0,
      },

      // all-time contributions summary
      totalsAllTime: {
        total_contributed: 0,
        average_contribution: 0,
        total_penalties_on_contributions: 0,
      },
    };
  },

  computed: {
    nextDueCommitment() {
      return Number(this.nextDue?.commitment_amount || 0);
    },
    nextDueFunded() {
      return Number(this.nextDue?.already_funded || 0);
    },
    nextDueCredit() {
      return Number(
        this.nextDue?.credit_balance ?? this.nextDue?.forward_credit ?? 0,
      );
    },
    nextPayAmount() {
      const commitment = this.nextDueCommitment;
      const remainingAfterFunded = Math.max(commitment - this.nextDueFunded, 0);
      const remainingAfterCredit = Math.max(
        remainingAfterFunded - this.nextDueCredit,
        0,
      );

      const apiAmountDue = Number(
        this.nextDue?.amount_due ?? remainingAfterCredit,
      );
      return Math.max(Math.min(apiAmountDue, remainingAfterCredit), 0);
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    fmtDateTime(dt) {
      if (!dt) return "-";
      const s = String(dt);
      return s.includes("T")
        ? s.replace("T", " ").slice(0, 19)
        : s.slice(0, 19);
    },

    dueBadge(hint) {
      return (
        {
          overdue: "text-bg-danger",
          due_soon: "text-bg-warning",
          ok: "text-bg-success",
        }[hint] || "text-bg-secondary"
      );
    },

    dueLabel(hint) {
      if (hint === "overdue") return "Overdue";
      if (hint === "due_soon") return "Due soon";
      return "On track";
    },

    extractAsOfPeriod(reference) {
      const ref = String(reference || "");
      const m = ref.match(/as of\s+(\d{4}-\d{2})/i);
      return m ? m[1] : null;
    },

    setOpeningFromResponse(data) {
      // fallback if /me/opening-balance fails
      const ledgerTx = Array.isArray(data?.data?.ledger_transactions)
        ? data.data.ledger_transactions
        : [];
      const obLedger = ledgerTx.find((x) => x && x.type === "opening_balance");

      if (obLedger) {
        const credit = Number(obLedger.credit ?? 0);
        this.opening = {
          set: true,
          amount: credit,
          as_of_period: this.extractAsOfPeriod(obLedger.reference),
        };
        return;
      }

      const tl = Array.isArray(data?.timeline) ? data.timeline : [];
      const obT = tl.find((x) => x && x.category === "opening_balance");

      if (obT) {
        this.opening = {
          set: true,
          amount: Number(obT.amount ?? 0),
          as_of_period: this.extractAsOfPeriod(obT.reference),
        };
      }
    },

    async refreshAll() {
      if (!this.me?.id) {
        this.error = "Unable to identify current user.";
        return;
      }

      await Promise.all([
        this.loadStatementPeriod(),
        this.loadNextDue(),
        this.loadPenaltiesSummaryAllTime(),
        this.loadContributionTotalsAllTime(),
        this.loadOpeningBalanceAllTime(),
        this.loadLoanSummaryPeriod(),
        this.loadNextLoanDueFromLoans(),
      ]);
    },

    async loadNextDue() {
      this.nextDueError = "";
      try {
        const res = await http.get("/me/next-due");
        this.nextDue = res.data?.data || null;
      } catch (e) {
        this.nextDue = null;
        this.nextDueError = e?.response?.data?.message || "";
      }
    },

    // Period statement (timeline + period totals)
    async loadStatementPeriod() {
      this.error = "";
      try {
        const res = await http.get(`/members/${this.me.id}/statement`, {
          params: { from: this.filters.from, to: this.filters.to },
        });

        const data = res?.data || {};

        // set opening fallback from statement (but we also fetch all-time)
        this.setOpeningFromResponse(data);

        const s = data?.summary || {};
        const totals = s?.totals_from_ledger || {};

        this.summary = {
          contributions: Number(totals.contributions || 0),
          profit_credits: Number(totals.profit_credits || 0),
          loan_disbursed: Number(totals.loan_disbursed || 0),
          loan_repayments: Number(totals.loan_repayments || 0),
          penalties_charged: Number(totals.penalties_charged || 0),
        };

        const tl = Array.isArray(data?.timeline) ? data.timeline : [];
        this.timeline = tl.slice(0, 20);
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          e?.message ||
          "Failed to load member dashboard";
      }
    },

    // All-time opening balance (best source)
    async loadOpeningBalanceAllTime() {
      try {
        const res = await http.get("/me/opening-balance");
        const ob = res.data?.data;

        this.opening = {
          set: !!ob?.set,
          amount: Number(ob?.amount || 0),
          as_of_period: ob?.as_of_period || null,
        };
      } catch (e) {
        // keep fallback from statement
      }
    },

    // All-time penalties summary (no date filter)
    async loadPenaltiesSummaryAllTime() {
      try {
        const res = await http.get(`/members/${this.me.id}/penalties/summary`);
        const s = res.data?.summary;

        this.penaltiesSummary = {
          unpaid_amount: Number(s?.amounts?.unpaid || 0),
          unpaid_count: Number(s?.counts?.unpaid || 0),
          total_amount: Number(s?.amounts?.total || 0),
        };
      } catch (e) {
        this.penaltiesSummary = {
          unpaid_amount: 0,
          unpaid_count: 0,
          total_amount: 0,
        };
      }
    },

    // All-time contributions totals (no date filter)
    async loadContributionTotalsAllTime() {
      try {
        const res = await http.get(
          `/members/${this.me.id}/contributions/summary`,
        );
        const s = res.data?.summary;

        this.totalsAllTime = {
          total_contributed: Number(s?.total_contributed || 0),
          average_contribution: Number(s?.average_contribution || 0),
          total_penalties_on_contributions: Number(
            s?.total_penalties_on_contributions || 0,
          ),
        };
      } catch (e) {
        console.log(
          "contributions summary error:",
          e?.response?.status,
          e?.response?.data || e?.message,
        );
        this.totalsAllTime = {
          total_contributed: 0,
          average_contribution: 0,
          total_penalties_on_contributions: 0,
        };
      }
    },

    // Period loan summary for repayment breakdown
    async loadLoanSummaryPeriod() {
      try {
        const res = await http.get(`/members/${this.me.id}/loans/summary`, {
          params: { from: this.filters.from, to: this.filters.to },
        });

        // If your API returns { summary: {...} }
        const s = res.data?.data?.summary || {};

        const t = s?.totals_in_range || {};
        const next = s?.next_due_loan || null;
        this.nextLoanDue = next
          ? {
              loan_id: next.loan_id ?? null,
              due_date: next.due_date ?? null,
              outstanding_balance: Number(next.outstanding_balance || 0),
            }
          : { loan_id: null, due_date: null, outstanding_balance: 0 };

        this.repay = {
          principal_repaid: Number(t.principal_repaid || 0),
          interest_paid: Number(t.interest_paid || 0),
        };

        const out = s?.outstanding_now || {};
        this.outstanding = {
          total: Number(out.total || 0),
          principal: Number(out.principal || 0),
          interest: Number(out.interest || 0),
        };
        this.loanTotals = { total_repaid: Number(t.total_repaid || 0) };
      } catch (e) {
        console.log(
          "loan summary error:",
          e?.response?.status,
          e?.response?.data || e?.message,
        );
        this.repay = { principal_repaid: 0, interest_paid: 0 };
        this.outstanding = { total: 0, principal: 0, interest: 0 };
        this.loanTotals = { total_repaid: 0 };
        this.nextLoanDue = {
          loan_id: null,
          due_date: null,
          outstanding_balance: 0,
        };
      }
    },
    async loadNextLoanDueFromLoans() {
      try {
        const res = await http.get(`/members/${this.me.id}/loans`, {
          params: { per_page: 50 }, // optional if supported; safe otherwise
        });

        const loans = Array.isArray(res.data?.data) ? res.data.data : [];

        let best = null;

        for (const loan of loans) {
          if (!loan || loan.status !== "active") continue;

          const next = loan?.installments?.next;
          if (!next) continue;
          if (String(next.status || "").toLowerCase() !== "unpaid") continue;

          const due = next.due_date; // "YYYY-MM-DD"
          if (!due) continue;

          const candidate = {
            loan_id: loan.id ?? null,
            installment_id: next.id ?? null,
            installment_no: next.installment_no ?? null,
            due_date: due,
            amount_due: Number(next.amount_due || 0),
            remaining: Number(next.remaining ?? next.amount_due ?? 0),
            status: next.status ?? "unpaid",
          };

          // pick earliest due_date
          if (!best || candidate.due_date < best.due_date) best = candidate;
        }

        this.nextLoanDue = best || {
          loan_id: null,
          installment_id: null,
          installment_no: null,
          due_date: null,
          amount_due: 0,
          remaining: 0,
          status: null,
        };
      } catch (e) {
        console.log(
          "next loan due (from loans) error:",
          e?.response?.status,
          e?.response?.data || e?.message,
        );
        this.nextLoanDue = {
          loan_id: null,
          installment_id: null,
          installment_no: null,
          due_date: null,
          amount_due: 0,
          remaining: 0,
          status: null,
        };
      }
    },
  },

  mounted() {
    this.refreshAll();
  },
};
</script>

<style scoped>
.kpi-card {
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
.stat {
  padding: 12px;
  border: 1px solid #eef2f7;
  border-radius: 12px;
  background: #fff;
}
.min-w-0 {
  min-width: 0;
}
</style>
