/**
 * AuthContext.jsx
 *
 * React Context that manages the current logged-in user session
 * for TenantOS using static mock authentication.
 *
 * Provides:
 *   user            – Current user object ({ id, name, email, role }) or null
 *   isAuthenticated – Boolean indicating whether a user is signed in
 *   isLoading       – Boolean for session/login loading state
 *   login           – Authenticates against demo users and returns { success, user, error }
 *   logout          – Clears the current user session
 *   DEMO_USERS      – Exported list of demo accounts for UI hints/testing
 */

import { createContext, useContext, useState } from 'react';

export const DEMO_USERS = [
  {
    id: 'demo-super-admin',
    name: 'Soham Verma',
    email: 'superadmin@tenantos.com',
    password: 'password123',
    role: 'Super Admin',
  },
  {
    id: 'demo-tenant-admin',
    name: 'Alice Admin',
    email: 'alice@abc.com',
    password: 'password123',
    role: 'Tenant Admin',
  },
  {
    id: 'demo-manager',
    name: 'Mark Manager',
    email: 'mark@abc.com',
    password: 'password123',
    role: 'Manager',
  },
  {
    id: 'demo-member',
    name: 'Bob Member',
    email: 'bob@abc.com',
    password: 'password123',
    role: 'Member',
  },
  {
    id: 'demo-viewer',
    name: 'Carol Viewer',
    email: 'carol@abc.com',
    password: 'password123',
    role: 'Viewer',
  },
];

export const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const isAuthenticated = Boolean(user);

  /**
   * Static mock login.
   * Accepts (email, password) and checks against DEMO_USERS.
   */
  const login = (email, password) => {
    setIsLoading(true);

    const normalizedEmail = (email || '').trim().toLowerCase();
    const trimmedPassword = (password || '').trim();

    if (!normalizedEmail || !trimmedPassword) {
      setIsLoading(false);
      return {
        success: false,
        user: null,
        error: 'Please enter both email and password.',
      };
    }

    const matchedUser = DEMO_USERS.find(
      (account) =>
        account.email.toLowerCase() === normalizedEmail &&
        account.password === trimmedPassword
    );

    if (!matchedUser) {
      setIsLoading(false);
      return {
        success: false,
        user: null,
        error: 'Invalid email or password. Please try one of the demo accounts.',
      };
    }

    // Store user without exposing the password field
    const sessionUser = {
      id: matchedUser.id,
      name: matchedUser.name,
      email: matchedUser.email,
      role: matchedUser.role,
    };

    setUser(sessionUser);
    setIsLoading(false);

    return {
      success: true,
      user: sessionUser,
      error: null,
    };
  };

  /**
   * Clears the active user session.
   */
  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Reusable hook to access AuthContext from any component.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error(
      'useAuth must be used inside an <AuthProvider>. ' +
        'Make sure AuthProvider wraps your component tree in main.jsx.'
    );
  }

  return context;
};
