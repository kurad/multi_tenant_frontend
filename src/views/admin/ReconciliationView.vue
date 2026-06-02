<template>
  <div class="container-fluid py-3 py-md-4 reconciliation-page">
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
      <div>
        <h3 class="fw-bold mb-1">Monthly Reconciliation</h3>
        <div class="text-muted small">
          Compare expected records with actual postings, drill down into differences, explain, review, and close a period.
        </div>
      </div>

      <div class="d-flex gap-2 flex-wrap no-print">
        <button class="btn btn-outline-secondary btn-sm" @click="printPage" :disabled="!reconciliation">
          <i class="bi bi-printer me-1"></i>Print
        </button>

        <button class="btn btn-outline-primary btn-sm" @click="load" :disabled="loading">
          <i class="bi bi-arrow-repeat me-1"></i>{{ loading ? "Loading..." : "Refresh" }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger d-flex align-items-start gap-2">
      <i class="bi bi-exclamation-triangle mt-1"></i>
      <div>{{ error }}</div>
    </div>

    <div v-if="success" class="alert alert-success d-flex align-items-start gap-2">
      <i class="bi bi-check-circle mt-1"></i>
      <div>{{ success }}</div>
    </div>

    <div class="card shadow-sm border-0 mb-3 no-print">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label small text-muted mb-1">Period</label>
            <input v-model="periodKey" type="month" class="form-control form-control-sm" />
          </div>

          <div class="col-md-3">
            <div class="form-check mt-4">
              <input
                id="replace"
                v-model="replace"
                type="checkbox"
                class="form-check-input"
                :disabled="isClosed"
              />
              <label for="replace" class="form-check-label">
                Replace existing draft
              </label>
            </div>
          </div>

          <div class="col-md-6 d-flex gap-2 flex-wrap justify-content-md-end">
            <button
              class="btn btn-primary btn-sm"
              @click="generate"
              :disabled="generating || !periodKey || isClosed"
            >
              <span v-if="generating" class="spinner-border spinner-border-sm me-1"></span>
              <i v-else class="bi bi-magic me-1"></i>
              Generate
            </button>

            <button
              class="btn btn-outline-success btn-sm"
              @click="review"
              :disabled="!canReview || reviewing"
            >
              <span v-if="reviewing" class="spinner-border spinner-border-sm me-1"></span>
              <i v-else class="bi bi-check2-circle me-1"></i>
              Mark Reviewed
            </button>

            <button
              class="btn btn-success btn-sm"
              @click="closePeriod"
              :disabled="!canClose || closing"
            >
              <span v-if="closing" class="spinner-border spinner-border-sm me-1"></span>
              <i v-else class="bi bi-lock me-1"></i>
              Close Period
            </button>
          </div>
        </div>

        <div v-if="isClosed" class="alert alert-light border small mt-3 mb-0">
          <i class="bi bi-lock-fill me-1"></i>
          This reconciliation period is closed. It cannot be regenerated or edited.
        </div>
      </div>
    </div>

    <div v-if="loading" class="card shadow-sm border-0">
      <div class="card-body text-center text-muted py-4">
        <span class="spinner-border spinner-border-sm me-2"></span>
        Loading reconciliation...
      </div>
    </div>

    <div v-else-if="!reconciliation" class="card shadow-sm border-0">
      <div class="card-body text-center py-5">
        <div class="empty-icon mb-3">
          <i class="bi bi-clipboard-check"></i>
        </div>
        <h5 class="fw-bold">No reconciliation generated</h5>
        <div class="text-muted">
          Select a period and click <strong>Generate</strong> to create reconciliation checks.
        </div>
      </div>
    </div>

    <template v-else>
      <div class="card shadow-sm border-0 mb-3">
        <div class="card-body">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
            <div>
              <div class="text-muted small">Period</div>
              <h4 class="fw-bold mb-1">{{ reconciliation.period_key }}</h4>
              <span class="badge" :class="reconciliationStatusBadge(reconciliation.status)">
                {{ reconciliation.status }}
              </span>
            </div>

            <div class="text-md-end">
              <div class="text-muted small">Created by</div>
              <div class="fw-semibold">{{ reconciliation.creator?.name || "-" }}</div>
              <div class="small text-muted">{{ niceDateTime(reconciliation.created_at) }}</div>
            </div>

            <div class="text-md-end">
              <div class="text-muted small">Reviewed by</div>
              <div class="fw-semibold">{{ reconciliation.reviewer?.name || "-" }}</div>
              <div class="small text-muted">{{ niceDateTime(reconciliation.reviewed_at) }}</div>
            </div>

            <div class="text-md-end">
              <div class="text-muted small">Closed by</div>
              <div class="fw-semibold">{{ reconciliation.closer?.name || "-" }}</div>
              <div class="small text-muted">{{ niceDateTime(reconciliation.closed_at) }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-md-3">
          <div class="summary-card">
            <div class="text-muted small">Checks</div>
            <div class="summary-value">{{ items.length }}</div>
          </div>
        </div>

        <div class="col-md-3">
          <div class="summary-card">
            <div class="text-muted small">Matched</div>
            <div class="summary-value text-success">{{ counts.matched }}</div>
          </div>
        </div>

        <div class="col-md-3">
          <div class="summary-card">
            <div class="text-muted small">Differences</div>
            <div class="summary-value text-danger">{{ counts.difference }}</div>
          </div>
        </div>

        <div class="col-md-3">
          <div class="summary-card">
            <div class="text-muted small">Explained / Adjusted</div>
            <div class="summary-value text-primary">{{ counts.explained + counts.adjusted }}</div>
          </div>
        </div>
      </div>

      <div class="card shadow-sm border-0">
        <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <strong>Reconciliation Items</strong>
            <div class="text-muted small">
              Review differences and expand details to identify members causing differences.
            </div>
          </div>

          <select v-model="statusFilter" class="form-select form-select-sm no-print" style="max-width: 180px">
            <option value="">All statuses</option>
            <option value="matched">Matched</option>
            <option value="difference">Difference</option>
            <option value="explained">Explained</option>
            <option value="adjusted">Adjusted</option>
          </select>
        </div>

        <div class="card-body p-0">
          <div class="table-responsive reconciliation-table-wrap">
            <table class="table table-hover align-middle mb-0 reconciliation-table">
              <thead class="table-light">
                <tr>
                  <th>#</th>
                  <th>Check</th>
                  <th>Type</th>
                  <th class="text-end">Expected</th>
                  <th class="text-end">Actual</th>
                  <th class="text-end">Difference</th>
                  <th>Status</th>
                  <th class="text-end no-print">Action</th>
                </tr>
              </thead>

              <tbody>
                <template v-for="item in filteredItems" :key="item.id">
                  <tr>
                    <td>
                      <div class="fw-semibold">{{ item.title }}</div>
                      <div class="small text-muted">{{ item.description || "-" }}</div>
                      <div v-if="item.notes" class="small text-primary mt-1">
                        <i class="bi bi-chat-left-text me-1"></i>{{ item.notes }}
                      </div>
                    </td>

                    <td>
                      <span class="badge text-bg-light border">
                        {{ humanType(item.type) }}
                      </span>
                    </td>

                    <td class="text-end">{{ fmt(item.expected_amount) }}</td>
                    <td class="text-end">{{ fmt(item.actual_amount) }}</td>
                    <td
                      class="text-end fw-semibold"
                      :class="Number(item.difference) === 0 ? 'text-success' : 'text-danger'"
                    >
                      {{ fmt(item.difference) }}
                    </td>

                    <td>
                      <span class="badge" :class="itemStatusBadge(item.status)">
                        {{ item.status }}
                      </span>
                    </td>

                    <td class="text-end no-print">
                      <div class="btn-group btn-group-sm">
                        <button
                          v-if="hasDetails(item)"
                          class="btn btn-outline-secondary"
                          @click="toggleDetails(item)"
                        >
                          {{ isExpanded(item) ? "Hide" : "Details" }}
                        </button>

                        <button
                          v-if="item.status === 'difference'"
                          class="btn btn-outline-primary"
                          @click="openExplain(item)"
                          :disabled="isClosed"
                        >
                          Explain
                        </button>
                      </div>
                      <span v-if="!hasDetails(item) && item.status !== 'difference'" class="text-muted small">—</span>
                    </td>
                  </tr>

                  <tr v-if="isExpanded(item)" class="details-row">
                    <td colspan="7">
                      <div class="details-box">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                          <div class="fw-semibold">
                            <i class="bi bi-list-ul me-1"></i>
                            Details by Member
                          </div>
                          <span class="badge text-bg-light border">
                            {{ item.details?.length || 0 }} member(s)
                          </span>
                        </div>

                        <div class="table-responsive">
                          <table class="table table-sm align-middle mb-0 details-table">
                            <thead class="table-light">
                              <tr>
                                <th class="text-end">#</th>
                                <th>Member</th>
                                <th class="text-end">Expected</th>
                                <th class="text-end">Actual</th>
                                <th class="text-end">Difference</th>
                                <th>Status</th>
                                <th class="text-end no-print">Installments</th>
                              </tr>
                            </thead>

                            <tbody>
                              <template v-for="(detail, index) in item.details || []" :key="detailKey(detail)">
                                <tr>
                                  <td>
                                    <div class="text-end">{{ index + 1 }}</div>
                                    <div class="fw-semibold">{{ detail.member_name || "Unknown member" }}</div>
                                    <div class="small text-muted">
                                      {{ detail.phone || detail.email || "-" }}
                                    </div>
                                  </td>
                                  <td class="text-end">{{ fmt(detail.expected) }}</td>
                                  <td class="text-end">{{ fmt(detail.actual) }}</td>
                                  <td
                                    class="text-end fw-semibold"
                                    :class="Number(detail.difference) === 0 ? 'text-success' : 'text-danger'"
                                  >
                                    {{ fmt(detail.difference) }}
                                  </td>
                                  <td>
                                    <span class="badge" :class="itemStatusBadge(detail.status)">
                                      {{ detail.status }}
                                    </span>
                                  </td>
                                  <td class="text-end no-print">
                                    <button
                                      v-if="detail.installments?.length"
                                      class="btn btn-sm btn-outline-secondary"
                                      @click="toggleInstallments(item, detail)"
                                    >
                                      {{ isInstallmentsExpanded(item, detail) ? "Hide" : "View" }}
                                    </button>
                                  </td>
                                </tr>

                                <tr v-if="isInstallmentsExpanded(item, detail)" class="installment-row">
                                  <td colspan="6">
                                    <div class="installment-box">
                                      <table class="table table-sm mb-0">
                                        <thead>
                                          <tr>
                                            <th>Loan</th>
                                            <th>Inst. No</th>
                                            <th>Due Date</th>
                                            <th class="text-end">Expected</th>
                                            <th class="text-end">Actual</th>
                                            <th class="text-end">Difference</th>
                                            <th>Status</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          <tr
                                            v-for="inst in detail.installments || []"
                                            :key="inst.installment_id"
                                          >
                                            <td>#{{ inst.loan_id }}</td>
                                            <td>{{ inst.installment_no }}</td>
                                            <td>{{ niceDate(inst.due_date) }}</td>
                                            <td class="text-end">{{ fmt(inst.expected) }}</td>
                                            <td class="text-end">{{ fmt(inst.actual) }}</td>
                                            <td
                                              class="text-end fw-semibold"
                                              :class="Number(inst.difference) === 0 ? 'text-success' : 'text-danger'"
                                            >
                                              {{ fmt(inst.difference) }}
                                            </td>
                                            <td>
                                              <span class="badge text-bg-light border">
                                                {{ inst.status }}
                                              </span>
                                            </td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </div>
                                  </td>
                                </tr>
                              </template>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>

                <tr v-if="filteredItems.length === 0">
                  <td colspan="7" class="text-center text-muted py-4">
                    No reconciliation items found.
                  </td>
                </tr>
              </tbody>

              <tfoot v-if="filteredItems.length">
                <tr>
                  <th colspan="2">Total</th>
                  <th class="text-end">{{ fmt(totalExpected) }}</th>
                  <th class="text-end">{{ fmt(totalActual) }}</th>
                  <th class="text-end">{{ fmt(totalDifference) }}</th>
                  <th colspan="2"></th>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </template>

    <div class="modal fade" ref="explainModalEl" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Explain Difference</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <div v-if="selectedItem" class="mb-3">
              <div class="fw-semibold">{{ selectedItem.title }}</div>
              <div class="small text-muted">{{ selectedItem.description }}</div>

              <div class="row g-2 mt-2">
                <div class="col-4">
                  <div class="mini-box">
                    <div class="small text-muted">Expected</div>
                    <strong>{{ fmt(selectedItem.expected_amount) }}</strong>
                  </div>
                </div>
                <div class="col-4">
                  <div class="mini-box">
                    <div class="small text-muted">Actual</div>
                    <strong>{{ fmt(selectedItem.actual_amount) }}</strong>
                  </div>
                </div>
                <div class="col-4">
                  <div class="mini-box">
                    <div class="small text-muted">Difference</div>
                    <strong class="text-danger">{{ fmt(selectedItem.difference) }}</strong>
                  </div>
                </div>
              </div>
            </div>

            <label class="form-label">Explanation notes</label>
            <textarea
              v-model.trim="explainNotes"
              class="form-control"
              rows="4"
              placeholder="Example: This difference is due to a partial loan repayment posted outside payroll..."
            ></textarea>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="explaining">
              Cancel
            </button>
            <button class="btn btn-primary" @click="submitExplain" :disabled="explaining || explainNotes.length < 3">
              <span v-if="explaining" class="spinner-border spinner-border-sm me-1"></span>
              Save Explanation
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="modal fade" ref="notesModalEl" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ notesActionTitle }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>

          <div class="modal-body">
            <label class="form-label">Notes</label>
            <textarea
              v-model.trim="actionNotes"
              class="form-control"
              rows="4"
              placeholder="Optional notes..."
            ></textarea>
          </div>

          <div class="modal-footer">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="reviewing || closing">
              Cancel
            </button>
            <button class="btn btn-success" @click="submitNotesAction" :disabled="reviewing || closing">
              Continue
            </button>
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
  name: "ReconciliationView",

  data() {
    const ym = new Date().toISOString().slice(0, 7);

    return {
      periodKey: ym,
      replace: false,

      loading: false,
      generating: false,
      reviewing: false,
      closing: false,
      explaining: false,

      error: "",
      success: "",

      reconciliation: null,
      statusFilter: "",

      expandedItems: {},
      expandedInstallments: {},

      selectedItem: null,
      explainNotes: "",
      explainModal: null,

      notesModal: null,
      notesAction: "",
      actionNotes: "",
    };
  },

  computed: {
    items() {
      return Array.isArray(this.reconciliation?.items)
        ? this.reconciliation.items
        : [];
    },

    filteredItems() {
      if (!this.statusFilter) return this.items;
      return this.items.filter((item) => item.status === this.statusFilter);
    },

    isClosed() {
      return this.reconciliation?.status === "closed";
    },

    counts() {
      return this.items.reduce(
        (acc, item) => {
          const key = item.status || "matched";
          if (acc[key] !== undefined) acc[key]++;
          return acc;
        },
        {
          matched: 0,
          difference: 0,
          explained: 0,
          adjusted: 0,
        }
      );
    },

    unresolvedDifferences() {
      return this.items.filter((item) => item.status === "difference").length;
    },

    canReview() {
      return (
        !!this.reconciliation &&
        !this.isClosed &&
        this.unresolvedDifferences === 0 &&
        this.reconciliation.status !== "reviewed"
      );
    },

    canClose() {
      return (
        !!this.reconciliation &&
        !this.isClosed &&
        this.unresolvedDifferences === 0
      );
    },

    totalExpected() {
      return this.filteredItems.reduce(
        (sum, item) => sum + Number(item.expected_amount || 0),
        0
      );
    },

    totalActual() {
      return this.filteredItems.reduce(
        (sum, item) => sum + Number(item.actual_amount || 0),
        0
      );
    },

    totalDifference() {
      return this.filteredItems.reduce(
        (sum, item) => sum + Number(item.difference || 0),
        0
      );
    },

    notesActionTitle() {
      return this.notesAction === "close"
        ? "Close Reconciliation"
        : "Mark Reconciliation as Reviewed";
    },
  },

  mounted() {
    this.explainModal = this.$refs.explainModalEl
      ? Modal.getOrCreateInstance(this.$refs.explainModalEl)
      : null;

    this.notesModal = this.$refs.notesModalEl
      ? Modal.getOrCreateInstance(this.$refs.notesModalEl)
      : null;

    this.load();
  },

  methods: {
    async load() {
      if (!this.periodKey) return;

      this.loading = true;
      this.error = "";
      this.success = "";

      try {
        const res = await http.get("/admin/reconciliation", {
          params: { period_key: this.periodKey },
        });

        this.reconciliation = res.data?.data || null;
        this.expandedItems = {};
        this.expandedInstallments = {};
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to load reconciliation.";
        this.reconciliation = null;
      } finally {
        this.loading = false;
      }
    },

    async generate() {
      if (!this.periodKey) return;

      this.generating = true;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post("/admin/reconciliation/generate", {
          period_key: this.periodKey,
          replace: this.replace,
        });

        this.reconciliation = res.data?.data || null;
        this.success = res.data?.message || "Reconciliation generated successfully.";
        this.replace = false;
        this.expandedItems = {};
        this.expandedInstallments = {};
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to generate reconciliation.";
      } finally {
        this.generating = false;
      }
    },

    hasDetails(item) {
      return Array.isArray(item?.details) && item.details.length > 0;
    },

    isExpanded(item) {
      return !!this.expandedItems[item.id];
    },

    toggleDetails(item) {
      this.expandedItems = {
        ...this.expandedItems,
        [item.id]: !this.expandedItems[item.id],
      };
    },

    detailKey(detail) {
      return detail.member_id || detail.member_name || Math.random();
    },

    installmentKey(item, detail) {
      return `${item.id}-${detail.member_id || detail.member_name}`;
    },

    isInstallmentsExpanded(item, detail) {
      return !!this.expandedInstallments[this.installmentKey(item, detail)];
    },

    toggleInstallments(item, detail) {
      const key = this.installmentKey(item, detail);
      this.expandedInstallments = {
        ...this.expandedInstallments,
        [key]: !this.expandedInstallments[key],
      };
    },

    openExplain(item) {
      this.selectedItem = item;
      this.explainNotes = item.notes || "";
      this.explainModal?.show();
    },

    async submitExplain() {
      if (!this.selectedItem) return;

      this.explaining = true;
      this.error = "";
      this.success = "";

      try {
        await http.post(
          `/admin/reconciliation/items/${this.selectedItem.id}/explain`,
          {
            notes: this.explainNotes,
          }
        );

        this.success = "Difference explained successfully.";
        this.explainModal?.hide();
        await this.load();
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to save explanation.";
      } finally {
        this.explaining = false;
      }
    },

    review() {
      this.notesAction = "review";
      this.actionNotes = "";
      this.notesModal?.show();
    },

    closePeriod() {
      if (!confirm("Close this reconciliation period? This should only be done after review.")) {
        return;
      }

      this.notesAction = "close";
      this.actionNotes = "";
      this.notesModal?.show();
    },

    async submitNotesAction() {
      if (!this.reconciliation?.id) return;

      if (this.notesAction === "review") {
        await this.submitReview();
      }

      if (this.notesAction === "close") {
        await this.submitClose();
      }
    },

    async submitReview() {
      this.reviewing = true;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post(
          `/admin/reconciliation/${this.reconciliation.id}/review`,
          {
            notes: this.actionNotes || null,
          }
        );

        this.reconciliation = res.data?.data || null;
        this.success = res.data?.message || "Reconciliation reviewed successfully.";
        this.notesModal?.hide();
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to review reconciliation.";
      } finally {
        this.reviewing = false;
      }
    },

    async submitClose() {
      this.closing = true;
      this.error = "";
      this.success = "";

      try {
        const res = await http.post(
          `/admin/reconciliation/${this.reconciliation.id}/close`,
          {
            notes: this.actionNotes || null,
          }
        );

        this.reconciliation = res.data?.data || null;
        this.success = res.data?.message || "Reconciliation closed successfully.";
        this.notesModal?.hide();
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to close reconciliation.";
      } finally {
        this.closing = false;
      }
    },

    printPage() {
      globalThis.print();
    },

    fmt(n) {
      return Number(n || 0).toLocaleString();
    },

    niceDate(v) {
      if (!v) return "-";
      return String(v).slice(0, 10);
    },

    niceDateTime(v) {
      if (!v) return "-";
      return String(v).replace("T", " ").slice(0, 16);
    },

    humanType(type) {
      return String(type || "-").replaceAll("_", " ");
    },

    reconciliationStatusBadge(status) {
      return (
        {
          draft: "text-bg-warning",
          reviewed: "text-bg-primary",
          closed: "text-bg-success",
          reopened: "text-bg-secondary",
        }[status] || "text-bg-light border"
      );
    },

    itemStatusBadge(status) {
      return (
        {
          matched: "text-bg-success",
          difference: "text-bg-danger",
          explained: "text-bg-primary",
          adjusted: "text-bg-info",
        }[status] || "text-bg-light border"
      );
    },
  },
};
</script>

<style scoped>
.reconciliation-page {
  color: #0f172a;
}

.summary-card,
.mini-box {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
}

.summary-value {
  font-size: 1.2rem;
  font-weight: 800;
  overflow-wrap: anywhere;
}

.empty-icon {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: inline-grid;
  place-items: center;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 1.6rem;
  color: #2563eb;
}

.reconciliation-table {
  table-layout: fixed;
  width: 100%;
}

.reconciliation-table th,
.reconciliation-table td,
.details-table th,
.details-table td {
  vertical-align: middle;
  white-space: normal;
  overflow-wrap: anywhere;
}

.reconciliation-table th:nth-child(1),
.reconciliation-table td:nth-child(1) {
  width: 34%;
}

.reconciliation-table th:nth-child(2),
.reconciliation-table td:nth-child(2) {
  width: 12%;
}

.reconciliation-table th:nth-child(3),
.reconciliation-table td:nth-child(3),
.reconciliation-table th:nth-child(4),
.reconciliation-table td:nth-child(4),
.reconciliation-table th:nth-child(5),
.reconciliation-table td:nth-child(5) {
  width: 13%;
}

.reconciliation-table th:nth-child(6),
.reconciliation-table td:nth-child(6) {
  width: 10%;
}

.reconciliation-table th:nth-child(7),
.reconciliation-table td:nth-child(7) {
  width: 10%;
}

.details-row td {
  background: #f8fafc;
}

.details-box {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 16px;
  padding: 14px;
}

.installment-box {
  border: 1px dashed #cbd5e1;
  background: #fbfdff;
  border-radius: 14px;
  padding: 10px;
}

.form-control,
.form-select,
.btn,
.card,
.modal-content {
  border-radius: 14px;
}

@media print {
  .no-print,
  .btn,
  .alert,
  .modal {
    display: none !important;
  }

  .card,
  .summary-card,
  .mini-box,
  .details-box,
  .installment-box {
    box-shadow: none !important;
    border: 1px solid #ddd !important;
  }

  .container-fluid {
    padding: 0 !important;
  }
}

@media (max-width: 767.98px) {
  .reconciliation-table-wrap {
    overflow-x: hidden;
  }

  .reconciliation-table,
  .reconciliation-table thead,
  .reconciliation-table tbody,
  .reconciliation-table th,
  .reconciliation-table td,
  .reconciliation-table tr {
    display: block;
    width: 100%;
  }

  .reconciliation-table thead {
    display: none;
  }

  .reconciliation-table tr {
    border-bottom: 1px solid #e2e8f0;
    padding: 12px;
  }

  .reconciliation-table td {
    border: 0;
    padding: 6px 0;
    text-align: left !important;
  }

  .reconciliation-table tfoot {
    display: none;
  }

  .details-row td {
    padding: 10px 0 !important;
  }
}
</style>
