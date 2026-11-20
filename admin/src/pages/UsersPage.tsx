import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { formatDate, initials, relativeTime } from '../lib/format';
import type { AdminUserRow, Role } from '../types';
import { Badge, Card, ErrorNote, Input, Select, Spinner } from '../components/ui';
import { Icon } from '../components/Icon';

export function UsersPage(): ReactNode {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [role, setRole] = useState<Role | ''>('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const path = role ? `/admin/users?role=${role}` : '/admin/users';
      setUsers(await api<AdminUserRow[]>(path));
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return users;
    return users.filter(
      (user) =>
        user.displayName.toLowerCase().includes(needle) ||
        user.email.toLowerCase().includes(needle) ||
        (user.plateNo ?? '').toLowerCase().includes(needle),
    );
  }, [users, query]);

  const counts = useMemo(() => {
    const byRole: Record<string, number> = { student: 0, driver: 0, admin: 0 };
    for (const user of users) byRole[user.role] = (byRole[user.role] ?? 0) + 1;
    return byRole;
  }, [users]);

  if (loading && users.length === 0) return <Spinner label="Loading users" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}

      <div className="stat-grid stat-grid--compact">
        <div className="stat stat--blue">
          <span className="stat__label">Students</span>
          <strong className="stat__value">{counts.student ?? 0}</strong>
        </div>
        <div className="stat stat--green">
          <span className="stat__label">Drivers</span>
          <strong className="stat__value">{counts.driver ?? 0}</strong>
        </div>
        <div className="stat stat--slate">
          <span className="stat__label">Admins</span>
          <strong className="stat__value">{counts.admin ?? 0}</strong>
        </div>
      </div>

      <Card
        title="Accounts"
        subtitle="Driver activation and jeepney changes are managed from the Drivers page."
      >
        <div className="toolbar toolbar--tight">
          <div className="toolbar__group">
            <Select value={role} onChange={(event) => setRole(event.target.value as Role | '')}>
              <option value="">All roles</option>
              <option value="student">Students</option>
              <option value="driver">Drivers</option>
              <option value="admin">Admins</option>
            </Select>
            <Input
              placeholder="Search name, email or plate…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span className="muted small">{filtered.length} accounts</span>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Role</th>
                <th>Driver status</th>
                <th>Approved</th>
                <th>Jeepney</th>
                <th>Active</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="person">
                      <span className="avatar avatar--sm">{initials(user.displayName)}</span>
                      <div>
                        <strong>{user.displayName}</strong>
                        <small className="cell-sub">{user.email}</small>
                        {user.phone ? <small className="cell-sub">{user.phone}</small> : null}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="pill">{user.role}</span>
                  </td>
                  <td>{user.driverStatus ? <Badge status={user.driverStatus} /> : <span className="muted">—</span>}</td>
                  <td className="cell-sub">
                    {user.driverId ? (user.driverApproved ? relativeTime(user.createdAt) : 'Pending') : '—'}
                  </td>
                  <td className="cell-sub">{user.plateNo ?? '—'}</td>
                  <td>
                    <span className={`dot ${user.isActive ? 'dot--on' : 'dot--off'}`} />
                    {user.isActive ? 'Active' : 'Disabled'}
                  </td>
                  <td className="cell-sub">{formatDate(user.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? (
          <p className="muted">
            <Icon name="users" size={16} /> No accounts match this filter.
          </p>
        ) : null}
      </Card>
    </div>
  );
}
