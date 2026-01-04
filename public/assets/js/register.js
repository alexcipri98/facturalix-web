import { apiFetch } from "./apiFetch.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");
  const errorBox = document.getElementById("errorBox");
  const button = document.getElementById("registerButton");
  const btnText = button.querySelector(".btn-text");
  const spinner = button.querySelector(".spinner");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!email || !password) {
      return showError("Por favor, completa todos los campos.");
    }

    setLoading(true);

    try {
      const res = await apiFetch("/auth/register-free-trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "No se pudo crear la cuenta.");
      }

      // Guardamos token y usuario en localStorage
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // Redirigimos al dashboard
      window.location.href = "dashboard.html";
    } catch (err) {
      console.error("❌ Error al registrar usuario:", err);
      showError(err.message);
    } finally {
      setLoading(false);
    }
  });

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = "block";
  }

  function setLoading(isLoading) {
    if (isLoading) {
      button.disabled = true;
      spinner.style.display = "inline-block";
      btnText.textContent = "Creando cuenta...";
    } else {
      button.disabled = false;
      spinner.style.display = "none";
      btnText.textContent = "Crear cuenta";
    }
  }
});