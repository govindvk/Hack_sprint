import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setBaseUrl } from "@workspace/api-client-react";

// Set API base URL for development
if (import.meta.env.MODE === 'development') {
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  setBaseUrl(apiBaseUrl);
}

createRoot(document.getElementById("root")!).render(<App />);
