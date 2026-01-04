import { apiFetch } from "./apiFetch.js";

document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("authToken");
  const user = JSON.parse(localStorage.getItem("user"));
  if (!token || !user) {
    console.warn("⚠️ Falta token o usuario en localStorage");
    return (window.location.href = "login.html");
  }

  // --- Referencias a los elementos del DOM ---
  const userEmail = document.getElementById("userEmail");
  const userRole = document.getElementById("userRole");
  const clientName = document.getElementById("clientName");
  const clientDomain = document.getElementById("clientDomain");
  const clientEmail = document.getElementById("clientEmail");
  const clientAlias = document.getElementById("clientAlias");
  const inboundEmail = document.getElementById("inboundEmail");
  const planName = document.getElementById("planName");
  const planDescription = document.getElementById("planDescription");
  const trialInfo = document.getElementById("trialInfo");

  try {
    // Mostrar datos del usuario logueado
    userEmail.value = user.email || "";

    // Obtener info del cliente asociado
    const client = await apiFetch("/clients/me", {
      headers: { Authorization: `Bearer ${token}` },
    });

    // Rellenar campos
    clientName.value = client.name || "";
    clientDomain.value = client.domain || "";
    clientEmail.value = client.email || "";
    clientAlias.value = client.alias || "";
    inboundEmail.textContent = `facturas@inbound.facturalix.com`;

    // Mostrar plan
    planName.textContent = client.plan || "FREE_TRIAL";

    if (client.plan === "FREE_TRIAL") {
      planDescription.textContent = "Periodo de prueba gratuito activo";
      if (client.trialEndsAt) {
        const endDate = new Date(client.trialEndsAt);
        trialInfo.textContent = `Finaliza el ${endDate.toLocaleDateString("es-ES")}`;
      } else {
        trialInfo.textContent = "Duración estándar de 7 días.";
      }
    } else {
      planDescription.textContent = "Suscripción activa";
      trialInfo.textContent = "";
    }
  } catch (err) {
  console.error("❌ Error al cargar datos de configuración:", err);

  if (err.message.includes("403")) {
    alert(
      "Tu cuenta está cerrada.\n" +
      "Si deseas reactivarla, contacta con soporte."
    );

    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    return (window.location.href = "login.html");
  }

  alert("Error al cargar los datos de configuración. Intenta más tarde.");
}
  // 🚪 Cerrar sesión
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      window.location.href = "login.html";
    });
  }
  // ❌ CERRAR CUENTA (SOFT DELETE)
  const deleteAccountBtn = document.getElementById("deleteAccountBtn");

  if (deleteAccountBtn) {
    deleteAccountBtn.disabled = false;
    deleteAccountBtn.textContent = "Cerrar cuenta definitivamente";

    deleteAccountBtn.addEventListener("click", async () => {
      const firstConfirm = confirm(
        "⚠️ Esta acción cerrará tu cuenta.\n" +
        "No podrás volver a acceder y tus datos quedarán archivados.\n\n" +
        "¿Deseas continuar?"
      );
      if (!firstConfirm) return;

      const secondConfirm = prompt(
        "Escribe CERRAR para confirmar:"
      );

      if (secondConfirm !== "CERRAR") {
        alert("Cancelado.");
        return;
      }

      try {
        deleteAccountBtn.disabled = true;
        deleteAccountBtn.textContent = "⏳ Cerrando cuenta...";

        const res = await apiFetch(
          "/clients/me/close",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        // 🧹 Limpiar sesión
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");

        alert("✅ Tu cuenta ha sido cerrada correctamente.");
        window.location.href = "login.html";

      } catch (err) {
        console.error("❌ Error cerrando cuenta:", err);
        alert("No se pudo cerrar la cuenta. Contacta con soporte.");
        deleteAccountBtn.disabled = false;
        deleteAccountBtn.textContent = "Cerrar cuenta definitivamente";
      }
    });
  }
});
