<template>
  <div>
    <div
      class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-0">Expenses</h3>
        <div class="text-muted small">
          Track group operational spending by financial year
        </div>
      </div>

      <button
        class="btn btn-primary"
        :disabled="loading || !filters.financial_year_rule_id"
        @click="openCreate"
      >
        <i class="bi bi-plus-lg me-2"></i>
        Record Expense
      </button>
    </div>

    <div v-if="error" class="alert alert-danger">
      {{ error }}
    </div>

    <div class="card mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted">
              Financial Year
            </label>

            <select
              v-model="filters.financial_year_rule_id"
              class="form-select"
              :disabled="loading"
              @change="onFinancialYearChanged"
            >
              <option value="">Select financial year</option>

              <option
                v-for="fy in financialYears"
                :key="fy.id"
                :value="fy.id"
              >
                {{ fy.year_key }}
                {{ fy.is_active ? "(active)" : "" }}
              </option>
            </select>
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted">From</label>

            <input
              v-model="filters.from"
              type="date"
              class="form-control"
              :min="selectedFinancialYearStart"
              :max="selectedFinancialYearEnd"
              :disabled="!selectedFinancialYear"
            />
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted">To</label>

            <input
              v-model="filters.to"
              type="date"
              class="form-control"
              :min="selectedFinancialYearStart"
              :max="selectedFinancialYearEnd"
              :disabled="!selectedFinancialYear"
            />
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted">
              Category
            </label>

            <input
              v-model.trim="filters.category"
              class="form-control"
              placeholder="Search category..."
              @keyup.enter="applyFilters"
            />
          </div>

          <div class="col-md-2">
            <button
              class="btn btn-outline-secondary w-100"
              :disabled="loading || !filters.financial_year_rule_id"
              @click="applyFilters"
            >
              <i class="bi bi-funnel me-2"></i>
              {{ loading ? "Loading..." : "Filter" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-body">
        <div
          class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"
        >
          <div class="text-muted small">
            Total on this page:
            <strong>{{ currency(pageTotal) }}</strong>
          </div>

          <div v-if="Number(meta.total || 0) > 0" class="text-muted small">
            Showing {{ meta.from }}–{{ meta.to }} of {{ meta.total }}
          </div>
        </div>

        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th style="width: 14%">Date</th>
                <th style="width: 18%">Amount</th>
                <th style="width: 22%">Category</th>
                <th>Description</th>
                <th style="width: 14%" class="text-end">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="expense in rows" :key="expense.id">
                <td class="text-nowrap">
                  {{ formatDate(expense.expense_date) }}
                </td>

                <td class="fw-semibold">
                  {{ currency(expense.amount) }}
                </td>

                <td>
                  <span class="badge text-bg-light border">
                    {{ expense.category || "—" }}
                  </span>
                </td>

                <td class="text-muted">
                  {{ expense.description || "—" }}
                </td>

                <td class="text-end text-nowrap">
                  <button
                    class="btn btn-sm btn-outline-primary me-2"
                    :disabled="loading"
                    @click="openEdit(expense)"
                  >
                    Edit
                  </button>

                  <button
                    class="btn btn-sm btn-outline-danger"
                    :disabled="loading"
                    @click="remove(expense)"
                  >
                    Delete
                  </button>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="5" class="text-center text-muted py-4">
                  Loading expenses...
                </td>
              </tr>

              <tr v-else-if="rows.length === 0">
                <td colspan="5" class="text-center text-muted py-4">
                  No expenses found
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          v-if="Number(meta.last_page || 1) > 1"
          class="d-flex justify-content-between align-items-center mt-3"
        >
          <div class="small text-muted">
            Page {{ meta.current_page || 1 }} of
            {{ meta.last_page || 1 }}
          </div>

          <div class="d-flex gap-2">
            <button
              class="btn btn-outline-secondary btn-sm"
              :disabled="loading || !links.prev"
              @click="go(Number(meta.current_page || 1) - 1)"
            >
              Prev
            </button>

            <button
              class="btn btn-outline-secondary btn-sm"
              :disabled="loading || !links.next"
              @click="go(Number(meta.current_page || 1) + 1)"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <ExpenseModal
      v-if="showModal"
      :title="editing ? 'Edit Expense' : 'Record Expense'"
      :initial="editing"
      :financial-year-rule-id="
        Number(filters.financial_year_rule_id)
      "
      :financial-year="selectedFinancialYear"
      @close="closeModal"
      @saved="onSaved"
    />
  </div>
</template>

<script>
import {
  listExpenses,
  deleteExpense,
} from "@/services/expenses";

import ExpenseModal from "@/components/ExpensesModal.vue";
import http from "@/services/http";

export default {
  name: "ExpensesView",

  components: {
    ExpenseModal,
  },

  data() {
    return {
      loading: false,
      error: "",

      financialYears: [],

      filters: {
        financial_year_rule_id: "",
        from: "",
        to: "",
        category: "",
      },

      page: 1,
      rows: [],

      meta: {
        current_page: 1,
        last_page: 1,
        from: null,
        to: null,
        total: 0,
      },

      links: {
        prev: false,
        next: false,
      },

      showModal: false,
      editing: null,
    };
  },

  computed: {
    selectedFinancialYear() {
      return (
        this.financialYears.find(
          (fy) =>
            String(fy.id) ===
            String(this.filters.financial_year_rule_id),
        ) || null
      );
    },

    selectedFinancialYearStart() {
      return this.selectedFinancialYear?.start_date
        ? String(this.selectedFinancialYear.start_date).slice(0, 10)
        : "";
    },

    selectedFinancialYearEnd() {
      return this.selectedFinancialYear?.end_date
        ? String(this.selectedFinancialYear.end_date).slice(0, 10)
        : "";
    },

    pageTotal() {
      return this.rows.reduce(
        (sum, row) => sum + Number(row.amount || 0),
        0,
      );
    },
  },

  methods: {
    currency(value) {
      return `${Number(value || 0).toLocaleString()} RWF`;
    },

    formatDate(value) {
      if (!value) {
        return "—";
      }

      return String(value).slice(0, 10);
    },

    async loadFinancialYears() {
      try {
        const response = await http.get("/financial-year-rules");

        const raw = response.data?.data ?? response.data ?? [];

        const rows = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
            ? raw.data
            : [];

        this.financialYears = [...rows].sort(
          (a, b) =>
            Number(Boolean(b.is_active)) -
              Number(Boolean(a.is_active)) ||
            String(b.start_date || "").localeCompare(
              String(a.start_date || ""),
            ),
        );

        const savedId = localStorage.getItem(
          "expenses_financial_year_rule_id",
        );

        const savedExists =
          savedId &&
          this.financialYears.some(
            (fy) => String(fy.id) === String(savedId),
          );

        const active =
          this.financialYears.find((fy) => Boolean(fy.is_active)) ||
          this.financialYears[0] ||
          null;

        this.filters.financial_year_rule_id = savedExists
          ? Number(savedId)
          : active?.id || "";

        this.applyFinancialYearRange();
      } catch (error) {
        this.financialYears = [];

        this.error =
          error?.response?.data?.message ||
          "Failed to load financial years.";
      }
    },

    applyFinancialYearRange() {
      const financialYear = this.selectedFinancialYear;

      if (!financialYear) {
        this.filters.from = "";
        this.filters.to = "";
        return;
      }

      this.filters.from = String(
        financialYear.start_date,
      ).slice(0, 10);

      this.filters.to = String(
        financialYear.end_date,
      ).slice(0, 10);
    },

    async onFinancialYearChanged() {
      localStorage.setItem(
        "expenses_financial_year_rule_id",
        String(this.filters.financial_year_rule_id || ""),
      );

      this.applyFinancialYearRange();
      this.page = 1;

      await this.load();
    },

    validateFilters() {
      const financialYear = this.selectedFinancialYear;

      if (!financialYear) {
        this.error = "Select a financial year.";
        return false;
      }

      const start = this.selectedFinancialYearStart;
      const end = this.selectedFinancialYearEnd;

      if (
        !this.filters.from ||
        this.filters.from < start ||
        this.filters.from > end
      ) {
        this.filters.from = start;
      }

      if (
        !this.filters.to ||
        this.filters.to < start ||
        this.filters.to > end
      ) {
        this.filters.to = end;
      }

      if (this.filters.from > this.filters.to) {
        this.error =
          "The From date cannot be later than the To date.";

        return false;
      }

      return true;
    },

    async load() {
      this.error = "";

      if (!this.validateFilters()) {
        return;
      }

      this.loading = true;

      try {
        const response = await listExpenses({
          financial_year_rule_id:
            this.filters.financial_year_rule_id,
          from: this.filters.from,
          to: this.filters.to,
          category: this.filters.category || undefined,
          page: this.page,
        });

        const payload = response.data?.data ?? response.data ?? {};
        const pagination = payload?.data ? payload : response.data;

        this.rows = Array.isArray(pagination?.data)
          ? pagination.data
          : [];

        this.meta = {
          current_page: Number(
            pagination?.current_page || this.page,
          ),
          last_page: Number(pagination?.last_page || 1),
          from: pagination?.from ?? null,
          to: pagination?.to ?? null,
          total: Number(pagination?.total || 0),
        };

        this.links = {
          prev: Boolean(pagination?.prev_page_url),
          next: Boolean(pagination?.next_page_url),
        };
      } catch (error) {
        const errors = error?.response?.data?.errors;
        const firstError = errors
          ? Object.values(errors)?.[0]?.[0]
          : null;

        this.error =
          firstError ||
          error?.response?.data?.message ||
          "Failed to load expenses.";

        this.rows = [];
      } finally {
        this.loading = false;
      }
    },

    applyFilters() {
      this.page = 1;
      this.load();
    },

    go(page) {
      if (
        page < 1 ||
        page > Number(this.meta.last_page || 1)
      ) {
        return;
      }

      this.page = page;
      this.load();
    },

    openCreate() {
      if (!this.selectedFinancialYear) {
        this.error = "Select a financial year first.";
        return;
      }

      this.editing = null;
      this.showModal = true;
    },

    openEdit(row) {
      this.editing = {
        ...row,
        financial_year_rule_id:
          row.financial_year_rule_id ||
          this.filters.financial_year_rule_id,
      };

      this.showModal = true;
    },

    closeModal() {
      this.showModal = false;
      this.editing = null;
    },

    async onSaved() {
      this.closeModal();
      await this.load();
    },

    async remove(row) {
      const confirmed = window.confirm(
        `Delete expense of ${this.currency(row.amount)}?`,
      );

      if (!confirmed) {
        return;
      }

      this.loading = true;

      try {
        await deleteExpense(row.id);

        if (this.rows.length === 1 && this.page > 1) {
          this.page -= 1;
        }

        await this.load();
      } catch (error) {
        this.error =
          error?.response?.data?.message ||
          "Failed to delete expense.";
      } finally {
        this.loading = false;
      }
    },
  },

  async mounted() {
    await this.loadFinancialYears();

    if (this.filters.financial_year_rule_id) {
      await this.load();
    }
  },
};
</script>