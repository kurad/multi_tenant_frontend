<template>
  <div class="container py-5">
    <div class="row justify-content-center">
      <div class="col-md-5">
        <div class="card shadow-sm">
          <div class="card-body">
            <h4 class="fw-bold mb-3">Login with OTP</h4>

            <label class="form-label">Phone (078xxxxxxx / 079xxxxxxx)</label>
            <input v-model="phone" class="form-control mb-3" placeholder="0788123456" />

            <button class="btn btn-primary w-100 mb-3" :disabled="loading" @click="requestOtp">
              {{ loading ? "Sending..." : "Request OTP" }}
            </button>

            <label class="form-label">OTP Code</label>
            <input v-model="code" class="form-control mb-3" placeholder="6 digits" maxlength="6" />

            <button class="btn btn-success w-100" :disabled="loading" @click="verifyOtp">
              {{ loading ? "Verifying..." : "Verify & Login" }}
            </button>

            <div v-if="message" class="alert alert-info mt-3 mb-0">{{ message }}</div>
            <div v-if="error" class="alert alert-danger mt-3 mb-0">{{ error }}</div>
          </div>
        </div>

        <p class="text-muted small mt-3">
          Note: Only registered members can request OTP.
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import http from "../services/http";
import { setSession } from "../services/auth";

export default {
  data() {
    return {
      phone: "",
      code: "",
      loading: false,
      message: "",
      error: "",
    };
  },
  methods: {
    async requestOtp() {
      this.loading = true;
      this.message = "";
      this.error = "";
      try {
        const res = await http.post("/auth/otp/request", { phone: this.phone });
        this.message = res.data.message || "OTP sent.";
      } catch (e) {
        this.error = e?.response?.data?.message || "Failed to send OTP.";
      } finally {
        this.loading = false;
      }
    },

    async verifyOtp() {
      this.loading = true;
      this.message = "";
      this.error = "";
      try {
        const res = await http.post("/auth/otp/verify", {
          phone: this.phone,
          login_code: this.code,
          device_name: "desktop",
        });

        setSession(res.data.token, res.data.user);
        this.$router.push("/");
      } catch (e) {
        this.error = e?.response?.data?.message || "Verification failed.";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
