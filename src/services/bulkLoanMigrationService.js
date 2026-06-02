import http from "@/services/http";

export const bulkLoanMigrationService = {
  async downloadTemplate() {
    const response = await http.get(
      "/loan-migrations/installments-bulk/template",
      {
        responseType: "blob",
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
        params: {
          t: Date.now(),
        },
      },
    );

    const blob = new Blob([response.data], {
      type:
        response.headers["content-type"] ||
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `installment_loan_migration_template_${Date.now()}.xlsx`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
  },

  async preview(file) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await http.post(
      "/loan-migrations/installments-bulk/preview",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );

    return response.data?.data || {};
  },

  async store(rows) {
    const response = await http.post(
      "/loan-migrations/installments-bulk/store",
      { rows },
    );

    return response.data?.data || {};
  },
};
