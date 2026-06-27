import { useState, useCallback, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { User, Group, Theme, PerformanceStyle, Song, Event, QueueItem, NavState, Role } from './types';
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
  fsNextSong,
  fsSkipSong,
  fsAddQueueItem,
  fsReorder,
} from './services/firestore';
import { seedIfEmpty } from './services/seed';
import { NavBar } from './components/NavBar';
import { Login } from './screens/Login';
import { Events } from './screens/Events';
import { Setup } from './screens/Setup';
import { Queue } from './screens/Queue';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [groups, setGroups] = useState<Group[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [styles, setStyles] = useState<PerformanceStyle[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [nav, setNav] = useState<NavState>({ screen: 'events' });

  // ─── Auth listener ─────────────────────────────────────────────────────────

  useEffect(() => {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setCurrentUser({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          email: fbUser.email || '',
        });
        setNav({ screen: 'events' });
        await seedIfEmpty();
      } else {
        setCurrentUser(null);
        setGroups([]);
        setThemes([]);
        setStyles([]);
        setSongs([]);
        setEvents([]);
        setQueueItems([]);
        setNav({ screen: 'login' });
      }
      setAuthLoading(false);
    });
  }, []);

  // ─── Firestore listeners ────────────────────────────────────────────────────

  useEffect(() => {
    if (!currentUser) return;
    const unsubs = [
      onSnapshot(collection(db, 'themes'),     s => setThemes(s.docs.map(d => ({ themeId: d.id,      ...d.data() }) as Theme))),
      onSnapshot(collection(db, 'styles'),     s => setStyles(s.docs.map(d => ({ styleId: d.id,      ...d.data() }) as PerformanceStyle))),
      onSnapshot(collection(db, 'songs'),      s => setSongs(s.docs.map(d => ({ songId: d.id,        ...d.data() }) as Song))),
      onSnapshot(collection(db, 'events'),     s => setEvents(s.docs.map(d => ({ eventId: d.id,      ...d.data() }) as Event))),
      onSnapshot(collection(db, 'queueItems'), s => setQueueItems(s.docs.map(d => ({ queueItemId: d.id, ...d.data() }) as QueueItem))),
      onSnapshot(collection(db, 'groups'),     s => setGroups(s.docs.map(d => ({ groupId: d.id,      ...d.data() }) as Group))),
    ];
    return () => unsubs.forEach(u => u());
  }, [currentUser?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Auth handlers ─────────────────────────────────────────────────────────

  const handleLoginEmail = useCallback(async (email: string, password: string, isNew: boolean) => {
    if (isNew) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: email.split('@')[0] });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
  }, []);

  const handleLoginGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const handleLogout = useCallback(async () => {
    await signOut(auth);
  }, []);

  // ─── Navigation ────────────────────────────────────────────────────────────

  const handleNavigate = useCallback((nextNav: NavState) => {
    setNav(nextNav);
  }, []);

  // ─── Groups ────────────────────────────────────────────────────────────────

  const handleAddGroup = useCallback(async (name: string, description: string) => {
    if (!currentUser) return;
    await fsAddGroup(name, description, currentUser.uid, currentUser.displayName, currentUser.email);
  }, [currentUser]);

  const handleUpdateRole = useCallback(async (groupId: string, uid: string, role: Role) => {
    const group = groups.find(g => g.groupId === groupId);
    if (!group) return;
    const updatedMembers = group.members.map(m => m.uid === uid ? { ...m, role } : m);
    await fsUpdateGroupMembers(groupId, updatedMembers);
  }, [groups]);

  const handleRemoveMember = useCallback(async (groupId: string, uid: string) => {
    const group = groups.find(g => g.groupId === groupId);
    if (!group) return;
    const updatedMembers = group.members.filter(m => m.uid !== uid);
    await fsUpdateGroupMembers(groupId, updatedMembers);
  }, [groups]);

  const handleAddMember = useCallback(async (groupId: string, displayName: string, email: string) => {
    const group = groups.find(g => g.groupId === groupId);
    if (!group) return;
    const uid = `uid_${Math.random().toString(36).slice(2, 10)}`;
    const updatedMembers = [
      ...group.members,
      { uid, displayName, email, role: 'member' as Role, joinedAt: new Date().toISOString() },
    ];
    await fsUpdateGroupMembers(groupId, updatedMembers);
  }, [groups]);

  // ─── Themes ────────────────────────────────────────────────────────────────

  const handleAddTheme = useCallback(async (name: string, emoji: string, description: string) => {
    if (!currentUser) return;
    await fsAddTheme(name, emoji, description, currentUser.uid);
  }, [currentUser]);

  const handleDeleteTheme = useCallback(async (themeId: string) => {
    await fsDeleteTheme(themeId);
  }, []);

  // ─── Styles ────────────────────────────────────────────────────────────────

  const handleAddStyle = useCallback(async (name: string, minPerformers: number, maxPerformers: number) => {
    if (!currentUser) return;
    await fsAddStyle(name, minPerformers, maxPerformers, currentUser.uid);
  }, [currentUser]);

  const handleDeleteStyle = useCallback(async (styleId: string) => {
    await fsDeleteStyle(styleId);
  }, []);

  // ─── Songs ─────────────────────────────────────────────────────────────────

  const handleAddSong = useCallback(async (title: string, artist: string, themeIds: string[]) => {
    if (!currentUser) return;
    await fsAddSong(title, artist, themeIds, currentUser.uid);
  }, [currentUser]);

  const handleDeleteSong = useCallback(async (songId: string) => {
    await fsDeleteSong(songId);
  }, []);

  // ─── Events ────────────────────────────────────────────────────────────────

  const handleAddEvent = useCallback(async (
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

  const handleGoLive = useCallback(async (eventId: string) => {
    await fsGoLive(eventId);
    setNav({ screen: 'queue', eventId });
  }, []);

  // ─── Queue ─────────────────────────────────────────────────────────────────

  const handleNextSong = useCallback(async (eventId: string) => {
    const items = queueItems.filter(q => q.eventRef === eventId);
    const performing = items.find(q => q.status === 'performing');
    const next = items.filter(q => q.status === 'queued').sort((a, b) => a.order - b.order)[0];
    if (!performing) return;
    await fsNextSong(performing.queueItemId, next?.queueItemId ?? null);
  }, [queueItems]);

  const handleSkipSong = useCallback(async (eventId: string) => {
    const items = queueItems.filter(q => q.eventRef === eventId);
    const performing = items.find(q => q.status === 'performing');
    const next = items.filter(q => q.status === 'queued').sort((a, b) => a.order - b.order)[0];
    if (!performing) return;
    await fsSkipSong(performing.queueItemId, next?.queueItemId ?? null);
  }, [queueItems]);

  const handleAddQueueItem = useCallback(async (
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

  const handleReorderUp = useCallback(async (eventId: string, queueItemId: string) => {
    const queued = queueItems
      .filter(q => q.eventRef === eventId && q.status === 'queued')
      .sort((a, b) => a.order - b.order);
    const idx = queued.findIndex(q => q.queueItemId === queueItemId);
    if (idx <= 0) return;
    const current = queued[idx];
    const swapWith = queued[idx - 1];
    await fsReorder(current.queueItemId, current.order, swapWith.queueItemId, swapWith.order);
  }, [queueItems]);

  const handleReorderDown = useCallback(async (eventId: string, queueItemId: string) => {
    const queued = queueItems
      .filter(q => q.eventRef === eventId && q.status === 'queued')
      .sort((a, b) => a.order - b.order);
    const idx = queued.findIndex(q => q.queueItemId === queueItemId);
    if (idx < 0 || idx >= queued.length - 1) return;
    const current = queued[idx];
    const swapWith = queued[idx + 1];
    await fsReorder(current.queueItemId, current.order, swapWith.queueItemId, swapWith.order);
  }, [queueItems]);

  // ─── Render ────────────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div
        style={{
          alignItems: 'center',
          background: 'var(--bg)',
          display: 'flex',
          justifyContent: 'center',
          minHeight: '100vh',
        }}
      >
        <span
          style={{
            animation: 'spin 0.7s linear infinite',
            border: '3px solid rgba(124,58,237,0.3)',
            borderTopColor: 'var(--primary-bright)',
            borderRadius: '50%',
            display: 'inline-block',
            height: '40px',
            width: '40px',
          }}
        />
      </div>
    );
  }

  if (!currentUser || nav.screen === 'login') {
    return (
      <Login
        onLoginEmail={handleLoginEmail}
        onLoginGoogle={handleLoginGoogle}
        onLoginDemo={() => {
          setCurrentUser({
            uid: `demo_${Date.now()}`,
            displayName: 'Demo User',
            email: 'demo@mehfil.app',
          });
          setNav({ screen: 'events' });
          seedIfEmpty();
        }}
      />
    );
  }

  const renderScreen = () => {
    switch (nav.screen) {
      case 'events':
        return (
          <Events
            currentUser={currentUser}
            groups={groups}
            themes={themes}
            styles={styles}
            songs={songs}
            events={events}
            queueItems={queueItems}
            onNavigate={handleNavigate}
            onAddEvent={handleAddEvent}
            onGoLive={handleGoLive}
          />
        );

      case 'setup':
        return (
          <Setup
            currentUser={currentUser}
            groups={groups}
            themes={themes}
            styles={styles}
            songs={songs}
            onNavigate={handleNavigate}
            onAddGroup={handleAddGroup}
            onUpdateRole={handleUpdateRole}
            onRemoveMember={handleRemoveMember}
            onAddMember={handleAddMember}
            onAddTheme={handleAddTheme}
            onDeleteTheme={handleDeleteTheme}
            onAddStyle={handleAddStyle}
            onDeleteStyle={handleDeleteStyle}
            onAddSong={handleAddSong}
            onDeleteSong={handleDeleteSong}
          />
        );

      case 'queue': {
        const currentEvent = nav.eventId ? events.find(e => e.eventId === nav.eventId) : undefined;
        if (!currentEvent) {
          handleNavigate({ screen: 'events' });
          return null;
        }
        const participatingGroups = groups.filter(g =>
          currentEvent.participatingGroupIds.includes(g.groupId),
        );
        return (
          <Queue
            currentUser={currentUser}
            participatingGroups={participatingGroups}
            styles={styles}
            songs={songs}
            event={currentEvent}
            queueItems={queueItems.filter(q => q.eventRef === currentEvent.eventId)}
            onNavigate={handleNavigate}
            onNextSong={handleNextSong}
            onSkipSong={handleSkipSong}
            onAddQueueItem={handleAddQueueItem}
            onReorderUp={handleReorderUp}
            onReorderDown={handleReorderDown}
          />
        );
      }

      default:
        handleNavigate({ screen: 'events' });
        return null;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <NavBar
        currentUser={currentUser}
        nav={nav}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        {renderScreen()}
      </main>
    </div>
  );
}
