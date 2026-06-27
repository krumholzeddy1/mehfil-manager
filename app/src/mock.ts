import type { User, Group, Theme, PerformanceStyle, Song, Event, QueueItem } from './types';

// ─── Users ────────────────────────────────────────────────────────────────────

export const DEMO_USER: User = {
  uid: 'uid_arjun',
  displayName: 'Arjun Sharma',
  email: 'arjun@demo.com',
};

// ─── Themes ───────────────────────────────────────────────────────────────────

export const INITIAL_THEMES: Theme[] = [
  { themeId: 'thm_bollywood', name: 'Bollywood', emoji: '🎬', description: 'Classic Hindi film songs from the golden era to today.' },
  { themeId: 'thm_retro',     name: 'Retro',     emoji: '📼', description: '80s and 90s nostalgia — the hits that defined a generation.' },
  { themeId: 'thm_romantic',  name: 'Romantic',  emoji: '💕', description: 'Love songs and ballads for the heart.' },
  { themeId: 'thm_pop',       name: 'Pop',        emoji: '🎵', description: 'Contemporary pop hits from around the world.' },
  { themeId: 'thm_rock',      name: 'Rock',       emoji: '🎸', description: 'Classic and modern rock anthems.' },
  { themeId: 'thm_indie',     name: 'Indie',      emoji: '🌿', description: 'Independent and alternative music with a soulful touch.' },
  { themeId: 'thm_party',     name: 'Party',      emoji: '🎉', description: 'High-energy dance floor bangers for a great time.' },
  { themeId: 'thm_ghazal',    name: 'Ghazal',     emoji: '🎶', description: 'Classical Urdu poetry set to music — timeless and soulful.' },
];

// ─── Styles ───────────────────────────────────────────────────────────────────

export const INITIAL_STYLES: PerformanceStyle[] = [
  { styleId: 'sty_solo',    name: 'Solo',    minPerformers: 1, maxPerformers: 1 },
  { styleId: 'sty_duet',    name: 'Duet',    minPerformers: 2, maxPerformers: 2 },
  { styleId: 'sty_trio',    name: 'Trio',    minPerformers: 3, maxPerformers: 3 },
  { styleId: 'sty_quartet', name: 'Quartet', minPerformers: 4, maxPerformers: 4 },
  { styleId: 'sty_group',   name: 'Group',   minPerformers: 2, maxPerformers: 0 },
];

// ─── Songs ────────────────────────────────────────────────────────────────────

export const INITIAL_SONGS: Song[] = [
  { songId: 'sng_1',  title: 'Tum Hi Ho',                artist: 'Arijit Singh',         themeIds: ['thm_bollywood', 'thm_romantic'] },
  { songId: 'sng_2',  title: 'Kabhi Khushi Kabhie Gham', artist: 'Lata Mangeshkar',       themeIds: ['thm_bollywood', 'thm_retro'] },
  { songId: 'sng_3',  title: 'Kal Ho Naa Ho',            artist: 'Sonu Nigam',            themeIds: ['thm_bollywood', 'thm_romantic'] },
  { songId: 'sng_4',  title: 'Kesariya',                 artist: 'Arijit Singh',          themeIds: ['thm_bollywood', 'thm_romantic'] },
  { songId: 'sng_5',  title: 'Humma Humma',              artist: 'A.R. Rahman',           themeIds: ['thm_bollywood', 'thm_retro', 'thm_party'] },
  { songId: 'sng_6',  title: 'Dil Chahta Hai',           artist: 'Shankar-Ehsaan-Loy',    themeIds: ['thm_bollywood', 'thm_retro'] },
  { songId: 'sng_7',  title: 'Chaiyya Chaiyya',          artist: 'Sukhwinder Singh',      themeIds: ['thm_bollywood', 'thm_retro', 'thm_party'] },
  { songId: 'sng_8',  title: 'Bohemian Rhapsody',        artist: 'Queen',                 themeIds: ['thm_rock', 'thm_retro'] },
  { songId: 'sng_9',  title: 'Hotel California',         artist: 'Eagles',                themeIds: ['thm_rock', 'thm_retro'] },
  { songId: 'sng_10', title: 'Shape of You',             artist: 'Ed Sheeran',            themeIds: ['thm_pop'] },
  { songId: 'sng_11', title: 'Blinding Lights',          artist: 'The Weeknd',            themeIds: ['thm_pop', 'thm_retro'] },
  { songId: 'sng_12', title: 'Senorita',                 artist: 'Shawn Mendes',          themeIds: ['thm_pop', 'thm_romantic'] },
  { songId: 'sng_13', title: 'Raabta',                   artist: 'Arijit Singh',          themeIds: ['thm_bollywood', 'thm_romantic'] },
  { songId: 'sng_14', title: 'Pehla Nasha',              artist: 'Udit Narayan',          themeIds: ['thm_bollywood', 'thm_romantic', 'thm_retro'] },
  { songId: 'sng_15', title: 'Channa Mereya',            artist: 'Arijit Singh',          themeIds: ['thm_bollywood', 'thm_romantic'] },
];

// ─── Groups ───────────────────────────────────────────────────────────────────

export const INITIAL_GROUPS: Group[] = [
  {
    groupId: 'grp_malhar',
    name: 'Malhar',
    description: 'The classic Bollywood karaoke group for timeless hits and soulful evenings.',
    createdBy: 'uid_arjun',
    createdAt: '2024-01-15T10:00:00Z',
    members: [
      { uid: 'uid_arjun',  displayName: 'Arjun Sharma', email: 'arjun@demo.com',  role: 'owner',     joinedAt: '2024-01-15T10:00:00Z' },
      { uid: 'uid_priya',  displayName: 'Priya Patel',  email: 'priya@demo.com',  role: 'admin',     joinedAt: '2024-01-16T10:00:00Z' },
      { uid: 'uid_ravi',   displayName: 'Ravi Kumar',   email: 'ravi@demo.com',   role: 'moderator', joinedAt: '2024-01-17T10:00:00Z' },
      { uid: 'uid_sneha',  displayName: 'Sneha Iyer',   email: 'sneha@demo.com',  role: 'member',    joinedAt: '2024-01-18T10:00:00Z' },
      { uid: 'uid_karan',  displayName: 'Karan Mehta',  email: 'karan@demo.com',  role: 'member',    joinedAt: '2024-01-19T10:00:00Z' },
    ],
  },
  {
    groupId: 'grp_saatva',
    name: 'Saatva',
    description: 'Contemporary indie and fusion karaoke — where modern beats meet heartfelt lyrics.',
    createdBy: 'uid_maya',
    createdAt: '2024-02-01T10:00:00Z',
    members: [
      { uid: 'uid_maya',   displayName: 'Maya Singh',   email: 'maya@demo.com',   role: 'owner',  joinedAt: '2024-02-01T10:00:00Z' },
      { uid: 'uid_arjun',  displayName: 'Arjun Sharma', email: 'arjun@demo.com',  role: 'member', joinedAt: '2024-02-05T10:00:00Z' },
      { uid: 'uid_dev',    displayName: 'Dev Khanna',   email: 'dev@demo.com',    role: 'admin',  joinedAt: '2024-02-03T10:00:00Z' },
      { uid: 'uid_ananya', displayName: 'Ananya Roy',   email: 'ananya@demo.com', role: 'member', joinedAt: '2024-02-07T10:00:00Z' },
    ],
  },
];

// ─── Events ───────────────────────────────────────────────────────────────────

export const INITIAL_EVENTS: Event[] = [
  {
    eventId: 'evt_bollywood',
    ownerGroupId: 'grp_malhar',
    participatingGroupIds: ['grp_malhar', 'grp_saatva'],
    facilitatorIds: ['uid_ravi'],
    title: 'Bollywood Classics Night',
    themeId: 'thm_bollywood',
    status: 'live',
    date: '2026-06-26T19:00:00Z',
    createdBy: 'uid_arjun',
    createdAt: '2026-06-20T10:00:00Z',
  },
  {
    eventId: 'evt_retro',
    ownerGroupId: 'grp_malhar',
    participatingGroupIds: ['grp_malhar'],
    facilitatorIds: [],
    title: '90s Rewind',
    themeId: 'thm_retro',
    status: 'planned',
    date: '2026-07-10T19:00:00Z',
    createdBy: 'uid_arjun',
    createdAt: '2026-06-25T10:00:00Z',
  },
  {
    eventId: 'evt_monsoon',
    ownerGroupId: 'grp_malhar',
    participatingGroupIds: ['grp_malhar'],
    facilitatorIds: [],
    title: 'Monsoon Melodies',
    themeId: 'thm_romantic',
    status: 'archived',
    date: '2026-05-15T19:00:00Z',
    createdBy: 'uid_priya',
    createdAt: '2026-05-01T10:00:00Z',
  },
];

// ─── Queue Items ──────────────────────────────────────────────────────────────

export const INITIAL_QUEUE: QueueItem[] = [
  {
    queueItemId: 'q1',
    eventRef: 'evt_bollywood',
    styleId: 'sty_solo',
    songTitle: 'Tum Hi Ho',
    artist: 'Arijit Singh',
    performers: ['Arjun Sharma'],
    status: 'performing',
    order: 0,
    addedBy: 'uid_arjun',
    addedAt: '2026-06-26T19:00:00Z',
  },
  {
    queueItemId: 'q2',
    eventRef: 'evt_bollywood',
    styleId: 'sty_duet',
    songTitle: 'Kabhi Khushi Kabhie Gham',
    artist: 'Lata Mangeshkar',
    performers: ['Priya Patel', 'Ravi Kumar'],
    status: 'queued',
    order: 1,
    addedBy: 'uid_priya',
    addedAt: '2026-06-26T19:05:00Z',
  },
  {
    queueItemId: 'q3',
    eventRef: 'evt_bollywood',
    styleId: 'sty_solo',
    songTitle: 'Kal Ho Naa Ho',
    artist: 'Sonu Nigam',
    performers: ['Sneha Iyer'],
    status: 'queued',
    order: 2,
    addedBy: 'uid_sneha',
    addedAt: '2026-06-26T19:10:00Z',
  },
  {
    queueItemId: 'q4',
    eventRef: 'evt_bollywood',
    styleId: 'sty_trio',
    songTitle: 'Humma Humma',
    artist: 'A.R. Rahman',
    performers: ['Karan Mehta', 'Dev Khanna', 'Ananya Roy'],
    status: 'queued',
    order: 3,
    addedBy: 'uid_karan',
    addedAt: '2026-06-26T19:15:00Z',
  },
  {
    queueItemId: 'q5',
    eventRef: 'evt_bollywood',
    styleId: 'sty_duet',
    songTitle: 'Kesariya',
    artist: 'Arijit Singh',
    performers: ['Dev Khanna', 'Ananya Roy'],
    status: 'queued',
    order: 4,
    addedBy: 'uid_dev',
    addedAt: '2026-06-26T19:20:00Z',
  },
];
