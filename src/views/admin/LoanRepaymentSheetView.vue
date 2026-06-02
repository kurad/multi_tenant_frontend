<template>
  <div class="container-fluid py-3 py-md-4 repayment-sheet">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Loan Repayment Sheet</h3>
        <div class="text-muted small">
          Select a member to view their repayment sheet, migration context, repayment history, and outstanding balance.
        </div>
      </div>

      <div class="d-flex gap-2 flex-wrap no-print">
        <button class="btn btn-outline-secondary btn-sm" @click="printSheet" :disabled="!selectedMember">
          <i class="bi bi-printer me-1"></i>Print
        </button>
        <button class="btn btn-outline-success btn-sm" @click="exportCsv" :disabled="!selectedMember">
          <i class="bi bi-file-earmark-excel me-1"></i>Export CSV
        </button>
        <button class="btn btn-outline-primary btn-sm" @click="load" :disabled="loading">
          <i class="bi bi-arrow-repeat me-1"></i>{{ loading ? "Loading..." : "Refresh" }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <div class="card shadow-sm border-0 mb-3 no-print">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Period</label>
            <input v-model="filters.period" type="month" class="form-control form-control-sm" />
          </div>

          <div class="col-md-5">
            <label class="form-label small text-muted mb-1">Member</label>
            <select v-model="filters.member_id" class="form-select form-select-sm" :disabled="loading || members.length === 0">
              <option value="">Select member...</option>
              <option v-for="member in memberOptions" :key="member.member_id" :value="member.member_id">
                {{ member.member_name }} — {{ member.phone || member.email || "No contact" }}
              </option>
            </select>
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">Loan Status</label>
            <select v-model="filters.status" class="form-select form-select-sm">
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="defaulted">Defaulted</option>
            </select>
          </div>

          <div class="col-md-2 d-grid">
            <button class="btn btn-primary btn-sm" @click="load" :disabled="loading">
              <i class="bi bi-funnel me-1"></i>Apply
            </button>
          </div>
        </div>

        <div class="row g-2 mt-2">
          <div class="col-md-8">
            <label class="form-label small text-muted mb-1">Quick search member</label>
            <input v-model.trim="filters.q" type="text" class="form-control form-control-sm" placeholder="Type member name, phone, email, or loan ID..." />
          </div>
          <div class="col-md-4 d-grid align-self-end">
            <button class="btn btn-outline-secondary btn-sm" @click="clearSelection">
              <i class="bi bi-x-circle me-1"></i>Clear Selection
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="loading" class="card shadow-sm border-0">
      <div class="card-body text-center text-muted py-4">
        <span class="spinner-border spinner-border-sm me-2"></span>Loading repayment sheet...
      </div>
    </div>

    <div v-else-if="members.length === 0" class="card shadow-sm border-0">
      <div class="card-body text-center text-muted py-4">No loan repayment records found.</div>
    </div>

    <div v-else-if="!selectedMember" class="card shadow-sm border-0">
      <div class="card-body text-center py-5">
        <div class="empty-icon mb-3"><i class="bi bi-person-lines-fill"></i></div>
        <h5 class="fw-bold">Select a member</h5>
        <div class="text-muted">Choose a member from the dropdown above to view their repayment sheet.</div>

        <div v-if="memberOptions.length" class="mt-4 member-picker-list mx-auto">
          <button v-for="member in memberOptions.slice(0, 8)" :key="member.member_id" class="btn btn-light border text-start member-option-btn" @click="filters.member_id = member.member_id">
            <div class="fw-semibold">{{ member.member_name }}</div>
            <div class="small text-muted">
              {{ member.phone || member.email || "-" }} · Remaining: {{ fmt(member.totals?.outstanding_balance) }} RWF
            </div>
          </button>
        </div>
      </div>
    </div>

    <template v-else>
      <div class="card shadow-sm border-0 member-card mb-3">
        <div class="card-header bg-white">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
            <div>
              <h5 class="fw-bold mb-1">{{ selectedMember.member_name || "-" }}</h5>
              <div class="text-muted small">{{ selectedMember.phone || selectedMember.email || "-" }}</div>
              <div class="text-muted small">Period: <strong>{{ filters.period || "All" }}</strong></div>
            </div>
            <div class="d-flex flex-wrap gap-2 justify-content-end">
              <span class="badge text-bg-light border">Loans: <strong class="ms-1">{{ selectedLoans.length }}</strong></span>
              <span class="badge text-bg-success">In-system repaid: <strong class="ms-1">{{ fmt(selectedTotals.total_repaid) }}</strong></span>
              <span class="badge text-bg-danger">Remaining: <strong class="ms-1">{{ fmt(selectedTotals.outstanding_balance) }}</strong></span>
            </div>
          </div>
        </div>

        <div class="card-body">
          <div class="row g-2">
            <div class="col-md-3"><div class="summary-card"><div class="small text-muted">Original Principal</div><div class="summary-value">{{ fmt(selectedTotals.principal) }} RWF</div></div></div>
            <div class="col-md-3"><div class="summary-card"><div class="small text-muted">Total Schedule</div><div class="summary-value">{{ fmt(selectedTotals.total_payable) }} RWF</div></div></div>
            <div class="col-md-3"><div class="summary-card"><div class="small text-muted">In-system Repaid</div><div class="summary-value text-success">{{ fmt(selectedTotals.total_repaid) }} RWF</div></div></div>
            <div class="col-md-3"><div class="summary-card"><div class="small text-muted">Remaining Outstanding</div><div class="summary-value text-danger">{{ fmt(selectedTotals.outstanding_balance) }} RWF</div></div></div>
          </div>
        </div>
      </div>

      <div v-if="selectedLoans.length === 0" class="card shadow-sm border-0">
        <div class="card-body text-center text-muted py-4">No loans match the selected status.</div>
      </div>

      <div v-else class="d-grid gap-3">
        <div v-for="loan in selectedLoans" :key="loan.loan_id" class="card shadow-sm border-0 loan-card">
          <div class="card-header bg-white">
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
              <div>
                <div class="fw-bold">
                  Loan #{{ loan.loan_id }}
                  <span class="badge ms-2" :class="statusBadge(loan.status)">{{ loan.status || "-" }}</span>
                  <span v-if="loan.migration_summary?.is_migrated" class="badge text-bg-warning ms-2">Migrated</span>
                </div>
                <div class="text-muted small">Monthly installment: <strong>{{ fmt(loan.monthly_installment) }} RWF</strong></div>
              </div>
              <div class="text-end">
                <div class="small text-muted">Remaining outstanding</div>
                <div class="fw-bold text-danger">{{ fmt(loan.outstanding_balance) }} RWF</div>
              </div>
            </div>
          </div>

          <div class="card-body">
            <div v-if="loan.migration_summary?.is_migrated" class="alert alert-warning small mb-3">
              <div class="fw-bold mb-1"><i class="bi bi-info-circle me-1"></i>Migrated Loan Summary</div>
              <div>
                This loan originally had <strong>{{ loan.migration_summary.total_installments }}</strong> installment(s).
                <strong>{{ loan.migration_summary.paid_before_migration }}</strong> installment(s) were already paid before migration.
              </div>
              <div class="mt-1">
                At migration, <strong>{{ loan.migration_summary.remaining_at_migration }}</strong> installment(s) remained.
                Since migration, <strong>{{ loan.migration_summary.paid_in_system }}</strong> installment(s) have been paid in this system, and
                <strong>{{ loan.migration_summary.remaining_now }}</strong> installment(s) remain.
              </div>
            </div>

            <div class="row g-2 mb-3">
              <div class="col-md-3"><div class="mini-box"><div class="small text-muted">Original Principal</div><strong>{{ fmt(loan.principal) }}</strong></div></div>
              <div class="col-md-3"><div class="mini-box"><div class="small text-muted">In-system Repaid</div><strong class="text-success">{{ fmt(loan.total_repaid) }}</strong></div></div>
              <div class="col-md-3"><div class="mini-box"><div class="small text-muted">Next Due Date</div><strong>{{ niceDate(loan.next_due_date) }}</strong></div></div>
              <div class="col-md-3"><div class="mini-box"><div class="small text-muted">Next Remaining</div><strong>{{ fmt(loan.next_remaining) }}</strong></div></div>
            </div>

            <div class="alert alert-light border small py-2">
              Next installment: <strong>{{ loan.next_installment_no || "-" }}</strong> ·
              Due: <strong>{{ fmt(loan.next_amount_due) }}</strong> ·
              Paid: <strong>{{ fmt(loan.next_paid_amount) }}</strong>
            </div>

            <div class="fw-semibold mb-2">In-system Repayment History</div>
            <div class="table-responsive repayment-history-wrap">
              <table class="table table-sm align-middle mb-0 repayment-history">
                <thead class="table-light">
                  <tr>
                    <th>Date</th><th>Installment</th><th class="text-end">Amount</th><th class="text-end">Principal</th><th class="text-end">Interest</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in loan.repayments || []" :key="r.id">
                    <td>{{ niceDate(r.date) }}</td><td>{{ r.installment_no || "-" }}</td><td class="text-end fw-semibold">{{ fmt(r.amount) }}</td><td class="text-end">{{ fmt(r.principal_component) }}</td><td class="text-end">{{ fmt(r.interest_component) }}</td>
                  </tr>
                  <tr v-if="!loan.repayments || loan.repayments.length === 0">
                    <td colspan="5" class="text-center text-muted py-3">No in-system installment repayments recorded yet.</td>
                  </tr>
                </tbody>
                <tfoot v-if="loan.repayments && loan.repayments.length">
                  <tr><th colspan="2">Total</th><th class="text-end">{{ fmt(sumRepayments(loan, "amount")) }}</th><th class="text-end">{{ fmt(sumRepayments(loan, "principal_component")) }}</th><th class="text-end">{{ fmt(sumRepayments(loan, "interest_component")) }}</th></tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import http from "@/services/http";

export default {
  name: "LoanRepaymentSheetView",
  data() {
    const ym = new Date().toISOString().slice(0, 7);
    return { loading: false, error: "", members: [], filters: { period: ym, q: "", status: "active", member_id: "" } };
  },
  computed: {
    memberOptions() {
      const q = String(this.filters.q || "").toLowerCase().trim();
      return this.members.filter((member) => {
        if (!q) return true;
        const loans = Array.isArray(member.loans) ? member.loans : [];
        const loanIds = loans.map((loan) => loan.loan_id).join(" ");
        const haystack = [member.member_name, member.phone, member.email, loanIds].filter(Boolean).join(" ").toLowerCase();
        return haystack.includes(q);
      });
    },
    selectedMember() {
      const id = Number(this.filters.member_id || 0);
      if (!id) return null;
      return this.members.find((member) => Number(member.member_id) === id) || null;
    },
    selectedLoans() {
      if (!this.selectedMember) return [];
      const status = String(this.filters.status || "").trim();
      const loans = Array.isArray(this.selectedMember.loans) ? this.selectedMember.loans : [];
      return loans.filter((loan) => !status || String(loan.status || "") === status);
    },
    selectedTotals() { return this.calculateMemberTotals(this.selectedLoans); },
  },
  watch: {
    memberOptions(newOptions) {
      const selectedId = Number(this.filters.member_id || 0);
      if (!selectedId) return;
      const stillVisible = newOptions.some((member) => Number(member.member_id) === selectedId);
      if (!stillVisible) this.filters.member_id = "";
    },
  },
  mounted() { this.load(); },
  methods: {
    async load() {
      this.loading = true; this.error = "";
      try {
        const res = await http.get("/admin/loans/repayment-sheet", { params: { period: this.filters.period || undefined } });
        this.members = Array.isArray(res.data?.data) ? res.data.data : [];
        if (!this.filters.member_id && this.members.length === 1) this.filters.member_id = this.members[0].member_id;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load loan repayment sheet."; this.members = [];
      } finally { this.loading = false; }
    },
    printSheet() { globalThis.print(); },
    clearSelection() { this.filters.member_id = ""; this.filters.q = ""; this.filters.status = "active"; },
    calculateMemberTotals(loans) {
      return (loans || []).reduce((acc, loan) => {
        acc.principal += Number(loan.principal || 0); acc.total_payable += Number(loan.total_payable || 0); acc.total_repaid += Number(loan.total_repaid || 0); acc.outstanding_balance += Number(loan.outstanding_balance || 0); acc.next_remaining += Number(loan.next_remaining || 0); return acc;
      }, { principal: 0, total_payable: 0, total_repaid: 0, outstanding_balance: 0, next_remaining: 0 });
    },
    sumRepayments(loan, key) { return (loan.repayments || []).reduce((sum, r) => sum + Number(r[key] || 0), 0); },
    fmt(n) { return Number(n || 0).toLocaleString(); },
    niceDate(v) { if (!v) return "-"; return String(v).slice(0, 10); },
    statusBadge(status) { return ({ active: "text-bg-success", completed: "text-bg-primary", defaulted: "text-bg-danger", pending: "text-bg-warning" }[status] || "text-bg-light border"); },
    exportCsv() {
      if (!this.selectedMember) return;
      const headers = ["Member Name","Phone","Email","Loan ID","Loan Status","Migrated","Total Installments","Paid Before Migration","Remaining At Migration","Paid In System","Remaining Now","Original Principal","Total Schedule","Monthly Installment","In-system Repaid","Remaining Outstanding","Next Installment No","Next Due Date","Next Amount Due","Next Paid Amount","Next Remaining","Repayment Date","Repayment Installment No","Repayment Amount"];
      const lines = [];
      this.selectedLoans.forEach((loan) => {
        const repayments = loan.repayments && loan.repayments.length ? loan.repayments : [null];
        repayments.forEach((r) => {
          lines.push([this.selectedMember.member_name,this.selectedMember.phone,this.selectedMember.email,loan.loan_id,loan.status,loan.migration_summary?.is_migrated ? "Yes" : "No",loan.migration_summary?.total_installments ?? "",loan.migration_summary?.paid_before_migration ?? "",loan.migration_summary?.remaining_at_migration ?? "",loan.migration_summary?.paid_in_system ?? "",loan.migration_summary?.remaining_now ?? "",loan.principal,loan.total_payable,loan.monthly_installment,loan.total_repaid,loan.outstanding_balance,loan.next_installment_no,loan.next_due_date,loan.next_amount_due,loan.next_paid_amount,loan.next_remaining,r?.date || "",r?.installment_no || "",r?.amount || ""].map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","));
        });
      });
      const csv = [headers.join(","), ...lines].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const name = String(this.selectedMember.member_name || "member").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const a = document.createElement("a"); a.href = url; a.download = `loan-repayment-sheet-${name}-${this.filters.period || "all"}.csv`; a.click(); URL.revokeObjectURL(url);
    },
  },
};
</script>

<style scoped>
.repayment-sheet { color: #0f172a; }
.summary-card, .mini-box { border: 1px solid #e2e8f0; background: #fff; border-radius: 16px; padding: 14px; box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04); }
.summary-value { font-size: 1.15rem; font-weight: 800; overflow-wrap: anywhere; }
.member-card, .loan-card { border-radius: 18px; }
.empty-icon { width: 56px; height: 56px; border-radius: 18px; display: inline-grid; place-items: center; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 1.6rem; color: #2563eb; }
.member-picker-list { max-width: 680px; display: grid; gap: 8px; }
.member-option-btn { border-radius: 14px; padding: 12px; }
.repayment-history th, .repayment-history td { vertical-align: middle; }
.form-control, .form-select, .btn, .card { border-radius: 14px; }
@media print { .no-print, .btn, .alert { display: none !important; } .card, .summary-card, .mini-box { box-shadow: none !important; border: 1px solid #ddd !important; } .container-fluid { padding: 0 !important; } .loan-card, .member-card { break-inside: avoid; page-break-inside: avoid; } }
@media (max-width: 767.98px) { .repayment-history-wrap { overflow-x: hidden; } .repayment-history, .repayment-history thead, .repayment-history tbody, .repayment-history th, .repayment-history td, .repayment-history tr { display: block; width: 100%; } .repayment-history thead { display: none; } .repayment-history tr { border-bottom: 1px solid #e2e8f0; padding: 8px 0; } .repayment-history td { border: 0; padding: 4px 0; text-align: left !important; } .repayment-history tfoot { display: none; } }
</style>
