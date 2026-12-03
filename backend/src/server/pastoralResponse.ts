interface SimpleVerse {
  reference: string;
  text: string;
  themes: string[];
}

const VERSES: SimpleVerse[] = [
  { reference: 'Philippians 4:6-7', text: 'Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.', themes: ['anxiety', 'worry', 'fear', 'stress', 'overwhelm'] },
  { reference: '1 Peter 5:7', text: 'Cast all your anxiety on him because he cares for you.', themes: ['anxiety', 'care', 'burden'] },
  { reference: 'Psalm 34:18', text: 'The Lord is close to the brokenhearted and saves those who are crushed in spirit.', themes: ['grief', 'loss', 'sad', 'broken'] },
  { reference: 'Psalm 46:1', text: 'God is our refuge and strength, an ever-present help in trouble.', themes: ['trouble', 'fear', 'strength', 'refuge'] },
  { reference: 'Matthew 11:28', text: 'Come to me, all you who are weary and burdened, and I will give you rest.', themes: ['weary', 'burden', 'rest', 'exhausted'] },
  { reference: 'Psalm 23:4', text: 'Even though I walk through the darkest valley, I will fear no evil, for you are with them.', themes: ['grief', 'fear', 'death', 'alone'] },
  { reference: 'Jeremiah 29:11', text: 'For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.', themes: ['hope', 'future', 'direction', 'plans'] },
  { reference: 'Romans 8:28', text: 'And we know that in all things God works for the good of those who love him.', themes: ['hope', 'purpose', 'hard', 'struggle'] },
  { reference: 'Psalm 30:5', text: 'Weeping may stay for the night, but rejoicing comes in the morning.', themes: ['grief', 'sad', 'hope'] },
  { reference: 'John 14:27', text: 'Peace I leave with you; my peace I give you.', themes: ['peace', 'fear', 'troubled', 'afraid'] },
  { reference: 'Colossians 3:13', text: 'Bear with each other and forgive one another if any of you has a grievance against someone.', themes: ['family', 'forgiveness', 'conflict'] },
  { reference: 'Philippians 4:19', text: 'And my God will meet all your needs according to the riches of his glory in Christ Jesus.', themes: ['finances', 'provision', 'need'] },
  { reference: 'Proverbs 3:5-6', text: 'Trust in the Lord with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight.', themes: ['faith', 'trust', 'direction'] },
  { reference: 'Psalm 147:3', text: 'He heals the brokenhearted and binds up their wounds.', themes: ['health', 'healing'] },
];

const PRAYERS: Record<string, string> = {
  anxiety: 'Lord, calm the worry in their heart. Grant them peace that surpasses understanding and rest for their soul.',
  grief: 'Lord, draw near to the brokenhearted. Comfort them in their loss and remind them they are not alone.',
  health: 'Lord, bring healing and strength. Sustain their body and mind, and be their refuge in trouble.',
  family: 'Lord, bring peace and forgiveness to their relationships. Guide them in love and patience.',
  finances: 'Lord, be their provider. Ease the pressure they carry and guide their steps forward.',
  faith: 'Lord, strengthen their trust in You. Give them wisdom and direction for the path ahead.',
  other: 'Lord, hear this prayer. Hold them close and give them comfort, wisdom, and peace.',
};

function pickTheme(text: string): string {
  const lower = text.toLowerCase();
  let best: SimpleVerse | null = null;
  let bestScore = 0;
  for (const v of VERSES) {
    let score = 0;
    for (const t of v.themes) {
      if (lower.includes(t)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  if (!best || bestScore === 0) return 'other';
  return best.themes[0];
}

export function getPastoralResponse(text: string): {
  verse: { reference: string; text: string } | null;
  prayer: string;
} {
  const theme = pickTheme(text);
  const verse = VERSES.find((v) => v.themes.includes(theme));
  const prayer = PRAYERS[theme] || PRAYERS.other;
  return {
    verse: verse ? { reference: verse.reference, text: verse.text } : null,
    prayer,
  };
}
