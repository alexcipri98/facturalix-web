import { apiFetch } from "./apiFetch.js";

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("authToken");
  const user = JSON.parse(localStorage.getItem("user"));
  const tableBody = document.getElementById("invoiceTableBody");
  const tabs = document.querySelectorAll(".tab");
  const searchInput = document.getElementById("searchInput");
  const uploadBtn = document.getElementById("uploadBtn");
  const fileInput = document.getElementById("fileInput");

  // Modal edición
  const editModal = document.getElementById("editModal");
  const editForm = document.getElementById("editForm");
  const cancelEdit = document.getElementById("cancelEdit");

  // Modal subida
  const uploadModal = document.getElementById("uploadModal");
  const confirmUpload = document.getElementById("confirmUpload");
  const cancelUpload = document.getElementById("cancelUpload");
  const uploadTipo = document.getElementById("uploadTipo");

  let selectedTipoFactura = "gasto";

  if (!token || !user) {
    window.location.href = "login.html";
    return;
  }

  let currentFilter = { tipo: "all", search: "" };
  let editingInvoiceId = null;

  fetchAndRenderInvoices();

  // =====================
  // EVENTOS
  // =====================

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      currentFilter.tipo = tab.dataset.type;
      fetchAndRenderInvoices();
    });
  });

  searchInput.addEventListener(
    "input",
    debounce(() => {
      currentFilter.search = searchInput.value.toLowerCase();
      fetchAndRenderInvoices();
    }, 400)
  );

  // Abrir modal de subida
  uploadBtn.addEventListener("click", () => {
    uploadModal.style.display = "flex";
  });

  // Confirmar tipo factura → abrir selector archivo
  confirmUpload.addEventListener("click", () => {
    selectedTipoFactura = uploadTipo.value;
    uploadModal.style.display = "none";
    fileInput.click();
  });

  cancelUpload.addEventListener("click", () => {
    uploadModal.style.display = "none";
  });

  fileInput.addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    await uploadInvoice(file);
    await fetchAndRenderInvoices();
    fileInput.value = "";
  });

  cancelEdit.addEventListener("click", () => {
    editModal.style.display = "none";
  });

  editForm.addEventListener("submit", async e => {
    e.preventDefault();
    await updateInvoice(editingInvoiceId);
  });

  // =====================
  // FUNCIONES
  // =====================

  async function fetchAndRenderInvoices() {
    tableBody.innerHTML = `<tr><td colspan="6">Cargando facturas...</td></tr>`;

    try {
      let query = "";
      if (currentFilter.tipo !== "all") {
        query = `?tipo=${currentFilter.tipo}`;
      }

      const res = await apiFetch(`/invoices${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      renderTable(res);
    } catch (err) {
      if (res.status === 401) {
        localStorage.clear();
        window.location.href = "login.html";
        return;
      }

      console.error("Error cargando facturas:", err);
      tableBody.innerHTML = `<tr><td colspan="6">Error cargando facturas</td></tr>`;
    }
  }

  function renderTable(invoices) {
    if (!invoices.length) {
      tableBody.innerHTML = `<tr><td colspan="6">No hay facturas</td></tr>`;
      return;
    }

    const filtered = invoices.filter(inv => {
      const s = currentFilter.search;
      return (
        inv.proveedor?.toLowerCase().includes(s) ||
        inv.numeroFactura?.toLowerCase().includes(s)
      );
    });

    tableBody.innerHTML = "";

    filtered.forEach(inv => {
      const fecha = inv.fecha
        ? new Date(inv.fecha).toLocaleDateString("es-ES")
        : "-";

      const signo = inv.tipo === "ingreso" ? "+" : "-";
      const color = inv.tipo === "ingreso" ? "green" : "red";

      tableBody.innerHTML += `
        <tr>
          <td>${inv.numeroFactura || "-"}</td>
          <td>${inv.proveedor || "-"}</td>
          <td>${fecha}</td>
          <td class="${color}">
            ${signo} ${parseFloat(inv.importeTotal || 0).toFixed(2)} €
          </td>
          <td>${inv.iva || "-"}</td>
          <td class="actions">
            <div class="icon-row">
              <span class="icon edit" data-id="${inv.id}" title="Editar">✏️</span>
              <span class="icon download" data-id="${inv.id}" title="Descargar">⬇️</span>
              <span class="icon delete" data-id="${inv.id}" title="Eliminar">🗑️</span>
            </div>
          </td>
        </tr>
      `;
    });

    document.querySelectorAll(".edit").forEach(btn =>
      btn.addEventListener("click", () => openEditModal(btn.dataset.id))
    );

    document.querySelectorAll(".delete").forEach(btn =>
      btn.addEventListener("click", async () => {
        if (confirm("¿Eliminar esta factura?")) {
          await deleteInvoice(btn.dataset.id);
          fetchAndRenderInvoices();
        }
      })
    );

    document.querySelectorAll(".download").forEach(btn =>
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        if (!id) return alert("Factura no válida.");

        try {
          const data = await apiFetch(`/invoices/${id}/download`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (data?.url) {
            window.open(data.url, "_blank");
          } else {
            alert("No se pudo obtener el enlace de descarga.");
          }

        } catch (err) {
          console.error("Error descargando factura:", err);

          if (err.status === 404) {
            alert("Factura no encontrada.");
          } else {
            alert("Error al descargar la factura.");
          }
        }
      })
    );
  }

  async function uploadInvoice(file) {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("clientEmail", user.email);
      formData.append("tipoFactura", selectedTipoFactura);

      const data = await apiFetch("/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      alert("Factura subida correctamente");

    } catch (err) {
      console.error("Error subiendo factura:", err);

      let backendError = null;

      try {
        backendError = JSON.parse(err.message);
      } catch (_) {}

      if (backendError?.error === "PLAN_LIMIT_REACHED") {
        alert(
          "Has alcanzado el límite de facturas del plan gratuito.\n" +
          "Actualiza tu suscripción para continuar."
        );
        return;
      }

      if (backendError?.error === "TRIAL_EXPIRED") {
        alert(
          "Tu periodo de prueba ha finalizado.\n" +
          "Actualiza tu plan para seguir usando el servicio."
        );
        return;
      }

      alert("No se pudo subir la factura.");
    }
  }

  async function openEditModal(id) {
    try {
      const inv = await apiFetch(`/invoices/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      editingInvoiceId = id;

      document.getElementById("editNumero").value = inv.numeroFactura || "";
      document.getElementById("editProveedor").value = inv.proveedor || "";
      document.getElementById("editImporte").value = inv.importeTotal || "";
      document.getElementById("editIVA").value = inv.iva || "";
      document.getElementById("editTipo").value = inv.tipo || "gasto";

      editModal.style.display = "flex";
    } catch (err) {
      alert("No se pudo editar la factura");
    }
  }

  async function updateInvoice(id) {
    const payload = {
      numeroFactura: document.getElementById("editNumero").value,
      proveedor: document.getElementById("editProveedor").value,
      importeTotal: document.getElementById("editImporte").value,
      iva: document.getElementById("editIVA").value,
      tipo: document.getElementById("editTipo").value,
    };

    try {
      await apiFetch(`/invoices/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      editModal.style.display = "none";
      fetchAndRenderInvoices();
    } catch {
      alert("Error actualizando factura");
    }
  }

  async function deleteInvoice(id) {
    try {
      await apiFetch(`/invoices/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      alert("No se pudo eliminar la factura");
    }
  }

  function debounce(fn, delay) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  }
});