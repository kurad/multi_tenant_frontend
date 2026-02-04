<template>
  <div>
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
      <div>
        <h3 class="fw-bold mb-1">My Statement</h3>
        <div class="text-muted small">
          Full transaction history with filters and search.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Range:
            <strong class="ms-1">{{ filters.from }}</strong>
            <span class="mx-1">→</span>
            <strong>{{ filters.to }}</strong>
          </span>

          <span v-if="loading" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>
        </div>
      </div>

      <div class="d-flex gap-2 align-items-center">
        <button class="btn btn-outline-secondary btn-sm" @click="applyPreset('month')" :disabled="loading">
          <i class="bi bi-calendar3 me-1"></i>This Month
        </button>
        <button class="btn btn-outline-secondary btn-sm" @click="applyPreset('year')" :disabled="loading">
          <i class="bi bi-calendar-check me-1"></i>This Year
        </button>
        <button class="btn btn-outline-secondary btn-sm" @click="applyPreset('30')" :disabled="loading">
          <i class="bi bi-clock-history me-1"></i>Last 30 Days
        </button>
      </div>
    </div>

    <!-- Filters Card -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-sm-3">
            <label class="form-label small text-muted mb-1">From</label>
            <input v-model="filters.from" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-sm-3">
            <label class="form-label small text-muted mb-1">To</label>
            <input v-model="filters.to" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-sm-3">
            <label class="form-label small text-muted mb-1">Type</label>
            <select v-model="filters.type" class="form-select form-select-sm">
              <option value="">All</option>
              <option value="contribution">Contribution</option>
              <option value="loan">Loan</option>
              <option value="loan_repayment">Loan Repayment</option>
              <option value="penalty">Penalty</option>
              <option value="profit_credit">Profit Credit</option>
              <option value="opening_balance">Opening Balance</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div class="col-sm-3">
            <label class="form-label small text-muted mb-1">Search</label>
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-white">
                <i class="bi bi-search"></i>
              </span>
              <input
                v-model="filters.q"
                type="text"
                class="form-control"
                placeholder="Reason, reference, notes…"
              />
              <button class="btn btn-outline-secondary" @click="filters.q=''" :disabled="!filters.q">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>

          <div class="col-12 d-flex flex-wrap gap-2 justify-content-between align-items-center mt-2">
            <div class="d-flex flex-wrap gap-2">
              <!-- Summary chips (computed from current rows shown) -->
              <span class="chip chip-in">
                <i class="bi bi-arrow-down-circle me-1"></i>
                In: <strong class="ms-1">{{ fmt(chips.in) }}</strong> RWF
              </span>
              <span class="chip chip-out">
                <i class="bi bi-arrow-up-circle me-1"></i>
                Out: <strong class="ms-1">{{ fmt(chips.out) }}</strong> RWF
              </span>
              <span class="chip chip-net">
                <i class="bi bi-calculator me-1"></i>
                Net: <strong class="ms-1">{{ fmt(chips.net) }}</strong> RWF
              </span>
            </div>

            <div class="d-flex flex-wrap gap-2">
              <!-- UI only (hook later) -->
              <button class="btn btn-outline-primary btn-sm" disabled title="Coming soon">
                <i class="bi bi-download me-1"></i>Export PDF
              </button>
              <button class="btn btn-outline-primary btn-sm" disabled title="Coming soon">
                <i class="bi bi-file-earmark-spreadsheet me-1"></i>Export Excel
              </button>

              <button class="btn btn-primary btn-sm" @click="load()" :disabled="loading">
                <i class="bi bi-arrow-repeat me-1"></i>Apply
              </button>
            </div>
          </div>
        </div>

        <div v-if="error" class="alert alert-danger mt-3 mb-0">
          {{ error }}
        </div>
      </div>
    </div>

    <!-- Statement Table -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <div>
          <strong>Transactions</strong>
          <div class="text-muted small">
            Showing {{ rows.length }} record(s)
          </div>
        </div>

        <div class="text-muted small">
          Page {{ page }} of {{ totalPages }}
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 16%">Date</th>
                <th style="width: 18%">Type</th>
                <th>Reference</th>
                <th style="width: 18%" class="text-end">Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(t, idx) in pagedRows"
                :key="idx"
                :class="{ 'table-info': t.category === 'opening_balance' }"
              >
                <td class="text-muted">
                  {{ fmtDateTime(t.date || t.created_at) }}
                </td>

                <td>
                  <span class="badge text-bg-light border">
                    {{ humanType(t) }}
                  </span>
                  <span v-if="t.category === 'opening_balance'" class="badge text-bg-info ms-2">
                    Opening
                  </span>
                </td>

                <td class="text-muted">
                  <div class="fw-semibold text-dark">
                    {{ t.title || t.reason || "Transaction" }}
                  </div>
                  <div class="small text-muted">
                    {{ t.reference || "—" }}
                  </div>
                </td>

                <td class="text-end">
                  <!-- Opening balance -->
                  <span
                    v-if="t.category === 'opening_balance'"
                    class="badge text-bg-info px-3 py-2"
                  >
                    <i class="bi bi-wallet2 me-1"></i>
                    +{{ fmt(t.amount) }} RWF
                  </span>

                  <!-- Incoming -->
                  <span
                    v-else-if="directionOf(t) === 'in'"
                    class="badge text-bg-success px-3 py-2"
                  >
                    <i class="bi bi-arrow-down-circle me-1"></i>
                    +{{ fmt(absAmount(t)) }} RWF
                  </span>

                  <!-- Outgoing -->
                  <span
                    v-else
                    class="badge text-bg-danger px-3 py-2"
                  >
                    <i class="bi bi-arrow-up-circle me-1"></i>
                    -{{ fmt(absAmount(t)) }} RWF
                  </span>
                </td>
              </tr>

              <tr v-if="!loading && pagedRows.length === 0">
                <td colspan="4" class="text-center text-muted py-5">
                  <div class="mb-2">
                    <i class="bi bi-inbox fs-2"></i>
                  </div>
                  No transactions found for this filter.
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="4" class="text-center text-muted py-5">
                  <i class="bi bi-hourglass-split me-2"></i>Loading statement…
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Footer / Pagination -->
      <div class="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="text-muted small">
          Tip: Use search to find a specific reference or reason quickly.
        </div>

        <div class="d-flex gap-2 align-items-center">
          <button class="btn btn-outline-secondary btn-sm" @click="prevPage" :disabled="page <= 1 || loading">
            <i class="bi bi-chevron-left"></i>
          </button>

          <span class="small text-muted">
            Page <strong>{{ page }}</strong> / <strong>{{ totalPages }}</strong>
          </span>

          <button class="btn btn-outline-secondary btn-sm" @click="nextPage" :disabled="page >= totalPages || loading">
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import { getUser } from "@/services/auth";

export default {
  name: "MyStatementView",
  data() {
    const today = new Date();
    const to = today.toISOString().slice(0, 10);

    // Jan 1 of current year
    const fromDate = new Date(today.getFullYear(), 0, 1);
    const from = fromDate.toISOString().slice(0, 10);

    return {
      me: getUser(),
      loading: false,
      error: "",

      filters: {
        from,
        to,
        type: "",
        q: "",
      },

      // unified list of rows displayed
      rows: [],

      // pagination
      page: 1,
      perPage: 15,
      serverPagination: null, // if API returns laravel paginator
    };
  },

  computed: {
    totalPages() {
      if (this.serverPagination?.last_page) return Number(this.serverPagination.last_page || 1);
      const n = Math.ceil((this.rows.length || 0) / this.perPage);
      return Math.max(n, 1);
    },

    pagedRows() {
      // If server pagination exists, rows already represent current page
      if (this.serverPagination?.current_page) return this.rows;

      const start = (this.page - 1) * this.perPage;
      return this.rows.slice(start, start + this.perPage);
    },

    chips() {
      let _in = 0;
      let _out = 0;

      for (const r of this.pagedRows) {
        if (!r) continue;
        if (r.category === "opening_balance") continue;

        const dir = this.directionOf(r);
        const amt = this.absAmount(r);
        if (dir === "in") _in += amt;
        else _out += amt;
      }

      return {
        in: _in,
        out: _out,
        net: _in - _out,
      };
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    fmtDateTime(dt) {
      if (!dt) return "—";
      const s = String(dt);
      return s.includes("T") ? s.replace("T", " ").slice(0, 19) : s.slice(0, 19);
    },

    absAmount(t) {
      // supports different payload shapes
      const amount = Number(t.amount ?? 0);
      return Math.abs(amount);
    },

    directionOf(t) {
      // prefer explicit field
      if (t.direction === "in" || t.direction === "out") return t.direction;

      // fallback: infer from sign if amount can be negative
      const amount = Number(t.amount ?? 0);
      if (amount < 0) return "out";

      // fallback on common ledger fields
      const credit = Number(t.credit ?? 0);
      const debit = Number(t.debit ?? 0);
      if (credit > 0 && debit <= 0) return "in";
      if (debit > 0 && credit <= 0) return "out";

      return "out";
    },

    humanType(t) {
      // normalize some likely fields you use
      const cat = t.category || t.type || "";

      if (cat === "opening_balance") return "Opening Balance";
      if (cat === "contribution") return "Contribution";
      if (cat === "penalty" || cat === "penalty_paid" || cat === "penalty_waived") return "Penalty";
      if (cat === "loan" || cat === "loan_disbursed") return "Loan";
      if (cat === "loan_repayment" || cat === "repayment") return "Loan Repayment";
      if (cat === "profit_credit") return "Profit Credit";
      if (cat === "expense") return "Expense";
      if (cat === "income") return "Income";

      return cat ? String(cat).replaceAll("_", " ") : "Other";
    },

    applyPreset(which) {
      const now = new Date();
      const to = now.toISOString().slice(0, 10);

      if (which === "month") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        this.filters.from = start.toISOString().slice(0, 10);
        this.filters.to = to;
      } else if (which === "year") {
        const start = new Date(now.getFullYear(), 0, 1);
        this.filters.from = start.toISOString().slice(0, 10);
        this.filters.to = to;
      } else if (which === "30") {
        const start = new Date(now);
        start.setDate(start.getDate() - 30);
        this.filters.from = start.toISOString().slice(0, 10);
        this.filters.to = to;
      }

      this.page = 1;
      this.load();
    },

    prevPage() {
      if (this.page > 1) {
        this.page -= 1;
        if (this.serverPagination?.current_page) this.load(); // server pagination
      }
    },

    nextPage() {
      if (this.page < this.totalPages) {
        this.page += 1;
        if (this.serverPagination?.current_page) this.load(); // server pagination
      }
    },

    buildParams() {
      const p = {
        from: this.filters.from || null,
        to: this.filters.to || null,
        q: this.filters.q || null,
        type: this.filters.type || null,
        per_page: this.perPage,
      };

      // If server pagination, include page
      if (this.serverPagination?.current_page || this.page > 1) {
        p.page = this.page;
      }

      // Clean nulls (keeps your API happy)
      Object.keys(p).forEach((k) => {
        if (p[k] === null || p[k] === "") delete p[k];
      });

      return p;
    },

    normalizeRows(payload) {
      // Supports:
      // A) Laravel paginator: payload.data = { data: [...], current_page, last_page, ... }
      // B) Statement response: payload.timeline = [...]
      // C) Another shape: payload.data.timeline / payload.data.ledger_transactions

      // A) paginator
      if (payload?.data && Array.isArray(payload.data.data)) {
        this.serverPagination = payload.data;
        this.rows = payload.data.data;
        this.page = Number(payload.data.current_page || 1);
        return;
      }

      // B) timeline array
      const tl = Array.isArray(payload?.timeline) ? payload.timeline : null;
      if (tl) {
        this.serverPagination = null;
        this.rows = tl;
        return;
      }

      // C) nested shapes
      const tl2 = Array.isArray(payload?.data?.timeline) ? payload.data.timeline : null;
      if (tl2) {
        this.serverPagination = null;
        this.rows = tl2;
        return;
      }

      const ledger = Array.isArray(payload?.data?.ledger_transactions) ? payload.data.ledger_transactions : null;
      if (ledger) {
        this.serverPagination = null;
        this.rows = ledger.map((x) => ({
          date: x.created_at,
          category: x.type,
          title: x.type,
          reference: x.reference,
          amount: Number(x.credit || 0) > 0 ? Number(x.credit) : -Number(x.debit || 0),
          direction: Number(x.credit || 0) > 0 ? "in" : "out",
        }));
        return;
      }

      this.serverPagination = null;
      this.rows = [];
    },

    async load() {
      if (!this.me?.id) {
        this.error = "Unable to identify current user.";
        return;
      }

      this.loading = true;
      this.error = "";

      try {
        const res = await http.get(`/members/${this.me.id}/statement`, {
          params: this.buildParams(),
        });

        const payload = res?.data || {};
        this.normalizeRows(payload);

        // Client-side filters (applied only when server isn't doing it)
        if (!this.serverPagination) {
          let filtered = [...this.rows];

          if (this.filters.type) {
            const ty = String(this.filters.type).toLowerCase();
            filtered = filtered.filter((r) => String(r.category || r.type || "").toLowerCase().includes(ty));
          }

          if (this.filters.q) {
            const q = String(this.filters.q).toLowerCase();
            filtered = filtered.filter((r) => {
              const hay = `${r.title || ""} ${r.reference || ""} ${r.reason || ""}`.toLowerCase();
              return hay.includes(q);
            });
          }

          this.rows = filtered;
          this.page = Math.min(this.page, this.totalPages);
        }
      } catch (e) {
        this.rows = [];
        this.serverPagination = null;
        this.error = e?.response?.data?.message || e?.message || "Failed to load statement";
      } finally {
        this.loading = false;
      }
    },
  },

  mounted() {
    this.load();
  },
};
</script>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 999px;
  font-size: 13px;
  border: 1px solid #e5e7eb;
  background: #f8fafc;
  color: #0f172a;
}

.chip-in {
  border-color: rgba(25, 135, 84, 0.25);
  background: rgba(25, 135, 84, 0.08);
}

.chip-out {
  border-color: rgba(220, 53, 69, 0.25);
  background: rgba(220, 53, 69, 0.08);
}

.chip-net {
  border-color: rgba(13, 110, 253, 0.25);
  background: rgba(13, 110, 253, 0.08);
}
</style>
