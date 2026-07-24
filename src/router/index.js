import { createRouter, createWebHistory } from "vue-router";

import AdminLayout from "@/layouts/AdminLayout.vue";
import MemberLayout from "@/layouts/MemberLayout.vue";

import DashboardView from "@/views/admin/DashboardView.vue";
import MembersView from "@/views/admin/MembersView.vue";
import AdminBulkContributions from "@/views/admin/AdminBulkContributions.vue";

const routes = [
  // Guest
  {
    path: "/login/sms",
    name: "login-sms",
    component: () => import("@/views/LoginViewSMS.vue"),
    meta: { guest: true },
  },
  {
    path: "/login",
    name: "login",
    component: () => import("@/views/LoginView.vue"),
    meta: { guest: true },
  },

  // System Owner area
  {
    path: "/owner",
    name: "SystemOwnerDashboard",
    component: () => import("@/views/owner/SystemOwnerDashboardView.vue"),
    meta: {
      requiresAuth: true,
      requiresSystemOwner: true,
      skipGroupCheck: true,
    },
  },
  {
    path: "/owner/groups",
    name: "OwnerGroups",
    component: () => import("@/views/owner/OwnerGroupsView.vue"),
    meta: {
      requiresAuth: true,
      requiresSystemOwner: true,
      skipGroupCheck: true,
    },
  },

  // Group selection
  {
    path: "/select-group",
    name: "SelectGroup",
    component: () => import("@/views/SelectGroupView.vue"),
    meta: {
      requiresAuth: true,
      skipGroupCheck: true,
    },
  },

  // Group management inside selected group
  {
    path: "/groups",
    name: "GroupManagement",
    component: () => import("@/views/GroupManagementView.vue"),
    meta: {
      requiresAuth: true,
      requiresGroup: true,
      allowedGroupRoles: ["owner", "admin"],
    },
  },

  // Member area
  {
    path: "/me",
    component: MemberLayout,
    meta: {
      requiresAuth: true,
      requiresGroup: true,
    },
    children: [
      {
        path: "",
        name: "member-dashboard",
        component: () => import("@/views/me/MemberDashboardView.vue"),
      },
      {
        path: "statement",
        name: "my-statements",
        component: () => import("@/views/me/MyStatementView.vue"),
      },
      {
        path: "contributions",
        name: "my-contributions",
        component: () => import("@/views/me/MyContributionsView.vue"),
      },
      {
        path: "loans",
        name: "my-loans",
        component: () => import("@/views/me/MyLoans.vue"),
      },
      {
        path: "my-loan-applications",
        name: "my-loan-applications",
        component: () => import("@/views/me/MyLoanApplicationsView.vue"),
      },
      {
        path: "withdrawals",
        name: "my-withdrawals",
        component: () => import("@/views/me/MyWithdrawalsView.vue"),
      },
      {
        path: "penalties",
        name: "my-penalties",
        component: () => import("@/views/me/MyPenaltiesView.vue"),
      },
    ],
  },

  // Admin area for selected group
  {
    path: "/admin",
    component: AdminLayout,
    meta: {
      requiresAuth: true,
      requiresGroup: true,
      allowedGroupRoles: ["owner", "admin", "treasurer"],
    },
    children: [
      {
        path: "",
        name: "admin-dashboard",
        component: DashboardView,
      },
      {
        path: "members",
        name: "admin-members",
        component: MembersView,
      },
      {
        path: "expenses",
        name: "admin-expenses",
        component: () => import("@/views/expenses/ExpensesView.vue"),
      },
      {
        path: "contributions",
        name: "admin-contributions",
        component: () => import("@/views/admin/AdminContributionView.vue"),
      },
      {
        path: "commitments",
        name: "admin-commitments",
        component: () => import("@/views/admin/AdminCommitmentView.vue"),
      },
      {
        path: "contributions/bulk",
        name: "admin-contributions-bulk",
        component: AdminBulkContributions,
      },
      {
        path: "loans/import",
        name: "AdminLoanBulkImport",
        component: () => import("@/views/admin/AdminLoanBulkImport.vue"),
      },
      {
        path: "loans/repayment-sheet",
        name: "LoanRepaymentSheet",
        component: () => import("@/views/admin/LoanRepaymentSheetView.vue"),
      },
      {
        path: "reconciliation",
        name: "Reconciliation",
        component: () => import("@/views/admin/ReconciliationView.vue"),
      },
      {
        path: "loans",
        name: "admin-loans",
        component: () => import("@/views/admin/AdminLoansView.vue"),
      },
      {
        path: "loan-applications-review",
        name: "loan-applications-review",
        component: () => import("@/views/admin/LoanApplicationsReviewView.vue"),
      },
      {
        path: "reports/monthly-matrix",
        name: "MonthlyMatrixReport",
        component: () =>
          import("@/views/admin/reports/MonthlyMatrixReportView.vue"),
      },
      {
        path: "withdrawals",
        name: "withdrawal-review",
        component: () => import("@/views/admin/WithdrawalReviewView.vue"),
      },
      {
        path: "penalties",
        name: "admin-penalties",
        component: () => import("@/views/admin/AdminPenalties.vue"),
      },
      {
        path: "settings/financial-years",
        name: "admin-settings-financial-years",
        component: () => import("@/views/admin/SettingsFinancialYearRules.vue"),
      },
      {
        path: "statement",
        name: "admin-statement",
        component: () => import("@/views/admin/AdminStatementView.vue"),
      },
      {
        path: "profit-cycle",
        name: "admin-profit-cycle",
        component: () => import("@/views/admin/ProfitCyclesAdmin.vue"),
      },
      {
        path: "members/:id/financial-statement",
        name: "MemberFinancialStatement",
        component: () =>
          import("@/views/admin/MemberFinancialStatementView.vue"),
      },
      {
        path: "payroll-batches",
        name: "PayrollBatches",
        component: () => import("@/views/admin/PayrollBatchesView.vue"),
      },
      {
        path: "/admin/settings/rules",
        name: "GroupRulesSettings",
        component: () =>
          import("@/views/admin/settings/GroupRulesSettingsView.vue"),
        meta: {
          requiresAuth: true,
          requiresGroup: true,
          allowedGroupRoles: ["admin"],
        },
      },
      {
        path: "/admin/financial-year-closures",
        name: "FinancialYearClosures",
        component: () => import("@/views/admin/FinancialYearClosuresView.vue"),
        meta: {
          requiresAuth: true,
          requiresGroup: true,
          allowedGroupRoles: ["admin", "treasurer"],
        },
      },
    ],
  },

  // Root redirect
  {
    path: "/",
    redirect: () => {
      if (!isAuthed()) return "/login/sms";

      const user = getUser();

      if (isSystemOwner(user)) {
        return "/owner";
      }

      const activeGroupId = getActiveGroupId();
      const activeGroupRole = getActiveGroupRole();

      if (!activeGroupId) return "/select-group";

      const adminRoles = ["owner", "admin", "treasurer"];

      return adminRoles.includes(activeGroupRole) ? "/admin" : "/me";
    },
  },

  { path: "/:pathMatch(.*)*", redirect: "/" },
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

function getActiveGroupId() {
  return localStorage.getItem("active_group_id");
}

function getActiveGroupRole() {
  return localStorage.getItem("active_group_role") || "member";
}

function isSystemOwner(user) {
  return user?.role === "system_owner";
}

router.beforeEach((to) => {
  const authed = isAuthed();
  const user = getUser();
  const activeGroupId = getActiveGroupId();
  const activeGroupRole = getActiveGroupRole();

  // Guest route but already logged in
  if (to.meta.guest && authed) {
    if (isSystemOwner(user)) {
      return { path: "/owner" };
    }

    if (!activeGroupId) {
      return { path: "/select-group" };
    }

    const adminRoles = ["owner", "admin", "treasurer"];

    return adminRoles.includes(activeGroupRole)
      ? { path: "/admin" }
      : { path: "/me" };
  }

  // Needs auth but not logged in
  if (to.meta.requiresAuth && !authed) {
    return { path: "/login/sms" };
  }

  // System owner route protection
  if (to.meta.requiresSystemOwner && !isSystemOwner(user)) {
    return { path: "/" };
  }

  // If system owner tries normal group area without selected group,
  // keep them in owner area instead of select-group.
  if (isSystemOwner(user) && to.meta.requiresGroup && !activeGroupId) {
    return { path: "/owner" };
  }

  // Needs selected group but no active group
  if (to.meta.requiresGroup && !to.meta.skipGroupCheck && !activeGroupId) {
    return { path: "/select-group" };
  }

  // Group-role access control
  if (
    to.meta.allowedGroupRoles &&
    !to.meta.allowedGroupRoles.includes(activeGroupRole)
  ) {
    return { path: "/me" };
  }

  return true;
});

export default router;
