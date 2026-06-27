import { useState } from 'react';
import type { Group, User, Theme, PerformanceStyle, Song, Event, QueueItem, NavState, EventStatus } from '../types';
import { EventWizard } from '../components/EventWizard';

interface EventsProps {
  currentUser: User;
  groups: Group[];
  themes: Theme[];
  styles: PerformanceStyle[];
  songs: Song[];
  events: Event[];
  queueItems: QueueItem[];
  onNavigate: (nav: NavState) => void;
  onAddEvent: (ownerGroupId: string, participatingGroupIds: string[], facilitatorIds: string[], title: string, themeId: string, date: string) => void;
  onGoLive: (eventId: string) => void;
}

const STATUS_STYLES: Record<EventStatus, { bg: string; color: string; label: string }> = {
  planned:  { bg: 'rgba(59,130,246,0.15)',  color: 'var(--blue)',    label: 'Planned' },
  live:     { bg: 'rgba(16,185,129,0.15)',  color: 'var(--success)', label: '🔴 Live' },
  archived: { bg: 'rgba(104,120,160,0.12)', color: 'var(--muted)',  label: 'Archived' },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function Events({ currentUser, groups, themes, events, onNavigate, onAddEvent, onGoLive }: EventsProps) {
  const [showWizard, setShowWizard] = useState(false);

  // Events where the user is in any participating group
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
    if (member && (member.role === 'owner' || member.role === 'admin' || member.role === 'moderator')) return true;
    return event.facilitatorIds.includes(currentUser.uid);
  };

  const renderCard = (event: Event) => {
    const s = STATUS_STYLES[event.status];
    const theme = themes.find(t => t.themeId === event.themeId);
    const emoji = theme?.emoji ?? '🎤';
    const themeName = theme?.name ?? event.themeId;
    const participatingGroupNames = event.participatingGroupIds
      .map(gid => groups.find(g => g.groupId === gid))
      .filter((g): g is Group => g !== undefined);

    return (
      <div
        key={event.eventId}
        className="card"
        style={{
          border: event.status === 'live' ? '1px solid var(--success)' : '1px solid var(--border)',
          boxShadow: event.status === 'live' ? '0 0 16px rgba(16,185,129,0.15)' : undefined,
          animation: 'fade-in 0.25s ease',
        }}
      >
        {/* Theme + status row */}
        <div style={{ alignItems: 'center', display: 'flex', gap: '8px', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span className="chip" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--primary-bright)', border: '1px solid rgba(124,58,237,0.25)' }}>
            {emoji} {themeName}
          </span>
          <span className="chip" style={{ background: s.bg, color: s.color, border: `1px solid ${s.color}33` }}>
            {s.label}
          </span>
        </div>

        <h3 style={{ marginBottom: '6px' }}>{event.title}</h3>
        <p style={{ color: 'var(--muted)', fontSize: '0.8125rem', marginBottom: '10px' }}>📅 {formatDate(event.date)}</p>

        {/* Group chips */}
        {participatingGroupNames.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
            {participatingGroupNames.map(g => (
              <span
                key={g.groupId}
                className="chip"
                style={{
                  background: g.groupId === event.ownerGroupId ? 'rgba(124,58,237,0.15)' : 'rgba(14,165,233,0.12)',
                  color: g.groupId === event.ownerGroupId ? 'var(--primary-bright)' : 'var(--blue)',
                  border: `1px solid ${g.groupId === event.ownerGroupId ? 'rgba(124,58,237,0.25)' : 'rgba(14,165,233,0.25)'}`,
                  fontSize: '0.7rem',
                }}
              >
                👥 {g.name}{g.groupId === event.ownerGroupId ? ' ★' : ''}
              </span>
            ))}
          </div>
        )}

        {event.facilitatorIds.length > 0 && (
          <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: '10px' }}>
            {event.facilitatorIds.length} facilitator{event.facilitatorIds.length !== 1 ? 's' : ''}
          </p>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {event.status === 'live' && (
            <button
              className="btn btn-success btn-sm"
              onClick={() => onNavigate({ screen: 'queue', eventId: event.eventId })}
            >
              🎙️ Open Host Mode
            </button>
          )}
          {event.status === 'planned' && canManageEvent(event) && (
            <button className="btn btn-primary btn-sm" onClick={() => onGoLive(event.eventId)}>
              ▶ Go Live
            </button>
          )}
          {event.status === 'archived' && (
            <span style={{ color: 'var(--muted)', fontSize: '0.8125rem', padding: '6px 0' }}>Event ended</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ flex: 1, padding: '32px 24px', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div style={{ alignItems: 'center', display: 'flex', justifyContent: 'space-between', marginBottom: '28px' }}>
        <h2 style={{ margin: 0 }}>🎤 Events</h2>
        <button className="btn btn-primary" onClick={() => setShowWizard(true)}>
          + New Event
        </button>
      </div>

      {visibleEvents.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">🎶</div>
          <div className="empty-state-title">No events yet</div>
          <div className="empty-state-desc">Create your first karaoke night and go live!</div>
          <button className="btn btn-primary" onClick={() => setShowWizard(true)}>+ New Event</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {grouped.live.length > 0 && (
            <section>
              <h4 style={{ color: 'var(--success)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)', animation: 'pulse-live 1.5s infinite', display: 'inline-block' }} />
                🔴 Live Now
              </h4>
              <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
                {grouped.live.map(renderCard)}
              </div>
            </section>
          )}

          {grouped.planned.length > 0 && (
            <section>
              <h4 style={{ color: 'var(--muted)', marginBottom: '14px' }}>📅 Upcoming</h4>
              <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
                {grouped.planned.map(renderCard)}
              </div>
            </section>
          )}

          {grouped.archived.length > 0 && (
            <section>
              <h4 style={{ color: 'var(--muted)', marginBottom: '14px' }}>📁 Past</h4>
              <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', opacity: 0.65 }}>
                {grouped.archived.map(renderCard)}
              </div>
            </section>
          )}
        </div>
      )}

      {showWizard && (
        <EventWizard
          currentUser={currentUser}
          groups={groups}
          themes={themes}
          onClose={() => setShowWizard(false)}
          onCreate={(ownerGroupId, participatingGroupIds, facilitatorIds, t, tid, d) => {
            onAddEvent(ownerGroupId, participatingGroupIds, facilitatorIds, t, tid, d);
          }}
        />
      )}
    </div>
  );
}
