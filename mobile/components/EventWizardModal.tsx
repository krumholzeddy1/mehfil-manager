import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppContext } from '../context/AppContext';
import { C } from '../theme';
import type { Group } from '../types';

interface Props {
  onClose: () => void;
}

const STEPS = ['Details', 'Groups', 'Facilitators', 'Review'];

export default function EventWizardModal({ onClose }: Props) {
  const { currentUser, groups, themes, addEvent } = useAppContext();
  const [step, setStep] = useState(0);

  // Step 1
  const [title, setTitle] = useState('');
  const [themeId, setThemeId] = useState('');
  const [date, setDate] = useState('');

  // Step 2
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);

  // Step 3
  const [selectedFacilitatorIds, setSelectedFacilitatorIds] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const userGroups = groups.filter(g => g.members.some(m => m.uid === currentUser?.uid));

  const facilitatorPool: { uid: string; displayName: string; groupName: string }[] = [];
  const seen = new Set<string>();
  selectedGroupIds.forEach(gid => {
    const g = groups.find(grp => grp.groupId === gid);
    g?.members.forEach(m => {
      if (!seen.has(m.uid)) {
        seen.add(m.uid);
        facilitatorPool.push({ uid: m.uid, displayName: m.displayName, groupName: g.name });
      }
    });
  });

  const ownerGroupId = selectedGroupIds[0] ?? '';

  const canNext = () => {
    if (step === 0) return title.trim().length > 0 && themeId && date.trim().length > 0;
    if (step === 1) return selectedGroupIds.length > 0;
    return true;
  };

  const handleCreate = async () => {
    if (!currentUser) return;
    setSubmitting(true);
    try {
      await addEvent(ownerGroupId, selectedGroupIds, selectedFacilitatorIds, title.trim(), themeId, date.trim());
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create event.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleGroup = (gid: string) => {
    setSelectedGroupIds(prev =>
      prev.includes(gid) ? prev.filter(id => id !== gid) : [...prev, gid]
    );
  };

  const toggleFacilitator = (uid: string) => {
    setSelectedFacilitatorIds(prev =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const selectedTheme = themes.find(t => t.themeId === themeId);

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: C.muted, fontSize: 15 }}>✕ Cancel</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>New Event</Text>
          <View style={{ width: 70 }} />
        </View>

        {/* Step indicator */}
        <View style={s.stepRow}>
          {STEPS.map((label, i) => (
            <View key={i} style={s.stepItem}>
              <View style={[s.stepCircle, i === step && s.stepActive, i < step && s.stepDone]}>
                <Text style={[s.stepNum, (i === step || i < step) && { color: '#fff' }]}>
                  {i < step ? '✓' : String(i + 1)}
                </Text>
              </View>
              <Text style={[s.stepLabel, i === step && { color: C.text }]}>{label}</Text>
            </View>
          ))}
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>

          {/* Step 1: Details */}
          {step === 0 && (
            <View>
              <Text style={s.fieldLabel}>EVENT TITLE *</Text>
              <TextInput
                style={s.input}
                placeholder="e.g. Bollywood Night"
                placeholderTextColor={C.muted}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={s.fieldLabel}>THEME *</Text>
              <View style={s.themeGrid}>
                {themes.map(t => (
                  <TouchableOpacity
                    key={t.themeId}
                    style={[s.themeTile, themeId === t.themeId && s.themeTileActive]}
                    onPress={() => setThemeId(t.themeId)}
                  >
                    <Text style={{ fontSize: 28 }}>{t.emoji}</Text>
                    <Text style={[s.themeName, themeId === t.themeId && { color: C.primaryBright }]}>{t.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.fieldLabel}>DATE & TIME *</Text>
              <TextInput
                style={s.input}
                placeholder="YYYY-MM-DDTHH:MM (e.g. 2026-08-15T19:00)"
                placeholderTextColor={C.muted}
                value={date}
                onChangeText={setDate}
              />
            </View>
          )}

          {/* Step 2: Groups */}
          {step === 1 && (
            <View>
              <Text style={s.stepDesc}>Which groups will participate? The first selected becomes the host group.</Text>
              {userGroups.map((g, i) => {
                const selected = selectedGroupIds.includes(g.groupId);
                const isOwner = selectedGroupIds[0] === g.groupId && selected;
                return (
                  <TouchableOpacity
                    key={g.groupId}
                    style={[s.selectRow, selected && s.selectRowActive]}
                    onPress={() => toggleGroup(g.groupId)}
                  >
                    <View style={[s.checkbox, selected && s.checkboxActive]}>
                      {selected && <Text style={{ color: '#fff', fontSize: 12 }}>✓</Text>}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.selectName}>
                        {g.name} {isOwner ? '★' : ''}
                      </Text>
                      <Text style={s.selectSub}>{g.members.length} members</Text>
                    </View>
                    {isOwner && <Text style={s.ownerBadge}>Host</Text>}
                  </TouchableOpacity>
                );
              })}
              {userGroups.length === 0 && (
                <Text style={{ color: C.muted, textAlign: 'center', marginTop: 20 }}>
                  No groups found. Create a group in Setup first.
                </Text>
              )}
            </View>
          )}

          {/* Step 3: Facilitators */}
          {step === 2 && (
            <View>
              <Text style={s.stepDesc}>Facilitators can manage the queue regardless of their group role. Optional.</Text>
              {facilitatorPool.map(m => {
                const selected = selectedFacilitatorIds.includes(m.uid);
                return (
                  <TouchableOpacity
                    key={m.uid}
                    style={[s.selectRow, selected && s.selectRowActive]}
                    onPress={() => toggleFacilitator(m.uid)}
                  >
                    <View style={[s.checkbox, selected && s.checkboxActive]}>
                      {selected && <Text style={{ color: '#fff', fontSize: 12 }}>✓</Text>}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.selectName}>{m.displayName}</Text>
                      <Text style={s.selectSub}>{m.groupName}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity style={s.skipBtn} onPress={() => setStep(3)}>
                <Text style={{ color: C.muted, fontSize: 14 }}>Skip — no facilitators</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Step 4: Review */}
          {step === 3 && (
            <View>
              <Text style={s.reviewTitle}>Review & Create</Text>
              <View style={s.reviewCard}>
                <ReviewRow label="Title" value={title} />
                <ReviewRow label="Theme" value={selectedTheme ? `${selectedTheme.emoji} ${selectedTheme.name}` : '—'} />
                <ReviewRow label="Date" value={date} />
                <ReviewRow label="Groups" value={
                  selectedGroupIds.map(gid => {
                    const g = groups.find(grp => grp.groupId === gid);
                    return g ? `${g.name}${gid === ownerGroupId ? ' ★' : ''}` : gid;
                  }).join(', ')
                } />
                <ReviewRow label="Facilitators" value={
                  selectedFacilitatorIds.length === 0
                    ? 'None'
                    : facilitatorPool.filter(m => selectedFacilitatorIds.includes(m.uid)).map(m => m.displayName).join(', ')
                } />
              </View>
              {error ? <Text style={{ color: C.error, marginTop: 8 }}>{error}</Text> : null}
              <TouchableOpacity
                style={[s.createBtn, submitting && { opacity: 0.6 }]}
                onPress={handleCreate}
                disabled={submitting}
              >
                <Text style={s.createBtnText}>{submitting ? 'Creating…' : '🎉 Create Event'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Footer nav */}
        {step < 3 && (
          <View style={s.footer}>
            {step > 0 ? (
              <TouchableOpacity style={s.backBtn} onPress={() => setStep(s => s - 1)}>
                <Text style={{ color: C.muted, fontSize: 15 }}>← Back</Text>
              </TouchableOpacity>
            ) : <View style={{ flex: 1 }} />}
            <TouchableOpacity
              style={[s.nextBtn, !canNext() && { opacity: 0.4 }]}
              onPress={() => setStep(s => s + 1)}
              disabled={!canNext()}
            >
              <Text style={s.nextBtnText}>Next →</Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 8 }}>
      <Text style={{ color: C.muted, width: 90, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: C.text, flex: 1, fontSize: 13 }}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  headerTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  stepRow: { flexDirection: 'row', justifyContent: 'center', paddingVertical: 16, gap: 8 },
  stepItem: { alignItems: 'center', width: 72 },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  stepActive: { backgroundColor: C.primary, borderColor: C.primary },
  stepDone: { backgroundColor: C.success, borderColor: C.success },
  stepNum: { color: C.muted, fontWeight: '700', fontSize: 13 },
  stepLabel: { color: C.muted, fontSize: 11, marginTop: 4, textAlign: 'center' },
  stepDesc: { color: C.muted, fontSize: 14, marginBottom: 20, lineHeight: 20 },
  fieldLabel: { color: C.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 6, marginTop: 16 },
  input: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 8, padding: 12, color: C.text, fontSize: 15 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  themeTile: { width: '22%', aspectRatio: 1, backgroundColor: C.surface, borderRadius: 10, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  themeTileActive: { borderColor: C.primary, backgroundColor: 'rgba(124,58,237,0.15)' },
  themeName: { color: C.muted, fontSize: 10, marginTop: 4, textAlign: 'center' },
  selectRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 8, borderWidth: 1, borderColor: C.border, padding: 12, marginBottom: 8, gap: 12 },
  selectRowActive: { borderColor: C.primary, backgroundColor: 'rgba(124,58,237,0.1)' },
  checkbox: { width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: C.primary, borderColor: C.primary },
  selectName: { color: C.text, fontSize: 15, fontWeight: '600' },
  selectSub: { color: C.muted, fontSize: 12, marginTop: 2 },
  ownerBadge: { color: C.primaryBright, fontSize: 12, fontWeight: '700' },
  skipBtn: { alignItems: 'center', paddingVertical: 16 },
  reviewTitle: { color: C.text, fontSize: 20, fontWeight: '700', marginBottom: 16 },
  reviewCard: { backgroundColor: C.surface, borderRadius: 10, borderWidth: 1, borderColor: C.border, padding: 16 },
  createBtn: { backgroundColor: C.primary, borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 20 },
  createBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  footer: { flexDirection: 'row', padding: 16, borderTopWidth: 1, borderTopColor: C.border, gap: 12 },
  backBtn: { flex: 1, padding: 14, alignItems: 'center' },
  nextBtn: { flex: 2, backgroundColor: C.primary, borderRadius: 8, padding: 14, alignItems: 'center' },
  nextBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
