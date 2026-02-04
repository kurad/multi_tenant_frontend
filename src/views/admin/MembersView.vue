<template>
  <div class="container py-4">
    <!-- Header -->
    <div
      class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3"
    >
      <div>
        <h3 class="fw-bold mb-1">Members</h3>
        <div class="text-muted small">
          Manage member profiles, roles and active status.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Results:
            <strong class="ms-1">{{ meta.total || 0 }}</strong>
          </span>
          <span v-if="loading" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Loading…
          </span>
        </div>
      </div>

      <div class="d-flex gap-2">
        <button class="btn btn-primary" @click="openCreate">
          <i class="bi bi-person-plus me-2"></i>Add Member
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- Filters Toolbar -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-5">
            <label class="form-label small text-muted mb-1">Search</label>
            <div class="input-group">
              <span class="input-group-text bg-white">
                <i class="bi bi-search"></i>
              </span>
              <input
                v-model.trim="filters.q"
                class="form-control"
                placeholder="Name, phone, email…"
                @keyup.enter="applyFilters"
              />
              <button
                class="btn btn-outline-secondary"
                @click="applyFilters"
                :disabled="loading"
              >
                Filter
              </button>
            </div>
          </div>

          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Role</label>
            <select
              v-model="filters.role"
              class="form-select"
              @change="applyFilters"
              :disabled="loading"
            >
              <option value="">All roles</option>
              <option value="chair">Chair</option>
              <option value="treasurer">Treasurer</option>
              <option value="member">Member</option>
            </select>
          </div>

          <div class="col-md-2">
            <label class="form-label small text-muted mb-1">Status</label>
            <select
              v-model="filters.is_active"
              class="form-select"
              @change="applyFilters"
              :disabled="loading"
            >
              <option value="">All</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          <div class="col-md-2 d-grid">
            <button
              class="btn btn-outline-secondary"
              @click="resetFilters"
              :disabled="loading"
            >
              <i class="bi bi-x-circle me-1"></i>Clear
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 34%">Member</th>
                <th style="width: 16%">Phone</th>
                <th style="width: 24%">Email</th>
                <th style="width: 10%">Role</th>
                <th style="width: 10%">Status</th>
                <th style="width: 6%" class="text-end"></th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="m in rows" :key="m.id">
                <!-- Member -->
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <div class="avatar">
                      {{ initials(m.name) }}
                    </div>
                    <div class="min-w-0">
                      <div class="fw-semibold text-truncate">
                        {{ m.name }}
                      </div>
                      <div class="text-muted small">ID: {{ m.id }}</div>
                    </div>
                  </div>
                </td>

                <td class="fw-semibold">{{ m.phone || "-" }}</td>

                <td class="text-muted">
                  <span
                    class="d-inline-block text-truncate"
                    style="max-width: 320px"
                  >
                    {{ m.email || "-" }}
                  </span>
                </td>

                <td>
                  <span class="badge text-bg-light border text-uppercase">
                    {{ m.role || "member" }}
                  </span>
                </td>

                <td>
                  <span
                    class="badge rounded-pill"
                    :class="
                      m.is_active ? 'text-bg-success' : 'text-bg-secondary'
                    "
                  >
                    {{ m.is_active ? "Active" : "Inactive" }}
                  </span>
                </td>

                <!-- Actions -->
                <td class="text-end position-relative">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    @click.stop="toggleMenu(m.id)"
                  >
                    Actions <i class="bi bi-chevron-down ms-1"></i>
                  </button>

                  <div
                    v-if="openMenuId === m.id"
                    class="dropdown-menu dropdown-menu-end show"
                    style="
                      position: absolute;
                      right: 0;
                      top: calc(100% + 6px);
                      z-index: 1050;
                    "
                  >
                    <button
                      class="dropdown-item"
                      @click="
                        openEdit(m);
                        closeMenu();
                      "
                    >
                      <i class="bi bi-pencil-square me-2"></i>Edit
                    </button>

                    <div class="dropdown-divider"></div>

                    <button
                      class="dropdown-item"
                      :class="m.is_active ? 'text-danger' : 'text-success'"
                      @click="
                        toggleActive(m);
                        closeMenu();
                      "
                    >
                      <i
                        class="bi me-2"
                        :class="m.is_active ? 'bi-person-x' : 'bi-person-check'"
                      ></i>
                      {{ m.is_active ? "Deactivate" : "Activate" }}
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td colspan="6" class="text-center text-muted py-4">
                  No members found.
                </td>
              </tr>

              <tr v-if="loading">
                <td colspan="6" class="text-center text-muted py-4">
                  <i class="bi bi-hourglass-split me-2"></i>Loading members…
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div
          class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 border-top"
        >
          <small class="text-muted">
            Showing <strong>{{ meta.from || 0 }}</strong
            >–<strong>{{ meta.to || 0 }}</strong> of
            <strong>{{ meta.total || 0 }}</strong>
            <span v-if="meta.current_page && meta.last_page" class="ms-2">
              • Page <strong>{{ meta.current_page }}</strong> /
              <strong>{{ meta.last_page }}</strong>
            </span>
          </small>

          <div class="btn-group">
            <button
              class="btn btn-outline-secondary btn-sm"
              :disabled="loading || meta.current_page <= 1"
              @click="go(meta.current_page - 1)"
            >
              <i class="bi bi-chevron-left"></i>
              Prev
            </button>
            <button
              class="btn btn-outline-secondary btn-sm"
              :disabled="loading || meta.current_page >= meta.last_page"
              @click="go(meta.current_page + 1)"
            >
              Next
              <i class="bi bi-chevron-right"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Modal -->
    <MemberModal
      v-if="showCreate"
      title="Add Member"
      :initial="null"
      @close="showCreate = false"
      @saved="onSaved"
    />

    <!-- Edit Modal -->
    <MemberModal
      v-if="showEdit"
      title="Edit Member"
      :initial="editing"
      @close="closeEdit"
      @saved="onSaved"
    />
  </div>
</template>

<script>
import { listMembers, toggleMemberActive } from "@/services/members";
import MemberModal from "@/components/MemberModal.vue";

export default {
  name: "MembersView",
  components: { MemberModal },

  data() {
    return {
      loading: false,
      error: "",

      filters: { q: "", role: "", is_active: "" },
      page: 1,

      rows: [],
      meta: {
        current_page: 1,
        last_page: 1,
        from: 0,
        to: 0,
        total: 0,
      },

      showCreate: false,
      showEdit: false,
      editing: null,
      openMenuId: null,
    };
  },

  methods: {
    onDocClick(e) {
      // close if click is outside any dropdown menu/button area
      const inMenu = e.target.closest(".dropdown-menu");
      const inBtn = e.target.closest(".btn");
      if (!inMenu && !inBtn) this.openMenuId = null;
    },
    initials(name) {
      const s = String(name || "").trim();
      if (!s) return "?";
      const parts = s.split(/\s+/).slice(0, 2);
      return parts.map((p) => p[0]?.toUpperCase()).join("");
    },

    async load() {
      this.loading = true;
      this.error = "";

      try {
        const res = await listMembers({ ...this.filters, page: this.page });

        // Laravel paginator: { data, current_page, last_page, from, to, total, ... }
        this.rows = Array.isArray(res.data?.data) ? res.data.data : [];

        this.meta = {
          current_page: Number(res.data?.current_page || 1),
          last_page: Number(res.data?.last_page || 1),
          from: Number(res.data?.from || 0),
          to: Number(res.data?.to || 0),
          total: Number(res.data?.total || 0),
        };
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to load members";
        this.rows = [];
        this.meta = { current_page: 1, last_page: 1, from: 0, to: 0, total: 0 };
      } finally {
        this.loading = false;
      }
    },
    toggleMenu(id) {
      this.openMenuId = this.openMenuId === id ? null : id;
    },
    closeMenu() {
      this.openMenuId = null;
    },

    applyFilters() {
      this.page = 1;
      this.load();
    },

    resetFilters() {
      this.filters = { q: "", role: "", is_active: "" };
      this.page = 1;
      this.load();
    },

    go(p) {
      if (!p || p < 1 || p === this.page) return;
      this.page = p;
      this.load();
    },

    openCreate() {
      this.showCreate = true;
    },

    openEdit(m) {
      this.editing = { ...m };
      this.showEdit = true;
    },

    closeEdit() {
      this.showEdit = false;
      this.editing = null;
    },

    async toggleActive(m) {
      const action = m.is_active ? "deactivate" : "activate";
      if (!confirm(`Are you sure you want to ${action} ${m.name}?`)) return;

      try {
        await toggleMemberActive(m.id, !m.is_active);
        await this.load();
      } catch (e) {
        alert(e?.response?.data?.message || "Failed to update status");
      }
    },

    async onSaved() {
      this.showCreate = false;
      this.closeEdit();
      await this.load();
    },
  },

  mounted() {
    this.load();
    document.addEventListener("click", this.onDocClick);
  },
  beforeUnmount() {
    document.removeEventListener("click", this.onDocClick);
  },
};
</script>

<style scoped>
.avatar {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-weight: 700;
  background: #f1f5f9;
  color: #0f172a;
  border: 1px solid #e2e8f0;
}
.min-w-0 {
  min-width: 0;
}
</style>
