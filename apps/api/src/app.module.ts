import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AnalyticsModule } from './analytics/analytics.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './common/auth/jwt-auth.guard';
import { RolesGuard } from './common/auth/roles.guard';
import { ENV, loadEnv } from './config/env';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';
import { RequestsModule } from './requests/requests.module';

@Global()
@Module({
  imports: [
    PrismaModule,
    AuthModule,
    NotificationsModule,
    RequestsModule,
    DashboardModule,
    AnalyticsModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: ENV, useFactory: () => loadEnv() },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [ENV],
})
export class AppModule {}
