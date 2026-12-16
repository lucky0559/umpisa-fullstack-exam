import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { ApprovalsController } from './approvals.controller';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';

@Module({
  imports: [NotificationsModule, RealtimeModule],
  controllers: [RequestsController, ApprovalsController],
  providers: [RequestsService],
  exports: [RequestsService],
})
export class RequestsModule {}
