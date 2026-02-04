<template>
  <div class="container-fluid">
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
      <div>
        <h4 class="fw-bold mb-1">Financial Year Rules</h4>
        <div class="text-muted small">
          Define financial year range, monthly due day, grace days, and set which year is active.
        </div>
      </div>

      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary" @click="load" :disabled="loading">
          <i class="bi bi-arrow-repeat me-1"></i>{{ loading ? "Loading..." : "Refresh" }}
        </button>
        <button class="btn btn-primary" @click="openCreate">
          <i class="bi bi-plus-lg me-1"></i>New Financial Year
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>
    <div v-if="success" class="alert alert-success py-2 d-flex justify-content-between align-items-center">
      <div>{{ success }}</div>
      <button class="btn btn-sm btn-outline-success" @click="success = ''">OK</button>
    </div>

    <!-- Table -->
    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <strong>Rules</strong>
        <span class="text-muted small">Total: <strong>{{ rows.length }}</strong></span>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 18%">Year Key</th>
                <th style="width: 22%">Start → End</th>
                <th style="width: 12%">Due Day</th>
                <th style="width: 12%">Grace Days</th>
                <th style="width: 16%">Status</th>
                <th style="width: 20%" class="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="r in rows" :key="r.id" :class="r.is_active ? 'table-success' : ''">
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
                  <span class="badge text-bg-light border">Day {{ r.due_day }}</span>
                </td>

                <td>
                  <span class="badge text-bg-light border">{{ r.grace_days }} days</span>
                </td>

                <td>
                  <span class="badge" :class="r.is_active ? 'text-bg-success' : 'text-bg-secondary'">
                    {{ r.is_active ? "Active" : "Inactive" }}
                  </span>
                </td>

                <td class="text-end">
                  <div class="d-flex justify-content-end gap-2 flex-wrap">
                    <button class="btn btn-outline-primary btn-sm" @click="openEdit(r)">
                      <i class="bi bi-pencil me-1"></i>Edit
                    </button>

                    <button
                      class="btn btn-outline-success btn-sm"
                      v-if="!r.is_active"
                      @click="activate(r)"
                      :disabled="saving"
                    >
                      <i class="bi bi-check2-circle me-1"></i>Set Active
                    </button>

                    <span v-else class="badge text-bg-success align-self-center px-3 py-2">
                      Active
                    </span>
                  </div>
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="6" class="text-center text-muted py-4">Loading...</td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="6" class="text-center text-muted py-4">No financial year rules yet</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-footer bg-white text-muted small">
        Tip: Only one year should be active. This controls due dates and “next due” alerts.
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <div class="modal fade" id="fyRuleModal" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ form.id ? "Edit Financial Year" : "New Financial Year" }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="alert alert-danger py-2">{{ formError }}</div>

            <div class="row g-2">
              <div class="col-md-4">
                <label class="form-label">Year Key</label>
                <input v-model.trim="form.year_key" class="form-control" placeholder="e.g. 2025-2026" />
                <div class="text-muted small mt-1">Human readable label</div>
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
                <label class="form-label">Due Day (1-31)</label>
                <input v-model.number="form.due_day" type="number" min="1" max="31" class="form-control" />
                <div class="text-muted small mt-1">
                  If month has fewer days, backend should clamp to last day.
                </div>
              </div>

              <div class="col-md-4">
                <label class="form-label">Grace Days</label>
                <input v-model.number="form.grace_days" type="number" min="0" max="31" class="form-control" />
              </div>

              <div class="col-md-4">
                <label class="form-label">Active?</label>
                <div class="form-check mt-2">
                  <input class="form-check-input" type="checkbox" id="is_active" v-model="form.is_active" />
                  <label class="form-check-label" for="is_active">
                    Set as active after saving
                  </label>
                </div>
                <div class="text-muted small mt-1">
                  If you set active, backend should deactivate others.
                </div>
              </div>
            </div>

            <hr />

            <div class="text-muted small">
              This rule powers:
              <ul class="mb-0">
                <li>Due date per month (due_day)</li>
                <li>Late/overdue determination (grace_days)</li>
                <li>Next due date on member dashboard</li>
              </ul>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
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
      // ✅ Change these URLs if your backend uses different routes
      API: {
        index: "/financial-year-rules",              // GET
        store: "/financial-year-rules",              // POST
        update: (id) => `/financial-year-rules/${id}`, // PUT/PATCH
        activate: (id) => `/financial-year-rules/${id}/activate`, // POST/PATCH (recommended)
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
        year_key: `${yyyy}-${yyyy + 1}`,
        start_date: "",
        end_date: "",
        due_day: 25,
        grace_days: 0,
        is_active: false,
      },
    };
  },

  methods: {
    niceDate(dt) {
      if (!dt) return "-";
      // dt might already be YYYY-MM-DD from API
      return String(dt).slice(0, 10);
    },

    resetForm() {
      const today = new Date();
      const yyyy = today.getFullYear();
      this.form = {
        id: null,
        year_key: `${yyyy}-${yyyy + 1}`,
        start_date: "",
        end_date: "",
        due_day: 25,
        grace_days: 0,
        is_active: false,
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
        due_day: Number(r.due_day || 25),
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
      if (s.getTime() > e.getTime()) return "End Date must be after Start Date.";

      const due = Number(this.form.due_day);
      if (!due || due < 1 || due > 31) return "Due Day must be between 1 and 31.";

      const grace = Number(this.form.grace_days);
      if (grace < 0) return "Grace Days cannot be negative.";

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
        this.error = e?.response?.data?.message || "Failed to load financial year rules.";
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
        this.formError = e?.response?.data?.message || "Failed to save.";
      } finally {
        this.saving = false;
      }
    },

    async activate(r) {
      this.saving = true;
      this.error = "";
      this.success = "";
      try {
        // Prefer a dedicated activate endpoint (backend deactivates others)
        await http.post(this.API.activate(r.id));
        this.success = `Activated ${r.year_key || "financial year"}.`;
        await this.load();
      } catch (e) {
        // fallback: if you didn't create /activate endpoint, comment above and use PATCH update
        this.error =
          e?.response?.data?.message ||
          "Failed to activate. Ensure backend supports /activate or set is_active via update.";
      } finally {
        this.saving = false;
      }
    },
  },

  async mounted() {
    this.modal = new Modal(document.getElementById("fyRuleModal"));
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
