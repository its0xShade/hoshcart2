export default function DashboardLoading() {
  return (
    <div className="space-y-5">
      <div className="h-32 w-full rounded-[30px] bg-[var(--surface-2)] shimmer" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-[24px] bg-[var(--surface-2)] shimmer" />
        ))}
      </div>
      <div className="h-64 w-full rounded-[28px] bg-[var(--surface-2)] shimmer" />
    </div>
  );
}
