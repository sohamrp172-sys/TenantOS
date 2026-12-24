/**
 * main.jsx  –  entry point
 *
 * TenantProvider wraps everything so branding is available immediately.
 * AuthProvider is inside App so it has access to the router.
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
