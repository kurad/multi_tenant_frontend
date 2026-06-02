import http from "./http";

export function listWithdrawals(params = {}) {
  return http.get("/withdrawal-applications", { params });
}

export function getWithdrawal(id) {
  return http.get(`/withdrawal-applications/${id}`);
}

export function previewWithdrawal(payload) {
  return http.post("/withdrawal-applications/preview", payload);
}

export function createWithdrawal(payload) {
  return http.post("/withdrawal-applications", payload);
}

export function cancelWithdrawal(id) {
  return http.patch(`/withdrawal-applications/${id}/cancel`);
}

export function approveWithdrawal(id, payload = {}) {
  return http.patch(`/withdrawal-applications/${id}/approve`, payload);
}

export function rejectWithdrawal(id, payload) {
  return http.patch(`/withdrawal-applications/${id}/reject`, payload);
}

export function payWithdrawal(id, payload = {}) {
  return http.patch(`/withdrawal-applications/${id}/pay`, payload);
}