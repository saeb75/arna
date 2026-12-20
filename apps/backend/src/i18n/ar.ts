import type { ChromeBundle } from "@glotmate/contracts";

/**
 * العربية الفصحى المعاصرة (Claude yazdı, 19 Ara 2026).
 * Arapça ikinci tekil şahısta öğrencinin cinsiyetini ister ("أكمل/أكملي", "مستعد/مستعدة") ve
 * öğrencinin cinsiyetini bilmiyoruz → sabitler cinsiyetsiz kurulur: birinci çoğul ("لنختر",
 * "هل نبدأ؟") ya da isim cümlesi. Ack/pes listeleri öğrencinin KENDİ sözü olduğu için iki
 * cinsiyetin de biçimini taşır.
 */
export const AR_CHROME: ChromeBundle = {
  language: "ar",
  labels: {
    exerciseFillBlank: "لنملأ الفراغ في الجملة:",
    exerciseMcq: "لنختر الإجابة الصحيحة:",
    exerciseSaySentence: "هيا نقول الجملة كاملة:",
    hint: "يمكن أن نقول مثلًا:",
    practiceHint: "لنحاول استخدام هذه العبارات:",
    quizTitle: "اختبار قصير",
    checkpoint: { mcq: "الإجابة الصحيحة", gap: "إكمال الفراغ", order: "ترتيب الكلمات" },
  },
  ack: {
    yes: ["نعم", "أجل", "اجل", "طبعا", "طبعًا", "بالتأكيد", "عندي سؤال", "لدي سؤال", "لدي سؤال واحد", "نعم عندي سؤال"],
    no: ["لا", "لا شكرا", "لا شكرًا", "لا يوجد", "ليس لدي أسئلة", "ليس عندي أسئلة", "ما عندي أسئلة", "لا أسئلة", "ليس الآن"],
    proceed: ["حسنا", "حسنًا", "تمام", "طيب", "موافق", "موافقة", "جاهز", "جاهزة", "أنا جاهز", "أنا جاهزة", "انا جاهز", "انا جاهزة", "هيا", "هيا بنا", "لنبدأ", "تابع", "تابعي", "أكمل", "اكمل"],
  },
  surrender: ["لا أعرف", "لا اعرف", "ما أعرف", "ما اعرف", "لا أدري", "لا ادري", "لست متأكدا", "لست متأكدًا", "لست متأكدة", "أستسلم", "استسلم", "تخطي", "التالي"],
  script: {
    // {topic} İngilizce ders adıdır; iki noktadan sonra tek başına kalır.
    greeting: "مرحبًا يا {name}! {callback}درس اليوم بعنوان: {topic}. هل نبدأ الآن؟",
    greetingIntro: "مرحبًا يا {name}! {callback}{intro} هل نبدأ الآن؟",
    teachIntro: "سأشرح الموضوع الآن باختصار.",
    askQuestions: "قبل أن نبدأ التمرين، هل هناك أي سؤال؟",
    exercisesAnnounce: "والآن لنجب عن بعض الأسئلة السريعة.",
    practiceIntro: "والآن لنتدرب من خلال مشهد قصير: {scenario}",
    inviteQuestion: "بالتأكيد، ما هو السؤال؟",
    praise: [
      "نعم، هذه إجابة صحيحة تمامًا!",
      "رائع جدًا، هذه الإجابة صحيحة!",
      "بالضبط، هذه هي الإجابة الصحيحة!",
      "ممتاز، الإجابة صحيحة تمامًا!",
    ],
    wrapup: "وصلنا إلى نهاية درس اليوم. هل هناك أي سؤال قبل أن ننهي؟",
    farewell: "شكرًا على درس اليوم. نلتقي في الدرس القادم!",
  },
};
