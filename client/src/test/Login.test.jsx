import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import Login from '../pages/Login';

const { mockPost, mockGet } = vi.hoisted(() => ({
  mockPost: vi.fn(),
  mockGet: vi.fn(),
}));

vi.mock('../api/axios', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      post: mockPost,
      get: mockGet,
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    },
    refreshAccessToken: vi.fn().mockRejectedValue(new Error('No session')),
  };
});

function renderLogin() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <MemoryRouter initialEntries={['/login']}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<div>Dashboard View</div>} />
          </Routes>
        </AuthProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe('Login page', () => {
  beforeEach(() => {
    mockPost.mockReset();
    mockGet.mockReset();
  });

  test('shows validation messages when submitted empty or with invalid email', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'invalid-email');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/please provide a valid email address/i)).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  test('calls login API with email and password and navigates to /dashboard on success', async () => {
    const user = userEvent.setup();
    mockPost.mockResolvedValueOnce({
      data: {
        success: true,
        accessToken: 'mock-access-token',
        user: { _id: '1', name: 'Jane Doe', email: 'jane@example.com', role: 'freelancer' },
      },
    });

    renderLogin();

    await user.type(screen.getByLabelText(/email address/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/auth/login', {
        email: 'jane@example.com',
        password: 'Password123',
      });
    });

    expect(await screen.findByText('Dashboard View')).toBeInTheDocument();
  });

  test('displays backend error message when login fails', async () => {
    const user = userEvent.setup();
    mockPost.mockRejectedValueOnce({
      response: {
        status: 401,
        data: { message: 'Invalid email or password' },
      },
    });

    renderLogin();

    await user.type(screen.getByLabelText(/email address/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
