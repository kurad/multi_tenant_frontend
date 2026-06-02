import http from "./http";

export function listLoanApplications(params = {}) {
  return http.get("/loan-applications", { params });
}

export function getLoanApplication(id) {
  return http.get(`/loan-applications/${id}`);
}

export function createLoanApplication(payload) {
  return http.post("/loan-applications", payload);
}

export function updateLoanApplication(id, payload) {
  return http.patch(`/loan-applications/${id}`, payload);
}

export function cancelLoanApplication(id) {
  return http.patch(`/loan-applications/${id}/cancel`);
}

export function uploadLoanApplicationDocument(applicationId, formData) {
  return http.post(`/loan-applications/${applicationId}/documents`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
}

export function deleteLoanApplicationDocument(documentId) {
  return http.delete(`/loan-application-documents/${documentId}`);
}

export function approveLoanApplication(id, payload) {
  return http.patch(`/loan-applications/${id}/approve`, payload);
}

export function rejectLoanApplication(id, payload) {
  return http.patch(`/loan-applications/${id}/reject`, payload);
}

export function requestLoanApplicationRevision(id, payload) {
  return http.patch(`/loan-applications/${id}/request-revision`, payload);
}

export function previewLoanApplicationEligibility(payload) {
  return http.post("/loan-applications/eligibility-preview", payload);
}