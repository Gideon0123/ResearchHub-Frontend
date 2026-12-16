export default function WorkspaceLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-5 p-8">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map(x => (
          <div key={x} className="h-32 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-2xl bg-white" />
    </div>
  );
}
