// src/services/ui.async.js
export async function run({ setLoading, setError, job }) {
  setError?.("");
  setLoading?.(true);
  try {
    return await job();
  } catch (e) {
    setError?.(e?.response?.data?.message || e?.message || "Something went wrong.");
    throw e;
  } finally {
    setLoading?.(false);
  }
}
