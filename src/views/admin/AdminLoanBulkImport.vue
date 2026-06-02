<template>
  <div class="admin-loan-bulk-import">
    <!-- Header -->
    <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
      <div>
        <h3 class="fw-bold mb-1">Bulk Installment Loan Migration</h3>
        <div class="text-muted small">
          Download template, fill installment loans, preview rows, then import valid rows.
        </div>

        <div class="mt-2 d-flex flex-wrap gap-2 align-items-center">
          <span class="badge text-bg-light border">
            Valid: <strong class="ms-1">{{ summary.valid_rows || 0 }}</strong>
          </span>
          <span class="badge text-bg-light border">
            Invalid: <strong class="ms-1">{{ summary.invalid_rows || 0 }}</strong>
          </span>
          <span class="badge text-bg-light border">
            Total: <strong class="ms-1">{{ summary.total_rows || 0 }}</strong>
          </span>

          <span v-if="loadingAny" class="badge text-bg-light border">
            <i class="bi bi-hourglass-split me-1"></i>Working…
          </span>
        </div>
      </div>

      <div class="d-flex flex-wrap gap-2">
        <button
          class="btn btn-outline-primary btn-sm"
          @click="downloadTemplate"
          :disabled="downloadingTemplate"
        >
          <span v-if="downloadingTemplate" class="spinner-border spinner-border-sm me-2"></span>
          <i v-else class="bi bi-download me-1"></i>
          Download Template
        </button>

        <button
          class="btn btn-outline-secondary btn-sm"
          @click="resetAll"
          :disabled="loadingAny"
        >
          <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
        </button>
      </div>
    </div>

    <!-- Messages -->
    <div v-if="error" class="alert alert-danger">
      {{ error }}
    </div>

    <div v-if="success" class="alert alert-success">
      {{ success }}
    </div>

    <!-- Upload Card -->
    <div class="card shadow-sm border-0 mb-4">
      <div class="card-header bg-white">
        <strong>1. Upload Filled Template</strong>
      </div>

      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-lg-8">
            <label class="form-label small text-muted mb-1">Excel / CSV file</label>
            <input
              ref="fileInput"
              type="file"
              class="form-control"
              accept=".xlsx,.xls,.csv"
              @change="onFileSelected"
            />
            <div class="form-text">
              Use the downloaded template and fill only rows with loans.
            </div>
          </div>

          <div class="col-lg-4 d-flex gap-2">
            <button
              class="btn btn-primary"
              @click="previewFile"
              :disabled="!selectedFile || previewLoading"
            >
              <span v-if="previewLoading" class="spinner-border spinner-border-sm me-2"></span>
              <i v-else class="bi bi-eye me-1"></i>Preview File
            </button>

            <button
              class="btn btn-outline-dark"
              @click="clearFile"
              :disabled="previewLoading"
            >
              <i class="bi bi-x-lg me-1"></i>Clear
            </button>
          </div>
        </div>

        <div v-if="selectedFile" class="mt-3 small text-muted">
          Selected file: <strong>{{ selectedFile.name }}</strong>
        </div>
      </div>
    </div>

    <!-- Summary Cards -->
    <div v-if="previewLoaded" class="row g-3 mb-4">
      <div class="col-md-4">
        <div class="card shadow-sm border-0 h-100 stat-card stat-valid">
          <div class="card-body">
            <div class="small text-muted">Valid rows</div>
            <div class="fs-3 fw-bold">{{ summary.valid_rows || 0 }}</div>
            <div class="small text-muted mt-2">Ready for import</div>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div class="card shadow-sm border-0 h-100 stat-card stat-invalid">
          <div class="card-body">
            <div class="small text-muted">Invalid rows</div>
            <div class="fs-3 fw-bold">{{ summary.invalid_rows || 0 }}</div>
            <div class="small text-muted mt-2">Need correction before import</div>
          </div>
        </div>
      </div>

      <div class="col-md-4">
        <div class="card shadow-sm border-0 h-100 stat-card stat-total">
          <div class="card-body">
            <div class="small text-muted">Total preview rows</div>
            <div class="fs-3 fw-bold">{{ summary.total_rows || 0 }}</div>
            <div class="small text-muted mt-2">Parsed from uploaded file</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Valid Rows -->
    <div v-if="previewLoaded" class="card shadow-sm border-0 mb-4">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <strong>2. Preview Valid Rows</strong>
          <div class="text-muted small">
            These rows passed validation and can be imported.
          </div>
        </div>

        <button
          class="btn btn-success btn-sm"
          @click="importValidRows"
          :disabled="importLoading || !validRows.length"
        >
          <span v-if="importLoading" class="spinner-border spinner-border-sm me-2"></span>
          <i v-else class="bi bi-upload me-1"></i>
          Import Valid Rows
        </button>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 8%">Row</th>
                <th style="width: 10%">Member</th>
                <th style="width: 12%">Principal</th>
                <th style="width: 10%">Duration</th>
                <th style="width: 12%">Installment</th>
                <th style="width: 10%">Paid</th>
                <th style="width: 10%">Remain</th>
                <th style="width: 14%">Outstanding</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="row in validRows" :key="'valid-' + row.row_number">
                <td class="fw-semibold">{{ row.row_number }}</td>
                <td>{{ row.input?.member_id }}</td>
                <td>{{ money(row.input?.original_principal) }}</td>
                <td>{{ row.input?.duration_months }}</td>
                <td>{{ money(row.input?.monthly_installment) }}</td>
                <td>{{ row.input?.paid_installments_count }}</td>
                <td>{{ row.preview?.installment_plan?.remaining_installments_count ?? "—" }}</td>
                <td>{{ money(row.preview?.opening_outstanding?.total) }}</td>
                <td>
                  <span class="badge text-bg-success">Valid</span>
                </td>
              </tr>

              <tr v-if="!validRows.length">
                <td colspan="9" class="text-center text-muted py-4">
                  No valid rows found.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Invalid Rows -->
    <div v-if="previewLoaded" class="card shadow-sm border-0 mb-4">
      <div class="card-header bg-white">
        <strong>3. Invalid Rows</strong>
        <div class="text-muted small">
          Fix these rows in Excel and upload again.
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th style="width: 8%">Row</th>
                <th style="width: 10%">Member</th>
                <th style="width: 12%">Principal</th>
                <th style="width: 10%">Duration</th>
                <th style="width: 12%">Installment</th>
                <th style="width: 10%">Paid</th>
                <th>Error</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="row in invalidRows" :key="'invalid-' + row.row_number">
                <td class="fw-semibold">{{ row.row_number }}</td>
                <td>{{ row.input?.member_id || "—" }}</td>
                <td>{{ row.input?.original_principal_rwf || "—" }}</td>
                <td>{{ row.input?.duration_months || "—" }}</td>
                <td>{{ row.input?.monthly_installment_rwf || "—" }}</td>
                <td>{{ row.input?.paid_installments_count || "—" }}</td>
                <td class="text-danger">{{ row.error }}</td>
              </tr>

              <tr v-if="!invalidRows.length">
                <td colspan="7" class="text-center text-muted py-4">
                  No invalid rows.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Import Result -->
    <div v-if="importResult" class="card shadow-sm border-0">
      <div class="card-header bg-white">
        <strong>4. Import Result</strong>
      </div>

      <div class="card-body">
        <div class="row g-3 mb-3">
          <div class="col-md-4">
            <div class="border rounded-3 p-3 bg-light">
              <div class="small text-muted">Imported rows</div>
              <div class="fs-4 fw-bold text-success">
                {{ importResult.summary?.imported_rows || 0 }}
              </div>
            </div>
          </div>

          <div class="col-md-4">
            <div class="border rounded-3 p-3 bg-light">
              <div class="small text-muted">Failed rows</div>
              <div class="fs-4 fw-bold text-danger">
                {{ importResult.summary?.failed_rows || 0 }}
              </div>
            </div>
          </div>

          <div class="col-md-4">
            <div class="border rounded-3 p-3 bg-light">
              <div class="small text-muted">Processed rows</div>
              <div class="fs-4 fw-bold">
                {{ importResult.summary?.total_rows || 0 }}
              </div>
            </div>
          </div>
        </div>

        <div v-if="importResult.imported?.length" class="mb-3">
          <div class="fw-semibold mb-2">Imported</div>
          <div class="table-responsive">
            <table class="table table-sm table-hover align-middle">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Loan ID</th>
                  <th>Member ID</th>
                  <th>Member Name</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in importResult.imported" :key="'imported-' + item.row_number">
                  <td>{{ item.row_number }}</td>
                  <td>{{ item.loan_id }}</td>
                  <td>{{ item.member_id }}</td>
                  <td>{{ item.member_name || "—" }}</td>
                  <td><span class="badge text-bg-success">Imported</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="importResult.failed?.length">
          <div class="fw-semibold mb-2">Failed</div>
          <div class="table-responsive">
            <table class="table table-sm table-hover align-middle">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Status</th>
                  <th>Error</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in importResult.failed" :key="'failed-' + item.row_number">
                  <td>{{ item.row_number }}</td>
                  <td><span class="badge text-bg-danger">Failed</span></td>
                  <td class="text-danger">{{ item.error }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { bulkLoanMigrationService } from "@/services/bulkLoanMigrationService";

export default {
  name: "AdminLoanBulkImport",

  data() {
    return {
      selectedFile: null,
      downloadingTemplate: false,
      previewLoading: false,
      importLoading: false,

      error: "",
      success: "",

      previewLoaded: false,
      summary: {
        total_rows: 0,
        valid_rows: 0,
        invalid_rows: 0,
      },
      validRows: [],
      invalidRows: [],

      importResult: null,
    };
  },

  computed: {
    loadingAny() {
      return this.downloadingTemplate || this.previewLoading || this.importLoading;
    },
  },

  methods: {
    money(value) {
      return Number(value || 0).toLocaleString();
    },

    onFileSelected(event) {
      const file = event.target.files?.[0] || null;
      this.selectedFile = file;
      this.error = "";
      this.success = "";
    },

    clearFile() {
      this.selectedFile = null;
      this.error = "";
      this.success = "";
      if (this.$refs.fileInput) {
        this.$refs.fileInput.value = "";
      }
    },

    resetAll() {
      this.clearFile();
      this.previewLoaded = false;
      this.summary = {
        total_rows: 0,
        valid_rows: 0,
        invalid_rows: 0,
      };
      this.validRows = [];
      this.invalidRows = [];
      this.importResult = null;
      this.error = "";
      this.success = "";
    },

    async downloadTemplate() {
      this.downloadingTemplate = true;
      this.error = "";
      this.success = "";

      try {
        await bulkLoanMigrationService.downloadTemplate();
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to download template.";
      } finally {
        this.downloadingTemplate = false;
      }
    },

    async previewFile() {
      if (!this.selectedFile) {
        this.error = "Please select a file first.";
        return;
      }

      this.previewLoading = true;
      this.error = "";
      this.success = "";
      this.importResult = null;

      try {
        const result = await bulkLoanMigrationService.preview(this.selectedFile);

        this.summary = result.summary || {
          total_rows: 0,
          valid_rows: 0,
          invalid_rows: 0,
        };
        this.validRows = result.valid_rows || [];
        this.invalidRows = result.invalid_rows || [];
        this.previewLoaded = true;

        this.success = "Preview generated successfully.";
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to preview uploaded file.";
      } finally {
        this.previewLoading = false;
      }
    },

    async importValidRows() {
      if (!this.validRows.length) {
        this.error = "There are no valid rows to import.";
        return;
      }

      this.importLoading = true;
      this.error = "";
      this.success = "";

      try {
        const rows = this.validRows.map((row) => ({
          row_number: row.row_number,
          ...row.input,
        }));

        const result = await bulkLoanMigrationService.store(rows);
        this.importResult = result;
        this.success = "Bulk import completed.";
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to import valid rows.";
      } finally {
        this.importLoading = false;
      }
    },
  },
};
</script>

<style scoped>
.admin-loan-bulk-import {
  color: #0f172a;
}

.stat-card {
  border-radius: 18px;
}

.stat-valid {
  background: linear-gradient(180deg, #ffffff, #f7fff8);
}

.stat-invalid {
  background: linear-gradient(180deg, #ffffff, #fff7f7);
}

.stat-total {
  background: linear-gradient(180deg, #ffffff, #f8fafc);
}

.table-responsive {
  border-radius: 18px;
}
</style>