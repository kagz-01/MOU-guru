// backend/services/translation.ts
// LibreTranslate-based text translation for multi-party MOU chat.
// Supports both self-hosted and public LibreTranslate instances.

const LIBRETRANSLATE_URL = Deno.env.get("LIBRETRANSLATE_URL") ||
  "https://libretranslate.com/translate";
const LIBRETRANSLATE_API_KEY = Deno.env.get("LIBRETRANSLATE_API_KEY") || "";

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
  "it",
  "ru",
];

export type TranslationResult = {
  translated_text: string;
  source_lang: string;
  target_lang: string;
  detected_source_lang: string;
};

async function callLibreTranslate(
  endpoint: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${LIBRETRANSLATE_URL.replace(/\/translate$|\/detect$/, "")}${endpoint}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (LIBRETRANSLATE_API_KEY) {
    headers["Authorization"] = `Bearer ${LIBRETRANSLATE_API_KEY}`;
  }
  return await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

export async function translateText(
  text: string,
  sourceLang: string = "auto",
  targetLang: string = "en",
): Promise<TranslationResult | null> {
  try {
    const res = await callLibreTranslate("/translate", {
      q: text,
      source: sourceLang,
      target: targetLang,
      format: "text",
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

export async function detectLanguage(text: string): Promise<string | null> {
  try {
    const res = await callLibreTranslate("/detect", {
      q: text,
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
