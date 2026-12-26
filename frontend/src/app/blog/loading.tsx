export default function BlogLoading() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <div className="h-8 w-32 rounded-full bg-[var(--surface-2)] shimmer" />
      <div className="mt-5 h-12 w-96 max-w-full rounded-[16px] bg-[var(--surface-2)] shimmer" />
      <div className="mt-10 h-12 w-full rounded-full bg-[var(--surface-2)] shimmer" />
      <div className="mt-6 h-72 w-full rounded-[32px] bg-[var(--surface-2)] shimmer" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="surface h-[340px] overflow-hidden rounded-[28px]">
            <div className="h-44 w-full bg-[var(--surface-2)] shimmer" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-24 rounded-full bg-[var(--surface-2)] shimmer" />
              <div className="h-6 w-3/4 rounded-full bg-[var(--surface-2)] shimmer" />
              <div className="h-4 w-full rounded-full bg-[var(--surface-2)] shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
