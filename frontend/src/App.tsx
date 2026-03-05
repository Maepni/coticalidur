import React from 'react';
import { QuotationPage } from './pages/QuotationPage';

export function App() {
  return (
    <div className="app-layout">
      <header className="app-header">
        <img src="/logo.png" alt="Calidur logo" className="app-header__logo-img" />
        <span className="app-header__logo">Calidur</span>
        <span className="app-header__tagline">Tecnología que construye contigo</span>
      </header>
      <QuotationPage />
    </div>
  );
}
