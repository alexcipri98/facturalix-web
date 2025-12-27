document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("authToken");
  const user = JSON.parse(localStorage.getItem("user"));
  if (!token) return (window.location.href = "login.html");

  const startDate = document.getElementById("startDate");
  const endDate = document.getElementById("endDate");
  const tipoInforme = document.getElementById("tipoInforme");
  const btnExcel = document.getElementById("btnExcel");

// 🗓️ Inicializar fechas al trimestre en curso (en hora local)
const now = new Date();
const currentQuarter = Math.floor(now.getMonth() / 3); // 0=Q1, 1=Q2, 2=Q3, 3=Q4

const quarterStart = new Date(now.getFullYear(), currentQuarter * 3, 1);   // primer día del trimestre
const quarterEnd   = new Date(now.getFullYear(), currentQuarter * 3 + 3, 0); // último día del trimestre

startDate.value = formatDateLocal(quarterStart);
endDate.value   = formatDateLocal(quarterEnd);

// 👉 función helper para YYYY-MM-DD en local
function formatDateLocal(date) {
  const year  = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day   = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

  // --- EVENTOS ---
  btnExcel.addEventListener("click", () => downloadExport("excel"));

  document.querySelectorAll(".template-card").forEach(card => {
    card.querySelector("button").addEventListener("click", async () => {
      const template = card.dataset.template;
      applyTemplate(template);

      // Si es una guía específica, descargar directamente
      if (template === "iva") {
        await downloadGuia("303");
      } else if (template === "irpf") {
        await downloadGuia("111");
      } else if (template === "irpf-autonomos") {
        await downloadGuia("130");
      } else {
        await fetchReport();
      }
    });
  });

  // --- FUNCIONES ---
  async function fetchReport() {
    const params = new URLSearchParams({
      from: startDate.value,
      to: endDate.value,
      tipo: tipoInforme.value !== "todos" ? tipoInforme.value : "",
      clientId: user.id,
    });

    try {
      const res = await fetch(`${API_URL}/informes/report?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      console.log("📊 Informe cargado:", data);
    } catch (err) {
      console.error("Error al cargar informe:", err);
    }
  }

  async function downloadExport() {
    const params = new URLSearchParams({
      from: startDate.value,
      to: endDate.value,
      tipo: tipoInforme.value !== "todos" ? tipoInforme.value : "",
    });

    try {
      btnExcel.disabled = true;
      btnExcel.textContent = "⏳ Generando...";

      const res = await fetch(`${API_URL}/informes/export?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 404) {
        const err = await res.json();
        alert(err.message || "No se encontraron facturas para exportar.");
        return;
      }

      if (!res.ok) throw new Error("No se pudo generar el archivo.");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `informe_excel_${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error("❌ Error al exportar:", error);
      alert("No se pudo descargar el informe.");
    } finally {
      btnExcel.disabled = false;
      btnExcel.textContent = "⬇️ Descargar Excel";
    }
  }

  async function downloadGuia(modelo) {
    const params = new URLSearchParams({
      from: startDate.value,
      to: endDate.value,
    });

    const endpoint = `${API_URL}/informes/export/guia-${modelo}`;
    const button = document.querySelector(`.template-card[data-template$="${modelo}"] .btn`);

    try {
      if (button) {
        button.disabled = true;
        button.textContent = "⏳ Generando...";
      }

      const res = await fetch(`${endpoint}?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 404) {
        const errorData = await res.json();
        alert(errorData.message || "No se encontraron facturas en el período seleccionado.");
        return;
      }

      if (!res.ok) throw new Error("Error desconocido generando la guía fiscal.");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `guia_modelo_${modelo}_${new Date().toISOString().split("T")[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error("❌ Error al descargar guía:", error);
      alert("No se pudo generar la guía fiscal.");
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "⚙️ Generar";
      }
    }
  }

  function applyTemplate(template) {
    const now = new Date();
    switch (template) {
      case "iva":
        tipoInforme.value = "ingreso";
        break;
      case "irpf":
        tipoInforme.value = "gasto";
        break;
      case "irpf-autonomos":
        tipoInforme.value = "todos";
        break;
    }
  }
});