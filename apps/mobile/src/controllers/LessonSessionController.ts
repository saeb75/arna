import {
  classifyAck,
  decideAfterTutorReply,
  decideInWrapup,
  decideOnStudentInput,
  hasWordContent,
  isLastExchange,
  matchesAnswerSpec,
  normalizeUtterance,
  usedTargetPhrases,
  type LessonContentV7,
  type RichText,
  type SessionScript,
} from "@glotmate/contracts";
import { Alert } from "react-native";
import { router } from "expo-router";
import { api, errorCode } from "../api";
import { AttributionController } from "./AttributionController";
import { JourneyController } from "./JourneyController";
import { NotebookController } from "./NotebookController";
import { exampleTexts } from "../domain/richText";
import { tutorOfAvatarResponse } from "../domain/tutors";
import { strings } from "../i18n";
import { useMeStore } from "../stores/useMeStore";
import { VoiceService } from "../lib/voice";
import { LessonDrillController } from "./LessonDrillController";
import { LessonSync } from "./LessonSync";
import { NotificationController } from "./NotificationController";
import {
  useLessonSessionStore,
  type Awaiting,
  type LessonMessage,
  type LessonResume,
} from "../stores/useLessonSessionStore";

/**
 * DERS AKIŞ MAKİNESİ — web sayfasının (apps/web lesson page) mobil portu,
 * CLAUDE.md desenine dökülmüş hâli: tüm durum store'da, kararlar contracts'taki
 * saf fonksiyonlarda, ekran yalnız okur ve çağırır.
 *
 * KÖK KURALLAR (web'le birebir):
 *  · Karar girdileri YALNIZ: öğrenci sözü, sayaçlar, içerik alanları, yapısal
 *    yanıt alanları (isAttempt/beatDone/segmentDone/windowDone). Hoca cümlesinin METNİ asla.
 *  · Ders KENDİLİĞİNDEN bitmez — tek çıkış finish() (Dersi Bitir butonu).
 *  · Aktarım hatası deneme hakkı YEMEZ — sayaçlar geri alınır, öğrenciye SÖYLENİR.
 *  · MCQ cevabı buton: submitOption şık metnini normal akışa verir.
 */

/** Süren ders ziyareti — bitirilmeden çıkılırsa "yarıda bıraktı" (ölçüm; akış buna bakmaz) */
let visit: { lesson: string; at: number } | null = null;
const secondsSince = (at: number) => Math.round((Date.now() - at) / 1000);

type ViewBeat = LessonContentV7["lecture"]["beats"][number];

let msgSeq = 0;
const nextId = () => `m${++msgSeq}`;


const enRuns = (text: string): RichText => [{ lang: "en", text }];
const runsText = (runs: RichText | undefined | null): string =>
  (runs ?? []).map((r) => r.text).join(" ");

const OPTION_LETTERS = ["a", "b", "c", "d"];

/** Yeni hoca balonundan sonra girdinin kilitli kaldığı kısa aralık (web'le aynı) */
const INPUT_GRACE_MS = 500;
let graceTimer: ReturnType<typeof setTimeout> | null = null;


/**
 * YÜRÜYEN ADIM — o an çalan konuşma ya da iki söz arasındaki kısa bekleme ve onun
 * DEVAMI. `leadsToAwait`: devam doğrudan AYNI adımın cevap bekleme noktasına mı
 * varıyor (görevi okumak, "hazır mısın?") yoksa dersi ilerletiyor mu (anlatım,
 * geçiş, övgü)? Söz kesmede yol buna göre seçilir (bkz. interrupt).
 *
 * Jeton: devam TAM BİR KEZ çalışır — araya girme devamı alınca (hold) yolda kalan
 * kapanış jeton tutmadığı için no-op olur.
 */
interface Pending {
  token: number;
  onEnd: () => void;
  leadsToAwait: boolean;
  cancel?: () => void;
}
let current: Pending | null = null;
let pendingSeq = 0;
/** ARAYA GİRMEDE bekletilen devam: hocanın kısa cevabından sonra çağrılır */
let held: (() => void) | null = null;

/**
 * Devamda soru yeniden sorulurken (göster + seslendir) balon transkriptte ZATEN duruyor —
 * aynı söz son balonsa yenisi eklenmez, mevcut balon kullanılır (yoksa soru iki kez
 * görünüyordu). Yalnız devamın yeniden-soruşunda kurulur.
 */
let reuseLastTeacher = false;

/** Sunucu script'i tamamen düşerse akış durmasın diye son çare metinler (web'le aynı) */
const FALLBACK_PRACTICE_INTRO = enRuns("Now let's practise with a short role play.");
const FALLBACK_PRAISE = [enRuns("Exactly right!"), enRuns("Well done!"), enRuns("That's it!"), enRuns("Perfect!")];
const FALLBACK_INVITE = enRuns("Of course! What would you like to know?");
const FALLBACK_WRAPUP = enRuns("That's it for today's lesson. Is there anything you would like to ask me?");
const FALLBACK_FAREWELL = enRuns("Thanks for your effort today. See you in the next lesson!");

function spokenLine(beat: ViewBeat, script: SessionScript | null): RichText {
  const line = script?.beats[beat.id];
  if (line?.length) return line;
  if (beat.kind === "ask") {
    return enRuns(
      beat.purpose === "readiness"
        ? "Hi! Are you ready to start?"
        : "Is there anything you want to ask before we try some exercises?",
    );
  }
  if (beat.kind === "teach") return enRuns("Here is how it works.");
  return enRuns("Let's try a few questions.");
}

/** Alıştırmanın gösterilen VE seslendirilen hâli — şıklar dahil (web kuralı) */
function exerciseRuns(beat: Extract<ViewBeat, { kind: "exercise" }>): RichText {
  if (!beat.options?.length) return beat.runs;
  // Her şık kendi satırında (ekran) ve seste ayrı paragraf (şıklar arası durak)
  const optionRuns: RichText = beat.options.map((o, i) => ({
    lang: "en" as const,
    text: `\n${OPTION_LETTERS[i]!.toUpperCase()}) ${o}`,
  }));
  return [...beat.runs, ...optionRuns];
}

/** v7 cevap eşleştirme — web'deki matchesAnswer'ın portu (harf/numara/şık metni) */
function matchesAnswer(input: string, beat: Extract<ViewBeat, { kind: "exercise" }>): boolean {
  const said = normalizeUtterance(input);
  if (!said) return false;
  if (beat.answerSpec.kind === "choice") {
    const idx = beat.answerSpec.correctIndex;
    const letter = OPTION_LETTERS[idx];
    if (said === letter || said === String(idx + 1) || said === `${letter})`) return true;
    const correct = beat.options?.[idx];
    return !!correct && normalizeUtterance(correct) === said;
  }
  return matchesAnswerSpec(input, beat.answerSpec);
}

interface ChatResult {
  text: string;
  runs?: RichText;
  segmentDone: boolean;
  beatDone?: boolean;
  isAttempt?: boolean;
  windowDone?: boolean;
}


export class LessonSessionController {
  // --- yardımcılar -----------------------------------------------------------

  private static store() {
    return useLessonSessionStore.getState();
  }

  private static pushTeacher(runs: RichText, points?: RichText[]): string {
    if (reuseLastTeacher) {
      reuseLastTeacher = false;
      const last = this.store().messages.at(-1);
      if (last?.role === "teacher" && last.text.trim() === runsText(runs).trim()) return last.id;
    }
    const m: LessonMessage = { id: nextId(), role: "teacher", text: runsText(runs), runs, points };
    this.store().pushMessage(m);
    this.openExampleGlosses(m);
    // Yeni metin ekrana düştüğü an kısa bir kilit: kullanıcı okumaya fırsat
    // bulmadan yanlışlıkla sözü kesmesin. Kilit YALNIZCA bu aralıkta; sonrasında
    // söz kesme serbest (web'deki INPUT_GRACE_MS ile aynı).
    this.store().set({ grace: true });
    if (graceTimer) clearTimeout(graceTimer);
    graceTimer = setTimeout(() => this.store().set({ grace: false }), INPUT_GRACE_MS);
    return m.id;
  }

  /** Örnek cümle taşıyan hoca sözünde çeviriler VARSAYILAN AÇIK (yalnız gösterim — akış görmez) */
  private static openExampleGlosses(m: LessonMessage): void {
    const { sessionId } = this.store();
    const examples = exampleTexts([...(m.points?.flat() ?? []), ...(m.runs ?? [])]);
    if (sessionId && examples.length) void NotebookController.openExamples(sessionId, m.id, examples);
  }

  private static pushUser(text: string): string {
    const id = nextId();
    this.store().pushMessage({ id, role: "user", text });
    return id;
  }

  /** Ekrandaki son hoca sözü — araya girmede hocanın NE söylerken kesildiği */
  private static lastTeacherText(): string {
    const messages = this.store().messages;
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]!;
      if (m.role !== "teacher") continue;
      const text = m.text || (m.points ?? []).map(runsText).join(" ");
      if (text.trim()) return text.slice(0, 1500);
    }
    return "";
  }

  /**
   * Seslendir, bitince `onEnd`. `leadsToAwait`: `onEnd` doğrudan AYNI adımın cevap
   * bekleme noktasına mı varıyor — söz kesmede yol buna göre seçilir (interrupt).
   */
  private static speak(runs: RichText, onEnd: () => void, leadsToAwait = false): void {
    const { sessionId, fastForward, stopped } = this.store();
    if (stopped) return; // ekrandan çıkıldı: zincir burada ölür, onEnd ÇAĞRILMAZ
    // İLERİ SARMA: metin balonlara zaten düştü, TTS'e HİÇ gidilmez (bedava) ve
    // zincir aynı yoldan ilerler — yapı bozulmaz, yalnız ses yoktur.
    if (!sessionId || fastForward) {
      this.store().set({ speaking: false });
      onEnd();
      return;
    }
    const token = ++pendingSeq;
    current = { token, onEnd, leadsToAwait };
    this.store().set({ speaking: true });
    void VoiceService.speak(
      sessionId,
      runs,
      () => {
        // Araya girmede devam bekletildi (hold) — kapanış artık bize ait değil
        if (current?.token !== token) return;
        current = null;
        this.store().set({ speaking: false });
        onEnd();
      },
      () => LessonSync.notify(strings.notice.audioFailed),
    );
  }

  /**
   * İki söz arasındaki kısa bekleme — konuşma gibi YÜRÜYEN ADIM olarak kaydedilir ki
   * bu aralıkta alınan söz de devamı yakalayabilsin (eskiden çıplak setTimeout'tu:
   * aralıkta gelen söz ileri sarmayla bir sonraki görevin cevabı sanılıyordu).
   */
  private static later(ms: number, fn: () => void, leadsToAwait = false): void {
    const token = ++pendingSeq;
    const timer = setTimeout(() => {
      if (current?.token !== token) return;
      current = null;
      fn();
    }, ms);
    current = { token, onEnd: fn, leadsToAwait, cancel: () => clearTimeout(timer) };
  }

  /** Yürüyen adımı ve bekletilen devamı bırak (ekrandan çıkış, yeni ders) */
  private static dropPending(): void {
    current?.cancel?.();
    current = null;
    held = null;
  }

  /**
   * SÖZ KESME — hoca konuşurken (ya da iki söz arasındaki kısa beklemede) söz alındı.
   *
   *  · Devam AYNI adımın sorusuna varıyorsa (görev okunuyor, "hazır mısın?"):
   *    eski yol — ses kesilir, akış o bekleme noktasına sarılır, söz oraya teslim.
   *  · Devam dersi İLERLETİYORSA (anlatım, geçiş, övgü): ARAYA GİRME — ses durur,
   *    devam bekletilir, söz hocaya "araya girme" olarak gider, kısa cevaptan sonra
   *    ders KALDIĞI YERDEN sürer. Eskiden söz ileri sarmayla bir sonraki — öğrencinin
   *    henüz duymadığı — görevin cevabı sanılıyordu ("cevap veriyorum, hoca başka
   *    şey söylüyor").
   *
   * Uygulama/rol yapma fazlarında (practice/wrapup) tüm sözler bekleme noktasına
   * varır; araya girme yalnız lecture'da.
   */
  private static interrupt(text?: string): void {
    const c = current;
    if (c && !c.leadsToAwait && this.store().phase === "lecture") {
      this.hold();
      if (text) void this.interject(text);
      return;
    }
    this.bargeIn(text);
  }

  /** Yürüyen adımı DEVAMINI ÇALIŞTIRMADAN durdur; devam araya girme cevabından sonra çalışır. */
  private static hold(): void {
    const c = current;
    current = null;
    c?.cancel?.();
    VoiceService.stopPlayback(); // kapanışı abandon eder — onEnd yalnız bizim elimizde
    this.store().set({ speaking: false });
    if (c) held = c.onEnd;
  }

  private static resumeHeld(): void {
    const c = held;
    held = null;
    c?.();
  }

  /**
   * ARAYA GİRME turu: hoca öğrencinin sözüne bağlamıyla kısa cevap verir, sonra
   * bekletilen devam çalışır. Söz hiçbir görevin cevabı DEĞİLDİR, hak yakmaz.
   * Cevap da kesilirse aynı devam yeniden bekletilir (zincir kopmaz).
   */
  private static async interject(text: string): Promise<void> {
    const resume = held ?? (() => undefined);
    held = null;
    const s = this.store();
    const beat = s.lesson?.lecture.beats[s.beatIndex];
    const interruptedText = this.lastTeacherText();
    this.pushUser(text);
    const res = await this.chat(text, { phase: "lecture", beatId: beat?.id, interjection: true, interruptedText });
    if (this.store().stopped) return;
    if (!res) {
      LessonSync.notify(strings.notice.replyFailed);
      resume();
      return;
    }
    const replyRuns = res.runs?.length ? res.runs : enRuns(res.text);
    this.pushTeacher(replyRuns);
    this.speak(replyRuns, resume);
  }

  /**
   * İLERİ SARMA YOLU (devam aynı adımın sorusuna varıyorsa). Emma konuşurken öğrenci
   * mikrofona basar ya da yazdığını gönderirse: ses susar, akış cevabın beklendiği
   * ilk noktaya kadar SESSİZ ilerler (balonlar görünmeye devam eder), sonra girdi
   * oraya teslim edilir.
   *
   * SIRA KRİTİK: kuyruk `skipSpeaking`ten ÖNCE kurulur. `skipSpeaking` bekleyen
   * `onEnd`'i SENKRON çalıştırır; o zincir aynı karede `arrive()`a kadar koşabilir
   * ve sonra kurulan bir kuyruğu göremez — söz kaybolur, sonraki turda hayalet
   * olarak geri gelirdi.
   */
  private static bargeIn(text?: string): void {
    this.store().set({ fastForward: true, speaking: false, ...(text ? { pendingInput: text } : {}) });
    VoiceService.skipSpeaking();
  }

  /**
   * Akış bir bekleme noktasına vardı — `awaiting`in TEK yazarı.
   *
   * İleri sarma tam burada kapanır: girdiye bağlamak yanlıştı, çünkü öğrenci
   * mikrofona basıp hiç konuşmayabilir (STT boş döner, handleUserText hiç
   * çağrılmaz) ve dersin geri kalanı sessiz oynardı.
   */
  private static arrive(awaiting: Exclude<Awaiting, null>): void {
    this.store().set({ awaiting, fastForward: false });
    this.deliverPending();
  }

  /**
   * Kuyruktaki sözü teslim et. Mikrofon BASILIYKEN teslim edilmez: hocanın cevabı
   * kaydın içine konuşur ve STT onu öğrencinin sözü sanır — bırakışta releaseMic
   * devralır.
   */
  private static deliverPending(): void {
    const { awaiting, pendingInput, recording } = this.store();
    if (!awaiting || !pendingInput || recording) return;
    this.store().set({ pendingInput: null });
    void this.handleUserText(pendingInput);
  }

  private static async chat(
    text: string,
    ctx: {
      phase: string;
      beatId?: string;
      turnIndex?: number;
      attempt?: number;
      lastExchange?: boolean;
      exchanges?: number;
      interjection?: boolean;
      interruptedText?: string;
    },
  ): Promise<ChatResult | null> {
    const { sessionId } = this.store();
    if (!sessionId) return null;
    this.store().set({ busy: true });
    try {
      const res = await api.post(`/v1/sessions/${sessionId}/chat`, { text, ...ctx });
      return res.data as ChatResult;
    } catch (err) {
      JourneyController.track("lesson_error", { lesson: this.store().catalogLessonId, at: "reply", code: errorCode(err) });
      return null; // aktarım hatası — çağıran sayaçları geri alır ve öğrenciye söyler
    } finally {
      this.store().set({ busy: false });
    }
  }

  // --- yaşam döngüsü ----------------------------------------------------------

  /**
   * Ekran açılışı: yalnız İÇERİK ÖNİZLEMESİ + devam sorgusu. Oturum BURADA
   * AÇILMAZ (eskiden mount'ta açılıyordu — karta bakıp çıkmak bile oturum ve
   * session_count üretiyordu). Oturumu start() kurar, web'le aynı desen.
   */
  static async open(catalogLessonId: string): Promise<void> {
    const store = this.store();
    this.dropPending();
    LessonSync.clearNotice();
    store.reset();
    store.set({ catalogLessonId });
    JourneyController.track("lesson_opened", { lesson: catalogLessonId });
    await VoiceService.init();
    try {
      const [lessonRes, resumeRes, avatarRes] = await Promise.all([
        api.get(`/v1/lessons/${catalogLessonId}`),
        // Devam sorgusu düşerse ders yine açılır — sadece "Devam et" sunulmaz
        api.get(`/v1/lessons/${catalogLessonId}/resume`).catch(() => null),
        // Öğrencinin öğretmeni (yüz + ad) — düşerse /me'deki öğretmen, o da yoksa varsayılan avatar
        api.get(`/v1/avatar`).catch(() => null),
      ]);
      const { lesson } = lessonRes.data as { lesson: LessonContentV7 };
      const resume = (resumeRes?.data as { resume: LessonResume | null } | undefined)?.resume ?? null;
      const { avatarId, tutorName } = tutorOfAvatarResponse(avatarRes?.data, useMeStore.getState().me?.tutor);
      this.store().set({ lesson, resume, avatarId, tutorName });
    } catch (err) {
      JourneyController.track("lesson_error", { lesson: catalogLessonId, at: "open", code: errorCode(err) });
      this.store().set({ loadError: errorCode(err) });
    }
  }

  /** "Derse başla" / "Baştan başla" sonrası: oturumu kur, ilk beat'i konuştur. */
  static async start(): Promise<void> {
    const { started, catalogLessonId } = this.store();
    if (started || !catalogLessonId) return;
    this.store().set({ started: true, busy: true });
    try {
      const res = await api.post(`/v1/lessons/${catalogLessonId}/sessions`, {});
      const { sessionId, script, lesson } = res.data as {
        sessionId: string;
        script: SessionScript;
        lesson: LessonContentV7;
      };
      this.store().set({ sessionId, script, lesson, resume: null });
      this.entered(catalogLessonId, false);
      this.enterBeat();
    } catch (err) {
      JourneyController.track("lesson_error", { lesson: catalogLessonId, at: "start", code: errorCode(err) });
      this.store().set({ loadError: errorCode(err), started: false });
    } finally {
      this.store().set({ busy: false });
    }
  }

  private static entered(lesson: string, resumed: boolean): void {
    visit = { lesson, at: Date.now() };
    JourneyController.track("lesson_started", { lesson, resumed });
  }

  private static reached(phase: "drills" | "practice" | "wrapup"): void {
    JourneyController.track("lesson_phase", { lesson: this.store().catalogLessonId, phase });
  }

  /** "Baştan başla": açık oturumu TERK EDİLMİŞ kapat (ders tamamlanmaz), yenisini kur. */
  static async restart(): Promise<void> {
    const { resume } = this.store();
    if (resume) {
      await api
        .post(`/v1/sessions/${resume.sessionId}/end`, { outcome: "abandoned" })
        .catch(() => undefined); // openSession zaten eski açıkları kapatıyor — emniyet kemeri
      this.store().set({ resume: null });
    }
    await this.start();
  }

  /**
   * "Kaldığın yerden devam et" — AYNI oturum sürer (practice hitTurns ve LLM
   * bağlamı oturuma bağlı). Geçmiş balonlar transkriptten, pozisyon imleçten.
   */
  static resume(): void {
    const { resume, started } = this.store();
    if (!resume || started) return;
    const p = resume.position;

    const messages: LessonMessage[] = resume.transcript.map((t) => ({
      id: `t${t.id}`, // sunucu satır kimliği — taze m${seq} kimlikleriyle çakışmaz
      role: t.role === "user" ? "user" : "teacher",
      text: t.text,
      runs: t.runs ?? undefined,
    }));

    this.store().set({
      sessionId: resume.sessionId,
      script: resume.script,
      lesson: resume.lesson,
      // Öğretmen ders ortasında değiştiyse oturumun hocası (ses + ad sunucuda pinli) çizilir
      ...(resume.tutor ? { avatarId: resume.tutor.avatarId, tutorName: resume.tutor.name } : {}),
      resume: null,
      started: true,
      messages,
      phase: p.phase,
      beatIndex: p.beatIndex,
      practiceTurn: p.practiceTurn,
      praiseIndex: p.praiseIndex,
      drill: p.drill ?? null,
      // Devamda çiplerin tiki rol yapma transkriptinden yeniden kurulur
      practiceUsed: usedTargetPhrases(
        resume.lesson.practice.mustUse,
        resume.transcript.filter((t) => t.role === "user" && t.phase === "practice").map((t) => t.text),
      ),
    });

    const { catalogLessonId } = this.store();
    if (catalogLessonId) this.entered(catalogLessonId, true);
    for (const m of messages) if (m.role === "teacher") this.openExampleGlosses(m);

    if (p.phase === "lecture") {
      if (p.awaiting === null) {
        // say/teach ORTASINDA çıkılmış: içerik geçmiş balonlarda zaten duruyor —
        // aynı beat'i baştan çalmak her şeyi tekrarlatıyordu (canlı şikâyet,
        // 16 Eyl). Bir SONRAKİ beat'ten sür (son beat'se practice başlar).
        // Ödün: yarıda kesilen anlatımın sesi tekrarlanmaz, metin ekranda okunur.
        this.advance();
        return;
      }
      // Soru bekleyen beat (ask/exercise/open_response): soru yeniden sorulur
      // (göster + seslendir) — cevap verebilmek için duymak gerekir. Satır ilk
      // oynatımda log'landı — yeniden-soruş log'lanmaz. enterBeat sayaçları
      // sıfırladığı için beat-içi sayaçlar ondan SONRA geri yüklenir: "yanlış +
      // çık + devam + yanlış" üçüncü hak DOĞURMAZ.
      reuseLastTeacher = true;
      LessonSync.withoutLogging(() => this.enterBeat());
      reuseLastTeacher = false;
      this.store().set({ attempt: p.attempt, beatExchanges: p.beatExchanges, invites: p.invites });
      return;
    }

    // Practice/wrapup: intro/wrapup cümlesi geçmiş balonlarda zaten var —
    // tekrarlamadan sessizce girişi aç. (startPractice/startWrapup çağrılMAZ:
    // faz zaten kurulu, idempotens korumaları da zaten girişi engellerdi.)
    this.arrive(p.phase === "practice" ? "practice" : "wrapup");
  }

  /** Ekrandan çıkış: sesi sustur. Oturumu KAPATMAZ — bitiren yalnız finish(). */
  static leave(): void {
    if (visit) {
      const { phase, awaiting } = this.store();
      JourneyController.track("lesson_left", {
        lesson: visit.lesson,
        phase: awaiting === "drills" ? "drills" : phase,
        seconds: secondsSince(visit.at),
      });
      visit = null;
    }
    // `stopped`: ileri sarma ağ beklemediği için ekran kapandıktan sonra saniyeler
    // süren bir hayalet zincir bırakabilirdi (balon + transkript + imleç yazardı).
    this.store().set({ stopped: true, fastForward: false, pendingInput: null });
    this.dropPending();
    VoiceService.stopAll();
    NotebookController.resetSession();
  }

  /**
   * ✕ ÇIKIŞTIR, BİTİRME DEĞİL: ses susar, oturum AÇIK kalır (pozisyon zaten
   * sync'li) — sonraki girişte "Kaldığın yerden devam et" sunulur. Canlı hata:
   * ✕ finish()'e bağlıydı; her çıkış oturumu kapatıp dersi TAMAMLANDI
   * işaretliyordu, devam hiç tetiklenmiyordu.
   */
  static exit(): void {
    this.store().set({ stopped: true, fastForward: false, pendingInput: null });
    this.dropPending();
    VoiceService.stopAll();
    router.back();
  }

  /** ✕ önce onay sorar — yanlışlıkla dokunuş dersi kesmesin. Çıkış exit()'te. */
  static confirmExit(): void {
    Alert.alert(strings.lesson.exitTitle, strings.lesson.exitBody, [
      { text: strings.common.cancel, style: "cancel" },
      { text: strings.lesson.exitConfirm, style: "destructive", onPress: () => this.exit() },
    ]);
  }

  /** TEK BİTİRİCİ — wrapup'taki "Dersi Bitir" butonu (kök kural: ders kendiliğinden bitmez). */
  static async finish(): Promise<void> {
    const { sessionId, catalogLessonId } = this.store();
    if (visit) JourneyController.track("lesson_completed", { lesson: visit.lesson, seconds: secondsSince(visit.at) });
    visit = null;
    this.store().set({ phase: "done", awaiting: null, stopped: true, fastForward: false, pendingInput: null });
    this.dropPending();
    VoiceService.stopAll();
    if (sessionId) await api.post(`/v1/sessions/${sessionId}/end`, {}).catch(() => undefined);
    if (catalogLessonId) AttributionController.lessonCompleted(catalogLessonId);
    router.back();
    // Ders bitti: bildirim izni yoksa ön soru (ders ekranı kapandıktan sonra açılır)
    void NotificationController.maybeAsk("lesson");
  }

  // --- beat makinesi ----------------------------------------------------------

  /** Aktif beat'e giriş: hoca konuşur, gerekiyorsa cevap bekler (web'deki effect) */
  private static enterBeat(): void {
    const { lesson, script, beatIndex, phase } = this.store();
    if (!lesson || phase !== "lecture") return;
    const beat = lesson.lecture.beats[beatIndex];
    if (!beat) return;
    this.store().set({ attempt: 0, beatExchanges: 0, invites: 0, hint: null });

    switch (beat.kind) {
      case "say": {
        const line = spokenLine(beat, script);
        this.pushTeacher(line);
        LessonSync.logTurn("assistant", runsText(line), line);
        LessonSync.syncPosition(null);
        this.speak(line, () => this.later(300, () => this.advance()));
        break;
      }
      case "ask": {
        const line = spokenLine(beat, script);
        this.pushTeacher(line);
        LessonSync.logTurn("assistant", runsText(line), line);
        LessonSync.syncPosition("ask");
        this.speak(line, () => this.arrive("ask"), true);
        break;
      }
      case "teach": {
        const line = spokenLine(beat, script);
        const pointRuns = beat.points.map((p) => p.runs);
        this.pushTeacher(line);
        LessonSync.logTurn("assistant", runsText(line), line);
        LessonSync.syncPosition(null);
        this.speak(line, () => {
          this.pushTeacher([], pointRuns);
          LessonSync.logTurn("assistant", runsText(pointRuns.flat()), pointRuns.flat());
          // Maddeler tek konuşmada: parçalar dil etiketli, TTS doğru okur
          this.speak(pointRuns.flat(), () => this.later(400, () => this.advance()));
        });
        break;
      }
      case "exercise": {
        const asked = exerciseRuns(beat);
        this.store().set({ promptMessageId: this.pushTeacher(asked) });
        LessonSync.logTurn("assistant", runsText(asked), asked);
        LessonSync.syncPosition("exercise");
        this.speak(asked, () => this.arrive("exercise"), true);
        break;
      }
      case "open_response": {
        this.store().set({ promptMessageId: this.pushTeacher(beat.runs) });
        LessonSync.logTurn("assistant", runsText(beat.runs), beat.runs);
        LessonSync.syncPosition("open_response");
        this.speak(beat.runs, () => this.arrive("open_response"), true);
        break;
      }
      case "drills": {
        // OYUN BLOĞU: sohbet girişi kapanır, ekran oyun düzenine geçer; blok kendi
        // controller'ında yürür ve bitince afterDrills() ile buraya döner.
        this.store().set({ promptMessageId: null, pendingInput: null });
        this.arrive("drills");
        this.reached("drills");
        LessonDrillController.begin();
        break;
      }
    }
  }

  /** Oyun bloğu bitti (özet kartındaki "Rol yapmaya geç") — ders rol yapmayla sürer */
  static afterDrills(): void {
    LessonDrillController.close();
    this.store().set({ awaiting: null });
    this.later(300, () => this.advance());
  }

  // --- YALNIZ GELİŞTİRME: ekran düzenini denerken her seferinde baştan oynamamak için ---

  /** Yürüyen sesi/adımı ve açık oyun bloğunu bırak — atlamadan önce ortak temizlik */
  private static devHalt(): void {
    this.dropPending();
    VoiceService.stopPlayback(); // onEnd çağrılmaz: eski zincir atlanan yerden sürmesin
    LessonDrillController.close();
    this.store().set({ awaiting: null, speaking: false, fastForward: false, pendingInput: null, hint: null });
  }

  /** DEV: doğrudan dersin oyun bloğuna (eski formatlı derste blok yoksa bir şey yapmaz) */
  static devJumpToDrills(): void {
    const { lesson, sessionId } = this.store();
    if (!__DEV__ || !lesson || !sessionId) return;
    const index = lesson.lecture.beats.findIndex((b) => b.kind === "drills");
    if (index < 0) return;
    this.devHalt();
    this.store().set({ phase: "lecture", beatIndex: index });
    this.enterBeat();
  }

  /** DEV: doğrudan rol yapmaya (anlatım + oyun bloğu atlanır) */
  static devJumpToPractice(): void {
    const { lesson, sessionId } = this.store();
    if (!__DEV__ || !lesson || !sessionId) return;
    this.devHalt();
    // startPractice idempotent: zaten practice'teyse yeniden başlaması için fazı geri al
    this.store().set({ phase: "lecture", beatIndex: lesson.lecture.beats.length - 1 });
    this.startPractice();
  }

  private static advance(): void {
    const { lesson, beatIndex } = this.store();
    if (!lesson) return;
    const next = beatIndex + 1;
    if (next >= lesson.lecture.beats.length) {
      this.later(500, () => this.startPractice());
      return;
    }
    this.store().set({ beatIndex: next });
    this.enterBeat();
  }

  private static startPractice(): void {
    const { lesson, script, phase } = this.store();
    if (!lesson || phase === "practice") return; // idempotent
    this.store().set({ phase: "practice", practiceTurn: 0 });
    this.reached("practice");
    const intro = script?.practiceIntro?.length ? script.practiceIntro : FALLBACK_PRACTICE_INTRO;
    this.pushTeacher(intro);
    LessonSync.logTurn("assistant", runsText(intro), intro);
    LessonSync.syncPosition("practice");
    this.speak(
      intro,
      () => {
        // Rol yapma TAMAMEN İngilizce — sahnenin ilk repliği içerikten
        const opening = enRuns(lesson.practice.avatarOpening);
        this.pushTeacher(opening);
        LessonSync.logTurn("assistant", lesson.practice.avatarOpening, opening);
        this.speak(opening, () => this.arrive("practice"), true);
      },
      true,
    );
  }

  private static startWrapup(): void {
    const { script, phase } = this.store();
    if (phase === "wrapup" || phase === "done") return; // idempotent
    // Kapanış kendi sayaçlarıyla başlar (davet/veda tekrarı kapanışa özgü)
    this.store().set({ phase: "wrapup", invites: 0, farewells: 0 });
    this.reached("wrapup");
    const line = script?.wrapup?.length ? script.wrapup : FALLBACK_WRAPUP;
    this.pushTeacher(line);
    LessonSync.logTurn("assistant", runsText(line), line);
    LessonSync.syncPosition("wrapup");
    this.speak(line, () => this.arrive("wrapup"), true);
  }

  // --- kullanıcı girdisi --------------------------------------------------------

  /** MCQ butonu — şık METNİ normal akışa girer; yeni akış yolu YOK (web'le aynı) */
  static submitOption(option: string): void {
    void this.handleUserText(option);
  }

  static async handleUserText(text: string): Promise<void> {
    const s = this.store();
    const { lesson, script, awaiting, beatIndex } = s;
    if (!lesson || s.stopped) return;
    // Yalnız noktalama (",,", "?!") boş girdidir: balon yok, hak yemez, hocaya
    // gitmez, söz kesmez. Canlıda ",," judge'a gitti, hoca "Merhaba!" dedi.
    if (!hasWordContent(text)) return;
    // Oyun bloğunda serbest giriş YOK (rıhtım gizli) — kuyrukta kalmış söz de düşer
    if (awaiting === "drills") return;
    LessonSync.clearNotice();
    // Mikrofonla araya girilmişti (hold): söz, bekletilen devamı olan anda geldi
    if (held && !awaiting) return void this.interject(text);
    // SÖZ KESME: hoca hâlâ konuşuyor (`awaiting === null`) — bkz. interrupt
    if (!awaiting) return this.interrupt(text);
    // Bağlam balondan ÖNCE okunur: hocanın az önce söylediği (parça cevap hata sayılmasın)
    const said = this.lastTeacherText();
    const messageId = this.pushUser(text);
    // SERBEST KONUŞMA incelenir (rol yapma + kapanış): balonun yanına rozet düşer,
    // hatalar Defter'e yazılır. Akışa dokunmaz — bu sonucu hiçbir karar okumaz.
    // Anlatım/alıştırma cevapları incelenmez: onlar öğretilen yapıyla zaten ölçülüyor.
    if (s.sessionId && (awaiting === "practice" || awaiting === "wrapup")) {
      NotebookController.review(s.sessionId, messageId, text, said);
    }
    s.set({ hint: null });
    const beat = lesson.lecture.beats[beatIndex];
    const ack = (t: string) => classifyAck(t, lesson.ui.ack);

    // --- PRACTICE: turlar sunucuda ölçülür, segmentDone kapanışı başlatır -----
    if (awaiting === "practice") {
      // Hedef çipleri: söylenen kalıp anında işaretlenir (gösterim; ölçüm sunucuda)
      const hit = usedTargetPhrases(lesson.practice.mustUse, [text]);
      s.set({
        awaiting: null,
        ...(hit.length ? { practiceUsed: [...new Set([...s.practiceUsed, ...hit])] } : {}),
      });
      const turnIndex = s.practiceTurn;
      this.store().set({ practiceTurn: turnIndex + 1 });
      const res = await this.chat(text, { phase: "practice", turnIndex });
      if (this.store().stopped) return;
      if (!res) {
        this.store().set({ practiceTurn: turnIndex }); // hata tur yemez
        LessonSync.notify(strings.notice.replyFailed);
        this.arrive("practice");
        return;
      }
      const replyRuns = res.runs?.length ? res.runs : enRuns(res.text);
      this.pushTeacher(replyRuns);
      LessonSync.syncPosition("practice"); // tur ilerledi — imleç güncel (çift server'da)
      this.speak(
        replyRuns,
        () => {
          if (res.segmentDone) this.later(500, () => this.startWrapup(), true);
          else this.arrive("practice");
        },
        true,
      );
      return;
    }

    // --- WRAPUP: hiçbir dal dersi bitirmez — tek çıkış "Dersi Bitir" ----------
    if (awaiting === "wrapup") {
      // Aynı şablon cümlesi iki kez okunmaz: ikinci "tamam"/"evet" hocaya gider
      const decision = decideInWrapup(ack(text), { invites: s.invites, farewells: s.farewells });
      if (decision.kind === "farewell") {
        s.set({ awaiting: null, farewells: s.farewells + 1 });
        const bye = script?.farewell?.length ? script.farewell : FALLBACK_FAREWELL;
        this.pushTeacher(bye);
        // istemcide çözüldü — sunucuya hiç gitmedi; söz + cevap TEK istekte (sıra korunur)
        LessonSync.logTurns([{ role: "user", text }, { role: "assistant", text: runsText(bye), runs: bye }]);
        this.speak(bye, () => this.arrive("wrapup"), true);
        return;
      }
      if (decision.kind === "invite") {
        s.set({ awaiting: null, invites: s.invites + 1 });
        const invite = script?.inviteQuestion?.length ? script.inviteQuestion : FALLBACK_INVITE;
        this.pushTeacher(invite);
        LessonSync.logTurns([{ role: "user", text }, { role: "assistant", text: runsText(invite), runs: invite }]);
        this.speak(invite, () => this.arrive("wrapup"), true);
        return;
      }
      s.set({ awaiting: null });
      const res = await this.chat(text, { phase: "wrapup" });
      if (this.store().stopped) return;
      if (!res) {
        LessonSync.notify(strings.notice.replyFailed);
        return this.arrive("wrapup");
      }
      const replyRuns = res.runs?.length ? res.runs : enRuns(res.text);
      this.pushTeacher(replyRuns);
      this.speak(replyRuns, () => this.arrive("wrapup"), true);
      return;
    }

    if (!beat) return;

    // --- LECTURE: karar saf makineden (kök kural: hoca metni girdi DEĞİL) -----
    const before = decideOnStudentInput(beat, {
      ack: ack(text),
      exchanges: s.beatExchanges,
      invites: s.invites,
      attempt: s.attempt,
      answerMatched: beat.kind === "exercise" ? matchesAnswer(text, beat) : false,
    });

    if (before.kind === "advance") {
      s.set({ awaiting: null });
      LessonSync.logTurn("user", text); // ack istemcide çözüldü — transkriptte de dursun
      this.later(250, () => this.advance());
      return;
    }

    if (before.kind === "invite") {
      // Davet LLM'e gitmez, soru bütçesinden yemez — ayrı sayaç (web'le aynı)
      this.store().set({ invites: s.invites + 1, awaiting: null });
      const invite = script?.inviteQuestion?.length ? script.inviteQuestion : FALLBACK_INVITE;
      this.pushTeacher(invite);
      LessonSync.logTurns([{ role: "user", text }, { role: "assistant", text: runsText(invite), runs: invite }]);
      LessonSync.syncPosition("ask");
      this.speak(invite, () => this.arrive("ask"), true);
      return;
    }

    if (before.kind === "praise") {
      s.set({ awaiting: null });
      const pool = script?.praise?.length ? script.praise : FALLBACK_PRAISE;
      const praise = pool[s.praiseIndex % pool.length]!;
      this.store().set({ praiseIndex: s.praiseIndex + 1 });
      this.pushTeacher(praise);
      // Birebir doğru cevap sunucuya HİÇ gitmiyor — transkriptteki tek izi bu (sıralı, tek istek)
      LessonSync.logTurns([{ role: "user", text }, { role: "assistant", text: runsText(praise), runs: praise }]);
      this.speak(praise, () => this.later(300, () => this.advance()));
      return;
    }

    // before.kind === "askTutor" — judge/sohbet çağrısı
    const waitingKind = awaiting;
    s.set({ awaiting: null });
    const attempt = s.attempt;
    const lastExchange = isLastExchange(beat, s.beatExchanges);
    this.store().set({ beatExchanges: s.beatExchanges + 1, attempt: attempt + 1 });

    // `exchanges`: bu sözden ÖNCEKİ tur sayısı — sunucu hocanın sözünü akışla AYNI
    // sonuçtan türetir (contracts outcomeOfVerdict), ikisi ayrışamaz.
    const res = await this.chat(text, {
      phase: "lecture",
      beatId: beat.id,
      attempt,
      lastExchange,
      exchanges: s.beatExchanges,
    });
    if (this.store().stopped) return;
    if (!res) {
      // Aktarım hatası deneme hakkı YEMEZ — sayaçlar geri alınır ve öğrenciye söylenir
      this.store().set({ beatExchanges: s.beatExchanges, attempt });
      LessonSync.notify(strings.notice.replyFailed);
      this.arrive(waitingKind);
      return;
    }
    if (res.isAttempt === false) this.store().set({ attempt });

    const replyRuns = res.runs?.length ? res.runs : enRuns(res.text);
    this.pushTeacher(replyRuns);
    const after = decideAfterTutorReply(beat, {
      exchanges: this.store().beatExchanges,
      attempt,
      beatDone: res.beatDone ?? false, // yokluğu "bitmedi" say — beat erken kapanmaz
      // Sunucu judge yollarında hep gönderir; yokluğu "deneme" say (güvenli taraf)
      isAttempt: res.isAttempt ?? true,
      // Soru penceresi: öğrencinin sorusu kalmadı (yapısal) → pencere kapanır
      windowDone: res.windowDone ?? false,
    });
    if (after.kind === "wait") LessonSync.syncPosition(after.awaiting); // sayaçlar güncel — imleç de

    // DETERMİNİSTİK YENİDEN-SORMA: girdi cevap değildi (yardım/rica/selam —
    // yapısal isAttempt=false) ve beklemeye dönülüyorsa SORUNUN KENDİSİ
    // içerikten birebir yeniden basılır ve seslendirilir. Judge'a "soruyu
    // yeniden yaz" demek canlıda soru UYDURTTU ("Please introduce yourself." —
    // madde bambaşkaydı); soru içerik alanıdır, modele yazdırılmaz. Satır ilk
    // gösterimde log'landı — tekrar log'lanmaz (suppress, resume deseniyle aynı).
    const reAsk =
      after.kind === "wait" &&
      res.isAttempt === false &&
      (beat.kind === "exercise" || beat.kind === "open_response")
        ? beat.kind === "exercise"
          ? exerciseRuns(beat)
          : beat.runs
        : null;

    this.speak(
      replyRuns,
      () => {
        if (after.kind !== "wait") {
          this.later(300, () => this.advance());
          return;
        }
        if (!reAsk) {
          this.arrive(after.awaiting);
          return;
        }
        LessonSync.withoutLogging(() => this.pushTeacher(reAsk));
        this.speak(reAsk, () => this.arrive(after.awaiting), true);
      },
      after.kind === "wait",
    );
  }

  // --- mikrofon ---------------------------------------------------------------

  static async pressMic(): Promise<void> {
    const { awaiting, busy, stopped } = this.store();
    if (busy || stopped) return; // sunucu düşünüyor: cevabın gideceği yer belli değil
    if (awaiting === "drills") return; // oyun bloğunun mikrofonu konuşma kartındadır
    LessonSync.clearNotice();
    // SÖZ KESME: hoca konuşurken mikrofona basmak onu susturur — ya akışı aynı
    // adımın sorusuna sarar ya da (anlatım/geçiş/övgüde) devamı araya girme için
    // bekletir. Kaydın sonucu bırakışta işlenir.
    if (!awaiting) this.interrupt();
    // Bayrak BASIŞ ANINDA kurulur (iyimser): startRecording'in async hazırlığı
    // ~200-400ms sürüyor; bayrak await'ten sonra kurulunca kısa basışta
    // releaseMic bayrağı false görüp hiç göndermiyordu.
    this.store().set({ recording: true });
    const ok = await VoiceService.startRecording();
    if (!ok) {
      this.store().set({ recording: false });
      LessonSync.notify(strings.notice.sttFailed);
      if (held) this.resumeHeld(); // kayıt açılamadı: ders kaldığı yerden sürsün
    }
  }

  static async releaseMic(): Promise<void> {
    const { sessionId, recording } = this.store();
    this.store().set({ recording: false });
    if (!sessionId || !recording) return;
    const result = await VoiceService.stopRecording(sessionId);
    if (this.store().stopped) return;
    if (result.kind === "text") return void this.handleUserText(result.text);
    // Boş ya da başarısız kayıt hak yemez — ama artık SESSİZ değil
    LessonSync.notify(result.kind === "failed" ? strings.notice.sttFailed : strings.notice.didntHear);
    if (held) {
      this.resumeHeld(); // araya girme sözü gelmedi: ders kaldığı yerden sürer
      return;
    }
    // Mikrofon basılıyken teslim edilemeyen bir söz varsa (önce yazılmış, sonra
    // araya girilmiş) sırası ŞİMDİ geldi.
    this.deliverPending();
  }

  // --- ipucu ------------------------------------------------------------------

  static showHint(): void {
    const { lesson, awaiting, beatIndex } = this.store();
    if (!lesson) return;
    const beat = lesson.lecture.beats[beatIndex];
    if (awaiting === "drills") return LessonDrillController.recall();
    if (awaiting === "exercise" && beat?.kind === "exercise") this.store().set({ hint: beat.hint });
    else if (awaiting === "open_response" && beat?.kind === "open_response") this.store().set({ hint: beat.hint });
    else if (awaiting === "practice") {
      this.store().set({
        hint: [
          // Chrome etiketi tutor diline göre: english modda bu etiket İngilizce'dir
          { lang: lesson.tutorLanguage === "native" ? ("l1" as const) : ("en" as const), text: lesson.ui.labels.practiceHint },
          ...lesson.practice.mustUse.map((m) => ({ lang: "en" as const, text: m, emphasis: true })),
        ],
      });
    }
  }
}
