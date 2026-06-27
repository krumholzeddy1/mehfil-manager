import type { NavState, User } from '../types';

interface NavBarProps {
  currentUser: User;
  nav: NavState;
  onNavigate: (nav: NavState) => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(p => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function NavBar({ currentUser, nav, onNavigate, onLogout }: NavBarProps) {
  const isQueue = nav.screen === 'queue';

  return (
    <header
      style={{
        alignItems: 'center',
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        gap: '16px',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: '56px',
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      {/* Left: Logo */}
      <button
        onClick={() => onNavigate({ screen: 'events' })}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: '1.25rem' }}>🎤</span>
        <span
          style={{
            color: 'var(--primary-bright)',
            fontWeight: 700,
            fontSize: '1rem',
            letterSpacing: '-0.01em',
          }}
        >
          Mehfil
        </span>
      </button>

      {/* Center: Tab nav or back button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        {isQueue ? (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate({ screen: 'events' })}
          >
            ← Events
          </button>
        ) : (
          <>
            {(['events', 'setup'] as const).map(screen => {
              const active = nav.screen === screen;
              return (
                <button
                  key={screen}
                  onClick={() => onNavigate({ screen })}
                  style={{
                    background: active ? 'var(--primary)' : 'transparent',
                    border: 'none',
                    borderRadius: '6px',
                    color: active ? '#fff' : 'var(--muted)',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: active ? 600 : 500,
                    padding: '6px 16px',
                    transition: 'all 0.15s',
                    textTransform: 'capitalize',
                  }}
                  onMouseEnter={e => {
                    if (!active) e.currentTarget.style.color = 'var(--text)';
                  }}
                  onMouseLeave={e => {
                    if (!active) e.currentTarget.style.color = 'var(--muted)';
                  }}
                >
                  {screen === 'events' ? 'Events' : 'Setup'}
                </button>
              );
            })}
          </>
        )}
      </div>

      {/* Right: User + logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              alignItems: 'center',
              background: 'linear-gradient(135deg, var(--primary), #5b21b6)',
              borderRadius: '50%',
              color: '#fff',
              display: 'flex',
              flexShrink: 0,
              fontSize: '0.75rem',
              fontWeight: 700,
              height: '32px',
              justifyContent: 'center',
              width: '32px',
            }}
          >
            {getInitials(currentUser.displayName)}
          </div>
          <span style={{ color: 'var(--text)', fontSize: '0.875rem', fontWeight: 500 }}>
            {currentUser.displayName}
          </span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onLogout}>
          Sign out
        </button>
      </div>
    </header>
  );
}
