import http from "./http";

/**
 * Get reconciliation for a selected financial year and month.
 */
export function getReconciliation(params) {
  return http.get("/admin/reconciliation", {
    params: {
      financial_year_rule_id:
        params.financial_year_rule_id,

      period_key:
        params.period_key,
    },
  });
}

/**
 * Generate or regenerate reconciliation.
 */
export function generateReconciliation(payload) {
  return http.post(
    "/admin/reconciliation/generate",
    {
      financial_year_rule_id:
        payload.financial_year_rule_id,

      period_key:
        payload.period_key,

      replace:
        Boolean(payload.replace),
    }
  );
}

/**
 * Explain an unresolved difference.
 */
export function explainReconciliationItem(
  itemId,
  notes
) {
  return http.patch(
    `/admin/reconciliation/items/${itemId}/explain`,
    {
      notes,
    }
  );
}

/**
 * Mark a difference as adjusted after the correction has
 * been completed through the appropriate accounting process.
 */
export function adjustReconciliationItem(
  itemId,
  notes
) {
  return http.patch(
    `/admin/reconciliation/items/${itemId}/adjust`,
    {
      notes,
    }
  );
}

/**
 * Mark reconciliation as reviewed.
 */
export function reviewReconciliation(
  reconciliationId,
  payload = {}
) {
  return http.patch(
    `/admin/reconciliation/${reconciliationId}/review`,
    {
      notes:
        payload.notes || null,
    }
  );
}

/**
 * Close a reviewed reconciliation.
 */
export function closeReconciliation(
  reconciliationId,
  payload = {}
) {
  return http.patch(
    `/admin/reconciliation/${reconciliationId}/close`,
    {
      notes:
        payload.notes || null,
    }
  );
}

/**
 * Reopen a closed reconciliation.
 */
export function reopenReconciliation(
  reconciliationId,
  notes
) {
  return http.patch(
    `/admin/reconciliation/${reconciliationId}/reopen`,
    {
      notes,
    }
  );
}