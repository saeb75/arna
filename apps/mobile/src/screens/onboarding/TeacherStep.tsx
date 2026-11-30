import { useEffect } from "react";
import { ScrollView, View } from "react-native";
import { CtaButton } from "../../components/ui/CtaButton";
import { Skeleton } from "../../components/ui/Skeleton";
import { TutorGrid } from "../../components/shared/TutorGrid";
import { OnboardingController } from "../../controllers/OnboardingController";
import { useDraftTutorName } from "../../hooks/useTutorName";
import { strings } from "../../i18n";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { useTutorsStore } from "../../stores/useTutorsStore";
import { QuestionShell, type ShellProps } from "./QuestionShell";

/**
 * Öğretmen seçimi (yüz + ses + ad) — açıklama DİLİ sorusundan (`TutorStep`) ayrı.
 * Varsayılan ön seçili; karta dokunmak seçer (ses örneği YOK — 30 Kas 2026, kullanıcı
 * kararı). Kendiliğinden ilerlemez — "{ad} ile devam et".
 */
export function TeacherStep({ shell }: { shell: ShellProps }) {
  const tutors = useTutorsStore((s) => s.tutors);
  const failed = useTutorsStore((s) => s.error !== null);
  const selected = useOnboardingStore((s) => s.tutorId);
  const name = useDraftTutorName();

  useEffect(() => {
    if (tutors?.length) OnboardingController.preselectTutor();
    // Liste boş ya da alınamadı → bu adım yok sayılır (sunucu varsayılanı kullanır)
    else if (tutors || failed) OnboardingController.next();
  }, [tutors, failed]);

  return (
    <QuestionShell
      {...shell}
      title={strings.onboarding.teacher.title}
      body={strings.onboarding.teacher.body}
      footer={
        <CtaButton
          label={strings.onboarding.teacher.cta(name)}
          disabled={!tutors?.length || !selected}
          onPress={() => OnboardingController.next()}
        />
      }
    >
      <ScrollView contentContainerClassName="px-6 pb-6">
        {tutors?.length ? (
          <TutorGrid
            tutors={tutors}
            selectedId={selected}
            onPick={(tutorId) => OnboardingController.answer({ tutorId })}
          />
        ) : (
          <View className="flex-row justify-between">
            <Skeleton className="aspect-[4/5] w-[48.5%] rounded-3xl" />
            <Skeleton className="aspect-[4/5] w-[48.5%] rounded-3xl" />
          </View>
        )}
      </ScrollView>
    </QuestionShell>
  );
}
