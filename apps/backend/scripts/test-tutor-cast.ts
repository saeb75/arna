// Öğretmen persona'yı oynar — ad değişimi saf ve deterministik (tutor/cast.ts). LLM'siz, anlık.
import assert from "node:assert/strict";
import { castLessonContent, castNameFor, castPersona, swapName } from "../src/modules/tutor/cast.js";

assert.equal(swapName("Hi! I'm Marta. What's your name?", "Marta", "Lena"), "Hi! I'm Lena. What's your name?");
assert.equal(swapName("Marta'ya kendini tanıt", "Marta", "Kai"), "Kai'ya kendini tanıt");
assert.equal(swapName("Martha and Marta", "Marta", "Lena"), "Martha and Lena", "tam kelime");
assert.equal(swapName("Şimdi Ana ile konuş", "Ana", "Theo"), "Şimdi Theo ile konuş");
assert.equal(swapName("banana", "Ana", "Theo"), "banana", "kelime içi eşleşmez");
// Unvanlı persona: paket unvanı atıp soyadını yazabilir (19 Ara 2026)
assert.equal(swapName("Mrs. Carter asks you to describe it.", "Mrs. Carter", "Kai"), "Kai asks you to describe it.");
assert.equal(swapName("Ein Gespräch mit Carter über Möbel.", "Mrs. Carter", "Kai"), "Ein Gespräch mit Kai über Möbel.");
assert.equal(swapName("Con la señora Carter y Carter.", "Mrs. Carter", "Lena"), "Con la señora Lena y Lena.");
assert.equal(swapName("Dr Patel explains", "Dr Patel", "Lena"), "Lena explains");
assert.equal(swapName("Professor Novak and Novakova", "Professor Novak", "Kai"), "Kai and Novakova", "tam kelime");
assert.equal(swapName("Mr. Big", "Mr. Big", "Kai"), "Kai");
assert.equal(swapName("Maria Lopez", "Maria Lopez", "Kai"), "Kai", "unvansız iki kelimelik ad: yalnız tam ad");
// Arapça önekli Latin ad: önek harfi kelime sınırıdır (19 Ara 2026)
assert.equal(swapName("سؤال لـSophie عن", "Sophie", "Kai"), "سؤال لـKai عن");
assert.equal(swapName("بـCarter", "Mrs. Carter", "Lena"), "بـLena");
assert.equal(swapName("Sophiea", "Sophie", "Kai"), "Sophiea", "Latin harf yine kelime içi");
assert.equal(swapName("Şimdi Ana ile", "Ana", "Theo"), "Şimdi Theo ile");
assert.equal(swapName("Anaïs", "Ana", "Theo"), "Anaïs", "aksanlı Latin harf kelime içi");

const scene = { persona: { name: "Priya", role: "a barista", goal: "serve Priya's queue" }, scene: "Priya's cafe", avatarOpening: "Hi there!" };
const cast = castPersona(scene, "Kai");
assert.equal(cast.persona.name, "Kai");
assert.equal(cast.scene, "Kai's cafe");
assert.equal(cast.persona.goal, "serve Kai's queue");
assert.deepEqual(castPersona(scene, null), scene, "öğretmen kaydı yok → dokunma");

const content = {
  practice: { persona: { name: "Tom", role: "garson" }, scenario: "Tom ile konuş", userGoal: "Tom'a sor", avatarOpening: "Hi, I'm Tom!", mustUse: ["Tom said"] },
};
const c2 = castLessonContent(content, "Lena");
assert.equal(c2.practice.persona.name, "Lena");
assert.equal(c2.practice.avatarOpening, "Hi, I'm Lena!");
assert.deepEqual(c2.practice.mustUse, ["Tom said"], "ölçülen hedef kalıplar değişmez");

// CİNSİYETE GÖRE SAHNE (15 Ara 2026): gramer cinsiyeti olan dilde paket iki sürüm taşır;
// öğretmenin cinsiyetine göre seçilen sürüm nötr tarifin yerini alır, ad değişimi ONUN üzerinde yapılır.
const es = {
  practice: { persona: { name: "Tom", role: "una amistad que te ayuda" }, scenario: "Una amistad, Tom, te ayuda.", userGoal: "Pídele ayuda a Tom.", avatarOpening: "Hi, I'm Tom!", mustUse: ["can you"] },
};
const male = { scenario: "Tu amigo Tom te ayuda.", userGoal: "Pídele ayuda a tu amigo.", personaRole: "un amigo que te ayuda" };
const c3 = castLessonContent(es, "Kai", male);
assert.equal(c3.practice.scenario, "Tu amigo Kai te ayuda.", "sürüm seçildi + ad değişti");
assert.equal(c3.practice.persona.role, "un amigo que te ayuda");
assert.equal(c3.practice.userGoal, "Pídele ayuda a tu amigo.");
assert.equal(c3.practice.avatarOpening, "Hi, I'm Kai!", "İngilizce açılış aynen");
assert.deepEqual(c3.practice.mustUse, ["can you"]);
assert.equal(castLessonContent(es, "Kai", null).practice.scenario, "Una amistad, Kai, te ayuda.", "sürüm yok → nötr");
assert.equal(castLessonContent(es, "Kai").practice.persona.role, "una amistad que te ayuda", "parametresiz çağrı eski davranış");
assert.deepEqual(castLessonContent(es, null, male), es, "öğretmen kaydı yok → nötr sahne, dokunma");

assert.equal(castNameFor({ id: null, name: "Emma" }), null);
assert.equal(castNameFor({ id: "lena", name: "Lena" }), "Lena");
assert.equal(castNameFor(undefined), null);
console.log("test-tutor-cast: OK");
