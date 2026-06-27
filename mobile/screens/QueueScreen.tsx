import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackRouteProp } from '@react-navigation/native-stack';
import { useAppContext } from '../context/AppContext';
import { C } from '../theme';
import type { QueueItem, Song } from '../types';
import type { EventsStackParamList } from '../App';

type Nav = NativeStackNavigationProp<EventsStackParamList, 'Queue'>;
type Route = NativeStackRouteProp<EventsStackParamList, 'Queue'>;

type TabView = 'queue' | 'members';

function getInitials(name: string): string {
  return name.split(' ').map(p => p[0] ?? '').join('').toUpperCase().slice(0, 2);
}

function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const hue = name.charCodeAt(0) * 15 % 360;
  return (
    <View style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: `hsl(${hue}, 55%, 38%)`,
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <Text style={{ color: '#fff', fontSize: size * 0.35, fontWeight: '700' }}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

export default function QueueScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { eventId } = route.params;

  const {
    currentUser, groups, themes, styles, songs, events, queueItems,
    addQueueItem, nextSong, skipSong, reorderUp, reorderDown,
  } = useAppContext();

  const [tab, setTab] = useState<TabView>('queue');
  const [showAddSong, setShowAddSong] = useState(false);

  // Add song form state
  const [songSearch, setSongSearch] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [styleId, setStyleId] = useState(styles[0]?.styleId ?? '');
  const [selectedPerformers, setSelectedPerformers] = useState<string[]>([]);
  const [songErrors, setSongErrors] = useState<Record<string, string>>({});
  const [showSuggestions, setShowSuggestions] = useState(false);

  if (!currentUser) return null;

  const event = events.find(e => e.eventId === eventId);
  if (!event) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.muted }}>Event not found.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={{ color: C.primaryBright }}>Go back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const participatingGroups = groups.filter(g =>
    event.participatingGroupIds.includes(g.groupId)
  );
  const ownerGroup = participatingGroups.find(g => g.groupId === event.ownerGroupId) ?? participatingGroups[0];
  const isMultiGroup = participatingGroups.length > 1;

  // Deduplicated members
  const memberGroupMap = new Map<string, string>();
  const allMembersMap = new Map<string, typeof groups[number]['members'][number]>();
  participatingGroups.forEach(g => {
    g.members.forEach(m => {
      if (!allMembersMap.has(m.uid)) {
        allMembersMap.set(m.uid, m);
        memberGroupMap.set(m.uid, g.name);
      }
    });
  });
  const allMembers = Array.from(allMembersMap.values());

  // isHost check
  const ownerGroupMember = ownerGroup?.members.find(m => m.uid === currentUser.uid);
  const isHost = ['owner', 'admin', 'moderator'].includes(ownerGroupMember?.role ?? '')
    || event.facilitatorIds.includes(currentUser.uid);

  // Sort queue items
  const eventQueueItems = queueItems.filter(q => q.eventRef === eventId);
  const sortedItems = [...eventQueueItems].sort((a, b) => {
    const priority = (s: string) => s === 'performing' ? 0 : s === 'queued' ? 1 : s === 'done' ? 2 : 3;
    const pd = priority(a.status) - priority(b.status);
    return pd !== 0 ? pd : a.order - b.order;
  });

  const nowPlaying = sortedItems.find(i => i.status === 'performing');
  const queued = sortedItems.filter(i => i.status === 'queued');
  const done = sortedItems.filter(i => i.status === 'done' || i.status === 'skipped');

  // Performance counts
  const performCounts: Record<string, number> = {};
  allMembers.forEach(m => { performCounts[m.displayName] = 0; });
  sortedItems.forEach(item => {
    if (item.status === 'performing' || item.status === 'done') {
      item.performers.forEach(p => { performCounts[p] = (performCounts[p] ?? 0) + 1; });
    }
  });

  // Song suggestions
  const searchLower = songSearch.toLowerCase();
  const suggestions: Song[] = songSearch.length > 0
    ? [
        ...songs.filter(s =>
          s.themeIds.includes(event.themeId) &&
          (s.title.toLowerCase().includes(searchLower) || s.artist.toLowerCase().includes(searchLower))
        ),
        ...songs.filter(s =>
          !s.themeIds.includes(event.themeId) &&
          (s.title.toLowerCase().includes(searchLower) || s.artist.toLowerCase().includes(searchLower))
        ),
      ]
    : [];

  const selectedStyle = styles.find(s => s.styleId === styleId);
  const getStyleLabel = (sId: string) => styles.find(s => s.styleId === sId)?.name ?? sId;

  const validatePerformers = () => {
    if (!selectedStyle) return 'Select a style.';
    if (selectedPerformers.length < selectedStyle.minPerformers) {
      return `${selectedStyle.name} needs at least ${selectedStyle.minPerformers} performer${selectedStyle.minPerformers !== 1 ? 's' : ''}.`;
    }
    if (selectedStyle.maxPerformers > 0 && selectedPerformers.length > selectedStyle.maxPerformers) {
      return `${selectedStyle.name} allows at most ${selectedStyle.maxPerformers} performer${selectedStyle.maxPerformers !== 1 ? 's' : ''}.`;
    }
    return '';
  };

  const togglePerformer = (name: string) => {
    setSelectedPerformers(prev =>
      prev.includes(name) ? prev.filter(p => p !== name) : [...prev, name]
    );
  };

  const selectSuggestion = (s: Song) => {
    setSongTitle(s.title);
    setArtist(s.artist);
    setSongSearch(s.title);
    setShowSuggestions(false);
  };

  const handleAddSong = async () => {
    const errs: Record<string, string> = {};
    if (!songTitle.trim()) errs.songTitle = 'Song title is required.';
    const perfErr = validatePerformers();
    if (perfErr) errs.performers = perfErr;
    if (Object.keys(errs).length > 0) { setSongErrors(errs); return; }

    await addQueueItem(eventId, styleId, songTitle.trim(), artist.trim(), selectedPerformers);
    setSongSearch(''); setSongTitle(''); setArtist('');
    setStyleId(styles[0]?.styleId ?? '');
    setSelectedPerformers([]); setSongErrors({});
    setShowAddSong(false);
  };

  const resetAddSongForm = () => {
    setSongSearch(''); setSongTitle(''); setArtist('');
    setStyleId(styles[0]?.styleId ?? '');
    setSelectedPerformers([]); setSongErrors({});
    setShowSuggestions(false);
  };

  const theme = themes.find(t => t.themeId === event.themeId);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Events</Text>
        </TouchableOpacity>
        <View style={styles.headerMeta}>
          <View style={styles.liveBadge}>
            <Text style={styles.liveBadgeText}>🔴 LIVE</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.eventTitle} numberOfLines={1}>{event.title}</Text>
            <Text style={styles.eventSubtitle} numberOfLines={1}>
              {ownerGroup?.name ?? ''}
              {isMultiGroup && ` + ${participatingGroups.length - 1} group${participatingGroups.length > 2 ? 's' : ''}`}
              {theme ? `  ·  ${theme.emoji} ${theme.name}` : ''}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Now Performing card */}
        {nowPlaying ? (
          <View style={styles.nowPlayingCard}>
            <View style={styles.nowPlayingBadge}>
              <Text style={styles.nowPlayingBadgeText}>🎤 Now Performing</Text>
            </View>
            <Text style={styles.nowPlayingTitle}>{nowPlaying.songTitle}</Text>
            {nowPlaying.artist ? (
              <Text style={styles.nowPlayingArtist}>by {nowPlaying.artist}</Text>
            ) : null}
            <View style={styles.performerRow}>
              {nowPlaying.performers.map(name => (
                <View key={name} style={styles.performerChip}>
                  <Avatar name={name} size={28} />
                  <Text style={styles.performerName}>{name}</Text>
                </View>
              ))}
              <View style={[styles.chip, { backgroundColor: 'rgba(124,58,237,0.2)', borderColor: C.primary }]}>
                <Text style={[styles.chipText, { color: C.primaryBright }]}>
                  {getStyleLabel(nowPlaying.styleId)}
                </Text>
              </View>
            </View>
            {isHost && (
              <View style={styles.hostActions}>
                <TouchableOpacity
                  style={[styles.hostBtn, { backgroundColor: C.success }]}
                  onPress={() => nextSong(eventId)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.hostBtnText}>▶ Next</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.hostBtn, { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }]}
                  onPress={() => skipSong(eventId)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.hostBtnText, { color: C.muted }]}>⏭ Skip</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyNowPlaying}>
            <Text style={{ fontSize: 36, marginBottom: 8 }}>🎙️</Text>
            <Text style={{ color: C.muted, fontSize: 14 }}>
              {queued.length > 0 ? 'No one performing — press Next to start!' : 'Queue is empty. Add a song!'}
            </Text>
            {isHost && queued.length > 0 && (
              <TouchableOpacity
                style={[styles.hostBtn, { backgroundColor: C.success, marginTop: 12 }]}
                onPress={() => nextSong(eventId)}
                activeOpacity={0.8}
              >
                <Text style={styles.hostBtnText}>▶ Start Queue</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Tab bar */}
        <View style={styles.tabBar}>
          {(['queue', 'members'] as TabView[]).map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
              onPress={() => setTab(t)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabBtnText, tab === t && styles.tabBtnTextActive]}>
                {t === 'queue'
                  ? `Queue (${queued.length + (nowPlaying ? 1 : 0)})`
                  : `Members (${allMembers.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Queue tab */}
        {tab === 'queue' && (
          <View style={styles.tabContent}>
            <View style={styles.tabContentHeader}>
              <Text style={styles.tabContentCount}>
                {queued.length} song{queued.length !== 1 ? 's' : ''} waiting
              </Text>
              <TouchableOpacity
                style={styles.addSongBtn}
                onPress={() => setShowAddSong(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.addSongBtnText}>+ Add Song</Text>
              </TouchableOpacity>
            </View>

            {queued.length === 0 && !nowPlaying ? (
              <View style={styles.emptyQueue}>
                <Text style={{ fontSize: 32, marginBottom: 8 }}>🎵</Text>
                <Text style={{ color: C.text, fontWeight: '600', marginBottom: 4 }}>Queue is empty</Text>
                <Text style={{ color: C.muted, fontSize: 13 }}>Add a song to get the party started!</Text>
              </View>
            ) : (
              queued.map((item, idx) => (
                <View key={item.queueItemId} style={styles.queueItem}>
                  <View style={styles.queueNumber}>
                    <Text style={styles.queueNumberText}>{idx + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.queueSongTitle} numberOfLines={1}>{item.songTitle}</Text>
                    <View style={styles.queueMeta}>
                      {item.artist ? <Text style={styles.queueMetaText}>{item.artist} · </Text> : null}
                      <Text style={styles.queueMetaText}>{item.performers.join(' & ')}</Text>
                      <View style={[styles.chip, { backgroundColor: 'rgba(124,58,237,0.12)', borderColor: 'rgba(124,58,237,0.2)', marginLeft: 6 }]}>
                        <Text style={[styles.chipText, { color: C.primaryBright }]}>
                          {getStyleLabel(item.styleId)}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.avatarStack}>
                    {item.performers.slice(0, 3).map(p => (
                      <View key={p} style={styles.avatarInStack}>
                        <Avatar name={p} size={26} />
                      </View>
                    ))}
                  </View>
                  {isHost && (
                    <View style={styles.reorderBtns}>
                      <TouchableOpacity
                        style={[styles.reorderBtn, idx === 0 && styles.reorderBtnDisabled]}
                        onPress={() => reorderUp(eventId, item.queueItemId)}
                        disabled={idx === 0}
                      >
                        <Text style={styles.reorderBtnText}>▲</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.reorderBtn, idx === queued.length - 1 && styles.reorderBtnDisabled]}
                        onPress={() => reorderDown(eventId, item.queueItemId)}
                        disabled={idx === queued.length - 1}
                      >
                        <Text style={styles.reorderBtnText}>▼</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}

            {done.length > 0 && (
              <View style={{ marginTop: 20 }}>
                <Text style={styles.completedHeader}>COMPLETED</Text>
                {done.map(item => {
                  const statusColor = item.status === 'done' ? C.success : C.muted;
                  const statusLabel = item.status === 'done' ? '✓ Done' : 'Skipped';
                  return (
                    <View key={item.queueItemId} style={[styles.completedItem, { opacity: 0.6 }]}>
                      <View style={[styles.chip, { backgroundColor: 'rgba(139,148,158,0.1)', borderColor: 'rgba(139,148,158,0.2)' }]}>
                        <Text style={[styles.chipText, { color: statusColor }]}>{statusLabel}</Text>
                      </View>
                      <Text style={styles.completedSongTitle} numberOfLines={1}>{item.songTitle}</Text>
                      <Text style={styles.completedPerformers} numberOfLines={1}>{item.performers.join(' & ')}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Members tab */}
        {tab === 'members' && (
          <View style={styles.tabContent}>
            <Text style={[styles.tabContentCount, { marginBottom: 12 }]}>
              Turn Tracker — fair selection indicator
            </Text>
            {allMembers.map(member => {
              const groupLabel = isMultiGroup ? memberGroupMap.get(member.uid) : undefined;
              const count = performCounts[member.displayName] ?? 0;
              const maxCount = Math.max(...Object.values(performCounts), 1);
              const pct = (count / maxCount) * 100;
              const isActive = nowPlaying?.performers.includes(member.displayName);

              return (
                <View
                  key={member.uid}
                  style={[
                    styles.memberRow,
                    isActive && { backgroundColor: 'rgba(245,158,11,0.06)', borderColor: 'rgba(245,158,11,0.3)' },
                  ]}
                >
                  <Avatar name={member.displayName} size={36} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.memberNameRow}>
                      <Text style={styles.memberName}>
                        {member.displayName}
                        {member.uid === currentUser.uid && (
                          <Text style={{ color: C.muted, fontWeight: '400', fontSize: 12 }}> (you)</Text>
                        )}
                      </Text>
                      <Text style={styles.memberCount}>
                        {count} turn{count !== 1 ? 's' : ''}
                        {isActive ? '  🎤' : ''}
                      </Text>
                    </View>
                    {groupLabel ? (
                      <Text style={{ color: C.blue, fontSize: 11, marginBottom: 6 }}>{groupLabel}</Text>
                    ) : <View style={{ height: 6 }} />}
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.max(pct, count > 0 ? 8 : 0)}%`,
                            backgroundColor: isActive ? C.warning : count === 0 ? C.border : C.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add Song Modal */}
      <Modal
        visible={showAddSong}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { setShowAddSong(false); resetAddSongForm(); }}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            {/* Modal header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => { setShowAddSong(false); resetAddSongForm(); }}>
                <Text style={{ color: C.muted, fontSize: 16 }}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Add Song to Queue</Text>
              <TouchableOpacity
                onPress={handleAddSong}
                disabled={!songTitle.trim() || validatePerformers() !== ''}
              >
                <Text style={[
                  styles.modalDoneText,
                  (!songTitle.trim() || validatePerformers() !== '') && { opacity: 0.4 },
                ]}>Add</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
              {/* Song Search */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Song Title *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Search library or type manually…"
                  placeholderTextColor={C.muted}
                  value={songSearch}
                  onChangeText={t => {
                    setSongSearch(t);
                    setSongTitle(t);
                    setShowSuggestions(true);
                    setSongErrors(p => ({ ...p, songTitle: '' }));
                  }}
                  onFocus={() => setShowSuggestions(true)}
                />
                {songErrors.songTitle ? (
                  <Text style={styles.fieldError}>{songErrors.songTitle}</Text>
                ) : null}
                {showSuggestions && suggestions.length > 0 && (
                  <View style={styles.suggestionBox}>
                    {suggestions.slice(0, 6).map(s => (
                      <TouchableOpacity
                        key={s.songId}
                        style={styles.suggestionItem}
                        onPress={() => selectSuggestion(s)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.suggestionTitle}>{s.title}</Text>
                        <Text style={styles.suggestionArtist}>{s.artist}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Artist */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Artist</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Arijit Singh"
                  placeholderTextColor={C.muted}
                  value={artist}
                  onChangeText={setArtist}
                />
              </View>

              {/* Style selector */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Style</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {styles.map(s => (
                    <TouchableOpacity
                      key={s.styleId}
                      style={[
                        styles.styleChip,
                        s.styleId === styleId && styles.styleChipActive,
                      ]}
                      onPress={() => { setStyleId(s.styleId); setSelectedPerformers([]); }}
                      activeOpacity={0.8}
                    >
                      <Text style={[
                        styles.styleChipText,
                        s.styleId === styleId && styles.styleChipTextActive,
                      ]}>{s.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Performer selector */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Performers *</Text>
                {selectedStyle && (
                  <Text style={styles.performerHint}>
                    {selectedStyle.maxPerformers === 0
                      ? `Select ${selectedStyle.minPerformers}+ performers`
                      : selectedStyle.minPerformers === selectedStyle.maxPerformers
                      ? `Select exactly ${selectedStyle.minPerformers} performer${selectedStyle.minPerformers !== 1 ? 's' : ''}`
                      : `Select ${selectedStyle.minPerformers}–${selectedStyle.maxPerformers} performers`}
                  </Text>
                )}
                {allMembers.map(member => {
                  const selected = selectedPerformers.includes(member.displayName);
                  return (
                    <TouchableOpacity
                      key={member.uid}
                      style={[styles.performerRow2, selected && styles.performerRow2Active]}
                      onPress={() => togglePerformer(member.displayName)}
                      activeOpacity={0.8}
                    >
                      <Avatar name={member.displayName} size={28} />
                      <Text style={[styles.performerRowName, selected && { color: C.primaryBright }]}>
                        {member.displayName}
                      </Text>
                      {isMultiGroup && memberGroupMap.get(member.uid) && (
                        <Text style={{ color: C.muted, fontSize: 11 }}>{memberGroupMap.get(member.uid)}</Text>
                      )}
                      {selected && <Text style={{ color: C.primaryBright, fontSize: 18 }}>✓</Text>}
                    </TouchableOpacity>
                  );
                })}
                {songErrors.performers ? (
                  <Text style={styles.fieldError}>{songErrors.performers}</Text>
                ) : null}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bg },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: { marginBottom: 10 },
  backBtnText: { color: C.primaryBright, fontSize: 14 },
  headerMeta: { flexDirection: 'row', alignItems: 'center' },
  liveBadge: {
    backgroundColor: C.error,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveBadgeText: { color: '#fff', fontWeight: '800', fontSize: 11, letterSpacing: 0.5 },
  eventTitle: { fontSize: 16, fontWeight: '700', color: C.text },
  eventSubtitle: { fontSize: 12, color: C.muted, marginTop: 2 },
  scroll: { flex: 1 },
  nowPlayingCard: {
    margin: 16,
    backgroundColor: 'rgba(245,158,11,0.06)',
    borderWidth: 1.5,
    borderColor: C.warning,
    borderRadius: 16,
    padding: 20,
  },
  nowPlayingBadge: {
    backgroundColor: 'rgba(245,158,11,0.2)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  nowPlayingBadgeText: { color: C.warning, fontWeight: '700', fontSize: 12, letterSpacing: 0.5 },
  nowPlayingTitle: { fontSize: 22, fontWeight: '700', color: C.warning, marginBottom: 4 },
  nowPlayingArtist: { fontSize: 14, color: C.muted, marginBottom: 14 },
  performerRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  performerChip: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  performerName: { color: C.text, fontWeight: '500', fontSize: 14 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3 },
  chipText: { fontSize: 11, fontWeight: '500' },
  hostActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245,158,11,0.2)',
  },
  hostBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  hostBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  emptyNowPlaying: {
    margin: 16,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 3,
    gap: 2,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 7,
  },
  tabBtnActive: { backgroundColor: C.primary },
  tabBtnText: { color: C.muted, fontWeight: '500', fontSize: 13 },
  tabBtnTextActive: { color: '#fff', fontWeight: '600' },
  tabContent: { paddingHorizontal: 16, paddingTop: 16 },
  tabContentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tabContentCount: { color: C.muted, fontSize: 13 },
  addSongBtn: {
    backgroundColor: C.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
  },
  addSongBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  emptyQueue: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  queueNumber: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueNumberText: { color: C.muted, fontSize: 12, fontWeight: '700' },
  queueSongTitle: { color: C.text, fontWeight: '600', fontSize: 14, marginBottom: 3 },
  queueMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  queueMetaText: { color: C.muted, fontSize: 12 },
  avatarStack: { flexDirection: 'row' },
  avatarInStack: { marginLeft: -6 },
  reorderBtns: { flexDirection: 'column', gap: 2 },
  reorderBtn: {
    backgroundColor: C.surface,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  reorderBtnDisabled: { opacity: 0.3 },
  reorderBtnText: { color: C.muted, fontSize: 11 },
  completedHeader: {
    color: C.muted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  completedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 6,
  },
  completedSongTitle: { flex: 1, color: C.muted, fontSize: 13 },
  completedPerformers: { color: C.muted, fontSize: 12 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    marginBottom: 10,
  },
  memberNameRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  memberName: { color: C.text, fontWeight: '500', fontSize: 14 },
  memberCount: { color: C.muted, fontSize: 12 },
  progressBar: {
    height: 5,
    backgroundColor: C.surface,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  // Modal styles
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    backgroundColor: C.surface,
  },
  modalTitle: { color: C.text, fontWeight: '700', fontSize: 16 },
  modalDoneText: { color: C.primaryBright, fontWeight: '700', fontSize: 16 },
  fieldGroup: { marginBottom: 20 },
  fieldLabel: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  input: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: C.text,
    fontSize: 15,
  },
  fieldError: { color: C.error, fontSize: 12, marginTop: 6 },
  suggestionBox: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  suggestionTitle: { color: C.text, fontWeight: '500', fontSize: 14 },
  suggestionArtist: { color: C.muted, fontSize: 13 },
  styleChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  styleChipActive: {
    backgroundColor: 'rgba(124,58,237,0.2)',
    borderColor: C.primary,
  },
  styleChipText: { color: C.text, fontSize: 13 },
  styleChipTextActive: { color: C.primaryBright, fontWeight: '600' },
  performerHint: { color: C.muted, fontSize: 12, marginBottom: 8 },
  performerRow2: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  performerRow2Active: {
    backgroundColor: 'rgba(124,58,237,0.12)',
    borderColor: C.primary,
  },
  performerRowName: { flex: 1, color: C.text, fontSize: 14, fontWeight: '500' },
});
