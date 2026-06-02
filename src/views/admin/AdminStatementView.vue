<template>
  <div class="admin-statement-view">
    <!-- Hero -->
    <section class="statement-hero mb-4">
      <div class="d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3">
        <div>
          <div class="hero-eyebrow">Admin Statement</div>
          <h2 class="hero-title mb-1">Transaction Ledger</h2>
          <p class="hero-text mb-0">
            Review transactions by date, member name, and reference.
          </p>

          <div class="mt-3 d-flex flex-wrap gap-2 align-items-center">
            <span class="hero-pill">
              <i class="bi bi-calendar-range me-1"></i>
              {{ filters.from || "—" }} → {{ filters.to || "—" }}
            </span>

            <span class="hero-pill">
              <i class="bi bi-list-ul me-1"></i>
              {{ pagination.total || 0 }} record(s)
            </span>

            <span v-if="selectedMemberName" class="hero-pill">
              <i class="bi bi-person-check me-1"></i>
              {{ selectedMemberName }}
            </span>

            <span v-if="loading" class="hero-pill">
              <i class="bi bi-hourglass-split me-1"></i>
              Loading...
            </span>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button class="btn btn-light quick-btn" type="button" @click="setThisMonth" :disabled="loading">
            <i class="bi bi-calendar3 me-1"></i>This Month
          </button>

          <button class="btn btn-light quick-btn" type="button" @click="setLast30Days" :disabled="loading">
            <i class="bi bi-clock-history me-1"></i>Last 30 Days
          </button>

          <button class="btn btn-light quick-btn" type="button" @click="setThisYear" :disabled="loading">
            <i class="bi bi-calendar2-week me-1"></i>This Year
          </button>
        </div>
      </div>
    </section>

    <!-- Filters -->
    <div class="card ledger-card mb-3">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">From</label>
            <input
              ref="fromEl"
              type="text"
              class="form-control"
              placeholder="YYYY-MM-DD"
              readonly
            />
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">To</label>
            <input
              ref="toEl"
              type="text"
              class="form-control"
              placeholder="YYYY-MM-DD"
              readonly
            />
          </div>

          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">Member</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-person-search"></i>
              </span>

              <input
                v-model="memberPick"
                list="membersList"
                class="form-control"
                placeholder="Search member by name or phone"
                @keyup.enter="applyFilters"
              />

              <button
                class="btn btn-outline-secondary"
                type="button"
                @click="clearMember"
                :disabled="!memberPick"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>

            <datalist id="membersList">
              <option
                v-for="m in members"
                :key="m.id"
                :value="memberOption(m)"
              />
            </datalist>
          </div>

          <div class="col-md-4">
            <label class="form-label small text-muted mb-1">Search</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-search"></i>
              </span>

              <input
                v-model="filters.q"
                type="text"
                class="form-control"
                placeholder="Reference or keyword"
                @keyup.enter="applyFilters"
              />

              <button
                class="btn btn-outline-secondary"
                type="button"
                @click="clearSearch"
                :disabled="!filters.q"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>
        </div>

        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mt-3">
          <div class="d-flex flex-wrap gap-2">
            <button
              class="btn btn-outline-secondary btn-sm"
              type="button"
              @click="showAdvanced = !showAdvanced"
            >
              <i class="bi bi-sliders me-1"></i>
              {{ showAdvanced ? "Hide advanced" : "Advanced filters" }}
            </button>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <button class="btn btn-outline-dark" @click="resetFilters" :disabled="loading">
              <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
            </button>

            <button class="btn btn-primary" @click="applyFilters" :disabled="loading">
              <i class="bi bi-funnel me-1"></i>Apply Filters
            </button>
          </div>
        </div>

        <!-- Advanced -->
        <div v-show="showAdvanced" class="advanced-box mt-3">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small text-muted mb-1">Financial Year</label>
              <select
                v-model="filters.financial_year_rule_id"
                class="form-select"
                @change="onFyChanged"
              >
                <option value="">All Financial Years</option>
                <option v-for="fy in financialYears" :key="fy.id" :value="fy.id">
                  {{ fy.year_key }} {{ fy.is_active ? "(active)" : "" }}
                </option>
              </select>
            </div>

            <div class="col-md-6">
              <label class="form-label small text-muted mb-1">Transaction Type</label>
              <select v-model="filters.type" class="form-select" @change="applyFilters">
                <option value="">All Transaction Types</option>
                <option v-for="t in typeOptions" :key="t" :value="t">
                  {{ humanType(t) }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <div v-if="error" class="alert alert-danger mt-3 mb-0">
          {{ error }}
        </div>
      </div>
    </div>

    <!-- Summary strip -->
    <div class="row g-3 mb-3">
      <div class="col-md-4">
        <div class="summary-stat summary-stat--in h-100">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Total Credits</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.credit) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-plus-circle"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div class="summary-stat summary-stat--out h-100">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Total Debits</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.debit) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-dash-circle"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div
          class="summary-stat h-100"
          :class="summaryTotals.net >= 0 ? 'summary-stat--in' : 'summary-stat--out'"
        >
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="summary-label">Ledger Net</div>
              <div class="summary-value">
                {{ fmt(summaryTotals.net) }} <span>RWF</span>
              </div>
            </div>
            <div class="summary-icon">
              <i class="bi bi-graph-up-arrow"></i>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card ledger-card">
      <div class="card-header bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
        <div>
          <strong>Transactions</strong>
          <div class="text-muted small">
            Showing {{ pagination.from || 0 }}–{{ pagination.to || 0 }} of
            {{ pagination.total || 0 }}
          </div>
        </div>

        <div class="text-muted small">
          Page {{ pagination.current_page || 1 }} /
          {{ pagination.last_page || 1 }}
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table ledger-table align-middle mb-0">
            <thead>
              <tr>
                <th style="width: 16%">Date</th>
                <th style="width: 16%">Type</th>
                <th style="width: 22%">Member</th>
                <th>Reference</th>
                <th style="width: 16%" class="text-end">Amount</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="t in rows" :key="t.id">
                <td class="text-muted">
                  {{ fmtDateTime(t.created_at) }}
                </td>

                <td>
                  <span class="type-pill">
                    {{ humanType(t.type) }}
                  </span>
                </td>

                <td>
                  <div class="fw-semibold text-dark">
                    {{ t.user?.name || "—" }}
                  </div>
                  <div v-if="t.user?.phone" class="small text-muted">
                    {{ t.user.phone }}
                  </div>
                </td>

                <td>
                  <div class="truncate fw-medium text-dark" :title="t.reference || ''">
                    {{ cleanReference(t.reference) || "-" }}
                  </div>
                </td>

                <td class="text-end fw-semibold">
                  <span v-if="Number(t.credit) > 0" class="amount-pill amount-pill--in">
                    +{{ fmt(t.credit) }}
                  </span>
                  <span v-else class="amount-pill amount-pill--out">
                    -{{ fmt(t.debit) }}
                  </span>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="5" class="text-center text-muted py-5">
                  Loading...
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="5" class="text-center text-muted py-5">
                  <div class="mb-2">
                    <i class="bi bi-inbox fs-2"></i>
                  </div>
                  No transactions found for this filter.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div class="card-footer bg-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
        <div class="text-muted small">
          Showing {{ pagination.from || 0 }}–{{ pagination.to || 0 }} of
          {{ pagination.total || 0 }}
        </div>

        <div class="d-flex gap-2">
          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="loading || !pagination.prev_page_url"
            @click="goPage((pagination.current_page || 1) - 1)"
          >
            <i class="bi bi-chevron-left"></i>
          </button>

          <button
            class="btn btn-sm btn-outline-secondary"
            :disabled="loading || !pagination.next_page_url"
            @click="goPage((pagination.current_page || 1) + 1)"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";

export default {
  name: "AdminStatementView",

  data() {
    const today = new Date().toISOString().slice(0, 10);
    const y = new Date().getFullYear();
    const fyStart = `${y}-01-01`;

    return {
      loading: false,
      error: "",
      showAdvanced: false,

      financialYears: [],
      activeFyId: null,

      members: [],
      memberPick: "",

      filters: {
        financial_year_rule_id: "",
        from: fyStart,
        to: today,
        type: "",
        user_id: "",
        q: "",
        page: 1,
      },

      rows: [],
      pagination: {},

      typeOptions: [
        "opening_balance",
        "opening_savings",
        "opening_loan",
        "contribution",
        "profit",
        "loan_disbursement",
        "loan_repayment",
        "penalty_paid",
        "penalty",
      ],

      summaryTotals: {
        credit: 0,
        debit: 0,
        net: 0,
      },

      fromFp: null,
      toFp: null,
      qTimer: null,
      memberTimer: null,
    };
  },

  computed: {
    selectedMemberName() {
      if (!this.filters.user_id) return "";

      const member = this.members.find(
        (m) => String(m.id) === String(this.filters.user_id),
      );

      return member?.name || "";
    },
  },

  watch: {
    "filters.q"() {
      clearTimeout(this.qTimer);
      this.qTimer = setTimeout(() => this.applyFilters(), 450);
    },

    memberPick(v) {
      clearTimeout(this.memberTimer);

      const value = String(v || "").trim();

      if (!value) {
        this.filters.user_id = "";
        this.memberTimer = setTimeout(() => this.applyFilters(), 350);
        return;
      }

      const idMatch = value.match(/#ID:\s*(\d+)/i);

      if (idMatch?.[1]) {
        this.filters.user_id = Number(idMatch[1]);
        this.memberTimer = setTimeout(() => this.applyFilters(), 350);
        return;
      }

      const typed = value.toLowerCase();

      const exactNameMatch = this.members.find(
        (m) => String(m.name || "").toLowerCase() === typed,
      );

      if (exactNameMatch) {
        this.filters.user_id = exactNameMatch.id;
        this.memberTimer = setTimeout(() => this.applyFilters(), 350);
      }
    },
  },

  mounted() {
    this.initDatePickers();
    this.bootstrap();
  },

  beforeUnmount() {
    this.destroyDatePickers();
    clearTimeout(this.qTimer);
    clearTimeout(this.memberTimer);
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

    humanType(type) {
      const labels = {
        opening_balance: "Opening Balance",
        opening_savings: "Opening Savings",
        opening_loan: "Migrated Opening Loan",
        contribution: "Contribution",
        profit: "Profit",
        loan_disbursement: "Loan Disbursement",
        loan_repayment: "Loan Repayment",
        penalty_paid: "Penalty Payment",
        penalty: "Penalty Charge",
      };

      return labels[type] || (type ? String(type).replaceAll("_", " ") : "-");
    },

    cleanReference(reference) {
      if (!reference) return "";
      return String(reference).replace(" - ", " — ");
    },

    fyStorageKey() {
      return "admin_statement_fy";
    },

    memberOption(m) {
      const phone = m.phone ? ` — ${m.phone}` : "";
      return `${m.name || "Member"}${phone} (#ID: ${m.id})`;
    },

    initDatePickers() {
      this.destroyDatePickers();

      const fromEl = this.$refs.fromEl;
      const toEl = this.$refs.toEl;

      if (fromEl) {
        this.fromFp = flatpickr(fromEl, {
          dateFormat: "Y-m-d",
          defaultDate: this.filters.from || null,
          allowInput: false,
          disableMobile: true,
          onChange: (_, dateStr) => {
            this.filters.from = dateStr || "";
          },
        });
      }

      if (toEl) {
        this.toFp = flatpickr(toEl, {
          dateFormat: "Y-m-d",
          defaultDate: this.filters.to || null,
          allowInput: false,
          disableMobile: true,
          onChange: (_, dateStr) => {
            this.filters.to = dateStr || "";
          },
        });
      }

      this.fromFp?.setDate(this.filters.from, true, "Y-m-d");
      this.toFp?.setDate(this.filters.to, true, "Y-m-d");
    },

    destroyDatePickers() {
      if (this.fromFp) {
        this.fromFp.destroy();
        this.fromFp = null;
      }

      if (this.toFp) {
        this.toFp.destroy();
        this.toFp = null;
      }
    },

    async bootstrap() {
      await Promise.all([this.loadFinancialYears(), this.loadMembers()]);
      await this.fetch(1);
    },

    async loadMembers() {
      try {
        const res = await http.get("/members/dropdown");
        const root = res.data?.data || res.data || {};

        this.members = Array.isArray(root?.data)
          ? root.data
          : Array.isArray(root)
          ? root
          : [];
      } catch (_) {
        this.members = [];
      }
    },

    async loadFinancialYears() {
      try {
        const res = await http.get("/financial-year-rules", {
          params: { per_page: 200 },
        });

        const root = res.data?.data || res.data || {};

        const list = Array.isArray(root?.data)
          ? root.data
          : Array.isArray(root)
          ? root
          : [];

        this.financialYears = list;

        const active = list.find((x) => x.is_active) || list[0] || null;
        this.activeFyId = active ? active.id : null;

        const saved = localStorage.getItem(this.fyStorageKey());

        const savedOk =
          saved && list.some((x) => String(x.id) === String(saved));

        this.filters.financial_year_rule_id = savedOk
          ? Number(saved)
          : this.activeFyId || "";
      } catch (_) {
        this.financialYears = [];
        this.activeFyId = null;
      }
    },

    onFyChanged() {
      localStorage.setItem(
        this.fyStorageKey(),
        String(this.filters.financial_year_rule_id || ""),
      );

      const fy = this.financialYears.find(
        (x) => String(x.id) === String(this.filters.financial_year_rule_id),
      );

      if (fy?.start_date) this.filters.from = fy.start_date;
      if (fy?.end_date) this.filters.to = fy.end_date;

      this.$nextTick(() => {
        this.fromFp?.setDate(this.filters.from, true, "Y-m-d");
        this.toFp?.setDate(this.filters.to, true, "Y-m-d");
      });

      this.fetch(1);
    },

    buildParams(page = 1) {
      const p = {
        page,
        financial_year_rule_id:
          this.filters.financial_year_rule_id || undefined,
        from: this.filters.from || undefined,
        to: this.filters.to || undefined,
        type: this.filters.type || undefined,
        user_id: this.filters.user_id || undefined,
        q: this.filters.q || undefined,
      };

      Object.keys(p).forEach((k) => {
        if (p[k] === undefined || p[k] === "") delete p[k];
      });

      return p;
    },

    async fetch(page = 1) {
      this.loading = true;
      this.error = "";

      try {
        const res = await http.get("/statement", {
          params: this.buildParams(page),
        });

        const pag = res.data?.data || {};

        this.rows = Array.isArray(pag.data) ? pag.data : [];
        this.pagination = pag;

        this.summaryTotals = {
          credit: Number(res.data?.summary?.credit || 0),
          debit: Number(res.data?.summary?.debit || 0),
          net: Number(res.data?.summary?.net || 0),
        };

        this.filters.page = pag.current_page || page || 1;
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          e?.message ||
          "Failed to load statement";

        this.rows = [];
        this.pagination = {};
        this.summaryTotals = {
          credit: 0,
          debit: 0,
          net: 0,
        };
      } finally {
        this.loading = false;
      }
    },

    applyFilters() {
      this.fetch(1);
    },

    clearMember() {
      this.memberPick = "";
      this.filters.user_id = "";
      this.fetch(1);
    },

    clearSearch() {
      this.filters.q = "";
      this.fetch(1);
    },

    resetFilters() {
      const today = new Date().toISOString().slice(0, 10);

      const fy = this.financialYears.find(
        (x) => String(x.id) === String(this.filters.financial_year_rule_id),
      );

      this.filters = {
        financial_year_rule_id:
          this.filters.financial_year_rule_id || this.activeFyId || "",
        from: fy?.start_date || `${new Date().getFullYear()}-01-01`,
        to: fy?.end_date || today,
        type: "",
        user_id: "",
        q: "",
        page: 1,
      };

      this.memberPick = "";

      this.$nextTick(() => {
        this.fromFp?.setDate(this.filters.from, true, "Y-m-d");
        this.toFp?.setDate(this.filters.to, true, "Y-m-d");
      });

      this.fetch(1);
    },

    goPage(page) {
      if (!page || page < 1) return;
      this.fetch(page);
    },

    setThisMonth() {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);

      const from = start.toISOString().slice(0, 10);
      const to = now.toISOString().slice(0, 10);

      this.filters.from = from;
      this.filters.to = to;
      this.filters.financial_year_rule_id = "";

      this.fromFp?.setDate(from, true, "Y-m-d");
      this.toFp?.setDate(to, true, "Y-m-d");

      this.fetch(1);
    },

    setLast30Days() {
      const now = new Date();
      const start = new Date();
      start.setDate(now.getDate() - 30);

      const from = start.toISOString().slice(0, 10);
      const to = now.toISOString().slice(0, 10);

      this.filters.from = from;
      this.filters.to = to;
      this.filters.financial_year_rule_id = "";

      this.fromFp?.setDate(from, true, "Y-m-d");
      this.toFp?.setDate(to, true, "Y-m-d");

      this.fetch(1);
    },

    setThisYear() {
      const y = new Date().getFullYear();

      const from = `${y}-01-01`;
      const to = new Date().toISOString().slice(0, 10);

      this.filters.from = from;
      this.filters.to = to;
      this.filters.financial_year_rule_id = "";

      this.fromFp?.setDate(from, true, "Y-m-d");
      this.toFp?.setDate(to, true, "Y-m-d");

      this.fetch(1);
    },
  },
};
</script>

<style scoped>
.admin-statement-view {
  color: #0f172a;
}

.statement-hero {
  padding: 24px;
  border-radius: 26px;
  background: linear-gradient(
    135deg,
    rgba(59, 130, 246, 0.14),
    rgba(16, 185, 129, 0.1)
  );
  border: 1px solid rgba(148, 163, 184, 0.18);
  box-shadow: 0 14px 34px rgba(15, 23, 42, 0.05);
}

.hero-eyebrow {
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #2563eb;
  font-weight: 700;
  margin-bottom: 6px;
}

.hero-title {
  font-weight: 800;
  color: #0f172a;
}

.hero-text {
  color: #475569;
  max-width: 760px;
}

.hero-pill {
  display: inline-flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid #e2e8f0;
  color: #475569;
  font-size: 0.9rem;
}

.quick-btn {
  border-radius: 14px;
  border: 1px solid #e2e8f0;
  background: rgba(255, 255, 255, 0.9);
}

.ledger-card {
  border: 0;
  border-radius: 22px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
  overflow: hidden;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.ledger-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
}

.advanced-box {
  border: 1px dashed #dbe4ef;
  border-radius: 16px;
  padding: 16px;
  background: linear-gradient(180deg, #ffffff, #fbfdff);
}

.summary-stat {
  padding: 18px;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.summary-stat--in {
  background: linear-gradient(
    135deg,
    rgba(22, 163, 74, 0.14),
    rgba(22, 163, 74, 0.05)
  );
  border-color: rgba(22, 163, 74, 0.18);
}

.summary-stat--out {
  background: linear-gradient(
    135deg,
    rgba(220, 38, 38, 0.14),
    rgba(220, 38, 38, 0.05)
  );
  border-color: rgba(220, 38, 38, 0.18);
}

.summary-label {
  font-size: 0.92rem;
  color: #475569;
  margin-bottom: 8px;
  font-weight: 600;
}

.summary-value {
  font-size: 1.25rem;
  font-weight: 800;
  color: #0f172a;
}

.summary-value span {
  font-size: 0.95rem;
  color: #64748b;
  font-weight: 600;
}

.summary-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 1.1rem;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(15, 23, 42, 0.08);
}

.ledger-table thead {
  background: rgba(59, 130, 246, 0.08);
}

.ledger-table thead th {
  border-bottom: 0;
  color: #1e40af;
  font-weight: 600;
}

.ledger-table tbody tr:hover {
  background: rgba(15, 23, 42, 0.04);
}

.type-pill {
  display: inline-block;
  padding: 7px 12px;
  border-radius: 999px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 0.85rem;
  font-weight: 600;
  color: #334155;
}

.amount-pill {
  display: inline-block;
  padding: 8px 12px;
  border-radius: 12px;
  min-width: 110px;
  text-align: center;
  font-weight: 700;
}

.amount-pill--in {
  background: rgba(22, 163, 74, 0.12);
  color: #15803d;
}

.amount-pill--out {
  background: rgba(220, 38, 38, 0.12);
  color: #b91c1c;
}

.truncate {
  max-width: 520px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.form-control,
.form-select,
.input-group-text,
.btn {
  border-radius: 12px;
}

@media (max-width: 767.98px) {
  .statement-hero,
  .ledger-card {
    border-radius: 18px;
  }

  .summary-value {
    font-size: 1.1rem;
  }

  .amount-pill {
    min-width: unset;
    width: 100%;
  }
}
</style>