import http from "./http";

/**
 * List financial-year rules for the active group.
 *
 * The active group is supplied by the X-Group-ID header
 * configured in the shared Axios service.
 */
export function listFinancialYearRules(
  params = {}
) {
  return http.get(
    "/financial-year-rules",
    {
      params,
    }
  );
}

/**
 * Retrieve the active financial year for the active group.
 */
export function getActiveFinancialYear() {
  return http.get(
    "/financial-year-rules/active"
  );
}

/**
 * Retrieve one financial-year rule.
 */
export function getFinancialYearRule(id) {
  return http.get(
    `/financial-year-rules/${id}`
  );
}