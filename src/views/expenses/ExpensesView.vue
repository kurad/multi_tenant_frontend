<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <h3 class="fw-bold mb-0">Expenses</h3>
        <div class="text-muted small">Track group operational spending</div>
      </div>
      <button class="btn btn-primary" @click="openCreate">
        <i class="bi bi-plus-lg me-2"></i>Record Expense
      </button>
    </div>

    <div class="card mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted">From</label>
            <input v-model="filters.from" type="date" class="form-control" />
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted">To</label>
            <input v-model="filters.to" type="date" class="form-control" />
          </div>

          <div class="col-md-4">
            <label class="form-label small text-muted">Category</label>
            <input v-model="filters.category" class="form-control" placeholder="Search category..." />
          </div>

          <div class="col-md-2">
            <button class="btn btn-outline-secondary w-100" @click="applyFilters">
              <i class="bi bi-funnel me-2"></i>Filter
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-body">
        <div v-if="error" class="alert alert-danger">{{ error }}</div>

        <div class="d-flex justify-content-between align-items-center mb-2">
          <div class="text-muted small">
            Total (this page): <strong>{{ pageTotal.toLocaleString() }}</strong> RWF
          </div>
          <div class="text-muted small" v-if="meta.total">
            Showing {{ meta.from }}–{{ meta.to }} of {{ meta.total }}
          </div>
        </div>

        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th style="width: 14%;">Date</th>
                <th style="width: 18%;">Amount</th>
                <th style="width: 22%;">Category</th>
                <th>Description</th>
                <th style="width: 14%;" class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in rows" :key="e.id">
                <td class="text-nowrap">{{ formatDate(e.date || e.expense_date || e.created_at) }}</td>
                <td class="fw-semibold">{{ Number(e.amount).toLocaleString() }} RWF</td>
                <td>
                  <span class="badge text-bg-light border">{{ e.category || "—" }}</span>
                </td>
                <td class="text-muted">{{ e.description || "—" }}</td>
                <td class="text-end">
                  <button class="btn btn-sm btn-outline-primary me-2" @click="openEdit(e)">
                    Edit
                  </button>
                  <button class="btn btn-sm btn-outline-danger" @click="remove(e)">
                    Delete
                  </button>
                </td>
              </tr>
              <tr v-if="rows.length === 0">
                <td colspan="5" class="text-center text-muted py-4">No expenses found</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-3">
          <button class="btn btn-outline-secondary btn-sm" :disabled="!links.prev" @click="go(meta.current_page - 1)">
            Prev
          </button>
          <button class="btn btn-outline-secondary btn-sm" :disabled="!links.next" @click="go(meta.current_page + 1)">
            Next
          </button>
        </div>
      </div>
    </div>

    <ExpenseModal
      v-if="showModal"
      :title="editing ? 'Edit Expense' : 'Record Expense'"
      :initial="editing"
      @close="closeModal"
      @saved="onSaved"
    />
  </div>
</template>

<script>
import { listExpenses, deleteExpense } from "@/services/expenses";
import ExpenseModal from "@/components/ExpensesModal.vue";

export default {
  components: { ExpenseModal },
  data() {
    return {
      filters: {
        from: "",
        to: "",
        category: "",
      },
      page: 1,
      rows: [],
      meta: {},
      links: { prev: false, next: false },
      error: "",
      showModal: false,
      editing: null,
    };
  },
  computed: {
    pageTotal() {
      return this.rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    },
  },
  methods: {
    formatDate(val) {
      if (!val) return "-";
      // Supports YYYY-MM-DD or ISO datetime
      return String(val).slice(0, 10);
    },
    async load() {
      this.error = "";
      try {
        const res = await listExpenses({ ...this.filters, page: this.page });

        // assumes Laravel pagination
        this.rows = res.data.data;
        this.meta = {
          current_page: res.data.current_page,
          from: res.data.from,
          to: res.data.to,
          total: res.data.total,
        };
        this.links.prev = !!res.data.prev_page_url;
        this.links.next = !!res.data.next_page_url;
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load expenses";
      }
    },
    applyFilters() {
      this.page = 1;
      this.load();
    },
    go(p) {
      if (p < 1) return;
      this.page = p;
      this.load();
    },
    openCreate() {
      this.editing = null;
      this.showModal = true;
    },
    openEdit(row) {
      this.editing = { ...row };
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
      if (!confirm("Delete this expense?")) return;
      try {
        await deleteExpense(row.id);
        await this.load();
      } catch (e) {
        alert(e?.response?.data?.message || "Failed to delete expense");
      }
    },
  },
  mounted() {
    this.load();
  },
};
</script>
