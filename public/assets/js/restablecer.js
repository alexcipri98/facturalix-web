import { apiFetch } from "./apiFetch.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("resetForm");
  const button = document.getElementById("resetButton");
  const messageBox = document.getElementById("message");

  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");

  if (!token) {
    messageBox.textContent = "Token inválido o faltante.";
    messageBox.style.color = "red";
    messageBox.style.display = "block";
    form.style.display = "none";
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirm").value;

    if (password !== confirm) {
      messageBox.textContent = "Las contraseñas no coinciden.";
      messageBox.style.color = "red";
      messageBox.style.display = "block";
      return;
    }

    button.disabled = true;
    button.querySelector(".btn-text").textContent = "⏳ Actualizando...";

    try {
      const res = await apiFetch("/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al restablecer la contraseña.");

      messageBox.textContent = "✅ Contraseña actualizada correctamente. Ya puedes iniciar sesión.";
      messageBox.style.color = "green";
      form.reset();

      setTimeout(() => (window.location.href = "login.html"), 2500);
    } catch (err) {
      messageBox.textContent = err.message;
      messageBox.style.color = "red";
    } finally {
      messageBox.style.display = "block";
      button.disabled = false;
      button.querySelector(".btn-text").textContent = "Actualizar contraseña";
    }
  });
});