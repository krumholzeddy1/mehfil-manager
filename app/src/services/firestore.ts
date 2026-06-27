import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  serverTimestamp, writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { GroupMember } from '../types';

// Groups
export async function fsAddGroup(
  name: string,
  description: string,
  uid: string,
  displayName: string,
  email: string,
) {
  const member: GroupMember = {
    uid,
    displayName,
    email,
    role: 'owner',
    joinedAt: new Date().toISOString(),
  };
  await addDoc(collection(db, 'groups'), {
    name,
    description,
    createdBy: uid,
    createdAt: serverTimestamp(),
    members: [member],
  });
}

export async function fsUpdateGroupMembers(groupId: string, members: GroupMember[]) {
  await updateDoc(doc(db, 'groups', groupId), { members });
}

// Themes
export async function fsAddTheme(
  name: string,
  emoji: string,
  description: string,
  uid: string,
) {
  await addDoc(collection(db, 'themes'), { name, emoji, description, createdBy: uid });
}

export async function fsDeleteTheme(id: string) {
  await deleteDoc(doc(db, 'themes', id));
}

// Styles
export async function fsAddStyle(
  name: string,
  minPerformers: number,
  maxPerformers: number,
  uid: string,
) {
  await addDoc(collection(db, 'styles'), { name, minPerformers, maxPerformers, createdBy: uid });
}

export async function fsDeleteStyle(id: string) {
  await deleteDoc(doc(db, 'styles', id));
}

// Songs (library)
export async function fsAddSong(
  title: string,
  artist: string,
  themeIds: string[],
  uid: string,
) {
  await addDoc(collection(db, 'songs'), { title, artist, themeIds, createdBy: uid });
}

export async function fsDeleteSong(id: string) {
  await deleteDoc(doc(db, 'songs', id));
}

// Events
export async function fsAddEvent(
  ownerGroupId: string,
  participatingGroupIds: string[],
  facilitatorIds: string[],
  title: string,
  themeId: string,
  date: string,
  uid: string,
) {
  await addDoc(collection(db, 'events'), {
    ownerGroupId,
    participatingGroupIds,
    facilitatorIds,
    title,
    themeId,
    status: 'planned',
    date: new Date(date).toISOString(),
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
}

export async function fsGoLive(eventId: string) {
  await updateDoc(doc(db, 'events', eventId), { status: 'live' });
}

// Queue
export async function fsAddQueueItem(
  eventRef: string,
  styleId: string,
  songTitle: string,
  artist: string,
  performers: string[],
  addedBy: string,
  maxOrder: number,
) {
  await addDoc(collection(db, 'queueItems'), {
    eventRef,
    styleId,
    songTitle,
    artist,
    performers,
    status: 'queued',
    order: maxOrder + 1,
    addedBy,
    addedAt: serverTimestamp(),
  });
}

export async function fsNextSong(performingId: string, nextId: string | null) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'queueItems', performingId), { status: 'done' });
  if (nextId) batch.update(doc(db, 'queueItems', nextId), { status: 'performing' });
  await batch.commit();
}

export async function fsSkipSong(performingId: string, nextId: string | null) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'queueItems', performingId), { status: 'skipped' });
  if (nextId) batch.update(doc(db, 'queueItems', nextId), { status: 'performing' });
  await batch.commit();
}

export async function fsReorder(
  idA: string,
  orderA: number,
  idB: string,
  orderB: number,
) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'queueItems', idA), { order: orderB });
  batch.update(doc(db, 'queueItems', idB), { order: orderA });
  await batch.commit();
}
