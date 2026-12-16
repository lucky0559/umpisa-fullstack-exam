import { Module } from '@nestjs/common';
import { PushController } from './push.controller';
import { PushService } from './push.service';
import { RealtimeService } from './realtime.service';

@Module({
  controllers: [PushController],
  providers: [PushService, RealtimeService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
