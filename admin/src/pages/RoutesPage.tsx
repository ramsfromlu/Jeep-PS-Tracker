import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Route, Stop } from '../types';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorNote,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  SuccessNote,
  Textarea,
  useConfirm,
} from '../components/ui';
import { Icon } from '../components/Icon';

interface RouteFormState {
  code: string;
  name: string;
  origin: string;
  destination: string;
  description: string;
  color: string;
  isActive: boolean;
}

const emptyForm: RouteFormState = {
  code: '',
  name: '',
  origin: '',
  destination: '',
  description: '',
  color: '#0F766E',
  isActive: true,
};

export function RoutesPage(): ReactNode {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editing, setEditing] = useState<Route | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<RouteFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const confirm = useConfirm();

  const [stopsRoute, setStopsRoute] = useState<Route | null>(null);
  const [rows, setRows] = useState<{ stopId: string }[]>([]);
  const [savingStops, setSavingStops] = useState(false);

  const load = useCallback(async () => {
    try {
      const [routeList, stopList] = await Promise.all([
        api<Route[]>('/routes'),
        api<Stop[]>('/stops'),
      ]);
      setRoutes(routeList);
      setStops(stopList);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load routes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeStops = useMemo(() => stops.filter((stop) => stop.isActive), [stops]);

  function openCreate(): void {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(route: Route): void {
    setEditing(route);
    setForm({
      code: route.code,
      name: route.name,
      origin: route.origin,
      destination: route.destination,
      description: route.description ?? '',
      color: route.color,
      isActive: route.isActive,
    });
    setFormError('');
    setFormOpen(true);
  }

  function openStops(route: Route): void {
    setStopsRoute(route);
    setRows(route.stops.map((stop) => ({ stopId: stop.id })));
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        description: form.description.trim() || null,
        color: form.color,
        isActive: form.isActive,
      };
      if (editing) {
        await api<Route>(`/routes/${editing.id}`, { method: 'PATCH', body: payload });
        setNotice(`Route ${payload.code.toUpperCase()} updated.`);
      } else {
        await api<Route>('/routes', { method: 'POST', body: payload });
        setNotice(`Route ${payload.code.toUpperCase()} created.`);
      }
      setFormOpen(false);
      await load();
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : 'Could not save the route');
    } finally {
      setSaving(false);
    }
  }

  async function disable(route: Route): Promise<void> {
    try {
      await api<Route>(`/routes/${route.id}`, { method: 'DELETE' });
      setNotice(`Route ${route.code} disabled.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not disable the route');
    }
  }

  async function saveStops(): Promise<void> {
    if (!stopsRoute) return;
    setSavingStops(true);
    try {
      await api<Route>(`/routes/${stopsRoute.id}/stops`, {
        method: 'PUT',
        body: { stops: rows.map((row, index) => ({ stopId: row.stopId, sequence: index })) },
      });
      setNotice(`Stop order saved for ${stopsRoute.code}.`);
      setStopsRoute(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save stop order');
    } finally {
      setSavingStops(false);
    }
  }

  function move(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) return;
    next[index] = swap;
    next[target] = current;
    setRows(next);
  }

  if (loading) return <Spinner label="Loading routes" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      <Card
        title="Routes"
        subtitle="Create routes, order their stops, and disable routes that are out of service."
        action={
          <Button onClick={openCreate}>
            <Icon name="plus" size={16} /> New route
          </Button>
        }
      >
        {routes.length === 0 ? (
          <p className="muted">No routes yet. Create the first route to get started.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Route</th>
                  <th>Endpoints</th>
                  <th>Stops</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {routes.map((route) => (
                  <tr key={route.id}>
                    <td>
                      <span className="route-chip" style={{ borderColor: route.color, color: route.color }}>
                        {route.code}
                      </span>
                    </td>
                    <td>
                      <strong>{route.name}</strong>
                      {route.description ? <small className="cell-sub">{route.description}</small> : null}
                    </td>
                    <td className="cell-sub">
                      {route.origin} → {route.destination}
                    </td>
                    <td>{route.stops.length}</td>
                    <td>
                      <Badge status={route.isActive ? 'active' : 'offline'} />
                    </td>
                    <td className="cell-sub">{formatDateTime(route.updatedAt)}</td>
                    <td className="cell-actions">
                      <Button size="sm" variant="ghost" onClick={() => openStops(route)}>
                        Stops
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEdit(route)}>
                        Edit
                      </Button>
                      {route.isActive ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            confirm.ask({
                              title: 'Disable route',
                              message: `Disable route ${route.code}? Students will no longer see it as an option.`,
                              confirmLabel: 'Disable',
                              danger: true,
                              onConfirm: () => disable(route),
                            })
                          }
                        >
                          Disable
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        title={editing ? `Edit route ${editing.code}` : 'New route'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button form="route-form" type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create route'}
            </Button>
          </>
        }
      >
        <form id="route-form" className="form-grid" onSubmit={(event) => void submit(event)}>
          {formError ? <ErrorNote message={formError} /> : null}
          <Field label="Route code" hint="Short code shown to students, e.g. R1">
            <Input
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })}
              required
              minLength={2}
              maxLength={32}
            />
          </Field>
          <Field label="Name">
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
              minLength={3}
              maxLength={160}
            />
          </Field>
          <Field label="Origin">
            <Input
              value={form.origin}
              onChange={(event) => setForm({ ...form, origin: event.target.value })}
              required
            />
          </Field>
          <Field label="Destination">
            <Input
              value={form.destination}
              onChange={(event) => setForm({ ...form, destination: event.target.value })}
              required
            />
          </Field>
          <Field label="Colour">
            <div className="color-row">
              <input
                type="color"
                value={form.color}
                onChange={(event) => setForm({ ...form, color: event.target.value })}
              />
              <Input
                value={form.color}
                onChange={(event) => setForm({ ...form, color: event.target.value })}
                pattern="^#[0-9A-Fa-f]{6}$"
              />
            </div>
          </Field>
          <Field label="Active">
            <label className="switch">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              />
              <span>Route is available to students</span>
            </label>
          </Field>
          <Field label="Description">
            <Textarea
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              maxLength={500}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={stopsRoute !== null}
        title={stopsRoute ? `Stops · ${stopsRoute.code}` : 'Stops'}
        onClose={() => setStopsRoute(null)}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={() => setStopsRoute(null)}>
              Cancel
            </Button>
            <Button onClick={() => void saveStops()} loading={savingStops}>
              Save stop order
            </Button>
          </>
        }
      >
        <div className="stack">
          <p className="muted small">
            Order matters: students see the next stop and ETA based on this sequence.
          </p>
          {rows.length === 0 ? <p className="muted">No stops yet. Add one below.</p> : null}
          <ol className="stop-editor">
            {rows.map((row, index) => (
              <li key={`${row.stopId}-${index}`}>
                <span className="stop-editor__index">{index + 1}</span>
                <Select
                  value={row.stopId}
                  onChange={(event) => {
                    const next = [...rows];
                    next[index] = { stopId: event.target.value };
                    setRows(next);
                  }}
                >
                  {activeStops.map((stop) => (
                    <option key={stop.id} value={stop.id}>
                      {stop.name}
                    </option>
                  ))}
                </Select>
                <Button size="sm" variant="ghost" onClick={() => move(index, -1)} aria-label="Move up">
                  ↑
                </Button>
                <Button size="sm" variant="ghost" onClick={() => move(index, 1)} aria-label="Move down">
                  ↓
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setRows(rows.filter((_, position) => position !== index))}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ol>
          <Button
            variant="secondary"
            onClick={() => {
              const used = new Set(rows.map((row) => row.stopId));
              const candidate = activeStops.find((stop) => !used.has(stop.id)) ?? activeStops[0];
              if (candidate) setRows([...rows, { stopId: candidate.id }]);
            }}
          >
            <Icon name="plus" size={16} /> Add stop
          </Button>
        </div>
      </Modal>

      <ConfirmDialog {...confirm.dialog} />
    </div>
  );
}
