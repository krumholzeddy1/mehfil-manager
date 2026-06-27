import { collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import { db } from '../firebase';

const SEED_THEMES = [
  { name: 'Bollywood',    emoji: '🎬', description: 'Hindi film classics and modern hits' },
  { name: '90s Hits',     emoji: '📼', description: 'The decade that defined a generation' },
  { name: 'Love Songs',   emoji: '💕', description: 'Romantic ballads and heart-melters' },
  { name: 'Pop Bangers',  emoji: '🎵', description: 'Chart-topping pop anthems' },
  { name: 'Rock Night',   emoji: '🎸', description: 'Classic and modern rock' },
  { name: 'Chill Vibes',  emoji: '🌿', description: 'Laid-back acoustic and indie' },
  { name: 'Party Mix',    emoji: '🎉', description: 'Dance floor fillers' },
  { name: 'Desi Fusion',  emoji: '🎶', description: 'Where East meets West' },
];

const SEED_STYLES = [
  { name: 'Solo',   minPerformers: 1, maxPerformers: 1 },
  { name: 'Duet',   minPerformers: 2, maxPerformers: 2 },
  { name: 'Trio',   minPerformers: 3, maxPerformers: 3 },
  { name: 'Group',  minPerformers: 2, maxPerformers: 0 },
  { name: 'Battle', minPerformers: 2, maxPerformers: 4 },
];

const SEED_SONGS = [
  { title: 'Tum Hi Ho',            artist: 'Arijit Singh',      themeIds: [] as string[] },
  { title: 'Kal Ho Naa Ho',        artist: 'Sonu Nigam',        themeIds: [] as string[] },
  { title: 'Bohemian Rhapsody',    artist: 'Queen',             themeIds: [] as string[] },
  { title: 'Hotel California',     artist: 'Eagles',            themeIds: [] as string[] },
  { title: 'Shape of You',         artist: 'Ed Sheeran',        themeIds: [] as string[] },
  { title: 'Believer',             artist: 'Imagine Dragons',   themeIds: [] as string[] },
  { title: 'Counting Stars',       artist: 'OneRepublic',       themeIds: [] as string[] },
  { title: 'Dilbar',               artist: 'Neha Kakkar',       themeIds: [] as string[] },
  { title: 'Perfect',              artist: 'Ed Sheeran',        themeIds: [] as string[] },
  { title: 'Kabhi Khushi Kabhi Gham', artist: 'Various',        themeIds: [] as string[] },
  { title: 'Chaiyya Chaiyya',      artist: 'Sukhwinder Singh',  themeIds: [] as string[] },
  { title: 'Don\'t Stop Believin\'', artist: 'Journey',          themeIds: [] as string[] },
  { title: 'Sweet Caroline',       artist: 'Neil Diamond',      themeIds: [] as string[] },
  { title: 'Dil Dhadakne Do',      artist: 'Priyanka Chopra',   themeIds: [] as string[] },
  { title: 'Senorita',             artist: 'Shawn Mendes',      themeIds: [] as string[] },
];

export async function seedIfEmpty(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, 'themes'));
    if (!snap.empty) return; // already seeded

    const batch = writeBatch(db);

    // Write themes and collect their IDs for later use with songs
    const themeIds: string[] = [];
    SEED_THEMES.forEach(t => {
      const ref = doc(collection(db, 'themes'));
      themeIds.push(ref.id);
      batch.set(ref, { ...t, createdBy: 'seed' });
    });

    // Write styles
    SEED_STYLES.forEach(s => {
      const ref = doc(collection(db, 'styles'));
      batch.set(ref, { ...s, createdBy: 'seed' });
    });

    // Write songs with theme associations
    SEED_SONGS.forEach((song, idx) => {
      const ref = doc(collection(db, 'songs'));
      // Assign themes based on index for variety
      const assignedThemeIds = idx < themeIds.length ? [themeIds[idx % themeIds.length]] : [];
      batch.set(ref, { ...song, themeIds: assignedThemeIds, createdBy: 'seed' });
    });

    await batch.commit();
    console.log('[seed] Database seeded with initial data.');
  } catch (err) {
    console.warn('[seed] Seed failed (possibly offline):', err);
  }
}
