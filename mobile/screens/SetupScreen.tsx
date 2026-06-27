import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  TextInput,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppContext } from '../context/AppContext';
import { C } from '../theme';
import type { Group, Theme, PerformanceStyle, Song, Role } from '../types';

type Tab = 'groups' | 'themes' | 'styles' | 'songs';

const TABS: { key: Tab; label: string }[] = [
  { key: 'groups', label: 'Groups' },
  { key: 'themes', label: 'Themes' },
  { key: 'styles', label: 'Styles' },
  { key: 'songs', label: 'Songs' },
];

function stylePerformerLabel(style: PerformanceStyle): string {
  if (style.maxPerformers === 0) return `${style.minPerformers}+ performers`;
  if (style.minPerformers === style.maxPerformers) {
    return `${style.minPerformers} performer${style.minPerformers !== 1 ? 's' : ''}`;
  }
  return `${style.minPerformers}–${style.maxPerformers} performers`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(p => p[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function InitialsCircle({ name, size = 34 }: { name: string; size?: number }) {
  const hue = (name.charCodeAt(0) * 15) % 360;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: `hsl(${hue}, 55%, 38%)`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#fff', fontSize: size * 0.35, fontWeight: '700' }}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

// ─── Groups Tab ────────────────────────────────────────────────────────────────

function GroupsTab() {
  const { currentUser, groups, addGroup, addMember, removeMember } = useAppContext();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) return;
    await addGroup(newGroupName.trim(), newGroupDesc.trim());
    setNewGroupName('');
    setNewGroupDesc('');
    setShowNewGroup(false);
  };

  const handleAddMember = async (groupId: string) => {
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
    await addMember(groupId, newMemberName.trim(), newMemberEmail.trim());
    setNewMemberName('');
    setNewMemberEmail('');
  };

  const canManageGroup = (group: Group): boolean => {
    if (!currentUser) return false;
    const me = group.members.find(m => m.uid === currentUser.uid);
    return me?.role === 'owner' || me?.role === 'admin';
  };

  const roleLabel: Record<Role, string> = {
    owner: 'Owner',
    admin: 'Admin',
    moderator: 'Mod',
    member: 'Member',
  };

  const roleColor: Record<Role, string> = {
    owner: C.warning,
    admin: C.primaryBright,
    moderator: C.blue,
    member: C.muted,
  };

  return (
    <View style={styles.tabPane}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionCount}>{groups.length} group{groups.length !== 1 ? 's' : ''}</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowNewGroup(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnText}>+ New Group</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={groups}
        keyExtractor={g => g.groupId}
        scrollEnabled={false}
        renderItem={({ item: group }) => {
          const expanded = expandedId === group.groupId;
          const myRole = group.members.find(m => m.uid === currentUser?.uid)?.role;
          const canManage = canManageGroup(group);

          return (
            <View style={[styles.card, expanded && { borderColor: C.primary }]}>
              <TouchableOpacity
                onPress={() => setExpandedId(expanded ? null : group.groupId)}
                activeOpacity={0.8}
              >
                <View style={styles.groupCardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.groupName}>{group.name}</Text>
                    {group.description ? (
                      <Text style={styles.groupDesc} numberOfLines={1}>{group.description}</Text>
                    ) : null}
                    <Text style={styles.groupMeta}>{group.members.length} member{group.members.length !== 1 ? 's' : ''}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    {myRole && (
                      <View style={[styles.roleChip, { borderColor: roleColor[myRole] }]}>
                        <Text style={[styles.roleChipText, { color: roleColor[myRole] }]}>
                          {roleLabel[myRole]}
                        </Text>
                      </View>
                    )}
                    <Text style={{ color: C.muted, fontSize: 16 }}>{expanded ? '▲' : '▼'}</Text>
                  </View>
                </View>
              </TouchableOpacity>

              {expanded && (
                <View style={styles.groupExpanded}>
                  <View style={styles.divider} />

                  {group.members.map(member => (
                    <View key={member.uid} style={styles.memberRow}>
                      <InitialsCircle name={member.displayName} size={34} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.memberName}>{member.displayName}</Text>
                        <Text style={[styles.memberRole, { color: roleColor[member.role] }]}>
                          {roleLabel[member.role]}
                        </Text>
                      </View>
                      {canManage && member.role !== 'owner' && (
                        <TouchableOpacity
                          onPress={() =>
                            Alert.alert(
                              'Remove Member',
                              `Remove ${member.displayName} from ${group.name}?`,
                              [
                                { text: 'Cancel', style: 'cancel' },
                                { text: 'Remove', style: 'destructive', onPress: () => removeMember(group.groupId, member.uid) },
                              ]
                            )
                          }
                          style={styles.removeBtn}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.removeBtnText}>Remove</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}

                  {canManage && (
                    <View style={styles.addMemberForm}>
                      <Text style={styles.addMemberLabel}>Add Member</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Display name"
                        placeholderTextColor={C.muted}
                        value={newMemberName}
                        onChangeText={setNewMemberName}
                      />
                      <TextInput
                        style={[styles.input, { marginTop: 8 }]}
                        placeholder="Email"
                        placeholderTextColor={C.muted}
                        value={newMemberEmail}
                        onChangeText={setNewMemberEmail}
                        autoCapitalize="none"
                        keyboardType="email-address"
                      />
                      <TouchableOpacity
                        style={[styles.addBtn, { marginTop: 10, alignSelf: 'flex-end' }]}
                        onPress={() => handleAddMember(group.groupId)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.addBtnText}>Add</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyTitle}>No groups yet</Text>
            <Text style={styles.emptyDesc}>Create a group to organize your karaoke community.</Text>
          </View>
        }
      />

      {/* New Group Modal */}
      <Modal visible={showNewGroup} animationType="slide" transparent onRequestClose={() => setShowNewGroup(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>New Group</Text>
            <TextInput
              style={styles.input}
              placeholder="Group name *"
              placeholderTextColor={C.muted}
              value={newGroupName}
              onChangeText={setNewGroupName}
            />
            <TextInput
              style={[styles.input, { marginTop: 12 }]}
              placeholder="Description (optional)"
              placeholderTextColor={C.muted}
              value={newGroupDesc}
              onChangeText={setNewGroupDesc}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }]}
                onPress={() => setShowNewGroup(false)}
                activeOpacity={0.8}
              >
                <Text style={{ color: C.muted, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.primary, opacity: newGroupName.trim() ? 1 : 0.5 }]}
                onPress={handleAddGroup}
                disabled={!newGroupName.trim()}
                activeOpacity={0.8}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Themes Tab ────────────────────────────────────────────────────────────────

function ThemesTab() {
  const { themes, addTheme, deleteTheme } = useAppContext();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [description, setDescription] = useState('');

  const handleAdd = async () => {
    if (!name.trim() || !emoji.trim()) return;
    await addTheme(name.trim(), emoji.trim(), description.trim());
    setName(''); setEmoji(''); setDescription('');
    setShowNew(false);
  };

  return (
    <View style={styles.tabPane}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionCount}>{themes.length} theme{themes.length !== 1 ? 's' : ''}</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowNew(true)} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ New Theme</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={themes}
        keyExtractor={t => t.themeId}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        scrollEnabled={false}
        renderItem={({ item: theme }) => (
          <View style={[styles.card, styles.themeTile]}>
            <TouchableOpacity
              style={styles.themeDeleteBtn}
              onPress={() =>
                Alert.alert('Delete Theme', `Delete "${theme.name}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteTheme(theme.themeId) },
                ])
              }
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Text style={{ color: C.muted, fontSize: 14 }}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.themeEmoji}>{theme.emoji}</Text>
            <Text style={styles.themeName} numberOfLines={2}>{theme.name}</Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎨</Text>
            <Text style={styles.emptyTitle}>No themes yet</Text>
            <Text style={styles.emptyDesc}>Add themes like Bollywood, Pop, or Jazz.</Text>
          </View>
        }
      />

      <Modal visible={showNew} animationType="slide" transparent onRequestClose={() => setShowNew(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>New Theme</Text>
            <TextInput style={styles.input} placeholder="Name *" placeholderTextColor={C.muted} value={name} onChangeText={setName} />
            <TextInput style={[styles.input, { marginTop: 12 }]} placeholder="Emoji *" placeholderTextColor={C.muted} value={emoji} onChangeText={setEmoji} />
            <TextInput style={[styles.input, { marginTop: 12 }]} placeholder="Description (optional)" placeholderTextColor={C.muted} value={description} onChangeText={setDescription} />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }]} onPress={() => setShowNew(false)} activeOpacity={0.8}>
                <Text style={{ color: C.muted, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.primary, opacity: name.trim() && emoji.trim() ? 1 : 0.5 }]}
                onPress={handleAdd}
                disabled={!name.trim() || !emoji.trim()}
                activeOpacity={0.8}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles Tab ────────────────────────────────────────────────────────────────

function StylesTab() {
  const { styles: perfStyles, addStyle, deleteStyle } = useAppContext();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [min, setMin] = useState('1');
  const [max, setMax] = useState('1');

  const handleAdd = async () => {
    if (!name.trim()) return;
    const minNum = parseInt(min, 10) || 1;
    const maxNum = parseInt(max, 10) || 0;
    await addStyle(name.trim(), minNum, maxNum);
    setName(''); setMin('1'); setMax('1');
    setShowNew(false);
  };

  return (
    <View style={styles.tabPane}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionCount}>{perfStyles.length} style{perfStyles.length !== 1 ? 's' : ''}</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowNew(true)} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ New Style</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={perfStyles}
        keyExtractor={s => s.styleId}
        scrollEnabled={false}
        renderItem={({ item: style }) => (
          <View style={[styles.card, styles.styleRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.styleName}>{style.name}</Text>
              <Text style={styles.styleLabel}>{stylePerformerLabel(style)}</Text>
            </View>
            <TouchableOpacity
              onPress={() =>
                Alert.alert('Delete Style', `Delete "${style.name}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteStyle(style.styleId) },
                ])
              }
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Text style={{ color: C.muted, fontSize: 16 }}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎭</Text>
            <Text style={styles.emptyTitle}>No styles yet</Text>
            <Text style={styles.emptyDesc}>Add styles like Solo, Duet, or Group.</Text>
          </View>
        }
      />

      <Modal visible={showNew} animationType="slide" transparent onRequestClose={() => setShowNew(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>New Style</Text>
            <TextInput style={styles.input} placeholder="Style name *" placeholderTextColor={C.muted} value={name} onChangeText={setName} />
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Min performers</Text>
                <TextInput
                  style={styles.input}
                  placeholder="1"
                  placeholderTextColor={C.muted}
                  value={min}
                  onChangeText={setMin}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Max (0 = unlimited)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={C.muted}
                  value={max}
                  onChangeText={setMax}
                  keyboardType="numeric"
                />
              </View>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }]} onPress={() => setShowNew(false)} activeOpacity={0.8}>
                <Text style={{ color: C.muted, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.primary, opacity: name.trim() ? 1 : 0.5 }]}
                onPress={handleAdd}
                disabled={!name.trim()}
                activeOpacity={0.8}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Songs Tab ─────────────────────────────────────────────────────────────────

function SongsTab() {
  const { songs, themes, addSong, deleteSong } = useAppContext();
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [selectedThemeIds, setSelectedThemeIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return songs;
    return songs.filter(
      s =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q)
    );
  }, [songs, search]);

  const toggleTheme = (id: string) => {
    setSelectedThemeIds(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  const handleAdd = async () => {
    if (!title.trim()) return;
    await addSong(title.trim(), artist.trim(), selectedThemeIds);
    setTitle(''); setArtist(''); setSelectedThemeIds([]);
    setShowNew(false);
  };

  const getThemeEmoji = (id: string) => themes.find(t => t.themeId === id)?.emoji ?? '🎵';
  const getThemeName = (id: string) => themes.find(t => t.themeId === id)?.name ?? id;

  return (
    <View style={styles.tabPane}>
      <TextInput
        style={[styles.input, { marginBottom: 12 }]}
        placeholder="Search songs…"
        placeholderTextColor={C.muted}
        value={search}
        onChangeText={setSearch}
      />
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionCount}>{filtered.length} song{filtered.length !== 1 ? 's' : ''}</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowNew(true)} activeOpacity={0.8}>
          <Text style={styles.addBtnText}>+ Add Song</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={s => s.songId}
        scrollEnabled={false}
        renderItem={({ item: song }) => (
          <View style={[styles.card, styles.songRow]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.songTitle}>{song.title}</Text>
              <Text style={styles.songArtist}>{song.artist}</Text>
              {song.themeIds.length > 0 && (
                <View style={styles.themeChipsRow}>
                  {song.themeIds.map(tid => (
                    <View key={tid} style={styles.themeChip}>
                      <Text style={styles.themeChipText}>
                        {getThemeEmoji(tid)} {getThemeName(tid)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
            <TouchableOpacity
              onPress={() =>
                Alert.alert('Delete Song', `Delete "${song.title}"?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteSong(song.songId) },
                ])
              }
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Text style={{ color: C.muted, fontSize: 16 }}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎵</Text>
            <Text style={styles.emptyTitle}>No songs found</Text>
            <Text style={styles.emptyDesc}>Add songs to build your karaoke library.</Text>
          </View>
        }
      />

      <Modal visible={showNew} animationType="slide" transparent onRequestClose={() => setShowNew(false)}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.modalSheet, { maxHeight: '90%' }]}>
              <Text style={styles.modalTitle}>Add Song</Text>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <TextInput
                  style={styles.input}
                  placeholder="Song title *"
                  placeholderTextColor={C.muted}
                  value={title}
                  onChangeText={setTitle}
                />
                <TextInput
                  style={[styles.input, { marginTop: 12 }]}
                  placeholder="Artist"
                  placeholderTextColor={C.muted}
                  value={artist}
                  onChangeText={setArtist}
                />
                {themes.length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={styles.fieldLabel}>Themes</Text>
                    {themes.map(t => {
                      const selected = selectedThemeIds.includes(t.themeId);
                      return (
                        <TouchableOpacity
                          key={t.themeId}
                          style={[styles.checkRow, selected && styles.checkRowActive]}
                          onPress={() => toggleTheme(t.themeId)}
                          activeOpacity={0.8}
                        >
                          <Text style={{ fontSize: 18 }}>{t.emoji}</Text>
                          <Text style={[styles.checkRowLabel, selected && { color: C.primaryBright }]}>
                            {t.name}
                          </Text>
                          {selected && <Text style={{ color: C.primaryBright, fontSize: 16 }}>✓</Text>}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }]}
                  onPress={() => setShowNew(false)}
                  activeOpacity={0.8}
                >
                  <Text style={{ color: C.muted, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: C.primary, opacity: title.trim() ? 1 : 0.5 }]}
                  onPress={handleAdd}
                  disabled={!title.trim()}
                  activeOpacity={0.8}
                >
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

// ─── SetupScreen ───────────────────────────────────────────────────────────────

export default function SetupScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('groups');

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>⚙️ Setup</Text>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabBtnText, activeTab === tab.key && styles.tabBtnTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {activeTab === 'groups' && <GroupsTab />}
        {activeTab === 'themes' && <ThemesTab />}
        {activeTab === 'styles' && <StylesTab />}
        {activeTab === 'songs' && <SongsTab />}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bg },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: C.text },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: C.surface,
  },
  tabBtnActive: { backgroundColor: C.primary },
  tabBtnText: { color: C.muted, fontSize: 12, fontWeight: '600' },
  tabBtnTextActive: { color: '#fff' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  tabPane: {},

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionCount: { color: C.muted, fontSize: 13 },
  addBtn: {
    backgroundColor: C.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },

  card: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 10,
  },

  // Groups
  groupCardHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  groupName: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 2 },
  groupDesc: { fontSize: 13, color: C.muted, marginBottom: 4 },
  groupMeta: { fontSize: 12, color: C.muted },
  roleChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  roleChipText: { fontSize: 11, fontWeight: '600' },
  groupExpanded: { marginTop: 10 },
  divider: { height: 1, backgroundColor: C.border, marginBottom: 10 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  memberName: { fontSize: 14, fontWeight: '500', color: C.text },
  memberRole: { fontSize: 12 },
  removeBtn: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  removeBtnText: { color: C.error, fontSize: 12, fontWeight: '600' },
  addMemberForm: {
    marginTop: 10,
    padding: 12,
    backgroundColor: C.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  addMemberLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },

  // Themes
  themeTile: { flex: 1, alignItems: 'center', position: 'relative', paddingTop: 20 },
  themeDeleteBtn: { position: 'absolute', top: 8, right: 10 },
  themeEmoji: { fontSize: 32, marginBottom: 6 },
  themeName: { fontSize: 13, fontWeight: '600', color: C.text, textAlign: 'center' },

  // Styles
  styleRow: { flexDirection: 'row', alignItems: 'center' },
  styleName: { fontSize: 15, fontWeight: '600', color: C.text, marginBottom: 2 },
  styleLabel: { fontSize: 12, color: C.muted },

  // Songs
  songRow: { flexDirection: 'row', alignItems: 'flex-start' },
  songTitle: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: 2 },
  songArtist: { fontSize: 13, color: C.muted, marginBottom: 6 },
  themeChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  themeChip: {
    backgroundColor: 'rgba(124,58,237,0.12)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  themeChipText: { fontSize: 11, color: C.primaryBright },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 24,
    paddingBottom: 36,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: C.text,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },

  // Shared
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
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  checkRowActive: {
    backgroundColor: 'rgba(124,58,237,0.12)',
    borderColor: C.primary,
  },
  checkRowLabel: { flex: 1, color: C.text, fontSize: 14, fontWeight: '500' },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 16,
  },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: C.text, marginBottom: 6 },
  emptyDesc: { fontSize: 13, color: C.muted, textAlign: 'center', paddingHorizontal: 20 },
});
