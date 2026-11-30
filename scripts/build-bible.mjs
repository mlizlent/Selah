#!/usr/bin/env node
/**
 * Build script to split kjv.json into static chapter files
 * Reads kjv.json from project root and outputs minified JSON files to public/bible/kjv/
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const KJV_SOURCE = path.join(PROJECT_ROOT, 'kjv.json');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'frontend', 'public', 'bible', 'kjv');

// Book metadata for manifest
const BOOK_METADATA = [
  { name: 'Genesis', slug: 'gen', bookId: 1, testament: 'OT', chapters: 50 },
  { name: 'Exodus', slug: 'exo', bookId: 2, testament: 'OT', chapters: 40 },
  { name: 'Leviticus', slug: 'lev', bookId: 3, testament: 'OT', chapters: 27 },
  { name: 'Numbers', slug: 'num', bookId: 4, testament: 'OT', chapters: 36 },
  { name: 'Deuteronomy', slug: 'deu', bookId: 5, testament: 'OT', chapters: 34 },
  { name: 'Joshua', slug: 'jos', bookId: 6, testament: 'OT', chapters: 24 },
  { name: 'Judges', slug: 'jdg', bookId: 7, testament: 'OT', chapters: 21 },
  { name: 'Ruth', slug: 'rut', bookId: 8, testament: 'OT', chapters: 4 },
  { name: '1 Samuel', slug: '1sa', bookId: 9, testament: 'OT', chapters: 31 },
  { name: '2 Samuel', slug: '2sa', bookId: 10, testament: 'OT', chapters: 24 },
  { name: '1 Kings', slug: '1ki', bookId: 11, testament: 'OT', chapters: 22 },
  { name: '2 Kings', slug: '2ki', bookId: 12, testament: 'OT', chapters: 25 },
  { name: '1 Chronicles', slug: '1ch', bookId: 13, testament: 'OT', chapters: 29 },
  { name: '2 Chronicles', slug: '2ch', bookId: 14, testament: 'OT', chapters: 36 },
  { name: 'Ezra', slug: 'ezr', bookId: 15, testament: 'OT', chapters: 10 },
  { name: 'Nehemiah', slug: 'neh', bookId: 16, testament: 'OT', chapters: 13 },
  { name: 'Esther', slug: 'est', bookId: 17, testament: 'OT', chapters: 10 },
  { name: 'Job', slug: 'job', bookId: 18, testament: 'OT', chapters: 42 },
  { name: 'Psalm', slug: 'psa', bookId: 19, testament: 'OT', chapters: 150 },
  { name: 'Proverbs', slug: 'pro', bookId: 20, testament: 'OT', chapters: 31 },
  { name: 'Ecclesiastes', slug: 'ecc', bookId: 21, testament: 'OT', chapters: 12 },
  { name: 'Song of Solomon', slug: 'sng', bookId: 22, testament: 'OT', chapters: 8 },
  { name: 'Isaiah', slug: 'isa', bookId: 23, testament: 'OT', chapters: 66 },
  { name: 'Jeremiah', slug: 'jer', bookId: 24, testament: 'OT', chapters: 52 },
  { name: 'Lamentations', slug: 'lam', bookId: 25, testament: 'OT', chapters: 5 },
  { name: 'Ezekiel', slug: 'ezk', bookId: 26, testament: 'OT', chapters: 48 },
  { name: 'Daniel', slug: 'dan', bookId: 27, testament: 'OT', chapters: 12 },
  { name: 'Hosea', slug: 'hos', bookId: 28, testament: 'OT', chapters: 14 },
  { name: 'Joel', slug: 'jol', bookId: 29, testament: 'OT', chapters: 3 },
  { name: 'Amos', slug: 'amo', bookId: 30, testament: 'OT', chapters: 9 },
  { name: 'Obadiah', slug: 'oba', bookId: 31, testament: 'OT', chapters: 1 },
  { name: 'Jonah', slug: 'jon', bookId: 32, testament: 'OT', chapters: 4 },
  { name: 'Micah', slug: 'mic', bookId: 33, testament: 'OT', chapters: 7 },
  { name: 'Nahum', slug: 'nam', bookId: 34, testament: 'OT', chapters: 3 },
  { name: 'Habakkuk', slug: 'hab', bookId: 35, testament: 'OT', chapters: 3 },
  { name: 'Zephaniah', slug: 'zep', bookId: 36, testament: 'OT', chapters: 3 },
  { name: 'Haggai', slug: 'hag', bookId: 37, testament: 'OT', chapters: 2 },
  { name: 'Zechariah', slug: 'zec', bookId: 38, testament: 'OT', chapters: 14 },
  { name: 'Malachi', slug: 'mal', bookId: 39, testament: 'OT', chapters: 4 },
  { name: 'Matthew', slug: 'mat', bookId: 40, testament: 'NT', chapters: 28 },
  { name: 'Mark', slug: 'mrk', bookId: 41, testament: 'NT', chapters: 16 },
  { name: 'Luke', slug: 'luk', bookId: 42, testament: 'NT', chapters: 24 },
  { name: 'John', slug: 'jhn', bookId: 43, testament: 'NT', chapters: 21 },
  { name: 'Acts', slug: 'act', bookId: 44, testament: 'NT', chapters: 28 },
  { name: 'Romans', slug: 'rom', bookId: 45, testament: 'NT', chapters: 16 },
  { name: '1 Corinthians', slug: '1co', bookId: 46, testament: 'NT', chapters: 16 },
  { name: '2 Corinthians', slug: '2co', bookId: 47, testament: 'NT', chapters: 13 },
  { name: 'Galatians', slug: 'gal', bookId: 48, testament: 'NT', chapters: 6 },
  { name: 'Ephesians', slug: 'eph', bookId: 49, testament: 'NT', chapters: 6 },
  { name: 'Philippians', slug: 'php', bookId: 50, testament: 'NT', chapters: 4 },
  { name: 'Colossians', slug: 'col', bookId: 51, testament: 'NT', chapters: 4 },
  { name: '1 Thessalonians', slug: '1th', bookId: 52, testament: 'NT', chapters: 5 },
  { name: '2 Thessalonians', slug: '2th', bookId: 53, testament: 'NT', chapters: 3 },
  { name: '1 Timothy', slug: '1ti', bookId: 54, testament: 'NT', chapters: 6 },
  { name: '2 Timothy', slug: '2ti', bookId: 55, testament: 'NT', chapters: 4 },
  { name: 'Titus', slug: 'tit', bookId: 56, testament: 'NT', chapters: 3 },
  { name: 'Philemon', slug: 'phm', bookId: 57, testament: 'NT', chapters: 1 },
  { name: 'Hebrews', slug: 'heb', bookId: 58, testament: 'NT', chapters: 13 },
  { name: 'James', slug: 'jas', bookId: 59, testament: 'NT', chapters: 5 },
  { name: '1 Peter', slug: '1pe', bookId: 60, testament: 'NT', chapters: 5 },
  { name: '2 Peter', slug: '2pe', bookId: 61, testament: 'NT', chapters: 3 },
  { name: '1 John', slug: '1jn', bookId: 62, testament: 'NT', chapters: 5 },
  { name: '2 John', slug: '2jn', bookId: 63, testament: 'NT', chapters: 1 },
  { name: '3 John', slug: '3jn', bookId: 64, testament: 'NT', chapters: 1 },
  { name: 'Jude', slug: 'jud', bookId: 65, testament: 'NT', chapters: 1 },
  { name: 'Revelation', slug: 'rev', bookId: 66, testament: 'NT', chapters: 22 },
];

function slugify(name) {
  return name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .replace(/^1/, '1')
    .replace(/^2/, '2')
    .replace(/^3/, '3');
}

function getBookSlug(name) {
  const book = BOOK_METADATA.find(b => b.name === name);
  return book?.slug || slugify(name);
}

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
  const verses = JSON.parse(rawData);
  console.log(`   Loaded ${verses.length} verses`);

  // Group verses by book and chapter
  const chaptersMap = new Map();
  
  for (const verse of verses) {
    const bookName = verse.book_name || verse.book;
    const chapter = verse.chapter;
    const verseNum = verse.verse;
    const text = verse.text;
    
    if (!bookName || !chapter || !verseNum || !text) {
      continue;
    }
    
    const bookSlug = getBookSlug(bookName);
    const key = `${bookSlug}:${chapter}`;
    
    if (!chaptersMap.has(key)) {
      chaptersMap.set(key, {
        book: bookName,
        chapter: Number(chapter),
        verses: []
      });
    }
    
    chaptersMap.get(key).verses.push({
      verse: Number(verseNum),
      text: text.trim()
    });
  }

  // Sort verses within each chapter
  for (const [, chapterData] of chaptersMap) {
    chapterData.verses.sort((a, b) => a.verse - b.verse);
  }

  // Create output directory
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Write chapter files
  console.log('📁 Writing chapter files...');
  let chapterCount = 0;
  
  for (const [key, chapterData] of chaptersMap) {
    const [bookSlug] = key.split(':');
    const bookDir = path.join(OUTPUT_DIR, bookSlug);
    
    if (!fs.existsSync(bookDir)) {
      fs.mkdirSync(bookDir, { recursive: true });
    }
    
    const chapterFile = path.join(bookDir, `${chapterData.chapter}.json`);
    const output = {
      version: 'kjv',
      book: chapterData.book,
      englishName: chapterData.book,
      chapter: chapterData.chapter,
      verses: chapterData.verses
    };
    
    fs.writeFileSync(chapterFile, JSON.stringify(output));
    chapterCount++;
  }
  
  console.log(`   Written ${chapterCount} chapter files`);

  // Generate manifest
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
    version: 'kjv',
    name: 'King James Version',
    language: 'en',
    license: 'Public Domain',
    books: manifestBooks
  };

  const manifestPath = path.join(OUTPUT_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`   Written manifest.json`);

  console.log('✅ Build complete!');
  console.log(`   Output directory: ${OUTPUT_DIR}`);
  console.log(`   Chapters: ${chapterCount}`);
  console.log(`   Books: ${manifestBooks.length}`);
}

main().catch(err => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});