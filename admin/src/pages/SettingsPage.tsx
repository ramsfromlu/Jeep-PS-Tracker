import { useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, API_BASE_URL, ApiError } from '../lib/api';
import { formatDate } from '../lib/format';
import { Button, Card, ErrorNote, Field, Input, SuccessNote } from '../components/ui';
import { Icon } from '../components/Icon';

export function SettingsPage(): ReactNode {
  const { user, refresh, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [health, setHealth] = useState<string>('');
  const [checking, setChecking] = useState(false);
  const [pushNotice, setPushNotice] = useState('');

  async function saveProfile(event: FormEvent): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api<{ user: unknown }>('/auth/me', {
        method: 'PATCH',
        body: {
          displayName: displayName.trim(),
          phone: phone.trim() || null,
        },
      });
      await refresh();
      setNotice('Profile updated.');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not update your profile');
    } finally {
      setSaving(false);
    }
  }

  async function checkHealth(): Promise<void> {
    setChecking(true);
    setHealth('');
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      const payload = (await response.json()) as { status?: string; database?: string };
      setHealth(`${payload.status ?? 'unknown'} · database ${payload.database ?? 'unknown'}`);
    } catch {
      setHealth('unreachable');
    } finally {
      setChecking(false);
    }
  }

  async function sendTestPush(): Promise<void> {
    setPushNotice('');
    try {
      await api<{ ok: boolean }>('/notifications/test', { method: 'POST', body: {} });
      setPushNotice(
        'Test queued. If EXPO_PUSH_ENABLED is on and this account has a registered device, it will arrive.',
      );
    } catch (caught) {
      setPushNotice(caught instanceof Error ? caught.message : 'Test notification failed');
    }
  }

  return (
    <div className="stack">
      <div className="grid grid--two">
        <Card title="Your profile" subtitle="Shown to other admins in reports and SOS activity.">
          <form className="stack" onSubmit={(event) => void saveProfile(event)}>
            {error ? <ErrorNote message={error} /> : null}
            {notice ? <SuccessNote message={notice} /> : null}
            <Field label="Display name">
              <Input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
                minLength={2}
                maxLength={80}
              />
            </Field>
            <Field label="Phone" hint="Optional. Used by the operations team, not shown to students.">
              <Input value={phone} onChange={(event) => setPhone(event.target.value)} />
            </Field>
            <Field label="Email">
              <Input value={user?.email ?? ''} disabled />
            </Field>
            <div className="row-actions">
              <Button type="submit" loading={saving}>
                Save profile
              </Button>
              <Button type="button" variant="ghost" onClick={() => void logout()}>
                <Icon name="logout" size={16} /> Sign out
              </Button>
            </div>
          </form>
        </Card>

        <div className="stack">
          <Card title="Session" subtitle="JWT access token with rotating refresh token">
            <dl className="detail-grid">
              <div>
                <dt>Role</dt>
                <dd>{user?.role}</dd>
              </div>
              <div>
                <dt>Account created</dt>
                <dd>{formatDate(user?.createdAt)}</dd>
              </div>
              <div>
                <dt>API base</dt>
                <dd>
                  <code>{API_BASE_URL}</code>
                </dd>
              </div>
              <div>
                <dt>Access token lifetime</dt>
                <dd>15 minutes, refreshed automatically</dd>
              </div>
            </dl>
            <div className="row-actions">
              <Button variant="secondary" size="sm" loading={checking} onClick={() => void checkHealth()}>
                Check API health
              </Button>
              {health ? (
                <span className={`pill${health.startsWith('ok') ? ' pill--ok' : ''}`}>{health}</span>
              ) : null}
            </div>
          </Card>

          <Card title="Push notifications" subtitle="Expo push, used for chat, SOS and approvals">
            <p className="muted small">
              Expo push requires a development build on the device. Register a token from the mobile
              app, then send a test from here.
            </p>
            {pushNotice ? <SuccessNote message={pushNotice} /> : null}
            <Button variant="secondary" size="sm" onClick={() => void sendTestPush()}>
              <Icon name="bell" size={16} /> Send test notification
            </Button>
          </Card>
        </div>
      </div>

      <Card title="About this build" subtitle="Jeep PS Tracker admin dashboard">
        <p className="muted small">
          This dashboard talks to the Express API at <code>{API_BASE_URL}</code>. Leaflet maps use
          free OpenStreetMap tiles and require no API key. Live positions arrive over Socket.IO; the
          pages also poll as a fallback. See <code>docs/API.md</code> for endpoint details and{' '}
          <code>docs/DEPLOYMENT.md</code> for hosting guidance.
        </p>
      </Card>
    </div>
  );
}
