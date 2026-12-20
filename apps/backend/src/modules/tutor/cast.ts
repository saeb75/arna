/**
 * ÖĞRETMEN ROLÜ OYNAR — rol yapma sahnesinin karakterini ekrandaki öğretmen canlandırır,
 * bu yüzden karakter öğretmenin ADINI taşır (Kai'nin yüzü ve sesi "Hi! I'm Marta" demesin).
 *
 * İçerik paylaşımlıdır ve persona adını taşır ("Marta", "Priya"); burada servis anında,
 * deterministik olarak öğretmenin adıyla değiştirilir — içerik satırına dokunulmaz.
 * Rolün kendisi (barista, resepsiyonist), sahne ve hedefler aynen kalır. Değişim yalnız
 * BÜYÜK HARFLE başlayan TAM kelime eşleşmesidir ("Marta'ya" eşleşir, "Martha" eşleşmez).
 *
 * Saf: DB yok. Ad öğretmen kaydı yokken "Emma"dır — o durumda persona adı korunur
 * (eski davranış: öğretmen Emma, karakter başka biri).
 */

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Unvanlı persona adı ("Mrs. Carter", "Dr Patel", "Professor Novak"): dil paketleri unvanı
 * çoğu zaman ATAR (unvan cinsiyet taşır, öğretmen başka cinsiyetten olabilir) ve yalnız
 * soyadını yazar — "…mit Carter…". Soyadı da değiştirilmezse öğrenci Kai'nin yüzünde
 * "Carter" okur (19 Ara 2026). Unvan listesi İngilizcedir: persona adları çekirdekte,
 * İngilizce yazılır.
 */
const TITLE_RE = /^(?:Mr|Mrs|Ms|Miss|Mx|Dr|Prof|Professor|Sir|Madam)\.?\s+(?=\p{Lu})/u;

/**
 * Kelime sınırı ADIN YAZI SİSTEMİNE göredir: Latin harfli bir ad, ancak ÖNÜNDE/ARKASINDA
 * başka bir LATİN harf varsa kelimenin içidir. Arapça paket adı önekle yazar ("لـSophie",
 * "بـCarter"); eskiden önekteki Arapça harf de "harf" sayıldığı için ad hiç değişmiyordu
 * (19 Ara 2026). Latin olmayan adlarda eski kural (her harf) geçerli.
 */
function wholeWord(text: string, name: string, to: string): string {
  const latin = /^\p{Script=Latin}/u.test(name);
  const letter = latin ? "\\p{Script=Latin}" : "\\p{L}";
  const re = new RegExp(`(?<![${letter}\\p{N}])${escapeRegex(name)}(?![${letter}\\p{N}])`, "gu");
  return text.replace(re, to);
}

/** `from` adını `to` ile değiştirir — Unicode harf sınırına saygılı tam kelime */
export function swapName(text: string, from: string, to: string): string {
  const a = from.trim();
  if (!a || a === to) return text;
  let out = wholeWord(text, a, to);
  // Unvanlı adın çıplak soyadı da — tam ad önce değişti, kalan anmalar unvansız olanlar
  const bare = a.replace(TITLE_RE, "");
  if (bare !== a && bare.length > 1) out = wholeWord(out, bare, to);
  return out;
}

/** Nesnedeki TÜM metinlerde adı değiştirir (yapı ve anahtarlar aynı kalır) */
export function swapNameDeep<T>(value: T, from: string, to: string): T {
  if (!from.trim() || from === to) return value;
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return swapName(v, from, to);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, walk(x)]));
    }
    return v;
  };
  return walk(value) as T;
}

/**
 * Karakteri öğretmene oynatır: `persona.name` → öğretmenin adı, metinlerdeki anmalar da.
 * `castAs` null → değişiklik yok (öğretmen kaydı yok / eski oturum).
 */
export function castPersona<T extends { persona: { name: string } }>(value: T, castAs: string | null): T {
  if (!castAs) return value;
  return swapNameDeep(value, value.persona.name, castAs);
}

/** Ders içeriğinin rol yapma bölümü (`practice.persona`) — istemciye giden nesne */
export function castLessonContent<
  T extends { practice: { persona: { name: string; role: string }; scenario: string; userGoal: string; avatarOpening: string } },
>(
  content: T,
  castAs: string | null,
  /**
   * Öğretmenin cinsiyetine göre sahne tarifi (dil paketi `byGender[cinsiyet]`). Verilirse
   * nötr tarifin yerini alır — gramer cinsiyeti olan dilde Kai "un amigo", Lena "una amiga"
   * olur. Ad değişimi bu metnin ÜZERİNDE yapılır.
   */
  genderedScene?: { scenario: string; userGoal: string; personaRole: string } | null,
): T {
  if (!castAs) return content;
  const base = content.practice;
  const p = genderedScene
    ? {
        ...base,
        persona: { ...base.persona, role: genderedScene.personaRole },
        scenario: genderedScene.scenario,
        userGoal: genderedScene.userGoal,
      }
    : base;
  const from = p.persona.name;
  // Yalnız sahne metinleri — `mustUse` (ölçülen hedef kalıplar) ASLA değişmez
  const sw = (t: string) => swapName(t, from, castAs);
  return {
    ...content,
    practice: {
      ...p,
      persona: { ...p.persona, name: castAs, role: sw(p.persona.role) },
      scenario: sw(p.scenario),
      userGoal: sw(p.userGoal),
      avatarOpening: sw(p.avatarOpening),
    },
  };
}

/** Öğretmen kaydı varsa karakteri o oynar; yoksa (ad = Emma, eski davranış) persona korunur */
export function castNameFor(tutor: { id: string | null; name: string } | undefined | null): string | null {
  return tutor && tutor.id !== null ? tutor.name : null;
}
