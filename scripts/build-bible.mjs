#!/usr/bin/env node
/**
 * Build script to split kjv.json into static chapter files
 * Reads kjv.json from project root and outputs minified JSON files to frontend/public/bible/kjv/
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const KJV_SOURCE = path.join(PROJECT_ROOT, 'kjv.json');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'frontend', 'public', 'bible', 'kjv');

// Book metadata for manifest - matches frontend/src/lib/bible.ts BIBLE_BOOKS
const BOOK_METADATA = [
  { name: 'Genesis', abbrev: 'GEN', slug: 'gen', bookId: 1, testament: 'OT', chapters: 50 },
  { name: 'Exodus', abbrev: 'EXO', slug: 'exo', bookId: 2, testament: 'OT', chapters: 40 },
  { name: 'Leviticus', abbrev: 'LEV', slug: 'lev', bookId: 3, testament: 'OT', chapters: 27 },
  { name: 'Numbers', abbrev: 'NUM', slug: 'num', bookId: 4, testament: 'OT', chapters: 36 },
  { name: 'Deuteronomy', abbrev: 'DEU', slug: 'deu', bookId: 5, testament: 'OT', chapters: 34 },
  { name: 'Joshua', abbrev: 'JOS', slug: 'jos', bookId: 6, testament: 'OT', chapters: 24 },
  { name: 'Judges', abbrev: 'JDG', slug: 'jdg', bookId: 7, testament: 'OT', chapters: 21 },
  { name: 'Ruth', abbrev: 'RUT', slug: 'rut', bookId: 8, testament: 'OT', chapters: 4 },
  { name: '1 Samuel', abbrev: '1SA', slug: '1sa', bookId: 9, testament: 'OT', chapters: 31 },
  { name: '2 Samuel', abbrev: '2SA', slug: '2sa', bookId: 10, testament: 'OT', chapters: 24 },
  { name: '1 Kings', abbrev: '1KI', slug: '1ki', bookId: 11, testament: 'OT', chapters: 22 },
  { name: '2 Kings', abbrev: '2KI', slug: '2ki', bookId: 12, testament: 'OT', chapters: 25 },
  { name: '1 Chronicles', abbrev: '1CH', slug: '1ch', bookId: 13, testament: 'OT', chapters: 29 },
  { name: '2 Chronicles', abbrev: '2CH', slug: '2ch', bookId: 14, testament: 'OT', chapters: 36 },
  { name: 'Ezra', abbrev: 'EZR', slug: 'ezr', bookId: 15, testament: 'OT', chapters: 10 },
  { name: 'Nehemiah', abbrev: 'NEH', slug: 'neh', bookId: 16, testament: 'OT', chapters: 13 },
  { name: 'Esther', abbrev: 'EST', slug: 'est', bookId: 17, testament: 'OT', chapters: 10 },
  { name: 'Job', abbrev: 'JOB', slug: 'job', bookId: 18, testament: 'OT', chapters: 42 },
  { name: 'Psalm', abbrev: 'PSA', slug: 'psa', bookId: 19, testament: 'OT', chapters: 150 },
  { name: 'Proverbs', abbrev: 'PRO', slug: 'pro', bookId: 20, testament: 'OT', chapters: 31 },
  { name: 'Ecclesiastes', abbrev: 'ECC', slug: 'ecc', bookId: 21, testament: 'OT', chapters: 12 },
  { name: 'Song of Solomon', abbrev: 'SNG', slug: 'sng', bookId: 22, testament: 'OT', chapters: 8 },
  { name: 'Isaiah', abbrev: 'ISA', slug: 'isa', bookId: 23, testament: 'OT', chapters: 66 },
  { name: 'Jeremiah', abbrev: 'JER', slug: 'jer', bookId: 24, testament: 'OT', chapters: 52 },
  { name: 'Lamentations', abbrev: 'LAM', slug: 'lam', bookId: 25, testament: 'OT', chapters: 5 },
  { name: 'Ezekiel', abbrev: 'EZK', slug: 'ezk', bookId: 26, testament: 'OT', chapters: 48 },
  { name: 'Daniel', abbrev: 'DAN', slug: 'dan', bookId: 27, testament: 'OT', chapters: 12 },
  { name: 'Hosea', abbrev: 'HOS', slug: 'hos', bookId: 28, testament: 'OT', chapters: 14 },
  { name: 'Joel', abbrev: 'JOL', slug: 'jol', bookId: 29, testament: 'OT', chapters: 3 },
  { name: 'Amos', abbrev: 'AMO', slug: 'amo', bookId: 30, testament: 'OT', chapters: 9 },
  { name: 'Obadiah', abbrev: 'OBA', slug: 'oba', bookId: 31, testament: 'OT', chapters: 1 },
  { name: 'Jonah', abbrev: 'JON', slug: 'jon', bookId: 32, testament: 'OT', chapters: 4 },
  { name: 'Micah', abbrev: 'MIC', slug: 'mic', bookId: 33, testament: 'OT', chapters: 7 },
  { name: 'Nahum', abbrev: 'NAM', slug: 'nam', bookId: 34, testament: 'OT', chapters: 3 },
  { name: 'Habakkuk', abbrev: 'HAB', slug: 'hab', bookId: 35, testament: 'OT', chapters: 3 },
  { name: 'Zephaniah', abbrev: 'ZEP', slug: 'zep', bookId: 36, testament: 'OT', chapters: 3 },
  { name: 'Haggai', abbrev: 'HAG', slug: 'hag', bookId: 37, testament: 'OT', chapters: 2 },
  { name: 'Zechariah', abbrev: 'ZEC', slug: 'zec', bookId: 38, testament: 'OT', chapters: 14 },
  { name: 'Malachi', abbrev: 'MAL', slug: 'mal', bookId: 39, testament: 'OT', chapters: 4 },
  { name: 'Matthew', abbrev: 'MAT', slug: 'mat', bookId: 40, testament: 'NT', chapters: 28 },
  { name: 'Mark', abbrev: 'MRK', slug: 'mrk', bookId: 41, testament: 'NT', chapters: 16 },
  { name: 'Luke', abbrev: 'LUK', slug: 'luk', bookId: 42, testament: 'NT', chapters: 24 },
  { name: 'John', abbrev: 'JHN', slug: 'jhn', bookId: 43, testament: 'NT', chapters: 21 },
  { name: 'Acts', abbrev: 'ACT', slug: 'act', bookId: 44, testament: 'NT', chapters: 28 },
  { name: 'Romans', abbrev: 'ROM', slug: 'rom', bookId: 45, testament: 'NT', chapters: 16 },
  { name: '1 Corinthians', abbrev: '1CO', slug: '1co', bookId: 46, testament: 'NT', chapters: 16 },
  { name: '2 Corinthians', abbrev: '2CO', slug: '2co', bookId: 47, testament: 'NT', chapters: 13 },
  { name: 'Galatians', abbrev: 'GAL', slug: 'gal', bookId: 48, testament: 'NT', chapters: 6 },
  { name: 'Ephesians', abbrev: 'EPH', slug: 'eph', bookId: 49, testament: 'NT', chapters: 6 },
  { name: 'Philippians', abbrev: 'PHP', slug: 'php', bookId: 50, testament: 'NT', chapters: 4 },
  { name: 'Colossians', abbrev: 'COL', slug: 'col', bookId: 51, testament: 'NT', chapters: 4 },
  { name: '1 Thessalonians', abbrev: '1TH', slug: '1th', bookId: 52, testament: 'NT', chapters: 5 },
  { name: '2 Thessalonians', abbrev: '2TH', slug: '2th', bookId: 53, testament: 'NT', chapters: 3 },
  { name: '1 Timothy', abbrev: '1TI', slug: '1ti', bookId: 54, testament: 'NT', chapters: 6 },
  { name: '2 Timothy', abbrev: '2TI', slug: '2ti', bookId: 55, testament: 'NT', chapters: 4 },
  { name: 'Titus', abbrev: 'TIT', slug: 'tit', bookId: 56, testament: 'NT', chapters: 3 },
  { name: 'Philemon', abbrev: 'PHM', slug: 'phm', bookId: 57, testament: 'NT', chapters: 1 },
  { name: 'Hebrews', abbrev: 'HEB', slug: 'heb', bookId: 58, testament: 'NT', chapters: 13 },
  { name: 'James', abbrev: 'JAS', slug: 'jas', bookId: 59, testament: 'NT', chapters: 5 },
  { name: '1 Peter', abbrev: '1PE', slug: '1pe', bookId: 60, testament: 'NT', chapters: 5 },
  { name: '2 Peter', abbrev: '2PE', slug: '2pe', bookId: 61, testament: 'NT', chapters: 3 },
  { name: '1 John', abbrev: '1JN', slug: '1jn', bookId: 62, testament: 'NT', chapters: 5 },
  { name: '2 John', abbrev: '2JN', slug: '2jn', bookId: 63, testament: 'NT', chapters: 1 },
  { name: '3 John', abbrev: '3JN', slug: '3jn', bookId: 64, testament: 'NT', chapters: 1 },
  { name: 'Jude', abbrev: 'JUD', slug: 'jud', bookId: 65, testament: 'NT', chapters: 1 },
  { name: 'Revelation', abbrev: 'REV', slug: 'rev', bookId: 66, testament: 'NT', chapters: 22 },
];

// Map from source book abbreviation to slug
const ABBREV_TO_SLUG = {
  'gen': 'gen',
  'exod': 'exo',
  'lev': 'lev',
  'num': 'num',
  'deut': 'deu',
  'josh': 'jos',
  'judg': 'jdg',
  'ruth': 'rut',
  '1sam': '1sa',
  '2sam': '2sa',
  '1kgs': '1ki',
  '2kgs': '2ki',
  '1chr': '1ch',
  '2chr': '2ch',
  'ezra': 'ezr',
  'neh': 'neh',
  'esth': 'est',
  'job': 'job',
  'ps': 'psa',
  'prov': 'pro',
  'eccl': 'ecc',
  'song': 'sng',
  'isa': 'isa',
  'jer': 'jer',
  'lam': 'lam',
  'ezek': 'ezk',
  'dan': 'dan',
  'hos': 'hos',
  'joel': 'jol',
  'amos': 'amo',
  'obad': 'oba',
  'jonah': 'jon',
  'mic': 'mic',
  'nah': 'nam',
  'hab': 'hab',
  'zeph': 'zep',
  'hag': 'hag',
  'zech': 'zec',
  'mal': 'mal',
  'matt': 'mat',
  'mark': 'mrk',
  'luke': 'luk',
  'john': 'jhn',
  'acts': 'act',
  'rom': 'rom',
  '1cor': '1co',
  '2cor': '2co',
  'gal': 'gal',
  'eph': 'eph',
  'phil': 'php',
  'col': 'col',
  '1thess': '1th',
  '2thess': '2th',
  '1tim': '1ti',
  '2tim': '2ti',
  'titus': 'tit',
  'phlm': 'phm',
  'heb': 'heb',
  'jas': 'jas',
  '1pet': '1pe',
  '2pet': '2pe',
  '1john': '1jn',
  '2john': '2jn',
  '3john': '3jn',
  'jude': 'jud',
  'rev': 'rev',
};

async function main() {
  console.log('🔨 Building Bible static files...');
  
  // Check if source file exists
  if (!fs.existsSync(KJV_SOURCE)) {
    console.error(`❌ Source file not found: ${KJV_SOURCE}`);
    console.log('Please place your kjv.json file in the project root.');
    process.exit(1);
  }

  console.log(`📖 Reading ${KJV_SOURCE}...`);
  const rawData = fs.readFileSync(KJV_SOURCE, 'utf-8');
  const sourceData = JSON.parse(rawData);
  console.log(`   Version: ${sourceData.version}`);
  console.log(`   Name: ${sourceData.name}`);
  console.log(`   Language: ${sourceData.language}`);
  console.log(`   License: ${sourceData.license}`);
  console.log(`   Books: ${sourceData.books.length}`);

  let totalVerses = 0;
  let totalChapters = 0;
  let chapterCount = 0;

  // Create output directory
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Process each book from source
  console.log('📁 Writing chapter files...');
  
  for (const sourceBook of sourceData.books) {
    const abbrev = sourceBook.book.toLowerCase();
    const bookSlug = ABBREV_TO_SLUG[abbrev];
    
    if (!bookSlug) {
      console.warn(`   ⚠️  Unknown book abbreviation: ${sourceBook.book} (${sourceBook.englishName})`);
      continue;
    }

    const bookDir = path.join(OUTPUT_DIR, bookSlug);
    if (!fs.existsSync(bookDir)) {
      fs.mkdirSync(bookDir, { recursive: true });
    }

    for (const sourceChapter of sourceBook.chapters) {
      const chapterNum = sourceChapter.chapter;
      const verses = sourceChapter.verses.map(v => ({
        verse: v.number,
        text: v.text.trim()
      }));

      const chapterFile = path.join(bookDir, `${chapterNum}.json`);
      const output = {
        version: sourceData.version,
        book: sourceBook.englishName,
        englishName: sourceBook.englishName,
        chapter: chapterNum,
        verses
      };
      
      fs.writeFileSync(chapterFile, JSON.stringify(output));
      chapterCount++;
      totalChapters++;
      totalVerses += verses.length;
    }
  }
  
  console.log(`   Written ${chapterCount} chapter files`);
  console.log(`   Total chapters: ${totalChapters}`);
  console.log(`   Total verses: ${totalVerses}`);

  // Generate manifest using BOOK_METADATA (canonical list)
  console.log('📋 Generating manifest...');
  const manifestBooks = BOOK_METADATA.map(b => ({
    book: b.name,
    slug: b.slug,
    bookId: b.bookId,
    englishName: b.name,
    testament: b.testament,
    chapterCount: b.chapters
  }));

  const manifest = {
    version: sourceData.version,
    name: sourceData.name,
    language: sourceData.language,
    license: sourceData.license,
    books: manifestBooks
  };

  const manifestPath = path.join(OUTPUT_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`   Written manifest.json`);

  // Generate search index (optional - for client-side search)
  console.log('🔍 Generating search index...');
  const searchIndex = [];
  for (const sourceBook of sourceData.books) {
    const abbrev = sourceBook.book.toLowerCase();
    const bookSlug = ABBREV_TO_SLUG[abbrev];
    if (!bookSlug) continue;
    
    for (const sourceChapter of sourceBook.chapters) {
      for (const verse of sourceChapter.verses) {
        searchIndex.push({
          book: sourceBook.englishName,
          slug: bookSlug,
          chapter: sourceChapter.chapter,
          verse: verse.number,
          text: verse.text.trim().toLowerCase()
        });
      }
    }
  }
  
  const searchIndexPath = path.join(OUTPUT_DIR, 'search-index.json');
  fs.writeFileSync(searchIndexPath, JSON.stringify(searchIndex));
  console.log(`   Written search-index.json (${searchIndex.length} entries)`);

  console.log('✅ Build complete!');
  console.log(`   Output directory: ${OUTPUT_DIR}`);
  console.log(`   Chapters: ${chapterCount}`);
  console.log(`   Books: ${manifestBooks.length}`);
  console.log(`   Total verses: ${totalVerses}`);
}

main().catch(err => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});