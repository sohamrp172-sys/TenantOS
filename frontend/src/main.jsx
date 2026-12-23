/**
 * main.jsx
 *
 * The entry point React renders into the <div id="root"> in index.html.
 *
 * TenantProvider wraps the entire app so that every component can access
 * the current tenant via useTenant() without prop drilling.
 *
 * Order of wrappers (outermost first):
 *   TenantProvider  → fetches tenant, provides context
 *     App           → reads context, renders correct page
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TenantProvider } from './context/TenantContext';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TenantProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </TenantProvider>
  </StrictMode>
);
