import type { UserJourney } from "@glotmate/contracts";
import { Check } from "lucide-react";
import { Panel } from "@/components/analytics/Panel";
import { ONBOARDING_LABEL, STAGE_LABEL } from "@/lib/analytics";
import { formatDateTime } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** Ana yolun beş basamağı + satın alma; varılan basamak dolu, varılmayan soluk */
export function JourneySteps({ journey }: { journey: UserJourney }) {
  const rows = [
    ...journey.stages.map((s) => ({ key: s.stage as string, label: STAGE_LABEL[s.stage], reached: s.reached, at: s.at })),
    { key: "purchased", label: "Bought Pro", reached: journey.purchasedAt !== null, at: journey.purchasedAt },
  ];
  const stuck = journey.onboardingStep && !journey.onboardingFinished ? ONBOARDING_LABEL[journey.onboardingStep] : null;
  return (
    <Panel title="How far they got" hint={stuck ? `Onboarding not finished. Furthest page: ${stuck}.` : undefined}>
      <ol className="flex flex-col gap-2.5 text-sm">
        {rows.map((r) => (
          <li key={r.key} className={cn("flex items-center gap-3", !r.reached && "text-muted-foreground/70")}>
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full",
                r.reached ? "bg-brand text-brand-foreground" : "border border-dashed border-border",
              )}
            >
              {r.reached && <Check className="size-3" />}
            </span>
            <span className="flex-1">{r.label}</span>
            <span className="text-xs tabular-nums text-muted-foreground">{r.at ? formatDateTime(r.at) : r.reached ? "" : "not yet"}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
