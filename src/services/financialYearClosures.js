import http from "./http";

export function listFinancialYearClosures(params = {}) {
  return http.get("/admin/financial-year-closures", { params });
}

export function getFinancialYearClosure(id) {
  return http.get(`/admin/financial-year-closures/${id}`);
}

export function previewFinancialYearClosure(payload) {
  return http.post("/admin/financial-year-closures/preview", payload);
}

export function saveFinancialYearClosureDraft(payload) {
  return http.post("/admin/financial-year-closures", payload);
}

export function postFinancialYearClosure(id) {
  return http.post(`/admin/financial-year-closures/${id}/post`);
}