export type PrayerCategory =
  | 'anxiety'
  | 'grief'
  | 'finances'
  | 'relationships'
  | 'health'
  | 'guidance'
  | 'gratitude'
  | 'other';

export type PrayerStatus = 'pending' | 'praying' | 'prayed';

export interface PrayerRequest {
  id: string;
  name: string | null;
  category: PrayerCategory;
  body: string;
  status: PrayerStatus;
  prayed_note: string | null;
  created_at: string;
  prayed_at: string | null;
  user_id?: string | null;
  crisisFlagged?: boolean;
  crisisMessage?: string;
  crisisResources?: CrisisResource[];
}

export type TestimonyStatus = 'pending' | 'approved' | 'rejected' | 'removed';

export interface Testimony {
  id: string;
  author_name: string | null;
  title: string;
  body: string;
  approved: boolean;
  status: TestimonyStatus;
  crisis_flagged: boolean;
  user_id: string | null;
  reports_count: number;
  created_at: string;
  crisisFlagged?: boolean;
  crisisMessage?: string;
  crisisResources?: CrisisResource[];
}

export interface TestimonyReport {
  id: string;
  testimony_id: string;
  reporter_id: string;
  reason: 'self_harm_concern' | 'inappropriate' | 'spam' | 'harassment' | 'other';
  note: string | null;
  created_at: string;
}

export interface CrisisResource {
  name: string;
  type: 'hotline' | 'text' | 'service' | 'emergency';
  contact: string;
  hours: string | null;
  languages: string[];
  description: string;
  description_sw: string | null;
  verified: boolean;
}

export type AppointmentStatus = 'pending' | 'scheduled' | 'completed';

export interface Appointment {
  id: string;
  name: string | null;
  contact: string;
  reason: string;
  status: AppointmentStatus;
  created_at: string;
  user_id?: string | null;
}

export interface PriestessPost {
  id: string;
  title: string;
  body: string;
  created_at: string;
  audience?: string;
}

export const PRAYER_CATEGORIES: { value: PrayerCategory; label: string; blurb: string }[] = [
  { value: 'anxiety', label: 'Anxiety & Fear', blurb: 'When worry feels heavy' },
  { value: 'grief', label: 'Grief & Loss', blurb: 'Mourning what was loved' },
  { value: 'finances', label: 'Financial Stress', blurb: 'Provision and pressure' },
  { value: 'relationships', label: 'Relationships', blurb: 'Conflict, family, love' },
  { value: 'health', label: 'Health & Healing', blurb: 'Body, mind, recovery' },
  { value: 'guidance', label: 'Guidance & Direction', blurb: 'Seeking a path forward' },
  { value: 'gratitude', label: 'Gratitude', blurb: 'Thanksgiving and joy' },
  { value: 'other', label: 'Something Else', blurb: 'Whatever is on your heart' },
];

export const TESTIMONY_STATUS_LABELS: Record<TestimonyStatus, string> = {
  pending: 'Pending Review',
  approved: 'Published',
  rejected: 'Rejected',
  removed: 'Removed',
};

export const REPORT_REASONS = [
  { value: 'self_harm_concern', label: 'Self-harm / Suicide concern' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'spam', label: 'Spam or misleading' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'other', label: 'Other' },
] as const;
