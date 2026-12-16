import { Controller, Get } from '@nestjs/common';
import { Public } from './common/auth/public.decorator';

@Controller('health')
export class AppController {
  @Public()
  @Get()
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
