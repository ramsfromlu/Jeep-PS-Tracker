import type { DriverStatus, ReportStatus, Role, TripStatus } from '../types/api';
import type { TranslationKey } from '../i18n/translations';

export function relativeTime(value: string | null | undefined, now = Date.now()): string {
  if (!value) return 'never';
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return 'never';
  const diff = Math.max(0, now - time);
  const seconds = Math.round(diff / 1000);
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function formatDistance(km: number | string | null | undefined): string {
  if (km === null || km === undefined || km === '') return '—';
  const value = typeof km === 'string' ? Number(km) : km;
  if (!Number.isFinite(value)) return '—';
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value.toFixed(1)} km`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return '—';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

export function formatEta(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return '—';
  if (minutes < 1) return '<1 min';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  return formatDuration(minutes);
}

export function initials(name: string | null | undefined): string {
  if (!name) return '';
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function statusKey(status: DriverStatus | TripStatus | ReportStatus | string): TranslationKey {
  switch (status) {
    case 'on_route':
      return 'status.onRoute';
    case 'on_break':
      return 'status.onBreak';
    case 'full':
      return 'status.full';
    case 'offline':
      return 'status.offline';
    case 'active':
      return 'status.active';
    case 'completed':
      return 'status.completed';
    case 'open':
      return 'status.open';
    case 'reviewing':
      return 'status.reviewing';
    case 'resolved':
      return 'status.resolved';
    default:
      return 'status.unknown';
  }
}
export type StatusTone = 'green' | 'amber' | 'red' | 'slate' | 'blue' | 'orange';

/**
 * Fixed status semantics shared by both apps: On Route/Completed green,
 * Full red, On Break amber, Offline gray, In Progress orange. Every status
 * is also rendered as text or an icon, never by color alone.
 */
export function statusTone(status: DriverStatus | TripStatus | ReportStatus | string): StatusTone {
  switch (status) {
    case 'on_route':
    case 'completed':
    case 'resolved':
      return 'green';
    case 'active':
    case 'reviewing':
      return 'orange';
    case 'full':
    case 'open':
      return 'red';
    case 'on_break':
      return 'amber';
    default:
      return 'slate';
  }
}

export function roleKey(role: Role | string): string {
  if (role === 'driver') return 'role.driver';
  if (role === 'admin') return 'role.admin';
  return 'role.student';
}

export function categoryKey(category: string): TranslationKey {
  switch (category) {
    case 'driver_behavior':
      return 'report.category.driverBehavior';
    case 'overcharging':
      return 'report.category.overcharging';
    case 'no_show':
      return 'report.category.noShow';
    case 'app_issue':
      return 'report.category.appIssue';
    default:
      return 'report.category.other';
  }
}

export function greetingKey(now = new Date()): TranslationKey {
  const hour = now.getHours();
  if (hour < 12) return 'greeting.morning';
  if (hour < 18) return 'greeting.afternoon';
  return 'greeting.evening';
}


