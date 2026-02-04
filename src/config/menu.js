import { ROLES } from "../utils/acl";

export const MENU_MEMBER = [
  {
    section: "My Area",
    items: [
      { label: "My Dashboard", icon: "bi-person-circle", to: "/me", roles: [ROLES.MEMBER, ROLES.TREASURER, ROLES.ADMIN] },
      { label: "My Statement", icon: "bi-file-earmark-text", to: "/me/statement", roles: [ROLES.MEMBER, ROLES.TREASURER, ROLES.ADMIN] },
      { label: "My Contributions", icon: "bi-cash-coin", to: "/me/contributions", roles: [ROLES.MEMBER, ROLES.TREASURER, ROLES.ADMIN] },
      { label: "My Loans", icon: "bi-bank", to: "/me/loans", roles: [ROLES.MEMBER, ROLES.TREASURER, ROLES.ADMIN] },
      { label: "My Penalties", icon: "bi-exclamation-triangle", to: "/me/penalties", roles: [ROLES.MEMBER, ROLES.TREASURER, ROLES.ADMIN] },
    ],
  },
];

export const MENU_ADMIN = [
  {
    section: "Administration",
    roles: [ROLES.ADMIN, ROLES.TREASURER],
    items: [
      { label: "Admin Overview", icon: "bi-speedometer2", to: "/admin", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Statement", icon: "bi-cash-coin", to: "/admin/statement", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Members", icon: "bi-people", to: "/admin/members", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Contributions", icon: "bi-cash-coin", to: "/admin/contributions", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Monthly Bulk Entry", icon: "bi-cash-coin", to: "/admin/contributions/bulk", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Loans", icon: "bi-bank", to: "/admin/loans", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Penalties", icon: "bi-exclamation-triangle", to: "/admin/penalties", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Expenses", icon: "bi-receipt", to: "/admin/expenses", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      // { label: "Profit", icon: "bi-graph-up-arrow", to: "/admin/profit", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Commitments", icon: "bi-check2-circle", to: "/admin/commitments", roles: [ROLES.ADMIN, ROLES.TREASURER] },
      { label: "Settings", icon: "bi-gear", to: "/admin/settings/financial-years", roles: [ROLES.ADMIN] },
    ],
  },
];
