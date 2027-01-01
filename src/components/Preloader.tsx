export function Preloader({ label, inline = false }: { label: string; inline?: boolean }) {
  if (inline) return <p role="status" className="px-4 py-5 text-center text-sm text-neutral-700">{label}</p>;

  return <div role="status" className="fixed inset-0 z-100 grid content-center justify-items-center gap-2 bg-white px-4 text-center text-sm font-medium text-neutral-700">
    <span aria-hidden="true" className="grid justify-items-center gap-2">
      <img src="/brand/comfort-skin-logo.webp" alt="" width={36} height={36} className="size-9 object-contain" />
      <span className="flex gap-1">
        <span className="size-1.5 rounded-full bg-current motion-safe:animate-bounce" />
        <span className="size-1.5 rounded-full bg-current motion-safe:animate-bounce motion-safe:[animation-delay:120ms]" />
        <span className="size-1.5 rounded-full bg-current motion-safe:animate-bounce motion-safe:[animation-delay:240ms]" />
      </span>
    </span>
    <span>{label}</span>
  </div>;
}
