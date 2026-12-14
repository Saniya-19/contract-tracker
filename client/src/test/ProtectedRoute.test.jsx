import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { AuthContext } from '../hooks/useAuth';
import ProtectedRoute from '../components/layout/ProtectedRoute';

function renderProtected(authValue) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Protected Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('ProtectedRoute', () => {
  test('shows spinner while session is loading', () => {
    renderProtected({ isLoading: true, isAuthenticated: false, user: null });
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  test('redirects to /login when logged out', () => {
    renderProtected({ isLoading: false, isAuthenticated: false, user: null });
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  test('renders protected content when authenticated', () => {
    renderProtected({
      isLoading: false,
      isAuthenticated: true,
      user: { _id: '1', name: 'Jane', role: 'freelancer' },
    });
    expect(screen.getByText('Protected Dashboard')).toBeInTheDocument();
  });
});
