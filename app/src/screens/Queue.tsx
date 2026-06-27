import { useState } from 'react';
import type { Group, User, Event, QueueItem, NavState, PerformanceStyle, Song } from '../types';
import { Modal } from '../components/Modal';

interface QueueProps {
  currentUser: User;
  participatingGroups: Group[];
  styles: PerformanceStyle[];
  songs: Song[];
  event: Event;
  queueItems: QueueItem[];
  onNavigate: (nav: NavState) => void;
  onNextSong: (eventId: string) => void;
  onSkipSong: (eventId: string) => void;
  onAddQueueItem: (eventId: string, styleId: string, songTitle: string, artist: string, performers: string[]) => void;
  onReorderUp: (eventId: string, queueItemId: string) => void;
  onReorderDown: (eventId: string, queueItemId: string) => void;
}

type TabView = 'queue' | 'members';

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  performing: { bg: 'rgba(245,158,11,0.15)',  color: 'var(--gold)',    label: '🎤 Performing' },
  queued:     { bg: 'rgba(59,130,246,0.12)',  color: 'var(--blue)',    label: 'Up Next' },
  done:       { bg: 'rgba(16,185,129,0.12)',  color: 'var(--success)', label: '✓ Done' },
  skipped:    { bg: 'rgba(104,120,160,0.12)', color: 'var(--muted)',   label: 'Skipped' },
};

function getInitials(name: string): string {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const hue = name.charCodeAt(0) * 15 % 360;
  return (
    <div
      style={{
        alignItems: 'center',
        background: `hsl(${hue}, 55%, 38%)`,
        borderRadius: '50%',
        color: '#fff',
        display: 'flex',
        flexShrink: 0,
        fontSize: `${size * 0.35}px`,
        fontWeight: 700,
        height: `${size}px`,
        justifyContent: 'center',
        width: `${size}px`,
      }}
    >
      {getInitials(name)}
    </div>
  );
}

export function Queue({
  currentUser,
  participatingGroups,
  styles,
  songs,
  event,
  queueItems,
  onNavigate,
  onNextSong,
  onSkipSong,
  onAddQueueItem,
  onReorderUp,
  onReorderDown,
}: QueueProps) {
  const [tab, setTab] = useState<TabView>('queue');
  const [showAddSong, setShowAddSong] = useState(false);

  // Add to queue form state
  const [songSearch, setSongSearch] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [styleId, setStyleId] = useState(styles[0]?.styleId ?? '');
  const [selectedPerformers, setSelectedPerformers] = useState<string[]>([]);
  const [songErrors, setSongErrors] = useState<Record<string, string>>({});
  const [showSuggestions, setShowSuggestions] = useState(false);

  const ownerGroup = participatingGroups.find(g => g.groupId === event.ownerGroupId) ?? participatingGroups[0];
  const isMultiGroup = participatingGroups.length > 1;

  // Deduplicated members
  const memberGroupMap = new Map<string, string>();
  const allMembersMap = new Map<string, Group['members'][number]>();
  participatingGroups.forEach(g => {
    g.members.forEach(m => {
      if (!allMembersMap.has(m.uid)) {
        allMembersMap.set(m.uid, m);
        memberGroupMap.set(m.uid, g.name);
      }
    });
  });
  const allMembers = Array.from(allMembersMap.values());

  // isHost: owner/admin/moderator in ownerGroup OR is a facilitator
  const ownerGroupMember = ownerGroup?.members.find(m => m.uid === currentUser.uid);
  const ownerGroupRole = ownerGroupMember?.role;
  const isHost = (ownerGroupRole === 'owner' || ownerGroupRole === 'admin' || ownerGroupRole === 'moderator')
    || event.facilitatorIds.includes(currentUser.uid);

  // Sort items
  const sortedItems = [...queueItems].sort((a, b) => {
    const priority = (s: string) => s === 'performing' ? 0 : s === 'queued' ? 1 : s === 'done' ? 2 : 3;
    const pd = priority(a.status) - priority(b.status);
    return pd !== 0 ? pd : a.order - b.order;
  });

  const nowPlaying = sortedItems.find(i => i.status === 'performing');
  const queued = sortedItems.filter(i => i.status === 'queued');
  const done = sortedItems.filter(i => i.status === 'done' || i.status === 'skipped');

  // Perform counts for fair selection
  const performCounts: Record<string, number> = {};
  allMembers.forEach(m => { performCounts[m.displayName] = 0; });
  sortedItems.forEach(item => {
    if (item.status === 'performing' || item.status === 'done') {
      item.performers.forEach(p => { performCounts[p] = (performCounts[p] ?? 0) + 1; });
    }
  });

  // Song suggestions: event-theme songs first, then others
  const searchLower = songSearch.toLowerCase();
  const suggestions = songSearch.length > 0
    ? [
        ...songs.filter(s => s.themeIds.includes(event.themeId) && (s.title.toLowerCase().includes(searchLower) || s.artist.toLowerCase().includes(searchLower))),
        ...songs.filter(s => !s.themeIds.includes(event.themeId) && (s.title.toLowerCase().includes(searchLower) || s.artist.toLowerCase().includes(searchLower))),
      ]
    : [];

  const selectedStyle = styles.find(s => s.styleId === styleId);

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

  const getStyleLabel = (sId: string): string => {
    const s = styles.find(x => x.styleId === sId);
    return s?.name ?? sId;
  };

  const handleAddSong = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!songTitle.trim()) errs.songTitle = 'Song title is required.';
    const perfErr = validatePerformers();
    if (perfErr) errs.performers = perfErr;
    if (Object.keys(errs).length > 0) { setSongErrors(errs); return; }

    onAddQueueItem(event.eventId, styleId, songTitle.trim(), artist.trim(), selectedPerformers);
    setSongSearch(''); setSongTitle(''); setArtist('');
    setStyleId(styles[0]?.styleId ?? '');
    setSelectedPerformers([]); setSongErrors({});
    setShowAddSong(false);
  };

  const togglePerformer = (name: string) => {
    setSelectedPerformers(prev => prev.includes(name) ? prev.filter(p => p !== name) : [...prev, name]);
  };

  const selectSuggestion = (s: Song) => {
    setSongTitle(s.title);
    setArtist(s.artist);
    setSongSearch(s.title);
    setShowSuggestions(false);
  };

  const performerValidationMsg = validatePerformers();
  const canSubmit = songTitle.trim() !== '' && performerValidationMsg === '';

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: '860px', margin: '0 auto', width: '100%', padding: '24px' }}>

      {/* Live header */}
      <div
        style={{
          alignItems: 'center',
          background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.03))',
          border: '1px solid rgba(16,185,129,0.3)',
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          gap: '16px',
          justifyContent: 'space-between',
          marginBottom: '20px',
          padding: '14px 20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span
            style={{
              alignItems: 'center',
              animation: 'pulse-live 1.5s infinite',
              background: 'var(--error)',
              borderRadius: '999px',
              color: '#fff',
              display: 'inline-flex',
              fontSize: '0.6875rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              padding: '4px 10px',
              textTransform: 'uppercase',
            }}
          >
            🔴 LIVE
          </span>
          <div>
            <div style={{ fontWeight: 600, fontSize: '1rem' }}>{event.title}</div>
            <div style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>
              {ownerGroup?.name}
              {isMultiGroup && (
                <span style={{ marginLeft: '6px', color: '#38bdf8' }}>
                  + {participatingGroups.length - 1} group{participatingGroups.length > 2 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => onNavigate({ screen: 'events' })}
        >
          ← Events
        </button>
      </div>

      {/* Now Performing card */}
      {nowPlaying ? (
        <div
          style={{
            animation: 'glow-gold 2.5s ease-in-out infinite',
            background: 'linear-gradient(135deg, rgba(245,158,11,0.1), rgba(245,158,11,0.03))',
            border: '2px solid var(--gold)',
            borderRadius: 'var(--radius-xl)',
            marginBottom: '20px',
            padding: '24px',
          }}
        >
          <div style={{ alignItems: 'center', display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <span
              style={{
                background: 'rgba(245,158,11,0.2)',
                borderRadius: '999px',
                color: 'var(--gold)',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                padding: '4px 12px',
                textTransform: 'uppercase',
              }}
            >
              🎤 Now Performing
            </span>
          </div>

          <h2 style={{ color: 'var(--gold)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>
            {nowPlaying.songTitle}
          </h2>
          {nowPlaying.artist && (
            <p style={{ color: 'var(--muted)', fontSize: '0.9375rem', marginBottom: '16px' }}>
              by {nowPlaying.artist}
            </p>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {nowPlaying.performers.map(name => (
              <div key={name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Avatar name={name} size={36} />
                <span style={{ fontWeight: 500 }}>{name}</span>
              </div>
            ))}
            <span
              className="chip"
              style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--primary-bright)', marginLeft: '4px' }}
            >
              {getStyleLabel(nowPlaying.styleId)}
            </span>
          </div>

          {isHost && (
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(245,158,11,0.2)' }}>
              <button className="btn btn-success" onClick={() => onNextSong(event.eventId)}>▶ Next</button>
              <button className="btn btn-secondary" onClick={() => onSkipSong(event.eventId)}>⏭ Skip</button>
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-xl)',
            marginBottom: '20px',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🎙️</div>
          <p style={{ color: 'var(--muted)' }}>
            {queued.length > 0 ? 'No one performing — press Next to start!' : 'Queue is empty. Add a song!'}
          </p>
          {isHost && queued.length > 0 && (
            <button className="btn btn-success" style={{ marginTop: '12px' }} onClick={() => onNextSong(event.eventId)}>
              ▶ Start Queue
            </button>
          )}
        </div>
      )}

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          gap: '2px',
          marginBottom: '16px',
          padding: '3px',
        }}
      >
        {(['queue', 'members'] as TabView[]).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            style={{
              background: tab === t ? 'var(--primary)' : 'transparent',
              border: 'none',
              borderRadius: '6px',
              color: tab === t ? '#fff' : 'var(--muted)',
              cursor: 'pointer',
              flex: 1,
              fontSize: '0.875rem',
              fontWeight: tab === t ? 600 : 500,
              padding: '7px 16px',
              transition: 'all 0.15s',
            }}
          >
            {t === 'queue' ? `Queue (${queued.length + (nowPlaying ? 1 : 0)})` : `Members (${allMembers.length})`}
          </button>
        ))}
      </div>

      {/* Tab: Queue */}
      {tab === 'queue' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h4 style={{ color: 'var(--muted)', margin: 0 }}>
              {queued.length} song{queued.length !== 1 ? 's' : ''} waiting
            </h4>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAddSong(true)}>+ Add Song</button>
          </div>

          {queued.length === 0 && !nowPlaying ? (
            <div className="card empty-state" style={{ padding: '32px' }}>
              <div className="empty-state-icon">🎵</div>
              <div className="empty-state-title">Queue is empty</div>
              <div className="empty-state-desc">Add a song to get the party started!</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {queued.map((item, idx) => {
                const s = STATUS_STYLES[item.status];
                return (
                  <div
                    key={item.queueItemId}
                    style={{
                      alignItems: 'center',
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      gap: '12px',
                      padding: '12px 16px',
                    }}
                  >
                    <div
                      style={{
                        alignItems: 'center',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--muted)',
                        display: 'flex',
                        flexShrink: 0,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        height: '28px',
                        justifyContent: 'center',
                        width: '28px',
                      }}
                    >
                      {idx + 1}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, marginBottom: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.songTitle}
                      </div>
                      <div style={{ color: 'var(--muted)', fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {item.artist && <span>{item.artist}</span>}
                        <span>·</span>
                        <span>{item.performers.join(' & ')}</span>
                        <span className="chip" style={{ background: 'rgba(124,58,237,0.12)', color: 'var(--primary-bright)', padding: '1px 8px', fontSize: '0.7rem' }}>
                          {getStyleLabel(item.styleId)}
                        </span>
                        <span className="chip" style={{ background: s.bg, color: s.color, padding: '1px 8px', fontSize: '0.7rem' }}>
                          {s.label}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '-4px', flexShrink: 0 }}>
                      {item.performers.map(p => <Avatar key={p} name={p} size={28} />)}
                    </div>

                    {isHost && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0 }}>
                        <button
                          className="btn-icon"
                          style={{ padding: '3px 6px', fontSize: '0.75rem' }}
                          onClick={() => onReorderUp(event.eventId, item.queueItemId)}
                          disabled={idx === 0}
                          title="Move up"
                        >
                          ▲
                        </button>
                        <button
                          className="btn-icon"
                          style={{ padding: '3px 6px', fontSize: '0.75rem' }}
                          onClick={() => onReorderDown(event.eventId, item.queueItemId)}
                          disabled={idx === queued.length - 1}
                          title="Move down"
                        >
                          ▼
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {done.length > 0 && (
            <div style={{ marginTop: '8px' }}>
              <h4 style={{ color: 'var(--muted)', fontSize: '0.8125rem', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Completed
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', opacity: 0.55 }}>
                {done.map(item => {
                  const s = STATUS_STYLES[item.status];
                  return (
                    <div
                      key={item.queueItemId}
                      style={{
                        alignItems: 'center',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        gap: '12px',
                        padding: '10px 14px',
                      }}
                    >
                      <span className="chip" style={{ background: s.bg, color: s.color, fontSize: '0.7rem', padding: '1px 8px', flexShrink: 0 }}>{s.label}</span>
                      <span style={{ flex: 1, fontSize: '0.875rem', color: 'var(--muted)' }}>{item.songTitle}</span>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>{item.performers.join(' & ')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Members */}
      {tab === 'members' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 style={{ color: 'var(--muted)', margin: 0 }}>Turn Tracker — fair selection indicator</h4>
          {allMembers.map(member => {
            const groupLabel = isMultiGroup ? memberGroupMap.get(member.uid) : undefined;
            const count = performCounts[member.displayName] ?? 0;
            const maxCount = Math.max(...Object.values(performCounts), 1);
            const pct = (count / maxCount) * 100;
            const isActive = nowPlaying?.performers.includes(member.displayName);

            return (
              <div
                key={member.uid}
                style={{
                  background: isActive ? 'rgba(245,158,11,0.06)' : 'var(--card)',
                  border: isActive ? '1px solid rgba(245,158,11,0.35)' : '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                }}
              >
                <Avatar name={member.displayName} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 500, fontSize: '0.9375rem' }}>
                      {member.displayName}
                      {member.uid === currentUser.uid && (
                        <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: '0.8125rem', marginLeft: '6px' }}>(you)</span>
                      )}
                      {groupLabel && (
                        <span style={{ color: '#38bdf8', fontWeight: 400, fontSize: '0.75rem', marginLeft: '8px' }}>{groupLabel}</span>
                      )}
                    </span>
                    <span style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>
                      {count} turn{count !== 1 ? 's' : ''}
                      {isActive && <span style={{ color: 'var(--gold)', fontWeight: 600, marginLeft: '8px' }}>🎤 on stage</span>}
                    </span>
                  </div>
                  <div style={{ background: 'var(--surface)', borderRadius: '999px', height: '5px', overflow: 'hidden' }}>
                    <div
                      style={{
                        background: isActive ? 'var(--gold)' : count === 0 ? 'var(--border)' : 'var(--primary)',
                        borderRadius: '999px',
                        height: '100%',
                        transition: 'width 0.4s ease',
                        width: `${Math.max(pct, count > 0 ? 8 : 0)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Song modal */}
      {showAddSong && (
        <Modal title="Add Song to Queue" onClose={() => { setShowAddSong(false); setSongErrors({}); }} width={520}>
          <form onSubmit={handleAddSong} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Song search / title */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Song Title *</label>
              <input
                autoFocus
                className="form-input"
                placeholder="Search library or type manually…"
                value={songSearch}
                onChange={e => {
                  setSongSearch(e.target.value);
                  setSongTitle(e.target.value);
                  setShowSuggestions(true);
                  setSongErrors(p => ({ ...p, songTitle: '' }));
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              />
              {showSuggestions && suggestions.length > 0 && (
                <div
                  style={{
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-lg)',
                    left: 0,
                    maxHeight: '200px',
                    overflowY: 'auto',
                    position: 'absolute',
                    right: 0,
                    top: '100%',
                    zIndex: 200,
                  }}
                >
                  {suggestions.map(s => (
                    <button
                      key={s.songId}
                      type="button"
                      onMouseDown={() => selectSuggestion(s)}
                      style={{
                        alignItems: 'center',
                        background: 'none',
                        border: 'none',
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--text)',
                        cursor: 'pointer',
                        display: 'flex',
                        fontFamily: 'var(--font-sans)',
                        gap: '8px',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        textAlign: 'left',
                        width: '100%',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      <span style={{ fontWeight: 500 }}>{s.title}</span>
                      <span style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>{s.artist}</span>
                    </button>
                  ))}
                </div>
              )}
              {songErrors.songTitle && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{songErrors.songTitle}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Artist</label>
              <input
                className="form-input"
                placeholder="e.g. Arijit Singh"
                value={artist}
                onChange={e => setArtist(e.target.value)}
              />
            </div>

            {/* Style selector */}
            <div className="form-group">
              <label className="form-label">Style</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {styles.map(s => (
                  <button
                    key={s.styleId}
                    type="button"
                    onClick={() => { setStyleId(s.styleId); setSelectedPerformers([]); }}
                    style={{
                      background: styleId === s.styleId ? 'rgba(124,58,237,0.2)' : 'var(--surface)',
                      border: styleId === s.styleId ? '1px solid var(--primary)' : '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      color: styleId === s.styleId ? 'var(--primary-bright)' : 'var(--text)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-sans)',
                      fontSize: '0.875rem',
                      fontWeight: styleId === s.styleId ? 600 : 400,
                      padding: '7px 14px',
                      transition: 'all 0.1s',
                    }}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Performer selector */}
            <div className="form-group">
              <label className="form-label">Performers *</label>
              {selectedStyle && (
                <p style={{ color: 'var(--muted)', fontSize: '0.8rem', margin: '0 0 8px' }}>
                  {selectedStyle.maxPerformers === 0
                    ? `Select ${selectedStyle.minPerformers}+ performers`
                    : selectedStyle.minPerformers === selectedStyle.maxPerformers
                    ? `Select exactly ${selectedStyle.minPerformers} performer${selectedStyle.minPerformers !== 1 ? 's' : ''}`
                    : `Select ${selectedStyle.minPerformers}–${selectedStyle.maxPerformers} performers`}
                </p>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {allMembers.map(member => {
                  const selected = selectedPerformers.includes(member.displayName);
                  const groupLabel = isMultiGroup ? memberGroupMap.get(member.uid) : undefined;
                  return (
                    <button
                      key={member.uid}
                      type="button"
                      onClick={() => togglePerformer(member.displayName)}
                      style={{
                        alignItems: 'center',
                        background: selected ? 'rgba(124,58,237,0.12)' : 'var(--surface)',
                        border: selected ? '1px solid var(--primary)' : '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        color: selected ? 'var(--primary-bright)' : 'var(--text)',
                        cursor: 'pointer',
                        display: 'flex',
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.9rem',
                        gap: '10px',
                        padding: '8px 12px',
                        textAlign: 'left',
                        transition: 'all 0.1s',
                      }}
                    >
                      <Avatar name={member.displayName} size={26} />
                      <span style={{ flex: 1 }}>{member.displayName}</span>
                      {groupLabel && <span style={{ fontSize: '0.7rem', color: 'var(--muted)', fontWeight: 500 }}>{groupLabel}</span>}
                      {selected && <span style={{ color: 'var(--primary-bright)', fontSize: '1rem' }}>✓</span>}
                    </button>
                  );
                })}
              </div>
              {songErrors.performers && (
                <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{songErrors.performers}</span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '4px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddSong(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={!canSubmit}>Add to Queue</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
