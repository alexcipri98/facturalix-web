import { logFrontendError } from "./logger.js";

/* ===============================
   GLOBAL ERROR CAPTURE
================================ */

window.addEventListener("error", (event) => {
  const error = event.error ?? new Error(event.message);

  if (error.__handled) return;

  logFrontendError(
    event.error ?? new Error(event.message),
    {
      type: "window_error",
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    }
  );
});

window.addEventListener("unhandledrejection", (event) => {
  const error =
    event.reason instanceof Error
      ? event.reason
      : new Error(JSON.stringify(event.reason));

  if (error.__handled) return;

  logFrontendError(error, {
    type: "unhandled_promise",
  });
});

/* ===============================
   DOM LOGIC
================================ */

document.addEventListener("DOMContentLoaded", () => {
  const demoBtn = document.getElementById("demoBtn");
  const modal = document.getElementById("demoModal");
  const closeBtn = document.getElementById("closeDemo");
  const iframe = document.getElementById("demoVideo");

  if (!demoBtn || !modal || !closeBtn || !iframe) return;

  const YOUTUBE_EMBED_URL =
    "https://www.youtube.com/embed/C5udAoWbdVM" +
    "?autoplay=1&rel=0&vq=hd1080";

  demoBtn.addEventListener("click", (e) => {
    e.preventDefault();
    iframe.src = YOUTUBE_EMBED_URL;
    modal.style.display = "flex";
  });

  function closeModal() {
    modal.style.display = "none";
    iframe.src = "";
  }

  closeBtn.addEventListener("click", closeModal);

  modal.addEventListener("click", (e) => {
    if (e.target.classList.contains("video-modal-backdrop")) {
      closeModal();
    }
  });
});