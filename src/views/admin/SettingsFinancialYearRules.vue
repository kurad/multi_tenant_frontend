<template>
  <div class="container-fluid">
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
      <div>
        <h4 class="fw-bold mb-1">Financial Year Rules</h4>
        <div class="text-muted small">
          Define the selected group's financial year, contribution due date, grace days, and active year.
        </div>
      </div>

      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary" @click="load" :disabled="loading">
          <i class="bi bi-arrow-repeat me-1"></i>
          {{ loading ? "Loading..." : "Refresh" }}
        </button>

        <button class="btn btn-primary" @click="openCreate">
          <i class="bi bi-plus-lg me-1"></i>
          New Financial Year
        </button>
      </div>
    </div>

    <div v-if="activeGroupName" class="alert alert-light border py-2 mb-3">
      <i class="bi bi-people me-1"></i>
      Active Group:
      <strong>{{ activeGroupName }}</strong>
    </div>

    <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

    <div
      v-if="success"
      class="alert alert-success py-2 d-flex justify-content-between align-items-center"
    >
      <div>{{ success }}</div>
      <button class="btn btn-sm btn-outline-success" @click="success = ''">OK</button>
    </div>

    <!-- Table -->
    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Rules</strong>
        <span class="text-muted small">
          Total: <strong>{{ rows.length }}</strong>
        </span>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 16%">Year Key</th>
                <th style="width: 22%">Start → End</th>
                <th style="width: 20%">Due Rule</th>
                <th style="width: 12%">Grace Days</th>
                <th style="width: 12%">Status</th>
                <th style="width: 18%" class="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="r in rows"
                :key="r.id"
                :class="r.is_active ? 'table-success' : ''"
              >
                <td>
                  <div class="fw-semibold">{{ r.year_key || "-" }}</div>
                  <div class="text-muted small">#{{ r.id }}</div>
                </td>

                <td>
                  <div class="fw-semibold">
                    {{ niceDate(r.start_date) }} → {{ niceDate(r.end_date) }}
                  </div>
                </td>

                <td>
                  <div>
                    <span class="badge text-bg-light border">
                      Day {{ r.due_day }}
                    </span>
                  </div>
                  <div class="text-muted small mt-1">
                    {{ dueOffsetText(r.due_month_offset) }}
                  </div>
                </td>

                <td>
                  <span class="badge text-bg-light border">
                    {{ Number(r.grace_days || 0) }} days
                  </span>
                </td>

                <td>
                  <span
                    class="badge"
                    :class="r.is_active ? 'text-bg-success' : 'text-bg-secondary'"
                  >
                    {{ r.is_active ? "Active" : "Inactive" }}
                  </span>
                </td>

                <td class="text-end">
                  <div class="d-flex justify-content-end gap-2 flex-wrap">
                    <button class="btn btn-outline-primary btn-sm" @click="openEdit(r)">
                      <i class="bi bi-pencil me-1"></i>
                      Edit
                    </button>

                    <button
                      class="btn btn-outline-success btn-sm"
                      v-if="!r.is_active"
                      @click="activate(r)"
                      :disabled="saving"
                    >
                      <i class="bi bi-check2-circle me-1"></i>
                      Set Active
                    </button>

                    <span
                      v-else
                      class="badge text-bg-success align-self-center px-3 py-2"
                    >
                      Active
                    </span>
                  </div>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="6" class="text-center text-muted py-4">
                  Loading...
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="6" class="text-center text-muted py-4">
                  No financial year rules yet for this group.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-footer bg-white text-muted small">
        Tip: Each group has its own financial year rules. Only one rule should be active per group.
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <div class="modal fade" id="fyRuleModal" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{ form.id ? "Edit Financial Year" : "New Financial Year" }}
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="alert alert-danger py-2">
              {{ formError }}
            </div>

            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label">Year Key</label>
                <input
                  v-model.trim="form.year_key"
                  class="form-control"
                  placeholder="e.g. 2026"
                />
                <div class="text-muted small mt-1">
                  Example: 2026 or 2026-2027
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">Start Date</label>
                <input v-model="form.start_date" type="date" class="form-control" />
              </div>

              <div class="col-md-4">
                <label class="form-label">End Date</label>
                <input v-model="form.end_date" type="date" class="form-control" />
              </div>

              <div class="col-md-4">
                <label class="form-label">Due Day</label>
                <input
                  v-model.number="form.due_day"
                  type="number"
                  min="1"
                  max="31"
                  class="form-control"
                />
                <div class="text-muted small mt-1">
                  Example: 5 means contribution is due on day 5.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">Due Month Offset</label>
                <select v-model.number="form.due_month_offset" class="form-select">
                  <option :value="0">Same month</option>
                  <option :value="1">Following month</option>
                  <option :value="2">After 2 months</option>
                  <option :value="3">After 3 months</option>
                </select>
                <div class="text-muted small mt-1">
                  For January contribution, offset 1 means due on February {{ form.due_day }}.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">Grace Days</label>
                <input
                  v-model.number="form.grace_days"
                  type="number"
                  min="0"
                  max="31"
                  class="form-control"
                />
              </div>

              <div class="col-md-4">
                <label class="form-label">Active?</label>
                <div class="form-check mt-2">
                  <input
                    class="form-check-input"
                    type="checkbox"
                    id="is_active"
                    v-model="form.is_active"
                  />
                  <label class="form-check-label" for="is_active">
                    Set as active after saving
                  </label>
                </div>
                <div class="text-muted small mt-1">
                  If active, other rules in this group will be deactivated.
                </div>
              </div>
            </div>

            <hr />

            <div class="alert alert-info py-2 mb-0 small">
              <strong>Example:</strong>
              If period is <strong>2026-01</strong>, Due Day is
              <strong>{{ form.due_day || 5 }}</strong>, and Due Month Offset is
              <strong>{{ form.due_month_offset }}</strong>,
              the expected due date will be calculated from that rule.
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">
              Cancel
            </button>

            <button class="btn btn-primary" :disabled="saving" @click="save">
              {{ saving ? "Saving..." : "Save" }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";
import { Modal } from "bootstrap";

export default {
  name: "SettingsFinancialYearRules",

  data() {
    const today = new Date();
    const yyyy = today.getFullYear();

    return {
      API: {
        index: "/financial-year-rules",
        store: "/financial-year-rules",
        update: (id) => `/financial-year-rules/${id}`,
        activate: (id) => `/financial-year-rules/${id}/activate`,
      },

      loading: false,
      saving: false,
      error: "",
      success: "",

      rows: [],

      modal: null,
      formError: "",
      form: {
        id: null,
        year_key: `${yyyy}`,
        start_date: `${yyyy}-01-01`,
        end_date: `${yyyy}-12-31`,
        due_day: 5,
        due_month_offset: 1,
        grace_days: 0,
        is_active: true,
      },
    };
  },

  computed: {
    activeGroupName() {
      return localStorage.getItem("active_group_name") || "";
    },
  },

  methods: {
    niceDate(dt) {
      if (!dt) return "-";
      return String(dt).slice(0, 10);
    },

    dueOffsetText(offset) {
      const value = Number(offset || 0);

      if (value === 0) return "Due in the same month";
      if (value === 1) return "Due in the following month";

      return `Due after ${value} months`;
    },

    backendError(e, fallback = "Something went wrong.") {
      const data = e?.response?.data;

      if (data?.message) {
        const errors = data?.errors;

        if (errors && typeof errors === "object") {
          const firstKey = Object.keys(errors)[0];

          if (firstKey && Array.isArray(errors[firstKey]) && errors[firstKey][0]) {
            return `${data.message} ${errors[firstKey][0]}`;
          }
        }

        return data.message;
      }

      return fallback;
    },

    resetForm() {
      const today = new Date();
      const yyyy = today.getFullYear();

      this.form = {
        id: null,
        year_key: `${yyyy}`,
        start_date: `${yyyy}-01-01`,
        end_date: `${yyyy}-12-31`,
        due_day: 5,
        due_month_offset: 1,
        grace_days: 0,
        is_active: true,
      };

      this.formError = "";
    },

    openCreate() {
      this.resetForm();
      this.modal.show();
    },

    openEdit(r) {
      this.formError = "";

      this.form = {
        id: r.id,
        year_key: r.year_key || "",
        start_date: this.niceDate(r.start_date),
        end_date: this.niceDate(r.end_date),
        due_day: Number(r.due_day || 5),
        due_month_offset: Number(r.due_month_offset ?? 1),
        grace_days: Number(r.grace_days || 0),
        is_active: !!r.is_active,
      };

      this.modal.show();
    },

    validateForm() {
      if (!this.form.year_key) return "Year Key is required.";
      if (!this.form.start_date) return "Start Date is required.";
      if (!this.form.end_date) return "End Date is required.";

      const s = new Date(this.form.start_date);
      const e = new Date(this.form.end_date);

      if (s.getTime() > e.getTime()) {
        return "End Date must be after Start Date.";
      }

      const due = Number(this.form.due_day);

      if (!due || due < 1 || due > 31) {
        return "Due Day must be between 1 and 31.";
      }

      const offset = Number(this.form.due_month_offset);

      if (Number.isNaN(offset) || offset < 0 || offset > 12) {
        return "Due Month Offset must be between 0 and 12.";
      }

      const grace = Number(this.form.grace_days);

      if (Number.isNaN(grace) || grace < 0 || grace > 31) {
        return "Grace Days must be between 0 and 31.";
      }

      return "";
    },

    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await http.get(this.API.index);
        const data = res.data?.data || res.data || [];
        this.rows = Array.isArray(data) ? data : [];
      } catch (e) {
        this.error = this.backendError(
          e,
          "Failed to load financial year rules."
        );
      } finally {
        this.loading = false;
      }
    },

    async save() {
      this.saving = true;
      this.formError = "";
      this.success = "";

      const msg = this.validateForm();

      if (msg) {
        this.formError = msg;
        this.saving = false;
        return;
      }

      try {
        const payload = {
          year_key: this.form.year_key,
          start_date: this.form.start_date,
          end_date: this.form.end_date,
          due_day: Number(this.form.due_day),
          due_month_offset: Number(this.form.due_month_offset),
          grace_days: Number(this.form.grace_days),
          is_active: !!this.form.is_active,
        };

        if (this.form.id) {
          await http.put(this.API.update(this.form.id), payload);
          this.success = "Financial year updated.";
        } else {
          await http.post(this.API.store, payload);
          this.success = "Financial year created.";
        }

        this.modal.hide();
        await this.load();
      } catch (e) {
        this.formError = this.backendError(e, "Failed to save financial year.");
      } finally {
        this.saving = false;
      }
    },

    async activate(r) {
      if (!confirm(`Set ${r.year_key || "this financial year"} as active?`)) {
        return;
      }

      this.saving = true;
      this.error = "";
      this.success = "";

      try {
        await http.post(this.API.activate(r.id));
        this.success = `Activated ${r.year_key || "financial year"}.`;
        await this.load();
      } catch (e) {
        this.error = this.backendError(
          e,
          "Failed to activate financial year."
        );
      } finally {
        this.saving = false;
      }
    },
  },

  async mounted() {
    this.modal = Modal.getOrCreateInstance(
      document.getElementById("fyRuleModal")
    );

    await this.load();
  },
};
</script>

<style scoped>
.table td,
.table th {
  vertical-align: middle;
}
</style>