import { apiFetch } from "./apiFetch.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("recoverForm");
  const button = document.getElementById("recoverButton");
  const messageBox = document.getElementById("message");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();

    button.disabled = true;
    button.querySelector(".btn-text").textContent = "⏳ Enviando...";
    messageBox.style.display = "none";

    try {
      const res = await apiFetch("/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Error al enviar el email");

      messageBox.textContent = "✅ Revisa tu bandeja de entrada para continuar.";
      messageBox.style.color = "green";
    } catch (err) {
      messageBox.textContent = err.message || "Error desconocido.";
      messageBox.style.color = "red";
    } finally {
      messageBox.style.display = "block";
      button.disabled = false;
      button.querySelector(".btn-text").textContent = "Enviar enlace";
    }
  });
});