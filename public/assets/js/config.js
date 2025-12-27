// assets/js/config.js

const ENV = "production";

const CONFIG = {
  development: {
    API_BASE_URL: "http://localhost:3001/api",
  },
  production: {
    API_BASE_URL: "https://api.facturalix.com/api",
  },
};

// Definir globalmente
window.API_URL = CONFIG[ENV].API_BASE_URL;