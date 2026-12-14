import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { AuthContext } from '../hooks/useAuth';
import RoleRoute from '../components/layout/RoleRoute';

function renderRoleRoute(role) {
  return render(
    <AuthContext.Provider
      value={{
        isLoading: false,
        isAuthenticated: true,
        user: { _id: '1', name: 'Test User', role },
      }}
    >
      <MemoryRouter initialEntries={['/contracts/new']}>
        <Routes>
          <Route element={<RoleRoute allowedRoles={['freelancer']} />}>
            <Route path="/contracts/new" element={<div>Create Contract</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('RoleRoute', () => {
  test('blocks the wrong role with Not allowed page', () => {
    renderRoleRoute('client');
    expect(screen.getByText('Not allowed')).toBeInTheDocument();
    expect(screen.queryByText('Create Contract')).not.toBeInTheDocument();
  });

  test('renders route content for allowed role', () => {
    renderRoleRoute('freelancer');
    expect(screen.getByText('Create Contract')).toBeInTheDocument();
  });
});
