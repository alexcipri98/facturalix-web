document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("authToken");

  if (!token) {
    // Usuario NO autenticado → al login
    window.location.href = "login.html";
  }
});