import type { PlayerStatus, ResponseStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

const tone = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20",
  blue: "bg-blue-50 text-blue-700 ring-blue-600/20",
  purple: "bg-purple-50 text-purple-700 ring-purple-600/20",
} as const;

export function Badge({ children, color = "slate", className }: { children: React.ReactNode; color?: keyof typeof tone; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tone[color], className)}>{children}</span>;
}

export const STATUS_META: Record<PlayerStatus, { label: string; color: keyof typeof tone }> = {
  AVAILABLE: { label: "Available", color: "green" },
  UNAVAILABLE: { label: "Unavailable", color: "slate" },
  INJURED: { label: "Injured", color: "red" },
  SUSPENDED: { label: "Suspended", color: "purple" },
  DOUBTFUL: { label: "Doubtful", color: "amber" },
};

export function StatusBadge({ status }: { status: PlayerStatus }) {
  const m = STATUS_META[status];
  return <Badge color={m.color}>{m.label}</Badge>;
}

export const RESPONSE_META: Record<ResponseStatus, { label: string; color: keyof typeof tone }> = {
  YES: { label: "Yes", color: "green" },
  NO: { label: "No", color: "red" },
  MAYBE: { label: "Maybe", color: "amber" },
  PENDING: { label: "Pending", color: "slate" },
};

export function ResponseBadge({ status }: { status: ResponseStatus }) {
  const m = RESPONSE_META[status];
  return <Badge color={m.color}>{m.label}</Badge>;
}
