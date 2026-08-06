import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Dashboard from "./components/Dashboard";
import ProductDetail from "./components/ProductDetail";

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="app-header">
          <div className="brand">
            <span className="brand-mark">EchoChain</span>
            <span className="brand-sub">Circular Economy &amp; Secondary Market Lifecycle Analytics</span>
          </div>
          <nav>
            <Link to="/">Dashboard</Link>
          </nav>
        </header>
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/product/:sku" element={<ProductDetail />} />
          </Routes>
        </main>
        <footer className="app-footer">
          Lakehouse-style pipeline: Scraper (Bronze) → Fuzzy Match (Silver) → Circularity Score (Gold)
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
