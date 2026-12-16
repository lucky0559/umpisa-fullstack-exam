import { Injectable, NotFoundException } from '@nestjs/common';
import type { NotificationDto, NotificationType, Paginated, PaginationQuery } from '@pirma/shared';
import { paginate, toSkipTake } from '../common/pagination';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  requestId: string;
}

export type CreatedNotification = NotificationDto & { userId: string };

interface NotificationRow {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  requestId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export function toNotificationDto(row: NotificationRow): NotificationDto {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    requestId: row.requestId,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** One `create` per input (not createMany) so the saved rows come back for live delivery. */
  async createInTx(
    tx: Prisma.TransactionClient,
    inputs: NotifyInput[],
  ): Promise<CreatedNotification[]> {
    const created: CreatedNotification[] = [];
    for (const data of inputs) {
      const row = await tx.notification.create({ data });
      created.push({ ...toNotificationDto(row), userId: row.userId });
    }
    return created;
  }

  async list(userId: string, q: PaginationQuery): Promise<Paginated<NotificationDto>> {
    const [rows, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(q),
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);
    return paginate(rows.map(toNotificationDto), total, q);
  }

  async unreadCount(userId: string): Promise<{ count: number }> {
    return { count: await this.prisma.notification.count({ where: { userId, readAt: null } }) };
  }

  async markRead(userId: string, id: string): Promise<NotificationDto> {
    const { count } = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() },
    });
    if (count === 0) throw new NotFoundException('Notification not found');
    return toNotificationDto(await this.prisma.notification.findUniqueOrThrow({ where: { id } }));
  }

  async markAllRead(userId: string): Promise<{ updated: number }> {
    const { count } = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updated: count };
  }
}
