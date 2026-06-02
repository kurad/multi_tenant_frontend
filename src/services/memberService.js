import http from "@/services/http";

export const memberService = {
  async listForSelect() {
    try {
      const res = await http.get("/members/dropdown");

      const raw = res.data?.data || res.data || {};

      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : [];

      return list
        .map((m) => ({
          id: m.id,
          name: m.name,
          phone: m.phone,
          email: m.email,
        }))
        .sort((a, b) =>
          (a.name || "").localeCompare(b.name || "")
        );
    } catch (error) {
      console.error("Failed to load members dropdown:", error);
      return [];
    }
  },
};