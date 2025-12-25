import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { ProductModeProvider } from "./contexts/ProductModeContext";
import { AppModeProvider } from "./contexts/AppModeContext";

createRoot(document.getElementById("root")!).render(
  <AppModeProvider>
    <ProductModeProvider>
      <App />
    </ProductModeProvider>
  </AppModeProvider>
);
