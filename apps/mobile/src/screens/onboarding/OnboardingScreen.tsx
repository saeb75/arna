import { useEffect } from "react";
import { BackHandler, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, SlideInRight, SlideOutLeft, useReducedMotion } from "react-native-reanimated";
import { LanguageStep } from "./LanguageStep";
import { OnboardingController, questionSteps } from "../../controllers/OnboardingController";
import { JourneyController } from "../../controllers/JourneyController";
import { TutorController } from "../../controllers/TutorController";
import { useAuthStore } from "../../stores/useAuthStore";
import { useMeStore } from "../../stores/useMeStore";
import { useOnboardingStore } from "../../stores/useOnboardingStore";
import { useTutorsStore } from "../../stores/useTutorsStore";
import { AccountStep } from "./AccountStep";
import { BuildingStep } from "./BuildingStep";
import { GoalStep } from "./GoalStep";
import { InterestsStep } from "./InterestsStep";
import { IntroPager } from "./IntroPager";
import { LevelStep } from "./LevelStep";
import { NameStep } from "./NameStep";
import { PlanStep } from "./PlanStep";
import { TeacherStep } from "./TeacherStep";
import { TrackStep } from "./TrackStep";
import { TutorStep } from "./TutorStep";
import { WelcomeScreen } from "./WelcomeScreen";

/**
 * İLK AÇILIŞ, baştan sona: açılış videosu (Kai + Lena) → tanıtım sayfaları ("Devam" ile) → sorular
 * (kayan sayfalar + ilerleme) → plan hazırlanıyor → plan → paywall → hesap sayfası (misafire)
 * → dersler. Adım store'da, cihazda kalıcı.
 */
export function OnboardingScreen() {
  const reduceMotion = useReducedMotion();
  const step = useOnboardingStore((s) => s.step);
  // Geri giderken kayma yerine yumuşak geçiş
  const backwards = useOnboardingStore((s) => s.backwards);
  // Öğretmen listesi tanıtım sürerken yüklenir — boş gelirse seçim adımı hiç görünmez
  const hasTutors = useTutorsStore((s) => (s.tutors?.length ?? 0) > 0);
  const hasProfile = useMeStore((s) => Boolean(s.me?.profile));
  useEffect(() => {
    void TutorController.load();
  }, []);
  // Giriş yapılınca ad adımı atlanır — taslak o adımdaysa repair bir sonrakine geçirir
  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  useEffect(() => {
    OnboardingController.repair(hasProfile);
  }, [hasProfile, isAnonymous]);
  // Tanıtımın üç sayfasını IntroPager bildirir
  useEffect(() => {
    if (step !== "intro") JourneyController.onboardingStep(step);
  }, [step]);
  // Android geri tuşu: sorularda bir önceki soru (aksi hâlde uygulamadan çıkar)
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!questionSteps(true).includes(step)) return false;
      OnboardingController.back();
      return true;
    });
    return () => sub.remove();
  }, [step]);

  if (step === "welcome" || step === "intro") {
    // Açılış videosu tanıtım sayfalarına çapraz sönerek geçer (koyu → kullanıcının teması)
    return (
      <View className="flex-1 bg-canvas">
        {step === "welcome" ? (
          <Animated.View key="welcome" exiting={FadeOut.duration(380)} className="absolute inset-0">
            <WelcomeScreen onDone={() => OnboardingController.next()} onHaveAccount={() => OnboardingController.haveAccount()} />
          </Animated.View>
        ) : (
          <Animated.View key="intro" entering={FadeIn.duration(420)} className="absolute inset-0">
            <IntroPager
              onDone={() => OnboardingController.next()}
              onHaveAccount={() => OnboardingController.haveAccount()}
            />
          </Animated.View>
        )}
      </View>
    );
  }

  // Liste yüklenmeden öğretmen adımına gelindiyse sayaç yine o adımı saysın
  const steps = questionSteps(hasTutors || step === "teacher");
  const q = steps.indexOf(step);
  const shell = {
    progress: q >= 0 ? (q + 1) / steps.length : 1,
    index: q + 1,
    total: steps.length,
    onBack: () => OnboardingController.back(),
  };
  const enterAnim =
    reduceMotion || backwards ? FadeIn.duration(260) : SlideInRight.duration(380).easing(Easing.out(Easing.cubic));
  const exitAnim =
    reduceMotion || backwards ? FadeOut.duration(180) : SlideOutLeft.duration(320).easing(Easing.in(Easing.cubic));

  return (
    <View className="flex-1 bg-canvas">
      <Animated.View key={step} entering={enterAnim} exiting={exitAnim} className="absolute inset-0">
        {step === "language" ? (
          <LanguageStep shell={shell} />
        ) : step === "name" ? (
          <NameStep shell={shell} />
        ) : step === "track" ? (
          <TrackStep shell={shell} />
        ) : step === "level" ? (
          <LevelStep shell={shell} />
        ) : step === "teacher" ? (
          <TeacherStep shell={shell} />
        ) : step === "tutor" ? (
          <TutorStep shell={shell} />
        ) : step === "interests" ? (
          <InterestsStep shell={shell} />
        ) : step === "goal" ? (
          <GoalStep shell={shell} />
        ) : step === "building" ? (
          <BuildingStep />
        ) : step === "account" ? (
          // Paywall'dan sonra, yalnız misafire: giriş SAYFASI (sheet değil)
          <AccountStep />
        ) : (
          // "plan" — eski sürümden kalıcı taslakta "notify" adımı kalmışsa da plan gösterilir
          <PlanStep />
        )}
      </Animated.View>
    </View>
  );
}
