import type { ChromeBundle } from "@glotmate/contracts";

/** İspanyolca chrome — tarafsız uluslararası İspanyolca, "tú" (15 Ara 2026: Codex yazdı, Claude inceledi). */
export const ES_CHROME: ChromeBundle = {
  language: "es",
  // TTS'nin İspanyolca telaffuz kullanması için sesli sabitler en az üç kelimedir.
  labels: {
    exerciseFillBlank: "Completa el espacio en blanco:",
    exerciseMcq: "Elige la opción correcta:",
    exerciseSaySentence: "Di la frase completa:",
    hint: "Puedes decir algo como:",
    practiceHint: "Intenta usar estas expresiones:",
    quizTitle: "Mini prueba",
    checkpoint: { mcq: "Elige la opción correcta", gap: "Completa el espacio", order: "Ordena las palabras" },
  },
  ack: {
    yes: ["sí", "si", "claro", "por supuesto", "tengo una pregunta", "sí tengo", "si tengo", "sí una pregunta", "si una pregunta"],
    no: ["no", "no gracias", "ninguna", "ninguna pregunta", "no tengo preguntas", "no tengo ninguna pregunta", "no por ahora"],
    proceed: ["vale", "ok", "bueno", "listo", "lista", "estoy listo", "estoy lista", "vamos", "empecemos", "adelante", "continúa", "continua", "puedes continuar"],
  },
  surrender: ["no sé", "no se", "no lo sé", "no lo se", "ni idea", "no tengo idea", "no tengo ni idea", "no estoy seguro", "no estoy segura", "me rindo", "paso", "quiero pasar"],
  script: {
    // {topic} İngilizce ders adıdır; iki noktadan sonra tek başına kalır.
    greeting: "¡Hola, {name}! {callback}La lección de hoy se titula: {topic}. ¿Te parece si empezamos?",
    greetingIntro: "¡Hola, {name}! {callback}{intro} ¿Te parece si empezamos?",
    teachIntro: "Ahora te explicaré brevemente el tema.",
    askQuestions: "Antes de practicar, ¿tienes alguna pregunta?",
    // Şablon öğrencinin performansını bilmez; övgü yalnız doğru cevaptan sonra kullanılır.
    exercisesAnnounce: "Ahora vamos a responder unas preguntas rápidas.",
    practiceIntro: "Ahora practiquemos con una escena breve: {scenario}",
    inviteQuestion: "Claro, ¿qué te gustaría saber?",
    praise: [
      "¡Sí, esa respuesta es correcta!",
      "¡Muy bien, respuesta totalmente correcta!",
      "¡Excelente, es la respuesta correcta!",
      "¡Eso es, respuesta correcta!",
    ],
    wrapup: "Hemos llegado al final de la lección de hoy. ¿Hay algo que quieras preguntarme?",
    farewell: "Gracias por acompañarme hoy. Nos vemos en la próxima lección.",
  },
};