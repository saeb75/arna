import type { ChromeBundle } from "@glotmate/contracts";

/** Italiano — "tu", italiano standard (Claude yazdı, 19 Ara 2026). Sesli sabitler en az üç kelime. */
export const IT_CHROME: ChromeBundle = {
  language: "it",
  labels: {
    exerciseFillBlank: "Completa lo spazio nella frase:",
    exerciseMcq: "Scegli la risposta giusta:",
    exerciseSaySentence: "Pronuncia ad alta voce la frase completa:",
    hint: "Puoi dire per esempio:",
    practiceHint: "Prova a usare queste espressioni:",
    quizTitle: "Mini quiz",
    checkpoint: { mcq: "Scegli la risposta giusta", gap: "Completa lo spazio", order: "Metti le parole in ordine" },
  },
  ack: {
    yes: ["sì", "si", "certo", "ho una domanda", "sì ho una domanda", "si ho una domanda", "sì una domanda", "si una domanda"],
    no: ["no", "no grazie", "nessuna", "nessuna domanda", "non ho domande", "per ora no", "a posto così", "a posto cosi"],
    proceed: ["ok", "va bene", "d'accordo", "d accordo", "pronto", "pronta", "sono pronto", "sono pronta", "andiamo", "cominciamo", "iniziamo", "vai", "continua", "puoi continuare"],
  },
  surrender: ["non lo so", "non so", "boh", "non ne ho idea", "non ho idea", "non sono sicuro", "non sono sicura", "mi arrendo", "passo", "salto"],
  script: {
    // {topic} İngilizce ders adıdır; iki noktadan sonra tek başına kalır.
    greeting: "Ciao, {name}! {callback}La lezione di oggi si intitola: {topic}. Vogliamo cominciare?",
    greetingIntro: "Ciao, {name}! {callback}{intro} Vogliamo cominciare?",
    teachIntro: "Adesso ti spiego brevemente l'argomento.",
    askQuestions: "Prima di fare pratica, hai qualche domanda?",
    exercisesAnnounce: "Adesso facciamo qualche domanda veloce.",
    practiceIntro: "Adesso facciamo pratica con una breve scena: {scenario}",
    inviteQuestion: "Certo, che cosa vorresti sapere?",
    praise: [
      "Sì, la risposta è giusta!",
      "Molto bene, risposta corretta!",
      "Esatto, è proprio così!",
      "Perfetto, è la risposta giusta!",
    ],
    wrapup: "Siamo arrivati alla fine della lezione di oggi. Vuoi chiedermi qualcosa?",
    farewell: "Grazie per la lezione di oggi. Ci vediamo alla prossima!",
  },
};
