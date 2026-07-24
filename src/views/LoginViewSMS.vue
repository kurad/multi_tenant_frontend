<template>
  <div class="auth-page">
    <div class="bg-orbs">
      <span class="orb orb-1"></span>
      <span class="orb orb-2"></span>
      <span class="orb orb-3"></span>
    </div>

    <div class="container-fluid vh-100 d-flex align-items-center">
      <div class="row w-100 justify-content-center align-items-center">
        <!-- LEFT COLUMN (Branding) -->
        <div
          class="col-lg-6 d-none d-lg-flex flex-column justify-content-center px-5 text-white branding-side"
        >
          <div class="branding-content">
            <div class="brand-badge mb-4">
              <i class="bi bi-graph-up"></i>
            </div>

            <h1 class="display-5 fw-bold gradient-text mb-3">
              IBIMINA Saving Groups
            </h1>

            <p class="lead text-white-50 mb-4">
              Secure, modern and reliable platform for managing group savings,
              loans and financial accountability.
            </p>

            <ul class="feature-list">
              <li>
                <i class="bi bi-shield-check me-2"></i>Secure Email
                Authentication
              </li>
              <li>
                <i class="bi bi-graph-up me-2"></i>Track Contributions & Loans
              </li>
              <li>
                <i class="bi bi-people me-2"></i>Transparent Member Management
              </li>
            </ul>
          </div>
        </div>

        <!-- RIGHT COLUMN (Login Form) -->
        <div class="col-12 col-md-8 col-lg-4">
          <div class="card glass border-0 shadow-lg">
            <div class="card-body p-4 p-md-5">
              <div class="text-center mb-4 d-lg-none">
                <div class="brand-badge mx-auto mb-3">
                  <i class="bi bi-graph-up"></i>
                </div>
                <h3 class="fw-bold gradient-text">IBIMINA Savings Groups</h3>
              </div>

              <div class="fw-bold fs-5 text-white mb-2">Sign in</div>
              <div class="text-white-50 small mb-4">
                Enter your registered email to receive verification code.
              </div>

              <!-- EMAIL -->
              <label class="form-label text-white-75">Email</label>
              <div class="input-group mb-3">
                <span class="input-group-text input-icon">
                  <i class="bi bi-envelope"></i>
                </span>
                <input
                  v-model.trim="email"
                  class="form-control input-glow"
                  placeholder="name@example.com"
                  type="email"
                  @keyup.enter="requestEmailCode"
                />
              </div>

              <!-- SEND CODE -->
              <button
                class="btn btn-grad w-100"
                :disabled="loading || !isValidEmail"
                @click="requestEmailCode"
              >
                <span
                  v-if="loading && step === 'email_request'"
                  class="spinner-border spinner-border-sm me-2"
                ></span>
                <i v-else class="bi bi-send me-2"></i>
                Send Code
              </button>

              <div v-if="emailRequested">
                <hr class="divider my-4" />

                <label class="form-label text-white-75">
                  Verification Code
                </label>

                <div class="otp-wrap mb-3">
                  <input
                    ref="codeInput"
                    v-model="code"
                    class="form-control otp-input input-glow"
                    placeholder="______"
                    maxlength="6"
                    inputmode="numeric"
                    @keyup.enter="verifyEmailCode"
                  />
                </div>

                <button
                  class="btn btn-success-glow w-100"
                  :disabled="loading || code.length !== 6"
                  @click="verifyEmailCode"
                >
                  <span
                    v-if="loading && step === 'email_verify'"
                    class="spinner-border spinner-border-sm me-2"
                  ></span>
                  <i v-else class="bi bi-shield-check me-2"></i>
                  Verify & Login
                </button>
              </div>

              <!-- Alerts -->
              <transition name="fade">
                <div
                  v-if="message"
                  class="alert alert-info soft-alert mt-3 mb-0"
                >
                  {{ message }}
                </div>
              </transition>

              <transition name="fade">
                <div
                  v-if="error"
                  class="alert alert-danger soft-alert mt-3 mb-0"
                >
                  {{ error }}
                </div>
              </transition>
            </div>
          </div>

          <div class="text-center text-white-50 small mt-4">
            © {{ new Date().getFullYear() }} IBIMINA Savings Groups. All rights reserved.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import http from "../services/http";
import { setSession } from "../services/auth";

export default {
  name: "LoginView",

  data() {
    return {
      email: "",
      code: "",
      loading: false,
      step: "",

      message: "",
      error: "",

      emailRequested: false,
      autoSubmitting: false,
    };
  },

  computed: {
    isValidEmail() {
      const e = (this.email || "").trim();
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
    },
  },

  watch: {
    email() {
      this.resetFlow(true);
    },

    code(newVal) {
      const digitsOnly = (newVal || "").replace(/\D+/g, "").slice(0, 6);

      if (digitsOnly !== newVal) {
        this.code = digitsOnly;
        return;
      }

      if (
        this.emailRequested &&
        digitsOnly.length === 6 &&
        !this.loading &&
        !this.autoSubmitting
      ) {
        this.autoSubmitting = true;

        this.verifyEmailCode().finally(() => {
          this.autoSubmitting = false;
        });
      }
    },
  },

  methods: {
    resetFlow(keepEmail = true) {
      this.message = "";
      this.error = "";
      this.code = "";
      this.emailRequested = false;
      this.autoSubmitting = false;

      if (!keepEmail) {
        this.email = "";
      }
    },

    clearActiveGroup() {
      localStorage.removeItem("active_group_id");
      localStorage.removeItem("active_group_name");
      localStorage.removeItem("active_group_role");
    },

    isSystemOwner(user) {
      return user?.role === "system_owner";
    },

    async requestEmailCode() {
      if (!this.isValidEmail || this.loading) return;

      this.loading = true;
      this.step = "email_request";
      this.message = "";
      this.error = "";

      try {
        const res = await http.post("/auth/login/email/request", {
          email: this.email,
        });

        this.message =
          res.data.message ||
          "If the email exists, a verification code has been sent.";

        this.emailRequested = true;

        this.$nextTick(() => {
          const el = this.$refs.codeInput;
          if (el) el.focus();
        });
      } catch (e) {
        this.error =
          e?.response?.data?.message || "Failed to send email code.";

        this.emailRequested = false;
      } finally {
        this.loading = false;
        this.step = "";
      }
    },

    async verifyEmailCode() {
      if (!this.emailRequested || this.loading) return;
      if ((this.code || "").length !== 6) return;

      this.loading = true;
      this.step = "email_verify";
      this.message = "";
      this.error = "";

      try {
        const res = await http.post("/auth/login/email/verify", {
          email: this.email,
          code: this.code,
          device_name: "web",
        });

        setSession(res.data.token, res.data.user);

        this.clearActiveGroup();

        if (this.isSystemOwner(res.data.user)) {
          this.$router.replace("/owner");
          return;
        }

        await this.goToUserGroup(res.data.user);
      } catch (e) {
        this.error = e?.response?.data?.message || "Verification failed.";
      } finally {
        this.loading = false;
        this.step = "";
      }
    },

    async goToUserGroup(user = null) {
      try {
        this.clearActiveGroup();

        const response = await http.get("/my-groups");
        const groups = response.data?.data || [];

        if (groups.length === 0) {
          this.$router.replace("/no-group");
          return;
        }

        if (groups.length === 1) {
          const group = groups[0];

          localStorage.setItem("active_group_id", group.id);
          localStorage.setItem("active_group_name", group.name);
          localStorage.setItem("active_group_role", group.role);

          const adminRoles = ["owner", "admin", "treasurer"];

          if (adminRoles.includes(group.role)) {
            this.$router.replace("/admin");
          } else {
            this.$router.replace("/me");
          }

          return;
        }

        this.$router.replace("/select-group");
      } catch (error) {
        console.error(error);
        this.$router.replace("/select-group");
      }
    },
  },
};
</script>

<style scoped>
/* ---------- Background ---------- */
.auth-page {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  background: radial-gradient(
      1200px 600px at 15% 10%,
      rgba(255, 93, 143, 0.35),
      transparent 55%
    ),
    radial-gradient(
      1000px 500px at 85% 15%,
      rgba(72, 209, 204, 0.35),
      transparent 55%
    ),
    radial-gradient(
      900px 500px at 50% 95%,
      rgba(13, 110, 253, 0.35),
      transparent 55%
    ),
    linear-gradient(135deg, #0b1020, #111b3a 45%, #0b1020);
}

.bg-orbs .orb {
  position: absolute;
  filter: blur(50px);
  opacity: 0.9;
  border-radius: 999px;
  animation: float 12s ease-in-out infinite;
}

.orb-1 {
  width: 260px;
  height: 260px;
  left: -80px;
  top: 120px;
  background: rgba(255, 93, 143, 0.75);
}

.orb-2 {
  width: 240px;
  height: 240px;
  right: -90px;
  top: 80px;
  background: rgba(72, 209, 204, 0.75);
  animation-delay: 1.8s;
}

.orb-3 {
  width: 260px;
  height: 260px;
  left: 50%;
  bottom: -120px;
  transform: translateX(-50%);
  background: rgba(13, 110, 253, 0.75);
  animation-delay: 3.2s;
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0) translateX(0) scale(1);
  }
  50% {
    transform: translateY(-18px) translateX(10px) scale(1.03);
  }
}

/* ---------- Card ---------- */
.glass {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
  border-radius: 18px;
}

.brand-badge {
  width: 85px;
  height: 85px;
  background: #e8f5e9;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 32px rgba(40, 167, 69, 0.25),
    0 0 20px rgba(40, 167, 69, 0.15);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.brand-badge:hover {
  transform: scale(1.1);
  box-shadow: 0 12px 40px rgba(40, 167, 69, 0.35),
    0 0 25px rgba(40, 167, 69, 0.2);
}

.brand-badge i {
  font-size: 36px;
  color: #28a745;
}

.brand-icon i {
  font-size: 28px;
  color: #28a745;
}

.gradient-text {
  background: linear-gradient(90deg, #ff5d8f, #48d1cc, #0d6efd);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* ---------- Inputs ---------- */
.form-label.text-white-75 {
  color: rgba(255, 255, 255, 0.78) !important;
}

.input-icon {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.85);
}

.input-glow {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #fff;
}

.input-glow::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.input-glow:focus {
  box-shadow: 0 0 0 0.2rem rgba(72, 209, 204, 0.18);
  border-color: rgba(72, 209, 204, 0.55);
}

/* ---------- OTP ---------- */
.otp-wrap .otp-input {
  text-align: center;
  font-size: 20px;
  letter-spacing: 6px;
  font-weight: 800;
  padding: 12px 14px;
}

/* ---------- Buttons ---------- */
.btn-grad {
  border: 0;
  border-radius: 14px;
  padding: 11px 14px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, #ff5d8f, #48d1cc);
  box-shadow: 0 14px 24px rgba(0, 0, 0, 0.22);
  transition: transform 0.15s ease, filter 0.15s ease;
}

.btn-grad:hover {
  transform: translateY(-1px);
  filter: brightness(1.03);
}

.btn-grad:disabled {
  opacity: 0.6;
  box-shadow: none;
}

.btn-success-glow {
  border: 0;
  border-radius: 14px;
  padding: 11px 14px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, #20c997, #0d6efd);
  box-shadow: 0 14px 24px rgba(0, 0, 0, 0.22);
}

.divider {
  border-color: rgba(255, 255, 255, 0.16);
}

/* ---------- Alerts ---------- */
.soft-alert {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.92);
}

.alert-danger.soft-alert {
  background: rgba(220, 53, 69, 0.12);
  border-color: rgba(220, 53, 69, 0.25);
}

.alert-info.soft-alert {
  background: rgba(13, 202, 240, 0.12);
  border-color: rgba(13, 202, 240, 0.25);
}

/* ---------- Fade ---------- */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>