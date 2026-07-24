import axios from "axios";

const http = axios.create({
  baseURL: "/api",
  // baseURL: "https://api.gatsibo.savinga.rw/api",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

http.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    const activeGroupId = localStorage.getItem("active_group_id");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    /*
     * Do not send X-Group-ID to routes that do not require group selection.
     */
    const url = config.url || "";

    const shouldSkipGroupHeader =
      url.includes("/my-groups") ||
      url.includes("/owner") ||
      url.includes("/login") ||
      url.includes("/verify") ||
      url.includes("/request-code") ||
      url.includes("/auth/");

    if (activeGroupId && !shouldSkipGroupHeader) {
      config.headers["X-Group-ID"] = activeGroupId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const currentPath = window.location.pathname;
    const status = err?.response?.status;
    const message = err?.response?.data?.message;

    if (status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      localStorage.removeItem("active_group_id");
      localStorage.removeItem("active_group_name");
      localStorage.removeItem("active_group_role");

      if (currentPath !== "/login/sms") {
        window.location.href = "/login/sms";
      }

      return Promise.reject(err);
    }

    if (status === 403) {
      /*
       * Only clear the selected group when the group itself is invalid.
       * Do not clear it for normal permission errors.
       */
      const groupAccessMessages = [
        "You do not have access to this group.",
        "Invalid or inactive active group.",
      ];

      if (groupAccessMessages.includes(message)) {
        localStorage.removeItem("active_group_id");
        localStorage.removeItem("active_group_name");
        localStorage.removeItem("active_group_role");

        if (currentPath !== "/select-group") {
          window.location.href = "/select-group";
        }
      }

      return Promise.reject(err);
    }

    if (status === 422 && message === "Active group is required.") {
      localStorage.removeItem("active_group_id");
      localStorage.removeItem("active_group_name");
      localStorage.removeItem("active_group_role");

      if (currentPath !== "/select-group") {
        window.location.href = "/select-group";
      }

      return Promise.reject(err);
    }

    if (status === 429) {
      return Promise.reject(err);
    }

    return Promise.reject(err);
  }
);

export default http;