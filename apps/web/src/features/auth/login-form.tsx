'use client';

import { loginSchema } from '@pirma/shared';
import { useForm } from '@tanstack/react-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api-client';
import { useLogin } from './hooks';

const DEMO_PASSWORD = 'Pirma@2026';
const DEMO_ACCOUNTS = [
  { email: 'ana.reyes@pirma.ph', role: 'Employee' },
  { email: 'juan.delacruz@pirma.ph', role: 'Approver (level 1)' },
  { email: 'maria.santos@pirma.ph', role: 'Admin (level 2 + analytics)' },
];

export function LoginForm() {
  const login = useLogin();
  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: loginSchema },
    onSubmit: ({ value }) => {
      login.mutate(loginSchema.parse(value));
    },
  });

  const serverError =
    login.error instanceof ApiError
      ? login.error.message
      : login.error
        ? 'Something went wrong'
        : null;

  return (
    <div className="space-y-6">
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="email">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={field.state.value}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'email-error' : undefined}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {error && (
                  <p id="email-error" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
              </div>
            );
          }}
        </form.Field>
        <form.Field name="password">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={field.state.value}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'password-error' : undefined}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {error && (
                  <p id="password-error" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
              </div>
            );
          }}
        </form.Field>

        {serverError && (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {serverError}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={login.isPending}>
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="space-y-2 border-t pt-4">
        <p className="text-sm font-medium">Demo accounts</p>
        <p className="text-sm text-muted-foreground">
          Password for all: <code>{DEMO_PASSWORD}</code>
        </p>
        <ul className="space-y-1">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email}>
              <button
                type="button"
                className="flex min-h-11 w-full items-center justify-between rounded-md px-2 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                onClick={() => {
                  form.setFieldValue('email', a.email);
                  form.setFieldValue('password', DEMO_PASSWORD);
                }}
              >
                <span>{a.email}</span>
                <span className="text-muted-foreground">{a.role}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
