import { USE_MOCK } from './client';

export interface PlanDay {
  dayNumber: number;
  title: string;
  scriptureReference: string;
  reflection: string;
  prayerPrompt: string | null;
}

export interface ReadingPlan {
  id: string;
  title: string;
  description: string;
  theme: string;
  durationDays: number;
  status: 'not-started' | 'active' | 'paused' | 'completed';
  daysCompleted: number;
  startedAt: string | null;
  pausedAt: string | null;
  completedAt: string | null;
  days: Record<number, { completed: boolean; completedAt: string | null }>;
}

export interface DayView {
  plan: ReadingPlan;
  day: PlanDay;
  dayNumber: number;
  progress: { completed: number; total: number };
  prevDay: number | null;
  nextDay: number | null;
}

const SEED_PLANS: Omit<ReadingPlan, 'status' | 'daysCompleted' | 'startedAt' | 'pausedAt' | 'completedAt' | 'days'>[] = [
  {
    id: 'plan-peace',
    title: 'Peace in Every Season',
    description: 'A 7-day walk through Scripture on anxiety, rest, and the peace of God.',
    theme: 'anxiety',
    durationDays: 7,
  },
  {
    id: 'plan-grief',
    title: 'Comfort for the Grieving',
    description: 'Seven days of Scripture for those mourning what was loved.',
    theme: 'grief',
    durationDays: 7,
  },
  {
    id: 'plan-provision',
    title: 'Trusting God with Finances',
    description: 'A 5-day plan on provision, worry, and stewardship.',
    theme: 'finances',
    durationDays: 5,
  },
  {
    id: 'plan-guidance',
    title: 'Seeking Direction',
    description: 'Five days on discernment and trusting God’s guidance.',
    theme: 'faith',
    durationDays: 5,
  },
];

function seedPlan(template: typeof SEED_PLANS[0]): ReadingPlan {
  const days: Record<number, { completed: boolean; completedAt: string | null }> = {};
  for (let i = 1; i <= template.durationDays; i++) {
    days[i] = { completed: false, completedAt: null };
  }
  return { ...template, status: 'not-started', daysCompleted: 0, startedAt: null, pausedAt: null, completedAt: null, days };
}

const DAY_CONTENT: Record<string, Record<number, PlanDay>> = {
  'plan-peace': {
    1: { dayNumber: 1, title: 'Come to Me', scriptureReference: 'Matthew 11:28-30', reflection: 'Jesus invites the weary to lay down their burdens and find rest.', prayerPrompt: 'Tell Jesus what is weighing on you today.' },
    2: { dayNumber: 2, title: 'Cast Your Anxiety', scriptureReference: '1 Peter 5:7', reflection: 'God cares for you — you do not have to carry your anxiety alone.', prayerPrompt: 'Pray one sentence casting your worry on him.' },
    3: { dayNumber: 3, title: 'Peace That Guards', scriptureReference: 'Philippians 4:6-7', reflection: 'Prayer with thanksgiving brings a peace that surpasses understanding.', prayerPrompt: 'Make your requests known to God with thanksgiving.' },
    4: { dayNumber: 4, title: 'Be Still', scriptureReference: 'Psalm 46:1-3', reflection: 'God is our refuge and strength, an ever-present help in trouble.', prayerPrompt: 'Sit in silence for one minute, then pray.' },
    5: { dayNumber: 5, title: 'Do Not Fear', scriptureReference: 'Isaiah 41:10', reflection: 'God promises to strengthen, help, and uphold you.', prayerPrompt: 'Name one fear and surrender it in prayer.' },
    6: { dayNumber: 6, title: "The Lord's Peace", scriptureReference: 'John 14:27', reflection: 'Christ leaves a peace the world cannot give.', prayerPrompt: 'Ask for peace in a troubled part of your heart.' },
    7: { dayNumber: 7, title: 'Restored', scriptureReference: 'Psalm 23', reflection: 'The Lord is your shepherd; you shall not want.', prayerPrompt: 'Pray Psalm 23 in your own words.' },
  },
  'plan-grief': {
    1: { dayNumber: 1, title: 'The Lord Is Near', scriptureReference: 'Psalm 34:18', reflection: 'The Lord is close to the brokenhearted.', prayerPrompt: 'Tell God where your heart is broken.' },
    2: { dayNumber: 2, title: 'Comfort for Mourning', scriptureReference: 'Matthew 5:4', reflection: 'Those who mourn will be comforted.', prayerPrompt: 'Receive comfort instead of suppressing grief.' },
    3: { dayNumber: 3, title: 'No More Tears', scriptureReference: 'Revelation 21:4', reflection: 'He will wipe every tear from their eyes.', prayerPrompt: 'Picture Jesus wiping away your tears.' },
    4: { dayNumber: 4, title: 'Heals the Brokenhearted', scriptureReference: 'Psalm 147:3', reflection: 'He heals the brokenhearted and binds up their wounds.', prayerPrompt: 'Ask God to bind up a specific wound.' },
    5: { dayNumber: 5, title: 'Sorrow Turns to Joy', scriptureReference: 'Psalm 30:5', reflection: 'Weeping may stay for the night, but rejoicing comes in the morning.', prayerPrompt: 'Hold both grief and hope in one prayer.' },
    6: { dayNumber: 6, title: 'Everlasting Arms', scriptureReference: 'Deuteronomy 33:27', reflection: 'The eternal God is your refuge.', prayerPrompt: 'Rest in the everlasting arms.' },
    7: { dayNumber: 7, title: 'Hope and a Future', scriptureReference: 'Jeremiah 29:11', reflection: 'God’s plans are for hope and a future.', prayerPrompt: 'Commit tomorrow to God in prayer.' },
  },
  'plan-provision': {
    1: { dayNumber: 1, title: 'Seek First', scriptureReference: 'Matthew 6:31-33', reflection: 'Seek first God’s kingdom; provision follows.', prayerPrompt: 'Surrender one financial worry.' },
    2: { dayNumber: 2, title: 'God Meets Needs', scriptureReference: 'Philippians 4:19', reflection: 'God meets every need according to his riches.', prayerPrompt: 'Name your need and entrust it.' },
    3: { dayNumber: 3, title: 'Stewardship', scriptureReference: 'Luke 16:10', reflection: 'Faithfulness in little things.', prayerPrompt: 'Examine one spending habit.' },
    4: { dayNumber: 4, title: 'Contentment', scriptureReference: '1 Timothy 6:6-8', reflection: 'Godliness with contentment is great gain.', prayerPrompt: 'Give thanks for three provisions.' },
    5: { dayNumber: 5, title: 'Generosity', scriptureReference: '2 Corinthians 9:6-8', reflection: 'God loves a cheerful giver.', prayerPrompt: 'Ask how to give generously.' },
  },
  'plan-guidance': {
    1: { dayNumber: 1, title: 'Trust and Submit', scriptureReference: 'Proverbs 3:5-6', reflection: 'Lean not on your own understanding; submit all your ways.', prayerPrompt: 'Name one decision you are unsure about.' },
    2: { dayNumber: 2, title: 'Wisdom Given', scriptureReference: 'James 1:5', reflection: 'God gives wisdom generously to all who ask.', prayerPrompt: 'Ask for wisdom in plain words.' },
    3: { dayNumber: 3, title: 'A Lamp for the Path', scriptureReference: 'Psalm 119:105', reflection: "God's word lights the next step.", prayerPrompt: 'Read one verse and listen.' },
    4: { dayNumber: 4, title: 'Steps Ordered', scriptureReference: 'Psalm 37:23-24', reflection: 'The Lord orders the steps of the righteous.', prayerPrompt: 'Thank God for one step taken.' },
    5: { dayNumber: 5, title: 'Plans for Hope', scriptureReference: 'Jeremiah 29:11', reflection: 'God’s plans give hope and a future.', prayerPrompt: 'Commit your plans to the Lord.' },
  },
};

export const plansService = {
  async list(): Promise<ReadingPlan[]> {
    if (USE_MOCK) {
      return SEED_PLANS.map(seedPlan);
    }
    throw new Error('Reading plans list is not yet backed by a real endpoint.');
  },

  async get(planId: string): Promise<ReadingPlan> {
    if (USE_MOCK) {
      const template = SEED_PLANS.find((p) => p.id === planId);
      if (!template) throw Object.assign(new Error('Plan not found'), { status: 404 });
      const stored = loadStoredPlan(planId);
      return stored || seedPlan(template);
    }
    throw new Error('Reading plan detail is not yet backed by a real endpoint.');
  },

  async day(planId: string, dayNumber: number): Promise<DayView> {
    if (USE_MOCK) {
      const plan = await this.get(planId);
      const content = DAY_CONTENT[planId]?.[dayNumber];
      if (!content) throw Object.assign(new Error('Day not found'), { status: 404 });
      return {
        plan,
        day: content,
        dayNumber,
        progress: { completed: plan.daysCompleted, total: plan.durationDays },
        prevDay: dayNumber > 1 ? dayNumber - 1 : null,
        nextDay: dayNumber < plan.durationDays ? dayNumber + 1 : null,
      };
    }
    throw new Error('Plan day view is not yet backed by a real endpoint.');
  },

  async progress(planId: string, action: 'start' | 'pause' | 'resume' | 'restart' | 'complete-day' | 'reopen-day', dayNumber?: number): Promise<ReadingPlan> {
    if (USE_MOCK) {
      const plan = await this.get(planId);
      const now = new Date().toISOString();
      if (action === 'start') {
        plan.status = 'active';
        plan.startedAt = plan.startedAt || now;
      } else if (action === 'pause') {
        plan.status = 'paused';
        plan.pausedAt = now;
      } else if (action === 'resume') {
        plan.status = 'active';
        plan.pausedAt = null;
      } else if (action === 'restart') {
        plan.status = 'active';
        plan.startedAt = now;
        plan.completedAt = null;
        plan.daysCompleted = 0;
        Object.values(plan.days).forEach((d) => { d.completed = false; d.completedAt = null; });
      } else if (action === 'complete-day' && dayNumber) {
        const d = plan.days[dayNumber];
        if (d && !d.completed) {
          d.completed = true;
          d.completedAt = now;
          plan.daysCompleted = Object.values(plan.days).filter((x) => x.completed).length;
          if (plan.daysCompleted >= plan.durationDays) {
            plan.status = 'completed';
            plan.completedAt = now;
          } else {
            plan.status = 'active';
          }
        }
      } else if (action === 'reopen-day' && dayNumber) {
        const d = plan.days[dayNumber];
        if (d && d.completed) {
          d.completed = false;
          d.completedAt = null;
          plan.daysCompleted = Object.values(plan.days).filter((x) => x.completed).length;
          plan.status = plan.daysCompleted > 0 ? 'active' : 'not-started';
          plan.completedAt = null;
        }
      }
      saveStoredPlan(plan);
      return plan;
    }
    throw new Error('Plan progress is not yet backed by a real endpoint.');
  },
};

function storageKey(planId: string): string {
  return `selah-mock:plan:${planId}`;
}

function loadStoredPlan(planId: string): ReadingPlan | null {
  try {
    const raw = localStorage.getItem(storageKey(planId));
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
}

function saveStoredPlan(plan: ReadingPlan): void {
  try {
    localStorage.setItem(storageKey(plan.id), JSON.stringify(plan));
  } catch {
    // ignore
  }
}
