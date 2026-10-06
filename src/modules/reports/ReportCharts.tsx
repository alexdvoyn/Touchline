"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const frame = (children: React.ReactElement) => (
  <div style={{ width: "100%", height: 240 }}><ResponsiveContainer>{children}</ResponsiveContainer></div>
);

export function AttendanceChart({ data }: { data: { name: string; attended: number; total: number }[] }) {
  return frame(
    <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
      <Tooltip />
      <Legend />
      <Bar dataKey="attended" name="Attended" fill="#0f766e" radius={[4, 4, 0, 0]} />
      <Bar dataKey="total" name="Squad" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
    </BarChart>,
  );
}

export function TrendChart({ data }: { data: { name: string; yes: number; maybe: number; no: number; pending: number }[] }) {
  return frame(
    <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
      <YAxis unit="%" tick={{ fontSize: 12 }} />
      <Tooltip />
      <Legend />
      <Area type="monotone" dataKey="yes" name="Yes" stackId="1" stroke="#16a34a" fill="#86efac" />
      <Area type="monotone" dataKey="maybe" name="Maybe" stackId="1" stroke="#d97706" fill="#fcd34d" />
      <Area type="monotone" dataKey="no" name="No" stackId="1" stroke="#dc2626" fill="#fca5a5" />
      <Area type="monotone" dataKey="pending" name="No reply" stackId="1" stroke="#94a3b8" fill="#e2e8f0" />
    </AreaChart>,
  );
}
