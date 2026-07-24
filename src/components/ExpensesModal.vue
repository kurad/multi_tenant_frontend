<template>
  <div class="modal-backdrop-custom">
    <div class="card shadow modal-card">
      <div
        class="card-header d-flex justify-content-between align-items-center"
      >
        <div>
          <strong>{{ title }}</strong>

          <div v-if="financialYear" class="small text-muted mt-1">
            Financial Year: {{ financialYear.year_key }}
          </div>
        </div>

        <button
          class="btn btn-sm btn-outline-secondary"
          :disabled="loading"
          @click="$emit('close')"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="card-body p-4">
        <div v-if="error" class="alert alert-danger">
          {{ error }}
        </div>

        <div class="row g-3">
          <div class="col-12">
            <label class="form-label">
              Date
            </label>

            <input
              ref="datePicker"
              type="text"
              class="form-control"
              placeholder="YYYY-MM-DD"
              readonly
            />

            <div class="form-text">
              Date must be within
              {{ financialYear?.year_key || "the selected financial year" }}
              and cannot be in the future.
            </div>
          </div>

          <div class="col-12">
            <label class="form-label">
              Amount (RWF)
            </label>

            <input
              v-model="form.amount"
              type="number"
              min="1"
              step="1"
              class="form-control"
              placeholder="e.g. 5000"
            />
          </div>

          <div class="col-12">
            <label class="form-label">
              Category
            </label>

            <input
              v-model.trim="form.category"
              class="form-control"
              placeholder="e.g. Transport, Stationery, Refreshments"
            />
          </div>

          <div class="col-12">
            <label class="form-label">
              Description
              <span class="text-muted">(optional)</span>
            </label>

            <textarea
              v-model.trim="form.description"
              class="form-control"
              rows="3"
              placeholder="Short note..."
            ></textarea>
          </div>
        </div>
      </div>

      <div class="card-footer d-flex justify-content-end gap-2">
        <button
          class="btn btn-outline-secondary"
          :disabled="loading"
          @click="$emit('close')"
        >
          Cancel
        </button>

        <button
          class="btn btn-primary"
          :disabled="loading || !financialYearRuleId"
          @click="save"
        >
          <span
            v-if="loading"
            class="spinner-border spinner-border-sm me-2"
          ></span>

          {{ loading ? "Saving..." : "Save" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import {
  createExpense,
  updateExpense,
} from "@/services/expenses";

import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.min.css";

export default {
  name: "ExpenseModal",

  emits: ["close", "saved"],

  props: {
    title: {
      type: String,
      default: "Record Expense",
    },

    initial: {
      type: Object,
      default: null,
    },

    financialYearRuleId: {
      type: Number,
      required: true,
    },

    financialYear: {
      type: Object,
      default: null,
    },
  },

  data() {
    return {
      loading: false,
      error: "",

      form: {
        expense_date: "",
        amount: "",
        category: "",
        description: "",
      },

      fp: null,
    };
  },

  computed: {
    financialYearStart() {
      return this.financialYear?.start_date
        ? String(this.financialYear.start_date).slice(0, 10)
        : "";
    },

    financialYearEnd() {
      return this.financialYear?.end_date
        ? String(this.financialYear.end_date).slice(0, 10)
        : "";
    },

    maximumAllowedDate() {
      const today = this.todayStr();

      if (!this.financialYearEnd) {
        return today;
      }

      return this.financialYearEnd < today
        ? this.financialYearEnd
        : today;
    },

    minimumAllowedDate() {
      return this.financialYearStart || null;
    },
  },

  mounted() {
    this.hydrateForm();
    this.initDatePicker();
  },

  beforeUnmount() {
    this.fp?.destroy?.();
    this.fp = null;
  },

  methods: {
    todayStr() {
      const now = new Date();

      const year = now.getFullYear();
      const month = String(
        now.getMonth() + 1,
      ).padStart(2, "0");
      const day = String(
        now.getDate(),
      ).padStart(2, "0");

      return `${year}-${month}-${day}`;
    },

    hydrateForm() {
      if (this.initial) {
        this.form = {
          expense_date: this.normalizeDate(
            this.initial.expense_date ||
              this.initial.date ||
              this.maximumAllowedDate,
          ),
          amount: this.initial.amount ?? "",
          category: this.initial.category ?? "",
          description: this.initial.description ?? "",
        };

        return;
      }

      this.form = {
        expense_date: this.defaultExpenseDate(),
        amount: "",
        category: "",
        description: "",
      };
    },

    defaultExpenseDate() {
      const today = this.todayStr();

      if (
        this.financialYearStart &&
        today < this.financialYearStart
      ) {
        return this.financialYearStart;
      }

      if (
        this.financialYearEnd &&
        today > this.financialYearEnd
      ) {
        return this.financialYearEnd;
      }

      return today;
    },

    normalizeDate(value) {
      let date = value
        ? String(value).slice(0, 10)
        : this.defaultExpenseDate();

      if (
        this.financialYearStart &&
        date < this.financialYearStart
      ) {
        date = this.financialYearStart;
      }

      if (
        this.maximumAllowedDate &&
        date > this.maximumAllowedDate
      ) {
        date = this.maximumAllowedDate;
      }

      return date;
    },

    initDatePicker() {
      const element = this.$refs.datePicker;

      if (!element) {
        return;
      }

      this.fp?.destroy?.();

      this.fp = flatpickr(element, {
        dateFormat: "Y-m-d",
        defaultDate: this.normalizeDate(
          this.form.expense_date,
        ),
        minDate: this.minimumAllowedDate,
        maxDate: this.maximumAllowedDate,
        allowInput: false,
        disableMobile: true,

        onChange: (_, dateStr) => {
          this.form.expense_date =
            this.normalizeDate(dateStr);
        },
      });

      this.fp.setDate(
        this.normalizeDate(
          this.form.expense_date,
        ),
        false,
        "Y-m-d",
      );
    },

    validate() {
      if (!this.financialYearRuleId) {
        this.error =
          "A financial year must be selected.";

        return false;
      }

      const amount = Number(this.form.amount);

      if (!this.form.expense_date) {
        this.error = "Expense date is required.";
        return false;
      }

      if (
        this.financialYearStart &&
        this.form.expense_date <
          this.financialYearStart
      ) {
        this.error =
          "Expense date is before the selected financial year.";

        return false;
      }

      if (
        this.maximumAllowedDate &&
        this.form.expense_date >
          this.maximumAllowedDate
      ) {
        this.error =
          "Expense date is outside the allowed range.";

        return false;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        this.error =
          "Amount must be greater than zero.";

        return false;
      }

      if (!String(this.form.category || "").trim()) {
        this.error = "Category is required.";
        return false;
      }

      return true;
    },

    async save() {
      this.error = "";

      this.form.expense_date =
        this.normalizeDate(
          this.form.expense_date,
        );

      if (!this.validate()) {
        return;
      }

      this.loading = true;

      try {
        const payload = {
          financial_year_rule_id:
            Number(this.financialYearRuleId),

          expense_date:
            this.form.expense_date,

          amount:
            Number(this.form.amount),

          category:
            String(
              this.form.category || "",
            ).trim(),

          description:
            String(
              this.form.description || "",
            ).trim() || null,
        };

        if (this.initial?.id) {
          await updateExpense(
            this.initial.id,
            payload,
          );
        } else {
          await createExpense(payload);
        }

        this.$emit("saved");
      } catch (error) {
        const errors =
          error?.response?.data?.errors;

        const firstError = errors
          ? Object.values(errors)?.[0]?.[0]
          : null;

        this.error =
          firstError ||
          error?.response?.data?.message ||
          "Failed to save expense.";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
.modal-backdrop-custom {
  position: fixed;
  inset: 0;
  z-index: 9999;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 20px;

  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(3px);
}

.modal-card {
  width: 100%;
  max-width: 560px;
  max-height: calc(100vh - 40px);

  overflow-y: auto;

  border: 0;
  border-radius: 18px;
}

.card-header,
.card-footer {
  background: #ffffff;
}

@media (max-width: 575.98px) {
  .modal-backdrop-custom {
    align-items: flex-start;
    padding: 12px;
  }

  .modal-card {
    margin-top: 12px;
    max-height: calc(100vh - 24px);
    border-radius: 14px;
  }
}
</style>