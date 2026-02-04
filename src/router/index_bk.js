import { createRouter, createWebHistory } from "vue-router";
import LoginView from "../views/LoginView.vue";

// NOTE: keep your existing view imports / paths
import MembersView from "@/views/admin/MembersView.vue";
import AdminBulkContributions from "@/views/admin/AdminBulkContributions.vue";
import DashboardView from "../views/me/DashboardView.vue"; // your current admin dashboard view

const routes = [
  // -------------------------
  // Guest
  // -------------------------
  {
    path: "/login",
    name: "login",
    component: LoginView,
    meta: { guest: true, layout: "guest" },
  },

  // -------------------------
  // Member area
  // -------------------------
  {
    path: "/me",
    name: "member-dashboard",
    component: () => import("../views/me/MemberDashboardView.vue"),
    meta: { auth: true, layout: "member" },
  },
  {
    path: "/me/statement",
    name: "my-statements",
    component: () => import("@/views/me/MyStatementView.vue"),
    meta: { auth: true, layout: "member" },
  },
  {
    path: "/me/contributions",
    name: "my-contributions",
    component: () => import("@/views/me/MyContributionsView.vue"),
    meta: { auth: true, layout: "member" },
  },
  {
    path: "/me/loans",
    name: "my-loans",
    component: () => import("@/views/me/MyLoans.vue"),
    meta: { auth: true, layout: "member" },
  },
  // -------------------------
  // Admin area (moved to /admin/*)
  // -------------------------
  {
    path: "/admin",
    name: "admin-dashboard",
    component: DashboardView,
    meta: { auth: true, roles: ["admin", "treasurer"], layout: "admin" },
  },
  {
    path: "/admin/members",
    name: "members",
    component: MembersView,
    meta: { auth: true, roles: ["admin", "treasurer"], layout: "admin" },
  },
  {
    path: "/admin/expenses",
    name: "expenses",
    component: () => import("@/views/expenses/ExpensesView.vue"),
    meta: { auth: true, roles: ["admin", "treasurer"], layout: "admin" },
  },
  {
    path: "/admin/contributions",
    name: "contribution-admin",
    component: () => import("@/views/admin/AdminContributionView.vue"),
    meta: { auth: true, roles: ["admin", "treasurer"], layout: "admin" },
  },
  {
    path: "/admin/commitments",
    name: "commitment-admin",
    component: () => import("@/views/admin/AdminCommitmentView.vue"),
    meta: { auth: true, roles: ["admin", "treasurer"], layout: "admin" },
  },
  {
    path: "/admin/contributions/bulk",
    name: "admin-contributions-bulk",
    component: AdminBulkContributions,
    meta: { auth: true, roles: ["admin", "treasurer"], layout: "admin" },
  },
  {
    path: "/admin/loans",
    name: "loan-admin",
    component: () => import("@/views/admin/AdminLoansView.vue"),
    meta: { auth: true, roles: ["admin", "treasurer"], layout: "admin" },
  },
  {
    path: "/admin/settings/financial-years",
    name: "settings-financial-years",
    component: () => import("@/views/admin/SettingsFinancialYearRules.vue"),
    meta: { auth: true, roles: ["admin", "treasurer"] },
  },
  {
    path: "/admin/penalties",
    name: "AdminPenalties",
    component: () => import("@/views/admin/AdminPenalties.vue"),
    meta: { auth: true, roles: ["admin", "treasurer"] },
  },

  // -------------------------
  // Redirects / fallbacks
  // -------------------------
  {
    path: "/",
    redirect: () => {
      const user = getUser();
      if (!user) return "/login";
      return ["admin", "treasurer"].includes(user.role) ? "/admin" : "/me";
    },
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/",
  },
];

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes,
});

function isAuthed() {
  return !!localStorage.getItem("token");
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

router.beforeEach((to) => {
  // Needs auth but not logged in
  if (to.meta.auth && !isAuthed()) return { path: "/login" };

  // Guest route but already logged in
  if (to.meta.guest && isAuthed()) {
    const user = getUser();
    if (!user) return { path: "/login" };

    return ["admin", "treasurer"].includes(user.role)
      ? { path: "/admin" }
      : { path: "/me" };
  }

  // Role-based access
  const user = getUser();
  if (to.meta.roles && user && !to.meta.roles.includes(user.role)) {
    // Non-admin trying to access admin page
    return { path: "/me" };
  }
});

export default router;
