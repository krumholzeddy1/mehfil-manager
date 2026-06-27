import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { GroupMember, Role } from '../types';

// ─── Groups ──────────────────────────────────────────────────────────────────

export async function fsAddGroup(
  name: string,
  description: string,
  uid: string,
  displayName: string,
  email: string,
): Promise<void> {
  const member: GroupMember = {
    uid,
    displayName,
    email,
    role: 'owner' as Role,
    joinedAt: new Date().toISOString(),
  };
  await addDoc(collection(db, 'groups'), {
    name,
    description,
    createdBy: uid,
    createdAt: new Date().toISOString(),
    members: [member],
  });
}

export async function fsUpdateGroupMembers(
  groupId: string,
  members: GroupMember[],
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId), { members });
}

// ─── Themes ───────────────────────────────────────────────────────────────────

export async function fsAddTheme(
  name: string,
  emoji: string,
  description: string,
  createdBy: string,
): Promise<void> {
  await addDoc(collection(db, 'themes'), { name, emoji, description, createdBy });
}

export async function fsDeleteTheme(themeId: string): Promise<void> {
  await deleteDoc(doc(db, 'themes', themeId));
}

// ─── Styles ───────────────────────────────────────────────────────────────────

export async function fsAddStyle(
  name: string,
  minPerformers: number,
  maxPerformers: number,
  createdBy: string,
): Promise<void> {
  await addDoc(collection(db, 'styles'), { name, minPerformers, maxPerformers, createdBy });
}

export async function fsDeleteStyle(styleId: string): Promise<void> {
  await deleteDoc(doc(db, 'styles', styleId));
}

// ─── Songs ────────────────────────────────────────────────────────────────────

export async function fsAddSong(
  title: string,
  artist: string,
  themeIds: string[],
  createdBy: string,
): Promise<void> {
  await addDoc(collection(db, 'songs'), { title, artist, themeIds, createdBy });
}

export async function fsDeleteSong(songId: string): Promise<void> {
  await deleteDoc(doc(db, 'songs', songId));
}

// ─── Events ───────────────────────────────────────────────────────────────────

export async function fsAddEvent(
  ownerGroupId: string,
  participatingGroupIds: string[],
  facilitatorIds: string[],
  title: string,
  themeId: string,
  date: string,
  createdBy: string,
): Promise<void> {
  await addDoc(collection(db, 'events'), {
    ownerGroupId,
    participatingGroupIds,
    facilitatorIds,
    title,
    themeId,
    status: 'planned',
    date: new Date(date).toISOString(),
    createdBy,
    createdAt: new Date().toISOString(),
  });
}

export async function fsGoLive(eventId: string): Promise<void> {
  await updateDoc(doc(db, 'events', eventId), { status: 'live' });
}

// ─── Queue ────────────────────────────────────────────────────────────────────

export async function fsAddQueueItem(
  eventId: string,
  styleId: string,
  songTitle: string,
  artist: string,
  performers: string[],
  addedBy: string,
  maxOrder: number,
): Promise<void> {
  await addDoc(collection(db, 'queueItems'), {
    eventRef: eventId,
    styleId,
    songTitle,
    artist,
    performers,
    status: 'queued',
    order: maxOrder + 1,
    addedBy,
    addedAt: new Date().toISOString(),
  });
}

export async function fsNextSong(
  performingId: string,
  nextId: string | null,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'queueItems', performingId), { status: 'done' });
  if (nextId) {
    batch.update(doc(db, 'queueItems', nextId), { status: 'performing' });
  }
  await batch.commit();
}

export async function fsSkipSong(
  performingId: string,
  nextId: string | null,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'queueItems', performingId), { status: 'skipped' });
  if (nextId) {
    batch.update(doc(db, 'queueItems', nextId), { status: 'performing' });
  }
  await batch.commit();
}

export async function fsReorder(
  itemAId: string,
  orderA: number,
  itemBId: string,
  orderB: number,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'queueItems', itemAId), { order: orderB });
  batch.update(doc(db, 'queueItems', itemBId), { order: orderA });
  await batch.commit();
}
