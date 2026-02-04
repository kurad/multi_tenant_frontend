<template>
  <div>
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Group Statement</h3>
        <div class="text-muted small">
          All ledger transactions (credits & debits) with filters and member visibility.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Range:
            <strong class="ms-1">{{ filters.from || "—" }}</strong>
            <span class="mx-1">→</span>
            <strong>{{ filters.to || "—" }}</strong>
          </span>

          <span v-if="loading" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>
        </div>
      </div>

      <!-- Filters -->
      <div class="d-flex flex-wrap gap-2 align-items-end">
        <div>
          <label class="form-label small text-muted mb-1">From</label>
          <input v-model="filters.from" type="date" class="form-control form-control-sm" />
        </div>

        <div>
          <label class="form-label small text-muted mb-1">To</label>
          <input v-model="filters.to" type="date" class="form-control form-control-sm" />
        </div>

        <div style="min-width: 160px;">
          <label class="form-label small text-muted mb-1">Type</label>
          <select v-model="filters.type" class="form-select form-select-sm">
            <option value="">All</option>
            <option v-for="t in typeOptions" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>

        <div style="min-width: 180px;">
          <label class="form-label small text-muted mb-1">Member ID</label>
          <input
            v-model="filters.user_id"
            type="number"
            min="1"
            class="form-control form-control-sm"
            placeholder="e.g. 10"
          />
        </div>

        <div style="min-width: 220px;">
          <label class="form-label small text-muted mb-1">Search</label>
          <input
            v-model="filters.q"
            type="text"
            class="form-control form-control-sm"
            placeholder="reference, name…"
            @keyup.enter="applyFilters"
          />
        </div>

        <button class="btn btn-outline-secondary btn-sm mt-4" @click="applyFilters" :disabled="loading">
          <i class="bi bi-funnel me-1"></i>Apply
        </button>

        <button class="btn btn-outline-light btn-sm mt-4 border" @click="resetFilters" :disabled="loading">
          <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- Summary strip -->
    <div class="row g-3 mb-3">
      <div class="col-md-4">
        <div class="card shadow-sm border-0">
          <div class="card-body d-flex justify-content-between align-items-center">
            <div>
              <div class="text-muted small">Credits (page)</div>
              <div class="fw-bold fs-5">{{ fmt(pageTotals.credit) }} <span class="text-muted fs-6">RWF</span></div>
            </div>
            <span class="badge text-bg-success fs-6 px-3 py-2">+ In</span>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div class="card shadow-sm border-0">
          <div class="card-body d-flex justify-content-between align-items-center">
            <div>
              <div class="text-muted small">Debits (page)</div>
              <div class="fw-bold fs-5">{{ fmt(pageTotals.debit) }} <span class="text-muted fs-6">RWF</span></div>
            </div>
            <span class="badge text-bg-danger fs-6 px-3 py-2">– Out</span>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div class="card shadow-sm border-0">
          <div class="card-body d-flex justify-content-between align-items-center">
            <div>
              <div class="text-muted small">Net (page)</div>
              <div class="fw-bold fs-5">
                {{ fmt(pageTotals.credit - pageTotals.debit) }}
                <span class="text-muted fs-6">RWF</span>
              </div>
            </div>
            <span
              class="badge fs-6 px-3 py-2"
              :class="(pageTotals.credit - pageTotals.debit) >= 0 ? 'text-bg-primary' : 'text-bg-warning'"
            >
              {{ (pageTotals.credit - pageTotals.debit) >= 0 ? 'Net + ' : 'Net – ' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Transactions</strong>
        <span class="text-muted small">
          Total: {{ pagination.total || 0 }} • Page {{ pagination.current_page || 1 }} / {{ pagination.last_page || 1 }}
        </span>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 18%">Date</th>
                <th style="width: 16%">Type</th>
                <th style="width: 18%">Member</th>
                <th>Reference</th>
                <th style="width: 16%" class="text-end">Amount(RWF)</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="t in rows" :key="t.id">
                <td class="text-muted">{{ fmtDateTime(t.created_at) }}</td>

                <td>
                  <span class="badge text-bg-light border text-uppercase">
                    {{ t.type || "-" }}
                  </span>
                </td>

                <td class="text-muted">
                  <div class="fw-semibold text-dark">
                    {{ t.user?.name || "—" }}
                  </div>
                  <div class="small">
                    <span class="badge text-bg-light border">#{{ t.user_id }}</span>
                    <span v-if="t.user?.phone" class="ms-1 text-muted">{{ t.user.phone }}</span>
                  </div>
                </td>

                <td class="text-muted">
                  <div class="truncate" :title="t.reference || ''">
                    {{ t.reference || "-" }}
                  </div>
                  <div class="small text-muted">
                    <span v-if="t.source_type" class="badge text-bg-light border me-1">
                      {{ t.source_type }}
                    </span>
                    <span v-if="t.source_id" class="badge text-bg-light border">
                      ID {{ t.source_id }}
                    </span>
                  </div>
                </td>

                <td class="text-end fw-semibold">
                  <!-- CREDIT -->
                  <span v-if="Number(t.credit) > 0" class="badge text-bg-success px-3 py-2">
                    +{{ fmt(t.credit) }}
                  </span>

                  <!-- DEBIT -->
                  <span v-else class="badge text-bg-danger px-3 py-2">
                    -{{ fmt(t.debit) }}
                  </span>

                </td>
              </tr>

              <tr v-if="rows.length === 0">
                <td colspan="5" class="text-center text-muted py-4">
                  No transactions found for this filter.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div class="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="text-muted small">
          Showing {{ pagination.from || 0 }}–{{ pagination.to || 0 }} of {{ pagination.total || 0 }}
        </div>

        <div class="d-flex gap-2">
          <button class="btn btn-sm btn-outline-secondary" :disabled="loading || !pagination.prev_page_url" @click="goPage(pagination.current_page - 1)">
            <i class="bi bi-chevron-left"></i>
          </button>

          <button class="btn btn-sm btn-outline-secondary" :disabled="loading || !pagination.next_page_url" @click="goPage(pagination.current_page + 1)">
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";

export default {
  name: "AdminStatementView",

  data() {
    const today = new Date().toISOString().slice(0, 10);

    // financial year start: 01/01/YYYY (current year)
    const y = new Date().getFullYear();
    const fyStart = `${y}-01-01`;

    return {
      loading: false,
      error: "",

      filters: {
        from: fyStart,
        to: today,
        type: "",
        user_id: "",
        q: "",
      },

      rows: [],
      pagination: {},

      typeOptions: [
        "opening_balance",
        "contribution",
        "profit",
        "loan_disbursement",
        "loan_repayment",
        "expense",
        "penalty_paid",
        "penalty_waived",
        "penalty",
      ],
    };
  },

  computed: {
    pageTotals() {
      let credit = 0;
      let debit = 0;
      for (const r of this.rows) {
        credit += Number(r.credit || 0);
        debit += Number(r.debit || 0);
      }
      return { credit, debit };
    },
  },

  methods: {
    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    fmtDateTime(dt) {
      if (!dt) return "-";
      const s = String(dt);
      return s.includes("T") ? s.replace("T", " ").slice(0, 19) : s.slice(0, 19);
    },

    buildParams(page = 1) {
      const p = {
        page,
        from: this.filters.from || undefined,
        to: this.filters.to || undefined,
        type: this.filters.type || undefined,
        user_id: this.filters.user_id || undefined,
        q: this.filters.q || undefined,
      };

      // remove undefined
      Object.keys(p).forEach((k) => (p[k] === undefined ? delete p[k] : null));
      return p;
    },

    async fetch(page = 1) {
      this.loading = true;
      this.error = "";
      try {
        const res = await http.get("/statement", { params: this.buildParams(page) });

        const pag = res.data?.data || {};
        this.rows = Array.isArray(pag.data) ? pag.data : [];
        this.pagination = pag;
      } catch (e) {
        this.error = e?.response?.data?.message || e?.message || "Failed to load statement";
        this.rows = [];
        this.pagination = {};
      } finally {
        this.loading = false;
      }
    },

    applyFilters() {
      this.fetch(1);
    },

    resetFilters() {
      const today = new Date().toISOString().slice(0, 10);
      const y = new Date().getFullYear();
      const fyStart = `${y}-01-01`;

      this.filters = { from: fyStart, to: today, type: "", user_id: "", q: "" };
      this.fetch(1);
    },

    goPage(page) {
      if (!page || page < 1) return;
      this.fetch(page);
    },
  },

  mounted() {
    this.fetch(1);
  },
};
</script>

<style scoped>
.truncate {
  max-width: 520px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
