// src/services/memberFinancialStatement.js
import http from "@/services/http";

export function getMemberFinancialStatement(id, params = {}) {
  return http.get(`/admin/members/${id}/financial-statement`, { params });
}