/**
 * useTenant.js
 *
 * A custom React hook that gives any component easy access to the
 * current tenant context.
 *
 * Without this hook, components would need to write:
 *   import { useContext } from 'react';
 *   import { TenantContext } from '../context/TenantContext';
 *   const { tenant, loading, error } = useContext(TenantContext);
 *
 * With this hook, they just write:
 *   import { useTenant } from '../hooks/useTenant';
 *   const { tenant, loading, error } = useTenant();
 *
 * It also throws a helpful error if you accidentally use it outside
 * of the TenantProvider.
 */

import { useContext } from 'react';
import { TenantContext } from '../context/TenantContext';

export const useTenant = () => {
  const context = useContext(TenantContext);

  if (context === undefined) {
    throw new Error(
      'useTenant must be used inside a <TenantProvider>. ' +
      'Make sure TenantProvider wraps your component tree in main.jsx.'
    );
  }

  return context;
};
