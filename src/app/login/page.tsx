import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pitch-light font-black text-ink">T</div>
          <span className="text-lg font-semibold">Touchline</span>
        </div>
        <div>
          <h1 className="max-w-md text-4xl font-semibold leading-tight">One system for training and matchday preparation.</h1>
          <p className="mt-4 max-w-md text-slate-400">Replace WhatsApp chaos and scattered notes: squad availability, session planning, visual simulation and tactics, built around the coaching week.</p>
        </div>
        <p className="text-xs text-slate-500">Demo club: Liffey Rovers FC · Senior Men</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <LoginForm />
      </div>
    </div>
  );
}
