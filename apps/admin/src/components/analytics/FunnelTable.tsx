"use client";

import { ChevronRight } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { type FunnelRow, percentText, share, spanText } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/**
 * HUNİ — panodaki tek huni çizimi (ana yol, onboarding, ilk ders). Çubuk = o adıma varanların payı;
 * koyu bölüm devam eden, soluk bölüm TAM BURADA KALAN. "Stopped here" sayısı o kişileri açar.
 */
export function FunnelTable({
  rows,
  total,
  worst,
  timeLabel,
  onStopped,
}: {
  rows: FunnelRow[];
  /** Yüzdelerin paydası */
  total: number;
  /** En çok kişinin kaldığı adım — yalnız o vurgulanır */
  worst: string | null;
  /** Verilirse süre sütunu çizilir */
  timeLabel?: string;
  onStopped: (row: FunnelRow) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-xl text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th className="w-48 pb-2 text-left font-medium">Step</th>
            <th className="pb-2 text-left font-medium">Reached</th>
            <th className="w-24 pb-2 text-right font-medium">People</th>
            {timeLabel && <th className="w-28 pb-2 text-right font-medium">{timeLabel}</th>}
            <th className="w-32 pb-2 text-right font-medium">Stopped here</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const reached = share(r.reached, total);
            const lost = share(r.stopped, r.reached);
            const isWorst = r.step === worst;
            return (
              <tr key={r.step} className="border-t border-border/60">
                <td className="py-2 pr-4 font-medium">{r.label}</td>
                <td className="py-2">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <div className="flex h-7 items-center gap-0.5" aria-label={`${r.label}: ${r.reached} of ${total}, ${r.stopped} stopped here`} />
                      }
                    >
                      <span
                        className={cn("h-3 bg-brand", r.stopped > 0 ? "rounded-l-[4px]" : "rounded-[4px]")}
                        style={{ width: `${(share(r.reached - r.stopped, total) ?? 0) * 100}%` }}
                      />
                      <span
                        className={cn("h-3 rounded-r-[4px] bg-brand/30", r.stopped === r.reached && "rounded-l-[4px]")}
                        style={{ width: `${(share(r.stopped, total) ?? 0) * 100}%` }}
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      {r.reached - r.stopped} went on · {r.stopped} stopped here
                    </TooltipContent>
                  </Tooltip>
                </td>
                <td className="py-2 text-right tabular-nums">
                  {r.reached} <span className="inline-block w-10 text-xs text-muted-foreground">{percentText(reached)}</span>
                </td>
                {timeLabel && <td className="py-2 text-right text-xs tabular-nums text-muted-foreground">{spanText(r.medianSec ?? null)}</td>}
                <td className="py-2 text-right">
                  {r.stopped === 0 ? (
                    <span className="pr-5 text-muted-foreground/60">—</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStopped(r)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md py-0.5 pl-1.5 tabular-nums hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                        isWorst && "font-semibold text-destructive",
                      )}
                      aria-label={`Show the ${r.stopped} people who stopped at ${r.label}`}
                    >
                      {r.stopped}
                      <span className={cn("w-10 text-xs font-normal", !isWorst && "text-muted-foreground")}>{percentText(lost)}</span>
                      <ChevronRight className="size-3.5 text-muted-foreground" />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
