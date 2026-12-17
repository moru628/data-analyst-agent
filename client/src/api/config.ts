const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!apiBaseUrl) {
  throw new Error("VITE_API_BASE_URL is not configured");
}

export const BASE_URL = apiBaseUrl.replace(/\/+$/, "");

console.log("Current mode:", import.meta.env.MODE);
console.log("API BASE_URL:", BASE_URL);