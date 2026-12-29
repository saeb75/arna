import type { AnalyticsFunnel } from "@glotmate/contracts";
import { Panel } from "@/components/analytics/Panel";
import { RatioBar } from "@/components/shared/RatioBar";
import { ONBOARDING_LABEL } from "@/lib/analytics";
import { languageName, TRACK_LABEL } from "@/lib/labels";

const ORDER = ["language", "track", "level", "interests", "teacher", "goal"] as const;
const SHOWN = 6;

function valueLabel(step: string, value: string): string {
  if (step === "language") return languageName(value);
  if (step === "track") return TRACK_LABEL[value] ?? value;
  if (step === "goal") return `${value} min a day`;
  return value.length <= 2 ? value : value.charAt(0).toUpperCase() + value.slice(1);
}

/** Sorulara verilen cevaplar — soru başına küçük liste, en çok seçilen üstte */
export function AnswersPanel({ answers }: { answers: AnalyticsFunnel["onboarding"]["answers"] }) {
  const groups = ORDER.map((step) => ({ step, rows: answers.filter((a) => a.step === step) })).filter((g) => g.rows.length > 0);
  if (groups.length === 0) return null;
  return (
    <Panel title="What they answered" hint="Bars compare the answers to one question. People can pick several interests.">
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map(({ step, rows }) => (
          <div key={step} className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium text-muted-foreground">{ONBOARDING_LABEL[step]}</h3>
            {rows.slice(0, SHOWN).map((r) => (
              <div key={r.value} className="flex items-center gap-3 text-xs">
                <span className="w-32 shrink-0 truncate">{valueLabel(step, r.value)}</span>
                <RatioBar ratio={r.users / rows[0]!.users} label={String(r.users)} className="flex-1" />
              </div>
            ))}
            {rows.length > SHOWN && <p className="text-xs text-muted-foreground">and {rows.length - SHOWN} more</p>}
          </div>
        ))}
      </div>
    </Panel>
  );
}
