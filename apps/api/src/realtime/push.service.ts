import { BadRequestException, Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import type { PushSubscriptionInput } from '@pirma/shared';
import webPush from 'web-push';
import { ENV, type Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';

interface PushPayload {
  title: string;
  body: string;
  url: string;
}

function supportedEndpoint(endpoint: string): boolean {
  const { protocol, hostname, port, username, password } = new URL(endpoint);
  return (
    protocol === 'https:' &&
    !port &&
    !username &&
    !password &&
    (hostname === 'fcm.googleapis.com' ||
      hostname === 'updates.push.services.mozilla.com' ||
      hostname === 'web.push.apple.com' ||
      hostname.endsWith('.push.apple.com') ||
      hostname.endsWith('.notify.windows.com'))
  );
}

@Injectable()
export class PushService implements OnModuleInit {
  private readonly logger = new Logger(PushService.name);
  private vapid!: { subject: string; publicKey: string; privateKey: string };

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit(): void {
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = this.env;
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
      this.logger.warn(
        'VAPID keys not set; using ephemeral keys (browser subscriptions reset on restart). Run "pnpm vapid".',
      );
      this.vapid = { subject: VAPID_SUBJECT, ...webPush.generateVAPIDKeys() };
    } else {
      this.vapid = {
        subject: VAPID_SUBJECT,
        publicKey: VAPID_PUBLIC_KEY,
        privateKey: VAPID_PRIVATE_KEY,
      };
    }
  }

  publicKey(): string {
    return this.vapid.publicKey;
  }

  async subscribe(userId: string, { endpoint, keys }: PushSubscriptionInput): Promise<void> {
    if (!supportedEndpoint(endpoint)) throw new BadRequestException('Unsupported push service');
    await this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { userId, endpoint, ...keys },
      update: { userId, ...keys },
    });
  }

  async unsubscribe(userId: string, endpoint: string): Promise<void> {
    await this.prisma.pushSubscription.deleteMany({ where: { endpoint, userId } });
  }

  async sendToUser(userId: string, payload: PushPayload): Promise<void> {
    try {
      const subscriptions = await this.prisma.pushSubscription.findMany({ where: { userId } });
      await Promise.all(
        subscriptions.map(async ({ id, endpoint, p256dh, auth }) => {
          if (!supportedEndpoint(endpoint)) return;
          try {
            await webPush.sendNotification(
              { endpoint, keys: { p256dh, auth } },
              JSON.stringify(payload),
              {
                vapidDetails: this.vapid,
                timeout: 5000,
                TTL: 3600,
              },
            );
          } catch (error) {
            if (error instanceof webPush.WebPushError && [404, 410].includes(error.statusCode)) {
              await this.prisma.pushSubscription.deleteMany({
                where: { id, userId, p256dh, auth },
              });
            } else {
              this.logger.warn('Web Push delivery failed');
            }
          }
        }),
      );
    } catch {
      this.logger.warn('Could not load or clean up Web Push subscriptions');
    }
  }
}
