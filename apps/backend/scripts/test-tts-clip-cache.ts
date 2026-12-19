/**
 * KAYITLI SES doğruluk tablosu — LLM'siz, DB'siz, R2'siz, anlık.
 *   cd apps/backend && npx tsx scripts/test-tts-clip-cache.ts
 *
 * Sınanan: (1) anahtar SESİN KİMLİĞİNE bağlı — ses/model değişince kayıt okunmaz;
 * (2) yalnız paylaşımlı söz saklanır (içerik gövdesi / kısa adsız söz), kişisel söz asla;
 * (3) ağız izi kodlaması; (4) kayıtlı ses bileti R2'ye 302 verir, ağız izi baştan tamam.
 * Kayıt kuralı değişmeden önce buraya vaka eklenir.
 */
import type { ServerResponse } from "node:http";
import {
  buildCorpus,
  clipKey,
  containsPersonal,
  decodeLevels,
  encodeLevels,
  shareableOrigin,
} from "../src/modules/tts/clipShare.js";
import { getStreamTicket, mouthTrack, openCachedTicket, pipeStreamTicket, prepareRuns } from "../src/modules/tts/stream.js";

let fail = 0;
let total = 0;
function check(label: string, ok: boolean, detail = ""): void {
  total++;
  if (!ok) fail++;
  console.log(`${ok ? "✅" : "❌"} ${label}${detail ? ` — ${detail}` : ""}`);
}

// --- 1. Anahtar: sesin kimliği + metin --------------------------------------
const kore = { provider: "gemini", voiceId: "Kore", modelId: "gemini-3.8-flash-tts" };
const runs = [
  { languageCode: "tr", text: "Bugün" },
  { languageCode: "en", text: "am, is, are" },
  { languageCode: "tr", text: "kullanımını öğreneceğiz." },
];
const k1 = clipKey(kore, runs);
check("aynı ses + aynı metin → aynı anahtar", k1 === clipKey({ ...kore }, runs.map((r) => ({ ...r }))));
check("öğretmenin SESİ değişince anahtar değişir (eski kayıt okunmaz)", k1 !== clipKey({ ...kore, voiceId: "Puck" }, runs));
check("MODEL değişince anahtar değişir", k1 !== clipKey({ ...kore, modelId: "gemini-3.8-flash-lite-tts" }, runs));
check("SAĞLAYICI değişince anahtar değişir", k1 !== clipKey({ ...kore, provider: "azure" }, runs));
check("metin değişince anahtar değişir", k1 !== clipKey(kore, [{ languageCode: "tr", text: "Bugün" }]));
check("dil etiketi değişince anahtar değişir", k1 !== clipKey(kore, runs.map((r) => ({ ...r, languageCode: "tr" }))));
check("anahtar sha256 hex", /^[0-9a-f]{64}$/.test(k1));
// Anahtar sağlayıcıya GİDEN metinden kurulur: "___" ve "/" seslendirilebilir hâle gelir
const prepared = prepareRuns([{ languageCode: "en", text: "My brother ___ a doctor." }]);
check("anahtar seslendirilebilir metinle kurulur", prepared[0]?.text === "My brother … a doctor.", prepared[0]?.text);

// --- 2. Paylaşımlı mı? -------------------------------------------------------
const core = {
  teachingPoints: [{ claimsEn: ["We use am with I."], examples: ["I am a teacher.", "She is a doctor."] }],
  drills: [{ prompt: "My brother ___ a doctor.", options: ["is", "am", "are"] }],
};
const pack = { points: [{ text: "Bugün am, is, are kullanımını öğreneceğiz." }], summary: "Harika bir ders oldu." };
const chrome = { praise: ["Çok güzel, aynen böyle!"], greet: "Merhaba {name}, hazır mısın?", exercisesAnnounce: "Hadi alıştırmalara geçelim." };
const scriptOk = ["Bugünkü dersimiz: Hello, I'm…. Başlamaya hazır mısın?"];
const heading = { title: "was / were + -ing" };
const corpus = buildCorpus([core, pack, chrome, scriptOk, heading, undefined, null, 42, () => "fn"]);
const personal = ["Saeb"];
const share = (texts: string[], shortMax?: number) =>
  shareableOrigin(texts.map((text) => ({ text })), corpus, { personal, ...(shortMax ? { shortMax } : {}) });

check("dil paketi anlatımı → content", share(["Bugün am, is, are kullanımını öğreneceğiz."]) === "content");
check("satır içi İngilizce ayrılmış parçalar → content", share(["Bugün", "am, is, are", "kullanımını öğreneceğiz."]) === "content");
check("çekirdek örnek cümlesi → content", share(["I am a teacher."]) === "content");
check("satır sonu/çift boşluk eşleşmeyi bozmaz", share(["Bugün  am, is,\nare kullanımını öğreneceğiz."]) === "content");
check("chrome şablonunun değişkensiz parçası → content", share(["Hadi alıştırmalara geçelim."]) === "content");
check("script satırı (adsız) → content", share(["Bugünkü dersimiz:", "Hello, I'm…", ". Başlamaya hazır mısın?"]) === "content");
check(
  "uzun ADLI selamlama → saklanmaz",
  share(["Merhaba Saeb, bugün seninle çok güzel bir derse başlıyoruz, hazırsan hemen başlayalım!"]) === null,
);
// 19 Ara 2026: karar HAM metinle verilir — "/" ve "___" sese hazırlanınca içerikle eşleşmez,
// anlatımın başlığı ("was / were + -ing") kişisel sayılıp hiç saklanmıyordu (clipCache.openStreamWithCache)
check("eğik çizgili başlık ham metinle → content", share(["was / were + -ing"]) === "content");
check("boşluklu alıştırma ham metinle → content", share(["My brother ___ a doctor."]) === "content");
check(
  "sese hazırlanmış hâli içerik SAYILMAZ (bu yüzden karar ham metinle)",
  shareableOrigin(prepareRuns([{ languageCode: "en", text: "was / were + -ing" }]), corpus, { personal }) !== "content",
);
check("kısa ADLI söz → saklanmaz", share(["Harika, Saeb!"]) === null);
check("kısa adsız söz (istemci yönergesi) → short", share(["Cümledeki boşluğu doldur:"]) === "short");
check(
  "uzun canlı model cevabı → saklanmaz",
  share(["Güzel bir soru! Aslında 'am' yalnızca 'I' ile kullanılır, çünkü İngilizcede birinci tekil şahıs için ayrı bir biçim var."]) === null,
);
check("iki yaprağa yayılan uydurma eşleşme yok", share(["I am a teacher. She is a doctor. My brother is tall and very funny today."]) === null);
check("boş söz → saklanmaz", share(["  "]) === null);
check("oturumsuz dar sınır: 24 karakter üstü kısa söz saklanmaz", share(["I work at a big bank in the city."], 24) === null);
check("oturumsuz dar sınır: tek kelime → short", share(["schedule"], 24) === "short");

// Ad denetimi: büyük/küçük harf duyarlı, kelime sınırlı
check("ad kelime sınırıyla bulunur", containsPersonal("Harika iş, Saeb!", personal));
check("adın uzantısı ad sayılmaz", !containsPersonal("Saebrina geldi", personal));
check("küçük harfli eş kelime ad sayılmaz", !containsPersonal("you can do it", ["Can"]));
check("tek harfli ad yok sayılır", !containsPersonal("a b c", ["A"]));

// --- 3. Ağız izi kodlaması ---------------------------------------------------
const levels = [0, 0.1234, 0.5, 0.99, 1, 1.4, -0.2, Number.NaN];
const round = decodeLevels(encodeLevels(levels));
check("ağız izi uzunluğu korunur", round.length === levels.length);
check(
  "ağız izi 1/255 hassasiyetle döner (0..1'e kırpılır)",
  round.every((v, i) => Math.abs(v - Math.min(1, Math.max(0, Number.isFinite(levels[i]!) ? levels[i]! : 0))) <= 1 / 255 + 1e-9),
);
check("boş iz", decodeLevels(encodeLevels([])).length === 0);

// --- 4. Kayıtlı ses bileti ---------------------------------------------------
const url = "https://audio.example.com/tts/v1/ab/abc-123.mp3";
const id = openCachedTicket(url, [0, 0.5, 1]);
const t = getStreamTicket(id);
check("kayıtlı bilet kesilir", Boolean(t));
if (t) {
  const track = mouthTrack(t, 0);
  check("ağız izi baştan tamam (done)", track.done && track.levels.length === 3 && track.fps === 50);
  check("ağız izi `from` ile kesilir", mouthTrack(t, 2).levels.length === 1);
  let status = 0;
  let headers: Record<string, string> = {};
  let ended = false;
  const res = {
    destroyed: false,
    writableEnded: false,
    writeHead(s: number, h: Record<string, string>) {
      status = s;
      headers = h;
      return this;
    },
    write() {
      return true;
    },
    end() {
      ended = true;
    },
    on() {
      return this;
    },
  } as unknown as ServerResponse;
  pipeStreamTicket(t, res);
  check("GET kayıtlı adrese 302 ile yönlendirir", status === 302 && headers.location === url && ended, `${status} ${headers.location}`);
}

console.log(fail ? `❌ ${fail}/${total} başarısız` : `✅ ${total} geçti`);
process.exit(fail ? 1 : 0);
