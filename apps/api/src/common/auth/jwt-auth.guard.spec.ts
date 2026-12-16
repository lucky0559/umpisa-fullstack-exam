import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Public } from './public.decorator';

class Sample {
  @Public()
  open() {}
  closed() {}
}

const ctx = (handler: () => void) =>
  ({ getHandler: () => handler, getClass: () => Sample }) as unknown as ExecutionContext;

describe('JwtAuthGuard', () => {
  const guard = new JwtAuthGuard(new Reflector());
  const s = new Sample();

  it('skips auth for @Public handlers', () => {
    expect(guard.canActivate(ctx(s.open))).toBe(true);
  });

  it('delegates to passport for protected handlers', () => {
    const spy = jest
      .spyOn(Object.getPrototypeOf(JwtAuthGuard.prototype), 'canActivate')
      .mockReturnValue(false);
    expect(guard.canActivate(ctx(s.closed))).toBe(false);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
