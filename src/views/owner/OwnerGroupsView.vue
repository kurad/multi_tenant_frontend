<template>
  <div class="owner-page">
    <nav class="navbar navbar-expand-lg navbar-dark owner-navbar">
      <div class="container-fluid px-4">
        <router-link class="navbar-brand fw-bold" to="/owner">
          <i class="bi bi-shield-lock me-2"></i>
          System Owner
        </router-link>

        <div class="d-flex align-items-center gap-2">
          <router-link to="/owner" class="btn btn-outline-light btn-sm">
            Dashboard
          </router-link>

          <button class="btn btn-outline-light btn-sm" @click="logout">
            <i class="bi bi-box-arrow-right me-1"></i>
            Logout
          </button>
        </div>
      </div>
    </nav>

    <main class="container-fluid py-4 px-4">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 class="mb-1">Groups</h3>
          <p class="text-muted mb-0">
            Create savings groups and assign the first group admin.
          </p>
        </div>

        <button class="btn btn-primary" @click="openCreateModal">
          <i class="bi bi-plus-circle me-1"></i>
          New Group
        </button>
      </div>

      <div v-if="error" class="alert alert-danger">
        {{ error }}
      </div>

      <div v-if="success" class="alert alert-success">
        {{ success }}
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white">
          <div class="row g-2 align-items-center">
            <div class="col-md-5">
              <input
                v-model.trim="filters.q"
                type="text"
                class="form-control"
                placeholder="Search by group name, code, email, or phone..."
                @keyup.enter="loadGroups(1)"
              />
            </div>

            <div class="col-md-3">
              <select
                v-model="filters.status"
                class="form-select"
                @change="loadGroups(1)"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div class="col-md-4 text-md-end">
              <button
                class="btn btn-outline-secondary me-2"
                @click="resetFilters"
              >
                Reset
              </button>
              <button class="btn btn-outline-primary" @click="loadGroups(1)">
                <i class="bi bi-search me-1"></i>
                Search
              </button>
            </div>
          </div>
        </div>

        <div class="card-body">
          <div v-if="loading" class="text-center py-4">
            <div class="spinner-border" role="status"></div>
            <div class="text-muted mt-2">Loading groups...</div>
          </div>

          <div v-else-if="groups.length === 0" class="alert alert-warning mb-0">
            No groups found.
          </div>

          <div v-else class="table-responsive">
            <table class="table align-middle">
              <thead>
                <tr>
                  <th>Group</th>
                  <th>Code</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Active Users</th>
                  <th>Created</th>
                  <th class="text-end">Action</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="group in groups" :key="group.id">
                  <td>
                    <div class="fw-semibold">{{ group.name }}</div>
                    <small class="text-muted">{{ group.slug }}</small>
                  </td>

                  <td>{{ group.code || "-" }}</td>

                  <td>
                    <div>{{ group.email || "-" }}</div>
                    <small class="text-muted">{{ group.phone || "-" }}</small>
                  </td>

                  <td>
                    <span
                      class="badge"
                      :class="
                        group.status === 'active'
                          ? 'bg-success'
                          : 'bg-secondary'
                      "
                    >
                      {{ group.status }}
                    </span>
                  </td>

                  <td>{{ group.active_users_count || 0 }}</td>

                  <td>{{ formatDate(group.created_at) }}</td>

                  <td class="text-end">
                    <button
                      class="btn btn-sm btn-outline-primary"
                      @click="openAdminsModal(group)"
                    >
                      Admins
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div
            v-if="pagination.last_page > 1"
            class="d-flex justify-content-end align-items-center gap-2 mt-3"
          >
            <button
              class="btn btn-outline-secondary btn-sm"
              :disabled="pagination.current_page <= 1"
              @click="loadGroups(pagination.current_page - 1)"
            >
              Previous
            </button>

            <span class="small text-muted">
              Page {{ pagination.current_page }} of {{ pagination.last_page }}
            </span>

            <button
              class="btn btn-outline-secondary btn-sm"
              :disabled="pagination.current_page >= pagination.last_page"
              @click="loadGroups(pagination.current_page + 1)"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </main>

    <!-- Create Group Modal -->
    <div
      class="modal fade"
      id="createGroupModal"
      tabindex="-1"
      aria-hidden="true"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <form @submit.prevent="createGroup">
            <div class="modal-header">
              <h5 class="modal-title">Create New Group</h5>
              <button
                type="button"
                class="btn-close"
                data-bs-dismiss="modal"
              ></button>
            </div>

            <div class="modal-body">
              <div class="alert alert-info">
                The selected admin user must already exist in the system.
              </div>

              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">Group Name</label>
                  <input
                    v-model.trim="form.name"
                    type="text"
                    class="form-control"
                    required
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Group Code</label>
                  <input
                    v-model.trim="form.code"
                    type="text"
                    class="form-control"
                    placeholder="Example: SVG-KGL"
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Email</label>
                  <input
                    v-model.trim="form.email"
                    type="email"
                    class="form-control"
                    placeholder="group@example.com"
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Phone</label>
                  <input
                    v-model.trim="form.phone"
                    type="text"
                    class="form-control"
                    placeholder="0780000000"
                  />
                </div>

                <div class="col-12">
                  <label class="form-label">Description</label>
                  <textarea
                    v-model.trim="form.description"
                    class="form-control"
                    rows="2"
                  ></textarea>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-light"
                data-bs-dismiss="modal"
              >
                Cancel
              </button>
              <button type="submit" class="btn btn-primary" :disabled="saving">
                {{ saving ? "Creating..." : "Create Group" }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Admins Modal -->
    <div class="modal fade" id="adminsModal" tabindex="-1" aria-hidden="true">
      <div
        class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
      >
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h5 class="modal-title mb-0">Group Admins</h5>
              <small v-if="selectedGroup" class="text-muted">
                {{ selectedGroup.name }}
              </small>
            </div>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="card border mb-4">
            <div class="card-body">
              <h6 class="mb-3">Create Group Admin / Treasurer</h6>

              <form class="row g-3" @submit.prevent="createAdminUser">
                <div class="col-md-4">
                  <label class="form-label">Full Name</label>
                  <input
                    v-model.trim="newAdminForm.name"
                    type="text"
                    class="form-control"
                    required
                  />
                </div>

                <div class="col-md-4">
                  <label class="form-label">Email</label>
                  <input
                    v-model.trim="newAdminForm.email"
                    type="email"
                    class="form-control"
                    required
                  />
                </div>

                <div class="col-md-4">
                  <label class="form-label">Phone</label>
                  <input
                    v-model.trim="newAdminForm.phone"
                    type="text"
                    class="form-control"
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Group Role</label>
                  <select
                    v-model="newAdminForm.role"
                    class="form-select"
                    required
                  >
                    <option value="admin">Admin</option>
                    <option value="treasurer">Treasurer</option>
                  </select>
                </div>

                <div class="col-md-6 d-flex align-items-end">
                  <button class="btn btn-primary w-100" :disabled="assigning">
                    {{ assigning ? "Creating..." : "Create User and Assign" }}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-light" data-bs-dismiss="modal">Close</button>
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
  name: "OwnerGroupsView",

  data() {
    return {
      loading: false,
      saving: false,
      assigning: false,
      adminsLoading: false,

      error: "",
      success: "",
      modalError: "",
      modalSuccess: "",

      groups: [],
      admins: [],
      selectedGroup: null,

      filters: {
        q: "",
        status: "",
      },

      pagination: {
        current_page: 1,
        last_page: 1,
      },

      form: {
        name: "",
        code: "",
        email: "",
        phone: "",
        description: "",
      },
      newAdminForm: {
        name: "",
        email: "",
        phone: "",
        role: "admin",
      },

      adminForm: {
        user_id: "",
        role: "admin",
      },
    };
  },

  mounted() {
    this.loadGroups();
  },

  methods: {
    async loadGroups(page = 1) {
      this.loading = true;
      this.error = "";
      this.success = "";

      try {
        const response = await http.get("/owner/groups", {
          params: {
            page,
            q: this.filters.q || undefined,
            status: this.filters.status || undefined,
          },
        });

        this.groups = response.data?.data || [];

        this.pagination = {
          current_page: response.data?.current_page || 1,
          last_page: response.data?.last_page || 1,
        };
      } catch (error) {
        this.error = error.response?.data?.message || "Failed to load groups.";
      } finally {
        this.loading = false;
      }
    },

    async createAdminUser() {
      if (!this.selectedGroup) return;

      this.assigning = true;
      this.modalError = "";
      this.modalSuccess = "";

      try {
        await http.post(
          `/owner/groups/${this.selectedGroup.id}/admins/create`,
          {
            name: this.newAdminForm.name,
            email: this.newAdminForm.email,
            phone: this.newAdminForm.phone || null,
            role: this.newAdminForm.role,
            is_active: true,
          },
        );

        this.modalSuccess = "Group admin user created successfully.";

        this.newAdminForm = {
          name: "",
          email: "",
          phone: "",
          role: "admin",
        };

        await this.loadAdmins(this.selectedGroup.id);
        await this.loadGroups(this.pagination.current_page);
      } catch (error) {
        this.modalError =
          error.response?.data?.message || "Failed to create group admin user.";
      } finally {
        this.assigning = false;
      }
    },

    resetFilters() {
      this.filters = {
        q: "",
        status: "",
      };

      this.loadGroups(1);
    },

    async createGroup() {
      this.saving = true;
      this.error = "";
      this.success = "";

      try {
        const payload = {
          name: this.form.name,
          code: this.form.code || null,
          email: this.form.email || null,
          phone: this.form.phone || null,
          description: this.form.description || null,
        };

        await http.post("/owner/groups", payload);

        this.success = "Group created successfully.";

        this.resetForm();
        this.closeModal("createGroupModal");

        await this.loadGroups(1);
      } catch (error) {
        this.error = error.response?.data?.message || "Failed to create group.";
      } finally {
        this.saving = false;
      }
    },

    async openAdminsModal(group) {
      this.selectedGroup = group;
      this.admins = [];
      this.modalError = "";
      this.modalSuccess = "";
      this.adminForm = {
        user_id: "",
        role: "admin",
      };

      this.openModal("adminsModal");

      await this.loadAdmins(group.id);
    },

    async loadAdmins(groupId) {
      this.adminsLoading = true;
      this.modalError = "";

      try {
        const response = await http.get(`/owner/groups/${groupId}/admins`);
        this.admins = response.data?.data || [];
      } catch (error) {
        this.modalError =
          error.response?.data?.message || "Failed to load group admins.";
      } finally {
        this.adminsLoading = false;
      }
    },

    async assignAdmin() {
      if (!this.selectedGroup) return;

      this.assigning = true;
      this.modalError = "";
      this.modalSuccess = "";

      try {
        await http.post(`/owner/groups/${this.selectedGroup.id}/admins`, {
          user_id: Number(this.adminForm.user_id),
          role: this.adminForm.role,
          is_active: true,
        });

        this.modalSuccess = "Admin assigned successfully.";

        this.adminForm = {
          user_id: "",
          role: "admin",
        };

        await this.loadAdmins(this.selectedGroup.id);
        await this.loadGroups(this.pagination.current_page);
      } catch (error) {
        this.modalError =
          error.response?.data?.message || "Failed to assign admin.";
      } finally {
        this.assigning = false;
      }
    },

    resetForm() {
      this.form = {
        name: "",
        code: "",
        email: "",
        phone: "",
        description: "",
        admin_user_id: "",
        admin_role: "admin",
      };
    },

    openCreateModal() {
      this.resetForm();
      this.error = "";
      this.success = "";
      this.openModal("createGroupModal");
    },

    openModal(id) {
      const el = document.getElementById(id);

      if (!el) {
        this.error = `Modal not found: ${id}`;
        return;
      }

      const modal = Modal.getOrCreateInstance(el);
      modal.show();
    },

    closeModal(id) {
      const el = document.getElementById(id);

      if (!el) return;

      const modal = Modal.getInstance(el);

      if (modal) {
        modal.hide();
      }
    },

    formatRole(role) {
      if (!role) return "-";

      return String(role)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
    },

    formatDate(date) {
      if (!date) return "-";

      return new Date(date).toLocaleDateString();
    },

    logout() {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("active_group_id");
      localStorage.removeItem("active_group_name");
      localStorage.removeItem("active_group_role");

      this.$router.replace("/login/sms");
    },
  },
};
</script>

<style scoped>
.owner-page {
  min-height: 100vh;
  background: #f5f7fb;
}

.owner-navbar {
  background: linear-gradient(135deg, #0b1020, #123b6d);
}

.card {
  border-radius: 16px;
}

.table th {
  color: #6c757d;
  font-weight: 700;
  font-size: 13px;
  text-transform: uppercase;
}

.badge {
  text-transform: capitalize;
}
</style>
