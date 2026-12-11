import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

// Знаходимо HTML-елемент, у який React виведе застосунок.
const rootElement = document.getElementById("root");

// Створюємо кореневий елемент React та запускаємо головний компонент.
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
