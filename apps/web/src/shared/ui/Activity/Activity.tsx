export function Activity({ label }: { label: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <span aria-hidden className="size-1.5 rounded-full bg-primary motion-safe:animate-bounce" />
      <span
        aria-hidden
        className="size-1.5 rounded-full bg-primary motion-safe:animate-bounce [animation-delay:120ms]"
      />
      <span
        aria-hidden
        className="size-1.5 rounded-full bg-primary motion-safe:animate-bounce [animation-delay:240ms]"
      />
      <span className="ml-1">{label}</span>
    </span>
  );
}
