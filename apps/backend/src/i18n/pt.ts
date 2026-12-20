import type { ChromeBundle } from "@glotmate/contracts";

/** Português do Brasil (kod "pt": mobil ana dil listesi bölgesiz kod gönderir; pt-PT ileride ayrı paket) — "você", tom informal (Claude yazdı, 19 Ara 2026). Sesli sabitler en az üç kelime. */
export const PT_CHROME: ChromeBundle = {
  language: "pt",
  labels: {
    exerciseFillBlank: "Preencha o espaço em branco na frase:",
    exerciseMcq: "Escolha a opção correta:",
    exerciseSaySentence: "Diga a frase inteira:",
    hint: "Você pode dizer algo como:",
    practiceHint: "Tente usar estas expressões:",
    quizTitle: "Miniteste",
    checkpoint: { mcq: "Escolha a opção correta", gap: "Complete a lacuna", order: "Ordene as palavras" },
  },
  ack: {
    yes: ["sim", "tenho", "claro", "tenho uma pergunta", "sim tenho", "tenho sim", "pode ser"],
    no: ["não", "nao", "não obrigado", "não obrigada", "nao obrigado", "nao obrigada", "nenhuma", "não tenho", "nao tenho", "não tenho perguntas", "nao tenho perguntas", "agora não", "agora nao"],
    proceed: ["ok", "tá", "ta", "tá bom", "ta bom", "beleza", "pronto", "pronta", "estou pronto", "estou pronta", "vamos", "vamos lá", "vamos la", "bora", "pode continuar", "pode seguir", "continua"],
  },
  surrender: ["não sei", "nao sei", "eu não sei", "eu nao sei", "não faço ideia", "nao faco ideia", "sei lá", "sei la", "não tenho certeza", "nao tenho certeza", "desisto", "passo", "quero pular"],
  script: {
    // {topic} İngilizce ders adıdır; iki noktadan sonra tek başına kalır.
    greeting: "Olá, {name}! {callback}A aula de hoje se chama: {topic}. Vamos começar?",
    greetingIntro: "Olá, {name}! {callback}{intro} Vamos começar?",
    teachIntro: "Agora vou te explicar o assunto rapidamente.",
    askQuestions: "Antes de praticar, você tem alguma pergunta?",
    exercisesAnnounce: "Agora vamos responder algumas perguntas rápidas.",
    practiceIntro: "Agora vamos praticar com uma cena curta: {scenario}",
    inviteQuestion: "Claro, o que você quer saber?",
    // Yalnız birebir doğru cevaptan sonra okunur — performans iddiası yok.
    praise: [
      "Isso mesmo, resposta certa!",
      "Muito bem, resposta correta!",
      "Exatamente, essa é a resposta!",
      "Perfeito, está certinho assim!",
    ],
    wrapup: "Chegamos ao fim da aula de hoje. Quer me perguntar alguma coisa?",
    farewell: "Por hoje é só. Até a próxima aula!",
  },
};
