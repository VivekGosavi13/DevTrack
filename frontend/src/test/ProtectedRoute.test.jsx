import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const authState = { user: null, loading: false };

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => authState,
}));

const { default: ProtectedRoute, PublicOnlyRoute } = await import('../routes/ProtectedRoute.jsx');

describe('Route protection', () => {
  it('redirects a signed out visitor to the login page', () => {
    authState.user = null;
    authState.loading = false;

    render(
      <MemoryRouter initialEntries={['/projects']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/projects" element={<div>Secret projects page</div>} />
          </Route>
          <Route path="/login" element={<div>Login screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login screen')).toBeInTheDocument();
    expect(screen.queryByText('Secret projects page')).not.toBeInTheDocument();
  });

  it('renders the protected page for a signed in user', () => {
    authState.user = { id: '1', name: 'Test', email: 'test@example.com' };
    authState.loading = false;

    render(
      <MemoryRouter initialEntries={['/projects']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/projects" element={<div>Secret projects page</div>} />
          </Route>
          <Route path="/login" element={<div>Login screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Secret projects page')).toBeInTheDocument();
  });

  it('shows a loading state while the session is being checked', () => {
    authState.user = null;
    authState.loading = true;

    render(
      <MemoryRouter initialEntries={['/projects']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/projects" element={<div>Secret projects page</div>} />
          </Route>
          <Route path="/login" element={<div>Login screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/loading your workspace/i)).toBeInTheDocument();
    expect(screen.queryByText('Login screen')).not.toBeInTheDocument();
  });

  it('keeps a signed in user away from the login page', () => {
    authState.user = { id: '1', name: 'Test', email: 'test@example.com' };
    authState.loading = false;

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<div>Login screen</div>} />
          </Route>
          <Route path="/" element={<div>Overview</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Overview')).toBeInTheDocument();
  });
});
