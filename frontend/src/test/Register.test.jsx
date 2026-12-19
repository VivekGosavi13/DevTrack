import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const registerMock = vi.fn();

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ register: registerMock, user: null, loading: false, login: vi.fn(), logout: vi.fn(), updateUser: vi.fn() }),
}));

const { default: Register } = await import('../pages/Register.jsx');

function setup() {
  render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>
  );
}

describe('Register page', () => {
  beforeEach(() => registerMock.mockReset());

  it('renders all four fields', () => {
    setup();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
  });

  it('rejects a short password', async () => {
    const user = userEvent.setup();
    setup();

    await user.type(screen.getByLabelText(/full name/i), 'Test Developer');
    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('rejects mismatched passwords', async () => {
    const user = userEvent.setup();
    setup();

    await user.type(screen.getByLabelText(/full name/i), 'Test Developer');
    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password124');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('submits when the form is valid', async () => {
    const user = userEvent.setup();
    registerMock.mockResolvedValue({ id: '1' });
    setup();

    await user.type(screen.getByLabelText(/full name/i), 'Test Developer');
    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() =>
      expect(registerMock).toHaveBeenCalledWith({
        name: 'Test Developer',
        email: 'test@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
      })
    );
  });
});
