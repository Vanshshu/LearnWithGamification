export function ProgressBar({ value, tone = "primary" }: { value: number; tone?: "primary" | "accent" }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
      <div
        className={tone === "accent" ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-primary"}
        style={{ width: `${Math.min(100, Math.max(0, Math.round(value)))}%` }}
      />
    </div>
  );
}
