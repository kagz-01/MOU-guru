// backend/services/translation.ts
// LibreTranslate-based text translation for multi-party MOU chat.
// Self-hosted LibreTranslate instance provides free, private, open-source translation.

const LIBRETRANSLATE_URL = Deno.env.get("LIBRETRANSLATE_URL") || "";
const SUPPORTED_SOURCE_LANGS = [
  "en",
  "sw",
  "fr",
  "es",
  "pt",
  "ar",
  "zh",
  "ja",
  "ko",
  "de",
];

export type TranslationResult = {
  translated_text: string;
  source_lang: string;
  target_lang: string;
  detected_source_lang: string;
};

export async function translateText(
  text: string,
  sourceLang: string = "auto",
  targetLang: string = "en",
): Promise<TranslationResult | null> {
  if (!LIBRETRANSLATE_URL) return null;

  try {
    const res = await fetch(`${LIBRETRANSLATE_URL}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: text,
        source: sourceLang,
        target: targetLang,
        format: "text",
      }),
    });

    if (!res.ok) return null;
    const data: { translatedText: string; detectedSourceLanguage?: string } =
      await res.json();

    return {
      translated_text: data.translatedText || text,
      source_lang: sourceLang,
      target_lang: targetLang,
      detected_source_lang: data.detectedSourceLanguage || "unknown",
    };
  } catch {
    return null;
  }
}

export async function detectLanguage(
  text: string,
): Promise<string | null> {
  if (!LIBRETRANSLATE_URL) return null;

  try {
    const res = await fetch(`${LIBRETRANSLATE_URL}/detect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: text }),
    });

    if (!res.ok) return null;
    const data: Array<{ language: string; confidence: number }> = await res
      .json();
    return data[0]?.language || null;
  } catch {
    return null;
  }
}

export function isTranslationAvailable(): boolean {
  return LIBRETRANSLATE_URL.length > 0;
}
