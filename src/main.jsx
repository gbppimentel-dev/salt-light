import App from "./App.jsx";
import "./index.css";
import { MotionConfig } from "framer-motion";
import React from "react";
import ReactDOM from "react-dom/client";

const savedTheme = localStorage.getItem("theme") || "light";
document.documentElement.classList.toggle("dark", savedTheme === "dark");

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </React.StrictMode>,
);
