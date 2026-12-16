import { Injectable, type MessageEvent } from '@nestjs/common';
import { notificationHref } from '@pirma/shared';
import {
  filter,
  interval,
  map,
  merge,
  NEVER,
  Subject,
  takeUntil,
  timer,
  type Observable,
} from 'rxjs';
import type { CreatedNotification } from '../notifications/notifications.service';
import { PushService } from './push.service';

@Injectable()
export class RealtimeService {
  private readonly events = new Subject<CreatedNotification>();

  constructor(private readonly push: PushService) {}

  dispatch(rows: CreatedNotification[]): void {
    for (const row of rows) {
      this.events.next(row);
      void this.push.sendToUser(row.userId, {
        title: row.title,
        body: row.body,
        url: notificationHref(row),
      });
    }
  }

  stream(userId: string, expiresAt?: number): Observable<MessageEvent> {
    return merge(
      this.events.pipe(
        filter((row) => row.userId === userId),
        map(({ userId: _recipient, ...data }) => ({ data })),
      ),
      interval(25_000).pipe(map(() => ({ type: 'heartbeat', data: 'ping' }))),
    ).pipe(takeUntil(expiresAt ? timer(new Date(expiresAt * 1000)) : NEVER));
  }
}
