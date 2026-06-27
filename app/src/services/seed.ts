import { collection, doc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';

export async function seedIfEmpty() {
  const snap = await getDocs(collection(db, 'themes'));
  if (!snap.empty) return; // already seeded

  const batch = writeBatch(db);

  const themes: [string, string, string, string][] = [
    ['thm_bollywood', 'Bollywood', '🎬', 'Classic Hindi film songs.'],
    ['thm_retro',     'Retro',     '📼', '80s and 90s nostalgia hits.'],
    ['thm_romantic',  'Romantic',  '💕', 'Love songs and ballads.'],
    ['thm_pop',       'Pop',       '🎵', 'Contemporary pop hits.'],
    ['thm_rock',      'Rock',      '🎸', 'Classic and modern rock.'],
    ['thm_indie',     'Indie',     '🌿', 'Independent and alternative.'],
    ['thm_party',     'Party',     '🎉', 'High-energy dance floor bangers.'],
    ['thm_ghazal',    'Ghazal',    '🎶', 'Classical Urdu poetry set to music.'],
  ];
  themes.forEach(([id, name, emoji, description]) =>
    batch.set(doc(db, 'themes', id), { name, emoji, description, createdBy: 'system' }),
  );

  const styles: [string, string, number, number][] = [
    ['sty_solo',    'Solo',    1, 1],
    ['sty_duet',    'Duet',    2, 2],
    ['sty_trio',    'Trio',    3, 3],
    ['sty_quartet', 'Quartet', 4, 4],
    ['sty_group',   'Group',   2, 0],
  ];
  styles.forEach(([id, name, min, max]) =>
    batch.set(doc(db, 'styles', id), { name, minPerformers: min, maxPerformers: max, createdBy: 'system' }),
  );

  const songs: [string, string, string, string[]][] = [
    ['sng_001', 'Tum Hi Ho',                'Arijit Singh',       ['thm_bollywood', 'thm_romantic']],
    ['sng_002', 'Kabhi Khushi Kabhie Gham', 'Lata Mangeshkar',    ['thm_bollywood', 'thm_retro']],
    ['sng_003', 'Kal Ho Naa Ho',            'Sonu Nigam',         ['thm_bollywood', 'thm_romantic']],
    ['sng_004', 'Kesariya',                 'Arijit Singh',       ['thm_bollywood', 'thm_romantic']],
    ['sng_005', 'Humma Humma',              'A.R. Rahman',        ['thm_bollywood', 'thm_retro', 'thm_party']],
    ['sng_006', 'Dil Chahta Hai',           'Shankar-Ehsaan-Loy', ['thm_bollywood', 'thm_retro']],
    ['sng_007', 'Chaiyya Chaiyya',          'Sukhwinder Singh',   ['thm_bollywood', 'thm_party']],
    ['sng_008', 'Tujhe Kitna Chahne Lage',  'Arijit Singh',       ['thm_bollywood', 'thm_romantic']],
    ['sng_009', 'Bohemian Rhapsody',        'Queen',              ['thm_rock', 'thm_retro']],
    ['sng_010', 'Hotel California',         'Eagles',             ['thm_rock', 'thm_retro']],
    ['sng_011', 'Shape of You',             'Ed Sheeran',         ['thm_pop', 'thm_party']],
    ['sng_012', 'Blinding Lights',          'The Weeknd',         ['thm_pop', 'thm_party']],
    ['sng_013', 'Perfect',                  'Ed Sheeran',         ['thm_pop', 'thm_romantic']],
    ['sng_014', 'Phir Le Aaya Dil',         'Rekha Bhardwaj',     ['thm_indie', 'thm_romantic']],
    ['sng_015', 'Kun Faya Kun',             'A.R. Rahman',        ['thm_ghazal', 'thm_indie']],
  ];
  songs.forEach(([id, title, artist, themeIds]) =>
    batch.set(doc(db, 'songs', id), { title, artist, themeIds, createdBy: 'system' }),
  );

  await batch.commit();
}
