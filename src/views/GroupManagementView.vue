<template>
  <div class="container-fluid py-4">
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h3 class="mb-1">Group Management</h3>
        <p class="text-muted mb-0">
          Create groups, assign admins, and manage group members.
        </p>
      </div>

      <button
        v-if="isOwner"
        class="btn btn-primary"
        data-bs-toggle="modal"
        data-bs-target="#createGroupModal"
      >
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
      <div class="card-header bg-white d-flex justify-content-between align-items-center">
        <h5 class="mb-0">Groups</h5>

        <button class="btn btn-outline-secondary btn-sm" @click="loadGroups">
          <i class="bi bi-arrow-clockwise me-1"></i>
          Refresh
        </button>
      </div>

      <div class="card-body">
        <div v-if="loading" class="text-center py-4">
          <div class="spinner-border" role="status"></div>
          <div class="mt-2 text-muted">Loading groups...</div>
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
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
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
                <td>{{ group.email || "-" }}</td>
                <td>{{ group.phone || "-" }}</td>
                <td>
                  <span
                    class="badge"
                    :class="group.status === 'active' ? 'bg-success' : 'bg-secondary'"
                  >
                    {{ group.status }}
                  </span>
                </td>
                <td class="text-end">
                  <button
                    class="btn btn-sm btn-outline-primary"
                    @click="openMembers(group)"
                  >
                    Manage Members
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="pagination.last_page > 1" class="d-flex justify-content-end gap-2 mt-3">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="pagination.current_page <= 1"
            @click="changePage(pagination.current_page - 1)"
          >
            Previous
          </button>

          <span class="small text-muted align-self-center">
            Page {{ pagination.current_page }} of {{ pagination.last_page }}
          </span>

          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="pagination.current_page >= pagination.last_page"
            @click="changePage(pagination.current_page + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Create Group Modal -->
    <div
      class="modal fade"
      id="createGroupModal"
      tabindex="-1"
      aria-hidden="true"
      ref="createGroupModal"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <form @submit.prevent="createGroup">
            <div class="modal-header">
              <h5 class="modal-title">Create New Group</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>

            <div class="modal-body">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">Group Name</label>
                  <input
                    v-model="form.name"
                    type="text"
                    class="form-control"
                    required
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Group Code</label>
                  <input
                    v-model="form.code"
                    type="text"
                    class="form-control"
                    placeholder="Example: SVG-KGL"
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Email</label>
                  <input
                    v-model="form.email"
                    type="email"
                    class="form-control"
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Phone</label>
                  <input
                    v-model="form.phone"
                    type="text"
                    class="form-control"
                  />
                </div>

                <div class="col-12">
                  <label class="form-label">Description</label>
                  <textarea
                    v-model="form.description"
                    class="form-control"
                    rows="2"
                  ></textarea>
                </div>

                <div class="col-md-6">
                  <label class="form-label">Initial Admin User ID</label>
                  <input
                    v-model="form.admin_user_id"
                    type="number"
                    class="form-control"
                    placeholder="Optional"
                  />
                  <small class="text-muted">
                    Enter the user ID of the person who will manage this group.
                  </small>
                </div>

                <div class="col-md-6">
                  <label class="form-label">Initial Admin Role</label>
                  <select v-model="form.admin_role" class="form-select">
                    <option value="admin">Admin</option>
                    <option value="treasurer">Treasurer</option>
                    <option value="member">Member</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-light" data-bs-dismiss="modal">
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

    <!-- Members Modal -->
    <div
      class="modal fade"
      id="membersModal"
      tabindex="-1"
      aria-hidden="true"
      ref="membersModal"
    >
      <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h5 class="modal-title mb-0">Manage Members</h5>
              <small class="text-muted" v-if="selectedGroup">
                {{ selectedGroup.name }}
              </small>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div class="card border mb-4">
              <div class="card-body">
                <h6 class="mb-3">Assign User to Group</h6>

                <form class="row g-3" @submit.prevent="assignUser">
                  <div class="col-md-4">
                    <label class="form-label">User ID</label>
                    <input
                      v-model="assignForm.user_id"
                      type="number"
                      class="form-control"
                      required
                    />
                  </div>

                  <div class="col-md-4">
                    <label class="form-label">Role</label>
                    <select v-model="assignForm.role" class="form-select" required>
                      <option
                        v-for="role in allowedAssignableRoles"
                        :key="role"
                        :value="role"
                      >
                        {{ formatRole(role) }}
                      </option>
                    </select>
                  </div>

                  <div class="col-md-2">
                    <label class="form-label">Status</label>
                    <select v-model="assignForm.is_active" class="form-select">
                      <option :value="true">Active</option>
                      <option :value="false">Inactive</option>
                    </select>
                  </div>

                  <div class="col-md-2 d-flex align-items-end">
                    <button class="btn btn-primary w-100" :disabled="assigning">
                      {{ assigning ? "Saving..." : "Assign" }}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <div v-if="membersLoading" class="text-center py-4">
              <div class="spinner-border" role="status"></div>
              <div class="mt-2 text-muted">Loading members...</div>
            </div>

            <div v-else-if="members.length === 0" class="alert alert-warning">
              No users assigned to this group yet.
            </div>

            <div v-else class="table-responsive">
              <table class="table align-middle">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email / Phone</th>
                    <th>Global Role</th>
                    <th>Group Role</th>
                    <th>Status</th>
                    <th style="width: 260px;">Update</th>
                  </tr>
                </thead>

                <tbody>
                  <tr v-for="member in members" :key="member.id">
                    <td>
                      <div class="fw-semibold">{{ member.name }}</div>
                      <small class="text-muted">ID: {{ member.id }}</small>
                    </td>

                    <td>
                      <div>{{ member.email || "-" }}</div>
                      <small class="text-muted">{{ member.phone || "-" }}</small>
                    </td>

                    <td>{{ formatRole(member.global_role) }}</td>

                    <td>
                      <select
                        v-model="member.group_role"
                        class="form-select form-select-sm"
                        :disabled="member.group_role === 'owner' && !isOwner"
                      >
                        <option
                          v-for="role in rolesForMember(member)"
                          :key="role"
                          :value="role"
                        >
                          {{ formatRole(role) }}
                        </option>
                      </select>
                    </td>

                    <td>
                      <select
                        v-model="member.group_is_active"
                        class="form-select form-select-sm"
                      >
                        <option :value="true">Active</option>
                        <option :value="false">Inactive</option>
                      </select>
                    </td>

                    <td>
                      <div class="d-flex gap-2">
                        <button
                          class="btn btn-sm btn-outline-success"
                          @click="updateMember(member)"
                        >
                          Save
                        </button>

                        <button
                          class="btn btn-sm btn-outline-danger"
                          @click="deactivateMember(member)"
                          :disabled="member.group_role === 'owner'"
                        >
                          Deactivate
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn btn-light" data-bs-dismiss="modal">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";

export default {
  name: "GroupManagementView",

  data() {
    return {
      loading: false,
      saving: false,
      assigning: false,
      membersLoading: false,

      error: "",
      success: "",

      groups: [],
      members: [],
      selectedGroup: null,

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
        admin_user_id: "",
        admin_role: "admin",
      },

      assignForm: {
        user_id: "",
        role: "member",
        is_active: true,
      },
    };
  },

  computed: {
    activeGroupRole() {
      return localStorage.getItem("active_group_role") || "member";
    },

    isOwner() {
      return this.activeGroupRole === "owner";
    },

    allowedAssignableRoles() {
      if (this.isOwner) {
        return ["owner", "admin", "treasurer", "member"];
      }

      return ["admin", "treasurer", "member"];
    },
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
        const response = await http.get("/groups", {
          params: {
            page,
          },
        });

        const payload = response.data;

        this.groups = payload.data || [];

        this.pagination = {
          current_page: payload.current_page || 1,
          last_page: payload.last_page || 1,
        };
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to load groups.";
      } finally {
        this.loading = false;
      }
    },

    changePage(page) {
      this.loadGroups(page);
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
          admin_role: this.form.admin_role || "admin",
        };

        if (this.form.admin_user_id) {
          payload.admin_user_id = Number(this.form.admin_user_id);
        }

        await http.post("/groups", payload);

        this.success = "Group created successfully.";

        this.resetCreateForm();
        this.closeModal("createGroupModal");

        await this.loadGroups();
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to create group.";
      } finally {
        this.saving = false;
      }
    },

    resetCreateForm() {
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

    async openMembers(group) {
      this.selectedGroup = group;
      this.members = [];
      this.error = "";
      this.success = "";

      this.openModal("membersModal");

      await this.loadMembers(group.id);
    },

    async loadMembers(groupId) {
      this.membersLoading = true;

      try {
        const response = await http.get(`/groups/${groupId}/users`);
        this.members = response.data?.data || [];
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to load group members.";
      } finally {
        this.membersLoading = false;
      }
    },

    async assignUser() {
      if (!this.selectedGroup) return;

      this.assigning = true;
      this.error = "";
      this.success = "";

      try {
        await http.post(`/groups/${this.selectedGroup.id}/users`, {
          user_id: Number(this.assignForm.user_id),
          role: this.assignForm.role,
          is_active: this.assignForm.is_active,
        });

        this.success = "User assigned to group successfully.";

        this.assignForm = {
          user_id: "",
          role: "member",
          is_active: true,
        };

        await this.loadMembers(this.selectedGroup.id);
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to assign user.";
      } finally {
        this.assigning = false;
      }
    },

    async updateMember(member) {
      if (!this.selectedGroup) return;

      this.error = "";
      this.success = "";

      try {
        await http.patch(`/groups/${this.selectedGroup.id}/users/${member.id}`, {
          role: member.group_role,
          is_active: member.group_is_active,
        });

        this.success = "Member role updated successfully.";

        await this.loadMembers(this.selectedGroup.id);
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to update member role.";
      }
    },

    async deactivateMember(member) {
      if (!this.selectedGroup) return;

      const confirmed = window.confirm(
        `Deactivate ${member.name} in this group?`
      );

      if (!confirmed) return;

      this.error = "";
      this.success = "";

      try {
        await http.delete(`/groups/${this.selectedGroup.id}/users/${member.id}`);

        this.success = "Member deactivated successfully.";

        await this.loadMembers(this.selectedGroup.id);
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to deactivate member.";
      }
    },

    rolesForMember(member) {
      if (this.isOwner) {
        return ["owner", "admin", "treasurer", "member"];
      }

      if (member.group_role === "owner") {
        return ["owner"];
      }

      return ["admin", "treasurer", "member"];
    },

    formatRole(role) {
      if (!role) return "Member";

      return String(role)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
    },

    openModal(id) {
      const el = document.getElementById(id);

      if (!el || !window.bootstrap) return;

      const modal = window.bootstrap.Modal.getOrCreateInstance(el);
      modal.show();
    },

    closeModal(id) {
      const el = document.getElementById(id);

      if (!el || !window.bootstrap) return;

      const modal = window.bootstrap.Modal.getInstance(el);
      if (modal) modal.hide();
    },
  },
};
</script>