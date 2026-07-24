<template>
  <div class="owner-page">
    <nav class="navbar navbar-expand-lg navbar-dark owner-navbar">
      <div class="container-fluid px-4">
        <router-link class="navbar-brand fw-bold" to="/owner">
          <i class="bi bi-shield-lock me-2"></i>
          System Owner
        </router-link>

        <div class="d-flex align-items-center gap-2">
          <router-link to="/owner/groups" class="btn btn-light btn-sm">
            <i class="bi bi-people me-1"></i>
            Manage Groups
          </router-link>

          <button class="btn btn-outline-light btn-sm" @click="logout">
            <i class="bi bi-box-arrow-right me-1"></i>
            Logout
          </button>
        </div>
      </div>
    </nav>

    <main class="container py-4">
      <div class="hero-card mb-4">
        <div>
          <div class="small text-muted mb-1">Welcome back</div>
          <h2 class="mb-2">System Owner Dashboard</h2>
          <p class="mb-0 text-muted">
            Create savings groups, assign group admins, and supervise the platform setup.
          </p>
        </div>

        <router-link to="/owner/groups" class="btn btn-primary">
          <i class="bi bi-plus-circle me-1"></i>
          Create / Manage Groups
        </router-link>
      </div>

      <div class="row g-3">
        <div class="col-md-4">
          <div class="stat-card">
            <div class="stat-icon">
              <i class="bi bi-collection"></i>
            </div>
            <div>
              <div class="stat-value">{{ stats.totalGroups }}</div>
              <div class="stat-label">Total Groups</div>
            </div>
          </div>
        </div>

        <div class="col-md-4">
          <div class="stat-card">
            <div class="stat-icon">
              <i class="bi bi-check-circle"></i>
            </div>
            <div>
              <div class="stat-value">{{ stats.activeGroups }}</div>
              <div class="stat-label">Active Groups</div>
            </div>
          </div>
        </div>

        <div class="col-md-4">
          <div class="stat-card">
            <div class="stat-icon">
              <i class="bi bi-people"></i>
            </div>
            <div>
              <div class="stat-value">{{ stats.activeUsers }}</div>
              <div class="stat-label">Assigned Users</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm mt-4">
        <div class="card-header bg-white d-flex justify-content-between align-items-center">
          <h5 class="mb-0">Recent Groups</h5>
          <router-link to="/owner/groups" class="btn btn-outline-primary btn-sm">
            View All
          </router-link>
        </div>

        <div class="card-body">
          <div v-if="loading" class="text-center py-4">
            <div class="spinner-border" role="status"></div>
            <div class="text-muted mt-2">Loading groups...</div>
          </div>

          <div v-else-if="groups.length === 0" class="alert alert-warning mb-0">
            No groups created yet.
          </div>

          <div v-else class="table-responsive">
            <table class="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Group</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Active Users</th>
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
                    <span
                      class="badge"
                      :class="group.status === 'active' ? 'bg-success' : 'bg-secondary'"
                    >
                      {{ group.status }}
                    </span>
                  </td>
                  <td>{{ group.active_users_count || 0 }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="error" class="alert alert-danger mt-3 mb-0">
            {{ error }}
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import http from "@/services/http";

export default {
  name: "SystemOwnerDashboardView",

  data() {
    return {
      loading: false,
      error: "",
      groups: [],
      stats: {
        totalGroups: 0,
        activeGroups: 0,
        activeUsers: 0,
      },
    };
  },

  mounted() {
    this.loadGroups();
  },

  methods: {
    async loadGroups() {
      this.loading = true;
      this.error = "";

      try {
        const response = await http.get("/owner/groups", {
          params: {
            page: 1,
          },
        });

        const groups = response.data?.data || [];

        this.groups = groups.slice(0, 5);

        this.stats.totalGroups = response.data?.total || groups.length;
        this.stats.activeGroups = groups.filter((g) => g.status === "active").length;
        this.stats.activeUsers = groups.reduce(
          (sum, group) => sum + Number(group.active_users_count || 0),
          0
        );
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "Failed to load system owner dashboard.";
      } finally {
        this.loading = false;
      }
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

.hero-card {
  background: #fff;
  border-radius: 18px;
  padding: 28px;
  box-shadow: 0 8px 25px rgba(15, 23, 42, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
}

.stat-card {
  background: #fff;
  border-radius: 16px;
  padding: 22px;
  box-shadow: 0 8px 25px rgba(15, 23, 42, 0.06);
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: #eef5ff;
  color: #0d6efd;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.stat-value {
  font-size: 26px;
  font-weight: 800;
}

.stat-label {
  color: #6c757d;
  font-size: 14px;
}

@media (max-width: 768px) {
  .hero-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>