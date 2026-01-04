import { apiFetch } from "./apiFetch.js";
import { API_URL } from "./config.js";

const FRONTEND_LOG_ENDPOINT = `/logs/frontend`;

export function logFrontendError(error, extra = {}) {
  try {
    const payload = {
      level: "error",
      message: error?.message || String(error),
      stack: error?.stack || null,
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      extra,
    };

    apiFetch(FRONTEND_LOG_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch (_) {
    // ⚠️ nunca romper la app por fallar el log
  }
}