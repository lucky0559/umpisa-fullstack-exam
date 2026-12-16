import { Inject, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Role } from '@pirma/shared';
import type { AuthUser } from '../common/auth/current-user.decorator';
import { ENV, type Env } from '../config/env';

export const AUTH_COOKIE = 'pirma_token';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject(ENV) env: Env) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => (req.cookies?.[AUTH_COOKIE] as string | undefined) ?? null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: env.JWT_SECRET,
    });
  }

  validate(payload: { sub: string; role: Role; name: string; exp: number }): AuthUser {
    return { id: payload.sub, role: payload.role, name: payload.name, exp: payload.exp };
  }
}
