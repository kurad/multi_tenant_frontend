<template>
  <div
    ref="modal"
    class="modal fade"
    tabindex="-1"
    aria-hidden="true"
  >
    <div
      class="modal-dialog modal-dialog-centered"
      style="max-width: 560px"
    >
      <div class="modal-content">
        <div class="modal-header">
          <div>
            <h5 class="modal-title mb-0">
              Record manual penalty
            </h5>

            <div
              v-if="financialYear"
              class="small text-muted mt-1"
            >
              Financial Year:
              <strong>{{ financialYear.year_key }}</strong>
            </div>
          </div>

          <button
            type="button"
            class="btn-close"
            :disabled="loading"
            @click="close"
          ></button>
        </div>

        <div class="modal-body">
          <div
            v-if="error"
            class="alert alert-danger py-2"
          >
            <i class="bi bi-exclamation-triangle me-1"></i>
            {{ error }}
          </div>

          <div class="mb-3">
            <label class="form-label small text-muted mb-1">
              Member
            </label>

            <select
              v-model="form.user_id"
              class="form-select form-select-sm"
              :disabled="loading || membersLoading"
            >
              <option value="">
                {{ membersLoading ? "Loading members..." : "Select member" }}
              </option>

              <option
                v-for="member in filteredMembers"
                :key="member.id"
                :value="member.id"
              >
                {{ member.name }}
                {{ member.phone ? `— ${member.phone}` : "" }}
              </option>
            </select>

            <div class="mt-2">
              <input
                v-model.trim="memberSearch"
                type="text"
                class="form-control form-control-sm"
                placeholder="Search member by name, phone, or email"
                :disabled="loading || membersLoading"
              />
            </div>

            <div
              v-if="!membersLoading && filteredMembers.length === 0"
              class="form-text text-danger"
            >
              No members found.
            </div>
          </div>

          <div class="row g-2">
            <div class="col-12 col-sm-6">
              <label class="form-label small text-muted mb-1">
                Amount (RWF)
              </label>

              <input
                v-model.number="form.amount"
                type="number"
                min="1"
                step="1"
                class="form-control form-control-sm"
                placeholder="e.g. 5000"
              />
            </div>

            <div class="col-12 col-sm-6">
              <label class="form-label small text-muted mb-1">
                Penalty Date
              </label>

              <input
                v-model="form.date"
                type="date"
                class="form-control form-control-sm"
                :min="financialYearStart"
                :max="maximumAllowedDate"
              />

              <div class="form-text">
                Must be within the selected financial year.
              </div>
            </div>
          </div>

          <div class="mt-3">
            <label class="form-label small text-muted mb-1">
              Reason
            </label>

            <input
              v-model.trim="form.reason"
              type="text"
              class="form-control form-control-sm"
              maxlength="255"
              placeholder="e.g. Meeting absence, misconduct"
              @keyup.enter="save"
            />

            <div class="form-text">
              Minimum 3 characters.
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button
            class="btn btn-outline-secondary btn-sm"
            :disabled="loading"
            @click="close"
          >
            Cancel
          </button>

          <button
            class="btn btn-primary btn-sm"
            :disabled="
              loading ||
              membersLoading ||
              !financialYearRuleId
            "
            @click="save"
          >
            <span
              v-if="loading"
              class="spinner-border spinner-border-sm me-2"
            ></span>

            <i
              v-else
              class="bi bi-save me-1"
            ></i>

            {{ loading ? "Saving…" : "Save penalty" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Modal } from "bootstrap";
import http from "@/services/http";

export default {
  name: "ManualPenaltyModal",

  emits: ["saved"],

  props: {
    preselectedUserId: {
      type: [Number, String],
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
      bsModal: null,
      loading: false,
      membersLoading: false,
      error: "",

      members: [],
      memberSearch: "",

      form: {
        user_id: "",
        amount: null,
        reason: "",
        date: "",
      },
    };
  },

  computed: {
    filteredMembers() {
      const search = String(this.memberSearch || "")
        .trim()
        .toLowerCase();

      if (!search) {
        return this.members;
      }

      return this.members.filter((member) => {
        const values = [
          member.name,
          member.phone,
          member.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return values.includes(search);
      });
    },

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
      const today = this.todayDateKey();

      if (!this.financialYearEnd) {
        return today;
      }

      return this.financialYearEnd < today
        ? this.financialYearEnd
        : today;
    },
  },

  beforeUnmount() {
    this.bsModal?.dispose?.();
    this.bsModal = null;
  },

  methods: {
    async loadMembers() {
      this.membersLoading = true;
      this.error = "";

      try {
        const response = await http.get("/members/dropdown");

        const raw = response.data?.data ?? response.data ?? [];

        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
            ? raw.data
            : [];

        this.members = list
          .map((member) => ({
            id: Number(member.id),
            name: member.name,
            phone: member.phone || "",
            email: member.email || "",
          }))
          .sort((a, b) =>
            String(a.name || "").localeCompare(
              String(b.name || ""),
            ),
          );
      } catch (error) {
        this.members = [];

        this.error =
          error?.response?.data?.message ||
          "Failed to load members.";
      } finally {
        this.membersLoading = false;
      }
    },

    todayDateKey() {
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

    defaultPenaltyDate() {
      const today = this.todayDateKey();

      if (
        this.financialYearStart &&
        today < this.financialYearStart
      ) {
        return this.financialYearStart;
      }

      if (
        this.maximumAllowedDate &&
        today > this.maximumAllowedDate
      ) {
        return this.maximumAllowedDate;
      }

      return today;
    },

    normalizeDate(value) {
      let date = value || this.defaultPenaltyDate();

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

    async open() {
      this.error = "";
      this.memberSearch = "";

      this.form = {
        user_id: this.preselectedUserId
          ? Number(this.preselectedUserId)
          : "",
        amount: null,
        reason: "",
        date: this.defaultPenaltyDate(),
      };

      if (!this.members.length) {
        await this.loadMembers();
      }

      if (!this.bsModal) {
        this.bsModal = new Modal(
          this.$refs.modal,
          {
            backdrop: "static",
            keyboard: false,
          },
        );
      }

      this.bsModal.show();
    },

    close() {
      if (this.loading) {
        return;
      }

      this.error = "";
      this.bsModal?.hide?.();
    },

    validate() {
      if (!this.financialYearRuleId) {
        this.error =
          "Select a financial year before recording a penalty.";

        return false;
      }

      const memberId = Number(this.form.user_id);
      const amount = Number(this.form.amount);
      const reason = String(
        this.form.reason || "",
      ).trim();

      if (!Number.isInteger(memberId) || memberId <= 0) {
        this.error = "Select a member.";
        return false;
      }

      const memberExists = this.members.some(
        (member) => Number(member.id) === memberId,
      );

      if (!memberExists) {
        this.error =
          "The selected member is not available in the active group.";

        return false;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        this.error =
          "Amount must be greater than zero.";

        return false;
      }

      if (reason.length < 3) {
        this.error =
          "Reason is required and must contain at least 3 characters.";

        return false;
      }

      if (!this.form.date) {
        this.error = "Penalty date is required.";
        return false;
      }

      if (
        this.financialYearStart &&
        this.form.date < this.financialYearStart
      ) {
        this.error =
          "Penalty date is before the selected financial year.";

        return false;
      }

      if (
        this.maximumAllowedDate &&
        this.form.date > this.maximumAllowedDate
      ) {
        this.error =
          "Penalty date is outside the allowed range.";

        return false;
      }

      return true;
    },

    async save() {
      this.error = "";

      this.form.date = this.normalizeDate(
        this.form.date,
      );

      if (!this.validate()) {
        return;
      }

      this.loading = true;

      try {
        const payload = {
          financial_year_rule_id:
            Number(this.financialYearRuleId),

          user_id:
            Number(this.form.user_id),

          amount:
            Number(this.form.amount),

          reason:
            String(
              this.form.reason || "",
            ).trim(),

          date:
            this.form.date,
        };

        const response = await http.post(
          "/penalties/manual",
          payload,
        );

        this.$emit(
          "saved",
          response.data?.data || null,
        );

        this.bsModal?.hide?.();
      } catch (error) {
        const errors =
          error?.response?.data?.errors;

        const firstError = errors
          ? Object.values(errors)?.[0]?.[0]
          : null;

        this.error =
          firstError ||
          error?.response?.data?.message ||
          "Failed to save penalty.";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
