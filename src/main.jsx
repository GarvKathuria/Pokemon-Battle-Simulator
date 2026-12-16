import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(<App />);

// Hide the static loading screen once React has mounted
const loading = document.getElementById("loading");
if (loading) loading.style.display = "none";
