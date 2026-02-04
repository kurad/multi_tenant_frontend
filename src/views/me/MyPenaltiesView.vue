<template>
  <div>
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">My Penalties</h3>
        <div class="text-muted small">
          Track all penalties (unpaid, paid, waived) and filter by date or status.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          
          <span v-if="loadingAny" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>

          <span v-if="error" class="badge text-bg-danger">
            <i class="bi bi-exclamation-triangle me-1"></i>{{ error }}
          </span>
        </div>
      </div>

      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary btn-sm" @click="reset" :disabled="loadingAny">
          <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
        </button>
        <button class="btn btn-dark btn-sm" @click="refresh" :disabled="loadingAny">
          <i class="bi bi-arrow-repeat me-1"></i>Refresh
        </button>
      </div>
    </div>

    <!-- Summary cards -->
    <div class="row g-3 mb-3">
      <div class="col-12 col-md-4">
        <div class="card border-0 shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small">Unpaid</div>
                <div class="fs-4 fw-bold">{{ money(summary.amounts.unpaid) }}</div>
                <div class="text-muted small">{{ summary.counts.unpaid }} record(s)</div>
              </div>
              <span class="badge text-bg-danger">unpaid</span>
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-md-4">
        <div class="card border-0 shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small">Paid</div>
                <div class="fs-4 fw-bold">{{ money(summary.amounts.paid) }}</div>
                <div class="text-muted small">{{ summary.counts.paid }} record(s)</div>
              </div>
              <span class="badge text-bg-success">paid</span>
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-md-4">
        <div class="card border-0 shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small">Waived</div>
                <div class="fs-4 fw-bold">{{ money(summary.amounts.waived) }}</div>
                <div class="text-muted small">{{ summary.counts.waived }} record(s)</div>
              </div>
              <span class="badge text-bg-secondary">waived</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-6 col-md-3">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select form-select-sm">
              <option :value="null">All</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="waived">Waived</option>
            </select>
          </div>

          <div class="col-6 col-md-3">
            <label class="form-label small text-muted mb-1">Per page</label>
            <select v-model.number="filters.perPage" class="form-select form-select-sm">
              <option :value="10">10</option>
              <option :value="15">15</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>

          <div class="col-6 col-md-3">
            <label class="form-label small text-muted mb-1">From</label>
            <input v-model="filters.from" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-6 col-md-3">
            <label class="form-label small text-muted mb-1">To</label>
            <input v-model="filters.to" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-12 col-md-3">
            <button class="btn btn-dark btn-sm w-100" @click="applyFilters" :disabled="loadingAny">
              <i class="bi bi-funnel me-1"></i>Apply
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card border-0 shadow-sm">
      <div class="table-responsive">
        <table class="table align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Reason</th>
              <th>Source</th>
              <th class="text-end">Amount</th>
              <th>Status</th>
              <th style="min-width: 180px;">Dates</th>
            </tr>
          </thead>

          <tbody v-if="rows.length">
            <tr v-for="p in rows" :key="p.id">
              <td>
                <div class="fw-semibold">{{ p.reason }}</div>
                <div class="text-muted small">#{{ p.id }}</div>
              </td>

              <td>
                <span class="badge text-bg-light border">{{ formatSource(p.source_type) }}</span>
                <span v-if="p.source_id" class="text-muted small ms-2">ref: {{ p.source_id }}</span>
              </td>

              <td class="text-end fw-bold">{{ money(p.amount) }}</td>

              <td>
                <span class="badge" :class="statusClass(p.status)">{{ p.status }}</span>
              </td>

              <td class="small">
                <div>
                  <span class="text-muted">Created:</span> {{ dt(p.created_at) }}
                </div>
                <div v-if="p.paid_at">
                  <span class="text-muted">Resolved:</span> {{ dt(p.paid_at) }}
                </div>
              </td>
            </tr>
          </tbody>

          <tbody v-else>
            <tr>
              <td colspan="5" class="text-center py-5 text-muted">
                <i class="bi bi-inbox fs-3 d-block mb-2"></i>
                No penalties found.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="card-footer bg-white border-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="small text-muted">
          Page {{ meta.current_page || 1 }} of {{ meta.last_page || 1 }} • Total {{ meta.total || 0 }}
        </div>

        <div class="d-flex gap-2">
          <button class="btn btn-outline-secondary btn-sm" :disabled="loadingAny || !meta.prev_page_url" @click="goPage((meta.current_page || 1) - 1)">
            <i class="bi bi-chevron-left"></i>
          </button>
          <button class="btn btn-outline-secondary btn-sm" :disabled="loadingAny || !meta.next_page_url" @click="goPage((meta.current_page || 1) + 1)">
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
  name: "MyPenaltiesView",

  data() {
    return {
      user: getUser(),

      loadingSummary: false,
      loadingList: false,
      error: null,

      summary: {
        amounts: { unpaid: 0, paid: 0, waived: 0, total: 0 },
        counts: { unpaid: 0, paid: 0, waived: 0, total_records: 0 },
      },

      filters: {
        status: null, // ALL by default
        from: null,
        to: null,
        perPage: 15,
      },

      rows: [],
      meta: {},
      currentPage: 1,
    };
  },

  computed: {
    loadingAny() {
      return this.loadingSummary || this.loadingList;
    },
  },

  mounted() {
    this.refresh();
  },

  methods: {
    money(v) {
      const n = Number(v || 0);
      return new Intl.NumberFormat("en-RW", { style: "currency", currency: "RWF" }).format(n);
    },

    dt(v) {
      if (!v) return "—";
      return new Date(v).toLocaleString();
    },

    formatSource(s) {
      const map = {
        contribution: "Contribution",
        loan: "Loan",
        loan_installment: "Loan installment",
        manual: "Manual",
      };
      return map[s] || s;
    },

    statusClass(s) {
      if (s === "unpaid") return "text-bg-danger";
      if (s === "paid") return "text-bg-success";
      if (s === "waived") return "text-bg-secondary";
      return "text-bg-light";
    },

    buildParams(page = 1) {
      const p = { page, perPage: this.filters.perPage };
      if (this.filters.status) p.status = this.filters.status;
      if (this.filters.from) p.from = this.filters.from;
      if (this.filters.to) p.to = this.filters.to;
      return p;
    },

    normalizePaginated(resData) {
      const paginator = resData?.data && resData?.data?.data ? resData.data : resData;
      return {
        rows: paginator?.data || [],
        meta: {
          current_page: paginator?.current_page,
          last_page: paginator?.last_page,
          next_page_url: paginator?.next_page_url,
          prev_page_url: paginator?.prev_page_url,
          total: paginator?.total,
        },
      };
    },

    async refresh() {
      this.error = null;
      await Promise.all([this.fetchSummary(), this.fetchList(1)]);
    },

    applyFilters() {
      this.fetchSummary();
      this.fetchList(1);
    },

    reset() {
      this.filters = { status: null, from: null, to: null, perPage: 15 };
      this.refresh();
    },

    async fetchSummary() {
      this.loadingSummary = true;
      try {
        const res = await http.get(`/members/${this.user.id}/penalties/summary`, {
          params: { from: this.filters.from, to: this.filters.to },
        });

        const payload = res.data?.summary ? res.data : res.data?.data || res.data;
        // your service returns { member, filters, summary }
        const s = payload.summary || payload.data?.summary;

        this.summary = {
          amounts: s?.amounts || { unpaid: 0, paid: 0, waived: 0, total: 0 },
          counts: s?.counts || { unpaid: 0, paid: 0, waived: 0, total_records: 0 },
        };
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load penalties summary.";
      } finally {
        this.loadingSummary = false;
      }
    },

    async fetchList(page = 1) {
      this.loadingList = true;
      this.error = null;

      try {
        const res = await http.get(`/members/${this.user.id}/penalties`, {
          params: this.buildParams(page),
        });

        const { rows, meta } = this.normalizePaginated(res.data);
        this.rows = rows;
        this.meta = meta;
        this.currentPage = meta.current_page || 1;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load penalties.";
      } finally {
        this.loadingList = false;
      }
    },

    goPage(page) {
      if (!page || page < 1) return;
      this.fetchList(page);
    },
  },
};
</script>
