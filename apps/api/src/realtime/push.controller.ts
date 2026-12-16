import { Body, Controller, Delete, Get, HttpCode, Post } from '@nestjs/common';
import {
  pushEndpointSchema,
  pushSubscriptionSchema,
  type PushSubscriptionInput,
} from '@pirma/shared';
import { ApiZodBody } from '../common/api-zod-body';
import { CurrentUser, type AuthUser } from '../common/auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PushService } from './push.service';

@Controller('push')
export class PushController {
  constructor(private readonly push: PushService) {}

  @Get('public-key')
  publicKey(): { publicKey: string } {
    return { publicKey: this.push.publicKey() };
  }

  @Post('subscriptions')
  @HttpCode(204)
  @ApiZodBody(pushSubscriptionSchema)
  subscribe(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(pushSubscriptionSchema)) body: PushSubscriptionInput,
  ): Promise<void> {
    return this.push.subscribe(user.id, body);
  }

  @Delete('subscriptions')
  @HttpCode(204)
  @ApiZodBody(pushEndpointSchema)
  unsubscribe(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(pushEndpointSchema)) body: { endpoint: string },
  ): Promise<void> {
    return this.push.unsubscribe(user.id, body.endpoint);
  }
}
