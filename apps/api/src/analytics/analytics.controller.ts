import { Controller, Get } from '@nestjs/common';
import type { AnalyticsOverview } from '@pirma/shared';
import { Roles } from '../common/auth/roles.decorator';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
@Roles('ADMIN')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  overview(): Promise<AnalyticsOverview> {
    return this.analytics.overview();
  }
}
