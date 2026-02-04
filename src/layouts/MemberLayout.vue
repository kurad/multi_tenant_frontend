<template>
  <div class="app-shell">
    <aside class="sidebar border-end">
      <div class="sidebar-header d-flex align-items-center gap-2 px-3">
        <div class="brand-icon">
          <i class="bi bi-piggy-bank"></i>
        </div>
        <div>
          <div class="brand-title">Group Savings</div>
          <div class="brand-subtitle">Member Panel</div>
        </div>
      </div>

      <nav class="nav flex-column px-2 mt-2">
        <template v-for="(sec, i) in filteredMenu" :key="i">
          <div v-if="sec.section" class="px-2 mt-3 mb-2 text-uppercase small text-muted fw-semibold">
            {{ sec.section }}
          </div>

          <RouterLink
            v-for="item in sec.items"
            :key="item.to"
            :to="item.to"
            class="nav-link"
            active-class="active"
            exact-active-class="active"
          >
            <i :class="`bi ${item.icon} me-2`"></i> {{ item.label }}
          </RouterLink>
        </template>

        <!-- Admin entry point (ONLY for admin/treasurer) -->
        <div v-if="isAdmin" class="px-2 mt-3 mb-2 text-uppercase small text-muted fw-semibold">
          Admin
        </div>
        <RouterLink
          v-if="isAdmin"
          to="/admin"
          class="nav-link"
          active-class="active"
          exact-active-class="active"
        >
          <i class="bi bi-shield-lock me-2"></i> Admin Panel
        </RouterLink>
      </nav>

      <div class="sidebar-footer mt-auto px-3 py-3 border-top">
        <div class="d-flex align-items-center gap-2">
          <div class="avatar">{{ initials }}</div>
          <div class="flex-grow-1">
            <div class="fw-semibold">{{ user?.name || "User" }}</div>
            <div class="text-muted small">{{ user?.role || "-" }}</div>
          </div>
          <button class="btn btn-sm btn-outline-secondary" @click="doLogout" title="Logout">
            <i class="bi bi-box-arrow-right"></i>
          </button>
        </div>
      </div>
    </aside>

    <div class="main">
      <header class="topbar border-bottom bg-white">
        <div class="d-flex align-items-center justify-content-between px-3" style="height: 64px">
          <div class="d-flex align-items-center gap-3">
            <div class="fw-semibold text-dark">Welcome, {{ user?.name || "..." }}</div>
            <span class="badge text-bg-light border">{{ user?.role || "member" }}</span>
          </div>

          <div class="d-flex align-items-center gap-2">
            <div class="topbar-chip">
              <i class="bi bi-shield-lock me-1"></i> Secure OTP Login
            </div>
          </div>
        </div>
      </header>

      <main class="content p-4">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script>
import { MENU_MEMBER } from "@/config/menu";
import { canAccess } from "@/utils/acl";
import { getUser, logout } from "@/services/auth";

export default {
  name: "MemberLayout",
  data() {
    return {
      user: getUser(),
      MENU: MENU_MEMBER,
    };
  },
  computed: {
    filteredMenu() {
      const u = this.user;
      return this.MENU
        .filter((sec) => canAccess(u, sec.roles || []))
        .map((sec) => ({
          ...sec,
          items: (sec.items || []).filter((item) => canAccess(u, item.roles || [])),
        }))
        .filter((sec) => sec.items.length > 0);
    },
    initials() {
      const n = this.user?.name || "";
      const parts = n.trim().split(" ").filter(Boolean);
      const a = parts[0]?.[0] || "U";
      const b = parts[1]?.[0] || "";
      return (a + b).toUpperCase();
    },
    isAdmin() {
      return ["admin", "treasurer"].includes(this.user?.role);
    },
  },
  watch: {
    $route() {
      this.user = getUser();
    },
  },
  mounted() {
    this.user = getUser();
  },
  methods: {
    async doLogout() {
      await logout();
      this.$router.push("/login");
    },
  },
};
</script>

<style scoped>
.app-shell {
  display: grid;
  grid-template-columns: 280px 1fr;
  min-height: 100vh;
  background: #f6f7fb;
}
.sidebar {
  background: #fff;
  display: flex;
  flex-direction: column;
}
.sidebar-header {
  height: 72px;
}
.brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: rgba(13, 110, 253, 0.1);
  color: #0d6efd;
  font-size: 20px;
}
.brand-title {
  font-weight: 800;
  line-height: 1.1;
}
.brand-subtitle {
  font-size: 12px;
  color: #6c757d;
}
.nav-link {
  border-radius: 10px;
  color: #334155;
  padding: 10px 12px;
  margin: 4px 6px;
  display: flex;
  align-items: center;
}
.nav-link:hover {
  background: rgba(13, 110, 253, 0.08);
  color: #0d6efd;
}
.nav-link.active {
  background: rgba(13, 110, 253, 0.12);
  color: #0d6efd;
  font-weight: 700;
}
.avatar {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: #0d6efd;
  color: #fff;
  font-weight: 800;
}
.main {
  display: flex;
  flex-direction: column;
}
.topbar-chip {
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  padding: 8px 10px;
  border-radius: 999px;
  font-size: 13px;
  color: #0f172a;
}
.content {
  min-height: calc(100vh - 64px);
}
</style>
