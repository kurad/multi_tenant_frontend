import http from "./http";

export function listExpenses(params) {
  return http.get("/expenses", { params });
}

export function createExpense(payload) {
  return http.post("/expenses", payload);
}

export function updateExpense(id, payload) {
  return http.patch(`/expenses/${id}`, payload);
}

export function deleteExpense(id) {
  return http.delete(`/expenses/${id}`);
}
