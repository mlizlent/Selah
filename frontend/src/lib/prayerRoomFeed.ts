import type { PrayerRoomPost, PrayerRoomTheme } from '../services/prayerRoomMock';

export function filterByTheme(posts: readonly PrayerRoomPost[], theme: PrayerRoomTheme): PrayerRoomPost[] {
  if (theme === 'all') return posts.slice();
  return posts.filter((post) => post.theme === theme);
}

export function togglePrayer(post: PrayerRoomPost): PrayerRoomPost {
  const prayed = !post.prayedByMe;
  return { ...post, prayedByMe: prayed, count: prayed ? post.count + 1 : post.count - 1 };
}

export function removePost(posts: readonly PrayerRoomPost[], id: string): PrayerRoomPost[] {
  return posts.filter((post) => post.id !== id);
}

export type ReportDialogState = {
  open: boolean;
  postId: string | null;
  reason: string;
  note: string;
  submitted: boolean;
};

export type ReportDialogAction =
  | { type: 'OPEN'; postId: string }
  | { type: 'CLOSE' }
  | { type: 'SET_REASON'; reason: string }
  | { type: 'SET_NOTE'; note: string }
  | { type: 'SUBMIT' }
  | { type: 'RESET' };

export const initialReportDialogState: ReportDialogState = {
  open: false,
  postId: null,
  reason: '',
  note: '',
  submitted: false,
};

export function reportDialogReducer(state: ReportDialogState, action: ReportDialogAction): ReportDialogState {
  switch (action.type) {
    case 'OPEN':
      return { ...initialReportDialogState, open: true, postId: action.postId };
    case 'CLOSE':
      return { ...initialReportDialogState, open: false };
    case 'SET_REASON':
      return { ...state, reason: action.reason };
    case 'SET_NOTE':
      return { ...state, note: action.note };
    case 'SUBMIT':
      return { ...state, open: false, submitted: true };
    case 'RESET':
      return initialReportDialogState;
    default:
      return state;
  }
}
