import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  countLeaveDays,
  requiredApprovalLevels,
  toCentavos,
  type ExpenseCategory,
  type LeaveType,
} from '@pirma/shared';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../src/generated/prisma/client';
import { buildApprovalChain } from '../src/requests/approval-workflow';

const DAY = 86_400_000;
const PASSWORD = 'Pirma@2026';

type Role = 'EMPLOYEE' | 'APPROVER' | 'ADMIN';
const USERS: { email: string; name: string; role: Role; department: string; manager?: string }[] = [
  {
    email: 'maria.santos@pirma.ph',
    name: 'Maria Santos',
    role: 'ADMIN',
    department: 'People & Finance',
  },
  {
    email: 'ramon.villanueva@pirma.ph',
    name: 'Ramon Villanueva',
    role: 'ADMIN',
    department: 'Finance',
  },
  {
    email: 'juan.delacruz@pirma.ph',
    name: 'Juan Dela Cruz',
    role: 'APPROVER',
    department: 'Engineering',
    manager: 'maria.santos@pirma.ph',
  },
  {
    email: 'liza.garcia@pirma.ph',
    name: 'Liza Garcia',
    role: 'APPROVER',
    department: 'Operations',
    manager: 'maria.santos@pirma.ph',
  },
  {
    email: 'ana.reyes@pirma.ph',
    name: 'Ana Reyes',
    role: 'EMPLOYEE',
    department: 'Engineering',
    manager: 'juan.delacruz@pirma.ph',
  },
  {
    email: 'carlo.bautista@pirma.ph',
    name: 'Carlo Bautista',
    role: 'EMPLOYEE',
    department: 'Engineering',
    manager: 'juan.delacruz@pirma.ph',
  },
  {
    email: 'paolo.mendoza@pirma.ph',
    name: 'Paolo Mendoza',
    role: 'EMPLOYEE',
    department: 'Operations',
    manager: 'liza.garcia@pirma.ph',
  },
];

type Outcome = 'PENDING_L1' | 'PENDING_L2' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
type Seed = { who: string; ageDays: number; outcome: Outcome; reason: string; comment?: string } & (
  | { type: 'LEAVE'; leaveType: LeaveType; start: string; end: string }
  | { type: 'EXPENSE'; category: ExpenseCategory; amount: string }
);

// Literal and ordered oldest first, so request references (REQ-0001...) read chronologically.
const REQUESTS: Seed[] = [
  {
    who: 'ana.reyes',
    ageDays: 158,
    outcome: 'APPROVED',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2026-07-13',
    end: '2026-07-14',
    reason: 'Long weekend in Baguio',
  },
  {
    who: 'carlo.bautista',
    ageDays: 150,
    outcome: 'APPROVED',
    type: 'EXPENSE',
    category: 'TRAINING',
    amount: '8750.00',
    reason: 'AWS training voucher',
  },
  {
    who: 'paolo.mendoza',
    ageDays: 135,
    outcome: 'APPROVED',
    type: 'LEAVE',
    leaveType: 'SICK',
    start: '2026-08-03',
    end: '2026-08-03',
    reason: 'Fever and doctor visit',
  },
  {
    who: 'ana.reyes',
    ageDays: 120,
    outcome: 'APPROVED',
    type: 'EXPENSE',
    category: 'TRANSPORT',
    amount: '1250.00',
    reason: 'Grab rides to client site',
  },
  {
    who: 'carlo.bautista',
    ageDays: 105,
    outcome: 'APPROVED',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2026-09-07',
    end: '2026-09-11',
    reason: 'Family vacation in Palawan',
  },
  {
    who: 'paolo.mendoza',
    ageDays: 95,
    outcome: 'REJECTED',
    type: 'EXPENSE',
    category: 'SUPPLIES',
    amount: '4999.99',
    reason: 'Office supplies for the Cavite branch',
    comment: 'Please attach the official receipt and resubmit',
  },
  {
    who: 'ana.reyes',
    ageDays: 70,
    outcome: 'APPROVED',
    type: 'LEAVE',
    leaveType: 'EMERGENCY',
    start: '2026-10-05',
    end: '2026-10-06',
    reason: 'Water damage at home',
  },
  {
    who: 'carlo.bautista',
    ageDays: 60,
    outcome: 'APPROVED',
    type: 'EXPENSE',
    category: 'MEALS',
    amount: '3480.50',
    reason: 'Team lunch after the sprint demo',
  },
  {
    who: 'paolo.mendoza',
    ageDays: 52,
    outcome: 'REJECTED',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2026-10-26',
    end: '2026-10-30',
    reason: 'Trip to Siargao',
    comment: 'Peak season for operations, please pick another week',
  },
  {
    who: 'ana.reyes',
    ageDays: 45,
    outcome: 'APPROVED',
    type: 'EXPENSE',
    category: 'TRAINING',
    amount: '6200.00',
    reason: 'Scrum certification exam fee',
  },
  {
    who: 'carlo.bautista',
    ageDays: 36,
    outcome: 'APPROVED',
    type: 'LEAVE',
    leaveType: 'SICK',
    start: '2026-11-10',
    end: '2026-11-11',
    reason: 'Flu',
  },
  {
    who: 'paolo.mendoza',
    ageDays: 30,
    outcome: 'CANCELLED',
    type: 'EXPENSE',
    category: 'TRANSPORT',
    amount: '980.00',
    reason: 'Toll and parking for site visit',
  },
  {
    who: 'ana.reyes',
    ageDays: 25,
    outcome: 'REJECTED',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2026-11-23',
    end: '2026-11-27',
    reason: 'Rest week before the holidays',
    comment: 'Overlaps with the release freeze',
  },
  {
    who: 'carlo.bautista',
    ageDays: 20,
    outcome: 'APPROVED',
    type: 'EXPENSE',
    category: 'OTHER',
    amount: '2150.75',
    reason: 'Team building snacks',
  },
  {
    who: 'paolo.mendoza',
    ageDays: 15,
    outcome: 'APPROVED',
    type: 'LEAVE',
    leaveType: 'EMERGENCY',
    start: '2026-12-01',
    end: '2026-12-02',
    reason: 'Family emergency in Batangas',
  },
  {
    who: 'ana.reyes',
    ageDays: 12,
    outcome: 'APPROVED',
    type: 'EXPENSE',
    category: 'MEALS',
    amount: '1875.25',
    reason: 'Client dinner in Makati',
  },
  {
    who: 'carlo.bautista',
    ageDays: 9,
    outcome: 'PENDING_L1',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2026-12-24',
    end: '2026-12-26',
    reason: 'Noche Buena with family',
  },
  {
    who: 'paolo.mendoza',
    ageDays: 8,
    outcome: 'PENDING_L1',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2026-12-28',
    end: '2027-01-01',
    reason: 'Year-end break',
  },
  {
    who: 'ana.reyes',
    ageDays: 6,
    outcome: 'PENDING_L1',
    type: 'EXPENSE',
    category: 'SUPPLIES',
    amount: '2400.00',
    reason: 'Ergonomic keyboard and mouse',
  },
  {
    who: 'carlo.bautista',
    ageDays: 5,
    outcome: 'PENDING_L2',
    type: 'EXPENSE',
    category: 'TRAINING',
    amount: '12500.00',
    reason: 'Conference ticket, DevCon Manila',
  },
  {
    who: 'ana.reyes',
    ageDays: 4,
    outcome: 'PENDING_L1',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2026-12-30',
    end: '2026-12-30',
    reason: 'Rizal Day bridge',
  },
  {
    who: 'paolo.mendoza',
    ageDays: 3,
    outcome: 'PENDING_L1',
    type: 'EXPENSE',
    category: 'MEALS',
    amount: '560.00',
    reason: 'Overtime meals for the night shift',
  },
  {
    who: 'carlo.bautista',
    ageDays: 2,
    outcome: 'PENDING_L1',
    type: 'LEAVE',
    leaveType: 'SICK',
    start: '2026-12-17',
    end: '2026-12-17',
    reason: 'Dentist appointment',
  },
  {
    who: 'ana.reyes',
    ageDays: 1,
    outcome: 'CANCELLED',
    type: 'LEAVE',
    leaveType: 'VACATION',
    start: '2027-01-04',
    end: '2027-01-08',
    reason: 'Plans changed',
  },
];

const PAGES = [
  '/dashboard',
  '/requests',
  '/requests/new',
  '/approvals',
  '/notifications',
  '/analytics',
];

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required to seed');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

  try {
    if ((await prisma.user.count()) > 0) {
      console.log('Seed skipped: data already present');
      return;
    }

    const now = Date.now();
    const passwordHash = bcrypt.hashSync(PASSWORD, 10);
    const ids = new Map<string, string>();
    for (const [i, u] of USERS.entries()) {
      const created = await prisma.user.create({
        data: {
          email: u.email,
          name: u.name,
          role: u.role,
          department: u.department,
          passwordHash,
          managerId: u.manager ? ids.get(u.manager) : null,
          createdAt: new Date(now - (USERS.length - i) * 200 * DAY), // admins first, so "first admin" is stable
        },
      });
      ids.set(u.email, created.id);
    }
    const adminIds = USERS.filter((u) => u.role === 'ADMIN').map((u) => ids.get(u.email)!);
    const byId = new Map(
      [...ids].map(([email, id]) => [id, USERS.find((u) => u.email === email)!]),
    );

    let notificationCount = 0;
    for (const r of REQUESTS) {
      const requesterId = ids.get(`${r.who}@pirma.ph`)!;
      const requester = USERS.find((u) => u.email === `${r.who}@pirma.ph`)!;
      const createdAt = new Date(now - r.ageDays * DAY);
      const isLeave = r.type === 'LEAVE';
      const days = isLeave ? countLeaveDays(r.start, r.end) : null;
      const levels = isLeave
        ? requiredApprovalLevels({ type: 'LEAVE', days: days ?? 0 })
        : requiredApprovalLevels({ type: 'EXPENSE', amountCentavos: toCentavos(r.amount) });
      const chain = buildApprovalChain({
        requesterId,
        managerId: requester.manager ? ids.get(requester.manager)! : null,
        adminIds,
        levels,
      });

      const at = (level: number) => new Date(createdAt.getTime() + level * 6 * 3_600_000);
      const decided =
        r.outcome === 'APPROVED' || r.outcome === 'REJECTED' || r.outcome === 'CANCELLED';
      const steps = chain.map((s) => {
        let status: 'WAITING' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED' = s.status;
        let comment: string | null = null;
        let decidedAt: Date | null = null;
        if (r.outcome === 'APPROVED') [status, decidedAt] = ['APPROVED', at(s.level)];
        if (r.outcome === 'CANCELLED') status = 'SKIPPED';
        if (r.outcome === 'REJECTED') {
          status = s.level === 1 ? 'REJECTED' : 'SKIPPED';
          if (s.level === 1) [comment, decidedAt] = [r.comment ?? null, at(1)];
        }
        if (r.outcome === 'PENDING_L2') {
          if (s.level === 1) [status, decidedAt] = ['APPROVED', at(1)];
          else status = 'PENDING';
        }
        return { level: s.level, approverId: s.approverId, status, comment, decidedAt };
      });

      const status =
        r.outcome === 'PENDING_L1' || r.outcome === 'PENDING_L2' ? 'PENDING' : r.outcome;
      const request = await prisma.request.create({
        data: {
          type: r.type,
          status,
          reason: r.reason,
          requesterId,
          currentLevel: r.outcome === 'PENDING_L2' ? 2 : 1,
          createdAt,
          decidedAt: decided ? at(chain.length) : null,
          ...(r.type === 'LEAVE'
            ? {
                leaveType: r.leaveType,
                startDate: new Date(`${r.start}T00:00:00.000Z`),
                endDate: new Date(`${r.end}T00:00:00.000Z`),
                days,
              }
            : { expenseCategory: r.category, amount: r.amount }),
          steps: { create: steps },
        },
      });

      const read = r.ageDays > 14 ? new Date(createdAt.getTime() + DAY) : null;
      const notes: {
        userId: string;
        type: 'APPROVAL_NEEDED' | 'REQUEST_APPROVED' | 'REQUEST_REJECTED' | 'REQUEST_CANCELLED';
        title: string;
        body: string;
      }[] = [];
      const ref = `REQ-${String(request.reference).padStart(4, '0')}`;
      const pending = steps.find((s) => s.status === 'PENDING');
      if (pending) {
        notes.push({
          userId: pending.approverId,
          type: 'APPROVAL_NEEDED',
          title: 'Approval needed',
          body: `${requester.name} filed ${ref}: ${r.reason}`,
        });
      }
      if (r.outcome === 'APPROVED') {
        const last = byId.get(steps[steps.length - 1].approverId)!;
        notes.push({
          userId: requesterId,
          type: 'REQUEST_APPROVED',
          title: 'Request approved',
          body: `${last.name} approved ${ref}.`,
        });
      }
      if (r.outcome === 'REJECTED') {
        const first = byId.get(steps[0].approverId)!;
        notes.push({
          userId: requesterId,
          type: 'REQUEST_REJECTED',
          title: 'Request rejected',
          body: `${first.name} rejected ${ref}. Comment: "${r.comment}"`,
        });
      }
      if (r.outcome === 'CANCELLED') {
        notes.push({
          userId: steps[0].approverId,
          type: 'REQUEST_CANCELLED',
          title: 'Request cancelled',
          body: `${requester.name} cancelled ${ref}.`,
        });
      }
      for (const n of notes) {
        await prisma.notification.create({
          data: {
            ...n,
            requestId: request.id,
            createdAt: at(chain.length),
            readAt: n.type === 'APPROVAL_NEEDED' && !decided ? null : read,
          },
        });
        notificationCount++;
      }
    }

    // Deterministic page views over the last 30 days (no Math.random), respecting who can see which page.
    const views: { path: string; userId: string; createdAt: Date }[] = [];
    for (const [u, user] of USERS.entries()) {
      for (const [p, path] of PAGES.entries()) {
        if (path === '/approvals' && user.role === 'EMPLOYEE') continue;
        if (path === '/analytics' && user.role !== 'ADMIN') continue;
        for (let d = 0; d < 30; d++) {
          if ((d + u + p) % 3 === 0) continue;
          views.push({
            path,
            userId: ids.get(user.email)!,
            createdAt: new Date(now - d * DAY - (p + 1) * 3_600_000),
          });
        }
      }
    }
    await prisma.pageView.createMany({ data: views });

    console.log(
      `Seeded ${USERS.length} users, ${REQUESTS.length} requests, ${notificationCount} notifications, ${views.length} page views`,
    );
    console.log(`Demo password for every account: ${PASSWORD}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
