export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <div className="h-8 w-28 rounded-full bg-[var(--surface-2)] shimmer" />
      <div className="mt-5 h-12 w-72 rounded-[16px] bg-[var(--surface-2)] shimmer" />
      <div className="mt-4 h-5 w-96 max-w-full rounded-full bg-[var(--surface-2)] shimmer" />
      <div className="mt-10 h-16 w-full rounded-[24px] bg-[var(--surface-2)] shimmer" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="surface h-[360px] overflow-hidden rounded-[28px]">
            <div className="h-40 w-full bg-[var(--surface-2)] shimmer" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-16 rounded-full bg-[var(--surface-2)] shimmer" />
              <div className="h-6 w-32 rounded-full bg-[var(--surface-2)] shimmer" />
              <div className="h-4 w-full rounded-full bg-[var(--surface-2)] shimmer" />
              <div className="mt-8 h-8 w-28 rounded-full bg-[var(--surface-2)] shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
