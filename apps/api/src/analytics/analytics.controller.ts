import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import {
  pageViewDaysSchema,
  pageViewSchema,
  type AnalyticsOverview,
  type PageViewStats,
} from '@pirma/shared';
import { ApiZodBody } from '../common/api-zod-body';
import { CurrentUser, type AuthUser } from '../common/auth/current-user.decorator';
import { Roles } from '../common/auth/roles.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  @Roles('ADMIN')
  overview(): Promise<AnalyticsOverview> {
    return this.analytics.overview();
  }

  @Post('page-views')
  @HttpCode(204)
  @ApiZodBody(pageViewSchema)
  recordPageView(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(pageViewSchema)) body: { path: string },
  ): Promise<void> {
    return this.analytics.recordPageView(user.id, body.path);
  }

  @Get('page-views')
  @Roles('ADMIN')
  pageViewStats(
    @Query('days', new ZodValidationPipe(pageViewDaysSchema)) days: 7 | 30,
  ): Promise<PageViewStats> {
    return this.analytics.pageViewStats(days);
  }
}
