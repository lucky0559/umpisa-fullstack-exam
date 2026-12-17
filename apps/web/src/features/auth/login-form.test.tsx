import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/lib/api-client';
import { LoginForm } from './login-form';
import * as authApi from './api';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('./api');

const login = authApi.login as jest.MockedFunction<typeof authApi.login>;

function renderForm() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LoginForm />
    </QueryClientProvider>,
  );
}

beforeEach(() => login.mockReset());

describe('LoginForm', () => {
  it('shows field errors for empty email and password and does not submit', async () => {
    renderForm();
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('submits trimmed, lower-cased credentials', async () => {
    login.mockResolvedValue({
      id: 'u1',
      email: 'ana.reyes@pirma.ph',
      name: 'Ana',
      role: 'EMPLOYEE',
      department: 'Eng',
    });
    renderForm();
    await userEvent.type(screen.getByLabelText('Email'), '  Ana.Reyes@pirma.ph ');
    await userEvent.type(screen.getByLabelText('Password'), 'Pirma@2026');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(login).toHaveBeenCalled());
    expect(login.mock.calls[0][0]).toEqual({ email: 'ana.reyes@pirma.ph', password: 'Pirma@2026' });
  });

  it('shows "Invalid email or password" from a 401 ApiError', async () => {
    login.mockRejectedValue(new ApiError('Invalid email or password', 401));
    renderForm();
    await userEvent.type(screen.getByLabelText('Email'), 'ana.reyes@pirma.ph');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('fills the form from a demo account button', async () => {
    renderForm();
    await userEvent.click(screen.getByRole('button', { name: /ana\.reyes@pirma\.ph/i }));
    expect(screen.getByLabelText('Email')).toHaveValue('ana.reyes@pirma.ph');
    expect(screen.getByLabelText('Password')).toHaveValue('Pirma@2026');
  });

  it('shows and hides the password without changing it or submitting the form', async () => {
    renderForm();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /ana\.reyes@pirma\.ph/i }));
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue('Pirma@2026');

    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(password).toHaveAttribute('type', 'password');
    expect(password).toHaveValue('Pirma@2026');
    expect(login).not.toHaveBeenCalled();
  });
});
