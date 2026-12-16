import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NotificationDto, Paginated, RequestDetail } from '@pirma/shared';
import cookieParser from 'cookie-parser';
import { execFileSync } from 'node:child_process';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/http-exception.filter';

const expense = {
  type: 'EXPENSE',
  expenseCategory: 'MEALS',
  amount: '6200.00',
  reason: 'Team training lunch',
};

let app: INestApplication;
let ana: string;
let juan: string;
let maria: string;

async function login(email: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: `${email}@pirma.ph`, password: 'Pirma@2026' })
    .expect(200);
  const cookies = response.headers['set-cookie'] as unknown as string[];
  return cookies[0].split(';', 1)[0];
}

async function file(cookie: string): Promise<RequestDetail> {
  const response = await request(app.getHttpServer())
    .post('/api/requests')
    .set('Cookie', cookie)
    .send(expense)
    .expect(201);
  return response.body as RequestDetail;
}

function approve(cookie: string, id: string) {
  return request(app.getHttpServer())
    .post(`/api/requests/${id}/decision`)
    .set('Cookie', cookie)
    .send({ action: 'APPROVE' });
}

beforeAll(async () => {
  const url = process.env.DATABASE_URL;
  if (!url || new URL(url).pathname !== '/pirma_test') {
    throw new Error('Set DATABASE_URL to a dedicated pirma_test database.');
  }
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], { stdio: 'inherit' });
  execFileSync('pnpm', ['db:seed'], { stdio: 'inherit' });
  app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.init();
  [ana, juan, maria] = await Promise.all([
    login('ana.reyes'),
    login('juan.delacruz'),
    login('maria.santos'),
  ]);
}, 45_000);

afterAll(async () => {
  await app?.close();
});

it('routes a ₱6,200 expense through both approval levels and notifies Ana twice', async () => {
  const { id } = await file(ana);
  const first = await approve(juan, id).expect(200);
  expect(first.body).toMatchObject({ status: 'PENDING', currentLevel: 2 });
  const final = await approve(maria, id).expect(200);
  expect(final.body).toMatchObject({ status: 'APPROVED' });
  const response = await request(app.getHttpServer())
    .get('/api/notifications')
    .set('Cookie', ana)
    .expect(200);
  const { items } = response.body as Paginated<NotificationDto>;
  expect(
    items
      .filter((notice) => notice.requestId === id)
      .map((notice) => notice.type)
      .sort(),
  ).toEqual(['REQUEST_ADVANCED', 'REQUEST_APPROVED']);
});

it('returns one success and one conflict for two concurrent decisions', async () => {
  const { id } = await file(ana);
  const results = await Promise.all([approve(juan, id), approve(juan, id)]);
  expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
});

it('keeps steps consistent when a cancellation and a decision arrive together', async () => {
  const { id } = await file(ana);
  const [cancellation, decision] = await Promise.all([
    request(app.getHttpServer()).post(`/api/requests/${id}/cancel`).set('Cookie', ana),
    approve(juan, id),
  ]);
  expect([200, 409]).toContain(cancellation.status);
  expect([200, 409]).toContain(decision.status);
  const detail = await request(app.getHttpServer())
    .get(`/api/requests/${id}`)
    .set('Cookie', ana)
    .expect(200);
  expect(detail.body).toMatchObject({
    status: cancellation.status === 200 ? 'CANCELLED' : 'PENDING',
    steps: [
      { status: decision.status === 200 ? 'APPROVED' : 'SKIPPED' },
      { status: cancellation.status === 200 ? 'SKIPPED' : 'PENDING' },
    ],
  });
});

it('blocks self-approval and prevents employees from viewing the approvals queue', async () => {
  const { id } = await file(juan);
  const response = await approve(juan, id).expect(403);
  expect(response.body).toMatchObject({ message: 'You cannot approve your own request' });
  await request(app.getHttpServer()).get('/api/approvals').set('Cookie', ana).expect(403);
});
