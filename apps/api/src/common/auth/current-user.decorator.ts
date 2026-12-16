import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Role } from '@pirma/shared';

export interface AuthUser {
  id: string;
  role: Role;
  name: string;
  exp?: number;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
