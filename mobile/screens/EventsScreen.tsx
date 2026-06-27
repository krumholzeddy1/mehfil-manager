import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppContext } from '../context/AppContext';
import EventWizardModal from '../components/EventWizardModal';
import { C } from '../theme';
import type { Event, EventStatus } from '../types';
import type { EventsStackParamList } from '../App';

type Nav = NativeStackNavigationProp<EventsStackParamList, 'EventsList'>;

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const STATUS_CONFIG: Record<EventStatus, { label: string; bg: string; color: string; borderColor: string }> = {
  planned:  { label: 'Planned',    bg: 'rgba(14,165,233,0.12)',  color: C.blue,    borderColor: 'rgba(14,165,233,0.3)' },
  live:     { label: '🔴 Live',    bg: 'rgba(16,185,129,0.12)',  color: C.success, borderColor: 'rgba(16,185,129,0.35)' },
  archived: { label: 'Archived',   bg: 'rgba(139,148,158,0.1)', color: C.muted,   borderColor: 'rgba(139,148,158,0.2)' },
};

export default function EventsScreen() {
  const navigation = useNavigation<Nav>();
  const { currentUser, groups, themes, events, goLive } = useAppContext();
  const [showWizard, setShowWizard] = useState(false);

  if (!currentUser) return null;

  // Events visible to this user (member of any participating group)
  const visibleEvents = events.filter(event =>
    event.participatingGroupIds.some(gid =>
      groups.find(g => g.groupId === gid)?.members.some(m => m.uid === currentUser.uid)
    )
  );

  const grouped = {
    live:     visibleEvents.filter(e => e.status === 'live'),
    planned:  visibleEvents.filter(e => e.status === 'planned'),
    archived: visibleEvents.filter(e => e.status === 'archived'),
  };

  const canManageEvent = (event: Event): boolean => {
    const ownerGroup = groups.find(g => g.groupId === event.ownerGroupId);
    const member = ownerGroup?.members.find(m => m.uid === currentUser.uid);
    if (member && ['owner', 'admin', 'moderator'].includes(member.role)) return true;
    return event.facilitatorIds.includes(currentUser.uid);
  };

  const renderEventCard = (event: Event) => {
    const sc = STATUS_CONFIG[event.status];
    const theme = themes.find(t => t.themeId === event.themeId);
    const emoji = theme?.emoji ?? '🎤';
    const themeName = theme?.name ?? 'Unknown Theme';
    const participatingGroups = event.participatingGroupIds
      .map(gid => groups.find(g => g.groupId === gid))
      .filter(Boolean) as typeof groups;
    const isLive = event.status === 'live';

    return (
      <View
        key={event.eventId}
        style={[
          styles.eventCard,
          isLive && { borderColor: C.success, borderWidth: 1.5 },
        ]}
      >
        {/* Theme + Status row */}
        <View style={styles.cardTopRow}>
          <View style={[styles.chip, { backgroundColor: 'rgba(124,58,237,0.15)', borderColor: 'rgba(124,58,237,0.3)' }]}>
            <Text style={[styles.chipText, { color: C.primaryBright }]}>{emoji} {themeName}</Text>
          </View>
          <View style={[styles.chip, { backgroundColor: sc.bg, borderColor: sc.borderColor }]}>
            <Text style={[styles.chipText, { color: sc.color }]}>{sc.label}</Text>
          </View>
        </View>

        <Text style={styles.eventTitle}>{event.title}</Text>
        <Text style={styles.eventDate}>📅 {formatDate(event.date)}</Text>

        {/* Group chips */}
        {participatingGroups.length > 0 && (
          <View style={styles.groupChipsRow}>
            {participatingGroups.map(g => (
              <View
                key={g.groupId}
                style={[
                  styles.chip,
                  g.groupId === event.ownerGroupId
                    ? { backgroundColor: 'rgba(124,58,237,0.15)', borderColor: 'rgba(124,58,237,0.25)' }
                    : { backgroundColor: 'rgba(14,165,233,0.12)', borderColor: 'rgba(14,165,233,0.25)' },
                ]}
              >
                <Text style={[
                  styles.chipText,
                  { color: g.groupId === event.ownerGroupId ? C.primaryBright : C.blue },
                ]}>
                  {g.name}{g.groupId === event.ownerGroupId ? ' ★' : ''}
                </Text>
              </View>
            ))}
          </View>
        )}

        {event.facilitatorIds.length > 0 && (
          <Text style={styles.facilitatorText}>
            {event.facilitatorIds.length} facilitator{event.facilitatorIds.length !== 1 ? 's' : ''}
          </Text>
        )}

        {/* Action buttons */}
        <View style={styles.cardActions}>
          {isLive && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: C.success }]}
              onPress={() => navigation.navigate('Queue', { eventId: event.eventId })}
              activeOpacity={0.8}
            >
              <Text style={styles.actionBtnText}>🎙️ Open Host Mode</Text>
            </TouchableOpacity>
          )}
          {event.status === 'planned' && canManageEvent(event) && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: C.primary }]}
              onPress={() => goLive(event.eventId)}
              activeOpacity={0.8}
            >
              <Text style={styles.actionBtnText}>▶ Go Live</Text>
            </TouchableOpacity>
          )}
          {event.status === 'archived' && (
            <Text style={styles.archivedText}>Event ended</Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎤 Events</Text>
        <TouchableOpacity
          style={styles.newEventBtn}
          onPress={() => setShowWizard(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.newEventBtnText}>+ New Event</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {visibleEvents.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎶</Text>
            <Text style={styles.emptyTitle}>No events yet</Text>
            <Text style={styles.emptyDesc}>Create your first karaoke night and go live!</Text>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: C.primary }]}
              onPress={() => setShowWizard(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.actionBtnText}>+ New Event</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {grouped.live.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.liveDot} />
                  <Text style={[styles.sectionTitle, { color: C.success }]}>🔴 Live Now</Text>
                </View>
                {grouped.live.map(renderEventCard)}
              </View>
            )}

            {grouped.planned.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>📅 Upcoming</Text>
                {grouped.planned.map(renderEventCard)}
              </View>
            )}

            {grouped.archived.length > 0 && (
              <View style={[styles.section, { opacity: 0.65 }]}>
                <Text style={styles.sectionTitle}>📁 Past</Text>
                {grouped.archived.map(renderEventCard)}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {showWizard && (
        <EventWizardModal onClose={() => setShowWizard(false)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: C.text,
  },
  newEventBtn: {
    backgroundColor: C.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  newEventBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.success,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: C.muted,
    marginBottom: 12,
  },
  eventCard: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginBottom: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  eventTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: C.text,
    marginBottom: 6,
  },
  eventDate: {
    fontSize: 13,
    color: C.muted,
    marginBottom: 10,
  },
  groupChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  facilitatorText: {
    fontSize: 12,
    color: C.muted,
    marginBottom: 10,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  archivedText: {
    color: C.muted,
    fontSize: 13,
    alignSelf: 'center',
  },
  emptyState: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 40,
    alignItems: 'center',
    marginTop: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: C.text,
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 14,
    color: C.muted,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
});
