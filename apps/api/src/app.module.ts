import { Global, Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ENV, loadEnv } from './config/env';
import { PrismaModule } from './prisma/prisma.module';

@Global()
@Module({
  imports: [PrismaModule],
  controllers: [AppController],
  providers: [{ provide: ENV, useFactory: () => loadEnv() }],
  exports: [ENV],
})
export class AppModule {}
