<template>
  <div class="container py-5">
    <div class="row justify-content-center">
      <div class="col-lg-7 col-md-9">
        <div class="card shadow-sm border-0">
          <div class="card-body p-4">
            <h4 class="mb-2">Select Savings Group</h4>
            <p class="text-muted mb-4">
              Choose the group you want to work with.
            </p>

            <div v-if="loading" class="text-center py-4">
              <div class="spinner-border" role="status"></div>
              <div class="mt-2 text-muted">Loading your groups...</div>
            </div>

            <div v-else-if="groups.length === 0" class="alert alert-warning">
              You are not assigned to any active group.
            </div>

            <div v-else class="list-group">
              <button
                v-for="group in groups"
                :key="group.id"
                type="button"
                class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                :disabled="selecting"
                @click="selectGroup(group)"
              >
                <div>
                  <div class="fw-semibold">{{ group.name }}</div>
                  <small class="text-muted">
                    Role: {{ formatRole(group.role) }}
                  </small>
                </div>

                <span class="badge bg-primary rounded-pill">
                  {{ selecting ? "Please wait..." : "Select" }}
                </span>
              </button>
            </div>

            <div v-if="error" class="alert alert-danger mt-3 mb-0">
              {{ error }}
            </div>

            <div class="mt-3">
              <button
                type="button"
                class="btn btn-outline-secondary btn-sm"
                @click="logout"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "@/services/http";

export default {
  name: "SelectGroupView",

  data() {
    return {
      loading: false,
      selecting: false,
      groups: [],
      error: "",
      hasLoaded: false,
    };
  },

  mounted() {
    this.loadGroups();
  },

  methods: {
    async loadGroups() {
      if (this.loading || this.hasLoaded) return;

      this.loading = true;
      this.error = "";

      try {
        const response = await http.get("/my-groups");

        this.groups = response.data?.data || [];

        /*
         * Do not auto-select here.
         * Manual selection prevents redirect loops and repeated /my-groups calls.
         */
      } catch (error) {
        if (error.response?.status === 429) {
          this.error = "Too many attempts. Please wait a minute, then try again.";
        } else {
          this.error =
            error.response?.data?.message ||
            "Failed to load your groups.";
        }
      } finally {
        this.loading = false;
        this.hasLoaded = true;
      }
    },

    selectGroup(group) {
      if (this.selecting) return;

      this.selecting = true;
      this.error = "";

      localStorage.setItem("active_group_id", group.id);
      localStorage.setItem("active_group_name", group.name);
      localStorage.setItem("active_group_role", group.role);

      const adminRoles = ["admin", "treasurer"];

      if (adminRoles.includes(group.role)) {
        this.$router.replace("/admin");
      } else {
        this.$router.replace("/me");
      }
    },

    formatRole(role) {
      if (!role) return "Member";

      return String(role)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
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