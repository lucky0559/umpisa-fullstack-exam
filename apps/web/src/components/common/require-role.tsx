'use client';

import type { Role } from '@pirma/shared';
import type { ReactNode } from 'react';
import { useAuthStore } from '@/features/auth/auth-store';
import { ApiError } from '@/lib/api-client';
import { ErrorState } from './error-state';

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;
  if (!roles.includes(user.role)) {
    return <ErrorState error={new ApiError('Forbidden', 403)} />;
  }
  return <>{children}</>;
}
