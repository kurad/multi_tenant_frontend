<template>
  <!-- No container/py-4 here because AdminLayout already adds p-4 -->
  <div>
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Penalties</h3>
        <div class="text-muted small">
          View, filter, record manual penalties, and resolve (pay/waive) with full audit visibility.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Total:
            <strong class="ms-1">{{ meta.total ?? 0 }}</strong>
          </span>

          <span v-if="loading" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>

          <span v-if="error" class="badge text-bg-danger">
            <i class="bi bi-exclamation-triangle me-1"></i>{{ error }}
          </span>
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2">
        <button class="btn btn-outline-secondary btn-sm" @click="resetFilters" :disabled="loading">
          <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
        </button>

        <button class="btn btn-primary btn-sm" @click="openManualModal">
          <i class="bi bi-plus-circle me-1"></i>Record manual penalty
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-12 col-lg-4">
            <label class="form-label small text-muted mb-1">Member (search)</label>
            <div class="input-group input-group-sm">
              <span class="input-group-text"><i class="bi bi-search"></i></span>
              <input
                v-model.trim="memberSearch"
                type="text"
                class="form-control"
                placeholder="Type name, phone, or email…"
                @keyup.enter="searchMembers"
              />
              <button class="btn btn-outline-secondary" @click="searchMembers" :disabled="memberLoading">
                {{ memberLoading ? "…" : "Find" }}
              </button>
            </div>
          </div>

          <div class="col-12 col-lg-4">
            <label class="form-label small text-muted mb-1">Member (selected)</label>
            <select v-model="filters.user_id" class="form-select form-select-sm">
              <option :value="null">All members</option>
              <option v-for="m in memberOptions" :key="m.id" :value="m.id">
                {{ m.name }} — {{ m.phone || m.email || ('ID ' + m.id) }}
              </option>
            </select>
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label small text-muted mb-1">Status</label>
            <select v-model="filters.status" class="form-select form-select-sm">
              <option :value="null">All</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="waived">Waived</option>
            </select>
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label small text-muted mb-1">Source</label>
            <select v-model="filters.source_type" class="form-select form-select-sm">
              <option :value="null">All</option>
              <option value="contribution">Contribution</option>
              <option value="loan">Loan</option>
              <option value="loan_installment">Loan installment</option>
              <option value="manual">Manual</option>
            </select>
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label small text-muted mb-1">From</label>
            <input v-model="filters.from" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label small text-muted mb-1">To</label>
            <input v-model="filters.to" type="date" class="form-control form-control-sm" />
          </div>

          <div class="col-6 col-lg-2">
            <label class="form-label small text-muted mb-1">Per page</label>
            <select v-model.number="filters.perPage" class="form-select form-select-sm">
              <option :value="10">10</option>
              <option :value="15">15</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>

          <div class="col-6 col-lg-2">
            <button class="btn btn-dark btn-sm w-100" @click="applyFilters" :disabled="loading">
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
              <th style="min-width: 220px;">Member</th>
              <th>Reason</th>
              <th>Source</th>
              <th class="text-end">Amount</th>
              <th>Status</th>
              <th style="min-width: 180px;">Dates</th>
              <th class="text-end" style="min-width: 200px;">Actions</th>
            </tr>
          </thead>

          <tbody v-if="rows.length">
            <tr v-for="p in rows" :key="p.id">
              <td>
                <div class="fw-semibold">{{ p.user?.name || ('User ' + p.user_id) }}</div>
                <div class="text-muted small">
                  {{ p.user?.phone || p.user?.email || '' }}
                </div>
              </td>

              <td>
                <div class="fw-semibold">{{ p.reason }}</div>
                <div class="text-muted small">#{{ p.id }}</div>
              </td>

              <td>
                <span class="badge text-bg-light border">{{ formatSource(p.source_type) }}</span>
                <span v-if="p.source_id" class="text-muted small ms-2">
                  ref: {{ p.source_id }}
                </span>
              </td>

              <td class="text-end fw-bold">
                {{ money(p.amount) }}
              </td>

              <td>
                <span class="badge" :class="statusClass(p.status)">
                  {{ p.status }}
                </span>
              </td>

              <td>
                <div class="small">
                  <div>
                    <span class="text-muted">Created:</span>
                    {{ dt(p.created_at) }}
                  </div>
                  <div v-if="p.paid_at">
                    <span class="text-muted">Resolved:</span>
                    {{ dt(p.paid_at) }}
                  </div>
                </div>
              </td>

              <td class="text-end">
                <div class="btn-group btn-group-sm">
                  <button
                    class="btn btn-outline-success"
                    :disabled="isRowBusy(p.id) || p.status !== 'unpaid'"
                    @click="resolve(p, 'pay')"
                    title="Mark paid"
                  >
                    <i class="bi bi-check2-circle me-1"></i>Pay
                  </button>
                  <button
                    class="btn btn-outline-warning"
                    :disabled="isRowBusy(p.id) || p.status !== 'unpaid'"
                    @click="resolve(p, 'waive')"
                    title="Waive"
                  >
                    <i class="bi bi-slash-circle me-1"></i>Waive
                  </button>
                </div>

                <div v-if="isRowBusy(p.id)" class="text-muted small mt-1">
                  <i class="bi bi-arrow-repeat me-1"></i>Updating…
                </div>
              </td>
            </tr>
          </tbody>

          <tbody v-else>
            <tr>
              <td colspan="7" class="text-center py-5 text-muted">
                <i class="bi bi-inbox fs-3 d-block mb-2"></i>
                No penalties found for the selected filters.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="card-footer bg-white border-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="small text-muted">
          Page {{ meta.current_page || 1 }} of {{ meta.last_page || 1 }}
        </div>

        <div class="d-flex gap-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="loading || !meta.prev_page_url"
            @click="goPage((meta.current_page || 1) - 1)"
          >
            <i class="bi bi-chevron-left"></i>
          </button>

          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="loading || !meta.next_page_url"
            @click="goPage((meta.current_page || 1) + 1)"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Manual penalty modal -->
    <ManualPenaltyModal
      ref="manualModal"
      :preselected-user-id="filters.user_id"
      @saved="handleManualSaved"
    />
  </div>
</template>

<script>
import http from "@/services/http";
import ManualPenaltyModal from "@/components/ManualPenaltyModal.vue"; // adjust path

export default {
  name: "AdminPenalties",
  components: { ManualPenaltyModal },

  data() {
    return {
      loading: false,
      error: null,

      filters: {
        user_id: null,
        status: null,
        source_type: null,
        from: null,
        to: null,
        perPage: 15,
      },

      memberSearch: "",
      memberLoading: false,
      memberOptions: [],

      rows: [],
      meta: {},

      loadingRow: {}, // { [id]: true }
      currentPage: 1,
    };
  },

  mounted() {
    this.fetchPenalties();
  },

  methods: {
    isRowBusy(id) {
      return !!this.loadingRow[id];
    },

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
      if (this.filters.user_id) p.user_id = this.filters.user_id;
      if (this.filters.status) p.status = this.filters.status;
      if (this.filters.source_type) p.source_type = this.filters.source_type;
      if (this.filters.from) p.from = this.filters.from;
      if (this.filters.to) p.to = this.filters.to;
      return p;
    },

    normalizePaginated(resData) {
      // supports either:
      // A) { message, data: paginator }
      // B) paginator directly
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

    async fetchPenalties(page = 1) {
      this.loading = true;
      this.error = null;

      try {
        const res = await http.get("/penalties", { params: this.buildParams(page) });
        const { rows, meta } = this.normalizePaginated(res.data);

        this.rows = rows;
        this.meta = meta;
        this.currentPage = meta.current_page || 1;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load penalties.";
      } finally {
        this.loading = false;
      }
    },

    applyFilters() {
      this.fetchPenalties(1);
    },

    resetFilters() {
      this.filters = { user_id: null, status: null, source_type: null, from: null, to: null, perPage: 15 };
      this.memberSearch = "";
      this.memberOptions = [];
      this.fetchPenalties(1);
    },

    goPage(page) {
      if (!page || page < 1) return;
      this.fetchPenalties(page);
    },

    openManualModal() {
      this.$refs.manualModal.open();
    },

    handleManualSaved() {
      this.fetchPenalties(this.currentPage);
    },

    async resolve(penalty, action) {
      if (!penalty || penalty.status !== "unpaid") return;

      const ok = confirm(`Are you sure you want to ${action} this penalty?`);
      if (!ok) return;

      this.loadingRow = { ...this.loadingRow, [penalty.id]: true };

      try {
        const url = action === "pay"
          ? `/penalties/${penalty.id}/pay`
          : `/penalties/${penalty.id}/waive`;

        const res = await http.patch(url, { date: null });

        const updated = res.data?.data || res.data;
        this.rows = this.rows.map(r => (r.id === penalty.id ? { ...r, ...updated } : r));
      } catch (e) {
        alert(e?.response?.data?.message || `Failed to ${action} penalty.`);
      } finally {
        const clone = { ...this.loadingRow };
        delete clone[penalty.id];
        this.loadingRow = clone;
      }
    },

    async searchMembers() {
      const q = (this.memberSearch || "").trim();
      if (!q) {
        this.memberOptions = [];
        return;
      }

      this.memberLoading = true;
      try {
        // Assumes your MemberController@index supports ?search=
        const res = await http.get("/members", { params: { search: q, perPage: 10 } });

        const paginator = res.data?.data && res.data?.data?.data ? res.data.data : res.data;
        const items = paginator?.data || paginator || [];

        this.memberOptions = (items || []).map(u => ({
          id: u.id,
          name: u.name,
          phone: u.phone,
          email: u.email,
        }));
      } catch (e) {
        this.memberOptions = [];
      } finally {
        this.memberLoading = false;
      }
    },
  },
};
</script>
