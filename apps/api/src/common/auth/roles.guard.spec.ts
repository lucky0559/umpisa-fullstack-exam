import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';

function ctx(handler: () => void, role: string): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'u', role } }) }),
  } as unknown as ExecutionContext;
}

class Sample {
  @Roles('APPROVER', 'ADMIN')
  restricted() {}
  open() {}
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  const s = new Sample();

  it('allows when no @Roles metadata', () => {
    expect(guard.canActivate(ctx(s.open, 'EMPLOYEE'))).toBe(true);
  });
  it('denies EMPLOYEE on @Roles("APPROVER","ADMIN")', () => {
    expect(guard.canActivate(ctx(s.restricted, 'EMPLOYEE'))).toBe(false);
  });
  it('allows ADMIN on @Roles("APPROVER","ADMIN")', () => {
    expect(guard.canActivate(ctx(s.restricted, 'ADMIN'))).toBe(true);
  });
});
