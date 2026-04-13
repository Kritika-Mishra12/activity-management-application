import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { getApiBaseURL } from "./api/client.js";
import { AuthProvider } from "./context/AuthContext.jsx";
import App from "./App.jsx";
import "./index.css";

const rootEl = document.getElementById("root");
const root = ReactDOM.createRoot(rootEl);

if (import.meta.env.PROD && !getApiBaseURL()) {
  console.error(
    "[smart-tasks] VITE_API_URL was not set at build time. Rebuild the frontend with VITE_API_URL=<your backend origin> (no trailing slash), e.g. VITE_API_URL=https://api.example.com npm run build."
  );
}

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
