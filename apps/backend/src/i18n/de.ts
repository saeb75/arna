import type { ChromeBundle } from "@glotmate/contracts";

/** Deutsch — "du", Standarddeutsch (Claude yazdı, 19 Ara 2026). Sesli sabitler en az üç kelime. */
export const DE_CHROME: ChromeBundle = {
  language: "de",
  labels: {
    exerciseFillBlank: "Füll die Lücke im Satz aus:",
    exerciseMcq: "Wähl die richtige Antwort:",
    exerciseSaySentence: "Sag den ganzen Satz:",
    hint: "Du kannst zum Beispiel sagen:",
    practiceHint: "Versuch, diese Ausdrücke zu verwenden:",
    quizTitle: "Mini-Quiz",
    checkpoint: { mcq: "Wähl die richtige Antwort", gap: "Füll die Lücke aus", order: "Bring die Wörter in die richtige Reihenfolge" },
  },
  ack: {
    yes: ["ja", "klar", "natürlich", "naturlich", "ich habe eine frage", "ja ich habe eine frage", "ja eine frage", "ja hab ich"],
    no: ["nein", "nee", "nein danke", "keine", "keine fragen", "keine frage", "ich habe keine fragen", "gerade nicht", "jetzt nicht", "alles klar"],
    proceed: ["ok", "okay", "gut", "alles klar", "bereit", "ich bin bereit", "los", "los geht's", "los gehts", "fangen wir an", "lass uns anfangen", "weiter", "mach weiter", "du kannst weitermachen"],
  },
  surrender: ["ich weiß nicht", "ich weiss nicht", "weiß nicht", "weiss nicht", "keine ahnung", "ich habe keine ahnung", "ich bin nicht sicher", "ich bin mir nicht sicher", "ich gebe auf", "ich passe", "überspringen", "ueberspringen"],
  script: {
    // {topic} İngilizce ders adıdır; iki noktadan sonra tek başına kalır.
    greeting: "Hallo {name}! {callback}Die heutige Lektion heißt: {topic}. Wollen wir anfangen?",
    greetingIntro: "Hallo {name}! {callback}{intro} Wollen wir anfangen?",
    teachIntro: "Ich erkläre dir jetzt kurz das Thema.",
    askQuestions: "Bevor wir üben, hast du noch eine Frage?",
    exercisesAnnounce: "Jetzt beantworten wir ein paar kurze Fragen.",
    practiceIntro: "Jetzt üben wir mit einer kurzen Szene: {scenario}",
    inviteQuestion: "Klar, was möchtest du wissen?",
    praise: [
      "Ja, das ist richtig!",
      "Sehr gut, die Antwort stimmt!",
      "Genau, das ist die richtige Antwort!",
      "Perfekt, genau so ist es!",
    ],
    wrapup: "Wir sind am Ende der heutigen Lektion. Möchtest du mich noch etwas fragen?",
    farewell: "Danke für die heutige Stunde. Bis zum nächsten Mal!",
  },
};
