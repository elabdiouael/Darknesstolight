import { ApiError } from "./auth";

const ALQURAN_CLOUD_BASE_URL = "https://api.alquran.cloud/v1";
const QURAN_COM_V4_BASE_URL = "https://api.quran.com/api/v4";
const EDITIONS_RE = /^[a-z0-9._-]+(,[a-z0-9._-]+){0,5}$/;
const LANGUAGE_RE = /^[a-z]{2,3}$/;

let recitersMemoryCache: { expires: number; data: Record<string, unknown>[] } | null = null;

async function fetchJson(url: string, cacheSeconds = 86400): Promise<unknown> {
  const res = await fetch(url, cacheSeconds > 0 ? { next: { revalidate: cacheSeconds } } : { cache: "no-store" });
  if (!res.ok) {
    throw new ApiError(res.status === 404 ? 404 : 502, `Upstream Quran API error (${res.status})`);
  }
  return res.json();
}

export async function getAllSurahs() {
  const data = (await fetchJson(`${ALQURAN_CLOUD_BASE_URL}/surah`)) as { data?: unknown[] };
  return Array.isArray(data?.data) ? data.data : [];
}

export async function getSurahWithAudio(surahNumber: number, audioEdition: string) {
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/surah/${surahNumber}/${encodeURIComponent(audioEdition)}`);
}

export async function getSurahWithTafsir(surahNumber: number, tafsirEdition: string) {
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/surah/${surahNumber}/${encodeURIComponent(tafsirEdition)}`);
}

export async function getSpecificAyah(surahNumber: number, ayahNumber: number, edition = "ar.alafasy") {
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/ayah/${surahNumber}:${ayahNumber}/${encodeURIComponent(edition)}`);
}

export async function getAyahWordByWord(surahNumber: number, ayahNumber: number, language = "en") {
  const lang = LANGUAGE_RE.test(language) ? language : "en";
  const verseKey = `${surahNumber}:${ayahNumber}`;
  return fetchJson(
    `${QURAN_COM_V4_BASE_URL}/verses/by_key/${verseKey}?words=true&word_fields=text_uthmani,transliteration,position&audio=7&language=${lang}`,
  );
}

export async function searchQuran(keyword: string) {
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/search/${encodeURIComponent(keyword)}/all/en.sahih`, 3600);
}

export async function getRandomAyah() {
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/ayah/random/ar.alafasy`, 0);
}

export async function getPopularReciters() {
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/edition?format=audio&language=ar&type=versebyverse`);
}

export async function getAudioReciters() {
  if (recitersMemoryCache && recitersMemoryCache.expires > Date.now()) {
    return recitersMemoryCache.data;
  }

  const response = (await fetchJson(`${ALQURAN_CLOUD_BASE_URL}/edition?format=audio&type=versebyverse`)) as {
    data?: Record<string, unknown>[];
  };
  const editions = Array.isArray(response?.data) ? response.data : [];

  const resolved = await Promise.all(
    editions.map(async (e) => {
      const id = String(e.identifier ?? "");
      if (!id) return null;
      try {
        const ayah = (await fetchJson(`${ALQURAN_CLOUD_BASE_URL}/ayah/1/${encodeURIComponent(id)}`)) as {
          data?: { audio?: string };
        };
        const audio = ayah?.data?.audio ? String(ayah.data.audio) : null;
        if (!audio || !audio.endsWith("/1.mp3")) return null;
        return {
          id,
          name: e.name,
          englishName: e.englishName,
          language: e.language,
          url: `${audio.slice(0, -"1.mp3".length)}{n}.mp3`,
        };
      } catch {
        return null;
      }
    }),
  );

  const out = resolved.filter((x): x is NonNullable<typeof x> => x !== null);
  out.sort((a, b) => {
    const la = a.language === "ar" ? 0 : 1;
    const lb = b.language === "ar" ? 0 : 1;
    if (la !== lb) return la - lb;
    return String(a.englishName ?? "").localeCompare(String(b.englishName ?? ""));
  });

  if (out.length > 0) {
    recitersMemoryCache = { expires: Date.now() + 24 * 60 * 60 * 1000, data: out };
  }
  return out;
}

export async function getEditions(type: string) {
  const t = type === "tafsir" ? "tafsir" : "translation";
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/edition?format=text&type=${t}`);
}

export async function getAyahEditions(surahNumber: number, ayahNumber: number, editions: string) {
  if (surahNumber < 1 || surahNumber > 114 || ayahNumber < 1 || ayahNumber > 286 || !EDITIONS_RE.test(editions)) {
    throw new ApiError(400, "Invalid editions");
  }
  return fetchJson(`${ALQURAN_CLOUD_BASE_URL}/ayah/${surahNumber}:${ayahNumber}/editions/${editions}`);
}
