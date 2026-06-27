import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { seedIfEmpty } from '../services/seed';
import {
  fsAddGroup,
  fsUpdateGroupMembers,
  fsAddTheme,
  fsDeleteTheme,
  fsAddStyle,
  fsDeleteStyle,
  fsAddSong,
  fsDeleteSong,
  fsAddEvent,
  fsGoLive,
  fsAddQueueItem,
  fsNextSong,
  fsSkipSong,
  fsReorder,
} from '../services/firestore';
import type { User, Group, Theme, PerformanceStyle, Song, Event, QueueItem, Role } from '../types';

interface AppContextType {
  currentUser: User | null;
  authLoading: boolean;
  groups: Group[];
  themes: Theme[];
  styles: PerformanceStyle[];
  songs: Song[];
  events: Event[];
  queueItems: QueueItem[];
  loginEmail: (email: string, password: string, isNew: boolean) => Promise<void>;
  logout: () => Promise<void>;
  addGroup: (name: string, description: string) => Promise<void>;
  updateRole: (groupId: string, uid: string, role: Role) => Promise<void>;
  removeMember: (groupId: string, uid: string) => Promise<void>;
  addMember: (groupId: string, displayName: string, email: string) => Promise<void>;
  addTheme: (name: string, emoji: string, description: string) => Promise<void>;
  deleteTheme: (id: string) => Promise<void>;
  addStyle: (name: string, min: number, max: number) => Promise<void>;
  deleteStyle: (id: string) => Promise<void>;
  addSong: (title: string, artist: string, themeIds: string[]) => Promise<void>;
  deleteSong: (id: string) => Promise<void>;
  addEvent: (
    ownerGroupId: string,
    participatingGroupIds: string[],
    facilitatorIds: string[],
    title: string,
    themeId: string,
    date: string,
  ) => Promise<void>;
  goLive: (eventId: string) => Promise<void>;
  addQueueItem: (
    eventId: string,
    styleId: string,
    songTitle: string,
    artist: string,
    performers: string[],
  ) => Promise<void>;
  nextSong: (eventId: string) => Promise<void>;
  skipSong: (eventId: string) => Promise<void>;
  reorderUp: (eventId: string, queueItemId: string) => Promise<void>;
  reorderDown: (eventId: string, queueItemId: string) => Promise<void>;
}

export const AppContext = createContext<AppContextType | null>(null);

export function AppContextProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [groups, setGroups] = useState<Group[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [styles, setStyles] = useState<PerformanceStyle[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);

  // Auth state listener
  useEffect(() => {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setCurrentUser({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          email: fbUser.email || '',
        });
        await seedIfEmpty();
      } else {
        setCurrentUser(null);
        setGroups([]);
        setThemes([]);
        setStyles([]);
        setSongs([]);
        setEvents([]);
        setQueueItems([]);
      }
      setAuthLoading(false);
    });
  }, []);

  // Firestore real-time listeners (only when logged in)
  useEffect(() => {
    if (!currentUser) return;

    const unsubs = [
      onSnapshot(collection(db, 'themes'), s =>
        setThemes(s.docs.map(d => ({ themeId: d.id, ...d.data() }) as Theme))
      ),
      onSnapshot(collection(db, 'styles'), s =>
        setStyles(s.docs.map(d => ({ styleId: d.id, ...d.data() }) as PerformanceStyle))
      ),
      onSnapshot(collection(db, 'songs'), s =>
        setSongs(s.docs.map(d => ({ songId: d.id, ...d.data() }) as Song))
      ),
      onSnapshot(collection(db, 'events'), s =>
        setEvents(s.docs.map(d => ({ eventId: d.id, ...d.data() }) as Event))
      ),
      onSnapshot(collection(db, 'queueItems'), s =>
        setQueueItems(s.docs.map(d => ({ queueItemId: d.id, ...d.data() }) as QueueItem))
      ),
      onSnapshot(collection(db, 'groups'), s =>
        setGroups(s.docs.map(d => ({ groupId: d.id, ...d.data() }) as Group))
      ),
    ];

    return () => unsubs.forEach(u => u());
  }, [currentUser?.uid]);

  // ─── Auth handlers ───────────────────────────────────────────────────────────

  const loginEmail = useCallback(async (email: string, password: string, isNew: boolean) => {
    if (isNew) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: email.split('@')[0] });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  // ─── Group handlers ──────────────────────────────────────────────────────────

  const addGroup = useCallback(async (name: string, description: string) => {
    if (!currentUser) return;
    await fsAddGroup(name, description, currentUser.uid, currentUser.displayName, currentUser.email);
  }, [currentUser]);

  const updateRole = useCallback(async (groupId: string, uid: string, role: Role) => {
    const group = groups.find(g => g.groupId === groupId);
    if (!group) return;
    const updated = group.members.map(m => m.uid === uid ? { ...m, role } : m);
    await fsUpdateGroupMembers(groupId, updated);
  }, [groups]);

  const removeMember = useCallback(async (groupId: string, uid: string) => {
    const group = groups.find(g => g.groupId === groupId);
    if (!group) return;
    await fsUpdateGroupMembers(groupId, group.members.filter(m => m.uid !== uid));
  }, [groups]);

  const addMember = useCallback(async (groupId: string, displayName: string, email: string) => {
    const group = groups.find(g => g.groupId === groupId);
    if (!group) return;
    const newMember = {
      uid: 'uid_' + Date.now(),
      displayName,
      email,
      role: 'member' as Role,
      joinedAt: new Date().toISOString(),
    };
    await fsUpdateGroupMembers(groupId, [...group.members, newMember]);
  }, [groups]);

  // ─── Theme handlers ──────────────────────────────────────────────────────────

  const addTheme = useCallback(async (name: string, emoji: string, description: string) => {
    if (!currentUser) return;
    await fsAddTheme(name, emoji, description, currentUser.uid);
  }, [currentUser]);

  const deleteTheme = useCallback(async (id: string) => {
    await fsDeleteTheme(id);
  }, []);

  // ─── Style handlers ──────────────────────────────────────────────────────────

  const addStyle = useCallback(async (name: string, min: number, max: number) => {
    if (!currentUser) return;
    await fsAddStyle(name, min, max, currentUser.uid);
  }, [currentUser]);

  const deleteStyle = useCallback(async (id: string) => {
    await fsDeleteStyle(id);
  }, []);

  // ─── Song handlers ───────────────────────────────────────────────────────────

  const addSong = useCallback(async (title: string, artist: string, themeIds: string[]) => {
    if (!currentUser) return;
    await fsAddSong(title, artist, themeIds, currentUser.uid);
  }, [currentUser]);

  const deleteSong = useCallback(async (id: string) => {
    await fsDeleteSong(id);
  }, []);

  // ─── Event handlers ──────────────────────────────────────────────────────────

  const addEvent = useCallback(async (
    ownerGroupId: string,
    participatingGroupIds: string[],
    facilitatorIds: string[],
    title: string,
    themeId: string,
    date: string,
  ) => {
    if (!currentUser) return;
    await fsAddEvent(ownerGroupId, participatingGroupIds, facilitatorIds, title, themeId, date, currentUser.uid);
  }, [currentUser]);

  const goLive = useCallback(async (eventId: string) => {
    await fsGoLive(eventId);
  }, []);

  // ─── Queue handlers ──────────────────────────────────────────────────────────

  const addQueueItem = useCallback(async (
    eventId: string,
    styleId: string,
    songTitle: string,
    artist: string,
    performers: string[],
  ) => {
    if (!currentUser) return;
    const maxOrder = queueItems
      .filter(q => q.eventRef === eventId && q.status === 'queued')
      .reduce((m, q) => Math.max(m, q.order), -1);
    await fsAddQueueItem(eventId, styleId, songTitle, artist, performers, currentUser.uid, maxOrder);
  }, [currentUser, queueItems]);

  const nextSong = useCallback(async (eventId: string) => {
    const items = queueItems.filter(q => q.eventRef === eventId);
    const performing = items.find(q => q.status === 'performing');
    const next = items
      .filter(q => q.status === 'queued')
      .sort((a, b) => a.order - b.order)[0];
    if (performing) {
      await fsNextSong(performing.queueItemId, next?.queueItemId ?? null);
    }
  }, [queueItems]);

  const skipSong = useCallback(async (eventId: string) => {
    const items = queueItems.filter(q => q.eventRef === eventId);
    const performing = items.find(q => q.status === 'performing');
    const next = items
      .filter(q => q.status === 'queued')
      .sort((a, b) => a.order - b.order)[0];
    if (performing) {
      await fsSkipSong(performing.queueItemId, next?.queueItemId ?? null);
    }
  }, [queueItems]);

  const reorderUp = useCallback(async (eventId: string, queueItemId: string) => {
    const queued = queueItems
      .filter(q => q.eventRef === eventId && q.status === 'queued')
      .sort((a, b) => a.order - b.order);
    const idx = queued.findIndex(q => q.queueItemId === queueItemId);
    if (idx <= 0) return;
    await fsReorder(
      queued[idx].queueItemId, queued[idx].order,
      queued[idx - 1].queueItemId, queued[idx - 1].order,
    );
  }, [queueItems]);

  const reorderDown = useCallback(async (eventId: string, queueItemId: string) => {
    const queued = queueItems
      .filter(q => q.eventRef === eventId && q.status === 'queued')
      .sort((a, b) => a.order - b.order);
    const idx = queued.findIndex(q => q.queueItemId === queueItemId);
    if (idx < 0 || idx >= queued.length - 1) return;
    await fsReorder(
      queued[idx].queueItemId, queued[idx].order,
      queued[idx + 1].queueItemId, queued[idx + 1].order,
    );
  }, [queueItems]);

  const value: AppContextType = {
    currentUser,
    authLoading,
    groups,
    themes,
    styles,
    songs,
    events,
    queueItems,
    loginEmail,
    logout,
    addGroup,
    updateRole,
    removeMember,
    addMember,
    addTheme,
    deleteTheme,
    addStyle,
    deleteStyle,
    addSong,
    deleteSong,
    addEvent,
    goLive,
    addQueueItem,
    nextSong,
    skipSong,
    reorderUp,
    reorderDown,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppContextProvider');
  return ctx;
}
