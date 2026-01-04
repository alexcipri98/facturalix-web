import { API_URL } from "./config.js";
import { logFrontendError } from "./logger.js";

export async function apiFetch(
  endpoint,
  {
    method = "GET",
    headers = {},
    body = null,
    auth = true,
    meta = {},
  } = {}
) {
  const url = `${API_URL}${endpoint}`;

  try {
    const finalHeaders = { ...headers };

    if (auth) {
      const token = localStorage.getItem("authToken");
      if (token) {
        finalHeaders.Authorization = `Bearer ${token}`;
      }
    }

    const res = await fetch(url, {
      method,
      headers: finalHeaders,
      body,
    });

    if (!res.ok) {
      const errorText = await res.text();
      const error = new Error(errorText || "API error");
      error.status = res.status;
      error.__handled = true;

      // Solo loguear errores inesperados
      if (res.status >= 500) {
        logFrontendError(error, {
          type: "api_error",
          url,
          method,
          status: res.status,
          ...meta,
        });
      }

      throw error;
    }

    const contentType = res.headers.get("content-type");
    if (contentType?.includes("application/json")) {
      return await res.json();
    }

    return res;
  } catch (err) {
    if (err.__handled) {
      throw err;
    }

    logFrontendError(err, {
      type: "network_error",
      url,
      method,
      ...meta,
    });
    throw err;
  }
}