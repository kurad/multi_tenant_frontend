import http from "./http";

export function setSession(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  localStorage.removeItem("active_group_id");
  localStorage.removeItem("active_group_name");
  localStorage.removeItem("active_group_role");
}

export async function me() {
  const res = await http.get("/auth/me");
  return res.data.user;
}

export function isAuthed() {
  return !!localStorage.getItem("token");
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  localStorage.removeItem("active_group_id");
  localStorage.removeItem("active_group_name");
  localStorage.removeItem("active_group_role");
}