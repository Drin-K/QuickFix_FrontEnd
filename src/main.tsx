import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { checkBackendConnection } from "./api/api";
import { AuthProvider } from "./contexts/AuthContext";
import "./styles/globals.css";
import "./styles/refinements.css";

void checkBackendConnection();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
