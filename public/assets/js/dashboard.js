document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("authToken");
  const user = JSON.parse(localStorage.getItem("user"));
  const invoiceContainer = document.querySelector("#invoices-container");
  const metricCards = document.querySelectorAll(".metric-card");
  const monthlySummaryContainer = document.getElementById("monthly-summary");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  // 🔹 Estado de filtros
  let currentFilters = {
    clientId: user?.id || null,
    tipo: null // puede ser "ingreso" o "gasto"
  };

  try {
    invoiceContainer.innerHTML = "<p class='loading-text'>Cargando facturas...</p>";
    monthlySummaryContainer.innerHTML = "<p class='loading-text'>Cargando resumen...</p>";

    const invoices = await fetchInvoices(currentFilters, token);

    if (!invoices.length) {
      invoiceContainer.innerHTML = "<p>No hay facturas registradas todavía.</p>";
      monthlySummaryContainer.innerHTML = "<p>No hay datos para mostrar.</p>";
      updateMetrics([]);
      return;
    }

    // 🧮 Mostrar métricas
    updateMetrics(invoices);

    // 🧾 Mostrar facturas recientes
    renderRecentInvoices(invoices);

    // 📊 Mostrar resumen mensual
    renderMonthlySummary(invoices);

  } catch (error) {
    console.error("Error al cargar facturas:", error);
    invoiceContainer.innerHTML = `<p style="color:red;">No se pudieron cargar las facturas.</p>`;
    monthlySummaryContainer.innerHTML = `<p style="color:red;">Error al generar resumen.</p>`;
  }

  // ==========================================================
  // 🔹 Llamada a la API con filtros dinámicos
  // ==========================================================
  async function fetchInvoices(filters, token) {
    try {
      let queryParams = [];

      if (filters.clientId) queryParams.push(`clientId=${filters.clientId}`);
      if (filters.tipo) queryParams.push(`tipo=${filters.tipo}`);

      const queryString = queryParams.length ? `?${queryParams.join("&")}` : "";
      const endpoint = `${API_URL}/invoices${queryString}`;

      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401) {
        localStorage.removeItem("authToken");
        window.location.href = "login.html";
        return [];
      }

      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error("Error al obtener facturas:", error);
      return [];
    }
  }

  // ==========================================================
  // 🔹 Actualiza las métricas principales del dashboard
  // ==========================================================
  function updateMetrics(invoices) {
    const totalIngresos = invoices
      .filter(f => f.tipo === "ingreso")
      .reduce((sum, f) => sum + parseFloat(f.importeTotal || 0), 0);

    const totalGastos = invoices
      .filter(f => f.tipo === "gasto")
      .reduce((sum, f) => sum + parseFloat(f.importeTotal || 0), 0);

    const balanceNeto = totalIngresos - totalGastos;
    const totalFacturas = invoices.length;

    metricCards[0].querySelector(".amount").textContent = `€${totalIngresos.toFixed(2)}`;
    metricCards[1].querySelector(".amount").textContent = `€${totalGastos.toFixed(2)}`;
    metricCards[2].querySelector(".amount").textContent = `€${balanceNeto.toFixed(2)}`;
    metricCards[3].querySelector(".amount").textContent = totalFacturas;
  }

  // ==========================================================
  // 🔹 Renderiza las facturas recientes en el bloque izquierdo
  // ==========================================================
  function renderRecentInvoices(invoices) {
    invoiceContainer.innerHTML = `
      <div class="block-title">
        <h2>Facturas recientes</h2>
        <a href="facturas.html">Ver todas →</a>
      </div>
    `;

    const recentInvoices = invoices
      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
      .slice(0, 3);

    recentInvoices.forEach(factura => {
      const signo = factura.tipo === "ingreso" ? "+" : "-";
      const colorClass = factura.tipo === "ingreso" ? "green" : "red";

      invoiceContainer.innerHTML += `
        <div class="invoice-card">
          <div>
            <strong>${factura.numeroFactura || "Sin número"}</strong>
            <p>${factura.proveedor || "Sin proveedor"}<br>
            <span class="date">${new Date(factura.fecha).toLocaleDateString()}</span></p>
          </div>
          <span class="${colorClass}">${signo}€${parseFloat(factura.importeTotal).toFixed(2)}</span>
        </div>
      `;
    });
  }

  // ==========================================================
  // 🔹 Renderiza el resumen mensual dinámico (bloque derecho)
  // ==========================================================
  function renderMonthlySummary(invoices) {
    monthlySummaryContainer.innerHTML = "";

    // Agrupar por mes
    const monthlyData = {};

    invoices.forEach(factura => {
      const fecha = new Date(factura.fecha);
      const mes = fecha.toLocaleString("es-ES", { month: "long" });
      const año = fecha.getFullYear();
      const key = `${mes} ${año}`;

      if (!monthlyData[key]) {
        monthlyData[key] = { ingresos: 0, gastos: 0 };
      }

      if (factura.tipo === "ingreso") {
        monthlyData[key].ingresos += parseFloat(factura.importeTotal || 0);
      } else if (factura.tipo === "gasto") {
        monthlyData[key].gastos += parseFloat(factura.importeTotal || 0);
      }
    });

    // Ordenar meses de más reciente a más antiguo
    const orderedMonths = Object.entries(monthlyData).sort((a, b) => {
      const [mesA, añoA] = a[0].split(" ");
      const [mesB, añoB] = b[0].split(" ");
      const dateA = new Date(`${mesA} 1, ${añoA}`);
      const dateB = new Date(`${mesB} 1, ${añoB}`);
      return dateB - dateA;
    });

    // Calcular el mayor ingreso para escalar las barras
    const maxIngreso = Math.max(...orderedMonths.map(([_, data]) => data.ingresos));

    orderedMonths.forEach(([mes, data]) => {
      const total = data.ingresos - data.gastos;
      const widthIngreso = maxIngreso ? (data.ingresos / maxIngreso) * 100 : 0;
      const widthGasto = maxIngreso ? (data.gastos / maxIngreso) * 100 : 0;

      monthlySummaryContainer.innerHTML += `
        <div class="month-box">
          <div class="month-header">
            <span class="month-icon">📅</span>
            <strong>${mes.charAt(0).toUpperCase() + mes.slice(1)}</strong>
            <span class="month-total">€${total.toFixed(2)}</span>
          </div>

          <div class="line-title">
            <span class="income-icon">↗ Ingresos</span>
          </div>
          <div class="bar-row">
            <span class="amount">€${data.ingresos.toFixed(2)}</span>
            <div class="bar-bg">
              <div class="bar-fill income" style="width: ${widthIngreso}%;"></div>
            </div>
          </div>

          <div class="line-title">
            <span class="expense-icon">↘ Gastos</span>
          </div>
          <div class="bar-row">
            <span class="amount">€${data.gastos.toFixed(2)}</span>
            <div class="bar-bg">
              <div class="bar-fill expense" style="width: ${widthGasto}%;"></div>
            </div>
          </div>
        </div>
      `;
    });
  }

  // ==========================================================
  // 🔹 (Opcional) para filtros dinámicos
  // ==========================================================
  function applyFilters(newFilters) {
    currentFilters = { ...currentFilters, ...newFilters };
    fetchInvoices(currentFilters, token).then(invoices => {
      updateMetrics(invoices);
      renderRecentInvoices(invoices);
      renderMonthlySummary(invoices);
    });
  }

  window.applyFilters = applyFilters;
});