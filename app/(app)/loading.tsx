export default function Loading() {
  return (
    <div className="animate-pulse space-y-3">
      <div className="bg-muted h-6 w-1/3 rounded" />
      <div className="bg-muted h-4 w-2/3 rounded" />
      <div className="bg-muted h-32 w-full rounded" />
    </div>
  )
}
