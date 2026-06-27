export type Role = 'owner' | 'admin' | 'moderator' | 'member';
export type EventStatus = 'planned' | 'live' | 'archived';
export type QueueItemStatus = 'performing' | 'queued' | 'done' | 'skipped';

export interface User { uid: string; displayName: string; email: string; }

export interface GroupMember { uid: string; displayName: string; email: string; role: Role; joinedAt: string; }

export interface Group { groupId: string; name: string; description: string; createdBy: string; createdAt: string; members: GroupMember[]; }

export interface Theme { themeId: string; name: string; emoji: string; description: string; }

export interface PerformanceStyle {
  styleId: string;
  name: string;
  minPerformers: number;
  maxPerformers: number; // 0 = no limit
}

export interface Song { songId: string; title: string; artist: string; themeIds: string[]; }

export interface Event {
  eventId: string;
  ownerGroupId: string;
  participatingGroupIds: string[];
  facilitatorIds: string[];
  title: string;
  themeId: string;
  status: EventStatus;
  date: string;
  createdBy: string;
  createdAt: string;
}

export interface QueueItem {
  queueItemId: string;
  eventRef: string;
  styleId: string;
  songTitle: string;
  artist: string;
  performers: string[];
  status: QueueItemStatus;
  order: number;
  addedBy: string;
  addedAt: string;
}

export type Screen = 'login' | 'events' | 'setup' | 'queue';

export interface NavState {
  screen: Screen;
  eventId?: string;
}

export interface AppState {
  currentUser: User | null;
  groups: Group[];
  themes: Theme[];
  styles: PerformanceStyle[];
  songs: Song[];
  events: Event[];
  queueItems: QueueItem[];
  nav: NavState;
}
