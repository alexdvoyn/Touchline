import { logout } from "@/modules/auth/actions";
import { requireSession } from "@/modules/auth/session";

export default async function PlayerLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  return (
    <div className="mx-auto min-h-screen max-w-lg">
      <header className="flex items-center justify-between bg-ink px-4 py-4 text-white">
        <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-md bg-pitch-light font-black text-ink">T</div><span className="font-semibold">Touchline</span></div>
        <form action={logout} className="flex items-center gap-3 text-xs"><span className="text-slate-300">{s.name}</span><button className="underline" type="submit">Sign out</button></form>
      </header>
      <main className="space-y-5 p-4">{children}</main>
    </div>
  );
}
