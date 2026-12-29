"use client";

import type { AnalyticsFunnel } from "@glotmate/contracts";
import { EmptyState } from "@/components/shared/EmptyState";
import { ONBOARDING_LABEL, percentText, share } from "@/lib/analytics";
import { AnswersPanel } from "@/screens/funnel/AnswersPanel";
import { FunnelSection } from "@/screens/funnel/FunnelSection";

export function OnboardingTab({ data }: { data: AnalyticsFunnel["onboarding"] }) {
  if (data.tracked === 0) {
    return <EmptyState title="No onboarding data yet" hint="Pages are recorded from the app update that added tracking. Earlier installs are only in the Journey tab." />;
  }
  return (
    <div className="flex flex-col gap-4">
      <FunnelSection
        title="Onboarding, page by page"
        hint={`${data.finished} of ${data.tracked} people finished (${percentText(share(data.finished, data.tracked))}). Pages skipped on purpose do not count as a loss.`}
        group="onboarding"
        // Açıklama dili sorusu şu an sorulmuyor: kimse orada kalmadıysa satırı gösterme
        rows={data.steps.filter((s) => s.step !== "tutor" || s.stopped > 0).map((s) => ({ ...s, label: ONBOARDING_LABEL[s.step] }))}
        total={data.tracked}
        timeLabel="Time on page"
      />
      <AnswersPanel answers={data.answers} />
    </div>
  );
}
