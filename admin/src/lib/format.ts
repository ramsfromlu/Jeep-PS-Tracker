export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function relativeTime(value: string | null | undefined, now = Date.now()): string {
  if (!value) return 'never';
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return 'never';
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatDistance(km: number | string | null | undefined): string {
  if (km === null || km === undefined) return '—';
  const value = typeof km === 'string' ? Number(km) : km;
  if (!Number.isFinite(value)) return '—';
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value.toFixed(1)} km`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return '—';
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'on_route':
      return 'On route';
    case 'on_break':
      return 'On break';
    case 'full':
      return 'Full';
    case 'offline':
      return 'Offline';
    case 'active':
      return 'Active';
    case 'in_progress':
      return 'In progress';
    case 'acknowledged':
      return 'Acknowledged';
    case 'resolved':
      return 'Resolved';
    case 'claimed':
      return 'Claimed';
    case 'closed':
      return 'Closed';
    case 'inactive':
      return 'Inactive';
    case 'open':
      return 'Open';
    case 'reviewing':
      return 'Reviewing';
    case 'completed':
      return 'Completed';
    default:
      return status.charAt(0).toUpperCase() + status.slice(1).replaceAll('_', ' ');
  }
}

export function statusTone(status: string): 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'orange' {
  switch (status) {
    case 'on_route':
    case 'completed':
    case 'resolved':
    case 'claimed':
      return 'green';
    case 'full':
    case 'open':
      return 'red';
    case 'on_break':
      return 'amber';
    case 'active':
    case 'in_progress':
    case 'reviewing':
      return 'orange';
    case 'acknowledged':
      return 'blue';
    case 'closed':
    case 'inactive':
    case 'offline':
    default:
      return 'slate';
  }
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function categoryLabel(category: string): string {
  return category.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}
