'use client';

import type { AnalyticsOverview } from '@pirma/shared';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type Monthly = AnalyticsOverview['monthly'];

const monthLabel = (m: string) =>
  new Intl.DateTimeFormat('en-PH', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(
    new Date(`${m}-01T00:00:00.000Z`),
  );

export function MonthlyChart({ data }: { data: Monthly }) {
  const rows = data.map((d) => ({ ...d, label: monthLabel(d.month) }));
  const summary = data
    .map((d) => `${monthLabel(d.month)}: ${d.submitted} submitted, ${d.approved} approved`)
    .join('. ');

  return (
    <figure>
      <div className="h-72 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickLine={false} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="submitted" name="Submitted" fill="#475569" radius={[4, 4, 0, 0]} />
            <Bar dataKey="approved" name="Approved" fill="#059669" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        Requests submitted and approved per month. {summary}
      </figcaption>
    </figure>
  );
}
