// Mock data for the Prayer Room page only. Swappable for real API data later.

export type PrayerRoomTheme = 'all' | 'anxiety' | 'grief' | 'health' | 'family' | 'finances' | 'faith';

export type PrayerRoomPost = {
  id: string;
  theme: Extract<PrayerRoomTheme, Exclude<PrayerRoomTheme, 'all'>>;
  time: string;
  text: string;
  answered: boolean;
  prayedByMe: boolean;
  count: number;
};

export const PRAYER_ROOM_THEMES: readonly PrayerRoomTheme[] = [
  'all',
  'anxiety',
  'grief',
  'health',
  'family',
  'finances',
  'faith',
];

export const prayerRoomMockPosts: readonly PrayerRoomPost[] = [
  {
    id: 'pr_1',
    theme: 'anxiety',
    time: '2h ago',
    answered: false,
    prayedByMe: false,
    count: 18,
    text: "I start a new job on Monday and I can't stop worrying that I am not good enough. Please pray for peace and a steady mind this week.",
  },
  {
    id: 'pr_2',
    theme: 'health',
    time: 'Yesterday',
    answered: true,
    prayedByMe: true,
    count: 53,
    text: 'Please pray for my mother\'s surgery and for the doctors who will care for her. Pray that we all stay calm.',
  },
];
