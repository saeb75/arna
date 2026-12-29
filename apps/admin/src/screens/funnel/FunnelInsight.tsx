"use client";

import { TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type FunnelRow, MIN_FOR_INSIGHT, percentText, share } from "@/lib/analytics";

/** Sekmenin cevabı, tek cümle: en çok kişiyi nerede kaybediyoruz */
export function FunnelInsight({ worst, onShow }: { worst: FunnelRow | null; onShow: (row: FunnelRow) => void }) {
  if (!worst) {
    return (
      <p className="text-sm text-muted-foreground">Not enough people yet to point at a problem. A step needs at least {MIN_FOR_INSIGHT} people.</p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      <TrendingDown className="size-4 shrink-0 text-destructive" />
      <p>
        <span className="font-semibold">Biggest loss: {worst.label}.</span>{" "}
        <span className="text-muted-foreground">
          {worst.stopped} of the {worst.reached} people who got there went no further ({percentText(share(worst.stopped, worst.reached))}).
        </span>
      </p>
      <Button variant="outline" size="xs" onClick={() => onShow(worst)}>
        See who
      </Button>
    </div>
  );
}
