// -----------------------------------------------------------------------------
// Consistent page title. Static (no data), so it's part of the instant shell.
// -----------------------------------------------------------------------------
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
    </header>
  )
}

/** Simple loading placeholder for <Suspense fallback>. */
export function CardSkeleton() {
  return (
    <div
      className="card h-32 animate-pulse motion-reduce:animate-none"
      aria-busy="true"
      aria-label="Loading"
    />
  )
}
