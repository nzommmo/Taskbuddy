export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-dvh gap-4 p-4 lg:grid-cols-2">
      {/* brand panel */}
      <section className="hidden flex-col justify-between rounded-3xl bg-ink p-10 text-cream lg:flex">
        <h1 className="text-2xl font-semibold tracking-tight">taskbuddy</h1>
        <div>
          <h2 className="text-5xl font-medium leading-tight tracking-tight">
            Everything you shipped,
            <br />
            in one place.
          </h2>
          <p className="mt-4 max-w-md text-cream/60">
            Log your work across every organization and project, record leave, and see your growth
            and outcomes at a glance.
          </p>
          <div className="mt-8 flex gap-3">
            <span className="chip bg-sun text-ink">Organizations</span>
            <span className="chip bg-sky text-ink">Projects</span>
            <span className="chip bg-blush text-ink">Outcomes</span>
          </div>
        </div>
        <p className="text-xs text-cream/40">Track work. Measure growth.</p>
      </section>

      {/* content */}
      <section className="grid place-items-center">
        <div className="w-full max-w-sm">
          <h2 className="text-4xl font-medium tracking-tight">{title}</h2>
          {subtitle && <p className="mb-6 mt-2 text-sm text-muted">{subtitle}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}