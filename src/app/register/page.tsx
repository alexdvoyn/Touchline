import { RegisterForm } from "./RegisterForm";

export default function RegisterPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pitch-light font-black text-ink">T</div>
          <span className="text-lg font-semibold">Touchline</span>
        </div>
        <div>
          <h1 className="max-w-md text-4xl font-semibold leading-tight">Set up your own club workspace.</h1>
          <p className="mt-4 max-w-md text-slate-400">Create a free account, add your squad and start planning training sessions, matchdays and player availability from one place.</p>
        </div>
        <p className="text-xs text-slate-500">Touchline creates your club, current season and first team so you can get straight into the software.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <RegisterForm />
      </div>
    </div>
  );
}
