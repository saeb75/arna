import type { ChromeBundle } from "@glotmate/contracts";

/** Français — tutoiement, français standard international (Claude yazdı, 19 Ara 2026). Sesli sabitler en az üç kelime. */
export const FR_CHROME: ChromeBundle = {
  language: "fr",
  labels: {
    exerciseFillBlank: "Complète le blanc dans la phrase :",
    exerciseMcq: "Choisis la bonne réponse :",
    exerciseSaySentence: "Dis la phrase en entier :",
    hint: "Tu peux dire par exemple :",
    practiceHint: "Essaie d'utiliser ces expressions :",
    quizTitle: "Mini-quiz",
    checkpoint: { mcq: "Choisis la bonne réponse", gap: "Complète le blanc", order: "Remets les mots dans l'ordre" },
  },
  ack: {
    yes: ["oui", "ouais", "bien sûr", "bien sur", "j'ai une question", "oui j'ai une question", "oui une question"],
    no: ["non", "non merci", "aucune", "pas de question", "pas de questions", "je n'ai pas de question", "pas pour l'instant", "c'est bon"],
    proceed: ["ok", "d'accord", "d accord", "vas-y", "vas y", "allons-y", "allons y", "on y va", "c'est parti", "je suis prêt", "je suis prête", "je suis pret", "je suis prete", "prêt", "prête", "continue", "tu peux continuer"],
  },
  surrender: ["je ne sais pas", "je sais pas", "chais pas", "aucune idée", "aucune idee", "je ne suis pas sûr", "je ne suis pas sûre", "je suis pas sûr", "je ne suis pas sur", "j'abandonne", "je passe", "joker"],
  script: {
    // {topic} İngilizce ders adıdır; iki noktadan sonra tek başına kalır.
    greeting: "Bonjour {name} ! {callback}La leçon d'aujourd'hui s'intitule : {topic}. On commence ?",
    greetingIntro: "Bonjour {name} ! {callback}{intro} On commence ?",
    teachIntro: "Je vais t'expliquer le sujet rapidement.",
    askQuestions: "Avant de passer à la pratique, tu as une question ?",
    exercisesAnnounce: "Maintenant, on passe à quelques questions rapides.",
    practiceIntro: "Maintenant, on s'entraîne avec une petite scène : {scenario}",
    inviteQuestion: "Bien sûr, qu'est-ce que tu veux savoir ?",
    praise: [
      "Oui, c'est la bonne réponse !",
      "Très bien, réponse tout à fait correcte !",
      "Exactement, c'est bien ça !",
      "Parfait, c'est la bonne réponse !",
    ],
    wrapup: "Nous arrivons à la fin de la leçon d'aujourd'hui. Tu as une question pour moi ?",
    farewell: "Merci pour cette leçon. À la prochaine fois !",
  },
};
