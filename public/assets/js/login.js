document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const errorBox = document.getElementById("errorBox");
  const loginButton = document.getElementById("loginButton");
  const btnText = loginButton.querySelector(".btn-text");
  const spinner = loginButton.querySelector(".spinner");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !password) {
      showError("Por favor, completa ambos campos.");
      return;
    }

    // 🔹 Activar estado "Cargando"
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          showError("Credenciales incorrectas. Intenta nuevamente.");
        } else if (response.status === 400) {
          showError("Formato inválido en la solicitud.");
        } else {
          showError("Error en el servidor. Intenta más tarde.");
        }
        return;
      }

      const data = await response.json();

      // Guardamos token y usuario
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // 🔎 Comprobamos estado del trial
      if (data.trialStatus === "expired") {
        // 👉 Trial caducado: lo mandamos a la página de suscripción
        window.location.href = "suscripcion.html";
      } else {
        // 👉 Trial activo (o sin info): acceso normal al dashboard
        window.location.href = "dashboard.html";
      }
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      showError("No se pudo conectar con el servidor.");
    } finally {
      // 🔹 Desactivar estado "Cargando"
      setLoading(false);
    }
  });

  function showError(message) {
    if (errorBox) {
      errorBox.textContent = message;
      errorBox.style.display = "block";
    } else {
      alert(message);
    }
  }

  function setLoading(isLoading) {
    if (isLoading) {
      loginButton.disabled = true;
      spinner.style.display = "inline-block";
      btnText.textContent = "Cargando...";
    } else {
      loginButton.disabled = false;
      spinner.style.display = "none";
      btnText.textContent = "Iniciar sesión";
    }
  }
});