import { render, screen } from '@testing-library/react';
import { act } from 'react';
import { useAuthStore } from '@/features/auth/auth-store';
import { RequireRole } from './require-role';

const user = (role: 'EMPLOYEE' | 'APPROVER' | 'ADMIN') => ({
  id: 'u1',
  email: 'a@pirma.ph',
  name: 'A',
  role,
  department: 'Eng',
});

describe('RequireRole', () => {
  it('shows "You don\'t have access" for EMPLOYEE on ADMIN content', () => {
    act(() => useAuthStore.getState().setUser(user('EMPLOYEE')));
    render(
      <RequireRole roles={['ADMIN']}>
        <p>Secret numbers</p>
      </RequireRole>,
    );
    expect(screen.getByText("You don't have access to this page")).toBeInTheDocument();
    expect(screen.queryByText('Secret numbers')).not.toBeInTheDocument();
  });

  it('renders children for an allowed role', () => {
    act(() => useAuthStore.getState().setUser(user('ADMIN')));
    render(
      <RequireRole roles={['ADMIN']}>
        <p>Secret numbers</p>
      </RequireRole>,
    );
    expect(screen.getByText('Secret numbers')).toBeInTheDocument();
  });
});
