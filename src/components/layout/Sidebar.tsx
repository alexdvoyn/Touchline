"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

export function Sidebar({ allowed, clubName, teamName, userName, roleLabel, logoutAction }: {
  allowed: string[]; clubName: string; teamName: string; userName: string; roleLabel: string; logoutAction: () => Promise<void>;
}) {
  const path = usePathname();
  const items = NAV.filter((n) => allowed.includes(n.href));
  return (
    <aside className="flex w-full shrink-0 flex-col bg-ink text-slate-300 lg:sticky lg:top-0 lg:h-screen lg:w-64">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-pitch-light text-ink font-black">T</div>
        <div>
          <p className="text-sm font-semibold text-white">Touchline</p>
          <p className="text-[11px] text-slate-400">{clubName} · {teamName}</p>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible" aria-label="Main">
        {items.map((n) => {
          const active = path === n.href || path.startsWith(n.href + "/");
          return (
            <Link key={n.href} href={n.href} className={cn("flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors", active ? "bg-white/10 font-medium text-white" : "hover:bg-white/5 hover:text-white")}>
              <n.icon size={17} /> {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden border-t border-white/10 p-4 lg:block">
        <p className="text-sm font-medium text-white">{userName}</p>
        <p className="mb-3 text-xs text-slate-400">{roleLabel}</p>
        <form action={logoutAction}>
          <button className="text-xs text-slate-400 underline hover:text-white" type="submit">Sign out</button>
        </form>
      </div>
    </aside>
  );
}
