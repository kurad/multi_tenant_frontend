<template>
  <div>
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Profit Cycles</h3>
        <div class="text-muted small">
          Open a cycle, close it to compute net profit, generate distributions, and pay members.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Showing <strong class="ms-1">{{ meta.from || 0 }}</strong>–<strong>{{ meta.to || 0 }}</strong>
            of <strong>{{ meta.total || 0 }}</strong>
          </span>

          <span v-if="loading" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>
          <span v-else class="badge text-bg-light border">
            <i class="bi bi-check2-circle me-1"></i>Updated
          </span>
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2 align-items-end">
        <div>
          <label class="form-label small text-muted mb-1">Status</label>
          <select v-model="filters.status" class="form-select form-select-sm" @change="applyFilters">
            <option value="">All</option>
            <option value="open">open</option>
            <option value="closed">closed</option>
          </select>
        </div>

        <button
          class="btn btn-outline-secondary btn-sm"
          style="height: 31px; margin-top: 22px"
          @click="refreshAll(meta.current_page || 1)"
          :disabled="loading"
        >
          <i class="bi bi-arrow-repeat me-1"></i>{{ loading ? "Loading..." : "Refresh" }}
        </button>

        <button
          class="btn btn-primary btn-sm"
          style="height: 31px; margin-top: 22px"
          @click="openOpenCycle"
          :disabled="loading || hasOpenCycle"
          title="Only one open cycle allowed"
        >
          <i class="bi bi-plus-circle me-1"></i>Open cycle
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger d-flex align-items-start gap-2">
      <i class="bi bi-exclamation-triangle mt-1"></i>
      <div>{{ error }}</div>
    </div>

    <!-- KPIs -->
    <div class="row g-3 mb-3">
      <!-- Open cycle -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Open cycle</div>
                <div class="fs-5 fw-bold mt-1">{{ openCycle ? ("#" + openCycle.id) : "—" }}</div>
                <div class="small text-muted mt-1" v-if="openCycle">
                  {{ openCycle.start_date }} → {{ openCycle.end_date }}
                </div>
                <div class="small text-muted mt-2" v-else>No open cycle right now.</div>
              </div>
              <div class="kpi-icon bg-light text-primary"><i class="bi bi-calendar-range"></i></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Latest closed net profit -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Latest closed net profit</div>
                <div class="d-flex align-items-baseline gap-2 mt-1">
                  <div class="fs-3 fw-bold lh-1">{{ fmt(latestClosed?.net_profit || 0) }}</div>
                  <div class="text-muted fw-semibold">RWF</div>
                </div>
                <div class="small text-muted mt-2" v-if="latestClosed">
                  Cycle #{{ latestClosed.id }} • {{ latestClosed.start_date }} → {{ latestClosed.end_date }}
                </div>
              </div>
              <div class="kpi-icon bg-light text-success"><i class="bi bi-cash-coin"></i></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Latest closed breakdown -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Latest closed breakdown</div>

                <div class="mt-2 small" v-if="latestClosed">
                  <div class="d-flex justify-content-between">
                    <span class="text-muted">Interest</span>
                    <span class="fw-semibold">{{ fmt(latestClosed.interest_income || 0) }}</span>
                  </div>
                  <div class="d-flex justify-content-between mt-1">
                    <span class="text-muted">Penalties</span>
                    <span class="fw-semibold">{{ fmt(latestClosed.penalty_income || 0) }}</span>
                  </div>
                  <div class="d-flex justify-content-between mt-1">
                    <span class="text-muted">Other income</span>
                    <span class="fw-semibold">{{ fmt(latestClosed.other_income || 0) }}</span>
                  </div>
                  <div class="d-flex justify-content-between mt-1">
                    <span class="text-muted">Expenses</span>
                    <span class="fw-semibold text-danger">{{ fmt(latestClosed.expenses || 0) }}</span>
                  </div>
                </div>

                <div v-else class="text-muted mt-2">—</div>
              </div>

              <div class="kpi-icon bg-light text-secondary"><i class="bi bi-pie-chart"></i></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick actions -->
      <div class="col-md-3">
        <div class="card shadow-sm border-0 kpi h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-w-0">
                <div class="text-muted small">Quick actions</div>
                <div class="d-flex flex-wrap gap-2 mt-2">
                  <button
                    class="btn btn-outline-danger btn-sm"
                    :disabled="!openCycle || loading"
                    @click="openCloseCycle(openCycle)"
                  >
                    <i class="bi bi-lock me-1"></i>Close open cycle
                  </button>

                  <button
                    class="btn btn-outline-success btn-sm"
                    :disabled="!latestClosed || loading"
                    @click="openPay(latestClosed)"
                  >
                    <i class="bi bi-cash-stack me-1"></i>Pay pending (latest)
                  </button>
                </div>

                <div class="small text-muted mt-2">
                  Close computes profit + distributions.
                </div>
              </div>
              <div class="kpi-icon bg-light text-warning"><i class="bi bi-lightning-charge"></i></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <strong>Cycles</strong>
          <div class="text-muted small">Income, expenses and net profit per cycle</div>
        </div>

        <div class="text-muted small">
          Page <strong>{{ meta.current_page || 1 }}</strong> / <strong>{{ meta.last_page || 1 }}</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive table-wrap">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light sticky-top">
              <tr>
                <th style="width: 6%">ID</th>
                <th style="width: 20%">Period</th>
                <th class="text-end" style="width: 14%">Interest</th>
                <th class="text-end" style="width: 14%">Penalties</th>
                <th class="text-end" style="width: 14%">Other</th>
                <th class="text-end" style="width: 12%">Expenses</th>
                <th class="text-end" style="width: 14%">Net profit</th>
                <th style="width: 10%">Status</th>
                <th class="text-end" style="width: 16%">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="c in cycles" :key="c.id">
                <td class="fw-semibold">#{{ c.id }}</td>

                <td>
                  <div class="fw-semibold">{{ c.start_date }} → {{ c.end_date }}</div>
                  <div class="small text-muted">
                    Opened by #{{ c.opened_by || "—" }}
                    <span v-if="c.closed_at"> • Closed: {{ niceDate(c.closed_at) }}</span>
                  </div>
                </td>

                <td class="text-end">{{ fmt(c.interest_income || 0) }}</td>
                <td class="text-end">{{ fmt(c.penalty_income || 0) }}</td>
                <td class="text-end">{{ fmt(c.other_income || 0) }}</td>
                <td class="text-end text-danger fw-semibold">{{ fmt(c.expenses || 0) }}</td>

                <td class="text-end fw-bold">{{ fmt(c.net_profit || 0) }}</td>

                <td>
                  <span class="badge pill" :class="statusBadge(c.status)">
                    {{ c.status }}
                  </span>
                </td>

                <td class="text-end">
                  <div class="d-inline-flex gap-2">
                    <button class="btn btn-outline-secondary btn-sm" :disabled="loading" @click="previewProfit(c)">
                      <i class="bi bi-eye me-1"></i>Preview
                    </button>

                    <button
                      v-if="c.status === 'open'"
                      class="btn btn-outline-danger btn-sm"
                      :disabled="loading"
                      @click="openCloseCycle(c)"
                    >
                      <i class="bi bi-lock me-1"></i>Close
                    </button>

                    <button
                      v-else
                      class="btn btn-outline-success btn-sm"
                      :disabled="loading"
                      @click="openPay(c)"
                    >
                      <i class="bi bi-cash-stack me-1"></i>Pay
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="9" class="text-center text-muted py-4">
                  <span class="spinner-border spinner-border-sm me-2"></span>Loading cycles…
                </td>
              </tr>

              <tr v-if="!loading && cycles.length === 0">
                <td colspan="9" class="text-center text-muted py-4">No profit cycles found</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div class="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="small text-muted">
          Tip: Net profit = (interest + penalties + other income) − expenses.
        </div>

        <div class="d-flex gap-2 align-items-center">
          <button
            class="btn btn-outline-secondary btn-sm"
            @click="goPage(meta.current_page - 1)"
            :disabled="!meta.prev_page_url || loading"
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
            :disabled="!meta.next_page_url || loading"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <OpenCycleModal ref="openCycleModal" @created="onCycleChanged" />
    <CloseCycleModal ref="closeCycleModal" @closed="onCycleChanged" />
    <PayDistributionsModal ref="payModal" @paid="onCycleChanged" />
  </div>
</template>

<script>
import { profitCycleService } from "@/services/profitCycleService";
import { formatService } from "@/services/formatService";

import OpenCycleModal from "@/components/profits/OpenCycleModal.vue";
import CloseCycleModal from "@/components/profits/CloseCycleModal.vue";
import PayDistributionsModal from "@/components/profits/PayDistributionsModal.vue";

export default {
  name: "ProfitCyclesAdmin",
  components: { OpenCycleModal, CloseCycleModal, PayDistributionsModal },

  data() {
    return {
      loading: false,
      error: "",

      cycles: [],
      meta: {
        current_page: 1,
        last_page: 1,
        total: 0,
        from: 0,
        to: 0,
        next_page_url: null,
        prev_page_url: null,
      },

      filters: {
        status: "",
        page: 1,
        per_page: 15,
      },
    };
  },

  computed: {
    openCycle() {
      return this.cycles.find((c) => String(c.status) === "open") || null;
    },
    hasOpenCycle() {
      return !!this.openCycle;
    },
    latestClosed() {
      const closed = this.cycles.filter((c) => String(c.status) === "closed");
      if (!closed.length) return null;
      return closed.slice().sort((a, b) => Number(b.id) - Number(a.id))[0];
    },
  },

  methods: {
    fmt(n) {
      return formatService.money(n);
    },
    niceDate(dt) {
      return formatService.niceDate(dt);
    },

    statusBadge(status) {
      return ({ open: "text-bg-primary", closed: "text-bg-secondary" }[status] || "text-bg-light border");
    },

    async load(page = null) {
      this.error = "";
      this.loading = true;

      try {
        if (page != null) this.filters.page = page;

        const { cycles, meta } = await profitCycleService.list({
          status: this.filters.status || undefined,
          page: this.filters.page || 1,
          per_page: this.filters.per_page || 15,
        });

        this.cycles = cycles;
        this.meta = meta;
      } catch (e) {
        this.cycles = [];
        this.error = e?.response?.data?.message || "Failed to load profit cycles.";
      } finally {
        this.loading = false;
      }
    },

    async refreshAll(page = null) {
      await this.load(page);
    },

    async applyFilters() {
      this.filters.page = 1;
      await this.refreshAll(1);
    },

    async goPage(p) {
      if (!p || p < 1) return;
      await this.load(p);
    },

    openOpenCycle() {
      this.$refs.openCycleModal?.open();
    },

    openCloseCycle(cycle) {
      this.$refs.closeCycleModal?.open(cycle, { distribution_type: "savings", auto_pay: false });
    },

    openPay(cycle) {
      this.$refs.payModal?.open(cycle);
    },

    async previewProfit(cycle) {
      this.error = "";
      try {
        const res = await profitCycleService.preview(cycle.id);
        const np = res?.data?.net_profit ?? res?.data?.profit ?? null;
        alert(np != null ? `Preview net profit: ${this.fmt(np)} RWF` : "Preview loaded.");
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to preview profit.";
      }
    },

    async onCycleChanged() {
      await this.load(this.meta.current_page || 1);
      this.$emit("updated");
    },
  },

  mounted() {
    this.load(1);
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
.modal-rounded {
  border-radius: 16px;
}
</style>
