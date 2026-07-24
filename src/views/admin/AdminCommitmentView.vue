<template>
  <div>
    <!-- Header -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div>
        <h3 class="fw-bold mb-0">Contribution Commitments</h3>
        <div class="text-muted small">
          Set fixed monthly contribution amounts per member (cycle-based).
        </div>
      </div>

      <div class="d-flex gap-2">
        <button
          class="btn btn-primary"
          :disabled="!isViewingActiveYear"
          @click="openSetModal"
        >
          <i class="bi bi-plus-lg me-2"></i>
          Set Commitment
        </button>

        <button
          class="btn btn-outline-secondary"
          @click="openCheckModal"
        >
          <i class="bi bi-search me-2"></i>
          Check Active (Period)
        </button>
      </div>
    </div>

    <div
      v-if="success"
      class="alert alert-success d-flex justify-content-between align-items-center"
    >
      <div>{{ success }}</div>

      <button
        class="btn btn-sm btn-outline-success"
        @click="success = ''"
      >
        OK
      </button>
    </div>

    <div v-if="error" class="alert alert-danger">
      {{ error }}
    </div>

    <!-- Financial year summary -->
    <div
      v-if="selectedFinancialYear"
      class="card shadow-sm border-0 mb-3"
    >
      <div class="card-body py-3">
        <div
          class="d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <div>
            <div class="d-flex align-items-center flex-wrap gap-2">
              <strong>{{ selectedFinancialYear.year_key }}</strong>

              <span
                class="badge rounded-pill"
                :class="
                  isViewingActiveYear
                    ? 'text-bg-success'
                    : 'text-bg-secondary'
                "
              >
                {{ isViewingActiveYear ? "Active year" : "Past year" }}
              </span>
            </div>

            <div class="text-muted small mt-1">
              {{ niceDate(selectedFinancialYear.start_date) }}
              –
              {{ niceDate(selectedFinancialYear.end_date) }}
            </div>
          </div>

          <button
            v-if="!isViewingActiveYear"
            type="button"
            class="btn btn-sm btn-outline-primary"
            @click="goToActiveYear"
          >
            <i class="bi bi-calendar-check me-1"></i>
            Return to active year
          </button>
        </div>

        <div
          v-if="!isViewingActiveYear"
          class="alert alert-light border mt-3 mb-0 py-2"
        >
          <i class="bi bi-info-circle me-1"></i>
          This financial year is closed. Commitments can be viewed and checked,
          but they cannot be created, edited, or expired.
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card shadow-sm border-0 mb-3">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-6 col-lg-3">
            <label class="form-label small text-muted mb-1">
              Financial Year
            </label>

            <select
              v-model="filters.financial_year_rule_id"
              class="form-select"
              :disabled="loading"
              @change="onFinancialYearChanged"
            >
              <option
                v-for="fy in financialYears"
                :key="fy.id"
                :value="fy.id"
              >
                {{ fy.year_key }} {{ fy.is_active ? "(active)" : "" }}
              </option>
            </select>
          </div>

          <div class="col-12 col-md-6 col-lg-3">
            <label class="form-label small text-muted mb-1">
              Member
            </label>

            <select
              v-model="filters.user_id"
              class="form-select"
              :disabled="loading"
            >
              <option value="">All members</option>

              <option
                v-for="member in members"
                :key="member.id"
                :value="member.id"
              >
                {{ member.name }} ({{ member.phone || "-" }})
              </option>
            </select>
          </div>

          <div class="col-12 col-md-6 col-lg-2">
            <label class="form-label small text-muted mb-1">
              Status
            </label>

            <select
              v-model="filters.status"
              class="form-select"
              :disabled="loading"
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div class="col-12 col-lg-4 d-flex gap-2">
            <button
              class="btn btn-outline-secondary w-100"
              :disabled="loading"
              @click="applyFilters"
            >
              <i class="bi bi-funnel me-2"></i>
              Apply
            </button>

            <button
              class="btn btn-outline-dark"
              :disabled="loading"
              title="Reset"
              @click="resetFilters"
            >
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>

        <div class="text-muted small mt-3">
          Tip: Commitments are set for a whole cycle. Members can contribute
          above their commitment, and extra will carry forward automatically
          during contribution recording.
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="card shadow-sm border-0">
      <div
        class="card-header bg-white d-flex justify-content-between align-items-center"
      >
        <div>
          <strong>Commitments</strong>

          <div class="text-muted small">
            FY:
            <strong>{{ selectedFinancialYear?.year_key || "-" }}</strong>
          </div>
        </div>

        <div class="text-muted small">
          Total:
          <strong>{{ pagination.total || 0 }}</strong>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>#</th>
                <th>Member</th>
                <th class="text-end">Amount / Month</th>
                <th>Cycle</th>
                <th>Status</th>
                <th>Activated</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="commitment in rows" :key="commitment.id">
                <td class="text-muted">
                  {{ commitment.id }}
                </td>

                <td>
                  <div class="fw-semibold">
                    {{ commitment.user?.name || "-" }}
                  </div>

                  <div class="text-muted small">
                    {{
                      commitment.user?.phone ||
                      commitment.user?.email ||
                      "-"
                    }}
                  </div>
                </td>

                <td class="text-end fw-semibold">
                  {{ fmt(commitment.amount) }}
                </td>

                <td>
                  <span class="badge text-bg-light border me-1">
                    {{ commitment.cycle_start_period }}
                  </span>

                  →

                  <span class="badge text-bg-light border ms-1">
                    {{ commitment.cycle_end_period }}
                  </span>

                  <div class="text-muted small mt-1">
                    {{ commitment.cycle_months }} months
                  </div>
                </td>

                <td>
                  <span
                    class="badge"
                    :class="statusBadge(commitment.status)"
                  >
                    {{ commitment.status }}
                  </span>
                </td>

                <td class="text-muted small">
                  {{
                    commitment.activated_at
                      ? niceDateTime(commitment.activated_at)
                      : "-"
                  }}
                </td>

                <td class="text-end">
                  <button
                    v-if="commitment.status === 'active'"
                    class="btn btn-sm btn-outline-danger"
                    :disabled="
                      !isViewingActiveYear ||
                      actionBusyId === commitment.id
                    "
                    @click="expireCommitment(commitment)"
                  >
                    <i class="bi bi-ban me-1"></i>

                    {{
                      actionBusyId === commitment.id
                        ? "..."
                        : "Expire"
                    }}
                  </button>

                  <button
                    class="btn btn-sm btn-outline-primary ms-2"
                    :disabled="!isViewingActiveYear"
                    @click="openEditModal(commitment)"
                  >
                    <i class="bi bi-pencil-square me-1"></i>
                    Edit
                  </button>
                </td>
              </tr>

              <tr v-if="loading">
                <td
                  colspan="7"
                  class="text-center text-muted py-4"
                >
                  Loading...
                </td>
              </tr>

              <tr v-if="!loading && rows.length === 0">
                <td
                  colspan="7"
                  class="text-center text-muted py-4"
                >
                  No commitments found
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <div
        class="card-footer bg-white d-flex justify-content-between align-items-center"
      >
        <div class="text-muted small">
          Page {{ pagination.current_page || 1 }} of
          {{ pagination.last_page || 1 }}
        </div>

        <div class="d-flex gap-2">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="!pagination.prev_page_url || loading"
            @click="goPage((pagination.current_page || 1) - 1)"
          >
            Prev
          </button>

          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="!pagination.next_page_url || loading"
            @click="goPage((pagination.current_page || 1) + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Set / Edit Commitment Modal -->
    <div
      class="modal fade"
      id="setCommitmentModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{
                setForm.id
                  ? "Edit Commitment (Cycle)"
                  : "Set Commitment (Cycle)"
              }}
            </h5>

            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div class="alert alert-light border py-2">
              Financial year:
              <strong>{{ selectedFinancialYear?.year_key || "-" }}</strong>
            </div>

            <div v-if="formError" class="alert alert-danger">
              {{ formError }}
            </div>

            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label">
                  Member
                </label>

                <select
                  v-model="setForm.user_id"
                  class="form-select"
                  :disabled="!!setForm.id || !isViewingActiveYear"
                >
                  <option value="">Select member</option>

                  <option
                    v-for="member in members"
                    :key="member.id"
                    :value="member.id"
                  >
                    {{ member.name }} ({{ member.phone || "-" }})
                  </option>
                </select>

                <div
                  v-if="setForm.id"
                  class="text-muted small mt-1"
                >
                  Member cannot be changed when editing.
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Amount per month
                </label>

                <input
                  v-model.number="setForm.amount"
                  type="number"
                  class="form-control"
                  min="0"
                  :disabled="!isViewingActiveYear"
                />

                <div class="text-muted small mt-1">
                  Must meet the system minimum contribution amount.
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Start period
                  <span class="text-muted small">
                    (cycle start month)
                  </span>
                </label>

                <input
                  v-model="setForm.start_period"
                  type="month"
                  class="form-control"
                  :min="selectedYearStartPeriod"
                  :max="selectedYearEndPeriod"
                  :disabled="!!setForm.id || !isViewingActiveYear"
                />

                <div class="text-muted small mt-1">
                  Must fall inside the selected financial year.
                </div>
              </div>
            </div>

            <div class="alert alert-warning mt-3 mb-0">
              <div class="fw-semibold mb-1">
                Important
              </div>

              <div class="small">
                Commitments should only be changed according to your group’s
                commitment policy. Editing changes the existing record.
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary"
              data-bs-dismiss="modal"
            >
              Cancel
            </button>

            <button
              class="btn btn-primary"
              :disabled="saving || !isViewingActiveYear"
              @click="submitSet"
            >
              {{ saving ? "Saving..." : "Save" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Check Active Commitment Modal -->
    <div
      class="modal fade"
      id="checkCommitmentModal"
      tabindex="-1"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              Check Active Commitment
            </h5>

            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
            ></button>
          </div>

          <div class="modal-body">
            <div class="alert alert-light border py-2">
              Financial year:
              <strong>{{ selectedFinancialYear?.year_key || "-" }}</strong>
            </div>

            <div v-if="checkError" class="alert alert-danger">
              {{ checkError }}
            </div>

            <div class="row g-2">
              <div class="col-md-6">
                <label class="form-label">
                  Member
                </label>

                <select
                  v-model="checkForm.user_id"
                  class="form-select"
                >
                  <option value="">Select member</option>

                  <option
                    v-for="member in members"
                    :key="member.id"
                    :value="member.id"
                  >
                    {{ member.name }} ({{ member.phone || "-" }})
                  </option>
                </select>
              </div>

              <div class="col-md-6">
                <label class="form-label">
                  Period
                </label>

                <input
                  v-model="checkForm.period"
                  type="month"
                  class="form-control"
                  :min="selectedYearStartPeriod"
                  :max="selectedYearEndPeriod"
                />
              </div>
            </div>

            <div class="mt-3">
              <button
                class="btn btn-outline-primary"
                :disabled="checking"
                @click="runCheck"
              >
                <i class="bi bi-search me-2"></i>
                {{ checking ? "Checking..." : "Check" }}
              </button>
            </div>

            <div
              v-if="activeResult"
              class="card border-0 shadow-sm mt-3"
            >
              <div class="card-body">
                <div
                  class="d-flex justify-content-between align-items-start"
                >
                  <div>
                    <div class="fw-semibold">
                      Active Commitment Found
                    </div>

                    <div class="text-muted small">
                      {{ activeResult.user?.name || "-" }}
                      • Period {{ checkForm.period }}
                    </div>
                  </div>

                  <span class="badge text-bg-success">
                    active
                  </span>
                </div>

                <hr />

                <div class="row g-2">
                  <div class="col-md-4">
                    <div class="text-muted small">
                      Amount / month
                    </div>

                    <div class="fw-semibold">
                      {{ fmt(activeResult.amount) }}
                    </div>
                  </div>

                  <div class="col-md-4">
                    <div class="text-muted small">
                      Cycle
                    </div>

                    <div class="fw-semibold">
                      {{ activeResult.cycle_start_period }}
                      →
                      {{ activeResult.cycle_end_period }}
                    </div>
                  </div>

                  <div class="col-md-4">
                    <div class="text-muted small">
                      Cycle months
                    </div>

                    <div class="fw-semibold">
                      {{ activeResult.cycle_months }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="checkedNoActive"
              class="alert alert-warning mt-3"
            >
              No active commitment found for that member and period.
            </div>
          </div>

          <div class="modal-footer">
            <button
              class="btn btn-outline-secondary"
              data-bs-dismiss="modal"
            >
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
import { Modal } from "bootstrap";

export default {
  name: "AdminCommitments",

  data() {
    return {
      loading: false,
      saving: false,
      checking: false,
      actionBusyId: null,

      error: "",
      success: "",
      formError: "",
      checkError: "",

      members: [],
      financialYears: [],
      activeFinancialYearId: null,

      filters: {
        financial_year_rule_id: "",
        user_id: "",
        status: "",
        page: 1,
      },

      rows: [],
      pagination: {},

      setForm: {
        id: null,
        financial_year_rule_id: "",
        user_id: "",
        amount: "",
        start_period: "",
      },

      checkForm: {
        financial_year_rule_id: "",
        user_id: "",
        period: "",
      },

      activeResult: null,
      checkedNoActive: false,

      setModal: null,
      checkModal: null,
    };
  },

  computed: {
    selectedFinancialYear() {
      return (
        this.financialYears.find(
          (fy) =>
            String(fy.id) ===
            String(this.filters.financial_year_rule_id),
        ) || null
      );
    },

    activeFinancialYear() {
      return (
        this.financialYears.find(
          (fy) => Boolean(fy.is_active),
        ) || null
      );
    },

    isViewingActiveYear() {
      return Boolean(this.selectedFinancialYear?.is_active);
    },

    selectedYearStartPeriod() {
      return this.selectedFinancialYear?.start_date
        ? String(
            this.selectedFinancialYear.start_date,
          ).slice(0, 7)
        : "";
    },

    selectedYearEndPeriod() {
      return this.selectedFinancialYear?.end_date
        ? String(
            this.selectedFinancialYear.end_date,
          ).slice(0, 7)
        : "";
    },

    selectedYearDefaultPeriod() {
      const today = this.monthKeyToday();

      if (
        !this.selectedYearStartPeriod ||
        !this.selectedYearEndPeriod
      ) {
        return today;
      }

      if (today < this.selectedYearStartPeriod) {
        return this.selectedYearStartPeriod;
      }

      if (today > this.selectedYearEndPeriod) {
        return this.selectedYearEndPeriod;
      }

      return today;
    },
  },

  methods: {
    fmt(value) {
      return Number(value || 0).toLocaleString();
    },

    niceDate(value) {
      if (!value) return "-";

      const raw = String(value).slice(0, 10);
      const date = new Date(`${raw}T00:00:00`);

      if (Number.isNaN(date.getTime())) {
        return raw;
      }

      return date.toLocaleDateString();
    },

    niceDateTime(value) {
      if (!value) return "-";

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return String(value);
      }

      return date.toLocaleString();
    },

    statusBadge(status) {
      return (
        {
          active: "text-bg-success",
          expired: "text-bg-secondary",
        }[status] || "text-bg-secondary"
      );
    },

    monthKeyToday() {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(
        today.getMonth() + 1,
      ).padStart(2, "0");

      return `${year}-${month}`;
    },

    async loadMembers() {
      try {
        const response = await http.get(
          "/members/dropdown",
        );

        const raw =
          response.data?.data ??
          response.data ??
          [];

        this.members = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
            ? raw.data
            : [];
      } catch (error) {
        this.members = [];

        this.error =
          error?.response?.data?.message ||
          "Failed to load members.";
      }
    },

    async loadFinancialYears() {
      try {
        const response = await http.get(
          "/financial-year-rules",
        );

        const raw =
          response.data?.data ??
          response.data ??
          [];

        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
            ? raw.data
            : [];

        this.financialYears = [...list].sort(
          (a, b) =>
            Number(Boolean(b.is_active)) -
              Number(Boolean(a.is_active)) ||
            String(
              b.start_date || "",
            ).localeCompare(
              String(a.start_date || ""),
            ),
        );

        const active =
          this.financialYears.find(
            (fy) => Boolean(fy.is_active),
          ) ||
          this.financialYears[0] ||
          null;

        this.activeFinancialYearId =
          active?.id || null;

        const saved = localStorage.getItem(
          "admin_commitments_financial_year",
        );

        const savedExists =
          saved &&
          this.financialYears.some(
            (fy) =>
              String(fy.id) === String(saved),
          );

        this.filters.financial_year_rule_id =
          savedExists
            ? Number(saved)
            : this.activeFinancialYearId || "";
      } catch (error) {
        this.financialYears = [];
        this.activeFinancialYearId = null;
        this.filters.financial_year_rule_id = "";

        this.error =
          error?.response?.data?.message ||
          "Failed to load financial years.";
      }
    },

    async loadCommitments() {
      this.loading = true;
      this.error = "";

      try {
        const params = {
          financial_year_rule_id:
            this.filters.financial_year_rule_id ||
            undefined,

          user_id:
            this.filters.user_id ||
            undefined,

          status:
            this.filters.status ||
            undefined,

          page:
            this.filters.page || 1,

          per_page: 15,
        };

        const response = await http.get(
          "/commitments",
          { params },
        );

        const paginator =
          response.data?.data ??
          response.data ??
          {};

        this.rows = Array.isArray(
          paginator?.data,
        )
          ? paginator.data
          : [];

        this.pagination = paginator;
      } catch (error) {
        const validationErrors =
          error?.response?.data?.errors;

        const firstValidationError =
          validationErrors
            ? Object.values(
                validationErrors,
              )?.[0]?.[0]
            : null;

        this.error =
          firstValidationError ||
          error?.response?.data?.message ||
          "Failed to load commitments.";
      } finally {
        this.loading = false;
      }
    },

    onFinancialYearChanged() {
      localStorage.setItem(
        "admin_commitments_financial_year",
        String(
          this.filters.financial_year_rule_id ||
            "",
        ),
      );

      this.filters.page = 1;

      this.checkForm = {
        financial_year_rule_id:
          this.filters.financial_year_rule_id,
        user_id: "",
        period: this.selectedYearDefaultPeriod,
      };

      this.activeResult = null;
      this.checkedNoActive = false;
      this.checkError = "";

      this.loadCommitments();
    },

    goToActiveYear() {
      if (!this.activeFinancialYear) {
        return;
      }

      this.filters.financial_year_rule_id =
        this.activeFinancialYear.id;

      this.onFinancialYearChanged();
    },

    applyFilters() {
      this.filters.page = 1;
      this.loadCommitments();
    },

    resetFilters() {
      this.filters = {
        financial_year_rule_id:
          this.filters.financial_year_rule_id,
        user_id: "",
        status: "",
        page: 1,
      };

      this.loadCommitments();
    },

    goPage(page) {
      const lastPage = Number(
        this.pagination.last_page || 1,
      );

      if (
        !page ||
        page < 1 ||
        page > lastPage ||
        page === this.filters.page
      ) {
        return;
      }

      this.filters.page = page;
      this.loadCommitments();
    },

    openSetModal() {
      if (!this.isViewingActiveYear) {
        return;
      }

      this.formError = "";
      this.success = "";

      this.setForm = {
        id: null,
        financial_year_rule_id:
          this.filters.financial_year_rule_id,
        user_id: "",
        amount: "",
        start_period:
          this.selectedYearDefaultPeriod,
      };

      this.setModal?.show();
    },

    openEditModal(commitment) {
      if (!this.isViewingActiveYear) {
        return;
      }

      this.formError = "";
      this.success = "";

      this.setForm = {
        id: commitment.id,

        financial_year_rule_id:
          commitment.financial_year_rule_id ||
          this.filters.financial_year_rule_id,

        user_id: commitment.user_id,
        amount: Number(commitment.amount),

        start_period:
          commitment.cycle_start_period,
      };

      this.setModal?.show();
    },

    async submitSet() {
      if (!this.isViewingActiveYear) {
        this.formError =
          "Commitments can only be changed in the active financial year.";

        return;
      }

      if (!this.setForm.user_id) {
        this.formError = "Select a member.";
        return;
      }

      if (
        !this.setForm.amount ||
        Number(this.setForm.amount) <= 0
      ) {
        this.formError =
          "Enter a valid commitment amount.";
        return;
      }

      if (!this.setForm.start_period) {
        this.formError =
          "Select the commitment start period.";
        return;
      }

      this.saving = true;
      this.formError = "";
      this.success = "";

      const editing = Boolean(this.setForm.id);

      try {
        const payload = {
          financial_year_rule_id:
            this.setForm.financial_year_rule_id ||
            this.filters.financial_year_rule_id,

          user_id: this.setForm.user_id,
          amount: this.setForm.amount,

          start_period:
            this.setForm.start_period,
        };

        if (editing) {
          await http.put(
            `/commitments/${this.setForm.id}`,
            payload,
          );
        } else {
          await http.post(
            "/commitments",
            payload,
          );
        }

        this.setModal?.hide();

        this.success = editing
          ? "Commitment updated successfully."
          : "Commitment saved successfully.";

        await this.loadCommitments();
      } catch (error) {
        const message =
          error?.response?.data?.message ||
          "Failed to save commitment.";

        const validationErrors =
          error?.response?.data?.errors;

        const firstValidationError =
          validationErrors
            ? Object.values(
                validationErrors,
              )?.[0]?.[0]
            : null;

        this.formError =
          firstValidationError || message;
      } finally {
        this.saving = false;
      }
    },

    openCheckModal() {
      this.checkError = "";
      this.activeResult = null;
      this.checkedNoActive = false;

      this.checkForm = {
        financial_year_rule_id:
          this.filters.financial_year_rule_id,

        user_id: "",

        period:
          this.selectedYearDefaultPeriod,
      };

      this.checkModal?.show();
    },

    async runCheck() {
      if (!this.checkForm.user_id) {
        this.checkError = "Select a member.";
        return;
      }

      if (!this.checkForm.period) {
        this.checkError = "Select a period.";
        return;
      }

      this.checking = true;
      this.checkError = "";
      this.activeResult = null;
      this.checkedNoActive = false;

      try {
        const params = {
          financial_year_rule_id:
            this.checkForm
              .financial_year_rule_id ||
            this.filters
              .financial_year_rule_id,

          user_id:
            this.checkForm.user_id,

          period:
            this.checkForm.period,
        };

        const response = await http.get(
          "/commitments/active",
          { params },
        );

        const row =
          response.data?.data || null;

        if (row) {
          this.activeResult = row;
        } else {
          this.checkedNoActive = true;
        }
      } catch (error) {
        if (error?.response?.status === 404) {
          this.checkedNoActive = true;
        } else {
          const validationErrors =
            error?.response?.data?.errors;

          const firstValidationError =
            validationErrors
              ? Object.values(
                  validationErrors,
                )?.[0]?.[0]
              : null;

          this.checkError =
            firstValidationError ||
            error?.response?.data?.message ||
            "Failed to check active commitment.";
        }
      } finally {
        this.checking = false;
      }
    },

    async expireCommitment(commitment) {
      if (
        !this.isViewingActiveYear ||
        !commitment?.id
      ) {
        return;
      }

      const confirmed = window.confirm(
        "Expire this commitment? It will no longer be used for future periods.",
      );

      if (!confirmed) {
        return;
      }

      this.actionBusyId = commitment.id;
      this.error = "";
      this.success = "";

      try {
        await http.post(
          `/commitments/${commitment.id}/expire`,
        );

        this.success =
          "Commitment expired successfully.";

        await this.loadCommitments();
      } catch (error) {
        const validationErrors =
          error?.response?.data?.errors;

        const firstValidationError =
          validationErrors
            ? Object.values(
                validationErrors,
              )?.[0]?.[0]
            : null;

        this.error =
          firstValidationError ||
          error?.response?.data?.message ||
          "Failed to expire commitment.";
      } finally {
        this.actionBusyId = null;
      }
    },
  },

  async mounted() {
    this.setModal = Modal.getOrCreateInstance(
      document.getElementById(
        "setCommitmentModal",
      ),
    );

    this.checkModal =
      Modal.getOrCreateInstance(
        document.getElementById(
          "checkCommitmentModal",
        ),
      );

    await this.loadFinancialYears();

    if (
      !this.filters
        .financial_year_rule_id
    ) {
      return;
    }

    await Promise.all([
      this.loadMembers(),
      this.loadCommitments(),
    ]);
  },
};
</script>

<style scoped>
.table th,
.table td {
  vertical-align: middle;
}

@media (max-width: 767.98px) {
  .d-flex.justify-content-between.align-items-center.mb-3 {
    align-items: flex-start !important;
    flex-direction: column;
  }

  .d-flex.justify-content-between.align-items-center.mb-3 > .d-flex {
    width: 100%;
    flex-wrap: wrap;
  }

  .d-flex.justify-content-between.align-items-center.mb-3 .btn {
    flex: 1 1 auto;
  }
}
</style>
