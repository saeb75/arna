"use client";

import type { AnalyticsRetention } from "@glotmate/contracts";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { percentText, share } from "@/lib/analytics";

/** Zemin en fazla %55 vurgu rengi: üstteki sayı iki temada da okunur kalır */
const MAX_TINT = 55;

/** Isı hücresi: oran büyüdükçe koyulaşır; henüz yaşanmamış gün "—" */
export function RetentionCell({ cell }: { cell: AnalyticsRetention["overall"][number] }) {
  const ratio = share(cell.active, cell.eligible);
  if (ratio === null) return <td className="py-1.5 text-center text-muted-foreground/60">—</td>;
  return (
    <td className="p-0">
      <Tooltip>
        <TooltipTrigger
          render={
            <div
              className="rounded-[4px] py-1.5 text-center tabular-nums"
              // Oran ÇALIŞMA ZAMANI değeri. Karekök: düşük oranlar da birbirinden ayırt edilsin
              style={{ backgroundColor: `color-mix(in oklab, var(--brand) ${Math.sqrt(ratio) * MAX_TINT}%, var(--muted))` }}
            />
          }
        >
          {percentText(ratio)}
        </TooltipTrigger>
        <TooltipContent>
          Day {cell.day}: {cell.active} of {cell.eligible} came back
        </TooltipContent>
      </Tooltip>
    </td>
  );
}
