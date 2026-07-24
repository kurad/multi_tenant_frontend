import http from "./http";

export function getGroupRules() {
  return http.get("/settings/rules");
}

export function updateGroupRules(payload) {
  return http.put("/settings/rules", payload);
}