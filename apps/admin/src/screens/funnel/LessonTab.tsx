import type { AnalyticsFunnel } from "@glotmate/contracts";
import { EmptyState } from "@/components/shared/EmptyState";
import { LESSON_STEP_LABEL } from "@/lib/analytics";
import { FunnelSection } from "@/screens/funnel/FunnelSection";

export function LessonTab({ steps }: { steps: AnalyticsFunnel["firstLesson"] }) {
  const total = steps[0]?.reached ?? 0;
  if (total === 0) return <EmptyState title="Nobody has opened a lesson yet" hint="Try a longer range or fewer filters." />;
  return (
    <FunnelSection
      title="Inside the first lesson"
      hint="How far each person got in the first lesson they ever opened."
      group="lesson"
      rows={steps.map((s) => ({ ...s, label: LESSON_STEP_LABEL[s.step] }))}
      total={total}
    />
  );
}
