import { CircleAlert, CircleCheck } from "lucide-react";
import { describeEvent } from "@/lib/eventCopy";

/** Tek olay, tek satır: okunur cümle + ayrıntı. Renk yalnız iyi/kötü sonuçta ve hep simgeyle. */
export function EventLine({ name, props }: { name: string; props: Record<string, unknown> }) {
  const { title, detail, tone } = describeEvent(name, props);
  return (
    <span className="flex min-w-0 items-baseline gap-2">
      <span className="flex w-4 shrink-0 justify-center self-center" aria-hidden>
        {tone === "good" ? (
          <CircleCheck className="size-4 text-foreground" />
        ) : tone === "bad" ? (
          <CircleAlert className="size-4 text-destructive" />
        ) : (
          <span className="size-1.5 rounded-full bg-muted-foreground/40" />
        )}
      </span>
      <span className={tone === "neutral" ? undefined : "font-medium"}>{title}</span>
      {detail && <span className="min-w-0 truncate text-xs text-muted-foreground">{detail}</span>}
    </span>
  );
}
