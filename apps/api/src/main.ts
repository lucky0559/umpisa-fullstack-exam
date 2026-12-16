import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/http-exception.filter';
import { ENV, type Env } from './config/env';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const env = app.get<Env>(ENV);

  app.use(cookieParser());
  app.enableCors({ origin: env.WEB_ORIGINS, credentials: true });
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new AllExceptionsFilter());

  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Pirma API')
      .setDescription('Approvals hub API')
      .setVersion('0.1.0')
      .addCookieAuth('pirma_token')
      .build(),
  );
  SwaggerModule.setup('api/docs', app, doc);

  await app.listen(env.PORT);
}

void bootstrap();
