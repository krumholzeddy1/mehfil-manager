import type { Role } from '../types';

interface RoleBadgeProps {
  role: Role;
}

const ROLE_STYLES: Record<Role, { bg: string; color: string; label: string }> = {
  owner:     { bg: 'rgba(245,158,11,0.15)', color: 'var(--gold)',  label: 'Owner' },
  admin:     { bg: 'rgba(59,130,246,0.15)', color: 'var(--blue)',  label: 'Admin' },
  moderator: { bg: 'rgba(20,184,166,0.15)', color: 'var(--teal)',  label: 'Moderator' },
  member:    { bg: 'rgba(104,120,160,0.15)', color: 'var(--muted)', label: 'Member' },
};

export function RoleBadge({ role }: RoleBadgeProps) {
  const s = ROLE_STYLES[role];
  return (
    <span
      className="chip"
      style={{ background: s.bg, color: s.color, border: `1px solid ${s.color}33` }}
    >
      {s.label}
    </span>
  );
}
