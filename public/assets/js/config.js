// assets/js/config.js

const ENV = "development"; // Cambiar a "production" en producción

const CONFIG = {
  development: {
    API_BASE_URL: "http://localhost:3001/api",
  },
  production: {
    API_BASE_URL: "https://api.facturalix.com/api",
  },
};

// Definir globalmente
export const API_URL = CONFIG[ENV].API_BASE_URL;