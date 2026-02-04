<template>
  <div class="modal-backdrop-custom">
    <div class="card shadow modal-card">
      <div class="card-header d-flex justify-content-between align-items-center">
        <strong>{{ title }}</strong>
        <button class="btn btn-sm btn-outline-secondary" @click="$emit('close')">
          X
        </button>
      </div>

      <div class="card-body p-4">
        <div v-if="error" class="alert alert-danger">{{ error }}</div>

        <div class="row g-3">
          <div class="col-12">
            <label class="form-label">Date</label>
            <!-- flatpickr uses a normal text input -->
            <input
              ref="datePicker"
              type="text"
              class="form-control"
              placeholder="YYYY-MM-DD"
            />
            <div class="form-text">
              Future dates are not allowed.
            </div>
          </div>

          <div class="col-12">
            <label class="form-label">Amount (RWF)</label>
            <input
              v-model="form.amount"
              type="number"
              min="0"
              step="1"
              class="form-control"
              placeholder="e.g. 5000"
            />
          </div>

          <div class="col-12">
            <label class="form-label">Category</label>
            <input
              v-model="form.category"
              class="form-control"
              placeholder="e.g. Transport, Stationery, Refreshments"
            />
          </div>

          <div class="col-12">
            <label class="form-label">Description (optional)</label>
            <textarea
              v-model="form.description"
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

        <button class="btn btn-primary" :disabled="loading" @click="save">
          <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
          Save
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { createExpense, updateExpense } from "../services/expenses";

import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.min.css";

export default {
  props: {
    title: { type: String, default: "Record Expense" },
    initial: { type: Object, default: null }, // if provided => edit
  },

  data() {
    const today = new Date().toISOString().slice(0, 10);

    return {
      loading: false,
      error: "",
      form: {
        date: today,
        amount: "",
        category: "",
        description: "",
      },

      fp: null, // flatpickr instance
    };
  },

  mounted() {
    // hydrate for edit mode
    if (this.initial) {
      this.form = {
        date:
          this.initial.date ||
          this.initial.expense_date ||
          new Date().toISOString().slice(0, 10),
        amount: this.initial.amount ?? "",
        category: this.initial.category ?? "",
        description: this.initial.description ?? "",
      };
    }

    this.initDatePicker();
  },

  beforeUnmount() {
    if (this.fp) this.fp.destroy();
  },

  methods: {
    todayStr() {
      return new Date().toISOString().slice(0, 10);
    },

    clampToToday(dateStr) {
      const t = this.todayStr();
      if (!dateStr) return t;
      // YYYY-MM-DD compares safely as strings
      return dateStr > t ? t : dateStr;
    },

    initDatePicker() {
      const max = this.todayStr();

      this.fp = flatpickr(this.$refs.datePicker, {
        dateFormat: "Y-m-d",
        defaultDate: this.clampToToday(this.form.date),
        maxDate: max,
        allowInput: true,

        onChange: (selectedDates, dateStr) => {
          this.form.date = this.clampToToday(dateStr);
          // keep UI synced if user typed a future date
          this.fp.setDate(this.form.date, false);
        },

        onClose: () => {
          // clamp again (manual typing case)
          this.form.date = this.clampToToday(this.form.date);
          this.fp.setDate(this.form.date, false);
        },
      });

      // ensure input shows correct value
      this.fp.setDate(this.clampToToday(this.form.date), false);
    },

    async save() {
      this.loading = true;
      this.error = "";

      try {
        // normalize + validate date (no future)
        const safeDate = this.clampToToday(this.form.date);

        const payload = {
          expense_date: safeDate,
          amount: Number(this.form.amount),
          category: String(this.form.category || "").trim(),
          description: String(this.form.description || "").trim(),
        };

        // ✅ FIX: validate expense_date (not payload.date)
        if (!payload.expense_date || !payload.category || !payload.amount || payload.amount <= 0) {
          this.error = "Date, amount, and category are required.";
          return;
        }

        if (this.initial?.id) {
          await updateExpense(this.initial.id, payload);
        } else {
          await createExpense(payload);
        }

        this.$emit("saved");
      } catch (e) {
        this.error =
          e?.response?.data?.message ||
          (e?.response?.data?.errors
            ? Object.values(e.response.data.errors).flat().join(" ")
            : "Failed to save expense");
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
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-card {
  width: 560px;
  border-radius: 12px;
}
</style>
