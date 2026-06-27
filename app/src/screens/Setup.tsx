import { useState } from 'react';
import type { Group, User, Theme, PerformanceStyle, Song, Role, NavState } from '../types';
import { Modal } from '../components/Modal';
import { RoleBadge } from '../components/RoleBadge';

interface SetupProps {
  currentUser: User;
  groups: Group[];
  themes: Theme[];
  styles: PerformanceStyle[];
  songs: Song[];
  onNavigate: (nav: NavState) => void;
  onAddGroup: (name: string, description: string) => void;
  onUpdateRole: (groupId: string, uid: string, role: Role) => void;
  onRemoveMember: (groupId: string, uid: string) => void;
  onAddMember: (groupId: string, displayName: string, email: string) => void;
  onAddTheme: (name: string, emoji: string, description: string) => void;
  onDeleteTheme: (themeId: string) => void;
  onAddStyle: (name: string, minPerformers: number, maxPerformers: number) => void;
  onDeleteStyle: (styleId: string) => void;
  onAddSong: (title: string, artist: string, themeIds: string[]) => void;
  onDeleteSong: (songId: string) => void;
}

type SetupTab = 'groups' | 'themes' | 'styles' | 'songs';

const SUGGESTED_EMOJIS = ['🎬', '📼', '💕', '🎵', '🎸', '🌿', '🎉', '🎶', '🎤', '🎹', '🥁', '🎺', '🎻', '🎼', '🌙', '⭐', '🔥', '💫', '🌈', '🎊'];

const ROLE_ORDER: Role[] = ['owner', 'admin', 'moderator', 'member'];

function canChangeRole(actorRole: Role, targetRole: Role): boolean {
  const targetIdx = ROLE_ORDER.indexOf(targetRole);
  if (actorRole === 'owner') return targetRole !== 'owner';
  if (actorRole === 'admin') return targetIdx > 1; // can change moderator/member
  return false;
}

function getAssignableRoles(actorRole: Role, targetRole: Role): Role[] {
  if (actorRole === 'owner') return ROLE_ORDER.filter(r => r !== 'owner');
  if (actorRole === 'admin') return ROLE_ORDER.filter(r => r !== 'owner' && r !== 'admin');
  return [targetRole];
}

// ─── Groups Tab ───────────────────────────────────────────────────────────────

function GroupsTab({ currentUser, groups, onAddGroup, onUpdateRole, onRemoveMember, onAddMember }: {
  currentUser: User;
  groups: Group[];
  onAddGroup: (name: string, description: string) => void;
  onUpdateRole: (groupId: string, uid: string, role: Role) => void;
  onRemoveMember: (groupId: string, uid: string) => void;
  onAddMember: (groupId: string, displayName: string, email: string) => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [nameError, setNameError] = useState('');
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');

  const userGroups = groups.filter(g => g.members.some(m => m.uid === currentUser.uid));

  const handleAddGroup = () => {
    if (!newName.trim()) { setNameError('Name is required.'); return; }
    onAddGroup(newName.trim(), newDesc.trim());
    setNewName(''); setNewDesc(''); setNameError('');
    setShowModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ New Group</button>
      </div>

      {userGroups.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">👥</div>
          <div className="empty-state-title">No groups yet</div>
          <div className="empty-state-desc">Create a group to get started.</div>
        </div>
      ) : (
        userGroups.map(group => {
          const myMember = group.members.find(m => m.uid === currentUser.uid);
          const myRole = myMember?.role ?? 'member';
          const isExpanded = expandedGroup === group.groupId;

          return (
            <div key={group.groupId} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {/* Card header */}
              <div
                style={{
                  alignItems: 'center',
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, fontSize: '1rem' }}>{group.name}</span>
                    <RoleBadge role={myRole} />
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>
                    {group.description} · {group.members.length} member{group.members.length !== 1 ? 's' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setExpandedGroup(isExpanded ? null : group.groupId)}
                >
                  {isExpanded ? '▲ Collapse' : '▼ Members'}
                </button>
              </div>

              {/* Expanded: member table */}
              {isExpanded && (
                <div style={{ borderTop: '1px solid var(--border)', padding: '0 20px 20px' }}>
                  <div className="table-wrap" style={{ marginTop: '16px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)' }}>
                          {['Name', 'Email', 'Role', ''].map(h => (
                            <th key={h} style={{ color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 600, padding: '6px 10px', textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {group.members.map(member => {
                          const canChange = canChangeRole(myRole, member.role) && member.uid !== currentUser.uid;
                          const assignable = getAssignableRoles(myRole, member.role);
                          return (
                            <tr key={member.uid} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                              <td style={{ padding: '10px', fontSize: '0.875rem', fontWeight: 500 }}>
                                {member.displayName}
                                {member.uid === currentUser.uid && (
                                  <span style={{ color: 'var(--muted)', fontSize: '0.75rem', marginLeft: '6px' }}>(you)</span>
                                )}
                              </td>
                              <td style={{ padding: '10px', fontSize: '0.8125rem', color: 'var(--muted)' }}>{member.email}</td>
                              <td style={{ padding: '10px' }}>
                                {canChange ? (
                                  <select
                                    className="form-input"
                                    style={{ padding: '4px 8px', fontSize: '0.8125rem', height: 'auto' }}
                                    value={member.role}
                                    onChange={e => onUpdateRole(group.groupId, member.uid, e.target.value as Role)}
                                  >
                                    {assignable.map(r => <option key={r} value={r}>{r}</option>)}
                                  </select>
                                ) : (
                                  <RoleBadge role={member.role} />
                                )}
                              </td>
                              <td style={{ padding: '10px', textAlign: 'right' }}>
                                {canChange && (
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => onRemoveMember(group.groupId, member.uid)}
                                  >
                                    Remove
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Invite row */}
                  {(myRole === 'owner' || myRole === 'admin') && (
                    <div style={{ alignItems: 'center', display: 'flex', gap: '8px', marginTop: '12px' }}>
                      <input
                        className="form-input"
                        placeholder="Display name"
                        value={inviteName}
                        onChange={e => setInviteName(e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <input
                        className="form-input"
                        placeholder="Email"
                        type="email"
                        value={inviteEmail}
                        onChange={e => setInviteEmail(e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          if (!inviteName.trim() || !inviteEmail.trim()) return;
                          onAddMember(group.groupId, inviteName.trim(), inviteEmail.trim());
                          setInviteName(''); setInviteEmail('');
                        }}
                      >
                        + Invite
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}

      {showModal && (
        <Modal title="New Group" onClose={() => { setShowModal(false); setNewName(''); setNewDesc(''); setNameError(''); }} width={440}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Group Name *</label>
              <input autoFocus className="form-input" placeholder="e.g. The Classics" value={newName} onChange={e => { setNewName(e.target.value); setNameError(''); }} />
              {nameError && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{nameError}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" placeholder="What kind of songs does this group love?" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleAddGroup}>Create Group</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Themes Tab ───────────────────────────────────────────────────────────────

function ThemesTab({ themes, onAddTheme, onDeleteTheme }: {
  themes: Theme[];
  onAddTheme: (name: string, emoji: string, description: string) => void;
  onDeleteTheme: (themeId: string) => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎵');
  const [customEmoji, setCustomEmoji] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState('');

  const activeEmoji = customEmoji || emoji;

  const handleAdd = () => {
    if (!name.trim()) { setNameError('Name is required.'); return; }
    onAddTheme(name.trim(), activeEmoji, description.trim());
    setName(''); setEmoji('🎵'); setCustomEmoji(''); setDescription(''); setNameError('');
    setShowModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ New Theme</button>
      </div>

      {themes.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">🎨</div>
          <div className="empty-state-title">No themes yet</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
          {themes.map(t => (
            <div key={t.themeId} className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 16px', position: 'relative', textAlign: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={() => onDeleteTheme(t.themeId)}
                style={{ position: 'absolute', top: '8px', right: '8px', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '1rem', lineHeight: 1, padding: '2px 6px', borderRadius: '4px' }}
                title="Delete theme"
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--error)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'var(--muted)')}
              >
                ✕
              </button>
              <span style={{ fontSize: '2rem' }}>{t.emoji}</span>
              <span style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{t.name}</span>
              {t.description && <span style={{ color: 'var(--muted)', fontSize: '0.75rem', lineHeight: 1.4 }}>{t.description}</span>}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <Modal title="New Theme" onClose={() => setShowModal(false)} width={460}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Theme Name *</label>
              <input autoFocus className="form-input" placeholder="e.g. Jazz Night" value={name} onChange={e => { setName(e.target.value); setNameError(''); }} />
              {nameError && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{nameError}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Emoji</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                {SUGGESTED_EMOJIS.map(e => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => { setEmoji(e); setCustomEmoji(''); }}
                    style={{
                      background: emoji === e && !customEmoji ? 'rgba(124,58,237,0.2)' : 'var(--surface)',
                      border: emoji === e && !customEmoji ? '1px solid var(--primary)' : '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      fontSize: '1.25rem',
                      padding: '5px 8px',
                    }}
                  >
                    {e}
                  </button>
                ))}
              </div>
              <input className="form-input" placeholder="Or type a custom emoji" value={customEmoji} onChange={e => setCustomEmoji(e.target.value)} maxLength={4} style={{ width: '180px' }} />
              <span style={{ marginLeft: '10px', fontSize: '1.5rem' }}>{activeEmoji}</span>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" placeholder="Brief description of this theme" value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleAdd}>Add Theme</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Styles Tab ───────────────────────────────────────────────────────────────

function StylesTab({ styles, onAddStyle, onDeleteStyle }: {
  styles: PerformanceStyle[];
  onAddStyle: (name: string, minPerformers: number, maxPerformers: number) => void;
  onDeleteStyle: (styleId: string) => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [minP, setMinP] = useState('1');
  const [maxP, setMaxP] = useState('1');
  const [nameError, setNameError] = useState('');

  function rangeLabel(s: PerformanceStyle): string {
    if (s.minPerformers === s.maxPerformers) return `${s.minPerformers} performer${s.minPerformers !== 1 ? 's' : ''}`;
    if (s.maxPerformers === 0) return `${s.minPerformers}+ performers`;
    return `${s.minPerformers}–${s.maxPerformers} performers`;
  }

  const handleAdd = () => {
    if (!name.trim()) { setNameError('Name is required.'); return; }
    const min = Math.max(1, parseInt(minP) || 1);
    const max = parseInt(maxP) || 0;
    onAddStyle(name.trim(), min, max);
    setName(''); setMinP('1'); setMaxP('1'); setNameError('');
    setShowModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ New Style</button>
      </div>

      {styles.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">🎭</div>
          <div className="empty-state-title">No styles yet</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Style Name', 'Performers', ''].map(h => (
                  <th key={h} style={{ color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 600, padding: '8px 12px', textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {styles.map(s => (
                <tr key={s.styleId} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '12px', fontWeight: 500 }}>{s.name}</td>
                  <td style={{ padding: '12px', color: 'var(--muted)', fontSize: '0.875rem' }}>{rangeLabel(s)}</td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => onDeleteStyle(s.styleId)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <Modal title="New Performance Style" onClose={() => setShowModal(false)} width={420}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Style Name *</label>
              <input autoFocus className="form-input" placeholder="e.g. Duet" value={name} onChange={e => { setName(e.target.value); setNameError(''); }} />
              {nameError && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{nameError}</span>}
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Min Performers</label>
                <input className="form-input" type="number" min="1" value={minP} onChange={e => setMinP(e.target.value)} />
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Max Performers</label>
                <input className="form-input" type="number" min="0" value={maxP} onChange={e => setMaxP(e.target.value)} />
              </div>
            </div>
            <p style={{ color: 'var(--muted)', fontSize: '0.8rem', margin: 0 }}>Min: 1, Max: 0 means no limit (group size).</p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleAdd}>Add Style</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Songs Tab ────────────────────────────────────────────────────────────────

function SongsTab({ songs, themes, onAddSong, onDeleteSong }: {
  songs: Song[];
  themes: Theme[];
  onAddSong: (title: string, artist: string, themeIds: string[]) => void;
  onDeleteSong: (songId: string) => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [selectedThemeIds, setSelectedThemeIds] = useState<string[]>([]);
  const [titleError, setTitleError] = useState('');

  const filtered = songs.filter(s =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    s.artist.toLowerCase().includes(search.toLowerCase())
  );

  const toggleTheme = (themeId: string) => {
    setSelectedThemeIds(prev => prev.includes(themeId) ? prev.filter(id => id !== themeId) : [...prev, themeId]);
  };

  const handleAdd = () => {
    if (!title.trim()) { setTitleError('Title is required.'); return; }
    onAddSong(title.trim(), artist.trim(), selectedThemeIds);
    setTitle(''); setArtist(''); setSelectedThemeIds([]); setTitleError('');
    setShowModal(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <input
          className="form-input"
          placeholder="Search songs or artists…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: 1 }}
        />
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Add Song</button>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">🎵</div>
          <div className="empty-state-title">{search ? 'No songs match' : 'No songs yet'}</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Title', 'Artist', 'Themes', ''].map(h => (
                  <th key={h} style={{ color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 600, padding: '8px 12px', textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.songId} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 500, fontSize: '0.9rem' }}>{s.title}</td>
                  <td style={{ padding: '10px 12px', color: 'var(--muted)', fontSize: '0.875rem' }}>{s.artist}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {s.themeIds.map(tid => {
                        const t = themes.find(x => x.themeId === tid);
                        return t ? (
                          <span key={tid} className="chip" style={{ background: 'rgba(124,58,237,0.12)', color: 'var(--primary-bright)', fontSize: '0.7rem', padding: '1px 7px' }}>
                            {t.emoji} {t.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </td>
                  <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => onDeleteSong(s.songId)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <Modal title="Add Song to Library" onClose={() => setShowModal(false)} width={460}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Song Title *</label>
              <input autoFocus className="form-input" placeholder="e.g. Tum Hi Ho" value={title} onChange={e => { setTitle(e.target.value); setTitleError(''); }} />
              {titleError && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{titleError}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Artist</label>
              <input className="form-input" placeholder="e.g. Arijit Singh" value={artist} onChange={e => setArtist(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Themes</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {themes.map(t => {
                  const sel = selectedThemeIds.includes(t.themeId);
                  return (
                    <button
                      key={t.themeId}
                      type="button"
                      onClick={() => toggleTheme(t.themeId)}
                      style={{
                        alignItems: 'center',
                        background: sel ? 'rgba(124,58,237,0.2)' : 'var(--surface)',
                        border: sel ? '1px solid var(--primary)' : '1px solid var(--border)',
                        borderRadius: '999px',
                        color: sel ? 'var(--primary-bright)' : 'var(--text)',
                        cursor: 'pointer',
                        display: 'flex',
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.8125rem',
                        gap: '4px',
                        padding: '4px 12px',
                        transition: 'all 0.1s',
                      }}
                    >
                      {t.emoji} {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleAdd}>Add Song</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Setup Screen ─────────────────────────────────────────────────────────────

export function Setup({
  currentUser, groups, themes, styles, songs,
  onAddGroup, onUpdateRole, onRemoveMember, onAddMember,
  onAddTheme, onDeleteTheme, onAddStyle, onDeleteStyle, onAddSong, onDeleteSong,
}: SetupProps) {
  const [tab, setTab] = useState<SetupTab>('groups');

  const TABS: { id: SetupTab; label: string }[] = [
    { id: 'groups', label: 'Groups' },
    { id: 'themes', label: 'Themes' },
    { id: 'styles', label: 'Styles' },
    { id: 'songs',  label: 'Songs' },
  ];

  return (
    <div style={{ flex: 1, padding: '32px 24px', maxWidth: '960px', margin: '0 auto', width: '100%' }}>
      <h2 style={{ margin: '0 0 24px' }}>⚙️ Setup</h2>

      {/* Tab bar */}
      <div
        style={{
          display: 'flex',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          gap: '2px',
          marginBottom: '24px',
          padding: '3px',
          width: 'fit-content',
        }}
      >
        {TABS.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            style={{
              background: tab === t.id ? 'var(--primary)' : 'transparent',
              border: 'none',
              borderRadius: '6px',
              color: tab === t.id ? '#fff' : 'var(--muted)',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: tab === t.id ? 600 : 500,
              padding: '7px 20px',
              transition: 'all 0.15s',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'groups' && (
        <GroupsTab
          currentUser={currentUser}
          groups={groups}
          onAddGroup={onAddGroup}
          onUpdateRole={onUpdateRole}
          onRemoveMember={onRemoveMember}
          onAddMember={onAddMember}
        />
      )}
      {tab === 'themes' && (
        <ThemesTab themes={themes} onAddTheme={onAddTheme} onDeleteTheme={onDeleteTheme} />
      )}
      {tab === 'styles' && (
        <StylesTab styles={styles} onAddStyle={onAddStyle} onDeleteStyle={onDeleteStyle} />
      )}
      {tab === 'songs' && (
        <SongsTab songs={songs} themes={themes} onAddSong={onAddSong} onDeleteSong={onDeleteSong} />
      )}
    </div>
  );
}
