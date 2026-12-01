export interface BibleBook {
  name: string;
  abbrev: string;
  slug: string;
  bookId: number;
  chapters: number;
  testament: 'OT' | 'NT';
}

export const BIBLE_BOOKS: BibleBook[] = [
  { name: 'Genesis', abbrev: 'GEN', slug: 'gen', bookId: 1, chapters: 50, testament: 'OT' },
  { name: 'Exodus', abbrev: 'EXO', slug: 'exo', bookId: 2, chapters: 40, testament: 'OT' },
  { name: 'Leviticus', abbrev: 'LEV', slug: 'lev', bookId: 3, chapters: 27, testament: 'OT' },
  { name: 'Numbers', abbrev: 'NUM', slug: 'num', bookId: 4, chapters: 36, testament: 'OT' },
  { name: 'Deuteronomy', abbrev: 'DEU', slug: 'deu', bookId: 5, chapters: 34, testament: 'OT' },
  { name: 'Joshua', abbrev: 'JOS', slug: 'jos', bookId: 6, chapters: 24, testament: 'OT' },
  { name: 'Judges', abbrev: 'JDG', slug: 'jdg', bookId: 7, chapters: 21, testament: 'OT' },
  { name: 'Ruth', abbrev: 'RUT', slug: 'rut', bookId: 8, chapters: 4, testament: 'OT' },
  { name: '1 Samuel', abbrev: '1SA', slug: '1sa', bookId: 9, chapters: 31, testament: 'OT' },
  { name: '2 Samuel', abbrev: '2SA', slug: '2sa', bookId: 10, chapters: 24, testament: 'OT' },
  { name: '1 Kings', abbrev: '1KI', slug: '1ki', bookId: 11, chapters: 22, testament: 'OT' },
  { name: '2 Kings', abbrev: '2KI', slug: '2ki', bookId: 12, chapters: 25, testament: 'OT' },
  { name: '1 Chronicles', abbrev: '1CH', slug: '1ch', bookId: 13, chapters: 29, testament: 'OT' },
  { name: '2 Chronicles', abbrev: '2CH', slug: '2ch', bookId: 14, chapters: 36, testament: 'OT' },
  { name: 'Ezra', abbrev: 'EZR', slug: 'ezr', bookId: 15, chapters: 10, testament: 'OT' },
  { name: 'Nehemiah', abbrev: 'NEH', slug: 'neh', bookId: 16, chapters: 13, testament: 'OT' },
  { name: 'Esther', abbrev: 'EST', slug: 'est', bookId: 17, chapters: 10, testament: 'OT' },
  { name: 'Job', abbrev: 'JOB', slug: 'job', bookId: 18, chapters: 42, testament: 'OT' },
  { name: 'Psalm', abbrev: 'PSA', slug: 'psa', bookId: 19, chapters: 150, testament: 'OT' },
  { name: 'Proverbs', abbrev: 'PRO', slug: 'pro', bookId: 20, chapters: 31, testament: 'OT' },
  { name: 'Ecclesiastes', abbrev: 'ECC', slug: 'ecc', bookId: 21, chapters: 12, testament: 'OT' },
  { name: 'Song of Solomon', abbrev: 'SNG', slug: 'sng', bookId: 22, chapters: 8, testament: 'OT' },
  { name: 'Isaiah', abbrev: 'ISA', slug: 'isa', bookId: 23, chapters: 66, testament: 'OT' },
  { name: 'Jeremiah', abbrev: 'JER', slug: 'jer', bookId: 24, chapters: 52, testament: 'OT' },
  { name: 'Lamentations', abbrev: 'LAM', slug: 'lam', bookId: 25, chapters: 5, testament: 'OT' },
  { name: 'Ezekiel', abbrev: 'EZK', slug: 'ezk', bookId: 26, chapters: 48, testament: 'OT' },
  { name: 'Daniel', abbrev: 'DAN', slug: 'dan', bookId: 27, chapters: 12, testament: 'OT' },
  { name: 'Hosea', abbrev: 'HOS', slug: 'hos', bookId: 28, chapters: 14, testament: 'OT' },
  { name: 'Joel', abbrev: 'JOL', slug: 'jol', bookId: 29, chapters: 3, testament: 'OT' },
  { name: 'Amos', abbrev: 'AMO', slug: 'amo', bookId: 30, chapters: 9, testament: 'OT' },
  { name: 'Obadiah', abbrev: 'OBA', slug: 'oba', bookId: 31, chapters: 1, testament: 'OT' },
  { name: 'Jonah', abbrev: 'JON', slug: 'jon', bookId: 32, chapters: 4, testament: 'OT' },
  { name: 'Micah', abbrev: 'MIC', slug: 'mic', bookId: 33, chapters: 7, testament: 'OT' },
  { name: 'Nahum', abbrev: 'NAM', slug: 'nam', bookId: 34, chapters: 3, testament: 'OT' },
  { name: 'Habakkuk', abbrev: 'HAB', slug: 'hab', bookId: 35, chapters: 3, testament: 'OT' },
  { name: 'Zephaniah', abbrev: 'ZEP', slug: 'zep', bookId: 36, chapters: 3, testament: 'OT' },
  { name: 'Haggai', abbrev: 'HAG', slug: 'hag', bookId: 37, chapters: 2, testament: 'OT' },
  { name: 'Zechariah', abbrev: 'ZEC', slug: 'zec', bookId: 38, chapters: 14, testament: 'OT' },
  { name: 'Malachi', abbrev: 'MAL', slug: 'mal', bookId: 39, chapters: 4, testament: 'OT' },
  { name: 'Matthew', abbrev: 'MAT', slug: 'mat', bookId: 40, chapters: 28, testament: 'NT' },
  { name: 'Mark', abbrev: 'MRK', slug: 'mrk', bookId: 41, chapters: 16, testament: 'NT' },
  { name: 'Luke', abbrev: 'LUK', slug: 'luk', bookId: 42, chapters: 24, testament: 'NT' },
  { name: 'John', abbrev: 'JHN', slug: 'jhn', bookId: 43, chapters: 21, testament: 'NT' },
  { name: 'Acts', abbrev: 'ACT', slug: 'act', bookId: 44, chapters: 28, testament: 'NT' },
  { name: 'Romans', abbrev: 'ROM', slug: 'rom', bookId: 45, chapters: 16, testament: 'NT' },
  { name: '1 Corinthians', abbrev: '1CO', slug: '1co', bookId: 46, chapters: 16, testament: 'NT' },
  { name: '2 Corinthians', abbrev: '2CO', slug: '2co', bookId: 47, chapters: 13, testament: 'NT' },
  { name: 'Galatians', abbrev: 'GAL', slug: 'gal', bookId: 48, chapters: 6, testament: 'NT' },
  { name: 'Ephesians', abbrev: 'EPH', slug: 'eph', bookId: 49, chapters: 6, testament: 'NT' },
  { name: 'Philippians', abbrev: 'PHP', slug: 'php', bookId: 50, chapters: 4, testament: 'NT' },
  { name: 'Colossians', abbrev: 'COL', slug: 'col', bookId: 51, chapters: 4, testament: 'NT' },
  { name: '1 Thessalonians', abbrev: '1TH', slug: '1th', bookId: 52, chapters: 5, testament: 'NT' },
  { name: '2 Thessalonians', abbrev: '2TH', slug: '2th', bookId: 53, chapters: 3, testament: 'NT' },
  { name: '1 Timothy', abbrev: '1TI', slug: '1ti', bookId: 54, chapters: 6, testament: 'NT' },
  { name: '2 Timothy', abbrev: '2TI', slug: '2ti', bookId: 55, chapters: 4, testament: 'NT' },
  { name: 'Titus', abbrev: 'TIT', slug: 'tit', bookId: 56, chapters: 3, testament: 'NT' },
  { name: 'Philemon', abbrev: 'PHM', slug: 'phm', bookId: 57, chapters: 1, testament: 'NT' },
  { name: 'Hebrews', abbrev: 'HEB', slug: 'heb', bookId: 58, chapters: 13, testament: 'NT' },
  { name: 'James', abbrev: 'JAS', slug: 'jas', bookId: 59, chapters: 5, testament: 'NT' },
  { name: '1 Peter', abbrev: '1PE', slug: '1pe', bookId: 60, chapters: 5, testament: 'NT' },
  { name: '2 Peter', abbrev: '2PE', slug: '2pe', bookId: 61, chapters: 3, testament: 'NT' },
  { name: '1 John', abbrev: '1JN', slug: '1jn', bookId: 62, chapters: 5, testament: 'NT' },
  { name: '2 John', abbrev: '2JN', slug: '2jn', bookId: 63, chapters: 1, testament: 'NT' },
  { name: '3 John', abbrev: '3JN', slug: '3jn', bookId: 64, chapters: 1, testament: 'NT' },
  { name: 'Jude', abbrev: 'JUD', slug: 'jud', bookId: 65, chapters: 1, testament: 'NT' },
  { name: 'Revelation', abbrev: 'REV', slug: 'rev', bookId: 66, chapters: 22, testament: 'NT' },
];

export interface BibleVerse {
  verse: number;
  text: string;
}

export interface BibleChapter {
  version: string;
  book: string;
  englishName: string;
  chapter: number;
  verses: BibleVerse[];
}

export interface BibleManifest {
  version: string;
  name: string;
  language: string;
  license: string;
  books: Array<{
    book: string;
    slug: string;
    bookId: number;
    englishName: string;
    testament: 'OT' | 'NT';
    chapterCount: number;
  }>;
}

export interface BibleTranslation {
  id: string;
  label: string;
  short: string;
}

export const BIBLE_TRANSLATIONS: BibleTranslation[] = [
  { id: 'kjv', label: 'King James Version', short: 'KJV' },
  { id: 'web', label: 'World English Bible', short: 'WEB' },
  { id: 'bsb', label: 'Berean Standard Bible', short: 'BSB' },
  { id: 'swahili', label: 'Swahili (Biblia Takatifu)', short: 'SWA' },
];

export type BibleErrorCode =
  | 'OFFLINE'
  | 'NOT_FOUND'
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_BOOK'
  | 'INVALID_REFERENCE'
  | 'TRANSLATION_UNSUPPORTED'
  | 'NO_VERSES_FOUND';

export class BibleError extends Error {
  constructor(
    public readonly code: BibleErrorCode,
    message: string,
    public readonly originalError?: Error
  ) {
    super(message);
    this.name = 'BibleError';
  }

  static fromResponse(response: Response, url: string): BibleError {
    if (response.status === 404) {
      return new BibleError('NOT_FOUND', 'Scripture passage not found. It may not exist in this translation.', undefined);
    }
    if (response.status >= 500) {
      return new BibleError('NETWORK_ERROR', 'Server error while loading Scripture. Please try again in a moment.', undefined);
    }
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return new BibleError('INVALID_RESPONSE', 'We couldn\'t load this Scripture passage right now. Please try again in a moment.', undefined);
    }
    return new BibleError('NETWORK_ERROR', `Failed to load ${url}: ${response.statusText}`, undefined);
  }

  static offline(): BibleError {
    return new BibleError('OFFLINE', 'You appear to be offline. Connect to the internet to load this chapter, or open a previously read chapter.', undefined);
  }

  static networkError(originalError: Error): BibleError {
    return new BibleError('NETWORK_ERROR', 'We couldn\'t load this Scripture passage right now. Please try again in a moment.', originalError);
  }

  static unknownBook(book: string): BibleError {
    return new BibleError('UNKNOWN_BOOK', `Unknown book: ${book}`, undefined);
  }

  static invalidReference(ref: string): BibleError {
    return new BibleError('INVALID_REFERENCE', `Could not understand reference "${ref}". Try "John 3:16" or "Psalm 23".`, undefined);
  }

  static translationUnsupported(translationId: string): BibleError {
    return new BibleError('TRANSLATION_UNSUPPORTED', `Translation ${translationId} not available locally. Only KJV is supported.`, undefined);
  }

  static noVersesFound(ref: string): BibleError {
    return new BibleError('NO_VERSES_FOUND', `No verses found for "${ref}"`, undefined);
  }
}

const BIBLE_BASE_URL = '/bible';

const manifestCache = new Map<string, BibleManifest>();
const chapterCache = new Map<string, BibleChapter>();
const CACHE_PREFIX = 'selah-bible-';

function getCacheKey(version: string, bookSlug: string, chapter: number): string {
  return `${version}:${bookSlug}:${chapter}`;
}

function getManifestCacheKey(version: string): string {
  return `manifest:${version}`;
}

function loadFromStorage<T>(key: string): T | null {
  try {
    const stored = localStorage.getItem(CACHE_PREFIX + key);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.timestamp && Date.now() - parsed.timestamp < 31536000000) {
        return parsed.data;
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveToStorage(key: string, data: unknown): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
  } catch {
    // ignore storage errors (quota exceeded, etc.)
  }
}

async function fetchWithCache<T>(url: string, cacheKey: string, memoryCache: Map<string, T>): Promise<T> {
  // Check memory cache first
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)!;
  }

  // Check localStorage
  const cached = loadFromStorage<T>(cacheKey);
  if (cached) {
    memoryCache.set(cacheKey, cached);
    return cached;
  }

  // Fetch from network
  let response: Response;
  try {
    response = await fetch(url);
  } catch (err) {
    // Network error (offline, DNS, etc.)
    if (!navigator.onLine) {
      throw BibleError.offline();
    }
    throw BibleError.networkError(err instanceof Error ? err : new Error(String(err)));
  }

  if (!response.ok) {
    throw BibleError.fromResponse(response, url);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw BibleError.fromResponse(response, url);
  }

  let data: T;
  try {
    data = await response.json();
  } catch (err) {
    throw new BibleError('INVALID_RESPONSE', 'We couldn\'t load this Scripture passage right now. Please try again in a moment.', err instanceof Error ? err : new Error(String(err)));
  }

  // Cache in memory and localStorage
  memoryCache.set(cacheKey, data);
  saveToStorage(cacheKey, data);

  return data;
}

export function getTranslation(id: string): BibleTranslation {
  return BIBLE_TRANSLATIONS.find((t) => t.id === id) ?? BIBLE_TRANSLATIONS[0];
}

export async function getAvailableVersions(): Promise<BibleTranslation[]> {
  return BIBLE_TRANSLATIONS;
}

export async function getManifest(version = 'kjv'): Promise<BibleManifest> {
  const cacheKey = getManifestCacheKey(version);
  return fetchWithCache<BibleManifest>(
    `${BIBLE_BASE_URL}/${version}/manifest.json`,
    cacheKey,
    manifestCache
  );
}

export async function getChapter(
  version: string,
  bookSlug: string,
  chapter: number
): Promise<BibleChapter> {
  const cacheKey = getCacheKey(version, bookSlug, chapter);
  return fetchWithCache<BibleChapter>(
    `${BIBLE_BASE_URL}/${version}/${bookSlug}/${chapter}.json`,
    cacheKey,
    chapterCache
  );
}

export async function fetchChapter(
  book: string,
  chapter: number,
  translationId = 'kjv'
): Promise<BibleVerse[]> {
  const b = findBook(book);
  if (!b) throw BibleError.unknownBook(book);
  
  // For now, only kjv is supported locally
  if (translationId !== 'kjv') {
    throw BibleError.translationUnsupported(translationId);
  }
  
  const chapterData = await getChapter(translationId, b.slug, chapter);
  return chapterData.verses;
}

export async function fetchReference(
  ref: string,
  translationId = 'kjv'
): Promise<BibleVerse[]> {
  const parsed = parseReference(ref);
  if (!parsed) throw BibleError.invalidReference(ref);
  const b = findBook(parsed.book);
  if (!b) throw BibleError.unknownBook(parsed.book);
  
  if (translationId !== 'kjv') {
    throw BibleError.translationUnsupported(translationId);
  }
  
  const chapterData = await getChapter(translationId, b.slug, parsed.chapter);
  let verses = chapterData.verses;
  
  if (parsed.verse != null) {
    const start = parsed.verse;
    const end = parsed.endVerse ?? parsed.verse;
    verses = verses.filter((v) => v.verse >= start && v.verse <= end);
  }
  
  if (verses.length === 0) throw BibleError.noVersesFound(ref);
  return verses;
}

export function findBook(query: string): BibleBook | undefined {
  const q = query.trim().toLowerCase();
  return BIBLE_BOOKS.find(
    (b) =>
      b.name.toLowerCase() === q ||
      b.abbrev.toLowerCase() === q ||
      b.slug.toLowerCase() === q ||
      b.name.toLowerCase().startsWith(q),
  );
}

export function parseReference(input: string): { book: string; chapter: number; verse?: number; endVerse?: number } | null {
  const match = input.trim().match(/^([\d]?\s?[A-Za-z]+)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
  if (!match) return null;
  const [, bookName, ch, v, ev] = match;
  const book = findBook(bookName);
  if (!book) return null;
  return {
    book: book.name,
    chapter: parseInt(ch, 10),
    verse: v ? parseInt(v, 10) : undefined,
    endVerse: ev ? parseInt(ev, 10) : undefined,
  };
}

export function clearBibleCache(): void {
  manifestCache.clear();
  chapterCache.clear();
  try {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(CACHE_PREFIX));
    keys.forEach(k => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}