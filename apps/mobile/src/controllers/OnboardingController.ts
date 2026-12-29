import { curriculumResponseSchema, type Interest } from "@glotmate/contracts";
import { router } from "expo-router";
import { api, errorCode } from "../api";
import { deviceTimezone } from "../domain/language";
import { deviceNativeLanguage } from "../i18n/device";
import { isSelectableNativeLanguage } from "../domain/nativeLanguages";
import { HapticsService } from "../services/HapticsService";
import { useCurriculumStore } from "../stores/useCurriculumStore";
import { useMeStore } from "../stores/useMeStore";
import { useAuthStore } from "../stores/useAuthStore";
import { useOnboardingStore, type OnboardingStep } from "../stores/useOnboardingStore";
import { useTutorsStore } from "../stores/useTutorsStore";
import { AttributionController } from "./AttributionController";
import { JourneyController } from "./JourneyController";
import { MeController } from "./MeController";
import { AuthController, type SignInProvider } from "./AuthController";
import { PaywallController } from "./PaywallController";
import { NotificationController } from "./NotificationController";

/** Plan eylemi sürüyor (paywall/giriş açıkken ikinci dokunuş yeni zincir başlatmasın) */
let planRunning = false;

type Answers = Parameters<ReturnType<typeof useOnboardingStore.getState>["set"]>[0];

/**
 * Soru adımları — ilerleme çubuğu ve "n/7" bu sırayı sayar (meslek sorusu 30 Kas 2026'da kaldırıldı — kullanıcı kararı).
 * İlgi alanları öğretmen seçiminden ÖNCE (15 Ara 2026, kullanıcı kararı). Öğretmen seçimi ("teacher")
 * açıklama dilinden ("tutor") ÖNCE gelir: dil sorusu seçilen öğretmenin adıyla sorulur.
 * Öğretmen kaydı yoksa (GET /v1/tutors boş) adım hiç görünmez — eski davranış.
 *
 * AÇIKLAMA DİLİ ADIMI ("tutor") ŞİMDİLİK SORULMUYOR (16 Ara 2026, kullanıcı kararı): hoca her zaman
 * öğrencinin ana dilinde açıklar (`tutorLanguage: "native"`). Kod (`TutorStep`, Ayarlar'daki seçim)
 * yerinde; geri açmak için aşağıdaki satırı yorumdan çıkar ve `submit`'teki sabiti taslağa bağla.
 */
const ALL_QUESTION_STEPS: OnboardingStep[] = ["language", "name", "track", "level", "interests", "teacher", /* "tutor", */ "goal"];
const ORDER: OnboardingStep[] = ["welcome", "intro", ...ALL_QUESTION_STEPS, "building", "plan", "account"];

/** Taslaktaki ana dil — seçilmediyse telefondan gelen varsayılan */
export function draftNativeLanguage(): string {
  return useOnboardingStore.getState().nativeLanguage ?? deviceNativeLanguage();
}

/**
 * Adım bu kurulumda atlanıyor mu — öğretmen kaydı yoksa "teacher"; ana dil İngilizceyse açıklama dili
 * ("tutor"): "kendi dilimde" ile "sadece İngilizce" aynı şey olurdu (30 Kas 2026).
 */
function skipped(step: OnboardingStep | undefined, tutors: boolean): boolean {
  return (
    (step === "teacher" && !tutors) ||
    (step === "tutor" && draftNativeLanguage() === "en") ||
    // Apple/Google ile giriş yapmış kullanıcıya ad SORULMAZ (App Review 4.8, 9 Ara 2026):
    // ad sağlayıcıdan gelir (AuthController.rememberName), yoksa "Learner" — Profil'den değişir
    (step === "name" && !useAuthStore.getState().isAnonymous)
  );
}

/** Görünen soru adımları — `hasTutors`: seçilebilir öğretmen var mı (store'dan) */
export function questionSteps(hasTutors: boolean): OnboardingStep[] {
  return ALL_QUESTION_STEPS.filter((s) => !skipped(s, hasTutors));
}

/** Sorunun cevabı (ölçüm) — AD hiçbir zaman gönderilmez */
function answerOf(step: OnboardingStep): string | null {
  const o = useOnboardingStore.getState();
  switch (step) {
    case "language":
      return draftNativeLanguage();
    case "track":
      return o.track;
    case "level":
      return o.level;
    case "interests":
      return o.interests.join(",");
    case "teacher":
      return o.tutorId;
    case "goal":
      return o.dailyGoal ? String(o.dailyGoal) : null;
    default:
      return null;
  }
}

function hasTutors(): boolean {
  return (useTutorsStore.getState().tutors?.length ?? 0) > 0;
}

/**
 * İLK AÇILIŞ — tanıtım → 6–7 soru → plan hazırlanıyor (POST /v1/onboarding) →
 * plan → paywall → hesap → dersler (GlotCast deseni, 26 Kas 2026). Paywall planın üstünde
 * açılır; hesap (yalnız misafire) 15 Ara 2026'dan beri kendi SAYFASIDIR. İkisi de geçilebilir. Bildirim izni burada
 * sorulmaz: ders bitince ve her açılışta ön soruyla (NotificationController.maybeAsk).
 * LLM çağrısı YOK (katalog sabit).
 * Taslak cihazda kalıcı: uygulama kapanırsa kaldığı adımdan döner.
 */
export class OnboardingController {
  private static store() {
    return useOnboardingStore.getState();
  }

  static answer(p: Answers): void {
    this.store().set(p);
  }

  /** Ana dil seçimi — arayüz dili kökte buna göre değişir (`AppRoot` taslağı izler) */
  static chooseNativeLanguage(code: string): void {
    HapticsService.selection();
    this.store().set({ nativeLanguage: code });
  }

  static toggleInterest(key: Interest): void {
    const { interests } = this.store();
    if (interests.includes(key)) this.store().set({ interests: interests.filter((i) => i !== key) });
    else if (interests.length < 8) this.store().set({ interests: [...interests, key] });
  }

  /**
   * Kalıcı taslak "plan"/"hatırlatıcı" adımında kalmış ama profil YOK (oturum düşüp yeni
   * misafir açıldı): profil yazılmadan derslere geçilemez → kayıt adımına dön.
   */
  static repair(hasProfile: boolean): void {
    const { step } = this.store();
    // Açıklama dili adımı şimdilik listede yok (16 Ara 2026): taslak orada kalmışsa sonraki soruya geç
    if (step === "tutor") return this.store().set({ step: "goal", backwards: false });
    // Taslak bu kurulumda atlanan bir adımda kalmışsa bir sonraki soruya geç
    if (skipped(step, true)) return this.next();
    // Ana dil seçilmemiş (ya da artık seçilemeyen "en") ama sorular geçilmiş → telefonun dili seçilebilirse
    // o yazılır, değilse ana dil sorusuna dönülür
    const native = this.store().nativeLanguage;
    if (!isSelectableNativeLanguage(native) && ALL_QUESTION_STEPS.indexOf(step) > 0) {
      const device = deviceNativeLanguage();
      if (isSelectableNativeLanguage(device)) this.store().set({ nativeLanguage: device });
      else return this.store().set({ step: "language", backwards: true });
    }
    // Eski sürümün kalıcı taslağı kaldırılan meslek adımında kalmışsa bir sonraki soruya geç
    if ((step as string) === "occupation") return this.store().set({ step: "goal", backwards: false });
    if (!hasProfile && (step === "plan" || step === "account")) this.store().set({ step: "building", backwards: false });
  }

  static next(): void {
    const { step } = this.store();
    const answer = answerOf(step);
    if (answer) JourneyController.track("onboarding_answer", { step, value: answer });
    // Sıra TAM listeden yürür, öğretmen yoksa "teacher" atlanır — kalıcı taslak "teacher"da
    // kalmışken liste boş gelse bile indeks kaybolmaz
    let i = ORDER.indexOf(step) + 1;
    while (skipped(ORDER[i], hasTutors())) i++;
    const to = ORDER[i];
    if (to) this.store().set({ step: to, backwards: false });
  }

  static back(): void {
    const { step } = this.store();
    JourneyController.track("onboarding_back", { from: step });
    let i = ALL_QUESTION_STEPS.indexOf(step) - 1;
    while (i >= 0 && skipped(ALL_QUESTION_STEPS[i], hasTutors())) i--;
    if (i >= 0) this.store().set({ step: ALL_QUESTION_STEPS[i]!, backwards: true });
    else if (ALL_QUESTION_STEPS.includes(step)) this.store().set({ step: "intro", backwards: true });
  }

  /**
   * Öğretmen adımı açılınca: taslakta geçerli bir seçim yoksa sunucunun varsayılanı ön
   * seçilir (liste değişmiş, kayıtlı seçim artık yoksa da).
   */
  static preselectTutor(): void {
    const { tutors, defaultId } = useTutorsStore.getState();
    const current = this.store().tutorId;
    if (!tutors?.length) return;
    if (!current || !tutors.some((t) => t.id === current)) this.store().set({ tutorId: defaultId });
  }

  /**
   * POST /v1/onboarding — profil + seviye. "Plan hazırlanıyor" animasyonu
   * sürerken koşar. Dönüş: başarılı mı (adım "tekrar dene" gösterir).
   */
  static async submit(): Promise<boolean> {
    const o = this.store();
    if (!o.track || !o.level || !o.dailyGoal) return false;
    // "Her açılışta tanıtım" ile tekrar oynanan onboarding profili günceller (sunucu upsert);
    // ölçüm olayı yalnız İLK profilde gider
    const hadProfile = !!useMeStore.getState().me?.profile;
    try {
      const res = await api.post("/v1/onboarding", {
        displayName: o.displayName.trim() || "Learner",
        dailyGoalMinutes: o.dailyGoal,
        track: o.track,
        interests: o.interests.length ? o.interests : ["travel"],
        cefrLevel: o.level,
        nativeLanguage: draftNativeLanguage(),
        // Açıklama dili sorusu şimdilik yok (16 Ara 2026): hoca HER ZAMAN ana dilde açıklar —
        // eski taslakta kalmış "english" de gönderilmez. Soru geri gelince: o.tutorLanguage ?? "native"
        tutorLanguage: "native",
        // Sunucu yalnız aktif öğretmeni yazar, geçersizi sessizce yok sayar (varsayılana düşer)
        ...(o.tutorId ? { tutorId: o.tutorId } : {}),
        timezone: deviceTimezone(),
      });
      useCurriculumStore.getState().setCurriculum(curriculumResponseSchema.parse(res.data));
      await MeController.load();
      if (!o.submitted && !hadProfile) AttributionController.onboardingCompleted();
      this.store().set({ submitted: true });
      return true;
    } catch (err) {
      JourneyController.track("onboarding_failed", { code: errorCode(err) });
      return false;
    }
  }

  /**
   * Plan ekranının eylemi: paywall (Pro'da atlanır) → misafirse HESAP SAYFASI, değilse dersler.
   */
  static async afterPlan(): Promise<void> {
    if (planRunning) return;
    planRunning = true;
    try {
      await PaywallController.openUntilClosed("onboarding");
      if (useAuthStore.getState().isAnonymous) this.store().set({ step: "account", backwards: false });
      else this.finish();
    } finally {
      planRunning = false;
    }
  }

  /**
   * Hesap sayfasında Apple/Google: misafir kalıcı olursa (aynı kullanıcı, ilerleme yerinde) dersler
   * açılır. MEVCUT bir hesaba geçilirse açılış kapısı zaten yeniden koştu (AuthController.restart) —
   * burada bir şey yapılmaz; vazgeçmek/hata sayfada kalır.
   */
  static async signInFromAccount(provider: SignInProvider): Promise<void> {
    const result = await AuthController.signInWith(provider, { inSheet: false });
    if (result === "linked") this.finish();
  }

  /** Hesap sayfasında "Şimdi değil" — misafir olarak dersler */
  static skipAccount(): void {
    HapticsService.tap();
    JourneyController.track("account_skipped");
    this.finish();
  }

  static finish(): void {
    HapticsService.success();
    JourneyController.track("onboarding_done");
    JourneyController.onboardingEnded();
    // Hedef adımında seçilen hatırlatma saati — bildirim izni sonradan verilince bu saate kurulur
    const reminder = this.store().reminderTime;
    if (reminder) void NotificationController.setTime(reminder);
    router.replace("/lessons");
    // Taslak sayfa GİTTİKTEN sonra sıfırlanır: önce sıfırlansaydı ayrılan ekran
    // bir kare için tanıtımı (kendi StatusBar'ıyla) yeniden çizip donmuş kalıyordu.
    setTimeout(() => useOnboardingStore.getState().reset(), 600);
  }

  /** "Hesabım var" — mevcut hesaba giriş sheet'i */
  static haveAccount(): void {
    router.push({ pathname: "/auth/login", params: { reason: "returning" } });
  }
}
