export const formatService = {
  ymd(d = new Date()) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  },
  // YYYY-MM  ✅ (this is what your error complains about)
  ym(d) {
    const dt = d instanceof Date ? d : new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  },
  money(n) {
    const x = Number(n || 0);
    return x.toLocaleString("en-US", { maximumFractionDigits: 2 });
  },
  niceDate(dt) {
    if (!dt) return "";
    // supports ISO strings
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return String(dt);
    return d.toLocaleDateString("en-GB"); // 03/02/2026 style
  },

  statusBadge(status) {
    switch (String(status || "").toLowerCase()) {
      case "active":
        return "text-bg-primary";
      case "completed":
        return "text-bg-success";
      case "defaulted":
        return "text-bg-danger";
      case "pending":
        return "text-bg-warning";
      case "approved":
        return "text-bg-info";
      default:
        return "text-bg-light border";
    }
  },
  isOverdue(loan) {
    const due = loan?.due_date ? new Date(loan.due_date) : null;
    if (!due || Number.isNaN(due.getTime())) return false;
    const outstanding = Number(loan?.outstanding?.total ?? 0);
    if (outstanding <= 0) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return due < today && String(loan?.status) === "active";
  },
};
