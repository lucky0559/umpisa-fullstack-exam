import { Body, Controller, Get, HttpCode, Inject, Post, Res } from '@nestjs/common';
import { loginSchema, type LoginInput, type UserDto } from '@pirma/shared';
import type { Response } from 'express';
import { CurrentUser, type AuthUser } from '../common/auth/current-user.decorator';
import { Public } from '../common/auth/public.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ENV, type Env } from '../config/env';
import { AuthService } from './auth.service';
import { AUTH_COOKIE } from './jwt.strategy';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: UserDto }> {
    const user = await this.auth.validateCredentials(body.email, body.password);
    res.cookie(AUTH_COOKIE, this.auth.signToken(user), {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.env.COOKIE_SECURE,
      path: '/',
      maxAge: this.env.JWT_EXPIRES_HOURS * 3_600_000,
    });
    return { user };
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(AUTH_COOKIE, { path: '/' });
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): Promise<UserDto> {
    return this.auth.me(user.id);
  }
}
