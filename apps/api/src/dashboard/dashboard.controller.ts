import { Controller, Get } from '@nestjs/common';
import type { DashboardSummary } from '@pirma/shared';
import { CurrentUser, type AuthUser } from '../common/auth/current-user.decorator';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  summary(@CurrentUser() user: AuthUser): Promise<DashboardSummary> {
    return this.dashboard.summary(user);
  }
}
