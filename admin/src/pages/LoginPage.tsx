import { useState, type FormEvent, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { Button, ErrorNote, Field, Input } from '../components/ui';
import { Logo } from '../components/Logo';

export function LoginPage(): ReactNode {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('admin@jeep.ph');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not reach the API. Is the backend running on port 4000?',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <div className="login__aside">
        <div className="brand brand--large">
          <Logo variant="icon" tone="dark" size={48} decorative />
          <div>
            <strong>Jeep PS Tracker</strong>
            <small>Operations dashboard</small>
          </div>
        </div>
        <h1>Every jeepney accounted for.</h1>
        <p>
          Watch live driver locations, manage routes and stops, approve drivers, and respond to
          student reports and SOS alerts in one place.
        </p>
        <ul className="login__list">
          <li>Live GPS map with ETA context</li>
          <li>Duty-based availability, no fixed timetable</li>
          <li>Route, stop, jeepney and driver management</li>
          <li>SOS and report response tools</li>
        </ul>
      </div>

      <div className="login__panel">
        <form className="login__form" onSubmit={(event) => void submit(event)}>
          <Logo variant="full" tone="light" size={120} alt="Jeep PS Tracker logo" />
          <h2>Admin sign in</h2>
          <p className="muted">Use your admin account. Student and driver accounts cannot sign in here.</p>
          {error ? <ErrorNote message={error} /> : null}
          <Field label="Email">
            <Input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Admin123!"
              required
            />
          </Field>
          <Button type="submit" loading={busy}>
            Sign in
          </Button>
          <p className="login__hint">
            Seeded demo account: <code>admin@jeep.ph</code> / <code>Admin123!</code>
          </p>
        </form>
      </div>
    </div>
  );
}
