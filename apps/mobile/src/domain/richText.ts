import type { RichText } from "@glotmate/contracts";

/**
 * ÖRNEK CÜMLE kendi satırında (13 Kas 2026, kullanıcı isteği: "örnekler metnin içinde
 * kayboluyor"). Anlatımdaki İngilizce örnek cümle ana dil düzyazısının ortasında akınca
 * gözden kaçıyordu; ekranda önünden ve ardından satır kırılır.
 *
 * Örnek = vurgulu (`emphasis`) `en` parçası, cümle noktalamasıyla biter ve en az iki
 * kelimedir. Vurguyu yalnız birleştirici koyar (çekirdek örnekleri ve kalıp adı); kalıp
 * adı ("my name is", "am / is / are:") cümle sonu noktalaması taşımaz → satır içinde
 * kalır, "[kalıp] gibi kısa tepkiler…" gibi cümleler bölünmez. Kural noktalamaya bakar,
 * dile değil. YALNIZ GÖSTERİM: ses ve transkript aynı parçaları okur.
 */
export function isExample(text: string, emphasis: boolean | undefined): boolean {
  const t = text.trim();
  return !!emphasis && /[.!?…]["'”’)]*$/.test(t) && t.split(/\s+/).length >= 2;
}

export function separateExamples(input: RichText): RichText {
  if (!input.some((r) => r.lang === "en" && isExample(r.text, r.emphasis))) return input;
  // Dil paketi örnekten sonra kendi noktalamasını yazabiliyor ("…arrived." + "." → "arrived..",
  // "…got there." + "," → "there.,"). Örnek zaten kendi satırında ve noktalamayla bitiyor: ardındaki
  // YALNIZ-noktalama parça düşer (yalnız gösterim — ses ve transkript aynı parçaları okur)
  const runs = input.filter((r, i) => {
    const prev = input[i - 1];
    return !(/^\s*[.,;]+\s*$/.test(r.text) && prev?.lang === "en" && isExample(prev.text, prev.emphasis));
  });
  return runs.map((r, i) => {
    if (r.lang !== "en" || !isExample(r.text, r.emphasis)) return r;
    const prev = runs[i - 1]?.text;
    const next = runs[i + 1]?.text;
    // Parçanın başında/sonunda zaten satır sonu varsa (görev kartı) ikinci kez kırılmaz;
    // ardından noktalama geliyorsa ("…Daniel." + ",") ona yapışık kalır
    const before = prev !== undefined && !/\n\s*$/.test(prev) ? "\n" : "";
    // Art arda iki örnek: aradaki kırılımı sonraki örneğin "önce"si koyar — boş satır olmasın
    const nextRun = runs[i + 1];
    const nextIsExample = nextRun?.lang === "en" && isExample(nextRun.text, nextRun.emphasis);
    const after =
      next !== undefined && !nextIsExample && !/^\s*\n/.test(next) && !/^[.,!?;:…)\]}]/.test(next) ? "\n" : "";
    return { ...r, text: `${before}${r.text.trim()}${after}` };
  });
}

/**
 * Söz TAMAMEN İngilizce mi (rol yapma replikleri, İngilizce anlatım)? Ana dil parçası
 * taşıyan söz zaten öğrencinin dilinde açıklar — çeviri düğmesi yalnız buna çıkar.
 */
export function isEnglishOnly(runs: RichText | undefined): boolean {
  return !!runs?.length && runs.every((r) => r.lang === "en");
}

/**
 * Sözdeki ÖRNEK CÜMLELER (separateExamples'ın kendi satırına aldıkları), sırayla ve
 * tekrarsız — anlatım kartındaki "Örnekleri çevir" bunları çevirir. Kalıp adı girmez.
 */
export function exampleTexts(runs: RichText | undefined): string[] {
  const out: string[] = [];
  for (const r of runs ?? []) {
    const t = r.text.trim();
    if (r.lang === "en" && isExample(t, r.emphasis) && !out.includes(t)) out.push(t);
  }
  return out;
}
