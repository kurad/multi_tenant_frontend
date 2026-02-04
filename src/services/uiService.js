import { Modal, Offcanvas } from "bootstrap";

export const uiService = {
  showModal(id, opts = { backdrop: "static" }) {
    const el = document.getElementById(id);
    if (!el) return null;
    const instance = Modal.getOrCreateInstance(el, opts);
    instance.show();
    return instance;
  },
  hideModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    Modal.getInstance(el)?.hide();
  },
  showOffcanvas(id, opts = { backdrop: true, scroll: false }) {
    const el = document.getElementById(id);
    if (!el) return null;
    const instance = Offcanvas.getOrCreateInstance(el, opts);
    instance.show();
    return instance;
  },
  hideOffcanvas(id) {
    const el = document.getElementById(id);
    if (!el) return;
    Offcanvas.getInstance(el)?.hide();
  },
};
