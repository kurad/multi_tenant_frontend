import http from "@/services/http";

export const memberService = {
  async listForSelect(perPage = 200) {
    const res = await http.get("/members", { params: { per_page: perPage } });
    const raw = res.data?.data || res.data || {};
    const list = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];

    return list.map((m) => ({
      id: m.id,
      name: m.name,
      phone: m.phone,
      email: m.email,
    }));
  },
};
