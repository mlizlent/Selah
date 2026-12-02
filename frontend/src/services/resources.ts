import { api } from '@/lib/api';
import { USE_MOCK } from './client';

export interface CrisisResource {
  name: string;
  type: 'hotline' | 'text' | 'service' | 'emergency';
  contact: string;
  hours: string | null;
  languages: string[];
  description: string;
  descriptionSw: string | null;
  verified: boolean;
}

interface RawCrisisResource {
  name?: string | null;
  type?: string | null;
  contact?: string | null;
  hours?: string | null;
  languages?: string[] | null;
  description?: string | null;
  description_sw?: string | null;
  verified?: boolean | null;
}

function adapt(raw: RawCrisisResource): CrisisResource {
  return {
    name: raw.name || '',
    type: ((raw.type || 'service') as CrisisResource['type']),
    contact: raw.contact || '',
    hours: raw.hours ?? null,
    languages: raw.languages || [],
    description: raw.description || '',
    descriptionSw: raw.description_sw ?? null,
    verified: Boolean(raw.verified),
  };
}

const MOCK_SEED: CrisisResource[] = [
  {
    name: 'Red Cross Counselling Helpline',
    type: 'hotline',
    contact: '1199',
    hours: '24/7',
    languages: ['en', 'sw'],
    description: 'Free psychosocial support and counselling, available around the clock.',
    descriptionSw: 'Msaada bure wa roho na ushauri, inaopatikana wakati wote.',
    verified: true,
  },
  {
    name: 'Befrienders Kenya',
    type: 'hotline',
    contact: '0722 178 179',
    hours: '24/7',
    languages: ['en', 'sw'],
    description: 'Confidential emotional support for people in distress or crisis.',
    descriptionSw: 'Msaada ya hossi yaliyohifadhi kwa watu katika tatizo au hatari.',
    verified: false,
  },
  {
    name: 'National Police (Emergency)',
    type: 'emergency',
    contact: '999',
    hours: '24/7',
    languages: ['en', 'sw'],
    description: 'Immediate emergency assistance.',
    descriptionSw: 'Msaada ya dharura ya moja kwa moja.',
    verified: true,
  },
];

export const resourcesService = {
  async list(region = 'KE'): Promise<CrisisResource[]> {
    if (USE_MOCK) {
      return MOCK_SEED;
    }
    const res = await api.get<{ resources: RawCrisisResource[] }>(`/api/crisis-resources?region=${region}`);
    return (res.resources || []).map(adapt);
  },
};
