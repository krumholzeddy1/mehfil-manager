import { useState } from 'react';
import type { Group, Theme, User } from '../types';
import { Modal } from './Modal';

interface EventWizardProps {
  currentUser: User;
  groups: Group[];
  themes: Theme[];
  onClose: () => void;
  onCreate: (
    ownerGroupId: string,
    participatingGroupIds: string[],
    facilitatorIds: string[],
    title: string,
    themeId: string,
    date: string,
  ) => void;
}

const STEP_LABELS = ['Details', 'Groups', 'Facilitators', 'Review'];

function StepIndicator({ current }: { current: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0', marginBottom: '24px' }}>
      {STEP_LABELS.map((label, i) => {
        const step = i + 1;
        const done = step < current;
        const active = step === current;
        return (
          <div key={step} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <div
                style={{
                  alignItems: 'center',
                  background: done
                    ? 'var(--success)'
                    : active
                    ? 'var(--primary)'
                    : 'var(--surface)',
                  border: done || active ? 'none' : '1px solid var(--border)',
                  borderRadius: '50%',
                  color: done || active ? '#fff' : 'var(--muted)',
                  display: 'flex',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  height: '28px',
                  justifyContent: 'center',
                  width: '28px',
                }}
              >
                {done ? '✓' : step}
              </div>
              <span style={{ fontSize: '0.7rem', color: active ? 'var(--primary-bright)' : 'var(--muted)', whiteSpace: 'nowrap' }}>
                {label}
              </span>
            </div>
            {i < STEP_LABELS.length - 1 && (
              <div
                style={{
                  width: '40px',
                  height: '1px',
                  background: done ? 'var(--success)' : 'var(--border)',
                  margin: '0 4px',
                  marginBottom: '20px',
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function EventWizard({ currentUser, groups, themes, onClose, onCreate }: EventWizardProps) {
  const [step, setStep] = useState(1);

  // Step 1
  const [title, setTitle] = useState('');
  const [themeId, setThemeId] = useState('');
  const [date, setDate] = useState('');
  const [step1Errors, setStep1Errors] = useState<Record<string, string>>({});

  // Step 2
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(
    groups.length > 0 ? [groups[0].groupId] : []
  );

  // Step 3
  const [facilitatorIds, setFacilitatorIds] = useState<string[]>([]);

  const userGroups = groups.filter(g => g.members.some(m => m.uid === currentUser.uid));
  const ownerGroupId = selectedGroupIds[0] ?? '';

  // Deduped members across selected groups
  const selectedGroups = userGroups.filter(g => selectedGroupIds.includes(g.groupId));
  const allMembersMap = new Map<string, Group['members'][number]>();
  selectedGroups.forEach(g => g.members.forEach(m => { if (!allMembersMap.has(m.uid)) allMembersMap.set(m.uid, m); }));
  const allMembers = Array.from(allMembersMap.values());

  const toggleGroup = (groupId: string) => {
    setSelectedGroupIds(prev => {
      if (prev.includes(groupId)) {
        if (prev.length === 1) return prev; // must keep at least 1
        const next = prev.filter(id => id !== groupId);
        setFacilitatorIds([]); // reset facilitators on group change
        return next;
      }
      setFacilitatorIds([]);
      return [...prev, groupId];
    });
  };

  const toggleFacilitator = (uid: string) => {
    setFacilitatorIds(prev => prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]);
  };

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Title is required.';
    if (!themeId) errs.themeId = 'Select a theme.';
    if (!date) errs.date = 'Date is required.';
    setStep1Errors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    setStep(s => s + 1);
  };

  const handleBack = () => setStep(s => s - 1);

  const handleCreate = () => {
    onCreate(ownerGroupId, selectedGroupIds, facilitatorIds, title.trim(), themeId, date);
    onClose();
  };

  const selectedTheme = themes.find(t => t.themeId === themeId);
  const ownerGroup = userGroups.find(g => g.groupId === ownerGroupId);
  const facilitatorNames = facilitatorIds.map(uid => allMembersMap.get(uid)?.displayName ?? uid);

  function formatDate(iso: string) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  return (
    <Modal title="New Event" onClose={onClose} width={560}>
      <StepIndicator current={step} />

      {/* Step 1: Details */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label">Event Title *</label>
            <input
              autoFocus
              className="form-input"
              placeholder="e.g. Retro Hits Night"
              value={title}
              onChange={e => { setTitle(e.target.value); setStep1Errors(p => ({ ...p, title: '' })); }}
            />
            {step1Errors.title && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{step1Errors.title}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Theme *</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '8px' }}>
              {themes.map(t => (
                <button
                  key={t.themeId}
                  type="button"
                  onClick={() => { setThemeId(t.themeId); setStep1Errors(p => ({ ...p, themeId: '' })); }}
                  style={{
                    alignItems: 'center',
                    background: themeId === t.themeId ? 'rgba(124,58,237,0.2)' : 'var(--surface)',
                    border: themeId === t.themeId ? '2px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    color: themeId === t.themeId ? 'var(--primary-bright)' : 'var(--text)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.8125rem',
                    fontWeight: themeId === t.themeId ? 600 : 400,
                    gap: '4px',
                    padding: '10px 8px',
                    textAlign: 'center',
                    transition: 'all 0.1s',
                  }}
                >
                  <span style={{ fontSize: '1.5rem' }}>{t.emoji}</span>
                  <span>{t.name}</span>
                </button>
              ))}
            </div>
            {step1Errors.themeId && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{step1Errors.themeId}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Date & Time *</label>
            <input
              className="form-input"
              type="datetime-local"
              value={date}
              onChange={e => { setDate(e.target.value); setStep1Errors(p => ({ ...p, date: '' })); }}
              style={{ colorScheme: 'dark' }}
            />
            {step1Errors.date && <span style={{ color: 'var(--error)', fontSize: '0.8125rem' }}>{step1Errors.date}</span>}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button type="button" className="btn btn-primary" onClick={handleNext}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 2: Groups */}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '0.875rem', margin: 0 }}>
            Which groups will participate? The first selected group becomes the owner.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {userGroups.map(g => {
              const selected = selectedGroupIds.includes(g.groupId);
              const isOwner = selected && selectedGroupIds[0] === g.groupId;
              return (
                <button
                  key={g.groupId}
                  type="button"
                  onClick={() => toggleGroup(g.groupId)}
                  style={{
                    alignItems: 'center',
                    background: selected ? 'rgba(124,58,237,0.12)' : 'var(--surface)',
                    border: selected ? '1px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    color: selected ? 'var(--primary-bright)' : 'var(--text)',
                    cursor: 'pointer',
                    display: 'flex',
                    fontFamily: 'var(--font-sans)',
                    gap: '12px',
                    padding: '12px 16px',
                    textAlign: 'left',
                    transition: 'all 0.1s',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9375rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {g.name}
                      {isOwner && <span style={{ color: 'var(--gold)', fontSize: '0.875rem' }}>★ Owner</span>}
                    </div>
                    <div style={{ color: 'var(--muted)', fontSize: '0.8125rem', marginTop: '2px' }}>
                      {g.members.length} member{g.members.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                  {selected && <span style={{ color: 'var(--primary-bright)', fontSize: '1.1rem' }}>✓</span>}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between', marginTop: '4px' }}>
            <button type="button" className="btn btn-secondary" onClick={handleBack}>← Back</button>
            <button type="button" className="btn btn-primary" onClick={handleNext} disabled={selectedGroupIds.length === 0}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 3: Facilitators */}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ color: 'var(--muted)', fontSize: '0.875rem', margin: 0 }}>
            Assign facilitators — they can manage the queue regardless of group role. (Optional)
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {allMembers.map(m => {
              const selected = facilitatorIds.includes(m.uid);
              return (
                <button
                  key={m.uid}
                  type="button"
                  onClick={() => toggleFacilitator(m.uid)}
                  style={{
                    alignItems: 'center',
                    background: selected ? 'rgba(124,58,237,0.15)' : 'var(--surface)',
                    border: selected ? '1px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: '999px',
                    color: selected ? 'var(--primary-bright)' : 'var(--text)',
                    cursor: 'pointer',
                    display: 'flex',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.8125rem',
                    gap: '6px',
                    padding: '6px 14px',
                    transition: 'all 0.1s',
                  }}
                >
                  {selected && <span>✓</span>}
                  {m.displayName}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between', marginTop: '4px' }}>
            <button type="button" className="btn btn-secondary" onClick={handleBack}>← Back</button>
            <button type="button" className="btn btn-primary" onClick={handleNext}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 4: Review */}
      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '20px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '4px' }}>{title}</div>
                <div style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>📅 {formatDate(date)}</div>
              </div>
              {selectedTheme && (
                <span className="chip" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--primary-bright)' }}>
                  {selectedTheme.emoji} {selectedTheme.name}
                </span>
              )}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
              <div style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Groups</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {selectedGroupIds.map((gid, idx) => {
                  const g = userGroups.find(x => x.groupId === gid);
                  return g ? (
                    <span key={gid} className="chip" style={{ background: idx === 0 ? 'rgba(245,158,11,0.15)' : 'rgba(14,165,233,0.12)', color: idx === 0 ? 'var(--gold)' : 'var(--blue)' }}>
                      {idx === 0 && '★ '}{g.name}
                    </span>
                  ) : null;
                })}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
              <div style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Facilitators</div>
              {facilitatorNames.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {facilitatorNames.map(name => (
                    <span key={name} className="chip" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--primary-bright)' }}>{name}</span>
                  ))}
                </div>
              ) : (
                <span style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>None</span>
              )}
            </div>
          </div>

          {ownerGroup && (
            <p style={{ color: 'var(--muted)', fontSize: '0.8125rem', margin: 0 }}>
              Owner group: <strong style={{ color: 'var(--text)' }}>{ownerGroup.name}</strong>
            </p>
          )}

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between', marginTop: '4px' }}>
            <button type="button" className="btn btn-secondary" onClick={handleBack}>← Back</button>
            <button type="button" className="btn btn-primary" onClick={handleCreate}>🎉 Create Event</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
